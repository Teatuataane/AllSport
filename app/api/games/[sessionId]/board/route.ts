// ─── GET /api/games/[sessionId]/board ────────────────────────────────────────
// Everyone's colour total in one game, live (v0.76.0.0, Tāne 14 Dec 2026).
//
// A game's place is its colour-total place, and a colour total needs the
// player's bodyweight of the day (a lift is graded as a multiple of it) and, for
// a junior, their sex. Both are private: no phone may read another player's.
// Before this route a game had no place until it closed and each player's own
// recheck published their total.
//
// So the server works the totals out and sends back TOTALS ONLY. The security
// argument, in three lines:
//   · the caller must be signed in, and the game's results and events are read
//     through the caller's own login, under RLS, exactly as the game screen
//     reads them;
//   · the service key READS two private things, players.gender and
//     player_bodyweights, for the players in this game only, and nothing else;
//   · neither ever leaves this file: the answer is name, division and total, all
//     three already public on a closed game's board (player_game_colours and
//     players_public are readable by anyone).
// This is the second user of the service key (the first is the recheck route,
// which only writes with it). __tests__/liveGameBoard.test.ts pins that the
// answer carries no bodyweight and no gender.
//
// The totals are the scoring screen's own banner sum (liveEventRung summed,
// gameTotalOf): a game result counts at its win/draw/loss floor, so a contest's
// rating is only added at close. Once a game has closed and its totals are
// published, those are sent instead, so the board never disagrees with the
// game report.
//
// Load: every phone in a game asks again after each score. One answer per game
// is kept for a few seconds, so a burst of scores costs one set of reads.

import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { createSupabaseAdminClient, hasServiceKey } from '@/lib/supabase-admin'
import { getEventByName } from '@/lib/eventData'
import { liveEventRung, type ScoreRow } from '@/lib/scoreColour'
import { gameTotalOf } from '@/lib/leaderboardScores'
import { playerInYear } from '@/lib/playerGrades'
import { yearOfDay, nzYear } from '@/lib/seasonYear'
import { toNZDateString } from '@/lib/dates'
import type { LiveEntry } from '@/lib/liveGameBoard'

export const dynamic = 'force-dynamic'

export type BoardAnswer = {
  /** The game has closed. */
  closed: boolean
  /** The totals are the published ones (player_game_colours), not worked out here. */
  official: boolean
  entries: LiveEntry[]
}

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

const HOLD_MS = 5_000
const held = new Map<string, { at: number; body: BoardAnswer }>()

type ResultRow = ScoreRow & { player_id: string | null; player_name: string; event_id: string }
type PublicRow = { id: string; division: string | null; age_years: number | null; is_guest: boolean | null; is_active: boolean | null }

