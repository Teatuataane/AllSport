// ─── A player's grades ───────────────────────────────────────────────────────
// Joins the pieces for one player: the compiled standards (lib/standards.ts),
// the rules (lib/grading.ts) and the head-to-head rating (lib/headToHead.ts).
//
// Pure — no React, no Supabase — so the player's own view and the kaiwhakawā's
// release panel compute the same answer from the same rows, and so it is unit
// tested against the real roster and the real standards.

import { EVENTS, getEventByName, decodeDistanceEffort, isTimedEffort, DT_CAP, type EventData } from './eventData'
import { STANDARDS } from './standards'
import { isGameTier } from './eventKinds'
import {
  ageBand, rungForScore, rungForCompound, isCompoundMode, ratioThresholdsKg, gameEventRung, compoundLadderAt,
  exactForScore, exactForCompound, tierBwLadderAt,
  domainGrade, overallGrade, colourGate, DRILL_CAP, DOMAIN_COUNT,
  type AgeBand, type DomainGradeResult, type OverallGradeResult, type ColourGate,
} from './grading'
import type { SportRating } from './headToHead'
import { gameColourOf, gameExactOf } from './winLadder'
import { ageInYear } from './seasonYear'
import { colourAllowance, scaledLadder } from './scaling'

export type GradePlayer = {
  division: string | null
  /**
   * The age the ladder is shifted for: the age the player turns in the year
   * being graded. Build it with playerInYear from the age today and the birth
   * year; a raw age today is only right for the current year after a birthday.
   */
  ageYears: number | null
  /** players_public.birth_year. Undefined against a database without it. */
  birthYear?: number | null
  /** The registration answer. Only read for juniors, who share one division. */
  gender: string | null
}

/** The player as graded in `year`: aged as they turn that year. */
export function playerInYear<P extends GradePlayer>(p: P, year: number): P {
  return { ...p, ageYears: ageInYear(p, year) }
}

/**
 * Where a result came from. A game result was played in an official session; a
 * logged workout is WITNESSED when a kaiwhakawā logged it for the player, and
 * SOLO otherwise. Every source counts toward the standards (workout logging,
 * decision 1); the release panel shows which, so the kaiwhakawā can moderate.
 */
export type EvidenceSource = 'game' | 'witnessed' | 'solo'

export type GradeResultRow = {
  event_name: string
  raw_score: number | null
  weight_kg: number | null
  difficulty_tier: string | null
  source?: EvidenceSource
  /**
   * The player's bodyweight in kilograms ON THE DAY this row was scored: their
   * most recent declaration at or before the row's own day, resolved in
   * lib/loadGrades.ts. Null or undefined means they had declared nothing by
   * then, so a ratio event this row belongs to cannot be graded.
   *
   * Per-row rather than per-player because a declaration is dated and pinned
   * server-side: grading an old lift against today's number would let one
   * entry re-price a whole domain, which is what the band on /profile allowed.
   */
  bodyweightKg?: number | null
  /**
   * The score as it was written at the time ("100kg × 5 · est. 1RM 112.5kg").
   * Display only: HOME prefers it over re-formatting raw_score, because for a
   * natural-format entry raw_score is a CONVERSION and must read as one.
   */
  score_label?: string | null
  /** Metres a distance effort covered: the low colours of a distance event ask only this. */
  distance_m?: number | null
}

export type EventGrade = {
  slug: string
  /** 0 = below Kiwikiwi, or never played. Always whole: the colour held. */
  rung: number
  /**
   * The EXACT score (Scoring v2, 15 Oct 2026): `rung` plus how far the best
   * effort sits toward the next colour, in hundredths (exactForScore,
   * exactForCompound, ratingExact), or a half step's credit where that is
   * more. What the event is worth in the domain average and a game's colour
   * total. Never conferred as a colour. Absent when it adds nothing to `rung`.
   */
  exact?: number
  /**
   * False when this event leaves the domain's denominator entirely: it has no
   * standard, or it is rating-only and the player holds no rating colour yet.
   *
   * A strength event with no declared bodyweight is NOT one of these. It stays
   * gradeable, scores 0, and sets `bodyweightBlocked` instead.
   */
  gradeable: boolean
  /**
   * A ratio standard the player has declared no bodyweight for. Counts as
   * unmet, stays in the denominator, and tells the domain why it has no colour.
   */
  bodyweightBlocked?: boolean
  played: boolean
  /** Where the result behind `rung` came from. Absent when nothing earns a colour, or the rows carry no source. */
  source?: EvidenceSource
  /**
   * The drill score shown beside the colour on HOME: the row that earned
   * `rung`, or the best row when none earns anything. Display only — nothing
   * grades on it.
   */
  best?: Pick<GradeResultRow, 'raw_score' | 'weight_kg' | 'difficulty_tier' | 'score_label'>
  /** The head-to-head rating, when the player has one in this sport. */
  rating?: SportRating
}

