// lib/scoring.ts — Pure scoring/entry logic shared by the live session UI
// (EventCard + QuickEntrySheet in app/scoring/[sessionId]/page.tsx).
// Everything here is side-effect free so it can be unit tested directly.

import { isTimedEffort, encodeDiffTime, decodeDiffTime, predictedEffortSecs, encodeDistanceEffort, decodeDistanceEffort, minEstimateMetres, DT_CAP, type EventData } from '@/lib/eventData'

export function fmtTime(totalSecs: number): string {
  const abs = Math.abs(totalSecs)
  let m = Math.floor(abs / 60)
  let s = Math.round(abs % 60)
  if (s === 60) { m += 1; s = 0 }
  return `${m}:${s.toString().padStart(2, '0')}`
}

// How a single rung is scored, read off the tier itself. Returns null for the
// ordinary case, where the rung is scored the same way as the rest of its ladder.
export function tierScoring(
  eventData: EventData | undefined,
  tier: { name: string } | number | undefined,
): 'weight' | 'sport' | null {
  const tiers = eventData?.difficultyTiers
  if (!tiers || tier === undefined) return null
  const t = typeof tier === 'number' ? tiers[tier] : tiers.find(x => x.name === tier.name)
  return t?.scoring ?? null
}

// The pre-Sept-2026 weight rungs, kept ONLY as a fallback for rows whose event
// can no longer be resolved — `session_events.event_name` may hold a name that
// `getEventByName` no longer knows, and then there is no tier to read a flag off.
// New behaviour belongs on the tier (`scoring: 'weight'`), never in this list.
// 'Pause Chin Up' → 'Pause Chinup' (Aug 2026 roster update).
// Name -> [rung name, 0-based index] as the ladders stood BEFORE the Sept 2026
// review. These indexes are deliberately frozen at their old values: the whole
// point is to answer for a historical row whose event can no longer be resolved.
const LEGACY_WEIGHT_RUNGS: Record<string, [string, number]> = {
  'GHD Situp': ['GHD Situp', 3],
  'Pause Dips': ['Weighted RTO Dip', 4],
  'Pause Chinup': ['Weighted Chinup', 4],
  'Pause Chin Up': ['Weighted Chinup', 4],
}

export function isWeightScoredTierByIdx(
  eventName: string, tierIdx: number, eventData?: EventData,
): boolean {
  if (eventData?.difficultyTiers) return tierScoring(eventData, tierIdx) === 'weight'
  return LEGACY_WEIGHT_RUNGS[eventName]?.[1] === tierIdx
}
export function isWeightScoredTierByName(
  eventName: string, tierName: string, eventData?: EventData,
): boolean {
  if (eventData?.difficultyTiers) return tierScoring(eventData, { name: tierName }) === 'weight'
  return LEGACY_WEIGHT_RUNGS[eventName]?.[0] === tierName
}

// ── Where a win/draw/loss actually lives ─────────────────────────────────────
// Before Sept 2026 a W/D/L row meant `inputMode === 'sport'` and `raw_score` was
// literally 0, 1 or 2. Now most of them sit on a `Game` rung of a tiered ladder,
// where the result is the WITHIN-TIER term of a banded score. Every consumer
// must ask here rather than testing the mode or comparing raw_score to 2 — 26
// events moved off `sport` in one release and every such test silently stopped
// being true.

/** Does this event record a win/draw/loss at all, on any rung? */
export function eventRecordsSport(eventData: EventData | undefined): boolean {
  if (!eventData) return false
  return eventData.inputMode === 'sport' ||
    (eventData.difficultyTiers?.some(t => t.scoring === 'sport') ?? false)
}

/** The win/draw/loss term of one row, or null if that row is not a result. */
export function sportTermOf(
  eventData: EventData | undefined,
  row: { raw_score: number; difficulty_tier?: string | null },
): 0 | 1 | 2 | null {
  if (!eventData) return null
  if (eventData.inputMode === 'sport') {
    const v = row.raw_score
    return v === 2 || v === 1 || v === 0 ? v : null
  }
  const tiers = eventData.difficultyTiers
  if (!tiers) return null
  const idx = row.difficulty_tier ? tiers.findIndex(t => t.name === row.difficulty_tier) : -1
  if (idx < 0 || tiers[idx].scoring !== 'sport') return null
  const term = row.raw_score % TIER_BAND
  return term === 2 || term === 1 || term === 0 ? term : null
}

/** "3W 1D 2L" across a set of rows, or null when the event records no results. */
export function sportRecord(
  eventData: EventData | undefined,
  rows: Array<{ raw_score: number; difficulty_tier?: string | null }>,
): string | null {
  if (!eventRecordsSport(eventData)) return null
  let w = 0, d = 0, l = 0
  for (const r of rows) {
    const t = sportTermOf(eventData, r)
    if (t === 2) w++; else if (t === 1) d++; else if (t === 0) l++
  }
  const parts: string[] = []
  if (w > 0) parts.push(`${w}W`)
  if (d > 0) parts.push(`${d}D`)
  if (l > 0) parts.push(`${l}L`)
  return parts.join(' ') || null
}

