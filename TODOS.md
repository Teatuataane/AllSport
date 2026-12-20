# AllSport — TODOS

## Open: roster 159 (v0.79.0.0, built 21 Dec 2026)

- **Deploy, then apply `20261220204926_roster_159.sql`** from a clean `main` (`db query --linked` plus the ledger row), then `scripts/refresh-leaderboard-scores.ts --apply`. Best after the last 2026 game: Muscle Ups moving to Stamina changes how this year's colours read.
- **Verify live after applying:** 159 rows in `event_domains`; as `authenticated` (rolled back) a Muscle Ups entry at D5 and a Toes 2 Bar Weighted Tuck entry accepted, an old Chin Up level and a new Pushups score refused, a Sprint Race win refused.
- **The nine new icons are simple drawings.** Replace them with proper silhouettes if Tāne wants (Weighted Chinup, 1 Arm Chinup, Handstand Pushup, Sport Stacking, Crucifix Hold, Horse Stance, Sled Push, Kettlebell Snatch, Hula Hoop).
- **For Tāne to check:** the sprints have no women's or age easing in `lib/scaling.ts` beyond the per-domain age table; Sled Pull's old results were loads that included the sled; 1 Arm Chinup's D7 is above every colour.

## Open: profile pictures (v0.78.0.0, migration applied 16 Dec 2026)

- **A parent cannot yet choose a child's icon.** `/profile` edits only the signed-in player; the database already allows a parent (`players_update_child`). Add the picker to each child row if Tāne wants it.
- **Check on a real phone after deploy:** add a photo, change it, remove it; a junior sees no photo button; a head takes one down from `/judge`.
- Old emoji icons now read as none (the initial shows). Clearing them in the database is optional.

## ✅ Done

- **Age is not a division; age allowance by domain** (v0.42.0.0 and v0.43.0.0, 20 to 21 Oct 2026). Masters and Grandmaster folded into Men's and Women's; per domain table approved by Tāne; under 12s share the boys' list. Migrations applied 20 Oct; PR #203 merged 21 Oct, no migration.
- **Season points by place in the game** (v0.22.0.0 → v0.22.1.0, 2026-09-28). Everyone in a game ranked on their colour total, 100/99/98 …, ties share. Migration `20260928011813` applied and verified, backfill wrote 27 players (149 game rows, 46 games). `player_season_points` and the page's fallback removed in v0.22.1.0 (`20260928015753`). Still open below: the Game-rung floor, which now decides places for everyone in a game.
- **HOME player first, circle ladder, plain domain rows** (v0.21.2.0, 2026-09-28). Designed with Tāne from a demo. Name, division and one stats line open the page; the avatar is ringed in the overall colour; the next session is one slim line; the ladder is circles under the colour name; each colour has a headline, with the climb below Kahurangi and the population stat from Kahurangi up; domain rows are unpainted with a colour circle by the name; the radar and stat tiles are gone; one row of three links. No migration. **Not yet seen with a real login**: the visual check ran on a throwaway page with sample data.
- **Best-six domain colours, games cap the overall, units retired from grading** (v0.21.0.0, 2026-09-26). Settled with Tāne against real production data. A domain colour is the average of the best six events (unplayed = Mā); the overall is the average of ten, capped by lifetime official games (`GAMES_REQUIRED`, counted by `lib/gameCounts.ts`, paged past the 1000-row cap); units no longer gate any colour and a domain can jump several colours in one run. `GRADING_RULES_VERSION` forces one full recheck per player. No migration. Run `scripts/refresh-leaderboard-scores.ts` after deploy to move every leaderboard best/worst domain at once.
- **Game screen by domain, + to add events, buttons coloured by grade** (v0.19.0.0, 2026-09-26). Designed in a `/grill-me`. Ten plain domain titles in a fixed order (no Still to play / Scored split); a + on each official event opens that domain's events as a multi-select sheet; added events sit under it with a ✕ until scored; "Swap this event" and "+ Add an event" removed. A scored button takes the colour `eventGrade` gives today's rows (`lib/scoreColour.ts`, fed by `lib/useGradeProfile.ts`). The kaiwhakawā tab keeps its existing add capability via the same +. No migration. **Not yet seen on a live game with a real login** — the visual check ran on a throwaway page with sample data. Check a colour against HOME at the next session.
- **HOME and COLOURS rework** (v0.18.0.0, 2026-09-25). Designed in a `/grill-me` (nine decisions, `docs/designs/home-colours-rework-spec.md`, gitignored). The overall colour is the AVERAGE of the ten domains, rounded down (was the lowest); HOME carries YOUR COLOURS in full (expandable domains with Event · Your best · Colour); the radar shows held colours on twelve rings; `/grades` is a public guide; the join block is one JOIN button with no code box (the QR `?code=` still joins). No migration.
- **Workout customisation shipped in four parts and applied to production** (v0.10.0.0 → v0.14.0.0, 2026-09-19/20). Designed in a `/grill-me` (21 decisions, `docs/designs/workout-customisation-spec.md`, gitignored).
  - **Season medal table** on `/leaderboard`: this year's 1st/2nd/3rd per division, Olympic order. Read from `results.placement` in the payload the page already loads, so no migration. Walkovers count — 64 of 103 division-games in 2026 had one player — which Tāne chose knowingly.
  - **Personal games replace `/log`**: one setup picker and one play screen for a workout and an official game. `components/play/` is the shared scoring UI, and the sheet no longer writes to a table, which is what lets `results` and `workout_entries` share it.
  - **Swaps and extras at a game**, stored as a workout linked to the session so nothing that ranks can see them, labelled `game` evidence with the server enforcing the window.
  - **Natural formats** (sets of weight × reps, distance + time) converted by Brzycki and Riegel inside the range each holds, shown as estimates beside what was actually done. No new columns.
  - **A game played as a swap is rated** (`record_entry_match`); one logged at home is not.
  - All four migrations applied 2026-09-20 and verified by querying the objects. **The main checkout was holding a stale August snapshot and `db push` refused**, suggesting `migration repair --status reverted` on 18 applied migrations — which would have been damaging. Pushed from a clean worktree instead.


- **Difficulty levels reviewed and rebuilt across all 120 events** (v0.7.0.0). Tāne reviewed every event in `EVENT_DIFFICULTY_REVIEW.md`, a generated worksheet with the production usage of each rung beside it; the sheet is compiled into `lib/eventData.ts` by `scripts/parse-difficulty-sheet.mjs` + `scripts/apply-difficulty-sheet.mjs` rather than hand-transcribed, and re-running the parser reports zero drift, which is how the file and the sheet are known to agree. 86 events carry a ladder, 34 deliberately carry none, 34 changed input mode.
  - **Per-rung scoring is declared on the tier** (`scoring: 'weight' | 'sport'`, `records: 'reps' | 'strokes'`), not matched by event name. Name matching is what silently dropped the weight input across the `Pause Chin Up` → `Pause Chinup` rename; with 37 Game rungs on the roster that failure mode would have been everywhere.
  - **Fixed: the hardest rung ranked below the second easiest.** A weight rung stored a bare `raw_score` (20 for 20kg) against a banded 10,005 for five reps at D2. It is now banded like every other rung, and records reps alongside the load.
  - **Fixed: `TIMED_EFFORT_SLUGS` contained `'climbing'` while the event's slug is `rope-climb`.** The set is keyed on slug and an entry matching nothing does nothing at all, so Climbing was ranked longest-wins on an event that is raced, from June 2026. There is now a test asserting every entry against the roster, which is the check that would have caught it.
  - New input modes `difficulty+distance` (Javelin, Shotput) and `weight+time` (Leg Ext Hold). Duck Walk replaced by Animal Crawl, deliberately not a rename.
  - **Two review cycles found 17 real defects**, including 477 historical rows on events *gaining* a ladder that carried no level and a `raw_score` on the abandoned scale. Any analysis filtered on `difficulty_tier IS NOT NULL` cannot see them. **Completed:** v0.7.0.0 (2026-09-10)

- **Archives dropped and the Golf label tidied** (2026-09-11, `20260911030444`). All three archive tables exported in full to `~/allsport-backups/difficulty-rebuild-20260911/` and verified (row counts matched, every id present and unique) BEFORE being dropped — the export is outside the repo on purpose, since the repo is public and those rows are player scores. `results_leg_extension_archive_20260801` went with them: its stated condition, "once the Leg Ext Hold call is settled", was met when Leg Ext Hold became `weight+time` in v0.7.1.0. Also fixed 23 Golf labels that read "strokes (4 holes)" twice, because the repair appended the old label to the new rung name.

- **The difficulty rebuild is applied to production** (2026-09-11), along with three migrations that were queued in front of it. Verified by querying the objects, never the ledger.
  - **Two of those three were recorded in CLAUDE.md as applied and verified, and had never been run.** `compute_event_placements` carried no `DISTINCT ON` and `set_session_date_from_started_at` did not exist. Live at that moment: **642 winning rows against 537 real player-wins**, **259 double-placed player-events**, and **26 of 64 sessions** with a `session_date` that disagreed with the NZ day of `started_at`. All now 537 / 0 / 0. An "applied and verified" line in a doc is not evidence; check `pg_proc`.
  - The repair **aborted on its own assertion** the first time (`10 rows on tiered events still carry no level`) and rolled back clean. Those ten were on events already tiered before the review, so no repair pass keyed on them and `doomed` could not see them. Fixed and re-applied.
  - Final: `results` 1388 → 1336, **52 archived**, rows carrying a level 454 → **879**, rows on a tiered event with no level **0**, taniwha budget breaches **0**, lifetime points unchanged.

- Applied `20260828192753` (Lunges replaces Toe Squat in the event_domains roster mirror) and `20260828192844` (choose_taniwha(NULL) = whanau) to production on 2026-08-29, from main after PR #98. Verified by querying the objects, not the ledger: 120 event_domains rows with 12 in every domain, Lunges present and Toe Squat gone, and pg_proc confirming the new function body and that anon is still not in its ACL. Zero budget breaches, zero wins orphaned by the swap.

- Fixed `compute_event_placements` ranking ROWS rather than players (`20260828204652`). It counted a player once per submission, so `event_field_size` measured submissions instead of people, placements were skewed, and `player_event_wins` counted one win once per row — 328 winning rows against 151 true. Deduped to the best row per player per event before ranking, recomputed the whole history, and asserted the invariant at the end of the migration. Domain win counts dropped; no crown was revoked because none had been earned.

- **Design review of the taniwha work, acted on** (2026-08-28, branch `claude/allsport-taniwha-review-71d18c`). Full report and reasoning in the review artifact; the headline was that **every taniwha surface priced progress in points and nothing said what a session was worth**, so the ladder had no denominator. Shipped: the calibration line (`sessionsToGo` in `lib/taniwha.ts`, on the card and the session-end takeover); the first-run dashboard the FirstRun canvas specified, replacing four zeros and an empty radar; `/leaderboard` rebuilt for phones (it needed 860px inside a 342px column, hiding **Season Pts — the column it sorts by** — behind an unsignalled scroll); the Taniwha column switched from crowns to **pieces**, which differentiate today where crowns read `0` on all 27 rows; the **field-of-three win rule** stated on `/taniwha` and `/prs` after being enforced-but-unexplained since launch; one word ("pieces") for the unit that had three; and the last Colours-era copy off the public pages. `/events` also regained a nav entry — the EVENTS tab is `/prs`, which had left the catalogue unreachable when logged in.