export type PlayerGrades = {
  band: AgeBand
  ladder: 'M' | 'F'
  events: Map<string, EventGrade>
  domains: DomainGradeResult[]
  overall: OverallGradeResult
}

/**
 * Which of an event's two ladders applies. Adults take it from their division.
 * Juniors all play in one division, so their registration answer decides.
 *
 * A junior who answered "Other" has neither, and takes the boys' standards
 * (Tāne, 16 September 2026).
 *
 * Under 12 (turning 11 or younger in the year graded), boys and girls perform
 * much the same, so they share one list: the boys' (Open) list, which the
 * junior age allowance is measured against (Tāne, 21 Oct 2026). A junior with
 * no date of birth keeps the list their answer gives.
 */
export function ladderFor(p: Pick<GradePlayer, 'division' | 'gender'> & { ageYears?: number | null }): 'M' | 'F' {
  const d = p.division ?? ''
  if (p.ageYears != null && p.ageYears < 12) return 'M'
  if (/Women/.test(d)) return 'F'
  if (/Men/.test(d)) return 'M'
  return /^f/i.test(p.gender ?? '') ? 'F' : 'M'
}

/** Is this row a Game-rung result (a win, draw or loss) rather than a drill? */
const isGameRow = (ev: EventData, row: GradeResultRow) => isGameTier(ev, row.difficulty_tier)

/**
 * A tiered row grades only when its stored level IS the ladder's level at the
 * band its raw_score sits in. A ladder change moves the bands, and until its
 * migration moves the old rows (or if a stale app writes one) a row reads as a
 * different level: in Sept 2026 an old 'L-Sit' at band 4 read as the new
 * 'V Sit' and graded Taniwha, and auto-conferral never takes a colour back.
 * A row with no stored level grades as before.
 */
const onCurrentLadder = (ev: EventData, row: GradeResultRow) => {
  // The same trap without a stored level to catch it (9 Oct 2026): Running,
  // Cycling and the ergs were laddered by distance until 5 Oct, so an old 1km
  // row sat at band 2 (raw ~29,700). The new code went live a day before the
  // migration re-encoded those rows, read 29,700 against 1km standards topping
  // out under 10,000, and conferred Taniwha on every one: an Endurance colour
  // no score supports. A distance score past its ladder's top band is never
  // one the current encoding wrote, so it does not grade.
  if (ev.inputMode === 'distance+time' && row.raw_score != null &&
    row.raw_score >= Math.max(1, ev.difficultyTiers?.length ?? 0) * DT_CAP) return false
  // A level on an event that has none (3 Nov 2026): Sandbag to Shoulder lost its
  // levels to an estimated 1RM, so an old "25kg · 18 reps" row at 20,018 would read
  // as a 20-tonne lift in the gap before its migration re-encodes it.
  if (!ev.difficultyTiers?.length && row.difficulty_tier != null && row.raw_score != null) return false
  if (!ev.difficultyTiers?.length || row.difficulty_tier == null || row.raw_score == null) return true
  return ev.difficultyTiers[Math.floor(row.raw_score / 10000)]?.name === row.difficulty_tier
}

/** What an event is worth in an average or a total: its exact score, never less than its colour. */
export function eventCredit(g: Pick<EventGrade, 'rung' | 'exact'>): number {
  return Math.max(g.rung, g.exact ?? 0)
}

/** The colour one player's rows earn in one event. */
/**
 * What a lift is worth against a ratio standard: its ESTIMATED 1RM, which is
 * the row's raw_score (a strength row stores estimatedOneRm since 29 Sept 2026,
 * and 20260928201510 re-encoded history). weight_kg is the load actually on the
 * bar, kept for the record, and only a fallback for a row with no score.
 */
export function liftKg(r: { raw_score: number | null; weight_kg: number | null }): number {
  const raw = r.raw_score
  if (raw != null && Number.isFinite(raw) && raw > 0) return raw
  return r.weight_kg ?? 0
}