export type EntryVals = {
  weightKg: string
  repCount: string
  timeMins: string
  timeSecs: string
  sprintCs: string
  distanceVal: string
  // 'km' only on an open distance + time event (Running, Row Erg …).
  distanceUnit: 'm' | 'cm' | 'km'
  sportResult: 'win' | 'draw' | 'loss' | ''
  sportScore: string
  opponentName: string
  // The picked opponent's player id — '' when the name was typed or is a
  // guest. Only an id records a head-to-head match (lib/matches.ts); the name
  // still drives the score label and the new-opponent effort rule.
  opponentId: string
  exerciseVariation: string
  difficultyTier: string
  scoreInput: string
  // ── Natural formats (September 2026) ───────────────────────────────────────
  // How people actually train, on a SWAPPED, extra or personal-game event only.
  // An official event keeps the official format, so a prediction can never beat
  // a measured result in a game. lib/naturalFormats.ts converts these.
  /** Sets of weight × reps on a lift. The best set by estimated 1RM scores. */
  setRows?: { weightKg: string; reps: string }[]
  /** Kilometres actually covered on a distance event; the time is timeMins/timeSecs. */
  distanceKm?: string
}

export const EMPTY_VALS: EntryVals = {
  weightKg: '', repCount: '', timeMins: '', timeSecs: '', sprintCs: '',
  distanceVal: '', distanceUnit: 'm', sportResult: '', sportScore: '',
  opponentName: '', opponentId: '', exerciseVariation: '', difficultyTier: '', scoreInput: '',
}

// Minimal structural view of a results row — page.tsx's Result satisfies this
export type ResultLike = {
  raw_score: number
  difficulty_tier: string | null
  result_type: string | null
  opponent_name: string | null
  match_score: string | null
  weight_kg: number | null
  reps: number | null
  time_seconds: number | null
  // Optional so every older caller still satisfies the type; the open
  // distance modes prefill from it when it is there.
  distance_m?: number | null
}

// Within-tier band width for difficulty encodings — a within-tier term at or
// past this would silently leak into the next tier's band, so it's rejected.
const TIER_BAND = DT_CAP
// Heaviest load the centi-kg encoding can hold inside one band.
export const MAX_ENCODABLE_KG = 99.99

// A `Game` rung records a win, draw or loss. The term stays 0/1/2 whichever way
// the rest of the ladder runs — on a timed effort the seconds term is inverted
// (`DT_CAP - secs`) and inverting a result would make a loss beat a win.
function sportTerm(result: EntryVals['sportResult']): number | null {
  if (!result) return null
  return result === 'win' ? 2 : result === 'draw' ? 1 : 0
}
const sportWord = (r: string) => r.charAt(0).toUpperCase() + r.slice(1)

// Heaviest wins, to 0.01kg, and ties on weight are shared — the same rule the
// `strength` mode already applies everywhere else on the roster. Reps are
// recorded in their own column and shown in the label, they do not rank.
function weightTerm(weightKg: number): number | null {
  if (weightKg < 0 || weightKg > MAX_ENCODABLE_KG) return null
  return Math.round(weightKg * 100)
}

// ─── Estimated 1RM ───────────────────────────────────────────────────────────
// A lift ranks on its ESTIMATED one-rep max, not its load (Tāne, 29 Sept 2026:
// "I want to encourage reps"). 35kg × 5 is a better lift than 38kg × 1, and
// now it scores like one.
//
// Brzycki, 1RM = w × 36 / (37 − r). Chosen over Epley because between 2 and 10
// reps it always gives the LOWER number, and a number that can only be wrong
// should be wrong low. Past 10 reps it drifts badly, so reps past 10 are
// COUNTED as 10: a set of 15 scores exactly what a set of 10 does. The player
// is told so on the entry sheet.
//
// The SQL in 20260928201510_estimated_one_rep_max.sql re-encodes history with
// the same formula and rounding; __tests__/estimatedOneRm.test.ts pins the two.

/** Reps the estimate counts. More than this still counts, as this many. */
export const MAX_ESTIMATED_REPS = 10

/** The estimated 1RM of weightKg × reps, to 0.1kg. One rep (or none recorded) is the load itself. */
export function estimatedOneRm(weightKg: number, reps: number | null | undefined): number {
  const r = Math.min(Math.max(1, Math.floor(reps ?? 1) || 1), MAX_ESTIMATED_REPS)
  if (r === 1) return weightKg
  // Integer arithmetic on the load in hundredths, so a true .x5 rounds up here
  // exactly as Postgres' numeric round() does in the migration and the
  // trigger. Float arithmetic (39.375 × 100 as 3937.4999…) would disagree with
  // the stored score by 0.1kg.
  const hundredths = hundredthsOf(weightKg)
  return Math.round((hundredths * 36) / (10 * (37 - r))) / 10
}

