// ─── What a win/draw/loss event's button says about the win ladder ───────────
// On an event topped by a Game rung (or graded on games alone) a button says
// how far the next colour is on that event's win ladder (lib/winLadder.ts):
// "1 win to Kahurangi", "3 wins to Parahi", "Taniwha" at the top, or, where
// the hidden rating is holding the ladder, "Beat a named opponent to climb".
// Colour names only, never a number for a colour (v0.76.0.0); until v0.80.0.0
// it showed the rating itself ("Rating 1,148").
//
// The count assumes each win counts once. A win over a higher colour, or a
// streak, can count double, so it is the most wins it can take.
//
// Pure, so the wording is tested.

import { STANDARDS } from './standards'
import { TOP_RUNG, gradeForRung } from './grading'
import { LADDER_FIRST_WIN, winsToReach } from './winLadder'
import type { EventData } from './eventData'
import type { SportRating } from './headToHead'

export type GameEventLine =
  | { wins: number; next: number }
  | { top: true }
  | { held: true }

/** Is this event decided by games: topped by a Game rung, or graded on games alone? */
export function isGameEvent(ev: EventData | undefined): boolean {
  const s = ev ? STANDARDS[ev.slug] : undefined
  return !!s && (s.game || s.kind === 'rating')
}

/**
 * The line for one event, or null when it is not a game event or the ratings
 * could not be loaded (a failed read says nothing rather than a wrong count).
 * `ratings` is keyed by event name, as ratingsFor keys its sports.
 */
export function gameEventLine(
  ev: EventData | undefined,
  ratings: ReadonlyMap<string, SportRating> | null,
  held = 0,
): GameEventLine | null {
  if (!ev || !ratings || !isGameEvent(ev)) return null
  const place = ratings.get(ev.name)?.ladder
  // `held` is the colour the event already shows (a drill can give Kahurangi
  // before any win): the line names the first colour above it.
  const rung = place?.rung ?? 0
  if (Math.max(rung, held) >= TOP_RUNG) return { top: true }
  if (place?.gated && rung >= held) return { held: true }
  const next = Math.max(rung < LADDER_FIRST_WIN ? LADDER_FIRST_WIN : rung + 1, held + 1)
  return { wins: winsToReach(place, next), next }
}

/** "1 win to Kahurangi", "3 wins to Parahi", "Taniwha" or "Beat a named opponent to climb". */
export function gameEventLineText(line: GameEventLine): string {
  if ('top' in line) return gradeForRung(TOP_RUNG).name
  if ('held' in line) return 'Beat a named opponent to climb'
  return `${line.wins} win${line.wins === 1 ? '' : 's'} to ${gradeForRung(line.next).name}`
}
