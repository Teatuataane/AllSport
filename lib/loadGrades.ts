// ─── Loading a player's grades ───────────────────────────────────────────────
// Everything computePlayerGrades needs, for one player, through whichever
// Supabase client the caller passes: the browser (the player's own view and the
// kaiwhakawā's panel), the auto-conferral route on the server, and the history
// replay script. All three compute through here, so they always agree.
//
// EVERY READ IS ITS OWN QUERY, per CLAUDE.md. A missing table returns PGRST205
// in `error` and a missing column returns 42703 and takes its whole query down,
// so nothing grading-specific is folded into a query that must succeed. Before
// the grading migration lands: no band (lifts ungradeable), no exemptions, no
// awards, and `schemaReady` false — the colours still compute. Before the
// workout migration lands: no workouts, `workoutsReady` false.
//
// Reads only what RLS already lets the viewer see: results, sessions, events
// and matches are public; gender, band and workouts are readable by the
// player, their parent and kaiwhakawā. A viewer who cannot read them gets null
// or nothing, which grades a junior on the men's ladder, leaves lifts
// ungradeable and counts no logged training.

import { sharedMatches, type SharedEntry } from './matchesShared'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  computePlayerGrades, heldRungs, voidedSessions, colourGates, gameEvidence, playerInYear,
  type PlayerGrades, type GradePlayer,
} from './playerGrades'
import { bodyweightOn, bandMidpointKg, RATING_START, type ColourGate, type BodyweightDeclaration } from './grading'
import { workoutEvidence, GAME_MINUTES, type WorkoutEntryRow } from './workouts'
import { rateGames, type SportRating } from './headToHead'
import { climbLadders, type LadderPlace } from './winLadder'
import type { ContestProfile } from './contestHandicap'
import { corroborate, disputedBySport, type MatchRow, type PlainGameResult } from './matches'
import { toNZDateString } from './dates'
import { domainRungsOf, gameColourTotals, type SeasonRow } from './leaderboardScores'
import { nzYear, yearOfDay, awardsInYear } from './seasonYear'
import { contestScoresFor } from './swiss'

/**
 * The Supabase client to read through. Passed in rather than created here, so
 * this module works in a browser AND on a server: importing supabase-browser at
 * module scope both drags the browser client into every bundle that touches
 * grading and makes the module unusable server-side, where there is no
 * document.cookie to read a session from.
 *
 * Auto-conferral needs to run this exact engine on a server against the
 * CALLER'S OWN login, so the reads stay inside RLS. That is the whole reason
 * for the parameter. Same split as lib/activePlayer.ts and lib/useActivePlayer.ts.
 */
export type GradeDb = SupabaseClient

export type GradeAward = {
  domain_number: number
  rung: number
  grade_name: string
  conferred_at: string
  /** Present on a loaded award; absent on one the replay has only planned. */
  id?: string
  /** The kaiwhakawā who released it, or null when the server conferred it. */
  conferred_by?: string | null
  /** The event slugs whose standards the colour stood on when it was conferred. */
  events?: string[] | null
  /**
   * The NZ year the colour was earned for (20261012230318). Absent against an
   * older database and on an award the replay has only planned; awardYear in
   * lib/seasonYear.ts falls back to the year it was conferred.
   */
  season_year?: number | null
}

export type GradeState = {
  /**
   * players.is_active. False for an erased or retired profile, which the live
   * route never confers on. Undefined only in a state built by hand.
   */
  active?: boolean
  /** A guest cannot hold a colour (confer_grade refuses one too). */
  guest?: boolean
  grades: PlayerGrades
  /**
   * The colour year this state grades (lib/seasonYear.ts), or null for every
   * year at once. Grades, awards, held and games all describe this year only.
   */
  year: number | null
  /** This year's awards. */
  awards: GradeAward[]
  /** Every award in every year: what /profile and HOME's "2026: Kōwhai" line read. */
  allAwards: GradeAward[]
  /** Highest colour conferred this year per domain. */
  held: Map<number, number>
  /** Event slugs a kaiwhakawā has confirmed this player cannot do. */
  exemptions: Set<string>
  /**
   * False when the player has declared no bodyweight, so their strength events
   * cannot be graded. Reads declarations once 20260922213125 is applied, and
   * the stored band before it.
   */
  hasBand: boolean
  /** False until the grading migration is applied: nothing can be conferred yet. */
  schemaReady: boolean
  /** Official games played this year: sessions that finished and were not voided, with any result. Caps the overall colour. */
  games: number
  /** The same count for every year played, so a past year's overall colour is capped by its own games. */
  gamesByYear: Map<number, number>
  /** What every domain has waiting to be conferred. */
  gates: ColourGate[]
  /** False until the workout migration is applied. */
  workoutsReady: boolean
  /** Disputed games per sport (event name), waiting for a kaiwhakawā to settle. */
  disputed: Map<string, number>
  /** Every evidence read succeeded. The route writes nothing when this is false. */
  complete?: boolean
}