export function eventGrade(
  ev: EventData,
  rows: readonly GradeResultRow[],
  p: GradePlayer,
  rating?: SportRating,
): EventGrade {
  const allowance = colourAllowance(p, ev)
  const low = Math.floor(allowance)
  const lower = eventGradeAt(ev, rows, p, low, rating)
  if (allowance === low) return lower
  // A half allowance (Tāne, 20 Oct 2026): the exact score at the whole step
  // below and at the whole step above, averaged. The colour held is its whole
  // part, so a half is worth half a colour on the exact score and, past the
  // middle of a colour, the colour itself. Everything else (the best row, a
  // bodyweight block) comes from the step below unless the colour rose.
  const upper = eventGradeAt(ev, rows, p, low + 1, rating)
  const mean = (eventCredit(lower) + eventCredit(upper)) / 2
  const rung = Math.max(lower.rung, Math.min(upper.rung, Math.floor(mean + 1e-9)))
  const exact = Math.floor(mean * 100 + 1e-9) / 100
  const base = rung > lower.rung ? upper : lower
  const { exact: _drop, ...rest } = base
  void _drop
  return { ...rest, rung, ...(exact > rung ? { exact } : {}) }
}

/** The colour one player's rows earn in one event with the ladder moved `shift` whole colours. */
function eventGradeAt(
  ev: EventData,
  rows: readonly GradeResultRow[],
  p: GradePlayer,
  shift: number,
  rating?: SportRating,
): EventGrade {
  const s = STANDARDS[ev.slug]
  const band = shift
  // The win ladder's colour since v0.80.0.0 (lib/winLadder.ts), the rating's before.
  const rated = gameColourOf(rating)
  const drillRows = rows.filter(r => r.raw_score != null && !isGameRow(ev, r) && onCurrentLadder(ev, r))
  const played = rows.length > 0 || !!rating

  const pick = (r: GradeResultRow | undefined) =>
    r ? { best: { raw_score: r.raw_score, weight_kg: r.weight_kg, difficulty_tier: r.difficulty_tier, ...(r.score_label ? { score_label: r.score_label } : {}) } } : {}
  const topRow = maxBy(drillRows, r => r.raw_score!)
  const withRating = rating ? { rating } : {}
  if (!s) return { slug: ev.slug, rung: 0, gradeable: false, played, ...pick(topRow), ...withRating }
  // Wrestling: no fair solo drill, so its only colours are rating colours,
  // and a rating only comes from matches recorded in official sessions.
  if (s.kind === 'rating') {
    const ex = gameExactOf(rating)
    return { slug: ev.slug, rung: rated, ...(ex > rated ? { exact: ex } : {}), gradeable: true, played, ...withRating, ...(rated ? { source: 'game' as const } : {}) }
  }

  const ladder = scaledLadder(ev, s, p)
  let drill = 0
  let exact = 0
  let bestRow: GradeResultRow | undefined
  if (s.kind === 'ratio') {
    // Each lift is graded against ITS OWN bodyweight, so the heaviest lift is
    // no longer necessarily the best one: 95kg at 70kg bodyweight beats 100kg
    // at 100kg. Rank by the rung each row reaches, earliest winning a tie,
    // which is what maxBy did before.
    const ratios = ladder.map(r => r || null)
    let anyBw = false
    for (const r of drillRows) {
      const bw = r.bodyweightKg
      if (bw == null || !(bw > 0)) continue
      anyBw = true
      const kg = liftKg(r)
      // The empty bar is Kiwikiwi, and it means a lift that happened: never a 0.
      if (kg <= 0) continue
      const kgs = ratioThresholdsKg(ratios, bw)
      const rung = rungForScore(kg, kgs, band)
      if (rung > drill) { drill = rung; bestRow = r }
      exact = Math.max(exact, exactForScore(kg, kgs, band))
    }
    // They lifted, and NOTHING they lifted carries a bodyweight. The event
    // counts as UNMET and stays in the domain's denominator — it does not leave
    // it. Dropping it is what made skipping the question the winning move: 12
    // of Strength's 14 events are ratio standards, so an undeclared
    // player had the domain judged on 2 events needing 1, against a declared
    // player's 6 of 14.
    //
    // Only when they have actually lifted. An event nobody has played is not
    // blocked by anything, it is unplayed, and saying otherwise would tell a
    // brand new player their strength domain is waiting on a number when it is
    // waiting on them turning up.
    if (!anyBw && drillRows.length > 0) {
      return { slug: ev.slug, rung: 0, gradeable: true, bodyweightBlocked: true, played, ...pick(topRow) }
    }
  } else if (isCompoundMode(ev.inputMode)) {
    // A colour needs its load AND its time, reps or distance (rungForCompound),
    // so the heaviest effort is not necessarily the best one: rank rows by the
    // rung they reach, earliest winning a tie, as for lifts. The colour held
    // is the best rung; the exact score is the best row's exact score (the
    // weaker part's progress, never under a half step), which can come from
    // a different row (a heavy short hold beside a light full one).
    //
    // Since the 12 Oct 2026 review some of these ladders write the load as a
    // share of bodyweight (s.bwLoad): each row reads it in kilograms at its own
    // day's bodyweight, and with no bodyweight on any row the event is unmet
    // and blocked, exactly as for a lift.
    let anyBw = false
    for (const r of drillRows) {
      const rowLadder = compoundLadderAt(ev.inputMode, ladder, s.bwLoad, r.bodyweightKg)
      if (!rowLadder) continue
      anyBw = true
      const rung = rungForCompound(ev.inputMode, r.raw_score!, rowLadder, band)!
      if (rung > drill) { drill = rung; bestRow = r }
      exact = Math.max(exact, exactForCompound(ev.inputMode, r.raw_score!, rowLadder, band))
    }
    if (s.bwLoad && !anyBw && drillRows.length > 0) {
      return { slug: ev.slug, rung: 0, gradeable: true, bodyweightBlocked: true, played, ...pick(topRow) }
    }
  } else if (s.bwTier != null) {
    // A weighted level written as shares of bodyweight (3 Nov 2026): each row
    // reads it at its own day's bodyweight, as a lift does. The levels under it
    // need no bodyweight, so nothing here is ever blocked.
    for (const r of drillRows) {
      const rowLadder = tierBwLadderAt(ladder, s.bwTier, r.bodyweightKg)
      const rung = rungForScore(r.raw_score!, rowLadder, band)
      if (rung > drill || !bestRow) { drill = rung; bestRow = rung > 0 ? r : bestRow }
      exact = Math.max(exact, exactForScore(r.raw_score!, rowLadder, band, { tiered: true }))
    }
  } else if (drillRows.length || s.steps) {
    // An effort short of a distance event's reference ranks on its estimate
    // but never earns a colour (Tāne, 9 Oct 2026): the colour needs the full
    // distance. estimateRung in lib/scoreColour.ts says what it points to.
    const colourRows = ev.inputMode === 'distance+time'
      ? drillRows.filter(r => !decodeDistanceEffort(r.raw_score!).estimated)
      : drillRows
    bestRow = maxBy(colourRows, r => r.raw_score!)
    drill = bestRow ? rungForScore(bestRow.raw_score!, ladder, band, s.game ? { cap: DRILL_CAP } : {}) : 0
    exact = bestRow ? exactForScore(bestRow.raw_score!, ladder, band, {
      ...(s.game ? { cap: DRILL_CAP } : {}),
      tiered: !!ev.difficultyTiers?.length,
      timed: ev.inputMode === 'distance+time' || isTimedEffort(ev.slug),
    }) : 0
    // Distance steps (3 Nov 2026): a low colour asks only for the metres, in any
    // time, so even a short effort with no score earns one. The full distance
    // meets every step, and the timed colours above them still need its time.
    if (s.steps) {
      if (bestRow) drill = Math.max(drill, s.steps.length)
      for (const r of rows) {
        if (isGameRow(ev, r) || !onCurrentLadder(ev, r)) continue
        const metres = r.distance_m ?? 0
        if (!(metres > 0)) continue
        const step = s.steps.filter(m => metres >= m).length
        if (step > drill) { drill = step; bestRow = r }
      }
      if (drill <= s.steps.length) exact = drill
    }
  }

  const rung = s.game ? gameEventRung(drill, rated) : drill
  if (s.game) exact = Math.max(Math.min(exact, DRILL_CAP), gameExactOf(rating))
  // The rating comes from recorded matches, which only official sessions hold.
  const source = rung === 0 ? undefined : s.game && rated >= rung && rated > Math.min(drill, DRILL_CAP) ? 'game' : bestRow?.source
  // A lift's best is the row that reached the highest rung, not the heaviest,
  // since each is graded against its own bodyweight. With no rung, the best
  // raw_score, the same order /prs sorts on: the heaviest LOAD is not the best
  // estimated 1RM once natural formats convert sets (100kg × 1 vs 90kg × 8).
  const shown = bestRow ?? topRow
  // Compound modes are never Game-rung events, so `rung` is `drill` here.
  return { slug: ev.slug, rung, ...(exact > rung ? { exact } : {}), gradeable: true, played, ...pick(shown), ...withRating, ...(source ? { source } : {}) }
}