/**
 * A load in whole hundredths, rounded half-up on its DECIMAL digits, which is
 * what Postgres' round(numeric, 2) does to the same number sent as JSON.
 * Math.round(kg * 100) rounds the binary float instead: 39.375 → 3937.
 */
function hundredthsOf(kg: number): number {
  const [whole, frac = ''] = String(kg).split('.')
  if (/e/i.test(String(kg))) return Math.round(kg * 100)
  const digits = (frac + '000').slice(0, 3)
  return Number(whole) * 100 + Number(digits.slice(0, 2)) + (Number(digits[2]) >= 5 ? 1 : 0)
}

/** "35kg × 5 reps · est. 1RM 39.4kg", or "35kg" / "35kg × 1 rep" when nothing is estimated. */
export function liftLabel(weightKg: number, reps: number | null | undefined): string {
  const r = Math.max(0, Math.floor(reps ?? 0) || 0)
  if (r === 0) return `${weightKg}kg`
  if (r === 1) return `${weightKg}kg × 1 rep`
  return `${weightKg}kg × ${r} reps · est. 1RM ${estimatedOneRm(weightKg, r)}kg`
}

// ─── Open distance, load and time (5 Oct 2026) ───────────────────────────────

/** Metres from the entry's distance field, in whatever unit it was typed. */
export function entryMetres(v: Pick<EntryVals, 'distanceVal' | 'distanceUnit'>): number {
  const val = parseFloat(v.distanceVal) || 0
  if (val <= 0) return 0
  return v.distanceUnit === 'km' ? val * 1000 : v.distanceUnit === 'cm' ? val / 100 : val
}

/** "3km" / "800m", for a label. */
export function fmtDistance(metres: number): string {
  return metres >= 1000 ? `${(metres / 1000).toFixed(2).replace(/\.?0+$/, '')}km` : `${Math.round(metres)}m`
}

// 'weight+distance+time' packs three keys, most significant first:
//   load in tenths of a kg × 10^9 + whole metres × 10^4 + (10^4 − seconds)
// so a heavier load always wins, then the longer distance, then the faster
// time. 999.9kg, 99,999m and 9,999s are the ceilings; past one the entry is
// refused rather than clamped (a clamp would let two different efforts tie,
// and one step further would spill into the next key).
export const CARRY_KG_KEY = 1e9
export const CARRY_M_KEY = 1e4
export const MAX_CARRY_KG = 999.9
export const MAX_CARRY_METRES = 99999

export function encodeCarry(weightKg: number, metres: number, secs: number): number | null {
  const kgT = Math.round(weightKg * 10)
  const m = Math.round(metres)
  const t = Math.round(secs)
  if (kgT <= 0 || kgT > MAX_CARRY_KG * 10 || m <= 0 || m > MAX_CARRY_METRES || t <= 0 || t >= DT_CAP) return null
  return kgT * CARRY_KG_KEY + m * CARRY_M_KEY + (DT_CAP - t)
}

export function decodeCarry(raw: number): { weightKg: number; metres: number; secs: number } {
  const kgT = Math.floor(raw / CARRY_KG_KEY)
  const rest = raw - kgT * CARRY_KG_KEY
  const m = Math.floor(rest / CARRY_M_KEY)
  return { weightKg: kgT / 10, metres: m, secs: DT_CAP - (rest - m * CARRY_M_KEY) }
}

/**
 * A timed level (faster wins) under a minute, to a tenth: "12.4s". The sprints
 * and Sport Stacking are timed to a tenth (roster 159, Dec 2026), and fmtTime
 * would round 12.4s to "0:12". A minute and over reads as fmtTime.
 */
export function fmtEffortTime(secs: number): string {
  return secs < 60 ? `${Math.round(secs * 10) / 10}s` : fmtTime(secs)
}

/** A raced contest's optional time: "12.34s" under a minute, "1:05" past it. */
export function fmtRaceTime(secs: number): string {
  return secs < 60 ? `${Math.round(secs * 100) / 100}s` : fmtTime(secs)
}