export type ResultRow = {
  raw_score: number | null
  /** As written at the time. Display only (HOME's "Your best"). */
  score_label?: string | null
  weight_kg: number | null
  difficulty_tier: string | null
  session_id: string
  points_earned: number | null
  created_at: string
  session_events: { event_name: string } | null
  sessions: {
    is_active: boolean
    points_awarded_at: string | null
    started_at: string | null
    /** When it closed. Read only by the history replay, to know WHEN a game started counting. */
    ended_at?: string | null
    /**
     * The NZ day the game was played, trigger-derived from started_at at
     * Pacific/Auckland (20260902020602). This is the day a bodyweight
     * declaration is resolved against — never created_at, which is when the
     * row was typed and can be a different day for a late entry.
     */
    session_date?: string | null
  } | null
  /** The band of the day. Absent before 20260921232726. */
  bodyweight_band?: string | null
  /** What a distance effort did. Records per distance (lib/prCounts.ts) read these. */
  distance_m?: number | null
  time_seconds?: number | null
}

type MatchQueryRow = {
  id: string
  /** The recorder's result, on a match from an official game. */
  result_id?: string | null
  session_id: string | null
  outcome: MatchRow['outcome']
  created_at: string
  confirmed_at: string | null
  /** Stored on an entry match (a swap); null on a match anchored to a result. */
  event_name?: string | null
  session_events: { event_name: string } | null
  match_players: { player_id: string; side: 'a' | 'b' }[]
}

/**
 * Every recorded match, shaped for lib/matches.ts. Empty before match recording lands.
 *
 * `confirmed_at` rides in this query rather than its own because it was created
 * in the same CREATE TABLE as `matches` itself (20260914020739): a database that
 * has the table cannot lack the column, so it cannot raise 42703 here.
 */
export async function loadMatches(db: GradeDb): Promise<MatchRow[]> {
  return (await loadMatchesChecked(db)).rows
}

/**
 * What the head-to-head colours are worked out from: every recorded match
 * (corroborated) and every plain win, draw or loss logged without one. The
 * win ladder (lib/winLadder.ts) counts the plain results too; the rating
 * still reads only the matches.
 */
export type MatchData = { rows: readonly MatchRow[]; plain: readonly PlainGameResult[] }
type MatchesRead = { rows: MatchRow[]; plain: PlainGameResult[]; failed: boolean }

/** Every match and plain result, for a caller grading several players with one read. */
export async function loadMatchData(db: GradeDb): Promise<MatchData> {
  const { rows, plain } = await loadMatchesChecked(db)
  return { rows, plain }
}

// ── Every match, shared for a minute in the browser ─────────────────────────
// The head-to-head ratings are worked out from EVERY recorded match and every
// plain win, draw or loss (about 190 KB and growing), because a rating moves
// with the opponents' games too. HOME, My Events, profile and the sport
// ratings each asked for all of it on every visit, so a player tapping between
// them read it again and again from the Nano database. In the browser one read
// now serves every page for MATCHES_FRESH_MS. Any write of a match on this
// device (record_match, record_entry_match, settle_dispute) calls
// forgetLoadedMatches() (lib/matchesShared.ts, kept tiny so the scoring
// screens can import it without the grading engine), so the player's own new game is never missed; another
// player's game shows within the minute. A failed read is never kept. The
// server (the recheck route) and scripts are never served from it: their
// colours must rest on the live rows.
const MATCHES_FRESH_MS = 60_000

/** loadMatches, saying whether the read failed rather than returning an empty list for it. */
export function loadMatchesChecked(db: GradeDb): Promise<MatchesRead> {
  if (typeof window === 'undefined') return readMatchesChecked(db)
  const now = Date.now()
  const kept = sharedMatches.get() as SharedEntry<MatchesRead> | null
  if (kept && now - kept.at < MATCHES_FRESH_MS) return kept.pending
  const entry = { at: now, pending: readMatchesChecked(db) }
  sharedMatches.set(entry)
  entry.pending.then(
    r => { if (r.failed) sharedMatches.dropIf(entry) },
    () => sharedMatches.dropIf(entry),
  )
  return entry.pending
}

async function readMatchesChecked(db: GradeDb): Promise<MatchesRead> {
  const { data, error } = await db
    .from('matches')
    // event_name is stored on an entry match (a game played as a SWAP), which
    // has no session_events row to read it from. Asked for with a fallback,
    // because a missing COLUMN is 42703 and takes the whole request down.
    // result_id is in the CREATE TABLE (20260914020739), so it adds no 42703 risk.
    .select('id, result_id, session_id, outcome, created_at, confirmed_at, event_name, session_events(event_name), match_players(player_id, side)')
    .order('created_at', { ascending: true })
  if (error?.code === '42703') return loadMatchesLegacy(db)
  if (error) return { rows: [], plain: [], failed: !missing(error) }
  if (!data) return { rows: [], plain: [], failed: false }
  const raw = data as unknown as MatchQueryRow[]
  const rows = raw
    .map(m => ({ ...m, event_name: m.event_name ?? m.session_events?.event_name ?? '' }))
    .filter(m => m.event_name)
    .map(m => ({
      id: m.id, session_id: m.session_id, outcome: m.outcome, created_at: m.created_at,
      confirmed_at: m.confirmed_at, event_name: m.event_name, players: m.match_players ?? [],
    }))
  // A plain win, draw or loss backs the other side's record of the game
  // (corroborate). Its own read: if it fails, games rest on named records
  // alone, as they did before, rather than the whole rating failing.
  const anchored = new Set(raw.map(m => m.result_id).filter((id): id is string => !!id))
  const plain = await loadPlainGameResults(db, anchored)
  return { ...(await withContestProfiles(db, corroborate(rows, plain))), plain }
}

