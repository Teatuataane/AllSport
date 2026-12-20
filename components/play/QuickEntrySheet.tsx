// ─── Quick-entry sheet ───────────────────────────────────────────────────────
// The one place a score is entered, at an official game and in a personal
// game. It knows an event, the submissions made on it and how to draw the
// fields; it does NOT know which table they are stored in. The screen passes
// `onSubmit` / `onDelete`, so `results` and `workout_entries` share this.
//
// Extracted from app/scoring/[sessionId]/page.tsx (September 2026).

'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type React from 'react'
import { useKeyboardInset } from '@/lib/useKeyboardInset'
import EventIcon from '@/components/EventIcon'
import { domainColor } from '@/components/EventIcon'
import { isGameEntry } from '@/lib/matches'
import PRBoardView from '@/components/play/PRBoardView'
import StandardsLadderView from '@/components/play/StandardsLadderView'
import type { GradePlayer } from '@/lib/playerGrades'
import type { PRRow } from '@/lib/prBoard'
import { isTimedEffort, minEstimateMetres, type EventData } from '@/lib/eventData'
import { estimateRung } from '@/lib/scoreColour'
import { gradeForRung } from '@/lib/grading'
import { computeScoreVals, valsFromResult, valsFromRaw, EMPTY_VALS, estimatedOneRm, MAX_ESTIMATED_REPS, entryMetres, fmtDistance, shortDistanceEffort, type EntryVals } from '@/lib/scoring'
import {
  takesSets, takesDistance, estimateFromSets, estimateFromDistance, paceLabel,
} from '@/lib/naturalFormats'
import {
  formatPR, sportWDL, StepBtn, StepChips, INP, QES_LBL, QES_CHIP, QES_INP,
  type PlayEvent, type EntryRow,
} from './chrome'

/** What one submission did, so the screen can pick the right toast. */
export type SubmitOutcome = { error: string | null; isPR: boolean }

/** An opponent the sheet can offer. A guest has no id and is never matched. */
export type OpponentPick = { id: string | null; name: string }

type QuickEntrySheetProps = {
  se: PlayEvent
  eventData: EventData | undefined
  /** This player's submissions on this event, in this game or workout. */
  myResults: EntryRow[]
  /** Who can be picked as an opponent. Empty in a personal game. */
  opponents: OpponentPick[]
  seasonPR: number | string | null
  /** This player's lifetime scores on this event, for the records list. Empty hides it. */
  prRows?: readonly PRRow[]
  /** Scoring is closed: the game ended, or the workout is finished. */
  locked: boolean
  /** Wording for the two hint tiles, which differ between a game and a workout. */
  bestLabel?: string
  prLabel?: string
  /**
   * Log it the way people train: sets of weight × reps on a lift, a distance
   * and a time on a run or a ride. ON A SWAPPED, EXTRA OR PERSONAL EVENT ONLY —
   * an official event keeps the official format, so a prediction can never beat
   * a measured result in a game.
   */
  natural?: boolean
  /**
   * Whether a Game rung records a win, draw or loss. False in a personal game:
   * the database refuses a logged Game-rung result, so playing is recorded as
   * training and the drill fields stay.
   */
  allowGames?: boolean
  /**
   * What the Standards section needs: who is playing, the bodyweight in force,
   * the colour reached on this event, and whatever asks for a bodyweight. Omit
   * and the section is left out.
   */
  standards?: {
    player: GradePlayer | null
    bodyweightKg: number | null
    reached: number
    bodyweightPrompt?: ReactNode
  }
  /**
   * A Swiss contest's card (components/play/ContestCard.tsx), shown above the
   * result. Given `pick`, which fills in the opponent, and the one picked now.
   */
  contest?: (api: { pick: (id: string, name: string) => void; pickedId: string | null }) => ReactNode
  /**
   * A Swiss contest's safety rule: true for a player it is not safe to meet
   * today (age group, bodyweight, sex). Their chip is greyed out and cannot be
   * picked, and a result against them cannot be saved.
   */
  opponentBlocked?: (id: string) => boolean
  onClose: () => void
  onSubmit: (v: EntryVals, editingId: string | null, matchOpponents: string[] | null) => Promise<SubmitOutcome>
  onDelete: (id: string) => Promise<string | null>
  onSubmitted: (label: string, meta: { isPR: boolean }) => void
  onDeleted: () => void
}

/** Edit, Delete and Keep on a score row: 44px to the thumb, with room between. */
const ROW_BTN: React.CSSProperties = {
  minHeight: '44px', minWidth: '64px', padding: '0 12px', flexShrink: 0, cursor: 'pointer',
  borderRadius: 'var(--radius-pill)', background: 'none', border: '1px solid var(--border-strong)', color: 'var(--grey-light)',
  fontFamily: 'var(--font-label)', fontSize: '13px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
}

// What a training effort too short to estimate from does: no rank or colour.
// Records start at a quarter of the reference too, so it sets none.
function shortRecordHint(ref: number): string {
  return `Under ${fmtDistance(minEstimateMetres(ref))}, too short to estimate a ${fmtDistance(ref)} time, so it is saved as training and does not rank.`
}