export function computeScoreVals(
  mode: string, eventData: EventData | undefined, v: EntryVals
): { raw_score: number; score_label: string } | null {
  // All numeric inputs are typed as well as stepped, so every branch must
  // reject non-positive values — a negative here flips the raw_score sign and
  // silently ranks first in faster-wins events.
  const totalSecs = (parseFloat(v.timeMins) || 0) * 60 + (parseFloat(v.timeSecs) || 0)
  const isWeightVariation = !!v.exerciseVariation && (eventData?.weightVariations?.includes(v.exerciseVariation) ?? false)
  if (mode === 'strength') {
    const w = parseFloat(v.weightKg) || 0
    if (w <= 0) return null
    const r = Math.max(0, parseInt(v.repCount) || 0)
    return { raw_score: estimatedOneRm(w, r), score_label: liftLabel(w, r) }
  }
  if (mode === 'reps') {
    if (isWeightVariation) {
      const w = parseFloat(v.weightKg) || 0
      if (w <= 0) return null
      const r = Math.max(0, parseInt(v.repCount) || 0)
      const varLabel = v.exerciseVariation ? `${v.exerciseVariation}: ` : ''
      const label = r > 0 ? `${varLabel}${w}kg × ${r} rep${r !== 1 ? 's' : ''}` : `${varLabel}${w}kg`
      return { raw_score: w, score_label: label }
    }
    const r = parseInt(v.repCount) || 0
    if (r <= 0) return null
    const varLabel = v.exerciseVariation ? `${v.exerciseVariation}: ` : ''
    return { raw_score: r, score_label: `${varLabel}${r} reps` }
  }
  if (mode === 'time') {
    if (totalSecs <= 0) return null
    return { raw_score: -totalSecs, score_label: fmtTime(totalSecs) }
  }
  if (mode === 'hold') {
    if (totalSecs <= 0) return null
    const varLabel = v.exerciseVariation ? `${v.exerciseVariation}: ` : ''
    if (eventData?.difficultyTiers && v.difficultyTier) {
      const tierIdx = eventData.difficultyTiers.findIndex(t => t.name === v.difficultyTier)
      if (tierIdx >= 0) {
        if (totalSecs >= TIER_BAND) return null
        const rawScore = tierIdx * TIER_BAND + totalSecs
        return { raw_score: rawScore, score_label: `D${tierIdx + 1} ${v.difficultyTier} · ${fmtTime(totalSecs)}` }
      }
    }
    return { raw_score: totalSecs, score_label: `${varLabel}${fmtTime(totalSecs)}` }
  }
  if (mode === 'difficulty+time') {
    if (!v.difficultyTier) return null
    const tierIdx = eventData?.difficultyTiers?.findIndex(t => t.name === v.difficultyTier) ?? -1
    if (tierIdx < 0) return null
    if (tierScoring(eventData, tierIdx) === 'sport') {
      const term = sportTerm(v.sportResult)
      if (term === null) return null
      let l = `D${tierIdx + 1} ${v.difficultyTier} · ${sportWord(v.sportResult)}`
      if (v.opponentName) l += ` vs ${v.opponentName}`
      return { raw_score: tierIdx * TIER_BAND + term, score_label: l }
    }
    if (totalSecs <= 0 || totalSecs >= TIER_BAND) return null
    const timed = isTimedEffort(eventData?.slug)
    const rawScore = encodeDiffTime(tierIdx, totalSecs, timed)
    return { raw_score: rawScore, score_label: `D${tierIdx + 1} ${v.difficultyTier} · ${timed ? fmtEffortTime(totalSecs) : fmtTime(totalSecs)}` }
  }
  if (mode === 'difficulty+reps') {
    if (!v.difficultyTier) return null
    const tierIdx = eventData?.difficultyTiers?.findIndex(t => t.name === v.difficultyTier) ?? -1
    if (tierIdx < 0) return null
    const label = `D${tierIdx + 1} ${v.difficultyTier}`
    const special = tierScoring(eventData, tierIdx)

    if (special === 'sport') {
      const term = sportTerm(v.sportResult)
      if (term === null) return null
      let l = `${label} · ${sportWord(v.sportResult)}`
      if (v.opponentName) l += ` vs ${v.opponentName}`
      // Golf and Disc Golf record the round's strokes alongside the result.
      if (v.scoreInput) l += ` (${v.scoreInput} strokes)`
      else if (v.sportScore) l += ` (${v.sportScore})`
      return { raw_score: tierIdx * TIER_BAND + term, score_label: l }
    }
    if (special === 'weight') {
      const w = parseFloat(v.weightKg) || 0
      if (w <= 0) return null
      const r = parseInt(v.repCount) || 0
      const rung = eventData?.difficultyTiers?.[tierIdx]
      // A rung on an estimated 1RM needs the reps it estimates from.
      if (rung?.estimate && r <= 0) return null
      const term = weightTerm(rung?.estimate ? estimatedOneRm(w, r) : w)
      if (term === null) return null
      const reps = r > 0 ? ` × ${r}` : ''
      const est = rung?.estimate ? ` · est. 1RM ${estimatedOneRm(w, r)}kg` : ''
      return { raw_score: tierIdx * TIER_BAND + term, score_label: `${label} · ${w}kg${reps}${est}` }
    }
    const r = parseInt(v.repCount) || 0
    if (r <= 0 || r >= TIER_BAND) return null
    const secs = eventData?.difficultyTiers?.[tierIdx]?.unit === 'secs'
    return { raw_score: tierIdx * TIER_BAND + r, score_label: `${label} · ${r}${secs ? 's' : ' reps'}` }
  }
  if (mode === 'difficulty+distance') {
    if (!v.difficultyTier) return null
    const tierIdx = eventData?.difficultyTiers?.findIndex(t => t.name === v.difficultyTier) ?? -1
    if (tierIdx < 0) return null
    const val = parseFloat(v.distanceVal) || 0
    // 0.1m resolution to 999.9m, which clears the longest throw by a wide
    // margin. Anything past it is rejected, never clamped: a clamp would let two
    // different throws tie, and a value one step further would spill into the
    // next rung entirely.
    if (val <= 0 || Math.round(val * 10) > TIER_BAND - 1) return null
    const term = Math.round(val * 10)
    return {
      raw_score: tierIdx * TIER_BAND + term,
      score_label: `D${tierIdx + 1} ${v.difficultyTier} · ${val}m`,
    }
  }
  if (mode === 'weight+time') {
    const w = parseFloat(v.weightKg) || 0
    const term = weightTerm(w)
    if (term === null || totalSecs <= 0) return null
    // Heavier always outranks lighter; within a load, longer wins. Bodyweight
    // (0kg) collapses to the seconds, which keeps it below every loaded hold.
    const raw_score = term * TIER_BAND + Math.min(Math.round(totalSecs), TIER_BAND - 1)
    const label = w > 0 ? `${w}kg · ${fmtTime(totalSecs)}` : `Bodyweight · ${fmtTime(totalSecs)}`
    return { raw_score, score_label: label }
  }
  if (mode === 'weight+reps') {
    // Heaviest wins, reps break the tie; 0kg is bodyweight and sits below any
    // load, the same rule as 'weight+time'.
    const w = v.weightKg === '' ? 0 : parseFloat(v.weightKg)
    const term = Number.isFinite(w) ? weightTerm(w) : null
    const r = parseInt(v.repCount) || 0
    if (term === null || r <= 0 || r >= TIER_BAND) return null
    const label = w > 0 ? `${w}kg × ${r} rep${r !== 1 ? 's' : ''}` : `Bodyweight × ${r} rep${r !== 1 ? 's' : ''}`
    return { raw_score: term * TIER_BAND + r, score_label: label }
  }
  if (mode === 'distance+time') {
    const ref = eventData?.referenceMetres
    if (!ref) return null
    let tierIdx = 0
    let prefix = ''
    if (eventData?.difficultyTiers?.length) {
      tierIdx = eventData.difficultyTiers.findIndex(t => t.name === v.difficultyTier)
      if (tierIdx < 0) return null
      prefix = `D${tierIdx + 1} ${v.difficultyTier} · `
    }
    const metres = entryMetres(v)
    const predicted = predictedEffortSecs(ref, metres, totalSecs)
    if (predicted === null) return null
    // Short of the reference, the time is an estimate and ranks below every
    // effort that covered it (encodeDistanceEffort).
    const raw_score = encodeDistanceEffort(tierIdx, predicted, metres < ref)
    if (raw_score === null) return null
    const done = `${fmtDistance(metres)} · ${fmtTime(totalSecs)}`
    const est = Math.round(metres) === ref ? '' : ` · est. ${fmtDistance(ref)} ${fmtTime(predicted)}`
    return { raw_score, score_label: `${prefix}${done}${est}` }
  }
  if (mode === 'weight+distance+time') {
    const w = parseFloat(v.weightKg) || 0
    const metres = entryMetres(v)
    const raw = encodeCarry(w, metres, totalSecs)
    if (raw === null) return null
    return { raw_score: raw, score_label: `${w}kg · ${fmtDistance(metres)} · ${fmtTime(totalSecs)}` }
  }
  if (mode === 'distance') {
    const val = parseFloat(v.distanceVal) || 0
    if (val <= 0) return null
    const raw_score = v.distanceUnit === 'm' ? Math.round(val * 100) : Math.round(val)
    return { raw_score, score_label: `${v.distanceVal}${v.distanceUnit}` }
  }
  if (mode === 'sport') {
    if (!v.sportResult) return null
    const raw_score = v.sportResult === 'win' ? 2 : v.sportResult === 'draw' ? 1 : 0
    let label = v.sportResult.charAt(0).toUpperCase() + v.sportResult.slice(1)
    if (v.opponentName) label += ` vs ${v.opponentName}`
    if (v.sportScore) label += ` (${v.sportScore})`
    // A raced contest may carry its time. It is the record, never the rank.
    if (eventData?.recordsTime && totalSecs > 0) label += ` · ${fmtRaceTime(totalSecs)}`
    return { raw_score, score_label: label }
  }
  if (mode === 'sprint') {
    const s = parseFloat(v.timeSecs) || 0
    const cs = parseInt(v.sprintCs) || 0
    if (s < 0 || cs < 0) return null
    const totalCs = Math.round(s * 100) + cs
    if (totalCs <= 0) return null
    const label = `${Math.floor(s)}s.${cs.toString().padStart(2, '0')}`
    return { raw_score: -totalCs, score_label: label }
  }
  if (mode === 'score') {
    const strokes = parseInt(v.scoreInput) || 0
    if (strokes <= 0) return null
    return { raw_score: -strokes, score_label: `${strokes} strokes (4 holes)` }
  }
  return null
}