/**
 * Attaches what the head-to-head handicap reads to each player of each match.
 * A failed read fails the matches: ratings read without handicaps would look
 * right and be wrong, and the recheck route would confer on them.
 */
async function withContestProfiles(db: GradeDb, rows: MatchRow[]): Promise<{ rows: MatchRow[]; failed: boolean }> {
  const ids = [...new Set(rows.flatMap(m => m.players.map(p => p.player_id)))]
  if (ids.length === 0) return { rows, failed: false }
  const { data, error } = await db.from('players_public').select('id, division, birth_year').in('id', ids)
  if (error || !data) return { rows, failed: true }
  const byId = new Map((data as ({ id: string } & ContestProfile)[]).map(p => [p.id, { division: p.division, birth_year: p.birth_year }]))
  return {
    rows: rows.map(m => ({ ...m, players: m.players.map(p => ({ ...p, profile: byId.get(p.player_id) })) })),
    failed: false,
  }
}

/** Results rows with a win, draw or loss and no match anchored on them. */
async function loadPlainGameResults(db: GradeDb, anchored: ReadonlySet<string>): Promise<PlainGameResult[]> {
  type Row = { id: string; player_id: string | null; session_id: string | null; result_type: string | null; created_at: string; session_events: { event_name: string } | null }
  const out: PlainGameResult[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from('results')
      .select('id, player_id, session_id, result_type, created_at, session_events(event_name)')
      .not('result_type', 'is', null)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error || !data) return out
    for (const r of data as unknown as Row[]) {
      if (anchored.has(r.id) || !r.player_id || !r.session_id || !r.session_events?.event_name) continue
      if (r.result_type !== 'win' && r.result_type !== 'draw' && r.result_type !== 'loss') continue
      out.push({
        id: r.id, player_id: r.player_id, session_id: r.session_id, created_at: r.created_at,
        event_name: r.session_events.event_name, result_type: r.result_type as PlainGameResult['result_type'],
      })
    }
    if (data.length < PAGE) return out
  }
}

/** Before 20260920053207 a match had no event_name of its own. */
async function loadMatchesLegacy(db: GradeDb): Promise<MatchesRead> {
  const { data, error } = await db
    .from('matches')
    .select('id, session_id, outcome, created_at, confirmed_at, session_events(event_name), match_players(player_id, side)')
    .order('created_at', { ascending: true })
  if (error) return { rows: [], plain: [], failed: !missing(error) }
  if (!data) return { rows: [], plain: [], failed: false }
  const rows = (data as unknown as MatchQueryRow[])
    .filter(m => m.session_events?.event_name)
    .map(m => ({
      id: m.id, session_id: m.session_id, outcome: m.outcome, created_at: m.created_at,
      confirmed_at: m.confirmed_at, event_name: m.session_events!.event_name, players: m.match_players ?? [],
    }))
  return { rows, plain: [], failed: false }
}

/**
 * Each sport's rating for one player, from every recorded match, with the
 * player's place on its win ladder (lib/winLadder.ts) attached. The ladder,
 * not the rating, gives the colour since v0.80.0.0; the rating stays as the
 * hidden check on it. A player with plain results only has a ladder and no
 * rated game (`games` 0).
 *
 * The replays are shared between players graded off the same arrays (HOME's
 * household, the Kaiwhakawā's release panel, the scripts), keyed on the
 * arrays themselves.
 */
export function ratingsFor(
  playerId: string,
  matches: readonly MatchRow[],
  plain: readonly PlainGameResult[] = [],
  voids: ReadonlySet<string> | null = null,
): Map<string, SportRating> {
  const { ratings, ladders } = replayed(matches, plain, voids)
  const out = new Map<string, SportRating>()
  for (const [sport, players] of ratings) {
    const r = players.get(playerId)
    if (r) out.set(sport, r)
  }
  for (const [sport, players] of ladders) {
    const ladder = players.get(playerId)
    if (!ladder) continue
    out.set(sport, { ...(out.get(sport) ?? { rating: RATING_START, games: 0 }), ladder })
  }
  return out
}

const NO_PLAIN: readonly PlainGameResult[] = []
/** The inputs' plain results; one shared empty list when there are none, so replays stay cached. */
const plainOf = (inputs: GradeInputs) => inputs.plain ?? NO_PLAIN

/**
 * One player's ratings and ladder places in every sport, for the play screens'
 * win/draw/loss buttons (lib/useSportRatings.ts). Null when a read failed:
 * an empty map would read as no games played.
 */
export async function loadSportRatings(db: GradeDb, playerId: string): Promise<Map<string, SportRating> | null> {
  const [m, voids] = await Promise.all([loadMatchesChecked(db), loadRecordedVoids(db)])
  if (m.failed || voids.failed) return null
  return ratingsFor(playerId, m.rows, m.plain, voids.set)
}

