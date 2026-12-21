// ─── The win ladder ──────────────────────────────────────────────────────────
// Tāne, 21 Dec 2026: the head-to-head domains (Control, Coordination, Aim, and
// most of Speed and Power) were far harder to colour than the rest. A colour
// above Kahurangi came only from an Elo rating, and Elo in a pool this small
// barely moves: winning every game against average players, Poroporo took six
// straight wins, Kōura about 88 and Taniwha about 285, in ONE sport. In 2026
// nobody passed Parahi from games, and no one held Poroporo in Control,
// Coordination or Aim.
//
// So game events climb like a ranked online game: every win moves you up.
//
//   · Per EVENT, like the rating it replaces (Tāne: not one ladder per domain).
//   · A first game puts you on Kākāriki, a first win on Kahurangi. From there
//     each colour takes a set number of wins (STARS): 2, 3, 4, 5, 6 and 8, so
//     28 wins from Kahurangi to Taniwha (Tāne: "about 30").
//   · A win counts double over someone at a higher colour on this ladder, and
//     from the third win in a row below Kōura. Never more than double.
//   · A loss or a draw never costs a star (Tāne, 3 Nov 2026: nobody should be
//     put off entering). It ends a streak.
//   · EVERY RESULT LOGGED AT AN OFFICIAL GAME COUNTS, opponent named or not
//     (Tāne, 21 Dec 2026). In 2026 there were 629 such results against 54
//     games both sides recorded; the rating saw almost none of them. A
//     Kaiārahi is in the room. This is deliberately wider than the rating,
//     which still needs both sides' word (decided 22 Sept 2026).
//
// Guards, because a ladder that climbs on wins can be farmed:
//   · at most MAX_WINS_PER_GAME counted wins per event in one official game;
//   · at most MAX_WINS_PER_OPPONENT_DAY over the same opponent in one NZ day;
//   · the hidden working rating (lib/headToHead.ts) still measures who is
//     really good. The ladder never climbs more than GATE_COLOURS above the
//     colour that rating gives, and a player with no rated game counts as
//     Kahurangi there. So past Hiriwa you climb only by beating opponents who
//     record the game too. In the 2026 replay the gate held back one player.
//
// The ladder is lifetime, like the rating: the wins behind it carry into a new
// year, and its colour counts in a year the player plays that event
// (gradeStateFrom). A colour is never taken back, so a held colour cannot fall.
//
// Pure: no React, no Supabase. Simulated on the 2026 results before it was
// built: 53 player-event colours at Poroporo or above, against 4 from the
// rating.

import { DRILL_CAP, TOP_RUNG, exactFrom, ratingRung, ratingExact } from './grading'
import { reconcileGames, type MatchRow, type PlainGameResult } from './matches'
import { workingRatingHistory, type RatingPoint, type SportRating } from './headToHead'
import { toNZDateString } from './dates'

/** Kākāriki: a game played, no win yet. */
export const LADDER_FIRST_GAME = DRILL_CAP - 1
/** Kahurangi: a first win. */
export const LADDER_FIRST_WIN = DRILL_CAP
/** Wins to climb out of each colour from Kahurangi up: index 0 is Kahurangi to Poroporo. */
export const STARS: readonly number[] = [2, 3, 4, 5, 6, 8]
/** Kōura: a streak stops paying double from here up. */
export const STREAK_BELOW = 10
/** The win in a row from which a streak counts double. */
export const STREAK_FROM = 3
export const MAX_WINS_PER_GAME = 3
export const MAX_WINS_PER_OPPONENT_DAY = 2
/** How many colours above the hidden rating's colour the ladder may climb. */
export const GATE_COLOURS = 3

/** Stars needed to leave colour `rung`; 0 at Taniwha or below Kahurangi. */
export function starsToLeave(rung: number): number {
  return rung >= LADDER_FIRST_WIN && rung < TOP_RUNG ? STARS[rung - LADDER_FIRST_WIN] : 0
}

/** One player's place on one event's ladder. */
export type LadderPlace = {
  /** The colour: Kākāriki after a first game, Kahurangi after a first win, up to Taniwha. */
  rung: number
  /** Stars toward the next colour. */
  stars: number
  /** Stars the next colour takes from this one; 0 at Taniwha or before a win. */
  need: number
  /** Wins that counted toward the ladder (after the guards). */
  wins: number
  /** Games played: wins, draws and losses. */
  games: number
  /** True when the hidden-rating gate is holding the ladder at this colour. */
  gated: boolean
}