/** Every column one scored entry writes. */
export type ScoreColumns = {
  raw_score: number
  score_label: string
  difficulty_tier?: string
  exercise_variation?: string
  weight_kg?: number
  reps?: number | null
  time_seconds?: number
  distance_m?: number
  opponent_name?: string
  result_type?: string
  match_score?: string
}

/**
 * A distance effort too SHORT to predict the reference time (under a quarter
 * of it: a 200m row on the 1000m Row Erg), as training. Since 9 Oct 2026 an
 * effort from a quarter of the reference up ranks on its estimate
 * (computeScoreVals); below that Riegel says nothing, so `computeScoreVals`
 * refuses it. A logged workout still records it — with no raw_score, so it
 * never grades or ranks — because an interval or a warm-up is training all the
 * same, and it still sets a record at its own distance (lib/prBoard.ts reads
 * distance_m and time_seconds, not raw_score). Official game results never
 * take this path.
 *
 * Null for anything else: another mode, an effort long enough to rank, a level
 * not yet picked on a laddered event, or a distance or time not yet typed.
 */
export type TrainingEffort = {
  score_label: string
  difficulty_tier?: string
  time_seconds: number
  distance_m: number
}
export function shortDistanceEffort(mode: string, eventData: EventData | undefined, v: EntryVals): TrainingEffort | null {
  if (mode !== 'distance+time') return null
  const ref = eventData?.referenceMetres
  if (!ref) return null
  const metres = entryMetres(v)
  const totalSecs = (parseFloat(v.timeMins) || 0) * 60 + (parseFloat(v.timeSecs) || 0)
  if (!(metres > 0) || metres >= minEstimateMetres(ref) || !(totalSecs > 0) || totalSecs > 86400) return null
  let prefix = ''
  if (eventData?.difficultyTiers?.length) {
    const tierIdx = eventData.difficultyTiers.findIndex(t => t.name === v.difficultyTier)
    if (tierIdx < 0) return null
    prefix = `D${tierIdx + 1} ${v.difficultyTier} · `
  }
  return {
    score_label: `${prefix}${fmtDistance(metres)} · ${fmtTime(totalSecs)} · training`,
    difficulty_tier: v.difficultyTier || undefined,
    time_seconds: totalSecs,
    distance_m: metres,
  }
}