type Replayed = { ratings: ReturnType<typeof rateGames>; ladders: Map<string, Map<string, LadderPlace>> }
const NO_VOIDS: ReadonlySet<string> = new Set()
const replays = new WeakMap<readonly MatchRow[], WeakMap<readonly PlainGameResult[], WeakMap<ReadonlySet<string>, Replayed>>>()
function replayed(matches: readonly MatchRow[], plain: readonly PlainGameResult[], voids: ReadonlySet<string> | null): Replayed {
  const v = voids ?? NO_VOIDS
  let byPlain = replays.get(matches)
  if (!byPlain) { byPlain = new WeakMap(); replays.set(matches, byPlain) }
  let byVoids = byPlain.get(plain)
  if (!byVoids) { byVoids = new WeakMap(); byPlain.set(plain, byVoids) }
  let hit = byVoids.get(v)
  if (!hit) {
    hit = { ratings: rateGames(matches), ladders: climbLadders(matches, plain, voids) }
    byVoids.set(v, hit)
  }
  return hit
}

/**
 * Every session a kaiwhakawā voided, from `sessions.voided_at`. Its OWN query,
 * never folded into the results select: before the migration that adds the
 * column, naming it raises 42703 and would take the whole results read down.
 * Null means the column is not there yet, and `voidedSessions` falls back to
 * inferring a void from missing points.
 *
 * Cached PER CLIENT, not per module. A module-scope memo is "once per page
 * load" in a browser and "once per process lifetime" on a server — so a game
 * voided after the server started would stay invisible to every request until
 * the next deploy. A client is created per page in the browser and per request
 * on the server, so keying on it gives the right lifetime in both.
 */
const recordedVoidsByDb = new WeakMap<GradeDb, Promise<{ set: Set<string> | null; failed: boolean }>>()
function loadRecordedVoids(db: GradeDb): Promise<{ set: Set<string> | null; failed: boolean }> {
  const cached = recordedVoidsByDb.get(db)
  if (cached) return cached
  const pending = Promise.resolve(
    db.from('sessions').select('id').not('voided_at', 'is', null),
  ).then(({ data, error }) => {
    // 42703 = the column is not there yet: the legacy rule is still correct.
    if (error?.code === '42703') return { set: null, failed: false }
    // Any other failure: count every game rather than guess. After the
    // migration the legacy rule would call EVERY finished game voided, which is
    // far worse than counting one rare voided game. Not cached, so the next
    // load asks again.
    if (error || !data) { recordedVoidsByDb.delete(db); return { set: new Set<string>(), failed: true } }
    return { set: new Set((data as { id: string }[]).map(s => s.id)), failed: false }
  })
  recordedVoidsByDb.set(db, pending)
  return pending
}

/** The player's rows that may grade them: not from a VOIDED session. */
function countedRows(rows: readonly ResultRow[], recorded: ReadonlySet<string> | null): ResultRow[] {
  const sessions = [...new Map(rows.filter(r => r.sessions).map(r => [r.session_id, {
    id: r.session_id, is_active: r.sessions!.is_active, points_awarded_at: r.sessions!.points_awarded_at,
  }])).values()]
  const voided = voidedSessions(recorded, sessions, rows)
  return rows.filter(r => !voided.has(r.session_id) && r.session_events?.event_name)
}

/**
 * A player's logged entries. `workouts.session_id` (a swap or extra made at a
 * game) arrived after this query did, and a missing COLUMN is 42703, which
 * takes the WHOLE request down rather than returning nulls — so the column is
 * asked for, and the query is re-run without it if the database has not caught
 * up. Any other error is left to the caller, which treats it as no entries.
 */
async function loadWorkoutEntries(db: GradeDb, playerId: string) {
  // score_label has existed since the table did (20260915214702), so it adds
  // no new 42703 risk to this query. Display only; HOME shows it. distance_m
  // and time_seconds are as old (records per distance, lib/prCounts.ts).
  const base = 'event_slug, raw_score, weight_kg, difficulty_tier, score_label, distance_m, time_seconds'
  const ask = (cols: string, workoutCols: string) => db.from('workout_entries')
    .select(`${cols}, workouts!inner(${workoutCols})`)
    .eq('workouts.player_id', playerId)
    .range(0, 4999)

  // Two columns here can be missing, from two different migrations, and a
  // missing one takes the WHOLE request down with 42703 rather than returning
  // nulls. Dropped one at a time, newest first, so a database without
  // bodyweight_band does not also lose session_id and start calling every
  // swap made at a game `solo` evidence.
  const w = 'player_id, performed_on, witnessed, created_at'
  const withBand = await ask(`${base}, bodyweight_band`, `${w}, session_id`)
  if (withBand.error?.code !== '42703') return withBand
  const withSession = await ask(base, `${w}, session_id`)
  if (withSession.error?.code !== '42703') return withSession
  return ask(base, w)
}