- **Taniwha grading system live** (v0.6.0.0, applied and verified 2026-08-25). Both migrations pushed from `main` and confirmed by querying the objects with the public anon key rather than trusting `db push`:
  - `event_domains` **120 rows**, `player_taniwha` seeded for all **27 players**, **197 wins backfilled** from history, `results.event_placement` present.
  - The budget invariant — `SUM(body_parts) <= taniwha_body_budget(lifetime_points)` for every player — returns **zero breaches**. Nobody is building two taniwha. No guest row carries a placement.
  - **The interesting part:** **nobody has crown room** — everyone is under 10,000 lifetime points. The crowns are earned and waiting on points. That is the calibration working, not a bug: don't lower a threshold to "fix" it. *(The win counts originally recorded here — Tāne at Coordination 11, Calisthenics 10, Maximal Strength 9 — were inflated by the `compute_event_placements` row-vs-player bug and are corrected by `20260828204652`. The true figures are Coordination 9 for Tāne and nothing else at the threshold.)*
  - `/leaderboard` switched over on its own — column header reads TANIWHA, the Taniwha Key replaced the Colour Key, every player shows `0 · Whānau`.

- **The v0.6.3.0 performance migration is applied and fully verified** (`20260827211610`, 2026-08-28). `close_expired_sessions()` now runs inside `leaderboard_page()`, so `/leaderboard` makes one round trip instead of two. Measured against prod: 298 ms sequential, 237 ms in parallel (the two requests contend), **172 ms as one call**.
  - Verified by querying the object, not the ledger: `select provolatile, prosecdef from pg_proc where proname = 'leaderboard_page'` returns **`v`, `false`**. The ledger also moved `remote:"" -> remote:"20260827211610"` in one session with zero timestamp collisions, which independently rules out the silent-skip mode.
  - Re-checked as `anon` afterwards — 20 rankings, 27 taniwha rows, 27 players, unchanged payload shape — and `/leaderboard` loaded against the migrated database with one request and real players.
  - **Do not try to verify a volatility change through PostgREST.** A GET on the function returns 200 whether it is stable or volatile; with no expired session the heal writes zero rows, so old and new bodies look identical from outside, and the OpenAPI spec that would reveal it is 401 for anon. That was tried. `pg_proc` is the only route.

- **The Colours fallbacks are gone** (v0.6.0.1). Deploy-order insurance, spent once the migrations landed. Deleted `lib/colourAlerts.ts`, `components/ColourAlertBanner.tsx`, `components/ColourWatchlist.tsx` and every fallback branch. `lib/colours.ts` survives shrunk to a lookup table, because `colour_awards` records colours really earned on real dates and the timeline still shows them. The points economy moved to `lib/taniwha.ts`; `RAINBOW` to `lib/domainColours.ts`. **Coverage moved with the code**: the component test was ported to the taniwha components rather than deleted, and the generic ranking helpers are now tested in `__tests__/sessionRanking.test.ts`.

- **`player_taniwha` folded into `leaderboard_page()`** (`20260824233516`). The separate query was correct while the progression migrations were pending; it is not any more, and it had turned the performance pass's 7-requests-into-1 back into 2. `/prs` runs its two queries concurrently for the same reason.

- **`npm install`.** `@testing-library/react` and `jsdom` were declared but never installed, so `colourComponents.test.tsx` had been permanently red and React components had no coverage at all. Suite is now fully green with zero errors.

- **OWASP access-control pass closed in production** (v0.5.6.0–v0.5.8.0, applied and verified 2026-08-21). Every finding shut and confirmed with the public anon key and no account:
  - **Every player's contact details were readable by anyone.** `players_select_all USING (true)`, live since the April 2026 schema rebuild. One unauthenticated request returned all 27 players: 19 emails, 9 phone numbers, 25 legal names, 27 exact dates of birth, 8 of those players under 18, one with a guardian's name/email/phone. `20260813000003` replaced it with an own/child/judge policy and revoked `anon`'s grant outright. **`players` now returns `42501 permission denied`**; `players_public` still serves the roster, so the leaderboard, game report and live session are unaffected.
  - **Any registered player could make themselves a kaiwhakawā.** `players_update_own` had no column restriction and RLS is row-level, so `PATCH {"role":"judge"}` on your own row worked; `players_insert_own` had the same gap at registration. `20260813000000` pins `role`, `is_guest`, `parent_id` and `id` with a trigger (chosen over column grants: a table-level UPDATE grant overrides column-level REVOKEs, and a column list breaks silently when a column is added later).
  - **Any player could fabricate scores and points.** No trigger on `results`, and the insert policy constrained neither session state nor the numeric columns, so you could write into closed sessions you never attended and set `points_earned` directly — which `award_session_points` then converted into permanent lifetime colour points. `20260813000001` confines writes to an open session, preserves the server-authoritative columns from `OLD`, bounds effort credit, and limits guest rows to kaiwhakawā.
  - **Clean:** SQL injection (no dynamic SQL anywhere in 38 migrations; PostgREST parameterises), XSS (zero sinks — no `dangerouslySetInnerHTML`/`innerHTML`/`eval`), and authentication (Supabase Auth throughout, no hand-rolled tokens, no `service_role` key in client code, and the OAuth `next` param is not an open redirect because `origin` is server-derived).
  - **`raw_score` is still player-submitted, by design.** There is no server-side truth to check it against; the sport requires a filmed or witnessed result. What changed is that a score can no longer be rewritten after the fact.
  - **`search_players_by_username` no longer reads past the lockdown** (v0.5.8.0, `20260820000001`). It was `SECURITY DEFINER` with no `search_path`, read `players` directly, and was callable by **anon** — an unauthenticated caller got 10 players back even after the lockdown, because owner rights ignore RLS. Nothing leaked (it only selected `id`/`display_name`/`username`, all in `players_public`), but it was an anon-reachable path *into* the closed table, so one added column would have bypassed everything silently. It now reads `players_public`, so it is structurally incapable of returning a private column, and `SECURITY DEFINER` was **dropped entirely** rather than mitigated. anon lost EXECUTE; verified `42501`. The ILIKE pattern is escaped too, so `%` is a literal rather than "match everyone".
  - `event_vote_responses` was also on the residual list and is now `42501`, closed by other work.
  - Remaining residuals are at P1/P2/P3 below: none are reachable without an account.

- **Games now end when their clock runs out** (v0.5.8.0, applied 2026-08-21). A session was meant to auto-lock after 100 minutes. The only thing that ever did it was a `setInterval` in the live-session screen calling `supabase.from('sessions').update(...)` — but `sessions_update_judge` is the ONLY UPDATE policy on `sessions`, so that call affected **zero rows for every player**, returned no error, and nothing checked the result. A game closed only if a kaiwhakawā happened to have that screen open at the exact minute the clock hit zero.
  - **What it cost:** `award_session_points` fires on the `is_active` true → false transition, so an un-closed session awards nobody anything. The 2026-08-19 game sat open overnight: 13 results, 2 players, zero placements. The scores were saved; they never became a result.
  - **Second bug behind it:** the client set its own `sessionEnded` state regardless, so players saw "Session Ended" while the database still had the game running. That is why it looked fine on the night and nobody reported it.
  - **Fix:** `close_expired_sessions()` (`20260820000000`) derives expiry from `started_at` server-side, so a caller can only ask it to check, never choose the outcome — which is why it is granted to `anon`, and why it **must** be. Restricting it to kaiwhakawā would rebuild the exact failure. Called from the live-session timer, the dashboard and the leaderboard. `ended_at` records when the game actually ran out, not when it was noticed. `points_awarded_at` is untouched, so Void still works.
  - **Plus pg_cron** (`20260820000002`) every 5 minutes, so a game ends unattended — the actual 19 August failure mode was that the last person shut their phone before the clock ran out. The migration is exception-guarded at every step so an unavailable extension raises a NOTICE instead of aborting the push; on prod it scheduled successfully.
  - **Verified on apply:** `closed 1 stranded session(s)`, the 19 August game came back 13/13 placements and 13/13 `points_earned`, `ended_at` = 18:54 NZST (start + 100 min exactly), and no session is left open.

- **Final security hygiene from the OWASP pass** (v0.5.10.1, 2026-08-21). Three small things, none of them reachable without an account, all closed so the tree has no half-finished examples in it:
  - **`get_wellbeing_report` search_path pinned** (`20260821000002`). It was the last SECURITY DEFINER function in the schema without one. Genuinely low risk — it raises unless the caller is a kaiwhakawā, and exploiting a mutable search_path needs CREATE on a schema `authenticated` does not have — but fixed anyway, because the next definer function anyone writes gets copied from an existing one, and every example in the tree should now be correct.
  - **The two orphaned bonus tables are gone** (`20260821000001`). `bonus_completions` and `bonus_sport_opponents` outlived the bonus system by three months. `bso_insert_own` was `FOR INSERT WITH CHECK (true)` — the only write path in the schema with no identity check at all, so anon could write unbounded rows into a table nothing read. **Archived before dropping**, because `bonus_completions` held six real rows from the 2026-05-05 session, not junk. (An earlier version of this file said "1 leftover row" — that count came from a probe run with `limit=1` and was simply wrong.) Archives carry RLS-on-with-no-policies and revoked grants, per the trap `20260801000000` documents: `CREATE TABLE … AS SELECT` does not inherit RLS, so an unguarded archive would have republished player history to anon.
  - **The join-code wildcard is closed.** `app/dashboard` looked the code up with `.ilike()`, so `?code=%` meant "match every session". It failed safe only because `.maybeSingle()` errors on multiple rows — protection that evaporates the moment exactly one coded session exists. Now `.eq()`. Whether session codes should be public at all is still open at P2, deliberately: that is a product decision, not a bug.