export default function QuickEntrySheet({
  se, eventData, myResults, opponents, seasonPR, prRows = [], locked,
  bestLabel = "Today's best", prLabel = 'Season PR', allowGames = true, natural = false, standards,
  contest, opponentBlocked,
  onClose, onSubmit, onDelete, onSubmitted, onDeleted,
}: QuickEntrySheetProps) {
  // A stored opponent NAME resolves to an id only when exactly one pick carries
  // it: two players sharing a display name stay two people, and an unresolvable
  // name leaves its match alone (see keepExistingMatch below).
  const opponentIdFor = (name: string | null | undefined): string | null => {
    const n = (name ?? '').trim().toLowerCase()
    if (!n) return null
    const hits = opponents.filter(o => o.id && o.name.trim().toLowerCase() === n)
    return hits.length === 1 ? hits[0].id : null
  }
  const mode = (eventData?.inputMode || se.input_mode || 'strength') as string
  const seasonPRNum = typeof seasonPR === 'number' ? seasonPR : null
  const myBestResult = myResults.length > 0
    ? myResults.reduce((best, r) => r.raw_score > best.raw_score ? r : best, myResults[0])
    : undefined

  const [v, setV] = useState<EntryVals>(() => {
    let init: EntryVals = { ...EMPTY_VALS }
    if (myBestResult) init = { ...init, ...valsFromResult(mode, myBestResult) }
    else if (seasonPRNum !== null) init = { ...init, ...valsFromRaw(mode, eventData, seasonPRNum) }
    if (mode === 'sport') init = { ...init, sportResult: '', opponentName: '', sportScore: '', timeMins: '', timeSecs: '' }
    // A Game rung pre-fills the last opponent's NAME from the best result. Resolve
    // the id too, so what the sheet shows as picked is what gets recorded.
    init = { ...init, opponentId: opponentIdFor(init.opponentName) ?? '' }
    // A lift opens with one set, pre-filled from the last one done, so the
    // common case (another set of the same) is two taps.
    if (natural && eventData && takesSets(eventData)) {
      init = { ...init, setRows: [{ weightKg: init.weightKg || '', reps: init.repCount || '' }] }
    }
    return init
  })
  const [showHow, setShowHow] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editingResult, setEditingResult] = useState<EntryRow | null>(null)
  const inFlight = useRef(false)
  // True while editing a result whose stored opponent name could not be
  // resolved to exactly one player. Until the opponent is changed on purpose,
  // its match is left alone — sending "no opponent" would silently delete a
  // match the player never meant to touch.
  const keepExistingMatch = useRef(false)

  // In a game, a sheet that opens filled in (today's best, the season PR) is
  // not ready until the player changes something: one stray tap used to save a
  // duplicate (v0.49.0.0). The pre-fill stays, because stepping up from the
  // last score is the fastest way to enter the next. A training log (natural)
  // is exempt: the same set twice is normal there.
  const [touched, setTouched] = useState(false)
  const [prefilled] = useState(() => !!myBestResult || seasonPRNum !== null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const keyboardInset = useKeyboardInset()
  const levelRow = useRef<HTMLDivElement>(null)

  const set = (patch: Partial<EntryVals>) => {
    setTouched(true)
    setV(prev => ({ ...prev, ...patch }))
  }

  // Lock body scroll while the sheet is open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // From the previous value, not this render's: a held stepper steps faster
  // than the screen redraws.
  function bumpNum(field: 'weightKg' | 'repCount' | 'distanceVal' | 'scoreInput', delta: number, min = 0) {
    setTouched(true)
    setV(prev => {
      const cur = parseFloat(prev[field]) || 0
      return { ...prev, [field]: String(Math.max(min, Math.round((cur + delta) * 100) / 100)) }
    })
  }
  function bumpTime(delta: number) {
    setTouched(true)
    setV(prev => {
      const t = Math.max(0, (parseFloat(prev.timeMins) || 0) * 60 + (parseFloat(prev.timeSecs) || 0) + delta)
      // Tenths kept: a sprint of 12.4s stepped by a second is 13.4s, not 13.
      return { ...prev, timeMins: String(Math.floor(t / 60)), timeSecs: String(Math.round((t % 60) * 10) / 10) }
    })
  }

  // The chosen level, scrolled into the middle of its row when the sheet
  // opens and whenever it changes. Sideways only: the body does not jump.
  useEffect(() => {
    const row = levelRow.current
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !chip) return
    row.scrollLeft = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2
  }, [v.difficultyTier, showHow])

  const setMode = natural && !!eventData && takesSets(eventData)
  const distanceMode = natural && !!eventData && takesDistance(eventData)
  const sets = (v.setRows ?? []).map(r => ({ weightKg: parseFloat(r.weightKg) || 0, reps: parseInt(r.reps) || 0 }))
    .filter(r => r.weightKg > 0 && r.reps > 0)
  const naturalMetres = Math.round((parseFloat(v.distanceKm ?? '') || 0) * 1000)
  const naturalSecs = (parseFloat(v.timeMins) || 0) * 60 + (parseFloat(v.timeSecs) || 0)
  const estimate = setMode ? estimateFromSets(sets)
    : distanceMode && eventData ? estimateFromDistance(eventData, naturalMetres, naturalSecs)
    : null

  const scored = setMode || distanceMode ? estimate : computeScoreVals(mode, eventData, v)
  // `natural` is the workout-entry path (a personal game, a training session,
  // an event added at a game). There a distance too short to estimate from
  // (under a quarter of the reference) is saved as training with no score;
  // an official result needs at least that quarter.
  const shortEffort = natural && !scored ? shortDistanceEffort(mode, eventData, v) : null
  // An effort short of the reference ranks on its estimate but earns no
  // colour; say which colour the estimate points to (Tāne, 9 Oct 2026).
  const estColour = mode === 'distance+time' && scored
    ? estimateRung(eventData, [{ raw_score: scored.raw_score, weight_kg: null, difficulty_tier: v.difficultyTier || null }], standards?.player ?? null)
    : 0
  const fullRef = fmtDistance(eventData?.referenceMetres ?? 0)
  const estimateNote = estColour > 0
    ? `That is a ${gradeForRung(estColour).name} pace: go the full ${fullRef} to earn it.`
    : `Colours need the full ${fullRef}.`
  // A contest opponent who is not safe to meet today cannot be saved against.
  const unsafeOpponent = !!v.opponentId && !!opponentBlocked?.(v.opponentId)
  const needsTouch = !natural && prefilled && !touched
  const canSubmit = (scored !== null || shortEffort !== null) && !submitting && !locked && !unsafeOpponent && !needsTouch

  const setRows = v.setRows ?? []
  const setSet = (i: number, patch: Partial<{ weightKg: string; reps: string }>) =>
    set({ setRows: setRows.map((r, j) => (i === j ? { ...r, ...patch } : r)) })
  // "+ Set" copies the last row, the pattern every gym app uses: a 5×5 is one
  // row filled in and four taps.
  const addSet = () => set({
    setRows: [...setRows, setRows.length > 0 ? { ...setRows[setRows.length - 1] } : { weightKg: v.weightKg, reps: v.repCount }],
  })

  async function handleSheetSubmit() {
    const submittedLabel = scored?.score_label ?? shortEffort?.score_label
    if (!canSubmit || !submittedLabel) return
    if (inFlight.current) return // ref guard — React state alone lets a double-tap insert twice
    inFlight.current = true
    setSubmitting(true); setError('')
    // What to record as a match. null leaves matches untouched.
    //   · Not a game (a drill rung, a measured event): on an edit, clear any match
    //     this row carried — it may have been a Game result before the edit.
    //   · A game with a picked player: record it.
    //   · An edit whose unresolvable opponent was never touched: leave it be.
    //   · Otherwise there is no registered opponent: clear on edit, skip on new.
    const isGame = allowGames && isGameEntry(mode, eventData, v.difficultyTier)
    const matchOpponents: string[] | null =
      !isGame ? (editingResult ? [] : null)
      : v.opponentId ? [v.opponentId]
      : editingResult && keepExistingMatch.current ? null
      : editingResult ? [] : null
    const outcome = await onSubmit(v, editingResult?.id ?? null, matchOpponents)
    inFlight.current = false
    setSubmitting(false)
    if (outcome.error) { setError(outcome.error); return }
    setEditingResult(null)
    onSubmitted(submittedLabel, { isPR: outcome.isPR })
  }

  // Every number field: typing replaces the pre-fill, and the keyboard's
  // Done/Enter submits a valid score.
  const numProps = {
    enterKeyHint: 'done' as const,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      void handleSheetSubmit()
    },
  }

  async function handleSheetDelete(resultId: string) {
    if (editingResult?.id === resultId) setEditingResult(null)
    const delErr = await onDelete(resultId)
    if (delErr) { setError(delErr); return }
    onDeleted()
  }

  // Quick-pick chips: pre-fill from last submission / season PR
  const quickPicks: { label: string; patch: Partial<EntryVals> }[] = []
  if (mode !== 'sport' && !setMode && !distanceMode) {
    if (myBestResult) quickPicks.push({ label: `Today · ${myBestResult.score_label}`, patch: valsFromResult(mode, myBestResult) })
    if (seasonPRNum !== null) {
      quickPicks.push({ label: `PR · ${formatPR(seasonPRNum, mode, eventData?.slug, eventData)}`, patch: valsFromRaw(mode, eventData, seasonPRNum) })
      if (mode === 'strength') {
        quickPicks.push({ label: `PR +2.5kg`, patch: { weightKg: String(Math.round((seasonPRNum + 2.5) * 10) / 10), repCount: '1' } })
      }
    }
  }

  // Opponent quick picks for sport mode: everyone else with a result this session
  const tiers = eventData?.difficultyTiers ?? []
  // How the SELECTED rung is scored. A `Game` rung tops a drill ladder with the
  // real contest, so it swaps the reps/time input for win/draw/loss; a `weight`
  // rung swaps reps for load. Both are read off the tier, never matched by name.
  const rung = tiers.find(t => t.name === v.difficultyTier)
  const gameRung = allowGames && rung?.scoring === 'sport'
  const weightRung = rung?.scoring === 'weight'

  const showSport = allowGames && (mode === 'sport' || gameRung)
  // Keyed by player id, so two players sharing a display name stay two people
  // and a picked chip records a real match. Guests keep a name-only chip.
  const opponentPicks = showSport ? opponents : []
  const opponentPickActive = (p: { id: string | null; name: string }) =>
    p.id ? v.opponentId === p.id : !v.opponentId && v.opponentName === p.name

  const showTierChips = tiers.length > 0 && (
    mode === 'difficulty+time' || mode === 'difficulty+reps' ||
    mode === 'difficulty+distance' || mode === 'hold' || mode === 'distance+time')
  // The open modes (5 Oct 2026): any load, distance and time is entered as done.
  const openDistance = mode === 'distance+time' || mode === 'weight+distance+time'
  const showWeight = mode === 'strength' || mode === 'weight+time' || mode === 'weight+reps' ||
    mode === 'weight+distance+time' || weightRung
  // A weight rung records reps as well as load — the load ranks, the reps are
  // the record of what was actually done.
  // `records` is load-bearing, not decoration: a weight rung shows the rep field
  // only because it declares `records: 'reps'`.
  const showReps = mode === 'strength' || mode === 'reps' || mode === 'weight+reps' ||
    (mode === 'difficulty+reps' && !gameRung && (!weightRung || rung?.records === 'reps'))
  const showTime = mode === 'time' || mode === 'hold' || mode === 'weight+time' || openDistance ||
    (mode === 'difficulty+time' && !gameRung)
  // A raced contest (100m Sprint, Tag …) may record its time beside the result.
  const showRaceTime = showSport && mode === 'sport' && !!eventData?.recordsTime
  const showDistance = mode === 'distance' || openDistance || (mode === 'difficulty+distance' && !gameRung)
  const refMetres = eventData?.referenceMetres ?? 0
  const enteredMetres = entryMetres(v)
  // Golf and Disc Golf keep their stroke count on the Game rung.
  const showStrokes = mode === 'score' || (gameRung && rung?.records === 'strokes')
  const contentMissing = !eventData || eventData.howToPerform === 'Content coming soon.'
  const myResultsSorted = [...myResults].sort((a, b) => b.raw_score - a.raw_score)

  // zIndex above the top bar (1000–1010), so nothing ever sits over Submit.
  // Three parts: header, a body that scrolls, and a footer that does not, so
  // Submit is always under the thumb (v0.49.0.0). The sheet rides up on the
  // on-screen keyboard (lib/useKeyboardInset.ts), or the footer would sit
  // under it.
  const footer = showHow || !locked
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100 }}>
      <style>{`@keyframes qesUp { from { transform: translateY(100%); } to { transform: translateY(0); } }`}</style>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.8)' }} />
      <div style={{
        position: 'absolute', bottom: keyboardInset, left: '50%', transform: 'translateX(-50%)',
        width: 'min(640px, 100vw)', maxHeight: `calc(88dvh - ${keyboardInset}px)`, display: 'flex', flexDirection: 'column',
        background: 'var(--surface)', border: '1px solid var(--border-strong)', borderBottom: 'none',
        borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0', overflow: 'hidden', animation: 'qesUp 0.28s cubic-bezier(0.16,1,0.3,1)',
      }}>
        <div style={{ height: '4px', flexShrink: 0, background: 'linear-gradient(90deg, var(--red), var(--amber), var(--pink), var(--purple), var(--blue), var(--green))' }} />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '14px 16px 10px', flexShrink: 0 }}>
          <EventIcon slug={se.event_slug || eventData?.slug || ''} emoji={eventData?.emoji} domainNumber={se.domain_number} size={46} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '26px', lineHeight: 1, color: 'var(--white)', letterSpacing: '0.03em' }}>{se.event_name}</div>
            <div style={{ fontFamily: 'var(--font-label)', fontSize: '12px', color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: '3px' }}>
              {se.domain_name}
            </div>
          </div>
          <button className="press" onClick={() => setShowHow(h => !h)} style={{
            height: '38px', padding: '0 12px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
            background: showHow ? 'color-mix(in srgb, var(--blue) 15%, transparent)' : 'var(--surface-2)', border: `1px solid ${showHow ? 'var(--blue)' : 'var(--border-strong)'}`,
            color: showHow ? 'var(--white)' : 'var(--grey)', fontFamily: 'var(--font-label)',
            fontSize: '13px', letterSpacing: '0.1em', fontWeight: 600,
          }}>HOW TO</button>
          <button className="press" onClick={onClose} style={{
            width: '38px', height: '38px', borderRadius: 'var(--radius-md)', cursor: 'pointer', flexShrink: 0,
            background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--grey)', fontSize: '15px',
          }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: footer ? '0 16px 14px' : '0 16px calc(20px + env(safe-area-inset-bottom, 0px))' }}>
          {showHow ? (
            <div>
              <div style={{ ...QES_LBL, color: 'var(--amber)' }}>How to perform</div>
              <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: 'var(--grey-light)', fontWeight: 300, margin: 0 }}>
                {contentMissing ? 'Content coming soon — ask your Kaiārahi for a demo.' : eventData!.howToPerform}
              </p>
              <div style={{ ...QES_LBL, color: 'var(--amber)' }}>Rules</div>
              <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: 'var(--grey-light)', fontWeight: 300, margin: 0 }}>
                {contentMissing || eventData!.rules === 'Content coming soon.' ? 'Content coming soon.' : eventData!.rules}
              </p>
              {tiers.length > 0 && (
                <>
                  <div style={{ ...QES_LBL, color: 'var(--amber)' }}>Difficulty tiers</div>
                  {tiers.map(t => (
                    <div key={t.level} style={{ display: 'flex', gap: '10px', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '13.5px' }}>
                      <span style={{ fontFamily: 'var(--font-label)', color: 'var(--green)', width: '30px', flexShrink: 0, fontWeight: 600 }}>D{t.level}</span>
                      <span style={{ color: 'var(--grey-light)', fontWeight: 300 }}>
                        {t.name}
                        {t.detail && <span style={{ display: 'block', color: 'var(--grey)', fontSize: '12.5px' }}>{t.detail}</span>}
                      </span>
                    </div>
                  ))}
                </>
              )}
              {standards?.player && (
                <>
                  <div style={{ ...QES_LBL, color: 'var(--amber)' }}>Standards</div>
                  <StandardsLadderView ev={eventData} player={standards.player} bodyweightKg={standards.bodyweightKg}
                    reached={standards.reached} bodyweightPrompt={standards.bodyweightPrompt} />
                </>
              )}
            </div>
          ) : (
            <div>
              {/* Today's best and the record to beat, one compact row */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                {[
                  { label: bestLabel, value: myBestResult ? (mode === 'sport' ? sportWDL(myResults) : myBestResult.score_label) : null, colour: 'var(--green)' },
                  { label: prLabel, value: seasonPRNum !== null ? formatPR(seasonPRNum, mode, eventData?.slug, eventData) : null, colour: 'var(--amber)' },
                ].map(t => (
                  <div key={t.label} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: '8px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '7px 10px' }}>
                    <div style={{ fontFamily: 'var(--font-label)', fontSize: '12px', color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.1em', flexShrink: 0 }}>{t.label}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: t.value ? t.colour : 'var(--grey)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.value ?? '—'}</div>
                  </div>
                ))}
              </div>

              {locked ? (
                <div style={{ background: 'var(--red-tint)', border: '1px solid var(--red)', borderRadius: 'var(--radius-md)', padding: '12px 14px', marginTop: '14px', color: 'var(--red)', fontSize: '13px' }}>
                  Scoring is closed
                </div>
              ) : (
                <>
                  {editingResult && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--blue-tint)', border: '1px solid color-mix(in srgb, var(--blue) 33%, transparent)', borderRadius: 'var(--radius-md)', padding: '8px 12px', marginTop: '12px' }}>
                      <span style={{ fontSize: '12.5px', color: 'var(--blue)', fontFamily: 'var(--font-label)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Editing: {editingResult.score_label}</span>
                      <button className="press" onClick={() => { keepExistingMatch.current = false; setEditingResult(null); setTouched(true); setV({ ...EMPTY_VALS }) }} style={{ fontSize: '12px', color: 'var(--grey-light)', background: 'none', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-pill)', minHeight: '36px', padding: '0 14px', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  )}

                  {/* Variation selector (rare) */}
                  {eventData?.variations && (
                    <>
                      <div style={QES_LBL}>Variation</div>
                      <select value={v.exerciseVariation} onChange={e => set({ exerciseVariation: e.target.value })} style={{ ...INP, fontSize: '15px' }}>
                        <option value="">Select variation...</option>
                        {eventData.variations.map((va, i) => (
                          <option key={va} value={va}>D{i + 1} — {va}{eventData.weightVariations?.includes(va) ? ' (weight + reps)' : ''}</option>
                        ))}
                      </select>
                    </>
                  )}

                  {/* Levels. The row stays (a ladder can be twelve long); the
                      chosen one is scrolled into view, names wrap instead of
                      being cut off, and the chosen level is spelled out under
                      the row so nobody has to open How To to read it. */}
                  {showTierChips && !distanceMode && (
                    <>
                      <div style={QES_LBL}>Level</div>
                      <div ref={levelRow} className="no-scrollbar" style={{ position: 'relative', display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                        {tiers.map(t => {
                          const sel = v.difficultyTier === t.name
                          return (
                            <button className="press" key={t.level} aria-pressed={sel} onClick={() => set({ difficultyTier: t.name })} style={{
                              flexShrink: 0, minWidth: '64px', maxWidth: '120px', minHeight: '56px', padding: '8px 11px', borderRadius: 'var(--radius-md)', cursor: 'pointer', textAlign: 'center',
                              background: sel ? 'color-mix(in srgb, var(--green) 12%, transparent)' : 'var(--surface-2)', border: `1px solid ${sel ? 'var(--green)' : 'var(--border-strong)'}`,
                            }}>
                              <div style={{ fontFamily: 'var(--font-label)', fontSize: '14px', fontWeight: 600, color: sel ? 'var(--green)' : 'var(--white)' }}>D{t.level}</div>
                              <div style={{
                                fontFamily: 'var(--font-label)', fontSize: '12px', lineHeight: 1.2, color: sel ? 'var(--green)' : 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.04em',
                                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                              }}>{t.name}</div>
                            </button>
                          )
                        })}
                      </div>
                      {rung && (
                        <div style={{ fontSize: '13px', color: 'var(--grey)', marginTop: '6px', lineHeight: 1.4 }}>
                          <span style={{ color: 'var(--white)' }}>D{rung.level} {rung.name}</span>
                          {rung.detail && <> · {rung.detail}</>}
                        </div>
                      )}
                    </>
                  )}

                  {/* Sets — a lift, logged the way it is trained */}
                  {setMode && (
                    <>
                      <div style={QES_LBL}>Sets</div>
                      {setRows.length === 0 && (
                        <div style={{ fontSize: 13, color: 'var(--grey)', marginBottom: 8 }}>
                          Add the sets you did. The best one counts toward your colours.
                        </div>
                      )}
                      {setRows.map((r, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ width: 22, color: 'var(--grey)', fontFamily: 'var(--font-label)', fontSize: 13 }}>{i + 1}</span>
                          <input type="number" {...numProps} inputMode="decimal" value={r.weightKg} aria-label={`Set ${i + 1} weight`}
                            onChange={e => setSet(i, { weightKg: e.target.value })} placeholder="kg"
                            style={{ ...QES_INP, fontSize: 22 }} />
                          <span style={{ color: 'var(--grey)' }}>×</span>
                          <input type="number" {...numProps} inputMode="numeric" value={r.reps} aria-label={`Set ${i + 1} reps`}
                            onChange={e => setSet(i, { reps: e.target.value })} placeholder="reps"
                            style={{ ...QES_INP, fontSize: 22 }} />
                          <button className="press" onClick={() => set({ setRows: setRows.filter((_, j) => j !== i) })}
                            aria-label={`Remove set ${i + 1}`}
                            style={{ minWidth: 44, minHeight: 44, borderRadius: 'var(--radius-md)', background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--grey)', cursor: 'pointer' }}>✕</button>
                        </div>
                      ))}
                      <button className="press" onClick={addSet} style={{
                        width: '100%', minHeight: 48, borderRadius: 'var(--radius-pill)', cursor: 'pointer', marginBottom: 6,
                        background: 'none', border: '1px dashed var(--border-strong)', color: 'var(--grey)',
                        fontFamily: 'var(--font-label)', fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase',
                      }}>+ Set</button>
                      <div style={{ fontSize: 12.5, color: 'var(--grey)', lineHeight: 1.5 }}>
                        {estimate
                          ? `Best set — ${estimate.score_label}`
                          : `Add each set you did. Your best set, by estimated 1RM, is what grades. Reps past ${MAX_ESTIMATED_REPS} count as ${MAX_ESTIMATED_REPS}.`}
                      </div>
                    </>
                  )}

                  {/* Distance and time — a run or a ride as it was actually done */}
                  {distanceMode && (
                    <>
                      <div style={QES_LBL}>Distance and time</div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <input type="number" {...numProps} inputMode="decimal" value={v.distanceKm ?? ''} aria-label="Distance in kilometres"
                          onChange={e => set({ distanceKm: e.target.value })} placeholder="km" style={QES_INP} />
                        <input type="number" {...numProps} inputMode="numeric" value={v.timeMins} aria-label="Minutes"
                          onChange={e => set({ timeMins: e.target.value })} placeholder="min" style={QES_INP} />
                        <span style={{ color: 'var(--grey)', fontSize: 26, fontFamily: 'var(--font-display)' }}>:</span>
                        <input type="number" {...numProps} inputMode="numeric" value={v.timeSecs} aria-label="Seconds"
                          onChange={e => set({ timeSecs: e.target.value })} placeholder="sec" style={QES_INP} />
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--grey)', marginTop: 8, lineHeight: 1.5 }}>
                        {naturalMetres > 0 && naturalSecs > 0
                          ? `${paceLabel(naturalMetres, naturalSecs)}${estimate ? ` · ${estimate.score_label}` : ' · too short to compare to a rung, so it is recorded but does not grade'}`
                          : 'Everything you cover counts as training.'}
                      </div>
                    </>
                  )}

                  {/* Weight stepper */}
                  {showWeight && !setMode && (
                    <>
                      <div style={QES_LBL}>{mode === 'weight+reps' ? 'Weight (kg, 0 for bodyweight)' : 'Weight (kg)'}</div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <StepBtn label="2.5kg less" onClick={() => bumpNum('weightKg', -2.5)}>−</StepBtn>
                        <input type="number" {...numProps} inputMode="decimal" value={v.weightKg} onChange={e => set({ weightKg: e.target.value })} placeholder="0" style={QES_INP} />
                        <StepBtn label="2.5kg more" onClick={() => bumpNum('weightKg', 2.5)}>+</StepBtn>
                      </div>
                      <StepChips steps={[-5, -1, 1, 5]} unit="kg" onStep={d => bumpNum('weightKg', d)} />
                    </>
                  )}

                  {/* Reps stepper */}
                  {showReps && !setMode && (
                    <>
                      <div style={QES_LBL}>{rung?.unit === 'secs' ? 'Seconds' : 'Reps'}</div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <StepBtn label="One less" onClick={() => bumpNum('repCount', -1, 0)}>−</StepBtn>
                        <input type="number" {...numProps} inputMode="numeric" value={v.repCount} onChange={e => set({ repCount: e.target.value })} placeholder="0" style={QES_INP} />
                        <StepBtn label="One more" onClick={() => bumpNum('repCount', 1)}>+</StepBtn>
                      </div>
                      <StepChips steps={[5, 10]} onStep={d => bumpNum('repCount', d)} />
                      {mode === 'strength' && (() => {
                        const w = parseFloat(v.weightKg) || 0
                        const r = parseInt(v.repCount) || 0
                        return (
                          <div style={{ fontSize: 12.5, color: 'var(--grey)', lineHeight: 1.5, marginTop: 8 }}>
                            {w > 0 && r > 1 && <span style={{ color: 'var(--grey-light)' }}>Est. 1RM {estimatedOneRm(w, r)}kg. </span>}
                            Your lift ranks on its estimated 1RM, so more reps score higher. Reps past {MAX_ESTIMATED_REPS} count as {MAX_ESTIMATED_REPS}.
                          </div>
                        )
                      })()}
                    </>
                  )}

                  {/* Time stepper (min:sec, ±5s) */}
                  {showTime && !distanceMode && (
                    <>
                      <div style={QES_LBL}>{mode === 'time' || openDistance || isTimedEffort(eventData?.slug) ? 'Time' : 'Hold time'}</div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <StepBtn label="5 seconds less" onClick={() => bumpTime(-5)}>−</StepBtn>
                        <input type="number" {...numProps} inputMode="numeric" value={v.timeMins} onChange={e => set({ timeMins: e.target.value })} placeholder="min" style={QES_INP} />
                        <span style={{ color: 'var(--grey)', fontSize: '26px', fontFamily: 'var(--font-display)' }}>:</span>
                        {/* A timed level (the sprints, Sport Stacking) is timed to a tenth, so its keypad needs a point. */}
                        <input type="number" {...numProps} inputMode={isTimedEffort(eventData?.slug) ? 'decimal' : 'numeric'} value={v.timeSecs} onChange={e => set({ timeSecs: e.target.value })} placeholder="sec" style={QES_INP} />
                        <StepBtn label="5 seconds more" onClick={() => bumpTime(5)}>+</StepBtn>
                      </div>
                      <StepChips steps={[-1, 1]} unit="s" onStep={bumpTime} />
                    </>
                  )}

                  {/* Sprint (sec.cs) */}
                  {mode === 'sprint' && (
                    <>
                      <div style={QES_LBL}>Time (seconds . centiseconds)</div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input type="number" {...numProps} inputMode="numeric" value={v.timeSecs} onChange={e => set({ timeSecs: e.target.value })} placeholder="sec" style={QES_INP} />
                        <span style={{ color: 'var(--grey)', fontSize: '26px', fontFamily: 'var(--font-display)' }}>.</span>
                        <input type="number" {...numProps} inputMode="numeric" value={v.sprintCs} onChange={e => set({ sprintCs: e.target.value })} placeholder="cs" min={0} max={99} style={QES_INP} />
                      </div>
                    </>
                  )}

                  {/* Distance */}
                  {showDistance && (
                    <>
                      <div style={QES_LBL}>Distance</div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input type="number" {...numProps} inputMode="decimal" value={v.distanceVal} aria-label="Distance" onChange={e => set({ distanceVal: e.target.value })} placeholder="0" style={QES_INP} />
                        <div style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', flexShrink: 0 }} hidden={mode !== 'distance' && !openDistance}>
                          {(openDistance ? (['m', 'km'] as const) : (['m', 'cm'] as const)).map(u => (
                            <button className="press" key={u} onClick={() => set({ distanceUnit: u })} aria-pressed={v.distanceUnit === u} style={{
                              padding: '14px 18px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px',
                              background: v.distanceUnit === u ? 'var(--blue)' : 'var(--surface-2)',
                              color: v.distanceUnit === u ? 'var(--white)' : 'var(--grey)',
                            }}>{u}</button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* What an open distance effort predicts, so the player sees what ranks */}
                  {mode === 'distance+time' && refMetres > 0 && (
                    <div style={{ fontSize: 12.5, color: 'var(--grey)', marginTop: 8, lineHeight: 1.5 }}>
                      {enteredMetres > 0 && enteredMetres < minEstimateMetres(refMetres)
                        ? natural
                          ? shortRecordHint(refMetres)
                          : `At least ${fmtDistance(minEstimateMetres(refMetres))} to count.`
                        : scored && enteredMetres > 0 && Math.round(enteredMetres) !== refMetres
                          ? `${paceLabel(enteredMetres, (parseFloat(v.timeMins) || 0) * 60 + (parseFloat(v.timeSecs) || 0))} · ranks as ${scored.score_label.split(' · est. ')[1] ?? ''}${
                            enteredMetres < refMetres ? `, below every full ${fmtDistance(refMetres)}. ${estimateNote}` : ''}`
                          : `Any distance from ${fmtDistance(minEstimateMetres(refMetres))}. It ranks on the ${fmtDistance(refMetres)} time it predicts, and a full ${fmtDistance(refMetres)} or more always beats an estimate.`}
                    </div>
                  )}
                  {mode === 'weight+distance+time' && (
                    <div style={{ fontSize: 12.5, color: 'var(--grey)', marginTop: 8, lineHeight: 1.5 }}>
                      Heaviest wins, then the furthest distance, then the fastest time.
                    </div>
                  )}

                  {/* Sport, and the `Game` rung that tops a drill ladder */}
                  {showSport && (
                    <>
                      {contest?.({
                        // No keepExistingMatch write: a picked id is recorded whatever it says.
                        pick: (id, name) => set({ opponentName: name, opponentId: id }),
                        pickedId: v.opponentId || null,
                      })}
                      <div style={QES_LBL}>Result</div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        {(['win', 'draw', 'loss'] as const).map(r => {
                          const colors = { win: 'var(--green)', draw: 'var(--amber)', loss: 'var(--red)' }
                          const active = v.sportResult === r
                          return (
                            <button className="press" key={r} onClick={() => set({ sportResult: r })} style={{
                              flex: 1, padding: '18px 0', border: `2px solid ${active ? colors[r] : 'var(--border)'}`,
                              borderRadius: 'var(--radius-lg)', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: '20px',
                              letterSpacing: '0.05em', background: active ? `color-mix(in srgb, ${colors[r]} 13%, transparent)` : 'var(--surface)',
                              color: active ? colors[r] : 'var(--grey)',
                            }}>{r.toUpperCase()}</button>
                          )
                        })}
                      </div>
                      <div style={QES_LBL}>Opponent</div>
                      {opponentPicks.length > 0 && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                          {opponentPicks.map(p => {
                            const blocked = !!p.id && !!opponentBlocked?.(p.id)
                            return (
                              <button className="press" key={p.id ?? `guest:${p.name}`} disabled={blocked} title={blocked ? 'Not a safe match today' : undefined}
                                onClick={() => { keepExistingMatch.current = false; set({ opponentName: p.name, opponentId: p.id ?? '' }) }} style={{
                                ...QES_CHIP,
                                borderColor: opponentPickActive(p) ? 'var(--blue)' : 'var(--border-strong)',
                                background: opponentPickActive(p) ? 'var(--blue)' : 'var(--surface-2)',
                                ...(blocked ? { opacity: 0.35, cursor: 'not-allowed', textDecoration: 'line-through' } : {}),
                              }}>{p.name}</button>
                            )
                          })}
                        </div>
                      )}
                      {opponentBlocked && opponentPicks.some(p => p.id && opponentBlocked(p.id)) && (
                        <div style={{ fontSize: '12px', color: 'var(--grey)', marginBottom: '8px', lineHeight: 1.4 }}>
                          Crossed out: not a safe match today (age group, bodyweight or sex).
                        </div>
                      )}
                      {unsafeOpponent && (
                        <div role="alert" style={{ fontSize: '12.5px', color: 'var(--red)', marginBottom: '8px', lineHeight: 1.4 }}>
                          {v.opponentName || 'This player'} is not a safe match for you today. Pick someone else.
                        </div>
                      )}
                      <input value={v.opponentName} onChange={e => { keepExistingMatch.current = false; set({ opponentName: e.target.value, opponentId: '' }) }} placeholder="Opponent name (optional)" style={{ ...INP, fontSize: '15px' }} />
                      {/* A typed name cannot be rated — only a picked player records the match. */}
                      {v.opponentName.trim() && !v.opponentId && opponentPicks.some(p => p.id) &&
                        !opponentPicks.some(p => p.id === null && p.name === v.opponentName.trim()) && (
                        <div style={{ fontSize: '12px', color: 'var(--grey)', marginTop: '6px', lineHeight: 1.4 }}>
                          Typed names aren&apos;t recorded as a match. Pick your opponent above so this game counts.
                        </div>
                      )}
                      {/* The 22 Oct 2026 Teqball losers skipped this, and nobody was rated
                          until their plain loss was read as backing (lib/matches.ts corroborate). */}
                      {!v.opponentName.trim() && !v.opponentId && opponentPicks.some(p => p.id) && (
                        <div style={{ fontSize: '12px', color: 'var(--grey)', marginTop: '6px', lineHeight: 1.4 }}>
                          Pick your opponent above so this game counts toward both ratings.
                        </div>
                      )}
                      <input value={v.sportScore} onChange={e => set({ sportScore: e.target.value })} placeholder="Score e.g. 21–18 (optional)" style={{ ...INP, fontSize: '15px', marginTop: '8px' }} />
                      {showRaceTime && (
                        <>
                          <div style={QES_LBL}>Time (optional)</div>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <input type="number" {...numProps} inputMode="numeric" value={v.timeMins} aria-label="Minutes"
                              onChange={e => set({ timeMins: e.target.value })} placeholder="min" style={QES_INP} />
                            <span style={{ color: 'var(--grey)', fontSize: '26px', fontFamily: 'var(--font-display)' }}>:</span>
                            <input type="number" {...numProps} inputMode="decimal" value={v.timeSecs} aria-label="Seconds"
                              onChange={e => set({ timeSecs: e.target.value })} placeholder="sec" style={QES_INP} />
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--grey)', marginTop: 6, lineHeight: 1.4 }}>
                            Recorded with the result. The win, draw or loss is what counts.
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {/* Golf/Disc Golf strokes */}
                  {showStrokes && (
                    <>
                      <div style={QES_LBL}>Stroke count</div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <StepBtn label="One stroke less" onClick={() => bumpNum('scoreInput', -1, 1)}>−</StepBtn>
                        <input type="number" {...numProps} inputMode="numeric" value={v.scoreInput} onChange={e => set({ scoreInput: e.target.value })} placeholder="e.g. 18" style={QES_INP} />
                        <StepBtn label="One stroke more" onClick={() => bumpNum('scoreInput', 1)}>+</StepBtn>
                      </div>
                    </>
                  )}

                  {/* Quick picks */}
                  {quickPicks.length > 0 && (
                    <>
                      <div style={QES_LBL}>Quick pick</div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {quickPicks.map(qp => (
                          <button className="press" key={qp.label} onClick={() => set(qp.patch)} style={{ ...QES_CHIP, borderColor: 'color-mix(in srgb, var(--amber) 33%, transparent)', color: 'var(--amber)' }}>{qp.label}</button>
                        ))}
                      </div>
                    </>
                  )}

                </>
              )}

              {/* Today's submissions */}
              {myResults.length > 0 && (
                <>
                  <div style={{ ...QES_LBL, display: 'flex', justifyContent: 'space-between' }}>
                    <span>{bestLabel === "Today's best" ? "Today's scores" : 'Scores so far'}</span>
                    {mode === 'sport' && <span style={{ color: 'var(--green)' }}>{sportWDL(myResults)}</span>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {myResultsSorted.map(r => (
                      <div key={r.id} style={{
                        background: editingResult?.id === r.id ? 'var(--blue-tint)' : 'var(--surface)',
                        border: `1px solid ${editingResult?.id === r.id ? 'color-mix(in srgb, var(--blue) 33%, transparent)' : 'var(--border)'}`,
                        borderRadius: 'var(--radius-md)', padding: '6px 6px 6px 14px', display: 'flex', alignItems: 'center', gap: '8px', minHeight: '56px',
                      }}>
                        <div style={{ fontSize: '15px', color: 'var(--white)', flex: 1 }}>{r.score_label}</div>
                        {r.is_pr && (
                          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--amber)', background: 'color-mix(in srgb, var(--amber) 13%, transparent)', borderRadius: 'var(--radius-sm)', padding: '2px 6px', fontFamily: 'var(--font-label)', letterSpacing: '0.05em' }}>PR</div>
                        )}
                        {r.pending && (
                          <div style={{ fontSize: '12px', color: 'var(--grey)', fontFamily: 'var(--font-label)', letterSpacing: '0.08em', textTransform: 'uppercase', flexShrink: 0 }}>Saving</div>
                        )}
                        {!locked && !r.pending && (confirmDeleteId === r.id ? (
                          <>
                            <span style={{ fontFamily: 'var(--font-label)', fontSize: '13px', color: 'var(--red)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Delete?</span>
                            <button className="press" onClick={() => { setConfirmDeleteId(null); void handleSheetDelete(r.id) }}
                              style={{ ...ROW_BTN, background: 'var(--red)', borderColor: 'var(--red)', color: 'var(--white)' }}>Delete</button>
                            <button className="press" onClick={() => setConfirmDeleteId(null)} style={ROW_BTN}>Keep</button>
                          </>
                        ) : (
                          <>
                            <button className="press" onClick={() => {
                              const opp = opponentIdFor(r.opponent_name)
                              keepExistingMatch.current = !!r.opponent_name && !opp
                              setEditingResult(r)
                              setTouched(true)
                              setV({ ...EMPTY_VALS, ...valsFromResult(mode, r), opponentId: opp ?? '' })
                            }} style={{ ...ROW_BTN, color: 'var(--blue-light)', borderColor: 'color-mix(in srgb, var(--blue) 40%, transparent)' }}>Edit</button>
                            <button className="press" onClick={() => setConfirmDeleteId(r.id)} aria-label={`Delete ${r.score_label}`}
                              style={{ ...ROW_BTN, color: 'var(--grey-light)' }}>Delete</button>
                          </>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {prRows.length > 0 && (
                <>
                  <div style={QES_LBL}>{eventData?.recordDistances?.length ? 'Your records by distance' : eventData?.hasDifficultyTiers ? 'Your records by level' : 'Your top scores'}</div>
                  <PRBoardView
                    ev={eventData}
                    rows={prRows}
                    currentLevel={tiers.length > 0 && v.difficultyTier ? tiers.findIndex(t => t.name === v.difficultyTier) : null}
                    colour={domainColor(se.domain_number)}
                    onPick={locked ? undefined : row => {
                      keepExistingMatch.current = false
                      setTouched(true)
                      setEditingResult(null)
                      // A distance record pre-fills what was actually done;
                      // the rest decode their one number.
                      setV({
                        ...EMPTY_VALS,
                        ...(row.distance_m && row.time_seconds
                          ? valsFromResult(mode, {
                              raw_score: row.raw_score ?? 0, difficulty_tier: row.difficulty_tier,
                              result_type: null, opponent_name: null, match_score: null,
                              weight_kg: row.weight_kg ?? null, reps: null,
                              time_seconds: row.time_seconds, distance_m: row.distance_m,
                            })
                          : row.raw_score !== null ? valsFromRaw(mode, eventData, row.raw_score) : {}),
                      })
                    }}
                  />
                </>
              )}

            </div>
          )}
        </div>

        {/* Footer: pinned, never scrolls */}
        {footer && (
          <div style={{ flexShrink: 0, padding: '10px 16px calc(12px + env(safe-area-inset-bottom, 0px))', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
            {showHow ? (
              <button className="press" onClick={() => setShowHow(false)} style={{
                width: '100%', height: '52px', borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'var(--white)', cursor: 'pointer',
                fontFamily: 'var(--font-label)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '14px',
              }}>Back to scoring</button>
            ) : (
              <>
                {error && <div role="alert" style={{ color: 'var(--red)', fontSize: '13px', marginBottom: '8px' }}>{error}</div>}
                <button className="press" onClick={handleSheetSubmit} disabled={!canSubmit} style={{
                  width: '100%', height: '58px', border: 'none', borderRadius: 'var(--radius-pill)',
                  cursor: canSubmit ? 'pointer' : 'default',
                  background: canSubmit ? 'linear-gradient(90deg, var(--red), var(--amber), var(--pink), var(--purple), var(--blue), var(--green))' : 'var(--surface-2)',
                  color: canSubmit ? 'var(--dark)' : 'var(--grey)',
                  fontFamily: 'var(--font-label)', textTransform: 'uppercase',
                  letterSpacing: '0.12em', fontSize: '16px', fontWeight: 600,
                }}>
                  {submitting ? 'Saving...'
                    : needsTouch ? 'Change something to submit'
                    : scored || shortEffort ? `${editingResult ? 'Save' : 'Submit'} — ${(scored ?? shortEffort)!.score_label}`
                    : 'Enter your score'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