/**
 * The player's dated bodyweight declarations (20260922213125).
 *
 * Its own query, never folded into another, because a table that does not exist
 * yet returns PGRST205 in `error` and would otherwise take a read the player's
 * whole grade depends on down with it. `live` false means the migration has not
 * run: the caller falls back to the stored bands, which is exactly the
 * behaviour before this. `failed` true means the read ERRORED against a
 * database that does have the table, which must mark the state incomplete — a
 * silent empty would read as "declared nothing", and a kaiwhakawā deleting a
 * score re-judges that domain and would withdraw strength colours on a
 * transient network error.
 */
async function loadBodyweights(db: GradeDb, playerId: string) {
  const { data, error } = await db
    .from('player_bodyweights')
    .select('measured_on, kg, created_at')
    .eq('player_id', playerId)
  if (missing(error)) return { rows: [] as BodyweightDeclaration[], live: false, failed: false }
  if (error) return { rows: [] as BodyweightDeclaration[], live: true, failed: true }
  return { rows: (data ?? []) as unknown as BodyweightDeclaration[], live: true, failed: false }
}

/**
 * The player's current band and the first band they ever set. The first
 * arrived with 20260921232726; a missing COLUMN is 42703 and would cost the
 * current band too, so it is asked for and the query re-run without it.
 */
async function loadBand(db: GradeDb, playerId: string) {
  const both = await db.from('players').select('bodyweight_band, bodyweight_band_first').eq('id', playerId).maybeSingle()
  if (both.error?.code !== '42703') return both
  return db.from('players').select('bodyweight_band').eq('id', playerId).maybeSingle()
}

/**
 * The player's awards. season_year arrived with 20261012230318; a missing
 * COLUMN is 42703 and would cost every award, so it is asked for and the query
 * re-run without it (awardYear then reads the year from conferred_at).
 */
async function loadAwards(db: GradeDb, playerId: string) {
  const cols = 'id, domain_number, rung, grade_name, conferred_at, conferred_by, events'
  const withYear = await db.from('grade_awards').select(`${cols}, season_year`).eq('player_id', playerId)
  if (withYear.error?.code !== '42703') return withYear
  return db.from('grade_awards').select(cols).eq('player_id', playerId)
}

/** PostgREST returns at most this many rows per request, whatever `.range()` asks for. */
const PAGE = 1000

/**
 * The player's own result rows. `bodyweight_band` arrived after this query did
 * (20260921232726), so it is asked for and the query re-run without it when the
 * database has not caught up — a missing COLUMN is 42703 and would otherwise
 * cost every score the player has.
 */
async function loadResults(db: GradeDb, playerId: string) {
  // score_label, distance_m and time_seconds are original results columns
  // (20260429000000, never dropped), so they add no 42703 risk.
  const base = 'raw_score, weight_kg, difficulty_tier, score_label, distance_m, time_seconds, session_id, points_earned, created_at,'
    + ' session_events(event_name), sessions(is_active, points_awarded_at, started_at, ended_at, session_date)'
  const page = (cols: string, from: number) => db.from('results')
    .select(cols)
    .eq('player_id', playerId)
    .not('raw_score', 'is', null)
    // A stable order, or pages can overlap and skip rows.
    .order('id')
    .range(from, from + PAGE - 1)

  // Paged, because a short read looks like games never played: the grades
  // would lose evidence and the leaderboard publish would delete those games.
  // A failed page fails the whole read, which marks the state incomplete.
  const all = async (cols: string) => {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      const res = await page(cols, from)
      if (res.error) return { data: null, error: res.error }
      rows.push(...(res.data ?? []))
      if ((res.data ?? []).length < PAGE) return { data: rows, error: null }
    }
  }

  const withBand = await all(`${base}, bodyweight_band`)
  if (withBand.error?.code !== '42703') return withBand
  return all(base)
}

/**
 * Everything one player's grades are computed from, as fetched. Split from the
 * computation so the history replay (scripts/replay-colours.ts) can ask "what
 * would this player have held on 3 March?" through the SAME code the app uses,
 * rather than a second copy of the rules that could quietly disagree. See
 * docs/designs/auto-conferral-spec.md, decision 9.
 */
export type GradeInputs = {
  profile: {
    division: string | null; age_years: number | null; is_active?: boolean | null; is_guest?: boolean | null
    /** players_public.birth_year. Undefined before 20261019214532, when the age today stands in. */
    birth_year?: number | null
  }
  gender: string | null
  band: string | null
  /** players.bodyweight_band_first. Undefined before 20260921232726. */
  firstBand?: string | null
  /** Dated bodyweight declarations, newest-wins per day. Empty before 20260922213125. */
  bodyweights?: BodyweightDeclaration[]
  /**
   * False until 20260922213125 is applied. While false the stored bands are
   * used instead, so an old database grades exactly as it did before.
   */
  bodyweightsLive?: boolean
  results: ResultRow[]
  entries: WorkoutEntryRow[]
  exemptions: { event_slug: string; created_at: string | null }[]
  awards: GradeAward[]
  matches: readonly MatchRow[]
  /**
   * Every plain win, draw or loss (no match of its own): the win ladder counts
   * them. Optional only so older fixtures still build; read it as plainOf.
   */
  plain?: readonly PlainGameResult[]
  voids: Set<string> | null
  /** False until the grading migration is applied: nothing can be conferred yet. */
  schemaReady: boolean
  /** False until the workout migration is applied. */
  workoutsReady: boolean
  /**
   * False when any evidence read FAILED (as opposed to a table that does not
   * exist yet). A screen can still show what it got; the auto-conferral route
   * must not write on it. A failed results read looked like a player with no
   * scores, and a withdrawal would have taken back every colour in the domain.
   */
  complete: boolean
}