/**
 * The columns an entry writes: raw_score and its label, plus the source
 * columns behind them. ONE path for a game result (the live session) and a
 * logged best effort (workout logging), so a solo score is encoded exactly as a
 * game score and the grading engine never needs to tell them apart.
 */
export function scoreColumns(mode: string, eventData: EventData | undefined, v: EntryVals): ScoreColumns | null {
  const scored = computeScoreVals(mode, eventData, v)
  if (!scored) return null
  const c: ScoreColumns = { raw_score: scored.raw_score, score_label: scored.score_label }
  const totalSecs = (parseFloat(v.timeMins) || 0) * 60 + (parseFloat(v.timeSecs) || 0)
  const isWeightVariation = !!v.exerciseVariation && (eventData?.weightVariations?.includes(v.exerciseVariation) ?? false)
  if (v.difficultyTier) c.difficulty_tier = v.difficultyTier
  if (v.exerciseVariation) c.exercise_variation = v.exerciseVariation
  if (mode === 'strength') {
    c.weight_kg = parseFloat(v.weightKg) || 0
    // Always written, null when cleared: an edit that empties the field must
    // clear the stored reps, or the database trigger (enforce_lift_estimate)
    // rebuilds raw_score from the stale count and disagrees with the label.
    c.reps = v.repCount ? parseInt(v.repCount) : null
  }
  if (mode === 'reps') {
    if (isWeightVariation) c.weight_kg = parseFloat(v.weightKg) || 0
    c.reps = parseInt(v.repCount) || 0
  }
  if (['time', 'hold', 'difficulty+time', 'weight+time'].includes(mode) && totalSecs > 0) c.time_seconds = totalSecs
  if (mode === 'weight+time') c.weight_kg = parseFloat(v.weightKg) || 0
  if (mode === 'weight+reps') {
    c.weight_kg = parseFloat(v.weightKg) || 0
    c.reps = parseInt(v.repCount) || 0
  }
  // The distance and time actually done; raw_score holds the prediction.
  if (mode === 'distance+time' || mode === 'weight+distance+time') {
    c.distance_m = entryMetres(v)
    c.time_seconds = totalSecs
    if (mode === 'weight+distance+time') c.weight_kg = parseFloat(v.weightKg) || 0
  }
  if (mode === 'difficulty+reps' || mode === 'difficulty+distance') {
    const special = tierScoring(eventData, { name: v.difficultyTier })
    if (special === 'weight') {
      c.weight_kg = parseFloat(v.weightKg) || 0
      // Reps do not rank on a weight rung, but they are still the record of
      // what was done — this is the gap Tāne flagged in the difficulty review.
      if (v.repCount) c.reps = parseInt(v.repCount)
    } else if (special === 'sport') {
      if (v.opponentName) c.opponent_name = v.opponentName
      c.result_type = v.sportResult
      // Golf and Disc Golf carry the round's strokes alongside the result.
      if (v.scoreInput) c.match_score = v.scoreInput
      else if (v.sportScore) c.match_score = v.sportScore
    } else if (mode === 'difficulty+distance') {
      c.distance_m = parseFloat(v.distanceVal) || 0
    } else {
      c.reps = parseInt(v.repCount) || 0
    }
  }
  if (mode === 'difficulty+time' && tierScoring(eventData, { name: v.difficultyTier }) === 'sport') {
    if (v.opponentName) c.opponent_name = v.opponentName
    c.result_type = v.sportResult
  }
  if (mode === 'sprint') {
    const s = parseFloat(v.timeSecs) || 0; const cs = parseInt(v.sprintCs) || 0
    c.time_seconds = s + cs / 100
  }
  if (mode === 'distance') {
    const val = parseFloat(v.distanceVal) || 0
    c.distance_m = v.distanceUnit === 'm' ? val : val / 100
  }
  if (mode === 'sport') {
    c.result_type = v.sportResult
    if (v.opponentName) c.opponent_name = v.opponentName
    if (v.sportScore) c.match_score = v.sportScore
    if (eventData?.recordsTime && totalSecs > 0) c.time_seconds = totalSecs
  }
  return c
}