/** The row with the highest key; the earliest on a tie. */
function maxBy<T>(rows: readonly T[], key: (r: T) => number): T | undefined {
  let best: T | undefined
  for (const r of rows) if (best === undefined || key(r) > key(best)) best = r
  return best
}

/**
 * Every colour a player holds by the standards: per event, per domain, overall.
 *
 * `results` must be the player's own rows from sessions that count — see
 * voidedSessionIds. `ratings` is the player's rating per sport (event name).
 * `exemptions` are coach-confirmed event slugs, which leave their domain.
 * `games` is official games played, which caps the overall colour.
 */
export function computePlayerGrades(input: {
  player: GradePlayer
  results: readonly GradeResultRow[]
  ratings: ReadonlyMap<string, SportRating>
  exemptions: ReadonlySet<string>
  games: number
}): PlayerGrades {
  const byEvent = new Map<string, GradeResultRow[]>()
  for (const r of input.results) {
    // Resolved by name, like /prs: a retired event's rows match nothing and are skipped.
    const ev = getEventByName(r.event_name)
    if (!ev) continue
    const list = byEvent.get(ev.slug) ?? []
    list.push(r)
    byEvent.set(ev.slug, list)
  }

  const events = new Map<string, EventGrade>()
  for (const ev of EVENTS) {
    events.set(ev.slug, eventGrade(ev, byEvent.get(ev.slug) ?? [], input.player, input.ratings.get(ev.name)))
  }

  const domains: DomainGradeResult[] = []
  for (let d = 1; d <= DOMAIN_COUNT; d++) {
    const inDomain = EVENTS.filter(e => e.domainNumber === d)
    // An event leaves the denominator when this player cannot be graded in it
    // (a lift with no band). A rating-only event starts out of it too: without
    // that, a player who never wrestles would carry a zero in Control that no
    // drill could ever lift. It joins below only where it helps.
    const ratingOnly = (slug: string) => STANDARDS[slug]?.kind === 'rating'
    const ungradeable = new Set(inDomain.filter(e => !events.get(e.slug)!.gradeable || ratingOnly(e.slug)).map(e => e.slug))
    // Kept OUT of `ungradeable` on purpose: these stay in the denominator.
    const bodyweightBlocked = new Set(
      inDomain.filter(e => events.get(e.slug)!.bodyweightBlocked).map(e => e.slug),
    )
    const rungByEvent = new Map(inDomain.map(e => [e.slug, eventCredit(events.get(e.slug)!)]))
    const gradeWithout = (out: ReadonlySet<string>) => domainGrade({
      domainNumber: d,
      eventSlugs: inDomain.map(e => e.slug),
      ungradeable: out,
      bodyweightBlocked,
      unavailable: input.exemptions,
      rungByEvent,
    })
    // A rating-only event counts only if it does not pull the average down, so
    // playing a game and losing can never lower a domain (Tāne, 3 Nov 2026). In
    // Speed, with four events open to everyone, a rated Tag game made it five
    // and took four Kahurangi from a colour of 6 to 5. Best rating first.
    let domain = gradeWithout(ungradeable)
    const rated = inDomain
      .filter(e => ratingOnly(e.slug) && events.get(e.slug)!.gradeable && events.get(e.slug)!.rung > 0)
      .sort((x, y) => rungByEvent.get(y.slug)! - rungByEvent.get(x.slug)!)
    for (const e of rated) {
      ungradeable.delete(e.slug)
      const trial = gradeWithout(ungradeable)
      if (trial.average >= domain.average) domain = trial
      else ungradeable.add(e.slug)
    }
    domains.push(domain)
  }

  return {
    band: ageBand(input.player.division, input.player.ageYears),
    ladder: ladderFor(input.player),
    events,
    domains,
    overall: overallGrade(domains, input.games),
  }
}

