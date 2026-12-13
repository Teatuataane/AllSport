// ─── The live game board: places and bots ────────────────────────────────────
// A game's place is its colour-total place (v0.47.0.0). Until v0.77.0.0 there
// was no place until the game closed, because a colour total needs each
// player's private bodyweight. Now the server works the totals out
// (app/api/games/[sessionId]/board/route.ts) and sends back totals only; this
// file is the pure half: places, division places, the bots and where they sit.
//
// Pure: no React, no Supabase, so it is tested in __tests__/liveGameBoard.test.ts.

import { divisionPool } from './rating'
import { gradeForRung, TOP_RUNG } from './grading'
import { gameTotalOf } from './leaderboardScores'

/** One player on the live board, as the route sends it. */
export type LiveEntry = {
  playerId: string
  name: string
  division: string | null
  /** Colour total so far, 0 to 120 in tenths (gameTotalOf). */
  total: number
}

export type Pool = 'men' | 'women' | 'juniors'

/** A place among a field: ties share a place, as gameBoard ranks a closed game. */
export type Place = { place: number; of: number }

/** The ordinal of a place: 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0])
}

/** The field one division chip shows; null is every division. */
export function inPool(entries: readonly LiveEntry[], pool: Pool | null): LiveEntry[] {
  return pool == null ? [...entries] : entries.filter(e => divisionPool(e.division) === pool)
}

/**
 * The field with `me` laid over it at `myTotal`: the screen knows its own
 * total the moment a score is typed, before the board is read again, so the
 * banner's place moves with the score rather than a few seconds behind it.
 * Null `myTotal` leaves the board as it is.
 */
export function withMine(entries: readonly LiveEntry[], me: Omit<LiveEntry, 'total'> | null, myTotal: number | null): LiveEntry[] {
  if (!me || myTotal == null) return [...entries]
  return [...entries.filter(e => e.playerId !== me.playerId), { ...me, total: myTotal }]
}

/** Everyone ranked on total, best first; ties share a place and sort by name. */
export function rankEntries(entries: readonly LiveEntry[]): (LiveEntry & Place)[] {
  return entries
    .map(e => ({ ...e, place: 1 + entries.filter(o => o.total > e.total).length, of: entries.length }))
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name))
}

/** One player's place overall and in their division, or nulls when they have no total. */
export function placesOf(entries: readonly LiveEntry[], playerId: string): { overall: Place | null; division: (Place & { pool: Pool }) | null } {
  const me = entries.find(e => e.playerId === playerId)
  if (!me) return { overall: null, division: null }
  const placeIn = (field: readonly LiveEntry[]): Place => ({ place: 1 + field.filter(o => o.total > me.total).length, of: field.length })
  const pool = divisionPool(me.division)
  return {
    overall: placeIn(entries),
    division: pool ? { ...placeIn(inPool(entries, pool)), pool } : null,
  }
}

// ─── Bots ────────────────────────────────────────────────────────────────────
// Goals to beat on the live board (Tāne, 14 Dec 2026). A bot is a colour, not a
// fake person: the "Kōwhai bot" scores Kōwhai in all ten events. Colour totals
// are already scaled for age and sex, so a bot's total means the same for
// everyone and needs no bodyweight. Each viewer gets their own three:
//   · hold: their overall colour now, the game to match;
//   · next: one colour up, the game to chase;
//   · best: their best game this year, a ghost of themselves.
// Bots are drawn in the browser only. They are never stored, never take a
// place from a real player and never appear on the Season board.

export type BotKind = 'hold' | 'next' | 'best'

export type Bot = {
  key: BotKind
  /** "Kōwhai bot", "Your best game". */
  label: string
  /** Colour total, as a player's. */
  total: number
  /** The colour it plays every event at, for hold and next; the game's colour for best. */
  rung: number
}

/** A bot playing one colour in every one of the ten events. */
export function colourBotTotal(rung: number): number {
  return gameTotalOf(rung * 10)
}

/**
 * The viewer's bots. `overallRung` is their overall colour as HOME shows it
 * (0 = Mā, no hold bot); `bestGame` is their best colour total this year in an
 * earlier game, or null. Bots with the same total collapse into the first.
 */
export function botsFor(overallRung: number, bestGame: number | null): Bot[] {
  const out: Bot[] = []
  if (overallRung > 0) {
    out.push({ key: 'hold', label: `${gradeForRung(overallRung).name} bot`, total: colourBotTotal(overallRung), rung: overallRung })
  }
  const next = Math.min(overallRung + 1, TOP_RUNG)
  if (next > overallRung) {
    out.push({ key: 'next', label: `${gradeForRung(next).name} bot`, total: colourBotTotal(next), rung: next })
  }
  if (bestGame != null && bestGame > 0) {
    // Named by its colour, never its total (Tāne, 14 Dec 2026: colours are names only).
    const rung = Math.min(TOP_RUNG, Math.floor(bestGame / 10 + 1e-9))
    out.push({ key: 'best', label: `Your best game, ${gradeForRung(rung).name}`, total: bestGame, rung })
  }
  return out.filter((b, i) => out.findIndex(o => o.total === b.total) === i)
}

export type BoardRow =
  | ({ kind: 'player' } & LiveEntry & Place)
  | ({ kind: 'bot'; wouldPlace: number } & Bot)

/**
 * The ranked field with the bots slotted in. A bot sits after every player
 * with a total at or above its own (a tie goes to the person), and carries the
 * place it would take, "would be 2nd", without taking one: players' places are
 * the same with or without bots.
 */
export function withBots(ranked: readonly (LiveEntry & Place)[], bots: readonly Bot[]): BoardRow[] {
  const rows: BoardRow[] = ranked.map(r => ({ kind: 'player' as const, ...r }))
  const sorted = [...bots].sort((a, b) => b.total - a.total)
  for (const bot of sorted) {
    const ahead = ranked.filter(r => r.total > bot.total).length
    const at = ranked.filter(r => r.total >= bot.total).length
    // After every player at or above, then after any bot already there
    // (bots go in best first, so one already there has a total at least as high).
    let idx = 0
    let players = 0
    while (idx < rows.length && players < at) {
      if (rows[idx].kind === 'player') players++
      idx++
    }
    while (idx < rows.length && rows[idx].kind === 'bot') idx++
    rows.splice(idx, 0, { kind: 'bot', ...bot, wouldPlace: ahead + 1 })
  }
  return rows
}

// ─── One event's places ──────────────────────────────────────────────────────

export type EventScore = { playerId: string; name: string; division: string | null; raw: number; label: string }

/**
 * Everyone's best score on one event, best first, with places (ties share).
 * Raw scores: an event's place is what was done, as compute_event_placements
 * ranks it, not a colour.
 */
export function eventPlaces(
  rows: readonly { player_id: string | null; player_name: string; raw_score: number; score_label: string }[],
  divisionOf: (playerId: string) => string | null,
  pool: Pool | null,
): (EventScore & Place)[] {
  const best = new Map<string, EventScore>()
  for (const r of rows) {
    if (!r.player_id) continue
    const division = divisionOf(r.player_id)
    if (pool != null && divisionPool(division) !== pool) continue
    const was = best.get(r.player_id)
    if (!was || r.raw_score > was.raw) {
      best.set(r.player_id, { playerId: r.player_id, name: r.player_name, division, raw: r.raw_score, label: r.score_label })
    }
  }
  const field = [...best.values()]
  return field
    .map(e => ({ ...e, place: 1 + field.filter(o => o.raw > e.raw).length, of: field.length }))
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name))
}