/** A table that is not there yet is a known empty, not a failure. */
const missing = (e: { code?: string } | null | undefined) => !!e && (e.code === 'PGRST205' || e.code === '42P01')

/**
 * Fetch one player's grade inputs through `db`. `matches` may be passed in when
 * loading several players, so every match is fetched once. Returns null only
 * if the player cannot be found.
 */
export async function loadGradeInputs(db: GradeDb, playerId: string, matches?: MatchData): Promise<GradeInputs | null> {
  const [profile, birth, gender, band, bodyweights, results, exemptions, awards, workouts, allMatches, voids] = await Promise.all([
    db.from('players_public').select('division, age_years, is_active, is_guest').eq('id', playerId).maybeSingle(),
    // Its own read: birth_year arrives with a migration that follows the code
    // deploy, and a missing column (42703) would fail the whole profile read.
    db.from('players_public').select('birth_year').eq('id', playerId).maybeSingle(),
    db.from('players').select('gender').eq('id', playerId).maybeSingle(),
    loadBand(db, playerId),
    loadBodyweights(db, playerId),
    loadResults(db, playerId),
    db.from('grade_exemptions').select('event_slug, created_at').eq('player_id', playerId),
    loadAwards(db, playerId),
    loadWorkoutEntries(db, playerId),
    matches ? Promise.resolve({ ...matches, failed: false }) : loadMatchesChecked(db),
    loadRecordedVoids(db),
  ])

  if (!profile.data) return null
  return {
    profile: {
      ...(profile.data as { division: string | null; age_years: number | null; is_active?: boolean | null; is_guest?: boolean | null }),
      ...(birth.error ? {} : { birth_year: (birth.data as { birth_year?: number | null } | null)?.birth_year ?? null }),
    },
    gender: (gender.data as { gender: string | null } | null)?.gender ?? null,
    band: band.error ? null : (band.data as { bodyweight_band: string | null } | null)?.bodyweight_band ?? null,
    firstBand: band.error ? undefined
      : (band.data as { bodyweight_band_first?: string | null } | null)?.bodyweight_band_first,
    bodyweights: bodyweights.rows,
    bodyweightsLive: bodyweights.live,
    results: (results.data ?? []) as unknown as ResultRow[],
    entries: workouts.error ? [] : (workouts.data ?? []) as unknown as WorkoutEntryRow[],
    exemptions: exemptions.error ? [] : (exemptions.data ?? []) as { event_slug: string; created_at: string | null }[],
    awards: awards.error ? [] : (awards.data ?? []) as GradeAward[],
    matches: allMatches.rows,
    plain: allMatches.plain,
    voids: voids.set,
    schemaReady: !awards.error,
    workoutsReady: !workouts.error,
    complete: !results.error && !allMatches.failed && !voids.failed && !bodyweights.failed
      && (!workouts.error || missing(workouts.error))
      && (!exemptions.error || missing(exemptions.error))
      && (!awards.error || missing(awards.error))
      && (!gender.error && !band.error),
  }
}

/** The NZ day a game result was played: session_date, else started_at read in NZ. */
function resultDay(r: ResultRow): string {
  return r.sessions?.session_date ?? toNZDateString(new Date(r.sessions?.started_at ?? r.created_at))
}

/** A game's length, for a session that closed without recording when. */
const GAME_MS = GAME_MINUTES * 60 * 1000

/** When a result's game stopped being in progress: recorded, or started + 100 minutes. */
export function closedAt(r: ResultRow): string | null {
  if (!r.sessions) return null
  if (r.sessions.ended_at) return r.sessions.ended_at
  const start = r.sessions.started_at ?? r.created_at
  return new Date(new Date(start).getTime() + GAME_MS).toISOString()
}

/**
 * The bodyweight a row is graded against.
 *
 * Once 20260922213125 is applied, declarations are the only source. Before
 * it, the stored bands stand in, which is exactly the behaviour that shipped
 * with 20260921232726: the row's own band, else the first band the player
 * ever set, else their current one.
 */
function kgResolver(inputs: GradeInputs, declared: readonly BodyweightDeclaration[]) {
  return (day: string | null | undefined, legacyBand: string | null | undefined) =>
    inputs.bodyweightsLive
      ? bodyweightOn(declared, day)
      : bandMidpointKg(legacyBand ?? inputs.firstBand ?? inputs.band)
}

/**
 * The player's rows from official games, shaped for each game's colour total
 * (gameColourTotals in lib/leaderboardScores.ts): voided games dropped, each row's bodyweight of the
 * day resolved exactly as the grades resolve it, and when its game closed (so
 * a rating can be read as it stood then). Swaps and logged workouts are NOT
 * here: the leaderboard counts official events only.
 */