/**
 * Sessions whose results must not grade anyone: VOIDED ones.
 *
 * LEGACY RULE, kept only as the fallback in `voidedSessions` below. A void
 * closes the session and stamps points_awarded_at together, and the award
 * trigger then writes nothing, so a voided session is closed, stamped, and has
 * no row carrying points. Once points stopped being written (September 2026)
 * EVERY finished game fits that description, so this rule is only correct
 * against a database from before `sessions.voided_at` existed.
 */
export function voidedSessionIds(
  sessions: readonly { id: string; is_active: boolean; points_awarded_at: string | null }[],
  pointRows: readonly { session_id: string; points_earned: number | null }[],
): Set<string> {
  const paid = new Set(pointRows.filter(r => r.points_earned != null).map(r => r.session_id))
  return new Set(sessions.filter(s => !s.is_active && s.points_awarded_at != null && !paid.has(s.id)).map(s => s.id))
}

/**
 * The voided sessions, from the explicit record when the database has one.
 *
 * `recorded` is every session with `voided_at` set, or null when that column
 * does not exist yet (the query fails with 42703). Null falls back to the
 * legacy inference, which is still right for a database that writes points.
 * Never mix the two: after the migration a finished game carries no points, and
 * the legacy rule would call it voided.
 */
export function voidedSessions(
  recorded: ReadonlySet<string> | null,
  sessions: readonly { id: string; is_active: boolean; points_awarded_at: string | null }[],
  pointRows: readonly { session_id: string; points_earned: number | null }[],
): Set<string> {
  return recorded ? new Set(recorded) : voidedSessionIds(sessions, pointRows)
}