// Prefill entry values from an existing result row
export function valsFromResult(mode: string, r: ResultLike): Partial<EntryVals> {
  const p: Partial<EntryVals> = {}
  if (r.difficulty_tier) p.difficultyTier = r.difficulty_tier
  if (mode === 'strength') {
    p.weightKg = String(r.weight_kg ?? '')
    p.repCount = String(r.reps ?? '')
  } else if (mode === 'reps') {
    p.repCount = String(r.reps ?? '')
  } else if (mode === 'difficulty+reps') {
    if (r.weight_kg) p.weightKg = String(r.weight_kg)
    else p.repCount = String(r.reps ?? '')
  } else if (mode === 'weight+time') {
    p.weightKg = String(r.weight_kg ?? '')
    const secs = r.time_seconds ?? 0
    p.timeMins = String(Math.floor(secs / 60))
    p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'weight+reps') {
    p.weightKg = String(r.weight_kg ?? 0)
    p.repCount = String(r.reps ?? '')
  } else if (mode === 'distance+time' || mode === 'weight+distance+time') {
    if (mode === 'weight+distance+time') {
      p.weightKg = String(r.weight_kg ?? decodeCarry(r.raw_score).weightKg)
    }
    const m = r.distance_m ?? (mode === 'weight+distance+time' ? decodeCarry(r.raw_score).metres : null)
    if (m) { p.distanceVal = String(m); p.distanceUnit = 'm' }
    const secs = r.time_seconds ?? 0
    p.timeMins = String(Math.floor(secs / 60))
    p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'difficulty+distance') {
    // Decoded from raw_score rather than read off a column, the same way
    // `distance` and `sprint` prefill — ResultLike carries no distance field.
    p.distanceVal = String((r.raw_score % 10000) / 10)
    p.distanceUnit = 'm'
  } else if (mode === 'time' || mode === 'hold' || mode === 'difficulty+time') {
    const secs = r.time_seconds ?? 0
    p.timeMins = String(Math.floor(secs / 60))
    p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'sprint') {
    const totalCs = Math.abs(r.raw_score)
    p.timeSecs = String(Math.floor(totalCs / 100))
    p.sprintCs = String(totalCs % 100)
  } else if (mode === 'distance') {
    const raw = r.raw_score
    if (raw >= 100) { p.distanceVal = (raw / 100).toFixed(2); p.distanceUnit = 'm' }
    else { p.distanceVal = String(raw); p.distanceUnit = 'cm' }
  } else if (mode === 'sport') {
    p.sportResult = (r.result_type as 'win' | 'draw' | 'loss') || ''
    p.opponentName = r.opponent_name ?? ''
    p.sportScore = r.match_score ?? ''
    if (r.time_seconds) {
      const secs = r.time_seconds
      p.timeMins = secs >= 60 ? String(Math.floor(secs / 60)) : ''
      p.timeSecs = String(Math.round((secs >= 60 ? secs % 60 : secs) * 100) / 100)
    }
  } else if (mode === 'score') {
    p.scoreInput = String(Math.abs(r.raw_score))
  }
  return p
}