/** The exact score a place gives: 7.5 is halfway through Poroporo. */
export function ladderExact(p: LadderPlace): number {
  if (p.rung >= TOP_RUNG || p.need === 0) return p.rung
  return exactFrom(p.rung, p.stars / p.need)
}

/** Wins still needed for the next colour if each counts once; 0 at Taniwha. */
export function winsToNext(p: LadderPlace): number {
  if (p.rung < LADDER_FIRST_WIN) return 1
  return p.need === 0 ? 0 : p.need - p.stars
}

/**
 * Wins, each counting once, to take the ladder from `place` (none yet:
 * undefined) to colour `target`. 0 when already there.
 */
export function winsToReach(place: LadderPlace | undefined, target: number): number {
  const goal = Math.min(TOP_RUNG, target)
  if (!place || place.rung < LADDER_FIRST_WIN) {
    if (goal <= LADDER_FIRST_WIN) return goal > (place?.rung ?? 0) ? 1 : 0
    return 1 + winsToReach({ rung: LADDER_FIRST_WIN, stars: 0, need: starsToLeave(LADDER_FIRST_WIN), wins: 1, games: 1, gated: false }, goal)
  }
  if (place.rung >= goal) return 0
  let total = starsToLeave(place.rung) - place.stars
  for (let r = place.rung + 1; r < goal; r++) total += starsToLeave(r)
  return total
}

type Result = 'win' | 'draw' | 'loss'
type LadderGame = {
  at: number
  event: string
  player: string
  result: Result
  /** The other side's players, when named and agreed; null for a plain result. */
  opponents: string[] | null
  session: string | null
}

const resultOf = (outcome: MatchRow['outcome'], side: 'a' | 'b'): Result =>
  outcome === 'draw' ? 'draw' : outcome === side ? 'win' : 'loss'

/**
 * Every result the ladder counts, oldest first. `matches` are the corroborated
 * matches (loadMatchesChecked), `plain` every win, draw or loss logged without
 * a match of its own, `voids` the voided sessions.
 */
function ladderGames(
  matches: readonly MatchRow[],
  plain: readonly PlainGameResult[],
  voids: ReadonlySet<string> | null,
): LadderGame[] {
  const voided = (s: string | null) => !!s && !!voids?.has(s)
  const byId = new Map(matches.map(m => [m.id, m]))
  // A plain result already backing a game (corroborate) is that game.
  const used = new Set(matches.filter(m => m.id.startsWith('plain:')).map(m => m.id.slice(6)))
  const out: LadderGame[] = []
  for (const g of reconcileGames(matches)) {
    if (voided(g.session_id)) continue
    const at = Date.parse(byId.get(g.matchIds[0])!.created_at)
    const { a, b } = g.sides
    if (!a.length || !b.length || a.some(id => b.includes(id))) continue
    if (g.status === 'agreed' || g.status === 'settled') {
      for (const id of a) out.push({ at, event: g.event_name, player: id, result: resultOf(g.outcome, 'a'), opponents: [...b], session: g.session_id })
      for (const id of b) out.push({ at, event: g.event_name, player: id, result: resultOf(g.outcome, 'b'), opponents: [...a], session: g.session_id })
    } else if (g.status === 'unconfirmed' && g.session_id) {
      // One side's word at an official game: that side's own result, as if
      // they had not named anyone. Side a holds the recorder.
      for (const id of a) out.push({ at, event: g.event_name, player: id, result: resultOf(g.outcome, 'a'), opponents: null, session: g.session_id })
    }
    // Disputed: neither side's word counts until a Kaiārahi settles it.
  }
  for (const r of plain) {
    if (used.has(r.id) || voided(r.session_id)) continue
    out.push({ at: Date.parse(r.created_at), event: r.event_name, player: r.player_id, result: r.result_type, opponents: null, session: r.session_id })
  }
  return out.sort((x, y) => x.at - y.at)
}

/** The colour the hidden rating gave at `at`, or Kahurangi before any rated game. */
function ratedColourAt(history: readonly RatingPoint[] | undefined, at: number): number {
  let last: RatingPoint | undefined
  for (const p of history ?? []) { if (p.at > at) break; last = p }
  return last ? ratingRung(last.rating, last.games) : LADDER_FIRST_WIN
}

