// ─── The live game board: places ────────────────────────────────────────────
// A game's place is its colour-total place (v0.47.0.0). Until v0.77.0.0 there
// was no place until the game closed, because a colour total needs each
// player's private bodyweight. Now the server works the totals out
// (app/api/games/[sessionId]/board/route.ts) and sends back totals only; this
// file is the pure half: places, division places, the banner's best and worst
// event, and one event's places. (Bots, v0.77.0.0, were taken out in v0.77.1.0.)
//
// Pure: no React, no Supabase, so it is tested in __tests__/liveGameBoard.test.ts.

import { divisionPool } from './rating'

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

// ─── Best and worst event ────────────────────────────────────────────────────
// The banner's COLOURS column (Tāne, 14 Dec 2026): the game colour, then the
// best and worst event played so far, each with its colour. Ties go to the
// first in the order given (the page passes them in domain order). One event
// played is only a best: there is nothing to compare it to.

export type EventColour = { name: string; rung: number }

export function bestAndWorst(played: readonly EventColour[]): { best: EventColour | null; worst: EventColour | null } {
  if (played.length === 0) return { best: null, worst: null }
  let best = played[0]
  let worst = played[0]
  for (const ev of played) {
    if (ev.rung > best.rung) best = ev
    if (ev.rung < worst.rung) worst = ev
  }
  return { best, worst: played.length > 1 ? worst : null }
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
