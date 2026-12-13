'use client'

// ─── Playing a personal game ─────────────────────────────────────────────────
// The same screen an official game uses — progress header, "Still to play" and
// "Scored" lists, the quick-entry sheet — over a WORKOUT instead of a session.
// Everything drawn here comes from components/play/*, so a change to scoring
// lands in both places at once.
//
// What differs from a game, and why:
//   · no division rank on a row and no leaderboard: a personal game is
//     training, never ranked, and a solo score never ranks anyone in public;
//   · a Game rung records no win or loss (the database refuses a logged game
//     result), so playing one is recorded as training. EXCEPT in a training
//     session a kaiwhakawā runs (since 20261026220347): there the player may
//     play the kaiwhakawā, the win/draw/loss is kept, and the game counts
//     toward both ratings (record_entry_match);
//   · it has a colour of its own (workoutColourRung): each event's best score
//     graded as HOME grades it, averaged over the plan, a skipped event Mā.
//     Every button is coloured by the grade it reaches, as on the game screen;
//   · it is open until Finish, and the NZ day closes it. Entries stay editable
//     for 7 days, which is the database's window.

import { usePRRows } from '@/lib/usePRRows'
import { isNewPR } from '@/lib/prBoard'
import { useActivePlayer } from '@/lib/useActivePlayer'
import { lastTrainingPlan } from '@/lib/training'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { nextUnscored } from '@/lib/nextEvent'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import { getEventBySlug } from '@/lib/eventData'
import { formatNZDate } from '@/lib/dates'
import { entryPayload, isOpen, planEvents, sortPlan, PLAN_MAX } from '@/lib/personalGame'
import QuickEntrySheet from '@/components/play/QuickEntrySheet'
import EventListRow from '@/components/play/EventListRow'
import { ProgressSegments, type PlayEvent, type EntryRow } from '@/components/play/chrome'
import BodyweightField from '@/components/play/BodyweightField'
import EventPlanPicker from '@/components/play/EventPlanPicker'
import Toast, { ToastButton, ToastText } from '@/components/play/Toast'
import { GradeDot } from '@/components/GradeDot'
import { useGradeProfile } from '@/lib/useGradeProfile'
import { useSportRatings } from '@/lib/useSportRatings'
import { gameEventLine, gameEventLineText } from '@/lib/gameEventLine'
import { scoreRung, rungSegment, workoutColourRung, workoutSlugs } from '@/lib/scoreColour'
import { gradeForRung } from '@/lib/grading'
import type { EntryVals } from '@/lib/scoring'
import { forgetLoadedMatches } from '@/lib/matchesShared'
import { isHead } from '@/lib/kaiarahi'

const supabase = createClient()

type Entry = EntryRow & { event_slug: string | null }

/** The entry columns this screen reads, on a load and back from each write. */
const ENTRY_COLS = 'id, event_slug, raw_score, score_label, difficulty_tier, weight_kg, reps, time_seconds, distance_m, exercise_variation'

/** A stored entry as the play screen draws it. A workout entry holds no game result. */
const asEntry = (r: Entry): Entry => ({
  ...r, raw_score: Number(r.raw_score ?? 0), result_type: null, opponent_name: null, match_score: null,
})

type Workout = {
  id: string
  player_id: string
  performed_on: string
  witnessed: boolean
  finished_at: string | null
  planned_events: string[] | null
  notes: string | null
  /** Who created it. In a training session (witnessed), the kaiwhakawā running it. */
  logged_by: string | null
}

/** A planned event as the play screen draws it. The slug IS the id here. */
function playEvents(plan: readonly string[]): PlayEvent[] {
  // Domain 1 to 10, then the order planned: the same order the live game uses.
  // Array.sort is stable, so events in one domain keep their planned order.
  return [...planEvents(plan)].sort((a, b) => a.domainNumber - b.domainNumber).map(e => ({
    id: e.slug,
    domain_number: e.domainNumber,
    domain_name: e.domain,
    event_name: e.name,
    event_slug: e.slug,
    input_mode: e.inputMode,
  }))
}