export function seasonRowsFrom(inputs: GradeInputs): (SeasonRow & { closedAt: string | null })[] {
  const kgOn = kgResolver(inputs, inputs.bodyweights ?? [])
  return countedRows(inputs.results, inputs.voids).map(r => {
    const day = r.sessions?.session_date ?? toNZDateString(new Date(r.sessions?.started_at ?? r.created_at))
    return {
      session_id: r.session_id,
      session_date: day,
      event_name: r.session_events!.event_name,
      raw_score: r.raw_score, weight_kg: r.weight_kg, difficulty_tier: r.difficulty_tier,
      source: 'game' as const,
      bodyweightKg: kgOn(day, r.bodyweight_band),
      closed: !r.sessions || !r.sessions.is_active,
      closedAt: closedAt(r),
    }
  })
}

/**
 * The bodyweight a lift on `day` is graded against, resolved exactly as the
 * grades resolve it. For a workout row in play history, whose entries are read
 * by the page rather than through these inputs.
 */
export function bodyweightOnDay(inputs: GradeInputs, day: string | null | undefined): number | null {
  return kgResolver(inputs, inputs.bodyweights ?? [])(day, null)
}

/**
 * The grading player (division, age, gender) the inputs describe, aged for
 * this NZ year. A caller grading another year (a game's year, last year in
 * January) re-ages it with playerInYear: the birth year is carried for that.
 */
export function gradePlayerOf(inputs: GradeInputs): GradePlayer {
  return playerInYear({
    division: inputs.profile.division,
    ageYears: inputs.profile.age_years,
    birthYear: inputs.profile.birth_year,
    gender: inputs.gender,
  }, nzYear())
}

/**
 * The player's ratings as they stood when each game closed, so a later run of
 * wins never re-prices an old game. Cached per session.
 */
export function ratingsAtClose(
  playerId: string,
  inputs: GradeInputs,
  rows: readonly { session_id: string; closedAt: string | null }[],
): (sessionId: string) => Map<string, SportRating> {
  const endOf = new Map(rows.map(r => [r.session_id, r.closedAt]))
  const cache = new Map<string, Map<string, SportRating>>()
  return (sessionId: string) => {
    let hit = cache.get(sessionId)
    if (!hit) {
      const end = endOf.get(sessionId)
      const endMs = end ? Date.parse(end) : Infinity
      const by = (t: string) => Date.parse(t) <= endMs
      hit = ratingsFor(playerId, inputs.matches.filter(m => by(m.created_at)), plainOf(inputs).filter(r => by(r.created_at)), inputs.voids)
      cache.set(sessionId, hit)
    }
    return hit
  }
}

/**
 * What the leaderboard publishes for one player, from inputs and the state
 * already computed from them: their domain colours, and their colour total in
 * every finished game (the database ranks each game on those totals).
 */
export function leaderboardScoresFrom(playerId: string, inputs: GradeInputs, state: GradeState) {
  const rows = seasonRowsFrom(inputs)
  return {
    domainRungs: domainRungsOf(state.grades.domains),
    games: gameColourTotals(rows, gradePlayerOf(inputs), ratingsAtClose(playerId, inputs, rows), contestScoresFor(playerId, inputs.matches)),
  }
}

/**
 * A player's grade state from inputs already fetched.
 *
 * With no options this is what the app shows today: THIS year's colours
 * (lib/seasonYear.ts). `year` grades another year instead, or every year at
 * once when null. `asOf` answers the replay's question — what could this
 * player have been graded on at that moment? — by dropping every piece of
 * evidence that did not exist yet, and counting a game as finished only once
 * it had actually closed; its year defaults to the year of `asOf`. `awards`
 * substitutes the awards the replay has conferred so far for the stored ones.
 */
