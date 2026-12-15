'use client'

// ─── HOME ────────────────────────────────────────────────────────────────────
// Player first (redesigned with Tāne 2026-09-28). Top to bottom:
//
//   0  a running game's JOIN card, only while one is on
//   1  identity: the avatar ringed in your overall colour, name, division, and
//      one line of numbers (games · events won · games won · PRs)
//   2  WEEKLY GAMES: join the games you come to, see rain calls and moves
//      (components/WeeklyGamesCard.tsx). Before migration 20261118010039 is
//      live, the next session as one slim line, when no game is on
//   3  YOUR COLOURS (components/GradesCard.tsx)
//   4  one row of links: Log a workout · My events · Play history
//
// The colours radar and the four stat tiles are gone: the radar repeated the
// domain list and the tiles became the line under your name. The colour rules
// sit in How to Play (a tab of its own), so HOME does not link them.

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-browser'
import { EVENTS } from '@/lib/eventData'
import { nextScheduledSession } from '@/lib/schedule'
import { useActivePlayer, playerLabel } from '@/lib/useActivePlayer'
import PlayerTabs, { ViewingAsBanner } from '@/components/PlayerTabs'
import GradesCard from '@/components/GradesCard'
import { useAvatarPhotos } from '@/lib/usePlayerAvatars'
import { ColourAvatar, GameOnCard, TrainingOnCard, NextSessionLine, HomeLink } from '@/components/HomeParts'
import { loadOpenTraining } from '@/lib/training'
import { pollWhileVisible } from '@/lib/livePoll'
import { LIVE_GAME_COLUMNS, liveOnly, orderLiveGames, type LiveGameRow } from '@/lib/liveGames'
import { loadGradeInputs, gradeStateFrom, type GradeState } from '@/lib/loadGrades'
import { GRADING_RULES_VERSION } from '@/lib/grading'
import { readPageCache, writePageCache } from '@/lib/pageCache'
import { useLoadingBar } from '@/lib/useLoadingBar'
import { HomeSkeleton, GradesSkeleton } from '@/components/Skeleton'
import { nzYear } from '@/lib/seasonYear'
import { ghostAverages } from '@/lib/honours'
import { prMoments, prsByYear } from '@/lib/prCounts'
import { useNewColours } from '@/lib/useNewColours'
import NewColourCard from '@/components/NewColourCard'
import VoteCard from '@/app/components/VoteCard'
import WellbeingSurvey from '@/app/components/WellbeingSurvey'
import { bestEventByColour, shownOverallRung } from '@/lib/colourDisplay'
import { loadMyGamePlaces } from '@/lib/loadGamePlace'
import WeeklyGamesCard from '@/components/WeeklyGamesCard'
import CoverAlertCard from '@/components/CoverAlertCard'
import type { FamilyEntry } from '@/components/WeeklyGamesCard'
import { adjustCounts, answerKey, countsKey, type Answer } from '@/lib/bookings'
import { setBooking } from '@/lib/bookingsData'
import { isHead, LEVEL_NAME } from '@/lib/kaiarahi'
import {
  loadWeeklyBoard, joinWeeklyGame, leaveWeeklyGame, type WeeklyBoard,
} from '@/lib/weeklyGamesData'

const supabase = createClient()

// HOME's "is a game / training session on?" checks. Was 30s each; a minute is
// soon enough to see a JOIN button appear, and halves the requests.
const HOME_POLL_MS = 60_000


type HouseholdBundle = {
  counts: { player_id: string; games: number; prs: number }[]
}

// ── The saved copy (lib/pageCache.ts) ────────────────────────────────────────
// HOME draws what the player saw last time at once, then swaps in the fresh
// reads below as each lands. Per player, so a family switch draws the child's
// own copy. The version carries GRADING_RULES_VERSION: a rule change that
// moves colours must not draw last week's colours under this week's rules.
// Only what HOME draws is saved; the percentile bundle (everyone's results)
// is far too big and only breaks a tie in "best event".
const SAVED_VERSION = `home-1|${GRADING_RULES_VERSION}`
type SavedGrades = { state: GradeState; ghost?: Map<number, number>; seasonPRs?: number }
const savedKey = (part: string, id: string) => `home-${part}:${id}`
const readSaved = <T,>(part: string, id: string) => readPageCache<T>(savedKey(part, id), SAVED_VERSION)
const writeSaved = (part: string, id: string, data: unknown) => writePageCache(savedKey(part, id), SAVED_VERSION, data)

function DashboardInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    loading: playerLoading, userId, self, familyMembers, activePlayerId, activePlayer,
  } = useActivePlayer()
  // Profile pictures (v0.78.0.0): one read of every photo, shared with the boards.
  const photos = useAvatarPhotos()

  // The fresh bundle. What the page draws (`household`, below) falls back to
  // this phone's saved copy until it lands.
  const [householdFresh, setHousehold] = useState<HouseholdBundle | null>(null)
  // Tagged with the player it belongs to, so for the one render between a
  // family switch and the effect clearing it, the new player's name never
  // sits in the previous player's colour.
  const [gradesEntry, setGradesEntry] = useState<{
    id: string
    state: GradeState | null
    /** Last year's exact score per domain (lib/honours.ts). */
    ghost?: Map<number, number>
    /** PRs set this NZ year (lib/prCounts.ts). */
    seasonPRs?: number
  } | null>(null)
  const [eventsWonFresh, setEventsWon] = useState<{ id: string; count: number } | null>(null)
  // Every live game (several can run at once since v0.64.0.0). Null until read.
  const [liveGames, setLiveGames] = useState<LiveGameRow[] | null>(null)
  // Only the QR link's ?code= joins by code now; nobody types one.
  const [joinError, setJoinError] = useState('')

  // A Kaiwhakawā (head staff). Other Kaiārahi play and join like anyone else
  // here; the scoring screen decides who runs which game.
  const isJudge = isHead(self?.kaiarahi_level)
  const myLevel = self?.kaiarahi_level ?? null

  useEffect(() => {
    if (!playerLoading && !userId) router.push('/play')
  }, [playerLoading, userId, router])

  // ── The household, in one round trip ────────────────────────────────────────
  // Parent AND every child at once, so switching tabs is pure state. See the
  // header of 20260826004819 for why this is one call and not four per player.
  const householdIds = useMemo(
    () => (userId ? [userId, ...familyMembers.map(m => m.id)] : []),
    [userId, familyMembers],
  )

  // The saved copies (lib/pageCache.ts) are read while drawing, once per
  // player, rather than copied into state by each effect: the page draws them
  // in its first frame for that player, and the effects only fetch. Reading
  // during render is safe here: on the server and in the hydrating render no
  // player is known yet (useActivePlayer), so nothing is read there.
  const householdKey = householdIds.join(',')
  const savedHousehold = useMemo(
    () => (householdKey ? readSaved<HouseholdBundle>('household', householdKey) : null),
    [householdKey],
  )
  const household = householdFresh ?? savedHousehold

  useEffect(() => {
    if (householdIds.length === 0) return
    let cancelled = false
    const key = householdIds.join(',')
    const load = async () => {
      const { data, error } = await supabase.rpc('player_dashboard', { p_player_ids: householdIds })
      if (cancelled) return
      if (error) { console.warn('player_dashboard unavailable', error.message); return }
      setHousehold(data as HouseholdBundle)
      writeSaved('household', key, data)
    }
    load()
    return () => { cancelled = true }
    // Keyed on the ids themselves, not the array identity, so a re-render of the
    // hook does not refire the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [householdIds.join(',')])

  // ── Games won: first place on colour score. ────────────────────────────────
  const [gamesWon, setGamesWon] = useState<{ id: string; count: number } | null>(null)
  useEffect(() => {
    if (!activePlayerId) return
    let cancelled = false
    loadMyGamePlaces(supabase, activePlayerId).then(places => {
      if (cancelled) return
      const count = [...places.values()].filter(p => p.place === 1).length
      setGamesWon({ id: activePlayerId, count })
      writeSaved('games-won', activePlayerId, count)
    })
    return () => { cancelled = true }
  }, [activePlayerId])
  const savedGamesWon = useMemo(
    () => (activePlayerId ? readSaved<number>('games-won', activePlayerId) : null),
    [activePlayerId],
  )
  const gamesWonCount = gamesWon?.id === activePlayerId ? gamesWon.count : savedGamesWon ?? undefined

  // No percentile read: "best event" breaks a tie on the exact score instead
  // (bestEventByColour). The old read was stats_bundle, every result in the
  // database, about 400 KB on every visit to HOME.

  // ── Grades. Their OWN queries, never folded into the bundle above. ──────────
  // lib/loadGrades.ts reads every source separately, so a missing grading table
  // returns PGRST205 there and the rest of this page is untouched.
  // `gradesNonce` is what the recheck bumps when the server confers something,
  // so the card below describes rows that are actually in the database.
  const [gradesNonce, setGradesNonce] = useState(0)
  const reloadGrades = useCallback(() => setGradesNonce(n => n + 1), [])
  // Whose grades are FRESH (read this visit), as opposed to drawn from the
  // saved copy. The loading bar runs until they are.
  const [gradesFreshFor, setGradesFreshFor] = useState<string | null>(null)
  useEffect(() => {
    if (!activePlayerId) return
    let cancelled = false
    // What is on screen for this player stays (a recheck reload); before the
    // first fresh read the page draws the saved copy (savedGradesEntry below),
    // else the outline. A failed read falls back to that copy.
    const saved = readSaved<SavedGrades>('grades', activePlayerId)
    const keep = (e: typeof gradesEntry) =>
      e && e.id === activePlayerId && e.state ? e
        : saved ? { id: activePlayerId, ...saved }
          : { id: activePlayerId, state: null }
    // A failed load settles as null, which hides the card rather than leaving
    // it on "Loading…" for good.
    // One read of the evidence; this year's colours, last year's ghost marker
    // and the season's PRs are all worked out from it.
    loadGradeInputs(supabase, activePlayerId)
      .then(inputs => {
        if (cancelled) return
        setGradesFreshFor(activePlayerId)
        // A failed read keeps a saved copy on screen rather than hiding the card.
        if (!inputs) { setGradesEntry(keep); return }
        const state = gradeStateFrom(activePlayerId, inputs)
        const year = state.year ?? nzYear()
        const fresh: SavedGrades = {
          state,
          ghost: ghostAverages(activePlayerId, inputs, year),
          seasonPRs: prsByYear(prMoments(inputs)).get(year) ?? 0,
        }
        setGradesEntry({ id: activePlayerId, ...fresh })
        // Saved only when every evidence read worked, so a half read never
        // replaces a good copy.
        if (state.complete !== false) writeSaved('grades', activePlayerId, fresh)
      })
      .catch(() => {
        if (cancelled) return
        setGradesFreshFor(activePlayerId)
        setGradesEntry(keep)
      })
    return () => { cancelled = true }
  }, [activePlayerId, gradesNonce])

  const savedGradesEntry = useMemo(() => {
    const saved = activePlayerId ? readSaved<SavedGrades>('grades', activePlayerId) : null
    return activePlayerId && saved ? { id: activePlayerId, ...saved } : null
  }, [activePlayerId])
  const shownGrades = gradesEntry && gradesEntry.id === activePlayerId ? gradesEntry : savedGradesEntry
  const gradesSettled = shownGrades !== null
  const grades = shownGrades ? shownGrades.state : null
  const ghost = shownGrades ? shownGrades.ghost : undefined
  const seasonPRs = shownGrades ? shownGrades.seasonPRs : undefined
  const newColours = useNewColours(activePlayerId, grades, reloadGrades)

  // ── Events won: the player_event_wins view, which /prs reads too. ──────────
  // The >= 3 field rule lives in the view. It used to arrive through the taniwha
  // loader, but a win is not a taniwha thing and outlives it.
  useEffect(() => {
    if (!activePlayerId) return
    let cancelled = false
    supabase.from('player_event_wins').select('event_name, wins').eq('player_id', activePlayerId)
      .then(({ data, error }) => {
        if (cancelled || error) return
        const won = (data ?? []).filter((w: { wins: number }) => Number(w.wins) > 0).length
        setEventsWon({ id: activePlayerId, count: won })
        writeSaved('events-won', activePlayerId, won)
      })
    return () => { cancelled = true }
  }, [activePlayerId])
  const savedEventsWon = useMemo(
    () => (activePlayerId ? readSaved<number>('events-won', activePlayerId) : null),
    [activePlayerId],
  )
  const eventsWon = eventsWonFresh?.id === activePlayerId ? eventsWonFresh.count : savedEventsWon

  // ── Is a game running right now? ────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    // One check at a time: an interval tick and a tab coming back can overlap,
    // and a slow older answer must not land after a newer one.
    let running = false
    const check = async () => {
      if (running) return
      running = true
      try {
        // No close_expired_sessions() first: pg_cron closes games every 5
        // minutes, and a game past its 100 minutes reads as over here anyway
        // (isLiveSession). The RPC was a write on every poll (lib/livePoll.ts).
        const { data, error } = await supabase.from('sessions').select(LIVE_GAME_COLUMNS).eq('is_active', true)
        // A failed poll keeps the last known answer: one flaky request must not
        // take the JOIN button away mid-game.
        if (!cancelled && !error) setLiveGames(liveOnly((data ?? []) as LiveGameRow[]))
      } finally {
        running = false
      }
    }
    // The JOIN button is now the only way in from HOME (no code box), so a
    // player who opened the page before the game started must see it appear
    // without reloading: re-check every minute while the page is visible and
    // when the tab comes back. Hidden tabs make no requests.
    const stop = pollWhileVisible(() => { void check() }, HOME_POLL_MS)
    return () => { cancelled = true; stop() }
  }, [userId])

  // ── A training session your kaiwhakawā has opened for the viewed player ─────
  // Polled like the game check: a client who opened HOME before the session was
  // started must see it appear. A failed read keeps the last answer.
  // Tagged with the player it was read for, so switching player hides the last
  // one's session at once, without a clearing setState in the effect.
  const [trainingFor, setTraining] = useState<{ playerId: string; session: { id: string; events: number } | null } | null>(null)
  const training = trainingFor && trainingFor.playerId === activePlayerId ? trainingFor.session : null
  useEffect(() => {
    if (!activePlayerId) return
    let cancelled = false
    const check = () => loadOpenTraining(supabase, [activePlayerId]).then(rows => {
      if (cancelled) return
      const w = rows[0]
      setTraining({ playerId: activePlayerId, session: w ? { id: w.id, events: w.planned_events?.length ?? 0 } : null })
    }).catch(() => {})
    const stop = pollWhileVisible(check, HOME_POLL_MS)
    return () => { cancelled = true; stop() }
  }, [activePlayerId])

  // ── Weekly games (v0.54.0.0) ────────────────────────────────────────────────
  // Read once per visit, for the player being viewed (a parent registers a
  // child the same way). Null until loaded, and null for good when the tables
  // are not live yet, in which case the fixed schedule line shows instead.
  const [weekly, setWeekly] = useState<{ id: string; board: WeeklyBoard | null } | null>(null)
  // The children's ids as one string, so a new array of the same ids does not reload.
  const familyKey = familyMembers.map(m => m.id).join(',')
  const [weeklyBusy, setWeeklyBusy] = useState<string | null>(null)
  // An error belongs to the player, parent and children it was shown for, so a
  // change of any of them clears it, as the reload used to.
  const weeklyScope = `${activePlayerId}|${userId}|${familyKey}`
  const [weeklyErrorFor, setWeeklyErrorFor] = useState<{ scope: string; msg: string } | null>(null)
  const weeklyError = weeklyErrorFor && weeklyErrorFor.scope === weeklyScope ? weeklyErrorFor.msg : ''
  const setWeeklyError = (msg: string) => setWeeklyErrorFor({ scope: weeklyScope, msg })
  useEffect(() => {
    if (!activePlayerId) return
    let cancelled = false
    // On their own HOME a parent answers "Coming?" for each child too.
    const familyIds = activePlayerId === userId && familyKey ? familyKey.split(',') : []
    loadWeeklyBoard(supabase, activePlayerId, new Date(), familyIds)
      .then(board => {
        if (cancelled) return
        setWeekly({ id: activePlayerId, board })
        if (board) writeSaved('weekly', activePlayerId, board)
      })
      .catch(() => { if (!cancelled) setWeekly({ id: activePlayerId, board: null }) })
    return () => { cancelled = true }
  }, [activePlayerId, userId, familyKey])
  // The saved card draws at once so HOME does not jump when it lands. A rain
  // call made since is at most one read away, and the fresh board replaces it.
  const savedWeekly = useMemo(
    () => (activePlayerId ? readSaved<WeeklyBoard>('weekly', activePlayerId) : null),
    [activePlayerId],
  )
  const weeklyBoard = weekly && weekly.id === activePlayerId ? weekly.board : savedWeekly
  // A saved copy from before step 8 has no answers or family; draw it without.
  const weeklyFamily: FamilyEntry[] = weeklyBoard?.family
    ? familyMembers.filter(m => weeklyBoard.family.has(m.id))
      .map(m => ({ id: m.id, name: playerLabel(m), games: weeklyBoard.family.get(m.id) ?? new Set<string>() }))
    : []

  // Each write updates the card at once and puts it back if the write fails.
  const changeWeekly = async (
    gameId: string, apply: (b: WeeklyBoard) => WeeklyBoard, write: () => Promise<string | null>,
  ) => {
    if (!weeklyBoard || !activePlayerId) return
    const before = weeklyBoard
    const forId = activePlayerId
    setWeeklyBusy(gameId)
    setWeeklyError('')
    setWeekly({ id: forId, board: apply(before) })
    const err = await write()
    setWeeklyBusy(null)
    if (err) {
      setWeekly(w => (w && w.id === forId ? { id: forId, board: before } : w))
      setWeeklyError('That did not save. Check your connection and try again.')
      console.warn('weekly game write failed', err)
    }
  }
  const withSet = (set: Set<string>, key: string, on: boolean) => {
    const next = new Set(set)
    if (on) next.add(key); else next.delete(key)
    return next
  }
  const onJoinWeekly = (gameId: string) => activePlayerId && changeWeekly(
    gameId, b => ({ ...b, mine: withSet(b.mine, gameId, true) }),
    () => joinWeeklyGame(supabase, gameId, activePlayerId, 'home'),
  )
  const onLeaveWeekly = (gameId: string) => activePlayerId && changeWeekly(
    gameId, b => ({ ...b, mine: withSet(b.mine, gameId, false) }),
    () => leaveWeeklyGame(supabase, gameId, activePlayerId),
  )
  // Yes / Not this time (or a second tap, taking it back), for the player or a child.
  const onAnswerWeekly = (gameId: string, date: string, forId: string, answer: Answer | null) => changeWeekly(
    gameId, b => {
      const key = answerKey(gameId, date, forId)
      const before = b.answers?.get(key)
      const answers = new Map(b.answers ?? [])
      if (answer) answers.set(key, answer); else answers.delete(key)
      const registered = forId === activePlayerId ? b.mine.has(gameId) : !!b.family?.get(forId)?.has(gameId)
      const cKey = countsKey(gameId, date)
      const was = b.counts?.get(cKey)
      const counts = b.counts && was ? new Map(b.counts).set(cKey, adjustCounts(was, before, answer, registered)) : b.counts
      return { ...b, answers, counts }
    },
    () => setBooking(supabase, gameId, date, forId, answer),
  )

  // Silent auto-join from the QR code. The typed code box is gone (home
  // colours rework, 24 September 2026): a running game gets one JOIN button.
  // The lookup lives inside the effect, its only caller. No clearing of
  // joinError first: every outcome sets a new message or leaves the page.
  useEffect(() => {
    const raw = searchParams.get('code')
    if (!raw || !userId) return
    const code = raw.toUpperCase()
    const join = async () => {
      const { data: sess, error } = await supabase
        .from('sessions')
        .select('id, session_code, is_active, location')
        // .eq, not .ilike — ILIKE treats the code as a PATTERN, so `?code=%`
        // matched every session that ever had one.
        .eq('session_code', code)
        .maybeSingle()
      if (error) { setJoinError(`Session lookup failed: ${error.message}`); return }
      if (!sess) { setJoinError(`No session found with code "${code}". Ask the Kaiārahi to confirm it.`); return }
      if (!sess.is_active) { setJoinError(`Session "${code}" has ended.`); return }
      window.location.href = `/scoring/${sess.id}`
    }
    join()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, userId])

  // ── Derived ─────────────────────────────────────────────────────────────────
  const counts = household?.counts.find(c => c.player_id === activePlayerId) ?? null

  // The overall colour, by the same rule the colours card uses, so the avatar
  // ring and the card can never disagree. Null until grades load.
  const overallRung = grades ? shownOverallRung(grades) : null

  const bestEvent = useMemo(
    () => (grades ? bestEventByColour(grades.grades.events) : null),
    [grades],
  )

  // The top bar runs until this player's colours are fresh, saved copy or not.
  useLoadingBar(playerLoading || (!!activePlayerId && gradesFreshFor !== activePlayerId))

  if (playerLoading) return <HomeSkeleton />

  if (!activePlayer) {
    return (
      <div style={{
        minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 16,
      }}>
        <div style={{ color: '#555' }}>No player profile found.</div>
        <Link href="/register" style={{ color: 'var(--blue)' }}>Complete registration</Link>
      </div>
    )
  }

  const nextSession = nextScheduledSession()
  // `household` is null while the RPC is in flight, and "no data yet" must not
  // be mistaken for "no games ever" — otherwise every returning player gets a
  // flash of the first-run screen before their real stats arrive.
  const householdLoaded = household !== null
  const hasPlayed = (counts?.games ?? 0) > 0
  const firstRun = householdLoaded && !hasPlayed

  // The viewed player's own games first (Tāne, 24 Nov 2026), then the rest.
  const games = orderLiveGames(liveGames ?? [], weeklyBoard?.mine ?? new Set<string>())
  const game = games[0] ?? null

  return (
    <>
      <PlayerTabs />

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '14px 16px 40px', color: 'var(--white)' }}>
        <ViewingAsBanner />

        {/* ── 0. A running game is the one action that outranks you ────────── */}
        {/* #join is where the PLAY tab lands when no game is on (useNavState). */}
        <div id="join">
          {games.map((g, i) => (
            <GameOnCard key={g.id} game={{ id: g.id, location: g.location }} isJudge={isJudge} error={i === 0 ? joinError : ''} />
          ))}
          {/* Covers to claim, for a Kaiārahi viewing their own HOME. */}
          {userId && activePlayerId === userId && self?.kaiarahi_level && (
            <CoverAlertCard userId={userId} level={self.kaiarahi_level} />
          )}
          {training && (
            <TrainingOnCard
              session={training}
              who={activePlayerId !== userId ? (activePlayer?.display_name ?? null) : null}
            />
          )}
        </div>

        {/* ── 1. Identity ─────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <ColourAvatar
            rung={overallRung}
            icon={activePlayer.icon}
            photo={photos.get(activePlayer.id) ?? null}
            name={playerLabel(activePlayer)}
            // /profile edits the signed-in player only, so a child's HOME is not a link.
            href={activePlayerId === userId ? '/profile#picture' : undefined}
          />
          <div style={{ flexGrow: 1, minWidth: 0 }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: 32,
              letterSpacing: '0.05em', lineHeight: 1,
            }}>
              {playerLabel(activePlayer).toUpperCase()}
            </div>
            <div style={{
              fontFamily: 'var(--font-label)', textTransform: 'uppercase',
              letterSpacing: '0.1em', fontWeight: 600, fontSize: 12,
              color: 'var(--text-muted)', marginTop: 3,
            }}>
              {activePlayer.division ?? 'No division'}{myLevel && activePlayerId === userId ? ` · ${LEVEL_NAME[myLevel]}` : ''}
            </div>
            {/* Not gated on the household loading: if that one RPC fails,
                the numbers that DID load still show and the rest read "—". */}
            {!firstRun && (
              <div style={{
                display: 'flex', flexWrap: 'wrap', columnGap: 6, rowGap: 2,
                fontSize: 12.5, color: 'var(--grey-light)', marginTop: 5, fontVariantNumeric: 'tabular-nums',
              }}>
                <Stat value={counts?.games} label="games" />
                <Stat value={eventsWon} label="events won" dot />
                <Stat value={gamesWonCount} label="games won" dot />
                {/* This year's, worked out from the scores (lib/prCounts.ts).
                    The old lifetime count read results.is_pr, frozen since
                    lifts moved to estimated 1RM. */}
                <Stat value={seasonPRs} label="PRs this year" dot />
              </div>
            )}
          </div>
        </div>

        {/* ── 2. When the next game is, when none is running ───────────────── */}
        {/* Weekly games replace the fixed schedule line once they are live.
            Shown while a game runs too: today's notice may be the news. */}
        {weeklyBoard && weeklyBoard.games.length > 0 ? (
          <>
            {!game && joinError && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 16 }}>{joinError}</div>}
            <WeeklyGamesCard
              sites={weeklyBoard.sites} games={weeklyBoard.games} notices={weeklyBoard.notices}
              mine={weeklyBoard.mine} playerId={activePlayerId ?? ''} family={weeklyFamily}
              answers={weeklyBoard.answers ?? new Map()} bookingsLive={weeklyBoard.bookingsLive ?? false}
              counts={weeklyBoard.counts ?? null}
              who={activePlayerId !== userId ? playerLabel(activePlayer) : null}
              busy={weeklyBusy} error={weeklyError}
              onJoin={onJoinWeekly} onLeave={onLeaveWeekly} onAnswer={onAnswerWeekly}
            />
          </>
        ) : game ? <div style={{ height: 18 }} /> : (
          <NextSessionLine nextSession={nextSession} firstRun={firstRun} error={joinError} />
        )}

        {!game && userId && <VoteCard userId={userId} isJudge={isJudge} />}

        {/* ── 3. Colours ──────────────────────────────────────────────────── */}
        <NewColourCard awards={newColours.unseen} withdrawn={newColours.withdrawn} onDismiss={newColours.dismiss} />
        {grades ? <GradesCard state={grades} bestEvent={bestEvent} ghost={ghost} /> : !gradesSettled && <GradesSkeleton />}

        {/* A player with no games gets what will fill the page, not zeros. */}
        {firstRun && <FirstRunPanel />}

        {/* ── 4. Everything else is one row of links, all alike ────────────── */}
        <nav aria-label="More from HOME" style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8,
        }}>
          <HomeLink href="/workout/new">Log a workout</HomeLink>
          <HomeLink href="/prs">My events</HomeLink>
          <HomeLink href="/history">Play history</HomeLink>
        </nav>

        {userId && activePlayerId && activePlayer && (
          <div style={{ marginTop: 16 }}>
            <WellbeingSurvey
              playerId={activePlayerId}
              player={{ date_of_birth: activePlayer.date_of_birth, division: activePlayer.division }}
              isSelf={activePlayerId === userId}
              name={playerLabel(activePlayer)}
            />
          </div>
        )}
      </div>
    </>
  )
}