/**
 * Every player's place on every event's ladder, keyed by event name, then
 * player id. Replays every counted result in order, so a bonus for beating a
 * higher colour reads the opponent's colour at the time.
 */
export function climbLadders(
  matches: readonly MatchRow[],
  plain: readonly PlainGameResult[] = [],
  voids: ReadonlySet<string> | null = null,
): Map<string, Map<string, LadderPlace>> {
  const history = workingRatingHistory(matches)
  const out = new Map<string, Map<string, LadderPlace>>()
  const streak = new Map<string, number>()
  const perGame = new Map<string, number>()
  const perOpponent = new Map<string, number>()
  const placeOf = (event: string, player: string): LadderPlace =>
    out.get(event)?.get(player) ?? { rung: 0, stars: 0, need: 0, wins: 0, games: 0, gated: false }

  for (const g of ladderGames(matches, plain, voids)) {
    const key = `${g.event}|${g.player}`
    const before = placeOf(g.event, g.player)
    const p: LadderPlace = { ...before, games: before.games + 1 }
    const save = () => {
      let ev = out.get(g.event)
      if (!ev) { ev = new Map(); out.set(g.event, ev) }
      ev.set(g.player, p)
    }

    if (g.result !== 'win') {
      streak.set(key, 0)
      if (p.rung === 0) p.rung = LADDER_FIRST_GAME
      save()
      continue
    }

    // The guards: a win past them is still a game played, and keeps a streak.
    const gameKey = g.session ? `${key}|${g.session}` : null
    const oppKey = g.opponents ? `${key}|${[...g.opponents].sort().join(',')}|${toNZDateString(new Date(g.at))}` : null
    const inGame = gameKey ? perGame.get(gameKey) ?? 0 : 0
    const vsOpp = oppKey ? perOpponent.get(oppKey) ?? 0 : 0
    if (gameKey) perGame.set(gameKey, inGame + 1)
    if (oppKey) perOpponent.set(oppKey, vsOpp + 1)
    const run = (streak.get(key) ?? 0) + 1
    streak.set(key, run)
    if (inGame >= MAX_WINS_PER_GAME || vsOpp >= MAX_WINS_PER_OPPONENT_DAY) {
      if (p.rung === 0) p.rung = LADDER_FIRST_GAME
      save()
      continue
    }
    p.wins++

    if (p.rung < LADDER_FIRST_WIN) {
      p.rung = LADDER_FIRST_WIN
      p.stars = 0
    } else {
      const overHigher = !!g.opponents?.some(id => placeOf(g.event, id).rung > before.rung)
      const onStreak = run >= STREAK_FROM && p.rung < STREAK_BELOW
      p.stars += overHigher || onStreak ? 2 : 1
      while (p.rung < TOP_RUNG && p.stars >= starsToLeave(p.rung)) {
        p.stars -= starsToLeave(p.rung)
        p.rung++
      }
      if (p.rung >= TOP_RUNG) p.stars = 0
    }

    // The gate: never more than GATE_COLOURS above what the rating says now.
    // At the cap the climb stops: stars toward a colour it cannot reach would
    // only mislead. A colour already above the cap (the rating has fallen
    // since) is kept; the gate never takes anything back.
    const cap = Math.max(LADDER_FIRST_WIN, ratedColourAt(history.get(key), g.at) + GATE_COLOURS)
    p.gated = cap < TOP_RUNG && p.rung >= cap
    if (p.gated) {
      if (before.rung >= cap) { p.rung = before.rung; p.stars = before.stars }
      else { p.rung = cap; p.stars = 0 }
    }
    p.need = starsToLeave(p.rung)
    save()
  }
  return out
}

/**
 * The colour a game event's games give: the win ladder's, or, for a rating
 * read without one (an old caller, a test), the rating's own as before
 * v0.80.0.0. 0 with nothing played.
 */
export function gameColourOf(r: SportRating | undefined): number {
  if (!r) return 0
  return r.ladder ? r.ladder.rung : ratingRung(r.rating, r.games)
}

/** The exact score a game event's games give, as gameColourOf. */
export function gameExactOf(r: SportRating | undefined): number {
  if (!r) return 0
  return r.ladder ? ladderExact(r.ladder) : ratingExact(r.rating, r.games)
}