export default function PersonalGamePage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [sheetSlug, setSheetSlug] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const { self } = useActivePlayer()
  const [clientName, setClientName] = useState<string | null>(null)
  const [kaiwhakawaName, setKaiwhakawaName] = useState<string | null>(null)
  const [lastPlan, setLastPlan] = useState<string[]>([])
  const [notFound, setNotFound] = useState(false)
  // Entries that carry a game against the kaiwhakawā, so editing one keeps its
  // opponent instead of silently dropping the match.
  const [matchedEntries, setMatchedEntries] = useState<ReadonlySet<string>>(new Set())

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('workouts')
      .select(`id, player_id, performed_on, witnessed, finished_at, planned_events, notes, logged_by, workout_entries(${ENTRY_COLS})`)
      .eq('id', id)
      .maybeSingle()
    if (e || !data) { setNotFound(true); return }
    const w = data as Workout & { workout_entries: Entry[] }
    setWorkout(w)
    const ids = (w.workout_entries ?? []).map(r => r.id)
    if (w.witnessed && ids.length > 0) {
      // Its own query: a failure only means an edit asks for the opponent again.
      const { data: ms } = await supabase.from('matches').select('workout_entry_id').in('workout_entry_id', ids)
      setMatchedEntries(new Set(((ms ?? []) as { workout_entry_id: string }[]).map(m => m.workout_entry_id)))
    }
    setEntries((w.workout_entries ?? []).map(asEntry))
  }, [id])

  // Every setState in `load` follows its first await; it is awaited from an
  // async function here because the hooks lint cannot follow the await inside
  // a function declared outside the effect.
  useEffect(() => {
    const run = async () => { await load() }
    void run()
  }, [load])

  const plan = workout?.planned_events ?? []
  const events = useMemo(() => playEvents(plan), [plan])
  const { rows: prRows, reload: reloadPRs } = usePRRows(workout?.player_id ?? null, events.map(e => e.id))
  // Lifetime best per event, for the pre-fill and the "Your best" tile.
  const bestRaw = (slug: string): number | null => {
    const rs = prRows[slug] ?? []
    const scored = rs.map(r => r.raw_score).filter((n): n is number => n !== null)
    return scored.length > 0 ? Math.max(...scored) : null
  }
  const entriesFor = useCallback((slug: string) => entries.filter(e => e.event_slug === slug), [entries])
  // What the sheet sees: a game against the kaiwhakawā names them, which the
  // sheet resolves to their id, so an edit keeps the match.
  const sheetEntriesFor = (slug: string) => entriesFor(slug).map(e =>
    matchedEntries.has(e.id) && kaiwhakawaName ? { ...e, opponent_name: kaiwhakawaName } : e)
  const scoredSlugs = useMemo(
    () => new Set(entries.map(e => e.event_slug).filter((s): s is string => !!s)),
    [entries])
  // What colours a score: the player's ladder and the bodyweight declared for
  // the day the workout was trained. Any failure leaves the buttons neutral.
  const gradeProfile = useGradeProfile(workout?.player_id ?? null, workout?.performed_on ?? '')
  // The rating line on a win/draw/loss button. A personal game cannot hold a
  // real result, so the colour stays as it is; only the games-to-a-rating count
  // and the rating show.
  const sportRatings = useSportRatings(workout?.player_id ?? null)
  const gameLineFor = (slug: string) => {
    const line = gameEventLine(getEventBySlug(slug), sportRatings.ratings)
    return line ? gameEventLineText(line) : undefined
  }
  const rungFor = useCallback((slug: string) => scoreRung(
    getEventBySlug(slug), entries.filter(e => e.event_slug === slug), gradeProfile.player, gradeProfile.bodyweightKg,
  ), [entries, gradeProfile.player, gradeProfile.bodyweightKg])
  // Hidden until something is scored, as on the game screen: "Mā" beside
  // "0 of 4 scored" reads as a verdict, not an empty state.
  const workoutColour = gradeProfile.player && entries.length > 0
    ? gradeForRung(workoutColourRung(
        // workoutSlugs, not the plan alone: a scored event taken off the plan
        // still counts, exactly as play history counts it.
        workoutSlugs(plan, entries.map(e => e.event_slug))
          .map(slug => ({ ev: getEventBySlug(slug), rows: entriesFor(slug) })),
        gradeProfile.player, gradeProfile.bodyweightKg))
    : null
  const segmentFill = (ev: PlayEvent) => rungSegment(rungFor(ev.id)) ?? 'var(--grey)'

  const open = workout ? isOpen(workout) : false
  const locked = !open
  // A witnessed workout is a training session a kaiwhakawā runs. Both of them
  // score in it while it is open; only the kaiwhakawā changes the plan or
  // finishes it (the database enforces the same split).
  // Running a training session is a Kaiwhakawā power (can_log_for).
  const isJudge = isHead(self?.kaiarahi_level)
  const coached = !!workout?.witnessed
  const canRun = !coached || isJudge

  // Who the session is for, so the kaiwhakawā running several can tell them apart.
  useEffect(() => {
    if (!coached || !isJudge || !workout) return
    let cancelled = false
    supabase.from('players_public').select('display_name').eq('id', workout.player_id).maybeSingle()
      .then(({ data }) => { if (!cancelled) setClientName((data as { display_name: string } | null)?.display_name ?? null) })
    return () => { cancelled = true }
  }, [coached, isJudge, workout?.player_id])

  // The kaiwhakawā running a training session, the one opponent a game in it
  // can name. Only while the session is open: the database refuses a game
  // result in a finished one.
  const kaiwhakawaId = coached && workout?.logged_by && workout.logged_by !== workout.player_id ? workout.logged_by : null
  useEffect(() => {
    if (!kaiwhakawaId) return
    let cancelled = false
    supabase.from('players_public').select('display_name').eq('id', kaiwhakawaId).maybeSingle()
      .then(({ data }) => { if (!cancelled) setKaiwhakawaName((data as { display_name: string } | null)?.display_name ?? null) })
    return () => { cancelled = true }
  }, [kaiwhakawaId])
  const playsKaiwhakawa = !!kaiwhakawaId && open
  const opponents = useMemo(
    () => playsKaiwhakawa ? [{ id: kaiwhakawaId!, name: kaiwhakawaName ?? 'Kaiārahi' }] : [],
    [playsKaiwhakawa, kaiwhakawaId, kaiwhakawaName])

  // "Repeat last session": the previous session's events, offered on an empty one.
  const planIsEmpty = (workout?.planned_events?.length ?? 0) === 0
  useEffect(() => {
    if (!coached || !isJudge || !planIsEmpty || !workout) return
    let cancelled = false
    lastTrainingPlan(supabase, workout.player_id, workout.id).then(p => { if (!cancelled) setLastPlan(p) })
    return () => { cancelled = true }
  }, [coached, isJudge, planIsEmpty, workout?.player_id, workout?.id])


  const sheetEvent = sheetSlug ? events.find(e => e.id === sheetSlug) : undefined

  const setPlan = async (next: string[]) => {
    if (!workout) return
    const { error: e } = await supabase.from('workouts').update({ planned_events: next }).eq('id', workout.id)
    if (e) { setError(e.message); return }
    setWorkout({ ...workout, planned_events: next })
  }

  const submit = async (slug: string, v: EntryVals, editingId: string | null, matchOpponents: string[] | null) => {
    const ev = getEventBySlug(slug)
    if (!ev || !workout) return { error: 'That event is no longer on the roster', isPR: false }
    // A win/draw/loss is kept only in an open training session, where the
    // kaiwhakawā is in the room; anywhere else the Game rung stays training.
    const payload = entryPayload(ev, v, { allowGameScore: playsKaiwhakawa })
    if (!payload) return { error: 'Enter a valid score first', isPR: false }
    // A short distance effort (no raw_score) can still set a record at its
    // own distance, so the whole row goes to the PR rule.
    const isPR = isNewPR(ev, prRows[slug] ?? [], {
      raw_score: payload.raw_score ?? null, difficulty_tier: payload.difficulty_tier ?? null,
      distance_m: payload.distance_m, time_seconds: payload.time_seconds, weight_kg: payload.weight_kg,
    }, editingId ? `logged:${editingId}` : null)
    // The write hands back the stored row, which is drawn at once. Until v0.51
    // the sheet waited for the write AND a re-read of the whole workout and
    // the player's records before it closed: two round trips on gym signal.
    const written = editingId
      ? await supabase.from('workout_entries').update(payload).eq('id', editingId).select(ENTRY_COLS).maybeSingle()
      : await supabase.from('workout_entries').insert({ ...payload, workout_id: workout.id }).select(ENTRY_COLS).single()
    const e = written.error
    if (e) {
      return {
        error: e.code === '23514' ? 'One of the numbers is out of range. Check the weight, time and distance.' : e.message,
        isPR: false,
      }
    }
    const stored = written.data as Entry | null
    if (stored) {
      const row = asEntry(stored)
      setEntries(cur => cur.some(x => x.id === row.id) ? cur.map(x => x.id === row.id ? row : x) : [...cur, row])
    }
    // A game against the kaiwhakawā hangs a match off the entry. Best-effort,
    // as on a swap at a game: a failure must never turn a saved score into an
    // error, and PGRST202 means the function is not deployed yet.
    const entryId = stored?.id ?? editingId
    if (playsKaiwhakawa && entryId && matchOpponents !== null) {
      const { error: me } = await supabase.rpc('record_entry_match', {
        p_entry_id: entryId, p_opponent_ids: matchOpponents,
      })
      if (me && me.code !== 'PGRST202') console.warn('record_entry_match:', me.message)
      forgetLoadedMatches()
      sportRatings.reload()
    }
    // The records (for the next PR check) and the workout catch up behind the
    // sheet; nothing on screen waits for them. A row the write did not return
    // (an update RLS hid) still arrives with the re-read.
    void reloadPRs()
    void load()
    return { error: null, isPR }
  }

  const remove = async (entryId: string): Promise<string | null> => {
    const { error: e } = await supabase.from('workout_entries').delete().eq('id', entryId)
    if (e) return e.message
    setEntries(cur => cur.filter(x => x.id !== entryId))
    void reloadPRs()
    return null
  }

  // ── The toast after a score: a PR pops, and the next event is one tap away ──
  const [toast, setToast] = useState<{ id: number; eventName: string; label: string; isPR: boolean; next: { id: string; name: string } | null } | null>(null)
  const toastSeq = useRef(0)
  const showToast = (eventName: string, label: string, isPR: boolean, justId: string) => {
    const nextId = locked ? null : nextUnscored(events.map(e => e.id), scoredSlugs, justId)
    const next = nextId ? { id: nextId, name: events.find(e => e.id === nextId)?.event_name ?? '' } : null
    const tid = ++toastSeq.current
    setToast({ id: tid, eventName, label, isPR, next })
    // Each toast clears only itself; one with a Next button stays long enough to tap.
    setTimeout(() => setToast(cur => (cur?.id === tid ? null : cur)), next ? 6000 : isPR ? 4000 : 3000)
  }
  // One "Tap to score" on the list: the first event still to score, as in a game.
  const nextToScore = events.find(e => !scoredSlugs.has(e.id))?.id ?? null

  const finish = async () => {
    if (!workout) return
    // An empty personal game is deleted rather than kept: nothing was trained.
    if (entries.length === 0) {
      await supabase.from('workouts').delete().eq('id', workout.id)
      router.push(coached ? '/judge' : '/workout/new')
      return
    }
    const { error: e } = await supabase.from('workouts').update({ finished_at: new Date().toISOString() }).eq('id', workout.id)
    if (e) { setError(e.message); return }
    router.push(coached ? '/judge' : '/history')
  }

  if (notFound) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 16px', color: 'var(--white)' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>WORKOUT NOT FOUND</h1>
        <p style={{ color: 'var(--text-muted)' }}>It may have been deleted, or it belongs to another player.</p>
        <Link href="/workout/new" style={{ color: 'var(--blue)' }}>Start a new one →</Link>
      </div>
    )
  }
  if (!workout) {
    return <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--grey)' }}>Loading…</div>
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '14px 16px 120px', color: 'var(--white)' }}>
      {/* Header */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 14, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, letterSpacing: '0.03em', lineHeight: 1 }}>
            {coached ? (isJudge && clientName ? clientName.toUpperCase() : 'TRAINING SESSION') : 'MY WORKOUT'}
          </div>
          <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {formatNZDate(workout.performed_on)}
          </div>
        </div>
        <div style={{ margin: '10px 0 8px' }}>
          <ProgressSegments events={events} scoredIds={scoredSlugs} fillFor={segmentFill} />
        </div>
        <div style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 12px',
          fontFamily: 'var(--font-label)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase',
        }}>
          <span style={{ color: 'var(--text-muted)' }}>
            {events.filter(e => scoredSlugs.has(e.id)).length} of {events.length} event{events.length === 1 ? '' : 's'} scored
          </span>
          {workoutColour && (
            <span data-testid="workout-colour" title="This workout's colour: each event's colour, averaged" style={{
              display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)',
            }}>
              This workout
              <GradeDot grade={workoutColour} size={10} />
              <span style={{ color: 'var(--white)', fontWeight: 600 }}>{workoutColour.name}</span>
            </span>
          )}
        </div>
        {locked && (
          <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text-muted)' }}>
            {workout.finished_at ? 'Finished.' : 'This workout is from an earlier day, so it is closed.'}{' '}
            {workout.witnessed ? 'Only a Kaiārahi can change it.' : 'Your Kaiārahi can still change it.'}
          </div>
        )}
      </div>

      {coached && !isJudge && open && (
        <div style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-muted)' }}>
          Your Kaiārahi is running this session. Enter your scores here as you go.
        </div>
      )}

      {/* Strength is a ratio of bodyweight, so it is asked where the lifting
          happens rather than on a profile page nobody returns to. Renders
          nothing unless today's plan holds a ratio standard. */}
      <BodyweightField
        playerId={workout.player_id}
        eventSlugs={events.map(e => e.event_slug)}
        day={workout.performed_on}
        locked={locked}
        onSaved={gradeProfile.setBodyweightKg}
      />

      {/* One list in domain order, the same order the live game uses. Rows
          never move when scored. */}
      {events.map(ev => (
        <EventListRow
          key={ev.id}
          se={ev}
          eventData={getEventBySlug(ev.event_slug)}
          myResults={entriesFor(ev.id)}
          gradeRung={rungFor(ev.id)}
          gameLine={gameLineFor(ev.id)}
          quiet={ev.id !== nextToScore}
          onOpen={() => setSheetSlug(ev.id)}
        />
      ))}

      {events.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontSize: 14, padding: '20px 4px' }}>
          {canRun ? 'Nothing planned yet. Add an event below.' : 'Nothing planned yet. Your Kaiārahi will add the events.'}
        </div>
      )}

      {/* Repeat last session */}
      {!locked && canRun && coached && lastPlan.length > 0 && planIsEmpty && (
        <button type="button" className="press" onClick={() => setPlan(sortPlan(lastPlan).slice(0, PLAN_MAX))} style={{
          width: '100%', minHeight: 48, marginTop: 16, borderRadius: 'var(--radius-pill)', cursor: 'pointer',
          background: 'var(--blue-tint)', border: '1px solid var(--blue)', color: 'var(--white)',
          fontFamily: 'var(--font-label)', fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase',
        }}>Repeat last session ({lastPlan.length} event{lastPlan.length === 1 ? '' : 's'})</button>
      )}

      {/* Add more */}
      {!locked && canRun && (
        <div style={{ marginTop: 16 }}>
          <button type="button" className="press" onClick={() => setAdding(a => !a)} style={{
            width: '100%', minHeight: 48, borderRadius: 'var(--radius-pill)', cursor: 'pointer',
            background: 'none', border: '1px dashed var(--border-strong)', color: 'var(--text-muted)',
            fontFamily: 'var(--font-label)', fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase',
          }}>{adding ? 'Done adding' : '+ Add an event'}</button>
          {adding && (
            <div style={{ marginTop: 12 }}>
              <EventPlanPicker
                mode="personal"
                plan={plan}
                onChange={next => setPlan(sortPlan(next).slice(0, PLAN_MAX))}
              />
            </div>
          )}
        </div>
      )}

      {/* Finish */}
      {!locked && canRun && (
        <button className="press" onClick={finish} style={{
          width: '100%', minHeight: 56, marginTop: 20, borderRadius: 'var(--radius-pill)', border: 'none', cursor: 'pointer',
          background: entries.length > 0 ? 'var(--rainbow)' : 'var(--surface-2)',
          color: entries.length > 0 ? 'var(--dark)' : 'var(--text-muted)',
          fontFamily: 'var(--font-label)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: 15, fontWeight: 600,
        }}>
          {entries.length > 0 ? (coached ? 'Finish session' : 'Finish workout') : (coached ? 'Cancel session' : 'Cancel workout')}
        </button>
      )}

      {error && (
        <div style={{ background: 'var(--red-tint)', border: '1px solid var(--red)', borderRadius: 'var(--radius-md)', padding: '12px 14px', color: 'var(--red)', fontSize: 14, marginTop: 12 }}>
          {error}
        </div>
      )}

      {/* The sheet — the same one an official game uses */}
      {sheetEvent && (
        <QuickEntrySheet
          key={sheetEvent.id}
          se={sheetEvent}
          eventData={getEventBySlug(sheetEvent.event_slug)}
          myResults={sheetEntriesFor(sheetEvent.id)}
          opponents={opponents}
          seasonPR={bestRaw(sheetEvent.id)}
          prRows={prRows[sheetEvent.id] ?? []}
          locked={locked}
          bestLabel="Best today"
          prLabel="Your best"
          allowGames={playsKaiwhakawa}
          natural
          standards={{
            player: gradeProfile.player, bodyweightKg: gradeProfile.bodyweightKg, reached: rungFor(sheetEvent.id),
            bodyweightPrompt: <BodyweightField playerId={workout.player_id} eventSlugs={[sheetEvent.event_slug]}
              day={workout.performed_on} locked={locked} onSaved={gradeProfile.setBodyweightKg} />,
          }}
          onClose={() => setSheetSlug(null)}
          onSubmit={(v, editingId, matchOpponents) => submit(sheetEvent.id, v, editingId, matchOpponents)}
          onDelete={remove}
          onSubmitted={(labelText, meta) => {
            setSheetSlug(null)
            showToast(sheetEvent.event_name, labelText, meta.isPR, sheetEvent.id)
          }}
          onDeleted={() => { /* the row is already gone from the list */ }}
        />
      )}

      {toast && (
        <Toast tone={toast.isPR ? 'pr' : 'done'}
          actions={toast.next && (() => {
            const next = toast.next
            return <ToastButton onClick={() => { setSheetSlug(next.id); setToast(null) }}>Next: {next.name}</ToastButton>
          })()}>
          <ToastText>
            {toast.isPR
              ? <><span style={{ color: 'var(--amber)' }}>NEW PR</span> — {toast.eventName} — {toast.label}</>
              : <>Score in — {toast.eventName} — {toast.label}</>}
          </ToastText>
        </Toast>
      )}
    </div>
  )
}