export function gradeStateFrom(
  playerId: string,
  inputs: GradeInputs,
  opts: { asOf?: string; awards?: GradeAward[]; year?: number | null } = {},
): GradeState {
  const { asOf } = opts
  const year = opts.year === undefined ? nzYear(asOf ?? new Date()) : opts.year
  // Evidence belongs to the NZ DAY it happened on, never to when it was typed:
  // a 31 December game entered on 2 January is a 31 December game.
  const inYear = (day: string | null | undefined) => year == null || yearOfDay(day) === year
  // Compared as instants, never as strings. Postgres hands back
  // "…04:05:06.123456+00:00" and JavaScript writes "…04:05:06.123Z"; comparing
  // those lexically is right only by luck of the character codes.
  const asOfMs = asOf ? Date.parse(asOf) : null
  const upTo = (t: string | null | undefined) => asOfMs == null || (t != null && Date.parse(t) <= asOfMs)

  const allAwards = opts.awards ?? inputs.awards
  const awardRows = year == null ? allAwards : awardsInYear(allAwards, year)
  const exempt = new Set(inputs.exemptions.filter(e => upTo(e.created_at)).map(e => e.event_slug))

  // Declarations the player had made by `asOf`. Filtered on created_at (when
  // the row was written), never measured_on (the day it describes), or a
  // kaiwhakawā's later correction of an old weigh-in would appear to have
  // existed at the time.
  const all = inputs.bodyweights ?? []
  const declared = asOfMs == null ? all : all.filter(b => upTo(b.created_at ?? null))

  // The bodyweight each row is graded against; see kgResolver.
  const kgOn = kgResolver(inputs, declared)

  const results = inputs.results.filter(r => upTo(r.sessions?.started_at ?? r.created_at))
  // Voids are judged on every row first (voidedSessions infers some from the
  // session's other rows), then the year is taken.
  const everyYear = countedRows(results, inputs.voids)
  const counted = everyYear.filter(r => inYear(resultDay(r)))
  // Games per year, for a past year's overall colour (HOME's "2026: Kōwhai").
  // Closed games only, the same rule gameEvidence applies.
  const sessionsByYear = new Map<number, Set<string>>()
  for (const r of everyYear) {
    const closed = !r.sessions ? true : asOf ? (!r.sessions.is_active && upTo(closedAt(r))) : !r.sessions.is_active
    const y = yearOfDay(resultDay(r))
    if (!closed || y == null) continue
    sessionsByYear.set(y, (sessionsByYear.get(y) ?? new Set()).add(r.session_id))
  }
  const gamesByYear = new Map([...sessionsByYear].map(([y, ids]) => [y, ids.size]))
  const game = gameEvidence(counted.map(r => ({
    session_id: r.session_id,
    event_name: r.session_events!.event_name,
    raw_score: r.raw_score, weight_kg: r.weight_kg, difficulty_tier: r.difficulty_tier,
    score_label: r.score_label ?? null,
    // Live: whatever the session says now. Replay: closed only if it had
    // closed BY THEN — a game in progress is not yet a game (gameEvidence).
    closed: !r.sessions ? true : asOf ? (!r.sessions.is_active && upTo(closedAt(r))) : !r.sessions.is_active,
    // The NZ day the game was played. session_date is trigger-derived from
    // started_at (20260902020602); created_at is when the score was typed,
    // which for a late entry is a different day.
    bodyweightKg: kgOn(resultDay(r), r.bodyweight_band),
    distance_m: r.distance_m ?? null,
  })))
  const logged = workoutEvidence(inputs.entries.filter(e => upTo(e.workouts?.created_at) && inYear(e.workouts?.performed_on)).map(e => ({
    ...e,
    // performed_on is the day it was TRAINED, which is what a bodyweight
    // describes. Backdating up to 7 days is allowed, so this is observable.
    bodyweightKg: kgOn(e.workouts?.performed_on, e.bodyweight_band),
    distance_m: e.distance_m ?? null,
  })))
  const matches = asOfMs == null ? inputs.matches : inputs.matches.filter(m => upTo(m.created_at))
  // The rating is lifetime (Tāne, 13 Oct 2026): a year never resets it, so a
  // player keeps the games behind it. But a colour is earned in a year, so a
  // rating colour only counts in a year they played that sport: a scored row
  // in it, or a recorded game of theirs dated in it. The win ladder is lifetime
  // on the same terms (v0.80.0.0), and its plain results are scored rows.
  const plain = asOfMs == null ? plainOf(inputs) : plainOf(inputs).filter(r => upTo(r.created_at))
  const lifetime = ratingsFor(playerId, matches, plain, inputs.voids)
  const ratings = year == null ? lifetime : new Map([...lifetime].filter(([sport]) =>
    game.rows.some(r => r.event_name === sport)
    || logged.rows.some(r => r.event_name === sport)
    || matches.some(m => m.event_name === sport && m.players.some(p => p.player_id === playerId)
      && inYear(toNZDateString(new Date(m.created_at))))))

  const grades = computePlayerGrades({
    // Aged as they turn in the year being graded, so all of a year's evidence
    // is read on one age (a lifetime view uses the year of asOf).
    player: playerInYear({
      division: inputs.profile.division,
      ageYears: inputs.profile.age_years,
      birthYear: inputs.profile.birth_year,
      gender: inputs.gender,
    }, year ?? nzYear(asOf ?? new Date())),
    results: [...game.rows, ...logged.rows],
    ratings,
    exemptions: exempt,
    games: game.games,
  })

  const held = heldRungs(awardRows)
  const games = game.games

  return {
    active: inputs.profile.is_active !== false,
    guest: inputs.profile.is_guest === true,
    grades, year, awards: awardRows, allAwards, held, exemptions: exempt,
    hasBand: inputs.bodyweightsLive ? (inputs.bodyweights ?? []).length > 0 : inputs.band != null,
    schemaReady: inputs.schemaReady,
    games,
    gamesByYear,
    gates: colourGates(grades.domains, held),
    workoutsReady: inputs.workoutsReady,
    complete: inputs.complete,
    disputed: disputedBySport(matches, playerId),
  }
}

/**
 * One player's grades and conferred colours, read through `db`. `matches` may
 * be passed in when loading several players, so every match is fetched once.
 * `year` is this NZ year unless given. Returns null only if the player cannot
 * be found.
 */
export async function loadGradeState(
  db: GradeDb,
  playerId: string,
  matches?: MatchData,
  opts: { year?: number } = {},
): Promise<GradeState | null> {
  const inputs = await loadGradeInputs(db, playerId, matches)
  return inputs && gradeStateFrom(playerId, inputs, { year: opts.year })
}