// Prefill entry values from a raw_score (e.g. season PR) — best effort per mode
export function valsFromRaw(mode: string, eventData: EventData | undefined, raw: number): Partial<EntryVals> {
  const p: Partial<EntryVals> = {}
  if (mode === 'strength') {
    p.weightKg = String(Math.abs(raw))
    // A lift's raw_score is its estimated 1RM, not a load anyone lifted for
    // reps, so the prefill is that load as a SINGLE. Leaving reps as they were
    // would record, say, 112.5kg × 5 from a PR of 100kg × 5.
    p.repCount = '1'
  } else if (mode === 'reps') {
    p.repCount = String(raw)
  } else if (mode === 'time' || mode === 'hold') {
    const secs = Math.abs(raw) % 10000
    p.timeMins = String(Math.floor(secs / 60)); p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'sprint') {
    const totalCs = Math.abs(raw)
    p.timeSecs = String(Math.floor(totalCs / 100)); p.sprintCs = String(totalCs % 100)
  } else if (mode === 'distance') {
    if (raw >= 100) { p.distanceVal = (raw / 100).toFixed(2); p.distanceUnit = 'm' }
    else { p.distanceVal = String(raw); p.distanceUnit = 'cm' }
  } else if (mode === 'difficulty+time') {
    const tierIdxRaw = Math.floor(raw / TIER_BAND)
    if (tierScoring(eventData, tierIdxRaw) === 'sport') {
      // A Game rung on a timed-effort ladder: the term is a result, not seconds.
      const t = eventData?.difficultyTiers?.[tierIdxRaw]?.name
      if (t) p.difficultyTier = t
      const term = raw % TIER_BAND
      p.sportResult = term === 2 ? 'win' : term === 1 ? 'draw' : 'loss'
      return p
    }
    const { tierIdx, secs } = decodeDiffTime(raw, isTimedEffort(eventData?.slug))
    const tierName = eventData?.difficultyTiers?.[tierIdx]?.name
    if (tierName) p.difficultyTier = tierName
    p.timeMins = String(Math.floor(secs / 60)); p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'difficulty+reps') {
    const tierIdx = Math.floor(raw / 10000)
    const tierName = eventData?.difficultyTiers?.[tierIdx]?.name
    if (tierName) p.difficultyTier = tierName
    p.repCount = String(raw % 10000)
  } else if (mode === 'difficulty+distance') {
    const tierIdx = Math.floor(raw / TIER_BAND)
    const tierName = eventData?.difficultyTiers?.[tierIdx]?.name
    if (tierName) p.difficultyTier = tierName
    p.distanceVal = String((raw % TIER_BAND) / 10)
    p.distanceUnit = 'm'
  } else if (mode === 'weight+time') {
    const secs = raw % TIER_BAND
    p.weightKg = String(Math.floor(raw / TIER_BAND) / 100)
    p.timeMins = String(Math.floor(secs / 60)); p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'weight+reps') {
    p.weightKg = String(Math.floor(raw / TIER_BAND) / 100)
    p.repCount = String(raw % TIER_BAND)
  } else if (mode === 'distance+time') {
    // The PR is a PREDICTION, so the prefill is that time over the reference.
    const { tierIdx, secs } = decodeDistanceEffort(raw)
    const tierName = eventData?.difficultyTiers?.[tierIdx]?.name
    if (tierName) p.difficultyTier = tierName
    if (eventData?.referenceMetres) { p.distanceVal = String(eventData.referenceMetres); p.distanceUnit = 'm' }
    p.timeMins = String(Math.floor(secs / 60)); p.timeSecs = String(Math.round(secs % 60))
  } else if (mode === 'weight+distance+time') {
    const d = decodeCarry(raw)
    p.weightKg = String(d.weightKg)
    p.distanceVal = String(d.metres); p.distanceUnit = 'm'
    p.timeMins = String(Math.floor(d.secs / 60)); p.timeSecs = String(Math.round(d.secs % 60))
  } else if (mode === 'score') {
    p.scoreInput = String(Math.abs(raw))
  }
  return p
}