export async function GET(_req: Request, ctx: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await ctx.params
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return json({ error: 'bad game' }, 400)

  const db = await createSupabaseServerClient()
  // getUser(), not getSession(): a security boundary, so the token is verified.
  const { data: { user } } = await db.auth.getUser()
  if (!user) return json({ error: 'not signed in' }, 401)

  const kept = held.get(sessionId)
  if (kept && Date.now() - kept.at < HOLD_MS) return json(kept.body)

  if (!hasServiceKey()) return json({ error: 'not set up' }, 503)

  const [sessionRes, eventsRes, resultsRes] = await Promise.all([
    db.from('sessions').select('id, started_at, session_date, is_active, voided_at').eq('id', sessionId).maybeSingle(),
    db.from('session_events').select('id, event_name').eq('session_id', sessionId),
    db.from('results')
      .select('player_id, player_name, event_id, raw_score, weight_kg, difficulty_tier')
      .eq('session_id', sessionId),
  ])
  const session = sessionRes.data as { started_at: string | null; session_date: string | null; is_active: boolean | null; voided_at: string | null } | null
  if (!session) return json({ error: 'no such game' }, 404)
  if (session.voided_at) return json({ closed: true, official: false, entries: [] } satisfies BoardAnswer)
  if (eventsRes.error || resultsRes.error) return json({ error: 'could not read the game' }, 500)

  const closed = session.is_active === false
  const results = ((resultsRes.data ?? []) as ResultRow[]).filter(r => r.player_id)
  const ids = [...new Set(results.map(r => r.player_id as string))]
  if (ids.length === 0) return keep(sessionId, { closed, official: false, entries: [] })

  // Who may hold a place: not a guest, not an erased profile (loadGamePlace's rule).
  const pubRes = await db.from('players_public').select('id, division, age_years, is_guest, is_active').in('id', ids)
  if (pubRes.error) return json({ error: 'could not read the players' }, 500)
  const people = new Map(((pubRes.data ?? []) as PublicRow[])
    .filter(p => p.is_guest !== true && p.is_active !== false).map(p => [p.id, p]))
  const nameOf = new Map<string, string>()
  for (const r of results) nameOf.set(r.player_id as string, r.player_name)

  // A closed game's published totals are the official ones (they include a
  // contest's rating); use them once every player in the game has one.
  if (closed) {
    const pub = await db.from('player_game_colours').select('player_id, colour_total').eq('session_id', sessionId)
    const rows = (pub.data ?? []) as { player_id: string; colour_total: number }[]
    const inGame = [...people.keys()]
    if (!pub.error && inGame.length > 0 && inGame.every(id => rows.some(r => r.player_id === id))) {
      return keep(sessionId, {
        closed, official: true,
        entries: rows.filter(r => people.has(r.player_id)).map(r => ({
          playerId: r.player_id, name: nameOf.get(r.player_id) ?? 'Player',
          division: people.get(r.player_id)?.division ?? null, total: Number(r.colour_total),
        })),
      })
    }
  }

  const day = session.session_date ?? toNZDateString(new Date(session.started_at ?? Date.now()))
  const year = yearOfDay(day) ?? nzYear()
  const players = [...people.keys()]

  // The two private reads. Elevated, for these players only, and never returned.
  const admin = createSupabaseAdminClient()
  const [birthRes, genderRes, bwRes] = await Promise.all([
    // Its own read: a database without birth_year (42703) keeps age_years.
    db.from('players_public').select('id, birth_year').in('id', players),
    admin.from('players').select('id, gender').in('id', players),
    admin.from('player_bodyweights').select('player_id, kg, measured_on').in('player_id', players)
      .lte('measured_on', day).order('measured_on', { ascending: false }),
  ])
  const birthOf = new Map(((birthRes.error ? [] : birthRes.data ?? []) as { id: string; birth_year: number | null }[]).map(b => [b.id, b.birth_year]))
  const genderOf = new Map(((genderRes.data ?? []) as { id: string; gender: string | null }[]).map(g => [g.id, g.gender]))
  // Newest first, so the first row seen per player is the declaration in force.
  const bwOf = new Map<string, number>()
  for (const b of (bwRes.data ?? []) as { player_id: string; kg: number }[]) {
    if (!bwOf.has(b.player_id)) bwOf.set(b.player_id, Number(b.kg))
  }

  const events = (eventsRes.data ?? []) as { id: string; event_name: string }[]
  const entries: LiveEntry[] = players.map(id => {
    const pub = people.get(id)!
    const player = playerInYear({
      division: pub.division,
      ageYears: pub.age_years,
      birthYear: birthRes.error ? undefined : birthOf.get(id) ?? null,
      gender: genderOf.get(id) ?? null,
    }, year)
    const mine = results.filter(r => r.player_id === id)
    const sum = events.reduce((t, ev) => t + liveEventRung(
      getEventByName(ev.event_name), mine.filter(r => r.event_id === ev.id), player, bwOf.get(id) ?? null,
    ), 0)
    return { playerId: id, name: nameOf.get(id) ?? 'Player', division: pub.division, total: gameTotalOf(sum) }
  })
  return keep(sessionId, { closed, official: false, entries })
}

function keep(sessionId: string, body: BoardAnswer) {
  held.set(sessionId, { at: Date.now(), body })
  // A long-lived server keeps one answer per game it was asked about; drop the stale.
  if (held.size > 200) for (const [k, v] of held) if (Date.now() - v.at > HOLD_MS) held.delete(k)
  return json(body)
}