// ── Small parts ──────────────────────────────────────────────────────────────

/**
 * Shown under YOUR COLOURS to a player with no games: says what will fill this
 * page and what it costs to fill it, instead of a line of zeros.
 *
 * The event count is the only real number here on purpose — it is a fact about
 * the sport rather than about the player, so it is the one figure that is
 * genuinely theirs to look forward to.
 */
function FirstRunPanel() {
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 16, padding: '26px 20px', marginBottom: 16, textAlign: 'center',
    }}>
      <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#2a2a2a"
           strokeWidth="1.6" strokeLinecap="round" aria-hidden
           style={{ marginBottom: 14 }}>
        <path d="M5 19V11" /><path d="M12 19V5" /><path d="M19 19v-5" />
      </svg>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, letterSpacing: '0.04em' }}>
        NO GAMES YET
      </div>
      <p style={{
        fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6,
        maxWidth: 280, margin: '8px auto 0',
      }}>
        Play one 100-minute session and this page fills with your placements,
        your personal bests, and every event you have tried.
      </p>

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)',
        textAlign: 'left',
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{
            fontFamily: 'var(--font-label)', textTransform: 'uppercase',
            letterSpacing: '0.12em', fontWeight: 600, fontSize: 10, color: '#555',
          }}>
            Waiting for you
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.5 }}>
            {EVENTS.length} events across 10 domains. You play 10 of them a session.
          </div>
        </div>
        <Link href="/events" style={{
          fontFamily: 'var(--font-label)', textTransform: 'uppercase',
          letterSpacing: '0.1em', fontWeight: 600, fontSize: 12,
          color: 'var(--blue)', flexShrink: 0,
        }}>
          See them →
        </Link>
      </div>
    </div>
  )
}

/**
 * One figure in the stats line: bold white, a dash while it loads. Never split
 * from its label, so a narrow screen wraps between figures, not inside one.
 */
function Stat({ value, label, dot = false }: { value: number | null | undefined; label: string; dot?: boolean }) {
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      {dot && '· '}
      <b style={{ color: 'var(--white)', fontWeight: 600 }}>{value == null ? '—' : value}</b> {label}
    </span>
  )
}

export default function Dashboard() {
  return <Suspense><DashboardInner /></Suspense>
}