/** The highest colour already conferred in each domain. */
export function heldRungs(awards: readonly { domain_number: number; rung: number }[]): Map<number, number> {
  const held = new Map<number, number>()
  for (const a of awards) held.set(a.domain_number, Math.max(held.get(a.domain_number) ?? 0, a.rung))
  return held
}

/**
 * Domains whose standards give a colour above the one held — what
 * auto-conferral writes (lib/autoConfer.ts), and what the release panel offers
 * as its fallback. A domain may jump several colours at once.
 */
export function releasable(gates: readonly ColourGate[]): ColourGate[] {
  return gates.filter(g => g.releasable > 0)
}

// ─── Games ───────────────────────────────────────────────────────────────────

/** A player's own result row from an official session, as the grades loader reads it. */
export type GameResultRow = {
  session_id: string
  event_name: string
  raw_score: number | null
  weight_kg: number | null
  difficulty_tier: string | null
  /** As written at the time. Display only. */
  score_label?: string | null
  /** The player's declared bodyweight on this game's day. See GradeResultRow. */
  bodyweightKg?: number | null
  /** Metres a distance effort covered. See GradeResultRow. */
  distance_m?: number | null
  /** The session has finished. A game still in progress is not yet a game. */
  closed: boolean
}

/**
 * What a player's game results give the grades: rows for the standards, and
 * the games count that caps the overall colour. Games count only CLOSED
 * sessions: an overall colour resting on a game still in progress could rest
 * on a session a kaiwhakawā later voids. Voided sessions are already filtered
 * out by the caller (voidedSessionIds). The standards read every row, so a
 * score counts the moment it is entered.
 */
export function gameEvidence(rows: readonly GameResultRow[]): { rows: GradeResultRow[]; games: number } {
  const out: GradeResultRow[] = []
  const games = new Set<string>()
  for (const r of rows) {
    out.push({
      event_name: r.event_name, raw_score: r.raw_score, weight_kg: r.weight_kg,
      difficulty_tier: r.difficulty_tier, source: 'game', bodyweightKg: r.bodyweightKg, distance_m: r.distance_m,
      ...(r.score_label ? { score_label: r.score_label } : {}),
    })
    if (r.closed) games.add(r.session_id)
  }
  return { rows: out, games: games.size }
}

/** What every domain has waiting to be conferred. */
export function colourGates(
  domains: readonly DomainGradeResult[],
  held: ReadonlyMap<number, number>,
): ColourGate[] {
  return domains.map(d => colourGate({
    domainNumber: d.domainNumber,
    standardsRung: d.rung,
    held: held.get(d.domainNumber) ?? 0,
  }))
}

/**
 * The event slugs standing behind a domain's colour: the best six (or fewer)
 * averaged into it that hold a colour. Stored on the award as its evidence, and
 * shown by the release panel as what the colour rests on.
 *
 * Shared because BOTH writers must record the same thing — a kaiwhakawā
 * releasing by hand and the server conferring automatically — and an award
 * whose evidence disagreed with the panel would be impossible to audit.
 */
export function eventsBehind(grades: PlayerGrades, domainNumber: number): string[] {
  return grades.domains.find(d => d.domainNumber === domainNumber)?.counted ?? []
}

/** The colour to show for a domain: conferred colours never drop. */
export function shownRung(computed: number, held: number | undefined): number {
  return Math.max(computed, held ?? 0)
}