- **Security headers confirmed live in production** (v0.5.5.0, verified 2026-08-13). All 8 headers serve on allsport.nz. The open question was ACAO: Vercel's static-asset layer sets `Access-Control-Allow-Origin: *` on prerendered HTML, so it was unknown whether Next's `headers()` would override it. **It does** — prod returns `access-control-allow-origin: https://allsport.nz`. No `vercel.json` fallback needed; `lib/securityHeaders.ts` stays the single source of truth. CSP verified enforcing (all 12 directives present, `frame-ancestors 'none'` + `X-Frame-Options: DENY` both live).
- Domain rename (June 2026): Relative Strength → Calisthenics, Muscular Endurance → Anaerobic Endurance, Flexibility & Mobility → Flexibility, Speed & Agility → Speed, Co-ordination → Coordination. New order: Maximal Strength / Calisthenics / Power / Speed / Anaerobic Endurance / Aerobic Endurance / Flexibility / Body Awareness / Coordination / Aim & Precision. Updated lib/eventData.ts, all app pages, and DB migration 20260602_rename_domains.sql
- Event selector in scoring setup now derived from eventData.ts — names always in sync, no more hardcoded DOMAINS array
- `score` inputMode added for Golf and Disc Golf (stroke count for 4 holes, lower is better)
- Domain 6 updated: Bronco (D1–D3) and Walking (D1–D3) replace Sprint Repeats and 30-15 Test
- Domain 10 updated: Bocce replaces Cornhole, Kubb replaces Bowling
- Effort task system simplified: one repeatable task per event, +5 pts per qualifying submission (effort level × 5, cap = effort level 20)
- getBonusTargets simplified to return 1 target per event
- D6 effort formula: half-distance at 80% pace (or same D1 distance if PR is D1 tier)
- Deploy to Vercel
- Custom domain allsport.nz — DNS configured, SSL live, Supabase Auth URLs updated
- Google OAuth redirect URLs configured for production
- RLS policies — results INSERT, UPDATE, rankings write
- Points auto-calculation trigger (award_session_points on session close)
- season_year on rankings, unique constraint (player_id, season_year)
- calculate_streak() function
- Live leaderboard — real Supabase data, division tabs, podium
- Active session banner on leaderboard (realtime, shows current leader)
- Session scoring — per-event structured inputs (10 modes: strength, reps, time, hold, distance, flexibility, sport, sprint, weight+time, distance+time, dynamic)
- Sprint timing mode — seconds + centiseconds for 100m/50m/200m Sprint
- Score upsert — resubmitting updates instead of erroring
- Score submission re-fetch — results always appear after submit (fixes realtime UPDATE miss)
- Unique constraint: results_player_event_unique (player_id, session_id, event_id)
- Expandable event scores in session leaderboard (shows ranked list, current best)
- Judge Void button — cancels session without awarding points
- Session start time — editable field, pre-filled with now
- Pre-session timer — purple "until start" countdown before started_at, then game clock
- Bodyweight field in session scoring — saves to player profile
- Schedule page — corrected session times (4:30pm Tue/Thu) and championship date (14 Mar 2027)
- Removed "Train Everything" tagline from login screen
- QR code fullscreen in JudgeCard
- Sport events — record opponent name + conflict detection between players
- Distance score decimal fix — stored as whole cm integers (no DB type errors)
- Division tabs on live session leaderboard — All-Divisions / Men's / Women's / Juniors
- All-Divisions multipliers — Women's/Juniors ×1.2, Masters Men ×1.2, Masters Women ×1.4
- Supabase SSR middleware (middleware.ts) — fixes session persistence and Google double sign-in
- Navbar — switched to browser client, PLAY NOW hides when logged in (shows DASHBOARD)
- /play — redirects already-logged-in users to dashboard
- Browser tab — "AllSport — Play EVERYTHING" + logo favicon
- Bodyweight SQL migration — `ALTER TABLE players ADD COLUMN IF NOT EXISTS bodyweight_kg NUMERIC;`
- Sign out button on desktop navbar
- Family accounts — parent adds/removes whānau profiles from dashboard; "Submitting as" switcher in live session; `parent_id` column + RLS migration
- Registration failure fix — switched to `supabase-browser`, upsert on profile, email-confirmation handling
- Legacy `lib/supabase.ts` deprecated — all pages now use `supabase-browser.ts`
- SQL fix: `v_player_count` now counts distinct players (not result rows) — point gaps were wrong
- SQL fix: Masters Women ×1.4 multiplier ELSIF reordered — was unreachable, always gave ×1.2
- Missing scores default to last place — players with no score for an event display as "No score" and are ranked last
- Judge score edit — pencil icon on each result row in expanded event list, pre-fills input form, recalculates leaderboard on save
- Judge score delete fix — confirmation state works correctly, delete executes on second click, leaderboard recalculates
- "Overall" tab renamed to "All-Divisions" everywhere (live session, global leaderboard, post-game popup, session history)
- Post-game popup — triggers on session close, shows placements, per-event breakdown, bonuses, total points, colour progression moment with animation
- Session history View Summary — past session popup viewable from dashboard session cards
- ~~My Colour History — colour progression section on homepage becomes a button for logged-in players~~ **This never actually shipped** — verified 2026-08-07, no such button exists in `app/page.tsx`. The colour history now lives in the Colours card modal on /dashboard as a full timeline (v0.5.4.0).
- Colours section renamed from "Grade" on dashboard — conditional year tabs (no 2024, 2025 only for players with data), coloured progress bar
- T-Race — renamed from T-Test everywhere, converted to sport/win-loss input mode
- Chin Hang — renamed from Chin Lift everywhere
- Difficulty tiers — tier selector in live session scoring for 24 events; stored in results.difficulty_tier; defined in lib/eventData.ts
- Breakdancing converted to difficulty tier + time format (D1 Toprock → D6 Full Routine + seconds)
- 1 Leg Squat updated to D1 Assisted Lunge → D6 Dragon Squat
- Toe Lift converted to weight + reps (no tiers)
- Turkish Get Up converted to weight + reps (no tiers)
- Disadvantage system — self-declared small/large per event; ×1.2/×1.5 multiplier on strength events; recorded on all events; three options per level per event (5 events fully defined, 95 placeholder)
- Event detail pages — /events/[slug] public pages with template: how-to, rules, difficulty tiers, disadvantage options, personal best
- Events index — /events listing all 100 events by domain, links to detail pages
- How To Play page links to /events; event names in domain table link to detail pages
- Live session event names link to /events/[slug] (opens new tab)
- Personal bests page — /prs with all 100 events, expandable history, this season + previous seasons tabs
- Dashboard PR section replaced with "My Personal Bests" button linking to /prs
- Real-time player count in JudgeCard
- lib/eventData.ts — single source of truth for all 100 events
- supabase/migrations/20260428_phase2.sql — difficulty_tier, disadvantage_type, disadvantage_option columns; updated award_session_points trigger
- Sessions page display verified — times, location, championship date all correct
- Difficulty tier labels on session event listings (e.g. "Planche D1–D7")
- Judge player management — judges can add any registered player or create a guest during a live session via "+" button; tabs persist in localStorage; guest players get real player_id, earn placement points, appear on leaderboard
- Guest players — stored in players table with is_guest=true, no auth account; players.id FK to auth.users dropped (migration 20260505); RLS updated so judges can insert players/results/bonuses for any player
- Bento dashboard redesign — 6 hero cards: Judge (judge-only → links to /judge), Vote (when active), Player Profile, Colours (points history modal on tap), Personal Bests, Join a Game
- /judge page — dedicated judge panel, role-gated; wraps JudgeCard; create/end/void sessions, QR code, Event Votes panel (Kōwhiringa Tūāhuatanga)
- /profile page — icon picker (20 sport emojis), username/display name editing, leaderboard display prefs, family member management, active profile switcher (localStorage)
- Event voting system — judges create votes via /judge; players vote step-by-step (one domain per screen); partial save (is_final=false); locked on final submit; spoiler-free results; counts while open, percentages after close; judge full breakdown with voter names; VoteBanner on dashboard
- session_player_summary table — populated by award_session_points trigger; dashboard points history; per-session: date, placement, effort level, points breakdown
- Event content populated — howToPerform + rules written for all 94 placeholder events in lib/eventData.ts (pending Tāne's review of flagged events: Toe Lift, Kelly Snatch, Repeat High Jump, Australian Football, Tag, Netball). **Completed:** v0.4.0.0 (2026-07-05)
- July 2026 design review (DR-1..10) — session-end takeover + milestones, PR/new-event/effort toasts, effort-cap + full-house one-time moments, players land on own tab, rank-improvement flash, My 100 dashboard card, next-session countdown, /leaderboard cleanup (avg place migration 20260707, Youth tab removed, Grandmaster tab keys fixed, Felix duplicate merged, copy corrected). **Completed:** v0.4.1.0 (2026-07-07)
- Event roster reconciled to 120 events, 12 per domain — 7 added (Arm Wrestling, Tug of War, Capture the Flag, Kabaddi, Wheelbarrow Push/Pull, Kubb restored), 9 removed, 9 renamed, 5 moved between domains, Leg Extension → Leg Ext Hold (strength → difficulty+time, D1–D7). Domain names/numbers/order deliberately unchanged. Icons 120/120. **Completed:** v0.5.3.0 (2026-08-01)
- Event renames no longer orphan personal-best history — /prs, lib/percentile.ts and My Events all group results by `session_events.event_name`, so every past rename had silently detached its own history. Migration `20260801000000` repoints 24 old names (derived from git history of eventData.ts, not memory), including earlier casualties Handbalance, Rope Climb, Zercher Deadlift, Shot Put and Javelin Throw. `lib/scoring.ts` also matched weight-scored tiers on the name literal and now accepts both spellings. **Completed:** v0.5.3.0 (2026-08-01)
- All migrations applied and verified to prod — `20260713000000`, `20260713000001`, `20260714000000`, `20260801000000`. The ×2 games/points root cause is confirmed dead: `select tgname from pg_trigger` returns only `auto_award_points`, with the orphaned `on_session_end` absent, which also proves `20260713000000` genuinely executed rather than being recorded without effect. That migration rebuilt the 2026 rankings, so session counts and point totals now reflect true values. **Completed:** 2026-08-01
- Corrected the stale "three session-22 migrations are pending" claim in CLAUDE.md and TODOS.md — they had already been applied, and re-running `20260713000001` (a one-time Breath Hold / Duck Walk re-encode) would have corrupted those scores. **Completed:** 2026-08-01

---

## P1 — Do Next

### Check the v0.77 game screen in a real game
Live places in the banner (COLOURS with best and worst event, PLACEMENT since v0.77.1.0), the podium on the Leaderboard tab, bodyweight in the banner, Run game under the clock. Not seen signed in: checked with made-up data only. Watch Vercel function time for `/api/games/[id]/board` in a full game. The Kaiārahi's Score for anyone view (fixed v0.77.0.1) needs a look too: pick a player, check their added events and colours show.

### ~~Apply `20261212235248_close_legacy_definer_holes.sql`~~ DONE 2026-12-13
Applied 13 Dec 2026 after the merge, from a clean `main`, by `db query --linked` plus the ledger row, after an 11-check rehearsal in a rolled-back transaction. Verified live: `anon` and `authenticated` cannot execute `award_session_points(uuid)`, `referrals` has only `referrals_insert_self` for writes and no UPDATE grant, no definer function in `public` is left without a `search_path`, the three triggers present; as `anon` and `authenticated` (rolled back) the old RPCs and a referral for someone else, pre-qualified or to yourself are refused, your own referrer is accepted and an update is refused; a real signed-out API call to the RPC and to PATCH `referrals` gets 401, while `close_expired_sessions` still answers 200.

### Janitor follow-ups (13 Dec 2026)
- ~~**23 React hooks lint errors**~~ DONE v0.75.0.8 (14 Dec 2026): 0 errors. Owed: Tāne's phone check of HOME, My Events, a live game (scoring screen, swaps, bodyweight), a workout, My Koha search and the Kaiārahi panel.
- ~~**`middleware.ts` is deprecated in Next 16 in favour of `proxy.ts`.**~~ DONE v0.75.0.7: renamed to `proxy.ts`, code unchanged, now on the Node.js runtime.
- **The Next.js "agent rules" block** that `next dev` writes into `AGENTS.md`: commit it or leave it uncommitted (owner's call).
- **Public reads to decide on:** `sessions.session_code` and `results.notes` are readable signed out; `get_vote_details` shows signed-out visitors who voted for what.

### ~~Apply `20261124223426_timesheets.sql` after v0.71.0.0 deploys~~ DONE 2026-11-26
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.71.0.0; the check block passed. Verified live: RLS on, no INSERT or UPDATE for `authenticated` on `timesheet_lines`, the trigger `session_timesheet_lines` present, `anon` refused `timesheet_period`, a plain player reads no lines. Rehearsed 25 Nov 2026, 23 checks.

### ~~Apply `20261125231115_former_players.sql` after v0.74.0.0 deploys~~ DONE 2026-11-26
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.74.0.0, and every check below passed live (rolled back).
From a clean `main` checkout by `db query --linked` plus the ledger row. Verify: RLS on both tables with one SELECT policy each, no INSERT for `authenticated`, `anon` cannot read, `players_parent_id_fkey` points at `players`, and as `authenticated` (rolled back) erasing a parent with children deletes the sign-in, keeps results, writes a band per game-day and keeps vote answers with no player. Rehearsed 26 Nov 2026 (rolled back).

### ~~Apply `20261125225819_programme_wellbeing.sql` after v0.73.0.0 deploys~~ DONE 2026-11-26
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.73.0.0. Verified: SECURITY DEFINER with `search_path=public`, a head gets a row, a plain player refused (42501), `anon` cannot execute.

### Timesheets: the pay block per funded game
`weekly_games.paid_block_minutes` is set per funded game (30 to 600). Tāne to choose the size before the first funded game; until a game has one it makes no lines. Before 8 Feb 2027 lines fall in fortnights counted back from it.

### ~~Apply `20261123234843_find_a_game.sql` after v0.69.0.0 deploys~~ DONE 2026-11-24
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.69.0.0; the check block passed. Verified live: `anon` policies are listed-only; a real logged-out API call returned the 3 listed HQ games; rolled back with an unlisted test game, `anon` saw neither it nor its notice and was refused `game_leads` (42501); a plain player got leads for listed games only, a Kaiwhakawā for all. Still to do: open allsport.nz/schedule signed in on a phone. Original note: From `main`, `db query --linked -f` plus the ledger row. Ends with a check block: no `anon` SELECT policy of `true` left on `weekly_games` or `game_notices`, and `anon` cannot execute `game_leads`.

Rehearsed 24 Nov 2026 in a rolled-back transaction, with an unlisted test game added (7 checks): `anon` read the 3 listed HQ games and not the unlisted one or its notice, and was refused `game_leads` (42501); a plain player read all 4 and got leads for the 3 listed (none set, since HQ has no regular); a Kaiwhakawā got all 4. Verify the same after applying, then open allsport.nz/schedule logged out and signed in.

### Unlisted games: signed-in reads
Since v0.69.0.0 a logged-out visitor reads listed games only, but any signed-in player still reads every weekly game, unlisted school games included (HOME filters them, the API does not). Narrow `weekly_games_read` for `authenticated` to listed, or a Kaiārahi, or a household registered to it, or a player in a session of it (the walk-up offer reads a game by id), and check HOME, the walk-up offer, New Game and `/judge` still work.

### Structured data still names the fixed times
`lib/structuredData.ts` builds the homepage's opening hours from `SLOTS` in `lib/schedule.ts` (Tue/Thu 4:30pm, Sat 9am). It is rendered on the server and cached, so it cannot read the games per visit. Move it to the listed HQ games at build time, or drop the opening hours, once games change often.


### ~~Apply `20261123230958_signup_survey.sql` after v0.68.0.0 deploys (then the lists, below)~~ DONE 2026-11-24
**Done:** both migrations applied from a clean `main` checkout once allsport.nz served v0.68.0.0, by `db query --linked` plus the ledger rows; both check blocks passed. Verified live (13 checks): RLS on, no client writes, `anon` cannot read the profile or write one, erasure deletes the profile and passes the results guard, `survey_allowed` in the insert policy, programme trigger present, `anon` reads 319 suburbs and 293 schools; as `authenticated` (rolled back) a plain player saved and read only their own profile, was refused another's (42501), and a junior's check-in without consent was refused (42501). Still to do: sign up on a phone and answer the HOME card. Original note:
From `main`, `db query --linked -f` plus the ledger row. Ends with a check block: RLS on, no client writes to `player_profile_private`, `anon` cannot write a profile, erasure deletes the profile.

Rehearsed 24 Nov 2026 in a rolled-back transaction, 17 checks passing:
- **Plain player:** saves ethnicity ("Prefer not to say" stands alone), suburb, disability and active-before; a second active-before does not overwrite the first. Sees no one else's profile. Refused for another player and a direct insert (42501), and an empty ethnicity (22023). An adult check-in saves, and a programme the client sends is replaced by the server's.
- **Parent of a junior:** the junior's check-in is refused until consent (42501), saved after; school "none" clears the school id.
- **Stranger:** cannot answer consent for a junior (42501).
- **Kaiwhakawā:** reads every profile. **`anon`:** reads the lists, refused the profile.
- **Erasure:** removes the profile, and no longer fails on results in finished games.

Verify after applying: as above, plus erase a test account as `authenticated` in a rolled-back transaction.

### ~~Apply `20261123232725_reference_lists.sql` straight after the sign-up survey migration~~ DONE 2026-11-24 (with the one above)
The suburb and school lists: 318 Canterbury SA2 areas with their NZDep2023 decile and 293 open Canterbury schools. Generated by `scripts/build-reference-lists.mjs` from the Otago NZDep2023 SA2 and SA1-with-higher-geographies files (joined in a browser, since otago.ac.nz blocks scripts behind Cloudflare) and the Ministry of Education Schools Directory CSV of 24 Nov 2026. Rehearsed with the schema migration, rolled back: `anon` reads 319 suburbs (deciles 1 to 10, plus "Somewhere else") and 293 schools; a player saves a listed suburb and school; an unknown school id is refused (23503). Re-run the script yearly to pick up new schools; it never deletes a row.

### A parent changes a junior's consent
`set_junior_consent` accepts a change, but no screen offers one after the first answer; /privacy says to email. Add the two answers to the child's profile.


### ~~Apply `20261123214052_bookings.sql` after v0.67.0.0 deploys~~ DONE 2026-11-24
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.67.0.0; the check block passed. Verified: `game_bookings` RLS on, `authenticated` cannot INSERT into it or into `weekly_game_absences`, `anon` refused the counts (42501); as `authenticated` a plain player got counts for all three HQ games and a direct insert was refused (42501). Still to do: answer Coming on a phone and see the name on the game screen. Original note: from `main`, `db query --linked -f` plus the ledger row. Ends with a check block: RLS on, no writes or `anon` reads open, `anon` cannot read counts, every future away date copied.

Rehearsed 24 Nov 2026 in a rolled-back transaction, 15 checks passing:
- **Plain player:** answers Yes, changes it to No, and takes it back. Sees only their own row and the counts. Refused for another player (42501), for a day the game is not on, a past date, and an answer other than yes or no (22023). A direct insert is refused (42501).
- **Kaimahi not leading:** sees only their own answer.
- **Kaiwhakawā:** sees every answer.
- **`anon`:** refused the counts and the table (42501).

Verify after applying: `game_bookings` RLS on; `authenticated` cannot INSERT into it or into `weekly_game_absences`; `anon` cannot execute `booking_counts`. Then on a phone: answer Coming on HOME, see the count move, and see the name on the game screen's Kaiārahi tab.

### Push and email for bookings (step 8, part 2)
Once `claude/weekly-games-push-email` lands with its keys: send "Coming tomorrow?" at 4pm the day before (none 9pm to 7am), stop reminders after a No, send parents' questions by email by default, signed email links for parents with no account (one child, one date, expiring at the start), and send "Still on?" two hours out. Rules already in `lib/bookings.ts` (`ASK_HOUR`, `askOpen`, `fewComingPrompt`).


### ~~Apply `20261123202226_roster_and_cover.sql` after v0.65.0.0 deploys~~ DONE 2026-11-24
**Done:** applied from a clean `main` checkout once allsport.nz served the roster code, ledger row written, verified (RLS on, no write policy, reason column and trigger present, plain player 0 rows and refused, `anon` refused). **Still to do:** set a regular for each HQ game in the panel. Original note: from `main`, `db query --linked -f` plus the ledger row. Ends with a check block (RLS on, no write policy on `game_roster`, `anon` cannot claim, every definer function pins `search_path`). Rehearsed 24 Nov 2026 in a rolled-back transaction, 40 checks passing:
- **Kaiwhakawā:** sets regulars; can't make a Kaiako the regular of a funded game (22023); rosters a date and claims a cover; can't cancel a game once it has started that day (22023).
- **Kaimahi:** as regular, starts the game, asks for cover, cancels with a reason. Refused a cancel with no reason and an Other with no note (23514). Can't undo someone else's claim, roster a date, or write the roster directly (42501).
- **Kaiako:** can't claim or start a funded game or post its notices. Makes a community game, hands it on, and then no longer starts it.
- **Plain player:** sees no roster or directory.
- **`anon`:** can't claim or read the roster.

Verify after applying: `game_roster` RLS on, `game_notices.reason` present, as `authenticated` a plain player reads 0 roster rows, `anon` cannot execute `claim_cover`. Then set a regular for each HQ game in the panel (until then only a Kaiwhakawā can start them, as now).

### ~~Apply `20261123205536_two_adults.sql` after v0.66.0.0 deploys~~ DONE 2026-11-24
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served v0.66.0.0; the check block passed. Verified: `session_zzz_adults_guard` and `kaiarahi_age_guard` present, `game_roster.helper_adult` present, `authenticated` cannot execute `age_today` or `second_is_adult`, `anon` cannot execute `set_second_adult`; as `authenticated` the head gets no blocker on the HQ game, and a plain player calling `age_today` is refused (42501). Still to do: turn on "Needs two adults" for the Burnside game when it is made. Original note: from `main`, `db query --linked -f` plus the ledger row. Ends with a check block: ages not executable by players, no current Kaiārahi under 16, start trigger present.

Rehearsed 24 Nov 2026 in a rolled-back transaction, 23 checks passing:
- **Two-adult game:** refused with no second (23514). A Kaiako recorded a teacher and then started it, and couldn't be their own second (22023).
- **Under-18 Kaiako:** refused alone, and with an unconfirmed helper. Started once an adult Kaiārahi was the second.
- **Kaiwhakawā:** also held by the two-adult rule; can't grant a 15-year-old, or make a 17-year-old Kaimahi (23514).
- **Privacy:** players can't run `age_today` or `second_is_adult`.
- **`anon`:** refused everything.

Verify after applying: the trigger `session_zzz_adults_guard` exists, `authenticated` cannot execute `age_today`, `anon` cannot execute `set_second_adult`. Then turn on "Needs two adults" for the Burnside game when it is made.

### ~~Apply `20261123035106_games_and_programmes.sql` after v0.63.0.0 deploys~~ DONE 2026-11-24
**Done:** applied from a clean `main` checkout by `db query --linked` plus the ledger row once allsport.nz served the new New Game. Verified: 0 sessions without a game, NOT NULL, 81 back-fill rows with RLS on, `judge_id` FK set-null; head can start the HQ game, a plain player cannot and cannot add a site; `anon` refused `programmes` and `can_start_game` (42501). Still to do: pin HQ from a map link in the panel, and try a pop-up on a phone. Original note: from `main`, `db query --linked -f` plus the ledger row. One transaction ending in a check block. Rehearsed 23 Nov 2026 in a rolled-back transaction: 81 sessions back-filled (59 to an HQ weekly game, 22 to inactive unlisted past one-offs at HQ), sessions and results hashes unchanged; a head made a programme and a funded game and started it; a session with no game was refused; a Kaimahi (no checks recorded) made a pop-up, started it and posted a notice on it, and was refused starting or cancelling the HQ game and making a funded game (42501); a plain player could not add a site. Verify after applying: `sessions.weekly_game_id` has no nulls and is NOT NULL, `sessions_game_backfill_20261123` has RLS on and 81 rows, `programmes` reads 0 rows as a plain `authenticated` player, and `anon` cannot execute `can_start_game`. Then check New Game on a phone: the HQ game is pre-picked, and a pop-up adds a site and starts.

### ~~Apply `20261123024501_kaiarahi_levels.sql` after v0.61.0.0 deploys~~ DONE 2026-11-23
**Done:** applied by `db query --linked` plus the ledger row; one head row, no policy reads `players.role`, `anon` cannot execute `grant_kaiarahi`. Original note: from `main`, `db query --linked -f` plus the ledger row. It is one transaction and ends with a check that no policy or function still reads `players.role`. Rehearsed 23 Nov 2026 in a rolled-back transaction: the head kept every power and could not suspend the last head; a staff member started a game (judge_id stamped), added an event, scored another player, weighed them in, ended their own game, saw only their own players row, and was refused voiding, another's game, and granting; a plain player could not start a game or weigh anyone. Verify after applying: one `head` row for the existing judge, `is_judge()` true for them as `authenticated`, and `anon` cannot execute `grant_kaiarahi`.


### ~~Apply `20261118010039_weekly_games.sql` after v0.54.0.0 deploys~~ DONE
**Done:** ledger row present and three weekly games live (checked 23 Nov 2026). Original note: from `main`, `db query --linked -f` plus the ledger row. Verify: five tables with RLS on, three weekly games seeded, `sessions.weekly_game_id` present; as `anon` the sites, games and notices read and no write works; as `authenticated` (rolled back) a player can join and leave their own weekly game but not another player's, cannot read another player's registration, and cannot post a notice; a kaiwhakawā can.

### Weekly games phase 2: web push and email (Tāne, 18 Nov 2026)
Every `game_notices` row goes to the weekly game's registered players who are not away that date. Web push (service worker, app manifest, VAPID keys, a `push_subscriptions` table) with email as the fallback for players without push (Resend free tier). Needs a second server route, so `__tests__/autoConferral.test.ts`'s service-key rule changes. iPhones only get push after Add to Home Screen; HOME should say so. Update the privacy page.

### Weekly games phase 3: attendance and more than one game at once
**Superseded by `MULTI_LOCATION_PLAN.md`** (agreed with Tāne 23 Nov 2026): Kaiārahi levels, programmes, roster, bookings, funder data and Find a game. The notes below are folded into its build order.
Count who played against who registered (`sessions.weekly_game_id`), per site and slot. Two sites can run at the same time in 2027, but New Game refuses a second active game, HOME and the top bar read ONE active session (`maybeSingle`), and `/schedule` and `lib/schedule.ts` still carry the fixed times. All need to go per site before a second site plays at the same time as HQ. Optional: pre-fill the kaiwhakawā's game list from the registered players.

### ~~Apply `20261014222805_stamina_arm_events.sql` after v0.36.0.0 deploys~~ DONE 2026-10-15
**Done:** pushed by `supabase db push` from a clean worktree on `main` after allsport.nz served the new events. Verified: 148 rows in `event_domains`, 18 in Stamina, the four slugs present, ledger row written; as `authenticated`, in a rolled-back transaction, a Strict Curl workout entry was accepted. Still to do: hard-refresh kaiwhakawā devices.

**What:** From a clean worktree on `main`, `supabase db push`. Verify: 148 rows in `event_domains`, 18 in domain 5, the four new slugs present. As `authenticated`, in a rolled-back transaction, a workout entry for `strict-curl` is accepted. Then hard-refresh kaiwhakawā devices.
**Why:** `event_domains` is the write gate for workout entries and the evidence check in `confer_grade`, so until it runs the four new events can be drawn at a game but not logged or added on top, and no Stamina colour can cite them.

### Review the drafts for the four Stamina arm events added 15 Oct 2026
**What:** Skullcrusher, Strict Curl, OH Tricep Extension and Overhead Raise standards in `GRADING_STANDARDS_REVIEW.md`, marked UNREVIEWED (bodyweight shares, men and women split, women about two thirds of the men's loads). Re-run `node scripts/apply-standards-sheet.mjs` after editing. (Their icons shipped in v0.47.0.1.)

### Recheck the Kelly Snatch standards for the barbell lift
**What:** Kelly Snatch is the barbell snatched up behind the back and caught hips high, head low (wording fixed in v0.47.0.1, Tāne 9 Nov 2026). Its colour list (0.005 to 0.6 x bodyweight in `GRADING_STANDARDS_REVIEW.md`) was set for a one-arm dumbbell snatch (`scripts/gen-standards-sheet.mjs`: "one arm, about 0.4 times a bench press"). Tāne to decide whether the numbers suit the two-hand barbell lift; any change goes through the sheet, `apply-standards-sheet.mjs`, and a `GRADING_RULES_VERSION` bump.

- **Colours per calendar year: the December notice and the 1 January check.** Built in v0.35.0.0; both migrations (`20261012230318`, `20261012231444`) applied and verified 13 Oct 2026. Left: a WhatsApp notice to players in December that colours start again on 1 January, and one real account checked on HOME and /leaderboard in the first week of January (HOME on Mā with a "2026: …" line, a 2026 tab on the board, a 31 December game typed in late still conferring its 2026 colour).

### ~~Apply `20261005222950_roster_144.sql` after v0.30.0.0 deploys, and AFTER the two 5 Oct migrations~~ DONE 2026-10-06
**Done:** applied with the two 5 Oct migrations, in order, each in one transaction with its ledger row (`supabase db query --linked -f`), from a clean worktree on main. Verified: 144 rows in `event_domains` (16/13/15/15/14/15/15/14/13/14), Wrestling in 3, Australian Football in 4, L-Sit renamed, Cornhole's 4 games at 30000+ on Game, 7 Triple Jump results back, Steinborn and the four new contests in the functions. As `authenticated`, in a rolled-back transaction: a Swim entry was accepted, a home Mas Wrestling win refused, Steinborn 100kg × 5 stored as 112.5. Season board republished (28 players). Still to do: hard-refresh kaiwhakawā devices.

**What:** One `supabase db push` from a clean worktree on `main` applies `20261005012108`, `20261005032653` and `20261005222950` in order (checked 6 Oct 2026: none of the three was live; production's newest was `20260930222237`). Then hard-refresh kaiwhakawā devices and run `scripts/refresh-leaderboard-scores.ts --apply`.
**Why:** `event_domains` is the write gate for workout entries, so until it runs the 16 new events can be drawn but not added on top of a game or logged. The migration also moves Cornhole's four old games onto its Game level, puts Steinborn on the lift list and adds the four new pure contests to the two functions that list them.

### Review the drafts for the 16 events added 6 Oct 2026
**What:** Levels (Clap Pushups, Diving, Poi, Water Polo, Cornhole, Airsoft) in `EVENT_DIFFICULTY_REVIEW.md`, and every new event's colour standards in `GRADING_STANDARDS_REVIEW.md`, all marked UNREVIEWED. Re-run both apply scripts after editing.
**Also:** every roster event now has an icon (23 added 12 Oct 2026; 400m/800m Sprint borrow `400m-race.png`). The Glute Thrust EVENT and the Glute Thrust LEVEL of Hamstring Curl share a name on purpose (Tāne, 6 Oct 2026).

### Apply `20261005012108_difficulty_review_oct.sql` then `20261005032653_rename_l_sit.sql` straight after v0.28.1.0 deploys
**What:** deploy the code first, then `supabase db push` from a clean `main` checkout (it applies both, in timestamp order) with no game or workout running, then `node --import ./scripts/ts-loader.mjs scripts/refresh-leaderboard-scores.ts --apply`, then hard-refresh every kaiwhakawā device. Verify by object: `event_domains` holds 128 rows; `guard_workout_entries_write` and `record_entry_match` list fourteen pure-contest slugs; `enforce_lift_estimate` refuses a Tibialis Curl that names a level; `enforce_relevelled_ladders` lists the 30 guarded ladders.
**Why it matters:** the migration was written without database access, so it quotes no row counts. It was run on a scratch Postgres 16 in the state `20260930011149` leaves production in, with a fixture covering every conversion: its output matched what the app writes, the Stamina roster's rows were untouched, and the redefined guard refused every old-bundle shape. Read the closing NOTICE at apply time. Its assertions abort the whole file if anything is left in an old shape.
**Noticed:** v0.28.0.0

### Review the standards redrafted for the 5 Oct 2026 difficulty review
**What:** every event whose ladder or format changed has new standards in `GRADING_STANDARDS_REVIEW.md`, marked UNREVIEWED. Read hardest: the carries (absolute kilos, split men and women, a colour needs the load AND the distance), Javelin and Shotput (one implement, twelve distances), and the distance efforts (Kahurangi and up are the old 1000m-rung times; the five below are spaced from Kahurangi by rule).
**Noticed:** v0.28.0.0

### Loose ends from the 5 Oct 2026 difficulty review
- ~~**The sheet was edited from an older copy.** It asked for a Floor Tuck Hold on L-Sit Hold; that ladder is now Compression (v0.27.0.0).~~ Settled 5 Oct 2026: Tāne kept the Compression ladder and renamed the event back to **L-Sit** (v0.28.1.0, `20261005032653`).
- ~~**Repeat Vault's rules still described two-foot jumps.**~~ Done v0.28.2.0: 10 vaults, at least one hand on the bar, any vault style (Tāne, 5 Oct 2026). Its 30-second colours were drafted for a kaiwhakawā-set rep count; check them against 10.
- **A carry ranks heaviest first, whatever the distance,** as the sheet says. 61kg carried 2m outranks 60kg carried 200m in a game. Colours are safe (each asks for a distance too).
- **Thirteen more events are win/draw/loss only,** so they can no longer be scored in a personal workout or training session (the same as Wrestling always was).
- **Climbing's hang rungs (D1–D3) are on a faster-wins ladder.** Unchanged by this review, but the renames made it visible.
- Review items 12 (Table Tennis), 13 (Bowling and Kubb distances) and 15 (Chinups replacement rungs) are still unanswered on the sheet.
**Noticed:** v0.28.0.0

### ~~Apply `20260930011149_stamina_roster.sql` straight after v0.27.0.0 deploys~~ DONE 2026-10-05
Applied and verified by object (see docs/PROJECT_HISTORY.md), with its ledger row in the same transaction. 26 rows shifted, 0 archived, every tiered row on its level. Leaderboard refreshed: 27 written, 0 failed. **Still to do by hand:** hard-refresh every kaiwhakawā device.

### Review the drafted Stamina roster standards and Reverse Maltese levels
**What:** Back Extension, Hollow Hold, Reverse Maltese, L-Sit (was Compression), both wrist stretches and the top three Pushups colours are Claude's drafts in `GRADING_STANDARDS_REVIEW.md`. Reverse Maltese's levels have no judge details yet.
**Noticed:** v0.27.0.0

### ~~Apply `20260928201510_estimated_one_rep_max.sql` straight after v0.24.0.0 deploys~~ DONE 2026-09-30
Applied and verified by object (see CLAUDE.md), with `20260928015753` (never applied until now) just before it. Leaderboard refreshed: 27 written, 0 failed. **Still to do by hand:** hard-refresh every kaiwhakawā device.

### Review the drafted Toe Lift and Tibialis Curl standards
**What:** both ladders are Claude's draft in `GRADING_STANDARDS_REVIEW.md` (Toe Lift: bodyweight holds, then 1.25–15kg for 30s; Tib Curl: 20/40 reps at bodyweight up to 35 reps at 20kg in 2 minutes). Hold colours are strict about time: 15kg for 29s misses every 30-second colour.
**Noticed:** v0.24.0.0

### ~~Switch on the season leaderboard (v0.20.0.0)~~ DONE 2026-09-26
Migration applied and verified, backfill written (27 players). The Game-rung
floor (win 6, draw 5, loss 4) was confirmed by Tāne 2026-09-28. (Loco Chocko's
"4 points from 5 games" is gone under place scoring: 493 from 5.)

### Switch on auto-conferral (v0.16.0.0) — in this order
**What:** four migrations, a one-off history replay, then the service key.
**Order matters.** The route confers the moment Vercel has the key, and the replay skips anyone already holding a colour, so the key goes to Vercel LAST:
1. Deploy v0.16.0.0 (the code is safe without the key: the route answers 503 and manual Confirm still works).
2. `supabase db push` from a clean worktree on `main`. All four sort after `20260920220344`, so no `--include-all`. Pre-flight in `20260921232726`'s header: zero `workout_entries` with a slug off the roster.
3. `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` only. Dry-run `scripts/replay-colours.ts`, read it, then `--apply`.
4. Add the key to Vercel and redeploy.
**Verify by object:** `grades_need_recheck` SECURITY DEFINER with `search_path=public` and no anon; `guard_players_grading_identity` and `pin_bodyweight_band_first` NOT definer; the stamp, pin, identity and watermark triggers in `pg_trigger`; `delete_my_account`'s `prosrc` contains `bodyweight_band_first = NULL`; `grade_awards.conferred_by` nullable; `grade_withdrawals` 401 as anon.
**Then prove the two things the review nearly broke:** as a player with past games, set a band on /profile (it must save); and run a self-service erasure on a test account (it must complete).
**Noticed:** v0.16.0.0

### ~~Apply `20260920220344_roster_update_128.sql` straight after v0.15.0.0 deploys~~ DONE 2026-09-22
**Done:** applied after v0.15.0.0 was confirmed live with nothing running, verified by object (128 rows, counts correct, Climbing in domain 8, no retired names or slugs anywhere, no orphaned aliases) and recorded in the ledger. **Still to do by hand:** hard-refresh every kaiwhakawā device.

**What:** re-seeds `event_domains` to 128, repoints seven 'Weighted Carry' draws (name AND slug) in `session_events`, repoints four `activity_aliases`, and asserts nothing still stores a retired slug.
**Order:** code first, then this, with no game or workout running. Until it runs, logging a new or renamed event fails with 22023 and `confer_grade` refuses colours citing them, so release no colours in the gap. Afterwards hard-refresh every kaiwhakawā device.
**Verify by object:** `event_domains` holds 128 rows at 14/12/12/12/13/12/16/13/12/12 with `rope-climb` in domain 8; zero `session_events` rows on the old names or slugs; `activity_aliases` 'farmer carry' points at `farmer-carry`.
**Dry run:** passed against production 2026-09-21 in a rolled-back transaction, with negative controls raising and production unchanged afterwards.
**Noticed:** v0.15.0.0

### Confirm the first real game that uses swaps or a personal game
**What:** every part of the customisation work is live and verified at the object level, but **no player has used any of it yet**. Baseline at apply time (2026-09-20): 1 workout, 1 entry, 0 game-linked workouts, 0 personal games, 0 matches.
**Verify after the next game:** a swap writes ONE workout with `session_id` set and its entries read as `game` evidence, not solo; a personal game writes `planned_events` and a `finished_at` on Finish, and an empty one is deleted; a swapped game with an opponent picked writes a `matches` row carrying `workout_entry_id` and `event_name`; and the closing game still writes placements with NULL-point summary rows.
**Why it matters:** these are the first writes through three new guards. A guard that refuses a legitimate write looks identical to a player deciding not to bother.
**Noticed:** applied 2026-09-20


### Confirm the first real game after `20260918021529` (applied 2026-09-18)
**What:** applied and verified; see CLAUDE.md "Points retired server-side". One thing no dry run can prove: a real game closing under it.
**Verify after:** `pg_proc` shows no `points_earned` in `award_session_points`, `session_void_recorded` exists, `trg_update_average_placement` is gone, `leaderboard_page` as anon has no `rankings` key, and the first real game after it closes with placements and NULL-point summary rows.
**Later (the "B" of the grill's Q2):** once a season passes with nobody missing them, archive and drop `rankings`, `player_totals`, `colour_ladder`, the point columns and the two uncalled old-ladder functions.


### Settle which migration file owns prod's `20260821000000` row
**What:** two different files were written under version `20260821000000` — `leaderboard_rpc` (v0.5.11.0) and `privacy_tidyup` (v0.5.10.0). Only one row can exist per version, but the objects from BOTH exist in production, so one of them was applied by a route other than `db push`. `privacy_tidyup` has since been renumbered to `20260822000000`; `leaderboard_rpc` keeps `20260821000000`. Confirm the ledger row actually corresponds to `leaderboard_rpc`, and that `20260822000000` has since been applied and recorded.
**Why it matters:** nothing is broken today — `leaderboard_page`, `stats_bundle` and `delete_my_account` all exist and are verified. The risk is a `supabase db reset` or any rebuild-from-migrations, where the recorded history would replay something different from what actually shaped production.
**Why it went unnoticed:** the CLI keys on the 14-digit prefix ALONE, so a collision is applied silently as a skip and `db push` reports success. `migration list` then reads as complete from either side. This is the third collision in two weeks — the other two were `20260816000000` (caught pre-push) and `privacy_tidyup` vs `pin_wellbeing_search_path` (main renumbered the latter to `...0002`).
**Guard that would have caught all three:** `ls supabase/migrations | cut -c1-14 | sort | uniq -d` before pushing any branch that has been open while something else merged. Now written into CLAUDE.md.
**Noticed:** /ship v0.5.11.0, 2026-08-22
**Effort:** S (one query, then a `migration list`)

### Reconcile the two branches that still carry their own players_public
**What:** `players_public` was built three times, from three worktrees, and twice applied straight to production without going through `supabase/migrations`. Two of those branches are still unmerged and each still carries its own view definition AND its own `is_judge()`: `frontend-keys-server-proxy-bd20f8` (its `20260819000000` age-NZ fix has since been merged to main, so its untracked copy should be deleted) and `epic-cohen-4e2392` / `claude/user-data-privacy-audit` (a variant with `city` and `region`). Merging either as-written collides again.
**What it cost, concretely:** the view's shape changed under the deployed client twice in three days. Each time three queries started returning `42703` in production — the live session's player-info map, the kaiwhakawā roster, and the game report — so the in-game leaderboard listed nobody and the game report showed no names. It also, once, blocked `supabase db push` entirely: production's migration history held a version with no file in the repo, so the PII lockdown could not be applied until that file was committed.
**Now settled, don't undo it:** `20260816000000` is the single definition of the view and uses DROP + CREATE, so it lands whatever shape it finds. `20260813000002` is a deliberate no-op that explains why. `CREATE OR REPLACE VIEW` can only APPEND a column — it cannot rename, reorder, retype or remove one, and it aborts the whole push if you try.
**The actual lesson:** a database object created outside `supabase/migrations/` is invisible to every other branch, and a migration applied from an unmerged branch blocks everyone else's `db push` until its file is committed. Apply migrations from `main` only.
**Still true as of 2026-08-21:** both worktrees still hold three migration files each covering the same ground. Nothing has been reconciled; the incidents stopped because `main` is now correct, not because the collision was resolved.
**Noticed:** v0.5.6.1 hotfix, 2026-08-19; re-checked 2026-08-21
**Effort:** M (mostly a coordination call, not code)

### Confirm no-store actually reaches a real auth-cookie response
**What:** sign in with Google in an incognito window with DevTools → Network open, find the `/auth/callback` 307, and check its Response Headers say `cache-control: private, no-cache, no-store, must-revalidate, max-age=0`.
**Why it matters:** this is the one change in v0.5.5.0 never demonstrated end-to-end. It was the most serious finding of the pass — prod was serving the session-setting redirect as `cache-control: public`, which lets a shared cache store one player's session token. The fix (forwarding the second `headers` argument of `@supabase/ssr`'s `setAll`) rests on code reading and the library contract, not a production measurement.
**Why curl can't settle it:** `curl -sSI https://allsport.nz/auth/callback` returns `cache-control: public`, and that is CORRECT, not a regression. With no `?code=` param the route skips the whole Supabase block, sets no cookies, and just redirects to `/login?error=auth` — there is no session token in that response to protect. Only a real OAuth code exchange exercises the fixed path. Don't mistake that curl output for a failure.
**Noticed:** /ship v0.5.5.0 follow-up, 2026-08-13
**Effort:** S (one sign-in with DevTools open)

### Consider moving Supabase auth off document.cookie so httpOnly becomes possible
**What:** the session cookie is deliberately NOT `httpOnly`, because `@supabase/ssr`'s browser client reads the token out of `document.cookie` and every client component in the app uses it. Setting the flag today signs everybody out. Making it possible means reading auth server-side and passing the session down, rather than a config tweak.
**Why it matters:** it is the one remaining gap in the cookie hardening from v0.5.5.0. Without httpOnly, any successful script injection can read the session token. Current mitigations are that there is no `dangerouslySetInnerHTML` anywhere and the CSP `connect-src` gives an attacker nowhere to send it, but neither is as strong as the flag.
**Noticed:** /ship v0.5.5.0, 2026-08-13
**Effort:** L (architectural — affects every client component that calls supabase)

### Draw the twelve taniwha — 1 of 12 done
**Done:** Te Taniwha ō te Whānau, all eleven pieces, in `public/taniwha/whanau/`. Registration verified clean — same 1000×1000 canvas, real alpha, no drift across the eleven frames. The method works.
**Three pieces of it need redrawing** (committed as-is so the pipeline was proven end to end): `hands.png` is a solid disc rather than the many-hands implement; `tikitiki` is 104×59 on a 1000px canvas, which is a 2px smudge at the size the leaderboard renders — for what is four months of a player's work; and `arero` is 0.16% coverage and 44% semi-transparent, so the wero fades rather than reads.
**Lesson for the other eleven:** draw the small pieces much LARGER on the canvas. A piece scales with the whole square, so anything under about 150px across vanishes at 24px.
**Check each one before drawing the next:** `node scripts/check-taniwha-art.mjs <slug>` then open `public/taniwha/_preview.html`.
**What remains:** eleven creatures — one per domain, plus Te Kāhui — each drawn ONCE and sliced into eleven layers: Pane, Tinana, Hiku, Ringa mauī, Ringa matau, Waewae mauī, Waewae matau, Parirau, Arero, the implement, Tikitiki.
**Spec:** transparent PNG, solid silhouette, 1000×1000, same as `public/event-icons/`. Path `public/taniwha/{taniwha-slug}/{part-slug}.png` — **the folder must be the slug**, lowercase and no macrons; a folder named "Te Taniwha o te Whānau" resolves to nothing and the card draws blank, silently.
**The one constraint that cannot be fixed later:** all ten parts of a taniwha must be exported on the SAME canvas with the SAME registration, or they will not layer. A filename that is not the exact slug falls back silently, exactly as event icons do.
**Why it matters:** the taniwha card currently draws a progress bar and a name. The creature assembling part by part IS the feature; without the art a player sees a counter.
**Supersedes** the old "export the two colour emblem PNGs" item — that ladder is retired and `emblemSrc` is deleted, so those two assets are no longer wanted.
**Noticed:** /ship v0.6.0.0, 2026-08-25; first one landed v0.6.1.0, 2026-08-26
**Effort:** M (art, no code) — about 11/12 remaining
**Draw them in the order players will actually meet them** (design review, 2026-08-28): the
domains real players are closest to crowning are the ones they will switch to — Coordination,
Calisthenics and Maximal Strength are already at 9–11 of 12 wins for Tāne, and RGFell holds one
— so `ruruku`, `kaha-tinana` and `kaha` cover most plausible switches for the next few months.
**Less urgent since session 35, but not less wanted.** An undrawn taniwha no longer falls back
to filler geometry; it borrows Whānau's eleven pieces, inked in its own colour, so it reads as
a real creature at every size. What it does NOT get is its own identity: eleven of the twelve
currently share one silhouette and differ only in colour, and the borrowed piece ten is Whānau's
hands rather than the barbell or bow that taniwha is supposed to carry. The filler geometry is
now only reachable if Whānau's own art goes missing, and for Te Kāhui, which never borrows.

### Component-test infrastructure — supabase mocking strategy
**What is now done:** `npm install` (v0.6.0.1) finally installed `@testing-library/react` and `jsdom`, which were declared but missing — the component test had been permanently red and React components had zero coverage. `__tests__/taniwhaComponents.test.tsx` now covers `TaniwhaAlertBanner` and `TaniwhaWatchlist` with 15 tests.
**What is still untestable:** anything that fetches — the dashboard taniwha card and its choose/switch picker, the profile badge, the leaderboard column, `/prs`, the session-end takeover. All need a decision on how to mock `supabase-browser` before they can be tested at all. This is a project-wide gap that predates the taniwha work by the whole life of the repo.
**Half of this is now settled (v0.6.3.0).** `__tests__/navbarAuthGate.test.tsx` proves the `vi.mock('@/lib/supabase-browser')` route for the AUTH surface — it mocks `createClient` to return a fake `auth` with `getSession`/`onAuthStateChange`, and drives the whole cookie-gate contract off it, including the post-login `router.push` case and a failed code-split chunk. Copy that file's mock block as the starting point.
**The RPC surface is now settled too (session 35).** `TaniwhaPicker` is covered in `__tests__/taniwhaComponents.test.tsx` with the same `vi.mock('@/lib/supabase-browser')` route, mocking `rpc` alone — which is enough because the picker takes its data as props and only WRITES through Supabase. Four tests, including the two that pin the whānau one-way-door fix. So the previously "sharpest reason to do it" — the choose/switch flow writing permanent, never-revoked progression untested — is closed.
**What that leaves:** the chainable query-builder fake for `.from().select().eq()`, which is what components that READ need — the dashboard card's `loadTaniwhaState`, `/prs` and the session-end takeover. Neither the auth mock nor the rpc mock helps them.
**Suggested for the rest:** extend the mock with a small chainable query-builder fake, or MSW at the PostgREST layer.
**Noticed:** v0.5.4.0 coverage gate; half-closed v0.6.0.1
**Effort:** M

### Drop the Leg Extension archive table once settled
**What:** `results_leg_extension_archive_20260801` holds the 17 result rows deleted when Leg Extension became Leg Ext Hold (a `strength` raw_score can't be decoded as a `difficulty+time` hold). Verified locked down: it returns HTTP 401 / `42501 insufficient_privilege` through PostgREST, so RLS is on and no policy exposes it. Drop it once the Leg Ext Hold call is settled and you're sure nobody wants those weights back.
**Also:** three `session_events` rows still read "Leg Extension" — deliberately not renamed, since repointing a name onto rows that were about to be deleted would only re-link undecodable data. Those historical sessions show that event with no scores. Rename them to "Leg Ext Hold" only if you'd rather the display match the current roster; "Leg Extension" is the more truthful label for what was actually performed.
**Noticed:** /ship follow-up, 2026-08-01
**Effort:** XS

### Referral system — /join/[code] landing page
**The DB half is already BUILT** — `20260515000002_referral_system.sql` created `referrals`, `players.referral_code` and the qualifying trigger, and `/my-koha` reads them. CLAUDE.md described the whole feature as "Planned" until v0.6.0.0; that was wrong. **Only this page is missing.**
**Why it matters more than it used to:** Te Taniwha ō te Whānau is crowned by one qualified referral, and **nobody in the club has one**. It is currently the hardest crown in the system rather than the first one everybody gets. Making it easy to invite someone is now on the critical path of the grading system, not a growth nice-to-have.
**What:** Public page at `/join/[code]`. Fetches the referrer's display name, shows an AllSport intro block, and a Register CTA that pre-fills the referral code in the registration form.
**Design:** Dark background, rainbow stripe, logo, "You've been invited to AllSport by [name]", brief 3-line sport description, big red Register button.
**Where:** `app/join/[code]/page.tsx`

### Referral system — dashboard "Invite Friends" section
**What:** New section within the dashboard (or a dedicated bento card) showing: player's referral code, one-tap copy link button, count of pending referrals (session_count < 10), count of qualified referrals, and a progress bar toward next Koha tier.
**Where:** `app/dashboard/page.tsx`

### Referral system — /koha referral tier display
**What:** Update /koha page to show both paths (donation + referral) for each Koha tier in a clear two-column format.
**Where:** `app/koha/page.tsx`

### Funding campaign block on /koha
**What:** Add a "Wheels for AllSport" campaign section at the top of /koha. Shows: campaign name, goal ($8,000), hardcoded current amount, progress bar, three milestone markers ($1k first event kit / $3k trailer deposit / $8k full goal), short description of why equipment mobility matters.
**Where:** `app/koha/page.tsx`
**Notes:** Start with a hardcoded `currentAmount` constant. Update it manually or wire to Supabase when multiple campaigns exist.

### Partners page — DB migration
**What:** Create `partners` table (club_name, sport, description, website_url, logo_url, is_active, display_order). Add `partner_id` (uuid → partners, null) to `sessions`.
**Migration file:** `supabase/migrations/20260515_partners.sql`
**RLS:** Public read; judge INSERT/UPDATE.

### Partners page — /supporters page
**What:** New public page at `/supporters`. Two sections: (1) Koha supporters wall — existing supporter names; (2) Partner Clubs — card grid, each card shows club logo, name, sport, short description, website link.
**Where:** `app/supporters/page.tsx`
**Design:** Same dark bento aesthetic. Empty state for Partner Clubs section: "Partnerships coming soon."

### Partners page — partner badge on /schedule
**What:** When a session has a `partner_id` set, show the partner club name/logo as a badge on that session card.
**Where:** `app/schedule/page.tsx`

---

## P2 — Soon

### School term dates for 2029
`TERM_ENDS` in `lib/successMeasures.ts` holds the Ministry's term end dates for 2026 to 2028. Add 2029 when the Ministry publishes it (usually October); until then the scorecard's "this term" falls back to calendar quarters.

- **Family member profiles have no gender.** A junior added through a family account is inserted with `gender` null, so from 12 they grade on the boys' list and at 17 `roll_juniors()` moves them to Men's. Ask for it when a parent adds a profile (found 20 Oct 2026).
- **Revisit the age allowance after play testing** (February 2027). Tāne kept it in colours on 21 Oct 2026. Check with `scripts/replay-colours.ts` whether the whole colour gift to beginners looks unfair; the middle option is the smaller of one colour or a percentage (`AGE_ALLOWANCE_REVIEW.md`).

### Freeze the level names of events added from now on
**What:** `__tests__/levelNames.test.ts` only checks events already in `__tests__/fixtures/levelNames.json`, so a tiered event added later is not protected against a rename, and there is no script to regenerate the fixture. Add an assertion that every tiered event in `EVENTS` is in the fixture, and a small `scripts/freeze-level-names.ts`.
**Why:** since v0.27.0.0 renaming a level un-grades its stored rows until they are repointed.
**Noticed:** v0.27.0.0 review

### Harden the re-levelled ladder guard and the withdrawal path
**What:** four small follow-ups from the v0.27.0.0 adversarial review. (1) A withdrawal (`withdrawIn` in `app/api/grades/recheck/route.ts`) should refuse while any row in the domain fails `onCurrentLadder`, so a deletion before a ladder migration cannot take back a colour. (2) `enforce_relevelled_ladders()` refuses a removed event only on INSERT; also refuse an UPDATE that moves a row onto one. (3) The guard reads `session_events` with the writer's rights and skips every check if the row is hidden; refuse when no row comes back. (4) The migration's `doomed` set would also archive a row with a NULL score or level, and `array_remove` can leave an empty plan; neither exists in production.
**Noticed:** v0.27.0.0 adversarial review

### One way to draw a colour swatch
**What:** `Swatch` in `components/GradesCard.tsx`, `GradeDot` and `rungSegment` each draw Mā and Taniwha differently (outline vs ring vs white fill). Fold them into one helper in `components/GradeDot.tsx`.
**Noticed:** v0.21.1.0 maintainability review

### HOME no longer shows a colour waiting to be confirmed
**What:** the old per-domain line said "Karaka earned" when a colour was computed but not yet conferred. With the service key live this lasts seconds, but if the recheck route ever returns 503 the player sees nothing waiting. Only matters if auto-conferral goes down.
**Noticed:** v0.21.1.0 adversarial review

### Show the band of the day in the kaiwhakawā audit, and record band changes
**What:** a player can pick a lighter band before a game, lift, and switch back; the lift is graded light for good and nobody sees the switch. Show the band stamped on each lift beside it in the Colours tab, and keep a history of band changes so a sudden switch is visible. Decided 2026-09-22: moderate it in person, like solo logs, rather than block it.
**Noticed:** v0.16.0.0 adversarial review

### A band change can be lost to the recheck watermark
**What:** `reset_grades_watermark` clears `grades_checked_at` on a band/division change, but a recheck already in flight then stamps over it with its earlier start time, so the cheap probe misses the change. Self-heals at the next game close or panel catch-up. Fix: record `grade_inputs_changed_at` in the trigger and have the probe compare it, instead of relying on NULL surviving.
**Noticed:** v0.16.0.0 review, cycle 3

### Page `loadMatches` past PostgREST's 1,000-row cap
**What:** it reads every match, ascending, with no range. Past 1,000 rows the rating is computed from the OLDEST 1,000 and new games stop counting, silently. It now runs on the server for every full recheck too.
**Noticed:** v0.16.0.0 review (pre-existing)

### The add-family-member form never records a junior's gender
**What:** gender is only asked for adults, so every child added from /profile keeps it null and grades on the boys' ladder. Since v0.16.0.0 only a kaiwhakawā can set it afterwards. Ask it for juniors in the form (INSERT is not guarded).
**Noticed:** v0.16.0.0 review, cycle 2

### Review the drafted standards for the eight v0.15.0.0 events
**What:** Pullover & Press (about 0.9 of Clean & Press), Loaded Lunge (about 0.6 of Pause Back Squat), Skull Hang (Chin Hang's numbers unchanged), Calf Raises, and the four Flexibility holds were drafted by Claude with no usage to calibrate against. Each is marked in `GRADING_STANDARDS_REVIEW.md`.
**Noticed:** v0.15.0.0

### Climbing's drill ladder under a Game rung
**What:** topping Climbing with a Game rung made it a game event, so its drills stop at Kahurangi (a D3 hang in 20s) and D4 to D8 carry no colour of their own; everything above needs ten rated races. The lowest three rungs are also still hangs on a fastest-wins ladder, so a longer hang scores worse. Both need Tāne.
**Noticed:** v0.15.0.0

### Toe Lift and Tibialis Curl are the same movement
**What:** both in Anaerobic Endurance, both heels planted and toes lifted toward the shins, heaviest wins. Tāne kept Toe Lift when Calf Raises went in, so the duplicate stands. Toe Lift's text was invented in session 19; it needs its real movement from Tāne rather than another invented one.
**Noticed:** v0.15.0.0

### Move Wrestling to the Combat domain once it exists
**What:** Tāne chose to move Wrestling into the log-only Combat domain drafted on `origin/claude/log-only-domains`. That branch is still one unmerged review sheet, so Wrestling stays in Body Awareness (13 events) until the log-only domains ship. Moving it earlier would strand 21 results from 7 players.
**Noticed:** v0.15.0.0

### The distance conversion cap is one number for every event
**What:** `MAX_DISTANCE_RATIO` in `lib/naturalFormats.ts` is 10 for all of them, so a 10km run predicts a 1000m rung and a 2.5km row predicts a 250m one. Riegel does not hold equally well across every event on the roster.
**Why it is not already done:** it was left open at the end of the grill, deliberately. One number is explainable and errs toward refusing a conversion rather than inventing one.
**How to settle it:** once there are real logged distances, compare a player's converted rung time against a measured one on the same event.
**Noticed:** /grill-me, 2026-09-19


### `/schedule` and CLAUDE.md disagree on the Selwyn Winter Jam champions
**What:** the page credits Women's to Meredith alone and Masters Women to Tarsh. CLAUDE.md (session 22) records Women's as Meredith **and Clairebear, shared 1st**, and Masters Women as **Jing**. Two of four divisions differ.
**Why it matters:** it is a public results record with someone's name on it, and one of the two is wrong.
**How to settle it:** the Jam is session `e032cb24-…` (stored 2026-07-03 by the old UTC date bug; the page correctly shows Saturday 4 July). Open `/games/e032cb24-…` and read the real division standings, then correct whichever source is wrong.
**Noticed:** session 35 audit, 2026-08-29
**Effort:** S

### A player's strongest event can read "Top 100%"
**What:** on `/leaderboard`, a player beaten by everyone in the pool shows `Top 100%` — and because it is their TOP domain and TOP event, that is presented as their best.
**Why it matters:** the label is arithmetically right and reads as an insult. "Top 100%" in the strongest-event column is the least encouraging thing on a page a beginner will read about themselves.
**Options:** a floor label ("Still climbing", "No wins yet"), or suppress the percentage below some threshold and show coverage instead. Copy call, not a bug.
**Noticed:** session 35 audit, 2026-08-29 (Amanda, 2 games)
**Effort:** S

### Fold lifetime points into `leaderboard_page()` (needs a migration)
**What:** The board's Taniwha column shows PIECES, because nobody has a crown yet and a
crowns-only cell rendered "0" on all 27 rows. Pieces come from `player_totals.lifetime_points`,
which `leaderboard_page()` does not return, so the page reads that table in a `Promise.all`
alongside the RPC.
**Why it is fine for now:** the two requests are parallel, so it costs no extra wall time and
the 7-into-1 collapse still holds. It is two round trips, same as before this change.
**The tidier fix** is one more key on `leaderboard_page()`'s payload, the same way
`20260824233516` folded the taniwha read in. Deferred here because migrations must be applied
from `main` and this is a review branch.
**Where:** `app/leaderboard/page.tsx`, the `Promise.all` in the main load effect
**Noticed:** design review, 2026-08-28

### Move the ranking maths into SQL (docs/archive/PERF_AGGREGATION_PLAN.md Stage 2)
**What:** `/leaderboard` and `/dashboard` still ship the full result history to the browser and compute percentiles and wins there. Stage 1 collapsed the request fan-out into one RPC, which fixed the latency; Stage 2 would aggregate server-side and return ~20 rows instead of ~1500.
**Why it is deliberately deferred:** payload is ~40 KB gzipped today, which does not justify the risk. The maths maps cleanly onto window functions (`rank() - 1` is exactly the "ties never count as beaten" rule).
**The stated blocker is now gone.** This item used to be held up by domain rollup needing event name → domain, which lived only in `lib/eventData.ts`. v0.6.0.0 seeds exactly that table — `event_domains`, 120 rows, in `20260824222612` — because the crown condition needs the server to know an event's domain without trusting the client. Two tests read the migration file and fail if it disagrees with `EVENTS`. So Stage 2 is now a smaller job than this entry assumes.
**Do not ship it without the parity gate:** diff the TypeScript and SQL implementations player-by-player on real data first. Watch the `'Youth'` legacy division mapping, orphan event names, the `max(1, …)` floor, and shared-top counting as `isLeader`. This can silently change what players see.
**Trigger:** revisit when `results` grows perhaps 5–10× from today, or if the `events` reference table becomes worth having on its own merits.
**Where:** full plan with measurements in `docs/archive/PERF_AGGREGATION_PLAN.md`
**Noticed:** performance audit, 2026-08-22
**Effort:** L (2–3 days with the reference table and the parity gate)

### Decide what the session join code is actually for
**What is left:** `sessions_select_all USING (true)` publishes every session row to anyone, so **all 55 session codes are readable unauthenticated** (re-verified 2026-08-21). The wildcard half of this is fixed — v0.5.8.1 switched the lookup from `.ilike()` to `.eq()`, so `?code=%` no longer means "match everything" — but the codes themselves are still public.
**Why it is a decision, not a bug:** the code reads like an access control and isn't one. If it is only a convenience so nobody has to type a UUID, that is completely fine and this can be closed as won't-fix. If anything is ever meant to *depend* on it being unguessable, it needs to stop being published first.
**What restricting would cost:** /leaderboard and /schedule both read `sessions` publicly, so hiding just `session_code` means either a `sessions_public` view (the `players_public` pattern) or column-level grants — and column grants are the brittle option, because a table-level SELECT grant overrides them and any new column silently becomes unreadable.
**Noticed:** OWASP audit, 2026-08-16; wildcard fixed v0.5.8.1, 2026-08-21
**Effort:** XS to close as won't-fix; M to actually restrict
**Update 2026-09-25 (v0.18.0.0):** HOME no longer has a box to type a code into; the code survives only inside the kaiwhakawā's QR link. That makes won't-fix easier to justify.

### Update unit tests for new event data
**What:** `__tests__/eventData.test.ts` has tests referencing old event slugs (30-15-test, sprint-repeats) and old getBonusTargets spec (3 targets, points 15). These now reflect the new single-task spec.
**Where:** `__tests__/eventData.test.ts`

### Welcome email on registration
**What:** Send a branded welcome email when a new player registers — their username, division, next session times, and a link back to their dashboard.
**How:** Supabase Edge Function triggered by a database webhook on `players INSERT`, calling Resend (free tier, 3,000/month). Domain `allsport.nz` needs two DNS TXT records added in Resend.
**Effort:** M (CC)

### Judge approval flow
**What:** Judges can be assigned via the app rather than running `UPDATE players SET role = 'judge'` manually.
**Effort:** M (CC)

### Guest player claim flow
**What:** A guest player who later creates an account can claim their previous session results. Judge or admin links the guest `player_id` to the new account.
**How:** Simple admin SQL or a judge UI that searches for guest players by name and merges them with a registered player.
**Effort:** S–M (CC)

---

## P3 — Later

### HOME still loads the whole club's stats to show two numbers
**What:** `stats_bundle` (every result, event, session and player) and `computePercentiles` still run on HOME, now only for games won and a hidden tie-break when two events share the top colour. Take games won from the player's own rows (a `games_won` count in `player_dashboard`) and break the tie on event order, then drop the bundle from HOME.
**Noticed:** v0.21.2.0 performance review

### Throttle forced rechecks
**What:** any signed-in user can POST `force: true` in a loop; each call skips the cheap probe and does about ten queries. Ignore `force` when that player was checked in the last 30 seconds. Decided 2026-09-22 to log rather than build.
**Noticed:** v0.16.0.0 review

### A batch form of the recheck route for the Colours tab
**What:** the tab's catch-up rechecks each due player separately, and each server call reloads every match. Accept `playerIds[]`, load matches once, and return fresh states so the tab stops reloading each player afterwards.
**Noticed:** v0.16.0.0 review

### The end-of-game "New colour" does not move the HOME watermark
**What:** the takeover announces a colour, then HOME announces the same one again. Harmless, but it reads as two colours.
**Noticed:** v0.16.0.0 adversarial review

### Show the armed Delete's countdown
**What:** it disarms itself after 4 seconds with no visible timer, so a kaiwhakawā reading the row can tap into a disarmed button. Show a countdown on the armed state.
**Noticed:** v0.16.0.0 review, cycle 2

### A session created on a non-NZ device still gets the wrong time
**What:** `sessionStart()` in `lib/dates.ts` builds the start instant with `setHours()`, which resolves in the DEVICE's timezone. A kaiwhakawā whose phone is set to something other than NZ produces a `started_at` wrong by the offset — and `session_date` then faithfully reports the NZ day of that wrong instant. The pair stays self-consistent (the DB trigger enforces the same rule), so the data is never internally contradictory, but neither half is rescued from a mis-set clock. The 100-minute expiry would also be off, so `close_expired_sessions()` could close the game early or late.
**Why it is not already done:** fixing it means interpreting the setup form's "09:00" as NZ wall-clock rather than device wall-clock, which changes what `started_at` MEANS and needs its own decision. Every session so far has been created in the room, on a NZ phone, so this is latent rather than live.
**Where:** `sessionStart()` in `lib/dates.ts`. Verified by running the helper under `TZ=UTC`.
**Noticed:** /ship v0.6.5.2 pre-landing review, 2026-09-06
**Effort:** S

### Database-level tests for migrations (pgTAP or a seeded test DB)
**What:** The `20260902020602` migration's trigger, backfill and closing assertion have no automated coverage, because vitest cannot execute Postgres. The same is true of `award_session_points`, `compute_event_placements`, `close_expired_sessions` and every RLS guard — none has ever had a test, and all of them mutate production data.
**Why it is not already done:** already tracked as deferred item 12 in CLAUDE.md's "What's Next". Standing up the harness needs Docker running for a local Supabase, which is often not the case on this machine.
**Where:** new `supabase/tests/`. Would unblock testing for every future migration.
**Noticed:** /ship v0.6.5.2 coverage gate — 5 SQL paths marked intentionally uncovered, 2026-09-06
**Effort:** M


### Leaderboard icons
**What:** Add player icon emoji next to name on /leaderboard and /scoring/[sessionId].
**When:** After icon system is proven stable on /dashboard.

### Decide whether to drop Barlow italic and weight 300
**What:** The homepage fetches eight font files (108.7 KB), and one of them is Barlow 400 italic, pulled in by a single grey caption line. Barlow 300 is fetched only on the live session screen, for four paragraphs. Roughly 15 KB each.
**Why it is not already done:** removing italic means the browser synthesises an oblique from the regular, and Barlow's true italic is a genuinely different drawing, not a slant. Dropping 300 renders that body text at 400. Both are visible changes to the brand type for about 6% of transfer — a typography call, not an engineering one.
**Where:** the `Barlow(...)` declaration in `app/layout.tsx`. Two lines.
**Noticed:** /ship v0.6.3.0 performance audit, 2026-08-28
**Effort:** XS

### Verify Te Reo "Kaiwāwao"
**What:** Confirm "Kaiwāwao" is correct and culturally appropriate for judge/referee in a sports context.
**Effort:** S (human) — ask a te reo advisor or native speaker before first public session.
**Where:** `app/components/JudgeCard.tsx` heading.

### Championship registration flow
**What:** Separate registration/confirmation flow for the annual championship.
**When:** 6 months before March 2027.

### created_by column on sessions
**What:** Add created_by (player_id) to sessions so judge panel can show "your sessions" vs all.
**When:** Add when second judge joins.

### Per-event placement storage
**What:** Add `event_placement` column to results + trigger update, so points history can show "1st in Deadlift" etc.
**When:** Future enhancement — wait for session volume to justify the complexity.

---

## Non-code — Budget & Growth Actions

### Book professional content session ($600)
**What:** Hire a photographer/videographer for one AllSport session. Capture stills + short Reels footage.
**Why:** Primary asset for grant applications (Sport NZ, CCC), partnership pitches, and social media growth. Highest leverage spend.
**When:** Before the next milestone session or first club partnership session.

### Buy session materials ($300)
**What:** Retractable pull-up banner ($150), cones/markers ($100), tape measure set ($50).
**Why:** Makes sessions look credible to first-time visitors and venue partners.

### Stock referral reward packs ($400)
**What:** Pre-print ~20 sticker packs for Tier 3 referral rewards.
**Why:** Rewards need to be ready at launch — delays kill referral momentum.

### Apply for Sport NZ Aktive community sport fund
**What:** Submit a funding application for equipment/transport costs.
**Why:** Registered charitable status makes AllSport eligible. Content assets (above) strengthen the application.
**When:** After content session is complete.

### Apply for Christchurch City Council community funding
**What:** CCC runs community sport funding rounds annually.
**Why:** Eligible as a charitable org based in Ōtautahi.

### Approach first club partner
**What:** Identify 2–3 local clubs whose sport overlaps with AllSport events (e.g. a volleyball club, a track & field club). Pitch the partnership model: AllSport runs a session for their community, their sport is one of the 10 events, AllSport gains ongoing access to their facility.
**When:** After /supporters page is live (gives you something to show them).

## Roster 154 follow-ups (3 Nov 2026)

- [ ] Tāne to check the sex and age scaling numbers again (`lib/scaling.ts`, `AGE_ALLOWANCE_REVIEW.md`). Maximal Strength at 15% at age 60 may be low against about 19%.
- [ ] Real icons for the 18 stand-ins copied on 3 Nov, and the four arm events with none (Skullcrusher, Strict Curl, OH Tricep Extension, Overhead Raise).
- [ ] Check on the logged-in scoring screen: seconds levels (Nordic Curl, Wrestler Pullover) and weighted levels (GHD Situp, Wrestler Pullover).

## Fair competition follow-ups (3 Nov 2026, v0.47.0.0)

- **Tāne to check the women's handicap row** in `lib/contestHandicap.ts` and `AGE_ALLOWANCE_REVIEW.md`: my draft, not his numbers.
- **Seven juniors have no sex on file.** Ask parents, then set it from the SQL Editor (`players.gender`, 'Male' or 'Female'). The form only covers new family members.
- **Timed route for Sprint Race and Hurdles not built.** Speed has 12 head-to-head events and few drills, so a fast runner with no opponent is capped. Needs Tāne's times.
- **Events won are still raw,** per division, from `compute_event_placements`. Decide if they should stay.
- **Recheck the percentages** once more women and older players have played. The 3 Nov read was too thin.
