# Changelog

All notable changes to AllSport are documented here.

## [0.80.0.0] - 2026-12-21

### Changed
- **Game events climb by winning** (Tāne, 21 Dec 2026). Above the drills' Kahurangi, a game event's colour now comes from a win ladder per event, like a ranked online game, instead of the head-to-head rating. A first game is Kākāriki and a first win Kahurangi; then Poroporo takes 2 wins, Parahi 3, Hiriwa 4, Kōura 5, Uenuku 6 and Taniwha 8, 28 in all. A win counts double over someone at a higher colour, and from the third win in a row below Kōura. A loss never costs anything.
- **Every result logged at an official game counts**, opponent named or not. In 2026 there were 629 such results against 54 games both sides recorded, and the rating saw almost none of them. Replayed on 2026: 53 player-event colours at Poroporo or above, against 4.
- Guards: up to 3 wins count per event in one game, 2 against the same person in a day, and the ladder never climbs more than three colours above the hidden rating's colour (a player with no rated game counts as Kahurangi there, so past Hiriwa the opponent must record the game too).
- The play screens' line on a game event says how far the next colour is ("2 wins to Parahi") instead of the rating number, and My Events shows it under each game event's colour.
- How to Play's colour rules and the privacy page describe the ladder.

### For the database
- Nothing to apply: the ladder is worked out from the matches and results every screen already reads.
- `GRADING_RULES_VERSION` is `2026-12-21-win-ladder`, so every player is rechecked. **After the deploy, refresh the season board** (`scripts/refresh-leaderboard-scores.ts --apply`): game totals re-price with the ladder.

## [0.79.0.0] - 2026-12-21

### Changed
- **159 events, and domain 1 is called Strength** (Tāne, 19 to 21 Dec 2026; agreed sheet `ROSTER_159_REVIEW.md`). Domains hold 18/15/16/15/18/15/18/16/14/14. Domain numbers and order are unchanged; the Strength icon file is still `maximal-strength.png`.
- **Renamed, history kept** (slug unchanged): Weighted Tuck is **Toes 2 Bar**, 1 Leg Squat is **Dragon Squat**, OH Tricep Extension is **OH Extension**, Weighted Drag is **Sled Pull** (the load is now what is added to the sled, with new standards), Bronco is **Bronco Shuttle Test**, Gymnastics is **Floor Gymnastics**.
- **Chinups is Muscle Ups and moves to Stamina**, tested as most reps in two minutes, on five levels: Ring Row, Elevated Ring Row, Banded Chinup, Chinup, Muscle Up. Old High and Low Ring Row scores move onto Ring Row.
- **Toes 2 Bar has four levels:** Hanging Tuck, Weighted Tuck, Toes 2 Bar, Weighted Toes 2 Bar. The two weighted levels rank on an estimated one-rep max, like a lift. Logged Weighted Tuck lifts move to the Weighted Tuck level on the same estimate.

### Added
- **Thirteen events:** Weighted Chinup (Strength), 1 Arm Chinup and Handstand Pushup (Calisthenics, one unbroken set; the pushup levels sit under the handstand ones), 50m, 100m and 200m Sprint and Sport Stacking (Speed, timed to a tenth), Crucifix Hold and Horse Stance (Stamina), Breath Hold, Sled Push and Kettlebell Snatch (Endurance), Hula Hoop (Control, played like Poi with a Game level). Breath Hold and the sprints came back on their old slugs, so Breath Hold's 21 old results count again.
- Nine new event icons, drawn as simple silhouettes (Tāne may want to replace them).
- Timed levels under a minute (the sprints, Sport Stacking) show tenths ("12.4s"), and the seconds box on a phone offers a decimal point for them.

### Removed
- **Pushups, Overhead Raise, Leapfrog, Sprint Race, Scooting, Walking, Obstacle Course and Underwater Swim** leave the roster. Their results and colours stay; a new score on them is refused.

### Fixed
- The Toes 2 Bar (Weighted Tuck) icon showed as a solid block: its picture had a white background, and icons are drawn from their see-through parts only.

### For the database
- Migration `20261220204926_roster_159.sql`: re-seeds `event_domains` (159 rows), redefines `enforce_relevelled_ladders`, `enforce_lift_estimate`, `guard_workout_entries_write` and `record_entry_match` from their live definitions, moves Chinups and Weighted Tuck rows onto their new levels and re-encodes the four June 2026 50m Sprint rows as timed levels (pre-images behind RLS), repoints log words (push ups to Handstand Pushup, sprint to 100m Sprint, kettlebell snatch to Kettlebell Snatch), renames past draws and sets domain 1 to Strength, and ends in assertions. Rehearsed against live data in a rolled-back transaction on 21 Dec 2026. **Deploy the code first, then apply it, then refresh the season board.**
- `GRADING_RULES_VERSION` is `2026-12-21-roster-159`, so every player is rechecked.

## [0.78.1.2] - 2026-12-16

### Fixed
- **Season board cards line up again.** The picture sat to the right of the rank while everything under it was centred. It now heads the card's centred column, larger (64px), with the name under it, and the rank sits in the top corner.

## [0.78.1.1] - 2026-12-16

### Fixed
- **Icon names showing as text.** The family tabs at the top of HOME and the Kaiwhakawā's player list printed a chosen icon's stored name (such as "event:1:pause-squat") where the old emoji used to go. Both now draw the picture: the photo, the icon, or the initial. A test refuses printing an icon value as text again.

## [0.78.1.0] - 2026-12-16

### Changed
- **Tap your picture on HOME to change it** (Tāne, 16 Dec 2026). The avatar in the colour ring opens the picture section of `/profile` (`/profile#picture`). On a child's HOME it stays a plain picture, since `/profile` edits only the signed-in player.

## [0.78.0.0] - 2026-12-15

### Added
- **Profile pictures** (Tāne, 15 Dec 2026). On `/profile` a player 17 or over can add a photo, or anyone can choose an AllSport icon (a domain, or any event's silhouette, in its domain colour). The picture shows on HOME (inside the colour ring), on the Season board's cards, on the game's leaderboard (podium and field) and in the family list on `/profile`. With neither, the initial shows as before.
- **Juniors pick an icon only.** No junior photo is ever stored: the database refuses the upload and the row (`avatar_photo_allowed`), for the junior, a parent and a head alike. A child profile with no birth date counts as a junior.
- **Photos are public and show at once; a head takes a bad one down** from the new Photos section of `/judge` (`app/components/PhotosPanel.tsx`), which lists every photo, newest first.
- The phone crops a photo to the middle square, shrinks it to 256px and saves it as a JPEG before upload, which also strips its location and camera details (`lib/avatarImage.ts`). Each new photo is a new file name, so an old one cannot linger in a cache under the new link.
- Migration `20261215004705_player_avatars.sql`: the public `avatars` bucket (JPEG, 300 KB), its upload and delete policies, the `player_avatars` table (one row per player naming the file, public read, RLS), and `delete_my_account` redefined from its live definition to delete the row. The app removes the files through the Storage API before erasure (SQL cannot delete a Storage file).

### Changed
- The 20 emoji on `/profile` are gone (no emoji in the UI). `players.icon` now holds `event:<domain>:<slug>` or `domain:<n>`; an old emoji reads as no icon, so those players show their initial until they choose again. `players_public` is unchanged.
- `/privacy` says who may upload a photo, that it is public, and that it goes with the account.

## [0.77.1.0] - 2026-12-14

### Changed
- **The game banner's first two columns** (Tāne, 14 Dec 2026). COLOURS: this game's colour, then your best and worst event so far, each with its colour (a circle, no numbers). PLACEMENT: your place overall, then your place in your division on its own line ("10th/11", "Women's").
- **The game's leaderboard is podium, field and events only.** The bots and the notes under the field are gone, and so are the bot targets inside each event (`botsFor` and `withBots` removed from `lib/liveGameBoard.ts`; in git history if wanted back).

## [0.77.0.1] - 2026-12-14

### Fixed
- **The Kaiārahi's Score for anyone view now loads the chosen player.** It checked for a tab called `judge`, which the screen stopped using when it became `judge-mode`, so it loaded nobody: the chosen player's added and swapped events did not show, and the colour on each event read Mā. It now loads their added events, contest card and sport ratings. For a head Kaiwhakawā it loads their colours too. A Kaimahi or Kaiako still cannot read another player's bodyweight or sex (private by design), so events graded on bodyweight show no colour for them. The rule is `viewedPlayerId` in `lib/scoringTarget.ts`, with a test that fails if a tab is renamed again.

### Changed
- Two unused variables removed (the scoring page and the quick-entry sheet).

## [0.77.0.0] - 2026-12-14

### Added
- **Live places in a game** (Tāne, 14 Dec 2026). The game screen's banner shows your game colour (its name), your place overall and in your division, your bodyweight and the time left. Places used to wait until the game closed, because a colour score needs each player's private bodyweight. A new server route, `app/api/games/[sessionId]/board`, works everyone's colour total out on the server and sends back totals only (name, division, total), never a bodyweight or a sex; the screen shows them as colours. Signed-in only; one answer per game is kept for five seconds. Once a closed game's totals are published, those are sent instead. Your own total is laid over the board as you score, so your place moves at once.
- **Bots on the game's leaderboard**, as goals: your overall colour ("Kōwhai bot", Kōwhai in all ten events), one colour up, and your best game this year. A bot shows its colour, never a number, and sits among the players as a dashed row ("Beat it · would be 2nd") and never takes a place. Inside each event, the two colour bots show your own target for that event on your own list. Drawn in the browser only: never stored, never on the Season board. Rules in `lib/liveGameBoard.ts`.

### Changed
- **The game's Leaderboard tab is rebuilt** like the Season board: division chips (All-Divisions first), a podium of 1st, 2nd and 3rd on colour total, each card showing the game colour and never the number, the rest of the field with the bots, then the game's events laid out like the scoring screen. Tap an event to see everyone's place in it (raw scores, in the chosen division). The event dropdown is gone (`components/play/GameLeaderboard.tsx`).
- **The tab strip is the players (and children) and Leaderboard only.** The Kaiārahi and Summary tabs moved behind a Run game button under the clock, shown only to whoever runs the game, with a Score for anyone / Check scores switch.
- **Bodyweight moved into the banner.** Tap it to change it; the editor opens under the banner. The event list starts straight away.

## [0.76.0.0] - 2026-12-14

### Changed
- **Colours are names only, never numbers** (Tāne, 14 Dec 2026). The scores stay underneath for ranking and tie-breaks; players only see the colour names.
  - HOME: no exact score beside the overall colour (was "Poroporo 7.8"), a domain (was "Kōura 10.0") or an event. Last year's marker names the colour ("2025: Kākāriki", was "2025: 5.8").
  - My Events: no exact score beside an event's colour.
  - Live game banner: GAME COLOUR and the colour name (the game report's colour, a tenth of the total rounded down) instead of COLOUR SCORE and the total. It flashes old colour → new colour when the colour rises.
  - Game report: "Played at Poroporo" with no "74 / 120"; "Better than your usual game", "About your usual game" or "Below your usual game" instead of "+8 on your average"; the place without "+98 season points"; no exact score beside each event's colour.
  - How to Play's colour rules: the worked examples are in colour names (no "38 ÷ 10 = 3.8"), and the head-to-head paragraph names colours instead of rating points.

### Removed
- **Hapū** (Tāne, 14 Dec 2026: not used this year). The /hapu pages, their HOME link and menu entry are gone; /hapu and /groups land on HOME (temporary redirects). The `groups` tables and functions stay in the database, untouched.

## [0.75.0.8] - 2026-12-14

### Changed
- **Lint: 0 errors** (was 23, all React hooks rules), with no change to what players see or when anything loads, and no lint suppressions (the React Compiler check still prints nothing).
  - HOME and My Events: this phone's saved copies (games won, events won, colours, weekly games, household, logged bests) are read while drawing, once per player, instead of being copied into state by each effect, so they show in the first frame for that player. The effects only fetch. A failed read still falls back to the saved copy.
  - HOME: the training-session card and the weekly-games error are tagged with the player they belong to rather than cleared by an effect; the QR auto-join lookup lives inside its effect.
  - New-colour cards (`lib/useNewColours.ts`) are worked out from the seen watermark and what was dismissed, rather than set by an effect.
  - Swaps on the live game (`lib/useGameSwaps.ts`) are tagged with the game as well as the player, so a switch hides the last player's swaps from the first render without a clearing setState.
  - The phone menu closes on navigation while drawing, not in an effect. The sign-in screen reads "played on this device before" with `useSyncExternalStore`. Event and domain icons read the shared probe cache directly.
  - The live game's toast ids come from a small module counter instead of a ref; the join code is made by a plain function; the vote results clock is a lazy initial state; Register's form state is declared before the function that uses it.

## [0.75.0.7] - 2026-12-13

### Changed
- **`middleware.ts` is now `proxy.ts`.** Next 16 renamed the convention (file and export) and warned at every build. The code is the same: it still refreshes the Supabase session with `getUser()` under the 4s limit, passes `AUTH_COOKIE_OPTIONS`, forwards the no-store headers Supabase hands over with a refreshed cookie, and keeps the matcher. One thing the rename changes that code cannot: Proxy always runs on the Node.js runtime (the old middleware ran on Edge). Nothing in it needs Edge. `__tests__/proxy.test.ts` pins all of it.

## [0.75.0.6] - 2026-12-13

### Changed
- **One SIGN IN button, one SIGN IN heading** (Tāne, 13 Dec 2026). The logged-out bar's PLAY NOW button now says SIGN IN, and the separate SIGN IN link added in v0.75.0.0 is gone. The front door at /play is headed SIGN IN too (it said PLAY NOW). It still asks "I'm new" or "I've played before". The wordmark is back on narrow phones.

## [0.75.0.5] - 2026-12-13

### Changed
- **Docs tidy.** `README.md` is a real overview of AllSport and how to run and check it (it was the `create-next-app` boilerplate, in a public repo). The May `TODO.md` is deleted; `TODOS.md` is the one list. Nine finished plans and drafts moved to `docs/archive/`, with every reference in code comments and docs repointed. `CLAUDE.md`, `HANDOFF.md`, `TODOS.md` and `docs/PROJECT_HISTORY.md` record the janitor pass and what it left open.

## [0.75.0.4] - 2026-12-13

### Changed
- **The Kaiārahi panel no longer redraws itself every second.** It (about 1,400 lines) and HOME's vote card kept the time in their own state to tick one "CLOSES IN" line, so the whole panel re-rendered once a second while open. The countdown is now its own small `components/Countdown.tsx` that alone redraws, stops at zero and pauses in a hidden tab (as the live game clock already did). The three copies of the countdown format are one, `lib/countdown.ts`. `__tests__/countdown.test.tsx` pins both.

## [0.75.0.3] - 2026-12-13

### Removed
- Dead code nothing imported: `lib/percentile.ts` (and its test; "Top X%" stopped showing when colours became the only progression), the deprecated stub `lib/supabase.ts`, `lib/effortTasks.ts` (effort tasks are retired) and `app/components/VoteBanner.tsx` (replaced by `VoteCard`).
- **My Koha no longer reads every game summary you have on each visit**; the count was never shown.

### Changed
- Lint: 51 errors down to 24. The `any` types on My Koha, Profile, Register, the Kaiārahi panel, the vote card and the nav are real types now (no behaviour change), quotes are escaped, unused imports gone. ESLint no longer lints `.claude/`, `design-canvas/` and `marketing/`. The 24 left are all React hooks rules (setState in an effect, impure render, refs read in render) and are left on purpose: changing them alters the live game screens and needs a phone test.

## [0.75.0.2] - 2026-12-13

### Security
- **Database hardening from a read-only audit of the live catalog** (janitor duty, 13 Dec 2026). Migration `20261212235248_close_legacy_definer_holes.sql` (applied and verified 13 Dec 2026):
  - the points-era RPC `award_session_points(uuid)` could be called by anyone, signed out included. Called on a live game it stamped the game as awarded, so the close trigger skipped its placements and summary. It and six other points-era functions with no app caller are no longer executable by `anon` or `authenticated` (revoked, not dropped);
  - `referrals` allowed anyone to insert or update any row (so to mark a referral qualified). Now a signed-in player may only name their own referrer, unqualified; nobody updates a referral from a browser (the session count is kept by its definer trigger);
  - nine definer functions get a pinned `search_path`; the migration ends by asserting none is left unpinned.
- `__tests__/legacyDefinerHoles.test.ts` pins all three.

## [0.75.0.1] - 2026-12-13

### Security
- **Next.js 16.1.6 to 16.5.1** (and `eslint-config-next` with it). 16.1.6 was named in about 40 Next.js advisories, among them remote code execution in image optimisation and middleware bypasses. `npm audit fix` also moved `ws`, `nanoid`, `postcss`, `source-map-js` and `baseline-browser-mapping` to patched versions in the lockfile. `npm audit --omit=dev` now reports 0 vulnerabilities.
- Build, typecheck and all 1,920 tests pass; the public pages and the recheck route (401 signed out) answer as before, with the security headers on.

## [0.75.0.0] - 2026-12-13

### Changed
- **PLAY NOW is a front door, not a sign-in form.** New players kept asking how to log in (Tāne, 13 Dec 2026). /play opened on a bare email and password form with no heading, a password box whose placeholder looked already filled, and "Register" as a grey tab. It now says PLAY NOW, offers Google first ("works whether you are new or have played before"), then asks one question with two big answers: **I'm new** (one button to make an account) or **I've played before** (email and password, with Show, and "Email me a sign-in link" for a forgotten or never-set password).
- **/play and /login are one screen** (`components/AuthEntry.tsx`, rules in `lib/authEntry.ts`); /login opens on "I've played before", and /play does too on a device that has signed in before. Both keep the join code and a safe `next`, and a sign-in with no profile yet goes on to finish the sign-up instead of an empty HOME.
- **SIGN IN in the logged-out bar**, beside PLAY NOW, on phones too (the wordmark steps aside under 420px).
- **Sign-up:** "Already have an account? Sign in" at the top; an email that already has an account is told so with a link to sign in (it used to wait for an email that never came); the confirm-email screen lost its note to staff about Supabase settings; the confirmation link now signs the player in through /auth/callback.
- Supabase's sign-in errors are in plain words with what to do next. `safeNext` moved to `lib/safeNext.ts` so the screens and /auth/callback share it.

## [0.74.0.0] - 2026-11-26

### Changed
- **Erasing an account** (multi-location games step 15, Tāne 26 Nov 2026):
  - your sign-in and email are now deleted too (they used to stay behind);
  - erasing yourself also erases the family profiles you manage, named on the confirm screen;
  - event-vote answers keep counting and koha amounts stay, with no person attached.
- **Funder reports keep counting an erased player**, but only by broad groups: their age group on each game day, sex, ethnic group (level 1) and the deprivation quintile of their suburb. Never the birth date, suburb, school, the detailed ethnicity ticks or a wellbeing answer. Attendance already stayed under "Former player".
- The privacy page, the erase screen and the sign-up ethnicity question say so.
- Migration `20261125231115_former_players.sql` (applied 26 Nov 2026): `former_players` and `former_player_games` (read by the Kaiwhakawā only, never written by a client), `delete_my_account` redefined, `players.parent_id` now points at `players`, four sign-in links set to SET NULL.

## [0.73.0.0] - 2026-11-26

### Added
- **Reports** (multi-location games step 14) in the Kaiārahi panel, for the Kaiwhakawā only. Choose a period (this term to date by default) and open a report at `/judge/report`; print it, save it as a PDF, or download the same numbers as a CSV.
- **Funder report:** one programme over the period:
  - games held, attendances, different players and average turn-up;
  - regulars, new players and comebacks;
  - show-up and games cancelled by reason;
  - approved paid Kaiārahi hours;
  - reach of everyone who played and of new players (age, sex, ethnicity, deprivation);
  - wellbeing change from each player's first to latest check-in in the programme, shown only when 5 or more answered twice.
- **School report:** students who named that school and whose parent agreed to share with it: games played, how many played often, age groups, and names with games only where a parent agreed. It never includes ethnicity, wellbeing or bodyweight.
- Groups of 1 to 4 people show as "fewer than 5" on the sheet and in the CSV (Tāne, 26 Nov 2026).
- Migration `20261125225819_programme_wellbeing.sql` (NOT YET APPLIED; apply after the deploy): `programme_wellbeing(programme, from, to)`, head only, returns averages only and nulls them under 5 respondents. Until it is live the wellbeing section reads "not available yet".

## [0.72.1.0] - 2026-11-26

### Changed
- **HOME's weekly games fold away.** The card used to open in full and push your colours off the first screen. It now shows one small bar for your next game: when, where and how many are coming. From 4pm the day before, Yes / Not this time sit on the bar; once you answer it shows Coming or Not coming. Another of your games gets its own bar only when it needs you: cancelled (red), moved or a note from the Kaiārahi (amber), or a "Coming?" nobody in the household has answered. A parent's bar covers their children's games, with each child's name on the buttons. "All games" opens the full list (Join, Leave, counts) as before.

## [0.72.0.0] - 2026-11-26

### Added
- **Scorecard** (multi-location games step 13) in the Kaiārahi panel. For each game:
  - turn-up over the last eight weeks, with a weekly trend;
  - regulars (3 or more of the last 6 games);
  - comebacks (first-timers who came back at least twice within six weeks);
  - show-up (of those who said Coming, how many played);
  - games held and cancelled by reason this term;
  - new players this term.
- **The Kaiwhakawā** sees All games and every game, each with reach: new players this term by age (5-11, 12-17, 18-24, 25-44, 45-64, 65+), sex, ethnicity (total response) and deprivation quintile (Q5 highlighted). Groups of 1 to 4 show as "fewer than 5".
- **A Kaimahi or Kaiako** sees the games they lead, without reach (Tāne, 26 Nov 2026).
- "This term" is the NZ school term, holidays counting toward the next.
- The measures live in one pure file (`lib/successMeasures.ts`) so the exports in step 14 agree with the scorecard. No migration.

## [0.71.0.0] - 2026-11-25

### Added
- **Timesheets** (multi-location games step 12). A funded game makes a timesheet line for its lead and its second adult the moment it starts, each the game's fixed block. Only a Kaimahi or a Kaiwhakawā gets a line; a Kaiako or a named helper never does (Tāne, 25 Nov 2026). A game that never starts makes no line.
- **Pay fortnights** from Monday 8 Feb 2027, the first work day.
- **Kaimahi** see their own lines in the Kaiārahi panel and can query one with a note. The line is held until the Kaiwhakawā answers.
- **Kaiwhakawā** see everyone's lines. A game nobody scored in (or voided, or deleted) is held for Pay or Don't pay. They can correct the minutes, add a missing line, approve the fortnight once it has ended (held lines wait), and download two CSVs: hours per Kaiārahi and hours per programme.
- The app holds hours and approvals only; rates, bank accounts and tax stay in payroll.
- Migration `20261124223426_timesheets.sql` (applied 26 Nov 2026): `timesheet_lines` with no write policy, the start trigger, `timesheet_period`, `query_timesheet_line`, `settle_timesheet_line`, `add_timesheet_line`, `approve_timesheet_period`.

## [0.70.0.0] - 2026-11-24

### Changed
- **Kaiārahi for whoever runs a game** (multi-location games step 11). The top bar link, the panel title and the scoring screen's tab now say Kaiārahi. So do HOME's live-game line, training sessions, deleted-score messages, the join-code message, weekly game notes, and every event's rules ("set by the Kaiārahi"). Kaiwhakawā stays where it means head staff: division moves, exemptions, disputes, taking a colour back, vetting records, private details and erasure.
- The bodyweight line now says only you and the Kaiwhakawā can see it. A Kaiārahi can record a weigh-in but never reads one.
- The privacy page defines both words.

## [0.68.0.1] - 2026-11-24

### Changed
- **Search results name the site Allsport Aotearoa.** The home page now tells Google the site's name (schema.org WebSite data), and link previews use the same name, so Google prints it above the address instead of guessing.
- **New title and description in search:** "One Sport, EVERY Sport", and "10 Events. 100 Minutes. 150+ Sports and Exercises. Get good at everything and have fun doing it. Free access sport programme in Ōtautahi (Christchurch). Find a game near you today." Pages with their own title keep it.

## [0.69.0.0] - 2026-11-24

### Added
- **Find a game** (multi-location games step 10). `/schedule` now lists every listed game from the database, one card per game for its next date. Each card shows site, map link, day and time, and whether it is On, Cancelled or Moved. Soonest first; "Near me" sorts by distance and asks for location only when tapped, and the location never leaves the device.
- **Signed-in players also see** the Kaiārahi leading that date and how many are coming. They can join a weekly game or say "I'm coming" to a one-off from the card. A logged-out visitor sees neither and gets "Register to play" (Tāne, 24 Nov 2026).
- The homepage "Next game" line names the soonest listed game and its place, falling back to the fixed times.

### Changed
- **Unlisted games are hidden from logged-out visitors.** Until now anyone could read every weekly game and notice through the API, unlisted school games included. Migration `20261123234843_find_a_game.sql` (applied 24 Nov 2026) limits `anon` to listed games and their notices, and adds `game_leads` (signed-in only, ids only).

## [0.68.0.0] - 2026-11-24

### Added
- **Who plays** (multi-location games step 9). Sign-up asks ethnicity with the Stats NZ tick boxes. It is required, and "Prefer not to say" is an answer.
- **A parent's OK for juniors.** At a junior's sign-up a parent answers two questions: share attendance with the school, and may they do the wellbeing check-in. A junior's check-in is held back until a parent says yes, and the database refuses it too.
- **About you, once a year.** The check-in asks suburb (a Canterbury list with a Deprivation Index decile, or "Somewhere else"), school for juniors (the Ministry of Education list, "Other school" or "Not at school"), disability (optional), and once ever "Before AllSport, were you active most weeks?". From January it shows last year's answers with "Still right?".
- **Existing players** are asked on HOME: a parent's OK first, then ethnicity, then the year's questions with the check-in.
- Each check-in records the programme the player was in, set by the server.
- The privacy page lists all of it. The data download includes it.

### Fixed
- **Erase my account failed for anyone who had played a finished game.** The results guard refused the name scrub ("session has ended"). Fixed in the migration.

### Changed
- Migration `20261123230958_signup_survey.sql` (applied 24 Nov 2026). The private profile is read by the player, their parent and a Kaiwhakawā, and written only through `save_private_profile` and `set_junior_consent`. Migration `20261123232725_reference_lists.sql` (applied 24 Nov 2026) fills the lists: 318 Canterbury areas (Stats NZ SA2) with their NZDep2023 decile from the University of Otago, and 293 open Canterbury schools from the Ministry of Education directory. Generated by `scripts/build-reference-lists.mjs`.

## [0.67.0.0] - 2026-11-24

### Added
- **Coming?** (multi-location games step 8, bookings). Under each weekly game a player has joined, HOME asks "Coming tomorrow? Yes / Not this time" for the next date. It stands out from 4pm the day before. A second tap takes the answer back, and answers close when the game starts. Booking is never needed to play.
- **Parents answer for their children** at once from their own HOME, one Yes / Not this time per child registered to the game.
- **Counts on HOME:** "6 coming · 3 not · 11 haven't said". Players see counts only, never names.
- **The Kaiārahi sees who said Yes** on the game screen and ticks them off as they arrive. Anyone who has scored is ticked already.
- **"Only 2 coming. Still on?"** on HOME for the Kaiārahi leading a game in the next two hours with fewer than four coming.
- The Kaiwhakawā's game list shows each registered player's answer.

### Changed
- Away dates become a "Not this time". Until the migration is applied, HOME keeps "Can't make it" as before.
- Migration `20261123214052_bookings.sql` (not yet applied). Answers are written only through `set_booking`. Push, email and the signed email links for parents come with the push and email work.

## [0.66.0.0] - 2026-11-24

### Added
- **Two adults** (multi-location games step 7b). A game set to need two adults (Burnside) cannot start until New Game records a second adult: another Kaiārahi, or a named helper such as a teacher, who needs no account.
- **Young Kaiako.** A Kaiako under 18 runs a game only with an adult (18 or over) as the second: a Kaiārahi, or a helper they confirm is 18 or over. Nobody under 16 can be made a Kaiārahi, and nobody under 18 a Kaimahi or Kaiwhakawā.
- A Kaiako starting a game is reminded that juniors need a parent or guardian there. Tāne chose not to enforce it, because juniors nearly always play on a parent's phone.

### Changed
- Migration `20261123205536_two_adults.sql` (not yet applied). Ages stay private: only the start check reads them, and it only ever answers about the person starting.

## [0.65.0.0] - 2026-11-24

### Added
- **Regular Kaiārahi and cover** (multi-location games step 7a). A Kaiwhakawā sets who regularly leads each game; the maker of a community game can hand it on. The regular taps **Need cover** for a date, and the first eligible Kaiārahi to tap **Claim** takes it, with no approval. Anyone can lead a community game; a funded game needs a Kaimahi or Kaiwhakawā with current vetting and first aid.
- **A Roster section in the Kaiārahi panel:** covers you can claim, the games you lead in the next four weeks (Need cover, or undo), and for a Kaiwhakawā the covers nobody has claimed, 48 hours out as a warning and 4 hours out as a decision (roster someone, or cancel and players are told).
- **HOME tells a Kaiārahi about covers** they can claim, and a Kaiwhakawā about unfilled ones. Push and email will send the same alerts once that work lands.

### Changed
- **Only whoever leads a game that day can start it** (a Kaiwhakawā can start any). New Game lists those games.
- **Cancelling or moving a game needs a reason:** weather, no Kaiārahi, not enough players, venue unavailable, or other (with a note). A game cannot be cancelled once it has started that day; void it instead.
- Migration `20261123202226_roster_and_cover.sql` (not yet applied).

## [0.64.0.0] - 2026-11-24

### Changed
- **More than one game can be live at once** (multi-location games step 6). HQ and a school game can now run at the same time. New Game only refuses a second session of the same game.
- **HOME shows a Join card for every live game** (Tāne): the player's own game (one they are registered to) first, the rest under it, each with its site.
- **The PLAY / RUN button** opens the game you are running, or the only live game, or your own game. When several are live and none is clearly yours, it goes to HOME's Join cards, still green.
- **The leaderboard** shows a live banner for each game, named by site when there is more than one.

## [0.63.0.0] - 2026-11-23

### Added
- **Funded and community games, one-offs and pop-ups** (Tāne, multi-location games, `MULTI_LOCATION_PLAN.md` step 5). A Kaiwhakawā adds programmes (name, funder, dates) and funded games in one, with a paid block in minutes. Any Kaiārahi can add a community game, weekly or on one date, and hide it from Find a game. A game can be marked as needing two adults.
- **New Game asks which game this is.** It lists the games you may start: a Kaiwhakawā any; a Kaimahi a funded game while their vetting and first aid are current; anyone their own community games. Or start a **pop-up** on the spot at a site, nearest first once you share where you are. Adding a new site offers sites within 500 m or with the same name first, so one park does not become three. A Google Maps link pins a site.
- **The Kaiārahi panel opens to every level.** Kaimahi and Kaiako get a New game button and their own games, with the same Cancel, Change park and Message buttons; the More menu links to it. Everything else in the panel stays Kaiwhakawā only.

### Changed
- **Every game now belongs to a game slot** (`20261123035106_games_and_programmes.sql`, not yet applied). This year's 81 games are matched to the HQ weekly game they were played at, or to a past one-off at HQ, with a record of the match kept. Deleting the account of someone who ran a game no longer fails.

## [0.61.0.0] - 2026-11-23

### Added
- **Three levels of Kaiārahi** (Tāne, multi-location games, `MULTI_LOCATION_PLAN.md`). Kaiwhakawā (head staff) can do everything a judge could. Kaimahi (paid staff) and Kaiako (weekend course) can start a game and run the games they start: score anyone in it, add guests and events, weigh players in, record matches, end it. They cannot see players' contact details, change divisions or dates of birth, mark exemptions, settle disputes, void or delete a game, or touch another Kaiārahi's game. Heads grant, change, suspend and remove levels, and record vetting and first aid expiry dates, in a new Kaiārahi section of the judge panel. The database refuses anything that would leave no Kaiwhakawā.
- The nav's play button reads RUN for a Kaimahi or Kaiako and takes them to New Game. HOME shows your level next to your division.

### Changed
- **One judge switch became levels in the database** (`20261123024501_kaiarahi_levels.sql`, not yet applied). `is_judge()` now means a current Kaiwhakawā, read from the new `kaiarahi` table; the rules about running a game use `runs_session()` instead. Every existing judge becomes a Kaiwhakawā, so nothing changes for anyone on the day. The server now records who started each game (`sessions.judge_id`). `players.role` no longer grants anything, and the app reads the level instead.

## [0.59.0.0] - 2026-11-23

### Added
- **Real load times from players' phones** (Tāne). Vercel Speed Insights (`@vercel/speed-insights` 1.2.0, `components/SpeedTiming.tsx`) records how long each page takes on the devices players use, so speed work rests on real numbers. It sends the page's route and timings, plus the device type, browser and country; no cookie, no player id, and the query string is cut before sending (a join link carries a game code). It needs switching on once in the Vercel dashboard.

### Changed
- The privacy policy says the site measures page speed through Vercel, and that this does not identify anyone (last updated 23 November 2026).

## [0.58.0.0] - 2026-11-23

### Changed
- **HOME no longer downloads every result in the database.** It read `stats_bundle` (about 426 KB) on every visit only to break a tie for "best event". A tie on the colour now goes to the higher exact score, which the colours already carry (`bestEventByColour`).
- **The leaderboard no longer calls `leaderboard_page`,** which carried the same 405 KB bundle the page had stopped reading. It reads the conferred colours from `grade_awards` and the live game from `sessions` directly (the RPC was security invoker, so the same rules apply). A game past its 100 minutes reads as over, as on HOME; pg_cron still closes it.
- **The match read is shared for a minute in the browser.** Ratings need every match and every plain game result (about 190 KB), and HOME, My Events, profile and the sport ratings each read them. Now one read serves them all for a minute; recording or settling a match on the device drops it at once (`lib/matchesShared.ts`). The recheck route still reads live rows.

## [0.57.0.0] - 2026-11-23

### Added
- **A loading bar** (Tāne: players said pages were slow and wanted a sign something was happening). A thin white line under the rainbow strip creeps across on every tap to another page and while a page's fresh numbers are on their way, then runs to the end and fades. It only appears after 150ms, so a fast page never flashes it (`components/LoadingBar.tsx`, `lib/loadingBar.ts`, `lib/useLoadingBar.ts`).
- **Page outlines** instead of "Loading…": grey shapes the size of the parts to come, with a slow sweep of light, on HOME, My Events, history, hapū and profile (`components/Skeleton.tsx`, a `loading.tsx` per page).
- **A saved copy of HOME, the leaderboard and My Events** on the player's own phone (`lib/pageCache.ts`). The page draws what the player saw last time at once, and the fresh reads replace it as they land. Measured on the leaderboard: about 60ms to the cards with the copy, 0.6 to 4.3s without. The copy is never a source (nothing is written or conferred from it), it never holds a bodyweight, it is ignored after 30 days or under other grading rules, and it is wiped on sign out or a lost session.

### Changed
- The signed-in player and family are read once per page load and shared by the navbar, tab strip and page, instead of each reading them, and remembered for the visit so the next page draws at once.

## [0.56.0.0] - 2026-11-19

### Changed
- **Leaderboard cards show colours, not numbers** (Tāne). The colour and division badges are larger and stacked under the name. The best game shows as the colour it was played at (a tenth of its colour total, rounded down), and best and worst domain keep their colours with plain grey icons.

### Removed
- The colour score, games count and average game from each card. The colour score still breaks ties; it is just not shown. Only the rank is a number now.

## [0.55.0.1] - 2026-11-19

### Changed
- **How to Play reworded** (Tāne). The headline reads 1 Game – 10 Events – 100 Minutes, the domains are Ten Physical Domains, and How It Works is Ten events drawn (with the ten domain symbols), Play Everything, and Graded as a colour. The colours section is Climb the Colour System, with the "How colours work" link removed.
- **Play Your First Game** now takes a signed-in player to HOME and anyone else to /play (sign in or join), instead of always to /register.

## [0.55.0.0] - 2026-11-19

### Changed
- **The colour board is one strip of cards that scrolls right to the top hundred** (Tāne). Every player now gets the podium card: rank, name, colour, division, colour score, games, average and best game, best and worst domain. The top three keep their medal colours. Arrows page it on a computer and a phone swipes it; a fade on the right shows there is more.
- **Your card is ringed in orange,** and a "Me" button jumps to it. Below the hundred, it is added at the end.

### Removed
- The "Colours" heading and its explainer, the four season numbers (games, players, best game, most games) and the top ten button. The section now reads SEASON, the division chips, then the cards. `seasonHighlights` is deleted.

## [0.54.0.0] - 2026-11-19

### Added
- **Weekly games: register once, hear about every game.** HOME lists each site's weekly games (a site, a day and a time). Join the ones you usually come to and HOME tells you about the next date: cancelled for rain, moved to another park, or a note from the kaiwhakawā. "Can't make it" marks one date; "Leave" stops it. A parent does the same for a child. Registering is never needed to play; walk-ups are welcome. No cap.
- **Kaiwhakawā panel: Weekly games.** Who is registered to each game (and who said they are away), and four buttons for its next date: Cancel (rain), Change park, Message and Back on. Sites and weekly games are added here too, so a second site is a form, not a code change.
- **New Game picks the weekly game.** Pre-selected by day and time, and it fills in the location. A walk-up playing on their own login is then offered "Join weekly game" on the game screen.
- Migration `20261118010039_weekly_games.sql` adds `sites`, `weekly_games`, `weekly_game_members`, `weekly_game_absences`, `game_notices` and `sessions.weekly_game_id`, and seeds AllSport HQ with Tue/Thu 4:30pm and Sat 9:00am. Deploy the code first, then apply it: until then HOME shows the old schedule line and nothing else changes. Push and email notices are phase 2.

## [0.53.1.0] - 2026-11-18

### Changed
- **The colour board is back in its old look, with the new numbers** (Tāne preferred it). The top three stand on the podium again and the rest are cards with each player's best and worst domain. Each shows the overall colour, the season colour score, games, average and best game. The order, the top ten to hundred button, the pinned own row and the four season numbers are unchanged.

## [0.53.0.0] - 2026-11-18

### Changed
- **The season board ranks on overall colour, the way HOME shows it** (the average of the ten domain colours, capped by games). A tie goes to the sum of the domain colours, then the season's colour score. Place points (100, 99, 98 … per game) are gone.
- **Colour score.** Every colour total from this season's official games, added up. Each row shows it with games, average and best game; it breaks a tie on colour.
- **Top ten, then top hundred.** The board opens on ten with a button for the rest, and your own row is pinned underneath when you are further down. The big podium is gone, and so are the best and worst domain lines.
- **Four season numbers above the board:** games played, players, the best single game (who and when) and the most games played.

### Added
- **Event records.** Under the board, every event on the roster, grouped by domain, with the season's best Men's, Women's and Juniors score from official games. Raw best, not colour, so a record is the number itself. Pure contests (a win has no size) are not listed, and a Game-rung result never stands as a drill record. A search box finds an event, and a division chip narrows both sections. Loaded as its own chunk because it needs the whole roster (`components/EventRecords.tsx`, rules in `lib/eventRecords.ts`).

## [0.52.0.0] - 2026-11-18

### Changed
- **The top bar reads HOME · HOW TO PLAY · LEADERBOARD when signed in** (was HOME · COLOURS · BOARD). Phones say the same: the icon tabs now size to their labels so How to play and Leaderboard fit.
- **The Colours page is gone; its rules now open from How to Play.** Under the colour ladder, "The full colour rules" opens the twelve colours, domain and overall colour, age and sex scaling tables, sports ratings and the yearly reset (`components/ColourRules.tsx`). `/grades` redirects to `/how-to-play#colours`.

## [0.51.2.0] - 2026-11-18

### Changed
- **Pause Row is now Bent Row.** The one-second pause on the body is no longer required: row the bar to touch your lower chest and lower it under control. The slug stays `pause-row`, so every past lift, record and colour carries over; past lifts were all paused, which is stricter, so they stand. Migration `20261118000741_bent_row_rename.sql` renames past draws, re-seeds `event_domains` and puts the new name in `enforce_lift_estimate`. Apply it after the deploy.

## [0.51.1.0] - 2026-11-11

### Changed
- **The metals shine on the score buttons.** A Parahi, Hiriwa or Kōura score on the game, workout and training screens now has the metal's sheen on its border and a faint sheen on its face, as on the colour dots. They were drawn flat, so Parahi read as Karaka again. The HOME avatar ring does the same for an overall metal colour.
- **Darts, Golf and Disc Golf drills count in a row.** Land as many as you can in a row; a miss ends the count. One in a row is Kiwikiwi, six is Kahurangi (was 5 to 100 shots landed).
- **Australian Football's drill** is a 20m drop kick to a partner, or into a wall, caught on the full, counted in a row. Whero 2, Karaka 4, Kōwhai 6, Kākāriki 10, Kahurangi 15 (was 5 to 50).
- **Skipping Rope is easier at the start.** Two-Foot Skip unbroken: Whero 15s, Karaka 30s, Kōwhai 45s, Kākāriki 1:15, Kahurangi 2:00 (was 1:00 to 3:00). Double Unders are unchanged.
- Rules version bumped, so every player is rechecked.

## [0.51.0.1] - 2026-11-11

### Changed
- **Less load on the database between games** (second Supabase Disk IO warning). The server has about 430 MB of memory and was swapping; every request wakes services out of swap. The "is a game on?" check in the top bar now stops while the tab is hidden (a phone in a pocket used to ask every minute all day), and neither it nor HOME calls `close_expired_sessions()` any more: pg_cron already closes games every 5 minutes, and a game past its 100 minutes reads as over from its start time. HOME's game and training checks run every minute instead of every 30 seconds, only while the page is visible. Shared helper `lib/livePoll.ts`.

## [0.51.0.0] - 2026-11-10

### Changed
- **Bronze and gold no longer look like orange and yellow.** Parahi, Hiriwa and Kōura are drawn as metal, with a sheen and a darker rim, and bronze and gold are deeper (copper and antique gold). Karaka is a truer orange and Kōwhai a cleaner lemon. The two pairs were a CIELAB distance of 19 apart; they are now about 37, and a test keeps them above 35.
- **Calisthenics and Power** take the new orange and lemon as their domain colours.
- **Place medals match the metals.** 1st, 2nd and 3rd on the leaderboard, the game board and the scoring screen use the Kōura, Hiriwa and Parahi inks (`--medal-gold`, `--medal-silver`, `--medal-bronze`).
- The brand amber accent, the rainbow stripe and the retired colours on /history are unchanged.

## [0.50.1.0] - 2026-11-10

### Changed
- **Workouts and training sessions score as fast as a game.** The sheet closes as soon as the score is stored; the workout and your records catch up behind it instead of being re-read first. Deleting a score takes it off the list at once.
- **"Next" and NEW PR on the workout toast,** as in a game: a record pops in gold, and the next event you have not scored is one tap away.
- **One "Tap to score" on a workout,** on the next event to play, as in a game.
- **The new workout page and the kaiwhakawā Training tab** use the design tokens, a 12px minimum for labels, and the pressed state on their buttons.

## [0.50.0.0] - 2026-11-10

### Changed
- **Easier to read in a gym.** Grey text on the scoring screens is never darker than the brand grey, and no label is smaller than 12px. The kaiwhakawā tab labels, "YOU", "SUBMITTED SCORES" and the level names were the worst.
- **One look.** The scoring screens, the entry sheet and the workout page use the design tokens for every colour and corner, so the same thing looks the same everywhere.
- **One "Tap to score".** Only the next event to play carries the pill; the other unscored events show a small ring.
- **The banner and tabs stay put.** On scroll the colour score and clock stay under the site bar and the tabs stay under the banner. The banner used to slide out of sight under the site bar.
- **No emoji on the kaiwhakawā Summary tab.** It shows the event icons, and a drawn arrow opens a player.
- **One toast.** The workout page's "score in" message now looks like the live game's.

## [0.49.0.0] - 2026-11-10

### Changed
- **Submit is always under your thumb.** The entry sheet has a footer that never scrolls, holding Submit (or Back to scoring in How To). The sheet rides up on the phone keyboard so Submit stays visible above it.
- **The number comes first.** Today's best and the record to beat are one small row at the top; then the level, the fields, the hint and the quick picks; today's scores and your records sit below. On a 375 by 667 screen a lift and a hold with levels show every field and Submit without scrolling.
- **A filled-in game sheet must be changed before it submits.** It still opens on your last score so you can step up from it, but one stray tap no longer saves a duplicate. Training logs are not affected.
- **Faster number entry.** Tapping a field selects it, so typing replaces the old number. Done on the keyboard submits. Holding − or + repeats. Small steps sit under the fields: −5, −1, +1, +5kg on a weight, +5 and +10 on reps, −1s and +1s on a time.
- **Levels are easier to read.** The section is called Level, the chosen level scrolls into view, names wrap instead of being cut off, and the chosen level's full name and description show under the row.
- **Delete asks first,** in the row, on the sheet and on the kaiwhakawā's Summary tab. Edit and Delete are bigger and further apart.
- **"Next" on the score toast** opens the next event you have not scored, so you do not have to hunt for it. The toast stays long enough to tap it.

## [0.48.0.0] - 2026-11-10

### Changed
- **A score is on screen the moment Submit is tapped.** The live game no longer waits for the server before closing the sheet and painting the row. The save runs behind it; the row says "Saving" until the server answers, and if it fails the row comes back off with a message and Try again. Closing the tab while a score is still on its way asks first. Deleting a score works the same way, on the player tab, the kaiwhakawā tab and the Summary tab (which used to ignore a failed delete).
- **A save costs one request, not about seven.** It no longer re-reads the whole game, the player's records, every match in the database and the player list after each score. The rating is re-read only after a game result. Added events save in one round trip too.
- **Less load while nobody is scoring.** The 15 second check pauses while the phone is locked or the tab is hidden, and reads once the moment it is shown again. A check that finds nothing new no longer redraws the screen. The player list is read again only when a new player appears.
- **One read of a player's history, not three.** The Season PR, "new event unlocked" and the records list all come from it.
- **The screen no longer redraws every second.** The clock lives in the banner on its own, and the React Compiler now compiles the whole scoring screen. `node scripts/check-react-compiler.cjs` checks this and prints nothing when it holds.
- **Buttons show a press, and fast taps no longer zoom the page on an iPhone.** The sheets no longer blur the page behind them, which was slow on older Android phones.

## [0.47.0.1] - 2026-11-09

### Fixed
- **New icons for Zercher Dead, Kelly Snatch, Steinborn Lift and Arthur Lift.** Zercher was showing a pangolin. Kelly Snatch now shows the behind-the-back catch (hips high, head low, arms straight), Steinborn the bar tipping onto the back from its end, Arthur a split jerk with the bar behind the head.
- **Every event has its own icon.** Skullcrusher, Strict Curl, OH Tricep Extension and Overhead Raise had none and showed their emoji. Thirteen pairs of events shared one picture; one of each pair is redrawn (Butterfly Pose, Pancake, Cheststand, Cobra Pose, Deep Squat, Discus, Goal Kicking, Jump Rope, Nordic Curl, Plate Hold, Tī Rākau, Weighted Tuck, Underwater Swim, Repeat High Jump).
- **Kelly Snatch how-to and rules described the wrong lift** (a one-arm dumbbell or kettlebell snatch). They now describe the barbell snatched up behind the back and caught with hips high and head low (Tāne, 9 Nov 2026).

## [0.47.0.0] - 2026-11-03

### Changed
- **A game is ranked on colour score, one list for everyone** (Tāne, 3 Nov 2026). The game page, the Leaderboard tab of the scoring screen, the end of game screen, History, the kaiwhakawā's player card and "games won" on HOME all read the place from `player_game_colours`. Raw division places are gone from them. There is no overall place during a game, because a colour score needs a private bodyweight; the banner shows the player's own running colour score instead. Event lists still show raw scores by division.
- **Head-to-head handicap for age and sex** (`lib/contestHandicap.ts`). A game is played on rating minus handicap, so a child, a woman or an older player who beats someone with the natural edge earns a relative bonus. Age comes from the existing colour tables; the women's row is a draft for Tāne to check.
- **A loss never lowers a shown rating.** The rating shown is the best since the first game; a working rating still moves underneath it. A rated sport joins a domain only if it does not lower it, and another game never lowers a contest's game-day score.

### Fixed
- **The family form asked for sex and threw the answer away.** It now saves it, so a girl of 12 or over added by a parent gets the right list.
- **A girl's list got easier from 11 to 12,** because the sex and junior numbers multiply. From 12 to 16 it is never easier than at 11.
- **"Leading" on the live game strip is gone.** It ranked by placements that do not exist until a game closes, so whoever had played least led.

## [0.46.0.0] - 2026-11-03

### Changed
- **One list for everyone, scaled by sex and age** (Tāne, 3 Nov 2026). Women's lists are gone. `lib/scaling.ts` holds the numbers: from age 12, women have 80% of the load on lower body lifts and Olympic lifts, 70% on upper body lifts and carries, 80% on jumps, 12% more time on timed Endurance, and one colour on upper body events with levels. Age eases events with a number by a percentage, and sex and age multiply. Events with levels keep the colour table. `/grades` and the ladder note say so.
- **All levels and standards re-set from Tāne's reviewed workbook**, on all 154 events. Rating colours stay 500 to 1,600.
- **Distance events earn low colours on the metres alone**, in any time. The timed colours still need the full distance. Swim's reference is 400m, Burpee Broad Jump is an open distance on 100m, and Sandbag to Shoulder ranks on an estimated 1RM.
- Domains renamed: Body Awareness is Control, Aim & Precision is Aim.
- Renamed: Hollow Hold to Dragon Flag (moved to Calisthenics), Repeat Vault to Leapfrog (heights 25cm to 200cm), Steinborn to Steinborn Lift, Leg Ext Hold to Leg Extension Hold, Reverse Wrist Ext to Wrist Extension, Airsoft to Airsoft/Nerf.
- Moved: Chinups and Pushups to Calisthenics, Windshield Wipers to Stamina, Table Tennis to Coordination.

### Added
- 19 events, 154 in all: Overhead Press, Wrestler Pullover, Plate Hold, Weighted Tuck, Nordic Curl, Discus, Sprint Race, Hurdles, Hang, Skipping Rope, Underwater Swim, Cobra Pose, Butterfly Pose, Deep Squat, Bent Wrist Stretch, Shoulder Dislocate (back), Cheststand, Tī Rākau, Goal Kicking. 18 icons are stand-ins copied from a similar event.

### Removed
- 13 events: Clean & Press, Pause Chinup, Pullover & Press, Skull Hang, Hamstring Curl, Plie Squat, both wrist stretches, Breath Hold, and the four sprints. Their results stay, and no colour citing them is withdrawn.

### Fixed
- A stored level on an event that no longer has levels no longer grades, so an old Sandbag to Shoulder row cannot read as a 20-tonne lift before its migration runs.

## [0.45.0.0] - 2026-10-28

### Changed
- **The head-to-head rating gives every colour, Kiwikiwi to Taniwha** (Tāne, 28 Oct 2026). It gave only Poroporo and above, so a player who only plays the game had no colour from it until 1,100. The scale is extended downwards, not moved: Kiwikiwi at 500, a colour per 100 points, Kahurangi at 1,000 (where everyone starts), Poroporo still at 1,100 and Taniwha at 1,600, so every existing rating keeps its colour. One agreed game now gives a colour: about Kahurangi for a first win, Kākāriki for a first loss. An event's colour is still the higher of the drill (capped at Kahurangi) and the rating. `RATING_FLOOR` is now 500 (Kiwikiwi); the 1,100 anchor is `RATING_POROPORO`, and `ratingForRung` gives each colour's rating. The standards ladder names the rating beside each drill colour, and Wrestling lists all twelve.
- **Beat them, take their rating.** In a player's first ten games in a sport (`PROVISIONAL_GAMES`), a win over a higher-rated side lifts them to that side's rating: beat a Taniwha in your first game and you are a Taniwha (`nextRating` in `lib/headToHead.ts`). Plain Elo moved a newcomer about 39 points for it. Only a win does this; a draw or a loss is plain Elo, and the beaten player loses what Elo says against the newcomer's old rating.
- `GRADING_RULES_VERSION` bumped, so every player is rechecked and the new colours confer themselves.

### Fixed
- **The 22 Oct Teqball games rated nobody.** The winner named both opponents; both logged a plain Loss without naming the winner, so each game rested on one side's word and was never rated. A plain win, draw or loss logged at an official game without an opponent now backs the other side's record of that game when it says the same thing (`corroborate` in `lib/matches.ts`, read by `loadMatchesChecked`): same game, same sport, one record per plain result. The score sheet now asks a player to pick their opponent when they have not. No migration.

## [0.44.0.0] - 2026-10-27

### Changed
- **A head-to-head rating counts from the first game** (Tāne, 27 Oct 2026). Ten games in every sport took far too long. `MIN_RATED_GAMES` is now 1: the rating shows on the event button and can give a colour from a player's first agreed game. No single game can give a colour: everyone starts at 1,000, Poroporo needs 1,100, and one game moves a rating 40 at most, so the first rating colour takes about three wins over much stronger players or six over equals. The first ten games still move a rating twice as far (`PROVISIONAL_GAMES` in `lib/headToHead.ts`, which used to share the minimum's constant). Wrestling's "After 10 rated games" now reads "From a 1,100 rating". `GRADING_RULES_VERSION` bumped, so every player is rechecked.

### Added
- **Play the kaiwhakawā in a personal training session.** In an open training session the kaiwhakawā running it appears as the opponent on a Game rung or contest, the win, draw or loss is kept, and the game counts toward both players' ratings. Only that kaiwhakawā can be named; a game against anyone else is kept as a witnessed score and rates nobody. Migration `20261026220347_training_games_against_kaiwhakawa.sql` lets a match hang off a training entry with no session, allows a game result in an open training session (`guard_workout_entries_write`), and has `record_entry_match` stamp a training game confirmed by the kaiwhakawā, which `lib/matches.ts` counts as agreed. A training game has no game-day performance rating (Swiss). Applied and verified 27 Oct 2026, after the deploy; season board refreshed.

## [0.43.1.1] - 2026-10-21

### Fixed
- **Signed-in players could not load any page while Supabase was slow** ("Routing middleware for this page took too long to respond"). The middleware waits on `getUser()`, which only calls Supabase Auth when there is a login cookie, so signed-out browsers loaded and signed-in phones did not. On 21 Oct 2026 the project was throttled for Disk IO and every Supabase request hung. The call is now given 4 seconds; past that the page is served without a refreshed cookie and the next request tries again.
- The homepage's three community counts give up after 5 seconds, so a hung Supabase no longer fails the build (Next gives a page 60 seconds to prerender).

## [0.43.1.0] - 2026-10-21

### Fixed
- **Supabase warned that the project was draining its Disk IO budget.** The database is only 22 MB and sits in memory; the load was Realtime `postgres_changes`, which made the Realtime server poll the replication slot several times a second while any game screen was open (3.35 million polls since April). The scoring screen, the live leader on /leaderboard and the kaiwhakawā's score count now use Realtime Broadcast (`lib/liveSession.ts`): the scoring screen sends a "results changed" ping after every save or delete, and the other screens re-read. A ping never touches Postgres. The scoring screen's 15-second poll stays as the fallback. The `sessions` listener on the scoring screen is removed; `sessions` was never in the publication, so it had never fired. `__tests__/liveSession.test.ts` stops `postgres_changes` coming back.
- Migration `20261020212122_disk_io_broadcast_indexes.sql` takes `results` and `session_events` out of the `supabase_realtime` publication and adds the missing `session_id` indexes on both (`results` had been read by full scan 172,000 times). **Apply after the code deploys.** Rehearsed on 21 Oct 2026 in a rolled-back transaction: publication empty of both tables, both indexes created.

## [0.43.0.0] - 2026-10-20

### Changed
- **The age allowance is set per domain** (approved by Tāne, 20 Oct 2026, `AGE_ALLOWANCE_REVIEW.md`). It replaces the flat allowance (+1 at 40, +2 at 60 in every domain). Speed and Power get the most (½ at 40 up to 3½ at 75), the skill domains the least (nothing until 55), and nobody gets one at 35. Juniors get most in Maximal Strength, Power and Speed (3 under 12) and none in Flexibility. Halves are graded as the mean of the exact scores at the whole steps either side, so a half is worth half a colour, and the colour itself past the middle of one. The table is `lib/ageAllowance.ts`; `__tests__/ageAllowance.test.ts` pins it to the sheet. `GRADING_RULES_VERSION` bumped.
- Measured on live data before shipping (old rules against new, all 30 players): no overall colour moves. Three domain colours computed lower for one player born 1979 (Calisthenics, Flexibility, Body Awareness) and one for a junior (Flexibility); colours already conferred this year are kept, as rechecks never withdraw. Most 40+ exact overall scores drop by a few hundredths.
- **Under 12s share one list** (Tāne, 21 Oct 2026). Boys and girls who turn 11 or younger this year are graded on the boys' (Open) list, with the junior age allowance on top; from 12 the girls' list applies again (`ladderFor` in `lib/playerGrades.ts`). On 21 Oct 2026 every under 12 already graded on the boys' list (four have no gender recorded), so no colour moves.
- **Masters and Grandmaster are gone everywhere.** The public colours guide shows the age table. The standards ladder names the domain and the age ("Includes your Stamina age allowance: +1 colour at 57 this year"), and says where a half goes. Code no longer recognises the old division values ('Masters …', 'Grandmaster …', 'Youth'), which no row holds since `20261019214532`; the internal age bands are named Over40 and Over60 and only grade a player with no date of birth. The Annual Championship lists Men, Women and Juniors. The July 2026 championship winners on /schedule keep their Masters titles, as that is what they won.

## [0.42.1.0] - 2026-10-20

### Changed
- **"Continue with Google" no longer shows the Supabase address.** Players asked whether the sign-in was a scam because Google's account chooser said "continue to pvutdyosuhpwnklrpczu.supabase.co". The login, register and play pages now use Google's own sign-in button (`components/GoogleSignInButton.tsx`), which opens from allsport.nz, and hand Google's ID token to Supabase with `signInWithIdToken` (with a hashed nonce, `lib/googleSignIn.ts`). If Google's script cannot load, the old redirect button appears instead. The CSP allows only the `/gsi/` paths of accounts.google.com, and `Cross-Origin-Opener-Policy` is `same-origin-allow-popups` so the popup can return its token. The privacy page says Google's script loads on the sign-in pages, and drops `pending_session_code`, which is no longer written. **Needs** https://allsport.nz (and http://localhost:3000 for dev) under "Authorized JavaScript origins" on the Google OAuth client before it is deployed.

## [0.42.0.0] - 2026-10-20

### Changed
- **The age allowance comes from your date of birth, not your division** (Tāne, 20 Oct 2026). Colours are graded on the age you turn in the year being graded, one age for the whole year, so a 40th birthday counts from 1 January and a junior moves to the adult standards in the year they turn 17. It used to be read from the division name, which only a kaiwhakawā could change: one Women's player who turns 40 this year had no allowance. Each game is priced on the age for its own year, so a birthday never re-prices last season. The bands themselves are unchanged (`ageBand` in `lib/grading.ts`, `ageInYear` in `lib/seasonYear.ts`, `playerInYear` in `lib/playerGrades.ts`). `GRADING_RULES_VERSION` bumped so everyone is rechecked.
- **Masters and Grandmaster are no longer divisions.** Adults of every age compete as Men's or Women's, because the age allowance is in the colour standards. The scoring board loses its Masters and 60+ chips and "1st Masters" badges, the leaderboard loses its four age tabs, and sign-up writes Juniors, Men's or Women's only. Juniors keep their age groups.
- Migration `20261019214532_age_not_a_division.sql` (applied 20 Oct 2026 after the deploy, with `20261019003642` just before it, both ledgered and verified live): adds `players_public.birth_year`, folds the 7 Masters players into Men's and Women's (pre-image in `players_division_archive_20261019`), limits `players_division_check` to Juniors, Men's and Women's, and schedules `roll_juniors()` daily with pg_cron to move juniors up in the year they turn 17. Rehearsed in a rolled-back transaction on 20 Oct 2026: 7 rows archived, Juniors 8 / Men's 6 / Women's 16, all 30 dates of birth gave a birth year, cron job scheduled. Apply `20261019003642` first (still unapplied on 20 Oct); this one then replaces its constraint.

### Added
- **The standards ladder says when it includes an age allowance**, for example "Includes your age allowance: +1 colour (40 or over this year)."
- `AGE_ALLOWANCE_REVIEW.md`: a draft, unreviewed age table by domain for adults and juniors, for Tāne to settle before it replaces the flat allowance.

## [0.41.4.0] - 2026-10-19

### Fixed
- **Google sign-ups could finish registering with no division.** Step 2 (where Google players give their date of birth and division) only checked for a username, so a player who left either blank reached "Create account" and the save failed with `players_division_check` on an empty division. Step 2 now needs a division before Next, and asks the same division question as step 1, including the "Another answer" pick it was missing.
- **Players aged 60 and over could not register.** The database's division check spelled the 60+ divisions "Grandmasters Men/Women" while the app writes "Grandmaster Men/Women", so the profile save failed with `players_division_check`. Migration `20261019003642_grandmaster_division_spelling.sql` swaps the constraint to the app's spelling (no existing row used either). `__tests__/divisionCheck.test.ts` pins every division the register form can produce to the constraint.

## [0.41.3.0] - 2026-10-19

### Added
- **Search and sharing.** How to Play, Events, Koha and Supporters have their own titles and descriptions in Google results (they used the home page's). Links shared on Facebook, WhatsApp and Messenger now show the AllSport logo card (`public/og-image.png`, made by `scripts/gen-logo-assets.mjs`). The home page carries schema.org structured data with the HQ address and the three weekly game times, read from `lib/schedule.ts` (`lib/structuredData.ts`).

## [0.41.2.0] - 2026-10-19

### Fixed
- **Google search duplicates** (Search Console, 19 Oct 2026: "Duplicate without user-selected canonical"). Every public page now declares its canonical allsport.nz address, each event guide page has its own title and description instead of the home page's, and allsport.vercel.app redirects permanently to allsport.nz. "Page with redirect" is expected: www, http, /groups and /log redirect on purpose.

## [0.41.1.0] - 2026-10-18

### Changed
- **Chin Hang and Skull Hang colours retuned up** (Tāne, 18 Oct 2026): Taniwha is now a 5s Banded Hands-Free hold (D6). Parahi and Hiriwa are One-Hand Banded (D4), Kōura and Uenuku One-Hand (D5). The unassisted hands-free hang (D7) sits above Taniwha with no colour of its own. `GRADING_RULES_VERSION` bumped, so every player is rechecked and can earn the higher colours from holds already logged; nothing is withdrawn.

## [0.41.0.1] - 2026-10-18

### Changed
- **Migration `20261017234440_chin_skull_hang_one_hand_banded.sql` is applied** (18 Oct 2026, after the deploy, `db query --linked` plus the ledger row). Rehearsed first in a rolled-back transaction. One Chin Hang result moved from D4 to D5 with its time kept. Verified as `authenticated` in a rolled-back transaction: an old-ladder One-Hand Chin Hang at D4 is refused, and the new D4 and D7 levels are accepted. Leaderboard refreshed (29 players, 0 failed); rechecked 18 Oct 2026: every stored game total matches a fresh dry run.

## [0.41.0.0] - 2026-10-18

### Added
- **Swiss one-on-one contests** (Scoring v2 step 5, decisions 4, 13 and 14; redesigned with Tāne 18 Oct 2026, no Ready button). In Wrestling, Mas Wrestling, Arm Wrestling, Tae Kwon Do, Fencing, Tag and Speed Chess, players play their first match against anyone. After that the scoring sheet shows **Play next**: up to three opponents with a record like theirs today (winners play winners), not met yet today, safe to meet, and seen in the contest in the last 15 minutes. Tapping a name fills in the opponent. **Unbeaten today** names whoever has won and not lost. Suggestions count a match as soon as either side records it.
- **Safety.** Contact events match within an age group (U12, 12–15, 16+), within 15% of the day's bodyweight, and the same sex except under 12 or where the kaiwhakawā allows mixed; no bodyweight, no match. Fencing and Tag match by age group; Speed Chess has no limit. The opponent picker crosses out anyone not safe, and a result against them cannot be saved.
- **Kaiwhakawā:** the day's table for the contest, Unbeaten today, and the mixed switch on contact events.
- **Migration `20261015011537_swiss_contests.sql`**: `session_events.contest_mixed`, `contest_safe_opponents()` (returns the ids a player may meet; ages, sexes and bodyweights never leave the database) and `set_contest_mixed()` (kaiwhakawā only). **Applied 18 Oct 2026, before the deploy** (`db query --linked` plus the ledger row) and verified as `anon` and `authenticated`.

### Changed
- **A contest's game-day score is the performance rating** for that game: the opponents' average rating before the game plus 400 × (wins − losses) / games, on the colour scale (1,100 = Poroporo 7, 100 a colour, 1,600 = Taniwha 12, never below 4). It replaces win 6 / draw 5 / loss 4 wherever a player has a confirmed game in that contest; older games keep 6/5/4. Conferred rating colours are unchanged. `GRADING_RULES_VERSION` bumped, so every game total is republished.

## [0.40.0.0] - 2026-10-18

### Changed
- **Chin Hang and Skull Hang have a One-Hand Banded level** (Tāne, 18 Oct 2026). The step from two hands to one was too large, so one hand with band assistance now sits at D4 (One-Hand Banded Chin Hang, One-Hand Banded Hang). One-Hand moves to D5, Banded Hands-Free to D6 and the free hang to D7.
- **Colours stay on the same movements:** Parahi is still a 5s one-hand hang, Taniwha still a 5s free hang. The new level has no colour of its own; it is the step between Poroporo and Parahi.
- **Migration `20261017234440_chin_skull_hang_one_hand_banded.sql`** moves every stored score on the old D4 to D6 up one level (+10000, name and time kept), with a pre-image, and adds both events to `enforce_relevelled_ladders`. DEPLOY THE CODE FIRST, then apply it, then run `scripts/refresh-leaderboard-scores.ts --apply`. Until it runs, an old D4+ row shows one level low and grading ignores it, so nothing is conferred wrongly.

## [0.39.1.0] - 2026-10-15

### Changed
- **Groups are called hapū** (Tāne, 15 Oct 2026): the page is `/hapu`, and the More menu, HOME link, page text and messages all say hapū. `/groups` redirects there. The database keeps its English names (`groups`, `group_members`, `group_board()`).
- **Migration `20261015004143_scoring_v2_groups.sql` is applied** (15 Oct 2026, `db query --linked` plus the ledger row). Verified in production in a rolled-back transaction: anon reads the board but not memberships or names, a player can start a hapū and ask to join, a direct insert is refused by RLS, an invite waits for the player, and only the leader can close it.

## [0.39.0.0] - 2026-10-15

### Added
- **Groups: schools, clubs and whānau** (Scoring v2 step 4, decisions 10 to 12). `/groups` shows the public board and lets a signed-in player find, ask to join, or start a group; `/groups/[id]` shows the members. Also in the More menu and HOME links.
- **One group of each kind per player.** The leader approves requests. A leader (a teacher adding a class) can invite by username; the player or their parent says yes before they join.
- **The board ranks by average improvement per active member:** the member's game colour score, the average of their last three games this season after their first, minus their first, in colours. Active = 3+ games. Tāne chose game score over the exact overall on 15 Oct 2026, because the overall also rises just from trying more events. Rule in `lib/groupBoard.ts`.
- **Privacy:** the public board shows groups only. Inside a group, members and the leader see names, and an under-13 in a school group reads "First L." to other members. A leader gets no access to bodyweights or wellbeing.
- **Migration `20261015004143_scoring_v2_groups.sql`**: two tables with read-only RLS, writes through SECURITY DEFINER functions only. Apply it FIRST, then deploy; until it runs the page says "Groups are not live yet". Rehearsed in PGlite with stub tables.

## [0.38.0.0] - 2026-10-15

### Added
- **PRs counted** (Scoring v2 step 2, decision 9). The game report and the session-end screen say "N PRs today"; HOME's stat line counts **PRs this year** (it was a lifetime count). Display only.
- **PRs are worked out from the scores** (`lib/prCounts.ts`), in the order they were set, with the scoring screen's own rule (`isNewPR`): one PR per event per game or workout, only when it beats every earlier sitting, never a first attempt, voided games left out. The report's PR tags use it too, not `results.is_pr`, which froze when lifts moved to estimated 1RM.
- **Ghost marker on HOME** (decision 8): each domain row shows last year's exact score faintly ("2026: 5.8"), so the 1 January reset leaves a line to climb back to.
- **Honours on the profile** (decision 8): every year's overall colour, games, PRs and best domain colour, newest first, kept for good.

### Fixed
- The game report showed "+½" beside any event whose exact score was not whole; it now shows the exact score ("Poroporo 7.2").

## [0.37.0.0] - 2026-10-15

### Changed
- **Exact scores under the colours** (Scoring v2 step 1, Tāne 15 Oct 2026; every decision in `SCORING_V2_PLAN.md`). Each event now scores its colour plus how far toward the next line, on the same 0–12 scale: 35 reps between Kōwhai's 30 and Kākāriki's 40 is 4.5. Colours, standards and age shifts are unchanged; the whole part is always the colour held, and an exact score is never conferred.
- **Game colour totals and season places use exact scores**, floored to tenths (what `colour_total numeric(4,1)` holds), so games rarely tie. No migration. Run `scripts/refresh-leaderboard-scores.ts --apply` after the deploy to recalculate 2026.
- **Domain colours are the exact average of the best six, rounded down**, so progress inside a colour can lift a domain. `GRADING_RULES_VERSION` bumped, so every player is rechecked; conferred colours never drop.
- **Two-part events** (loads with a time, reps or distance) take the weaker part's progress toward the next colour. The half step stays as a floor, because on ladders where every colour asks the same 30s the weaker part is always the time.
- **Head-to-head rating colours are exact** (1,150 is 7.5). Game-day results still score 6/5/4 until the Swiss contests (step 5).
- **HOME and My Events show the numbers:** the overall, each domain and each event carry their exact score beside the colour name, one decimal rounded down.

## [0.36.0.0] - 2026-10-15

### Added
- **Four arm events in Stamina** (Tāne, 15 Oct 2026): **Skullcrusher**, **Strict Curl**, **OH Tricep Extension** and **Overhead Raise** (straight arms from the thighs to overhead). Each is load, then reps in 2 minutes, like Reverse Wrist Ext; any kit, and the load entered is the total lifted. The roster is 148 events; Stamina holds 18.
- **Draft colour standards for all four**, as a share of bodyweight on the day, men and women split, marked UNREVIEWED in `GRADING_STANDARDS_REVIEW.md`. `GRADING_RULES_VERSION` bumped.
- **Migration `20261014222805_stamina_arm_events.sql`** re-seeds `event_domains` with 148 rows. Until it runs, a workout entry for a new event is refused and a colour citing one cannot be conferred. Deploy the code first.
- No icons yet: the four show the emoji fallback until `public/event-icons/{slug}.png` files are added.

## [0.35.3.0] - 2026-10-14

### Changed
- **/koha is about a third of its old length** (Tāne, 14 Oct 2026): give, where it goes, coaching, our thanks. The "What is koha" block and the bottom Join CTA are gone.
- **The account number is on the page** (02-1268-0168239-000) with a copy button, and the IRD line says we are an approved donee.
- **Where it goes shows the three current campaigns:** weekly games at HQ (players' koha only), Wheels for AllSport ($7,000 of $40,000, thanks to Lion Foundation) and AllSport in Schools ($5,300 from Sport Canterbury for a Term 1 pilot).
- **Personal coaching is its own offer**, recommended koha $40 for 30 minutes or $60 for an hour, not a donation tier.
- **The thank-you ladder is five tiers, shared with /my-koha** (`lib/kohaTiers.ts`): Supporters Wall, Sticker Pack $100+, Colours Tee $250+, Colours Hoodie $500+, AllSport Comes To You $2,000+. The referral path is off until players can share an invite link. /my-koha's emoji tier icons are replaced by a colour bar.

## [0.35.2.0] - 2026-10-14

### Changed
- **Hero line** now reads "The sport about getting good at EVERYTHING!" (Tāne, 14 Oct 2026).
- **"Free to play · koha welcome" is a bordered pill exactly as wide as the Play button**, sitting square beneath it.
- **`/events` rebuilt around icons.** A strip of domain icons jumps to each domain; each domain is a grid of event tiles with their icons. The raw input-mode labels and level counts are gone. The homepage's "Full event guide" link opens the page at the domain you were looking at.
- **Event pages are the icon, How To and Rules only.** The video placeholder, scoring method, level list and personal best card were removed (`PersonalBestCard.tsx` deleted; levels and records still show where players score and on /prs).
- **One-line How To and Rules on every event page** (`lib/eventSummaries.ts`, all 144 events). The full text in `lib/eventData.ts` is unchanged and still shows on the scoring sheet. A test fails if an event is added or removed without its line.

## [0.35.1.0] - 2026-10-14

### Changed
- **How to Play is four pictures, not thirteen screens of text** (Tāne, 14 Oct 2026). A photo hero with "10 events, 100 minutes, 1 game", the ten domain icons, a three-step game diagram, the colour ladder from Mā to Taniwha, and a first-game checklist. The event lists, divisions table and colour rules moved off it: they live on `/events` and `/grades`.

### Fixed
- **How to Play said the lowest total placement wins.** Since v0.22.0.0 a game is won on colour total; it now says "Highest colour WINS!"

## [0.35.0.3] - 2026-10-14

### Changed
- **Homepage copy** (Tāne, 14 Oct 2026). The site title is now "AllSport | Get good at EVERYTHING!". The tagline reads "10 Events, 100 Minutes, 150+ Sports & Exercises" in the hero, footer and search description. The hero line is "The sport about being good at EVERYTHING!", and the "Koha only" pill under the buttons is now the line "Free to play, koha welcome".
- **The numbers bar shows 150+ Sports & Exercises** in place of the raw event count.
- **2026 Games champions** (Bodak, Naybay, Lennox) are listed above the Selwyn Winter Jam champions.
- **"What is AllSport" headline**: Learn your stats, earn your colours, get good at EVERYTHING! The two paragraphs under it are gone; the headline stands alone with the Learn The Rules button.

### Added
- **The ten domain tiles open** to show that domain's events with their icons, each linking to its event guide. One domain is open at a time.

## [0.35.0.2] - 2026-10-14

### Added
- **`/sitemap.xml` and `/robots.txt`** for Google Search Console. The sitemap lists the public pages and all 144 event guides. robots.txt keeps search engines out of player, kaiwhakawā and API pages, and out of `/leaderboard` because it lists players by name, juniors included.

## [0.35.0.1] - 2026-10-13

### Changed
- **New tagline: "100 Minutes, 10 Events, 150+ Sports & Exercises"** (Tāne, 13 Oct 2026). It is the site title Google shows, the homepage headline, the footer line and the start of the search description, replacing "One Sport, Every Sport".
- **The schedule is the Game Schedule**: its heading, its "Weekly Games" tag, and its own page title and description. It had no title, so Google wrote "session schedule" from the page.

### Fixed
- **Google showed the Vercel triangle for allsport.nz.** www.allsport.nz served the site too, so Google indexed it as a second site with the old create-next-app favicon. It now redirects permanently to allsport.nz.
- **A 192px icon for Google Search**, which wants a square icon at a multiple of 48px; 32px was too small for it. Generated from the same colour swirl by `scripts/gen-logo-assets.mjs`.

## [0.35.0.0] - 2026-10-13

### Changed
- **Colours are earned per calendar year** (January to December, NZ time; Tāne, 13 Oct 2026). On 1 January every domain starts again on Mā, graded only on that year's results and logged training. Last year's colours stay on record, and HOME shows them under this year's colour ("2026: Kōwhai").
- **The games cap counts that year's games**, on the same table (Taniwha needs 100 games in a year).
- **A head-to-head rating stays lifetime**, but its colour only counts in a year the player has played that sport.
- **The leaderboard has a tab for each year**: that year's season points, conferred colours and games cap. The kaiwhakawā Players tab and the family chips show this year's colours.
- **Late scores still count for their own year.** In the first 14 days of January the colour check also grades last year, so a 31 December game typed in on 2 January confers its 2026 colour. A result belongs to the NZ day it was played, a logged entry to the day it was trained.
- A kaiwhakawā deleting a logged score re-judges the colour year that score counted in. The release panel lists this year's colours.
- My Events labels an event's colour with its year, and the "From all your results" note is gone. The /grades guide, the homepage, How to play and the privacy page say colours are earned per year.
- `GRADING_RULES_VERSION` bumped, so every player is rechecked once.

### Migration
- `20261012230318_yearly_colours.sql` (part A): `grade_awards.season_year` and `grade_withdrawals.season_year`, backfilled from the NZ year of `conferred_at` (all 2026), with a trigger filling them on any insert that leaves them out; a unique key on (player_id, domain_number, rung, season_year); `confer_grade` checks "already holds a higher colour" within this year and conflicts on the year key; `leaderboard_page()` returns conferred colours per year. Keeps the old lifetime key.
- `20261012231444_yearly_colours_drop_lifetime_key.sql` (part B): drops the old `UNIQUE (player_id, domain_number, rung)`, so a colour can be earned again next year. **Must be applied before 1 January 2027.**
- Applied together after this version deployed, and verified 13 Oct 2026 (131 awards and 4 withdrawals, all 2026; old key gone, year key in place).

## [0.34.2.1] - 2026-10-13

### Fixed
- **My Events no longer counts voided games.** A score from a game a kaiwhakawā voided was still shown as a personal best; it is now left out, by the same rule the colours use.
- **My Events reads every result.** The server returns at most 1000 rows a request, so a player with more lost their oldest bests, and the short distance efforts kept as records were the first logged rows cut. Both reads now page (`lib/allRows.ts`, shared with the activity report).
- **The Standards ladder under an event reads every year's results**, as the colour line above it does, so on the year tab the two never name different colours.
- **Wins belong to the profile they were loaded for.** After switching family profiles, a failed wins read could leave the previous child's wins on the page.
- A failed results read now says so, instead of showing every event as not played.
- The "events won" total counts only events on the current roster, matching the domain counts.
- **Icon versions bump themselves.** `ICON_VERSION` is a hash of the icon files made at build time, so a new icon reaches phones that cached its 404 without anyone remembering to bump it.

## [0.34.2.0] - 2026-10-13

### Changed
- **Home page rebuilt around real games.** The hero now sits over a silent ten second loop cut from the 2026 showcase film (footage only, 1.9 MB, started after load and never for reduced motion or data saver; the poster still paints first). Below it: a live "next game" line, community counts (players, games played, scores logged, read hourly from the public tables), the Winter Jam champions, the ten domains as icon tiles, a strip of six stills, the full film with sound ("AllSport in one minute", loads only on play) and the team photo behind the closing call.
- **Shorter public pages.** Home, How to Play, Schedule and Koha cut to one idea per line. How to Play goes from seven steps to five and drops the kaupapa block the home page already carries. Schedule's session cards are one line, the venue gets a Get Directions button, and the Championship (now at AllSport HQ) comes before the Winter Jam recap. Koha says the tax rebate once.

### Added
- **How to give, on /koha.** Account name, account number and reference, reached from a Give Koha button in the hero. The account number is not in the code yet; until it is, that card offers an email instead.

## [0.34.1.0] - 2026-10-13

### Changed
- **My Events shows colours, not domain hues.** Each domain name is painted in the colour held there (the same rule as HOME), with the colour's name under it; Mā stays white. Event and domain icons are grey, PBs white, and an event that has earned a colour carries a small circle by its name.
- **An open event shows its colour and its top three.** The colour line says the colour, or why there is none (needs bodyweight, exempt, rated games still to come), and notes a half step. Then the three best results, with "Show all" for the rest, and the Standards toggle. The list of every level of the ladder is gone; distance events keep their best at each distance.
- **"Played only"** hides the events with nothing on the chosen year tab.
- The "How a win counts" note is behind a ? beside the win count, and the WON and CHAMP badges are white, no longer the amber of Karaka.
- The "Strongest to weakest" Top % chart, the "Avg" place column, the input-mode label and the D1–D12 tag are gone. The page no longer downloads the stats bundle the chart needed.

### Fixed
- **Event icons that still showed an emoji.** All 144 icons exist, but the site cached a missing icon for a week, so a phone that looked before v0.33.1.0 kept the emoji. Icon addresses now carry a version (`ICON_VERSION` in `components/EventIcon.tsx`); bump it whenever icons change.

## [0.34.0.0] - 2026-10-12

### Changed
- **The 12 Oct 2026 standards review.** New colour standards on most events, compiled from `GRADING_STANDARDS_REVIEW.md`. Lifts: the men's ladders start lower (Kiwikiwi now asks for a small load, e.g. 0.1× bodyweight on Deadlift) and top out lower on most lifts (Deadlift Taniwha 2.25×, was 2.4×). The women's lists were scaled from the new men's lists, keeping each event's old gap between men and women (about two thirds on lifts, about 12% slower on runs and ergs). Running, Ski Erg, Row Erg, Walking and Scooting are a little softer at the top; Cycling's times are for 1km on grass. Holds on the calisthenics and balance ladders now step in 5s and 15s, flexibility ladders in "any" and 1:00. Toe Lift asks for 5s and 15s holds. Breath Hold tops out at 2:30 (was 4:00).
- **Loads as a share of bodyweight.** Glute Thrust, Leg Ext Hold, Tibialis Curl, Reverse Wrist Ext and the three carries write their loads like the lifts ("0.25× BW · 30s"), read in kilograms at the bodyweight declared on the day (to the nearest 0.5kg). The scoring screen now asks for the day's bodyweight on these events too; without one the event counts as unmet, as for a lift.
- **Carries are the official 200m, timed.** A carry colour is that share of bodyweight carried the full 200m inside the colour's time ("0.5× BW · ≤ 2:00"). Ranking is unchanged (heaviest, then furthest, then fastest), so no stored carry changes. A half colour on a carry is a higher colour's load over the 200m within twice its time.
- **Swim ranks on 200m** (was 100m). No swim had been scored.
- **New levels** on Repeat Vault (adds Chest and Head), Calf Raises (adds Single Leg Calf Raise), Side Bend, Plie Squat, Seiza, GHD Situp (Crunch, Sit Up, GHD Situp), Clap Pushups, Forward Fold, Full Bound Twist and Diving; Pushups D1 is now Elevated Knee Pushup.
- **High Jump is scored by levels**: the bar set against the body (2 Feet Hop, 1 Foot Hop, Ankles up to Neck), scored on successful jumps. Its two old results in centimetres cannot be placed on that ladder and are archived by the migration.
- **"Any" in the standards sheet.** `D3 · any` means the level done at all (any reps, any hold, any time). `any` on Breath Hold is any hold.
- A raised standard never takes back a colour already conferred; a lowered one confers on the next recheck (`GRADING_RULES_VERSION` bumped).

### Migration
- `20261012004834_levels_review_12_oct.sql`: moves the stored scores on the re-levelled events onto their new levels (GHD Situp's 5 and one Seiza score move down a level, Forward Fold's Standing · Bent Knees becomes Bent Leg Fold and Standing · Straight becomes Straight Leg, Repeat Vault and Seiza levels are renamed), archives the two High Jump heights, and redefines `enforce_relevelled_ladders` with the new ladders. Applied and verified 13 Oct 2026 after the deploy (26 results moved, 2 archived), and the season board refreshed.

## [0.33.1.0] - 2026-10-12

### Added
- **Icons for the 23 events that had none.** Animal Crawl, Back Extension, Calf Raises, Clap Pushups, Cornhole, Diving, Glute Thrust, Hollow Hold, Loaded Lunge, Mas Wrestling, Obstacle Course, Plie Squat, Poi, Pullover & Press, Reverse Maltese, Reverse Wrist Ext, External Wrist Stretch, Seiza, Skull Hang, Steinborn, Swim, Water Polo and Internal Wrist Stretch now show their pictogram instead of an emoji.

### Changed
- **Reverse Wrist Ext's slug is now `wrist-extension`** (was `reverse-wrist-extension`), to match its icon. The name and ladder are unchanged. Migration `20261012000618` repoints every stored slug (results, workout entries, plans, exemptions, aliases, colour awards) and re-seeds `event_domains`: deploy the code first, then apply it straight after.

## [0.33.0.0] - 2026-10-12

### Added
- **Half colours on weight-and-time, weight-and-reps and carry events.** Lifting the weight of a higher colour while falling short of its time, reps or distance now earns half a colour below that colour, as long as the effort reaches at least half of that time, reps or distance. Glute Thrust 180kg for 25s (Taniwha's weight, short of its 30s) is worth Uenuku and a half, where it used to earn only Kiwikiwi; Toe Lift 5kg for 45s (Parahi's weight, short of its 60s) is worth Poroporo and a half. The half counts in the domain colour (best six) and in a game's colour total, so on the season board. It is credit, not a colour: the colour held on the event still needs both halves of the standard. The game report shows it as "+½". Game colour totals can now end in .5, so migration `20261010021800` changes `player_game_colours.colour_total` to `numeric(4,1)`: apply it BEFORE deploying, then run `scripts/refresh-leaderboard-scores.ts --apply`.

## [0.32.0.0] - 2026-10-09

### Changed
- **A short distance effort now ranks on its estimate.** A 500m row on Row Erg predicts its 1km time and that estimate ranks, in a workout and in an official game alike. Any effort that covered the full distance (1km, or 100m for Swim and Animal Crawl) always ranks above any estimate, however fast. An estimate never earns a colour: the entry sheet says which colour it points to ("That is a Kōwhai pace: go the full 1km to earn it"). Efforts under a quarter of the distance (250m, or 25m) are still saved as training. Short efforts already saved as training are re-scored by migration `20261008223803`.

### Fixed
- **A distance score from before 5 Oct can no longer give a colour.** For a day after v0.28.0.0 went live, old Running, Cycling and erg scores (still in their old distance-ladder form) were read against the new 1km standards and graded Taniwha, which gave Endurance colours no score supports (reported as Uenuku with no Uenuku score). Grading now refuses a distance score outside the current encoding. The colours already conferred in that window are taken back by `scripts/withdraw-gap-colours.ts` (dry run first).

## [0.31.0.0] - 2026-10-08

### Added
- **Records at each distance.** Distance events now keep a best at several distances instead of one top-five list. Running, Cycling, Ski Erg, Row Erg, Scooting and Walking keep 250m, 500m, 1km, 2km, 5km and a "5km+" record for the longest effort over 5km. Animal Crawl, Swim, Farmer Carry, Sandbag Carry and Weighted Drag keep 25m, 50m, 100m, 200m, 500m and "500m+". An effort between two distances counts at the shorter one, on the time it predicts there (a 700m row in 2:20 is a 500m record of about 1:40). On a carry the heavier load wins, then the faster time. Animal Crawl keeps its records per crawl. The entry sheet shows the records at hand, and My Events lists all of them.
- **A short training effort now sets a record.** A 500m row in a training session still does not rank or count for colours, but it is your 500m record. The hint under the distance says which record it counts for. On My Events, an event with only training efforts now opens to show them (marked TRAINING) instead of reading "not played".

### Changed
- **Animal Crawl ranks on 100m, not 25m.** Colours and game places need a crawl of 100m or more, ranked on its predicted 100m time. The draft crawl standards were carried to 100m (still unreviewed). No crawl had been scored yet, so no score changes.

## [0.30.0.1] - 2026-10-08

### Fixed
- **A short distance effort can be saved in a personal or training session.** A 500m row on Row Erg left Submit greyed out, because an effort under an event's reference distance cannot predict a ranking time. It now saves as training ("500m · 1:47 · training"): it shows in the session but never ranks, grades or counts as a record. The same applies to every open distance event (Running, Cycling, Ski Erg, Row Erg, Scooting, Swim, Walking, Animal Crawl) and to events added at a game. An official game result still needs the full reference distance.

## [0.30.0.0] - 2026-10-06

### Added
- **144 events.** Sixteen new events from Tāne's list of 6 October:
  - Maximal Strength: **Steinborn** (estimated one-rep max, like the other lifts) and **Glute Thrust** (a weighted hold: heaviest load, then longest hold).
  - Stamina: **Reverse Wrist Ext** (heaviest load, then most reps).
  - Power: **Clap Pushups** (five levels, most reps), **Triple Jump** (furthest jump) and **Mas Wrestling** (win, draw or loss).
  - Speed: **400m Sprint** and **800m Sprint** (win, draw or loss, time kept alongside).
  - Endurance: **Obstacle Course** (win, draw or loss, time kept), **Swim** (any distance from 100m, ranked on its predicted 100m time) and **Walking** (any distance from 1km, ranked on its predicted 1km time).
  - Body Awareness: **Diving** and **Poi**. Coordination: **Water Polo**. Aim & Precision: **Cornhole** and **Airsoft**. Each has a ladder of levels topped by a Game.
- **Triple Jump's seven old results count again**, and Cornhole's four old games move onto its new Game level.

### Changed
- **Wrestling is a Power event and Australian Football a Speed event.** Their scores move with them. No colour anyone holds rests on either event, so no colour changes hands.
- Everyone's colours are rechecked once.

The levels and colour standards for the new events are a first draft, marked UNREVIEWED in both review sheets. Eleven of the new events have no icon yet and show an emoji until they do; the 400m and 800m Sprints borrow the old 400m race icon.

## [0.29.0.0] - 2026-10-05

### Added
- **The colour standards, in game and on My Events.** Each event shows what every colour, Kiwikiwi to Taniwha, takes on your own ladder (your sex, with your age allowance), in the event's own units. In a game it is a Standards section under HOW TO; on My Events it is a Standards toggle under each event. Strength shows the multiple of your bodyweight and asks for your bodyweight to show the weights. Win/draw/loss events show their drill scores up to Kahurangi, then the rating each higher colour needs.
- **My Events lists every level.** Each event with levels now shows the whole ladder, named ("D3 · Feet elevated"), with "No record yet" on the levels you haven't played. The entry sheet still lists only the levels you've played.

### Changed
- **Win, draw and loss events show their colour in a live game.** The button turns Kahurangi for a win, Kākāriki for a draw and Kōwhai for a loss, or your rating's colour if that is higher, the same colour the game report pays. Under the score it says how many games you still need for a rating ("7 games to a rating"), or your rating once you have one ("Rating 1,148"). A game only counts once both players have recorded it or a kaiwhakawā has settled it. Personal games show the same line but keep their colour as it was.
- **The entry sheet's "Rules & standards" heading is now "Rules"**, since it holds the rules text.
- **Every event button names its own domain.** The domain headings between events are gone; each button carries its domain ("4 · Speed") on its second line, so the buttons all line up and are the same height. Added events no longer indent.
- **One order on every play screen.** Personal games and kaiwhakawā training sessions now list events in domain order, the same as a live game, and a row no longer jumps to a "Scored" list when you score it.

## [0.28.2.0] - 2026-10-05

### Changed
- **Repeat Vault is a vault now, not a jump.** An attempt is 10 vaults over the bar, back and forth, with at least one hand on the bar each time. Any vault style counts. Fastest time for 10 vaults at your bar height wins.

## [0.28.1.0] - 2026-10-05

### Changed
- **Compression is called L-Sit again.** Same levels (Curl Up to V Sit), same scores and colours; only the name changes.

## [0.28.0.0] - 2026-10-05

### Changed
- **The 5 October difficulty review is in.** New levels on 24 events, Repeat High Jump renamed Repeat Vault, Chinup Contest renamed Chinups, and Aerobic Endurance renamed Endurance. (Lunges and Shoulder Dislocate, also on the sheet, already went in 0.27.0.0, and L-Sit Hold's levels are the Compression ladder from that release.)
- **Runs, rides, ski, row and scooting take any distance and time.** Your effort ranks on the 1000m time it predicts, so the best effort wins: a 4:00 kilometre beats a 15:00 3km (which predicts 4:41). Anything shorter than 1000m does not count. Animal Crawl works the same way over 25m, with the crawl style as the level.
- **Sandbag Carry, Farmer Carry and Weighted Drag take any load, distance and time.** The heaviest load wins, then the furthest distance, then the fastest time.
- **Tibialis Curl takes any load and reps.** A heavier load always wins, and reps break a tie.
- **Thirteen contests are win, draw or loss only:** Arm Wrestling, Tug of War, 100m Sprint, 200m Sprint, Tag, T-Race, Beach Flags, Rats & Rabbits, Capture the Flag, Kabaddi, Speed Chess, Tae Kwon Do and Fencing. Their colours come from head-to-head games. The races can record a time alongside the result, but it does not decide anything.
- **Javelin and Shotput are one implement each,** and the furthest throw wins.
- **New colour standards** for every event whose levels or format changed. They are drafts and need Tāne's review (see `GRADING_STANDARDS_REVIEW.md`).

### Removed
- **Scores on levels that no longer exist are archived**, as the review asked ("remove historical scores that conflict"): for example Criss-Cross and Double Under on Jump Rope, the sprint drills, the lighter javelins and the 250m and 500m runs. They are kept in archive tables, not deleted outright.

### Fixed
- **An out-of-date app can no longer save a score in the old format** on any event changed here: the server refuses an old level, a level on an event that no longer has levels, or a contest score that is not a win, draw or loss, and asks you to refresh.

## [0.27.0.0] - 2026-10-05

### Added
- **Three new holds.** Back Extension (Bird Dog to Straight Arm Ext) and Hollow Hold (Knee Plank to Dragon Flag) in Stamina, and Reverse Maltese (High Ring Lean to Tuck R Maltese) in Calisthenics. Longest hold at your level wins.

### Changed
- **Anaerobic Endurance is now Stamina.** Same domain, same events, same colour; old game reports show the new name too.
- **Four events renamed, with all their history kept:** L-Sit Hold is Compression, Pushup Contest is Pushups, Wrist Stretch is Internal Wrist Stretch, and Reverse Wrist Stretch is External Wrist Stretch.
- **New levels on five events.** Compression runs Curl Up, V Up, Tuck Hold, L Sit, V Sit, all holds. Pushups runs Hands Up Knee Pushup, Knee Pushup, Elevated Pushup (hands on a box), Pushup, 1 Arm Pushup. Calf Raises adds the en pointe Toe Calf Raise. Both wrist stretches start hand assisted and finish in a plank. Scores already on these events move to the matching new level, so nobody loses a score or a place.
- **Pushups colours fit the new levels.** Kākāriki is now 10 Elevated Pushups (6 for women), so the new level has a colour of its own. The new and re-levelled events' colour standards are drafts, to be reviewed after a trial.

### Removed
- **Lunges, Ab Rollout and Shoulder Dislocate are off the roster.** Old scores stay in your history. A colour you earned partly on one of them is kept, and a kaiwhakawā deleting another score in that domain can't take it back; the Colours tab says it needs checking by hand.

### Fixed
- **A score saved from an out-of-date app can no longer land on the wrong level.** The server refuses a score on a re-levelled event whose level doesn't match the new ladder, or a new score on a removed event, and asks you to refresh. Colours also ignore any score whose stored level doesn't match its event's ladder, so an old score can never count as a harder level than the one you did.

## [0.26.0.0] - 2026-10-01

### Added
- **Personal training, run by a kaiwhakawā.** A new Training tab on /judge finds a player by name or username, or lists the clients you trained in the last 30 days, and starts their session in one tap. There is no setup screen: it opens empty with Repeat last session and + Add an event. Several clients can be open at once, each as a chip.
- **A training session shows up on the player's HOME** as a blue card with a Join button, under the game card if both are on. Joining opens the usual scoring screen, where you and the player both enter scores while it is open. Everything entered counts as witnessed. It locks when you Finish it or when the NZ day ends, and only a kaiwhakawā can change it after that.
- **Your records on every event.** An event with levels now keeps your best at each level, with the date. An event without levels keeps your top five (estimated 1RM for lifts, the longest hold, the furthest throw). They show in the entry sheet on every game screen, where tapping one pre-fills it, and on My Events.

### Changed
- **The PR tag now means a new best at that level**, so working up the lower levels of an event earns PRs too. On an event without levels it fires only for a new number one, and a first-ever score is never a PR.

### Fixed
- **A player can no longer delete the scores of a witnessed workout.** Only inserts and edits were guarded before, so a witnessed score could be deleted at any time. Deleting is now limited to a kaiwhakawā once the session has closed.

## [0.25.0.0] - 2026-09-30

### Added
- **Every workout now has a colour.** On a personal workout each scored event turns the colour its score reaches, and the header shows "This workout · Karaka" once something is scored. A workout's colour is the average of its events, with a skipped event counting as Mā, the same way a game's colour works.
- **Play history lists games and workouts together**, newest first. Each workout row reads "Workout · 6 of 10 scored", shows its colour, and opens the workout. Before, workouts sat in a separate block below every game with no colour, and looked missing.

### Changed
- **Phones have one nav bar.** The five tabs (Play, Home, Colours, Board, More) now sit in the top bar, and the bottom bar is gone. More opens from the top.

### Fixed
- **The Submit button on the scoring sheet is never covered.** The bottom bar sat over it, on the workout screen and the game screen alike. Score sheets now open above everything.
- Switching between family members on Play history no longer flashes the previous player's workouts.

## [0.24.0.0] - 2026-09-29

### Added
- **Lifts now rank on an estimated one-rep max, so reps count.** Enter 35kg × 5 and it scores as 39.4kg, beating 38kg × 1. The score reads "35kg × 5 reps · est. 1RM 39.4kg". Reps past 10 count as 10, and the entry sheet tells you so as you type. Colours for lifts are judged on the same estimate.
- **The game screen shows the colour your game is at** ("This game · Karaka") next to your progress, once you have scored something. It is the same colour the game report shows afterwards.
- **Every Anaerobic Endurance rep event states the 2-minute limit** in its rules. Holds still run as long as you can.

### Changed
- **Toe Lift is now a load and a hold time**, like Leg Ext Hold, with much easier colours: a 30-second bodyweight hold is Whero and 5kg for 30 seconds is Poroporo.
- **Tibialis Curl is now reps in 2 minutes at a chosen load** (bodyweight, 2.5, 5, 10, 15 or 20kg). A heavier load always outranks a lighter one.
- **A hold colour needs the load and the time.** On Toe Lift and Leg Ext Hold, 15kg held for one second no longer passes "5kg for 30 seconds". Game rankings still put the heaviest load first.
- **Play history names each game's colour** instead of showing a number.
- A season PR pre-fills the entry sheet as a single at your estimated 1RM, so you can never submit a set you did not do.

### Fixed
- **Past lifts are re-scored on the estimate** from the weight and reps already saved. Old Toe Lift and Tibialis Curl scores were saved as a heaviest weight, which cannot become a hold or a rep count, so they are archived, not lost.
- **The database now works out every lift's score itself**, so a phone still running the old app cannot save a lift the old way. An old-style Toe Lift or Tibialis Curl entry is refused with a message to refresh the app.

## [0.23.0.0] - 2026-09-29

### Added
- **Your game report now scores the game on the colour ladder.** After a game you see your placement first, then your colour score (each event scores the colour it reached, up to 120) and the colour the game played at, then every event with its score, colour and placement.
- **Your place in the whole game leads the report**, with the season points it earned ("3rd of 14 in the game · +98 season points") and your division place underneath. Until everyone in the game has been scored, it shows your division place.
- **Events are tagged PR, First time or Colour up**, so the best moments of a game stand out.
- **A "next time" line** names the event you are closest to moving up in, in its own terms, for example "Deadlift: 10kg more for Poroporo".
- **Colours earned in the game** appear on the report as well as on the end-of-game screen.
- **Play history shows each game's colour score** with its colour, and a chart of your last 12 games.

### Changed
- The end-of-game screen leads with your placement and colour score instead of the events-played and PRs tiles.
- A win, draw or loss in a game event scores 6, 5 or 4 towards the colour score. This is now confirmed rather than provisional.

## [0.22.1.0] - 2026-09-28

### Removed
- **The old season points table is gone.** The leaderboard reads only the new place-based points now. The backup path that read the old numbers while the new ones were being set up is removed, so an error can never show last week's style of points by mistake. If the season cannot load, the board says so.

## [0.22.0.0] - 2026-09-28

### Changed
- **Season points now come from your place in each game.** Everyone in a game is ranked together on the colours their scores reached, whatever their division. 1st earns 100 points, 2nd 99, 3rd 98, and so on. Ties share the higher place. Every game you play counts, so turning up is the surest way up the board.
- **How To Play explains the new points.** It no longer mentions a medal tally.
- **Voided games, erased profiles and guests hold no place in a game**, so nobody is pushed down by someone the board does not show.

### Fixed
- **The board is refreshed once a game has really closed.** When the 100-minute timer ends a game, the kaiwhakawā's screen now waits until the database confirms it is closed, then updates everyone's numbers. Before, it could ask a moment too early and score nothing.
- **A failed save is retried.** If a player's numbers fail to save, their next visit tries again instead of treating them as done.
- **Players with a long history keep every result.** Their results are now read in pages. Before, one request could stop at 1,000 rows and quietly miss older games.
- **The board says when it cannot load the season**, instead of showing an empty board.

## [0.21.2.0] - 2026-09-28

### Changed
- **HOME opens on you.** Your name and division come first, with one line of numbers under them (games, events won, games won, PRs). Your avatar is ringed in your overall colour, so it works as your badge.
- **The next session is one slim line** when no game is running. When a game is on, the green JOIN card still sits at the very top.
- **The colour ladder is now circles on a track, under your colour's name.** Colours you have reached are solid. The ones ahead are rings in their own colour, so you can see what is coming instead of faded grey squares.
- **Every colour has its own headline**, from "You're on the ladder." to "Taniwha. The top of AllSport." Below Kahurangi the line under it counts your climb ("4 colours climbed"). From Kahurangi up it says how you compare ("Better than half of people", "Top 1%").
- **Domain rows are no longer painted.** Each shows its icon, six small circles for your best six events, and a colour circle next to the colour's name.
- **"Needs bodyweight" shows on the domain row** whenever a lift there was scored with no bodyweight for that day. It no longer disappears once the domain has a colour.
- **One row of links at the bottom**, all alike: Log a workout, My events, Play history.

### Removed
- The colours radar and the four stat tiles. The radar repeated the domain list, and the tiles are now the line under your name. Best event stays as one line in the colours card.
- The separate bodyweight note, the "Provisional" notice and the Colours guide button on HOME. The guide is still the COLOURS tab.

### Fixed
- Switching family members never shows the previous player's colour for a moment.
- The numbers under your name still show if one of the loads behind them fails.
- The colours card no longer sits on "Loading…" forever if loading fails.
- A lift you are exempt from no longer asks for a bodyweight.

## [0.21.1.1] - 2026-09-27

### Fixed
- **Kahurangi and Whero names are easier to read.** On a painted row the colour name is written in a lighter shade of its own colour, so blue and red text now stand out from their tinted background (Kahurangi was about 3.4:1 and is now about 5.9:1). The fills, borders and swatches are unchanged. This applies on HOME, the game screen, the Colours guide and the radar.

## [0.21.1.0] - 2026-09-27

### Changed
- **HOME's colours section is simpler and shows the whole ladder.** The "Your colours" title is gone. In its place is a bar of all thirteen colours from Mā to Taniwha: the ones you have reached are solid, the rest are faded, and yours stands taller with a marker under it.
- **Your overall colour now says what it means.** A short line ("Past the beginner stage" for Whero, "Rare air" for Uenuku) and how it compares with everyone ("Better than 1 in 10 people", "Top 5%"). The comparison is exact for one domain and a close guide for the overall colour, which is an average of ten.
- **Each domain row is painted in its colour**, the same way scored events are on the game screen, and shows six small squares for your best six events there. Tap a row to see every event.
- **Much less text.** The explainer under Log a workout, the "average of ten" line and the per-domain "steps to go" lines are gone. What stays is one line when your games are holding your overall colour back, and one line when your lifts need a bodyweight.

### Fixed
- The games line reads "1 game", not "1 games".
- A domain with nothing you can be graded in says "Nothing to grade" instead of showing an empty row.
- A domain that already holds a colour no longer says "Needs bodyweight" on top of it.
- Screen readers hear "needs bodyweight" on a blocked domain row.

## [0.21.0.0] - 2026-09-26

### Changed
- **A domain's colour is now the average of your best six events in it.** An event you have not played counts as Mā, so every new event you try lifts the domain until six are on the board; after that, a new event counts when it beats one of your six. It used to be the highest colour you had met in half the domain's events, which meant five great events and a gap read as nothing at all. If a kaiwhakawā has confirmed you cannot do some events, the domain averages over the ones you can.
- **Your overall colour also needs games played in the room.** It is still the average of your ten domains, but it can go no higher than your official games allow: Kiwikiwi after 1 game, Kōwhai after 8, Kahurangi after 16, up to Taniwha after 100. Domain colours have no games requirement, so training on your own still builds them. HOME says when your games are what is holding your overall colour back.
- **Training units are gone.** They no longer count toward colours, and the game screen, the workout screen, the end-of-game summary and play history no longer show them. A domain colour lands as soon as your scores reach it, and it can climb several colours at once. Events you add on top of the official ten are marked "Not placed" rather than "Training only", because they now count toward your colours like any other score.
- **HOME shows how far each domain is from its next colour** ("Next Karaka: 3 steps to go · 4 of 6 events hold a colour"), where a step is one event up one colour.
- The Colours guide, How to Play, the homepage, the leaderboard and the privacy page explain the new rules, with worked examples worked out by the grading engine itself.

### Fixed
- **The new rules reach everyone straight away.** Each player's colours are rechecked in full the first time they open HOME under new rules, rather than waiting for their next game.
- **Taking back a colour never drops a player too far.** If a kaiwhakawā deletes a score and the colour it supported is taken back, the colour the player's remaining scores still earn is put back in the same step, and it is not announced as a new colour.
- **Games are counted the same way everywhere.** The leaderboard, the family switcher and the kaiwhakawā Players list now count every finished, unvoided game, including games from before May 2026 and beyond the first 1,000 score rows. The kaiwhakawā list used to miss older games.
- Solo accounts no longer load family data they never show.

## [0.20.0.1] - 2026-09-26

### Fixed
- A player with no domain colour yet now reads "No domain colours yet" on the leaderboard, instead of "Best: Maximal Strength · Not yet" and "Worst: Maximal Strength · Not yet", which looked like a real result.

## [0.20.0.0] - 2026-09-26

### Changed
- **The leaderboard is one board: the Season.** Every official event in every game you finish this year scores the colour your result reached, from Kiwikiwi (1 point) to Taniwha (12), so a game is worth up to 120. Higher scores earn more per game and every game you play adds more. It starts again each January. Because the colours already allow for age, sex and bodyweight, a Grandmaster, a junior and an Open player all score on the same scale, and All-Divisions is the board that opens first.
- **Each player's card shows their place, their colour, their season points and games, and their best and worst domain with the colour they hold in each.**
- **A new banner and no explainer text.** The page opens on a rainbow banner with the crest, then the season board. On a phone the podium and cards fit the screen with nothing hidden sideways.
- **Playing the real game scores, not just the drills.** On an event topped by a game, a win scores Kahurangi (6), a draw 5 and a loss 4, and a player with a sport rating scores their rating colour when it is higher.
- The privacy page says domain colours and season points are public, worked out the same way as colours.

### Removed
- The season medal table (1st, 2nd and 3rd finishes). Most divisions had one player on the day, so it mostly counted walkovers.

### For contributors
- Season points and domain colours are worked out on the server by the colours check (strength needs the private bodyweight) and published in two new read-only tables, `player_season_points` and `player_domain_colours` (migration `20260924213359`). When a game ends, the kaiwhakawā's screen refreshes every player in it. `scripts/refresh-leaderboard-scores.ts` fills the tables for everyone the first time.

## [0.19.0.0] - 2026-09-26

### Changed
- **The game screen is laid out by domain, and nothing moves as you score.** Each of the ten domains has a plain title with its official event under it. Events used to jump from "Still to play" down to "Scored" the moment they had a score; now each one stays where it is all game.
- **A scored event turns the colour your score reaches on the grading standards.** A deadlift that meets Kākāriki goes green, a sprint that meets Kōura goes gold, Uenuku gets a rainbow border and Taniwha a black card. The colour's name sits next to your rank ("Kākāriki · 2nd in event"), and the progress bar at the top uses the same colours. It is the same calculation as HOME, so a button never promises a colour HOME would not give. Games you played, lifts with no bodyweight for the day, and guests stay uncoloured. Enter your weight at the top of the screen and your lifts colour straight away.
- **Add more events with the + on any official event.** It opens that domain's other events. Tick as many as you like and add them in one go. They appear under that event, marked "Added", and count toward your colours and training but not your placement. A ✕ takes one off again until it has a score. A kaiwhakawā can do the same for the player they are scoring.

### Removed
- "Swap this event" and the separate "+ Add an event" button. There is no longer any difference between swapping and adding: an official event you do not play is ranked last either way.

## [0.18.0.0] - 2026-09-25

### Changed
- **Your overall colour is now the average of your ten domains, rounded down.** It used to be your lowest domain, so work in nine domains counted for nothing while the tenth lagged. Now raising any domain lifts it. A domain with no colour still counts as zero, so skipping one holds you back, and a missing bodyweight pulls it down rather than leaving it untouched.
- **HOME shows your colours in full.** Your overall colour sits at the top, with Log a workout and the Colours guide right under it. One line says what a training unit is. Each domain says what its next colour still needs ("Next Karaka: ✓ standard · 3/5 games · 2/3 units"), and tapping it opens every event with your best score and the colour it earns. An estimated lift or run still reads as an estimate.
- **The radar shows colours.** Each domain's spoke reaches the colour you hold there, drawn in that colour, on twelve rings from Kiwikiwi to Taniwha at the edge. Best domain, weakest domain and best event now show a colour instead of a Top %.
- **Joining a game is one button.** When a game is running, HOME shows a big JOIN button straight into it, and it appears on its own if the game starts while you have the page open. The join-code box is gone. The QR code still joins you automatically.
- **The leaderboard and the kaiwhakawā Players tab show a colour and how many domains hold one** ("Kōwhai · 7/10") until all ten do, since an average no longer means every domain is covered.
- The privacy page, How to Play, the homepage and the leaderboard explain the average rule.

### Added
- **The COLOURS tab is now a guide to how colours work, "Mā to Taniwha", readable without logging in.** It covers the twelve colours with the games and training each needs, the three checks a domain passes, how the overall colour is worked out with an example, what a unit is, age and bodyweight, and how sports are rated. Your own colours are on HOME.

### Fixed
- The "Your colours" links on the end-of-game screen and in play history now open HOME, where your colours are, rather than the guide.
- Juniors are asked for their bodyweight on HOME again. The prompt used to live on the COLOURS page.
- Easier-to-read status text and larger tap targets on the event rows in each domain.

## [0.17.0.0] - 2026-09-23

### Changed
- **Your bodyweight is asked on the day you lift, not on your profile.** It appears at the top of the scoring screen, in a game and in your own workout, and only on a day that actually includes a lift. It is an exact weight now rather than a 10kg range, so a lift is graded against what you really weighed. One player in twenty-seven had ever set the old range, which is why the question has moved to where the lifting happens.
- **A kaiwhakawā can record a weigh-in for the player they are scoring.**
- **Lifts with no bodyweight now count as not met, rather than being set aside.** Before this, skipping the question quietly made Maximal Strength the easiest domain to earn a colour in: twelve of its fourteen events need a bodyweight, and leaving them out meant the domain was judged on the two that do not. It is now judged on all fourteen for everyone.
- **A missing bodyweight no longer costs you your overall colour.** Strength waits for the number; your other nine domains and your overall colour carry on.
- **Juniors are asked for a bodyweight too**, and like everyone else it is optional. A parent who holds the account can see and change it. Juniors used to be graded as a fixed 50kg lifter whatever they weighed.
- The bodyweight range picker is gone from your profile.
- The privacy page describes what is now stored: the weight you enter and the day you entered it, kept so an old lift stays graded against what you weighed then, and deleted with your account.

### Notes
- Needs one database update after this is deployed. Existing bodyweight ranges are carried over automatically, so no colour changes.
- The old profile columns are deliberately left in place and removed in a later update, so nothing breaks part-way through the deploy.

## [0.16.0.0] - 2026-09-22

### Added
- **Colours now arrive on their own.** Meet the standard, play the games and do the training, and the colour is yours straight away: at the end of the game you earned it in, or the next time you open HOME or COLOURS. Nobody has to confirm it first.
- **You are told when a colour lands.** The end-of-game screen names any new colour, and a card on HOME and COLOURS catches you up on colours earned between games.
- **A colour resting on a score that did not happen can be taken back.** When a kaiwhakawā removes a logged score, any colour it was holding up in that domain is re-checked, and the player gets a plain note saying which colour went and why. A change to the standards never takes a colour away.
- **The kaiwhakawā Colours tab is now a catch-up and audit view.** Opening it brings everyone's colours up to date, including players who have not opened the app. Each player shows the colours they hold, whether the app or a kaiwhakawā gave them, the logged scores behind them marked solo or witnessed, a two-tap delete, and their exemptions.

### Changed
- **Lifts are graded against the bodyweight you were on the day.** Changing your bodyweight band no longer re-grades old lifts. A lift logged before you ever picked a band uses the first band you picked.
- **Head-to-head colours on game events count only games both players recorded**, or that a kaiwhakawā settled. One player's record on its own no longer moves a rating.
- **Division, date of birth, gender and active status can only be changed by a kaiwhakawā**, as the privacy page already said.
- Every page that said a kaiwhakawā confirms each colour now says how colours actually work. The privacy page names the note kept when a colour is taken back.
- **The laptop top bar shows one KAIWHAKAWĀ link instead of both JUDGE and KAIWHAKAWĀ.** It opens the live game while one is running, and the kaiwhakawā panel otherwise.
- **The new-workout form is shorter:** "How long" and "Something else" are gone. It is now your events, how hard it was, and notes.

### Notes
- Needs four database updates after this is deployed, then a one-off catch-up that gives existing players the colours they have already earned, dated when they earned them. Until the server is switched on, nothing changes: a kaiwhakawā still confirms colours by hand.
- A swim, yoga class or other activity with no AllSport event can no longer be logged, and the activity report stops gaining self-reported minutes. Games and distance entries still count.

## [0.15.0.0] - 2026-09-22

### Added
- **Eight new events, 128 in all.** Pullover & Press and Loaded Lunge in Maximal Strength, Skull Hang in Calisthenics, Calf Raises in Anaerobic Endurance, and four Flexibility holds: Plie Squat, Seiza, Wrist Stretch and Reverse Wrist Stretch. Each comes with how-to, judge rules, a difficulty ladder and standards for every colour.
- **Climbing can now be raced.** It moves to Body Awareness and gains a top level where you race another climber up the same rope or board. The fastest climber takes the win, recorded like any other game.

### Changed
- **Three carries are now named for what you carry.** Weighted Carry is Sandbag Carry, Wheelbarrow Push is Farmer Carry (a weight in each hand), and Wheelbarrow Pull is Weighted Drag (a sled behind you). Same bodyweight ladder, same standards.
- **A domain colour never asks for more than six events.** Domains now differ in size (Flexibility holds sixteen), so a colour asks for half a domain's events, up to six. Growing a domain gives you more ways to reach its colour, never a longer list.
- Climbing's results count toward Body Awareness now, not Calisthenics. Nobody held a colour in either, so nobody loses one.

### Notes
- Needs a database update, applied straight after this is deployed, with no game running. Until then, logging one of the new or renamed events fails to save, and colours citing them can't be released. Hard-refresh kaiwhakawā devices afterwards.
- The standards for the eight new events are drafts: nobody has scored any of them yet, so they are the ones to review first.
- The new events show an emoji until their icons are drawn.

## [0.14.1.0] - 2026-09-21

### Changed
- Documentation only: the project reference now records the workout-customisation work and what is still unproven, and the todo list carries the two open questions from it.

## [0.14.0.0] - 2026-09-20

### Added
- **A game you play as a swap now counts toward your rating.** Swap an event at a game, play the real contest against another player there, and the win, draw or loss is recorded like any other game — so the higher colours on game events are reachable for someone who swaps. Pick your opponent in the sheet, the same as an official game.

### Notes
- Only at an official game. A game logged at home still counts as training only, because there is nobody on the other side to record it.
- Needs a database update. Until it is applied, a swapped game records training as before.

## [0.13.1.0] - 2026-09-20

### Changed
- **How To Play explains swapping.** A new step tells players they can swap an event that does not suit them for another in the same discipline, and says plainly what that costs: the official event counts as missed, because the ten decide the game for everyone equally. Getting Placed now also mentions the season board.

## [0.13.0.0] - 2026-09-20

### Added
- **Log lifts as sets.** On a swapped, extra or personal event, add each set of weight and reps. The best set counts toward your colours, and every set counts as training. Your one-rep max is estimated from it and shown beside what you actually lifted: "100kg × 5 · est. 1RM 112.5kg".
- **Log runs, rides and rows as distance and time.** Enter 5km in 26:10 and the app works out your pace and what that predicts over the event's distance, so a normal training run counts toward your colours instead of only being volume. Everything you cover counts as training: a 5km run is five units.

### Notes
- Estimates are only made where they are reliable: up to 10 reps for a lift, and only shortening a distance (never stretching one), up to ten times the event's distance. Outside that, the effort still counts as training.
- Official events at a game keep the official format, so an estimate can never beat a measured score.

## [0.12.0.0] - 2026-09-20

### Added
- **Swap an event during a game.** If you are hurt, or today's event is not for you, tap Swap on it and pick another from the same domain. You can also add extra events on top with + Add an event. Both count as training toward your colours.
- Swapped and extra events appear under the event they stand in for, marked, and your progress bar counts them.

### Notes
- Swapping does not place you: the official event is still counted as missed, which is the rule it always was. The ten official events decide the medal table.
- A kaiwhakawā can swap for any registered player from their tab. Guests cannot swap.
- Needs a database update. Until it is applied, the swap buttons do not appear and nothing else changes.

## [0.11.0.0] - 2026-09-20

### Added
- **Plan a workout and play it like a game.** Logging a workout now works exactly like an official game: pick your events from the same list a kaiwhakawā picks from, then score them on the same screen, with the same quick-entry sheet, progress bar and how-to. Pick any number of events, draw ten at random, or copy today's official ten. Date it up to a week back, say how long and how hard it was, and finish when you are done.
- **Something else.** Anything AllSport has no event for yet, like a swim or a yoga class, can still be logged. It counts toward your weekly minutes, not toward a colour.
- **Play history shows your workouts**, with a Continue link for one you have not finished, and lists old entries that were never fitted to an event.

### Changed
- **The old Log a workout form is gone.** The menu link opens the new setup screen, and the old address still works.

### Notes
- Personal games need a database update. Until it is applied the setup screen says so and nothing else changes.

## [0.10.0.0] - 2026-09-19

### Added
- **A season medal table on the leaderboard.** Switch the board from Colours to Season 2026 to see every player's 1st, 2nd and 3rd place finishes in their division this year, ranked the Olympic way: most 1sts first, then 2nds, then 3rds. Players level on all three share a place. It starts fresh every January, while colours stay yours for good. Every division tab works on both boards.

### Changed
- **The leaderboard's introduction describes both boards.** It used to say the board never resets, which is now only true of the colours board.

## [0.9.2.0] - 2026-09-18

### Changed
- **Points are gone from the database too.** A game that closes now records placements and nothing else: no points, and no seasonal ranking table behind the scenes. Points earned before today are kept as history.
- **Voiding a game is now recorded rather than guessed.** The app used to work out that a game was voided from the absence of points, which would have stopped working the moment points did. A voided game is still hidden completely, exactly as before.
- **Family member chips are coloured by their confirmed overall colour**, not the retired points ladder. Players without an overall colour yet keep the red.

## [0.9.1.0] - 2026-09-17

### Fixed
- **The database now refuses logged scores no workout can have.** "Infinity" and "not a number" are rejected outright, and so are weights, times and distances outside any real range (a mistyped minutes field now gets a clear message instead of a database error). A logged workout can no longer carry a game result either: games are recorded at official games, against real opponents. The app already ignored all of these; now nothing can store them.

## [0.9.0.0] - 2026-09-17

### Changed
- **Points are gone. Colours are how you progress.** No page shows a points total any more: not the leaderboard, the end of a game, your play history, or How To Play.
- **The leaderboard ranks by colour.** Overall colour first, then the colours you hold across your ten domains, then games played. Players level on all of them share a place. It is an all-time board now, so it never resets.
- **The end of a game shows events played, training units and PRs** instead of points.
- **A simpler menu.** Five tabs on phone and laptop alike: Play, Home, Colours, Board and More. More holds your own things: log a workout, my events, play history, profile and family, my koha, sign out. Schedule, the event guide, How To Play, giving koha and supporters are in the footer on every page.
- **The kaiwhakawā Players list is ordered by colour** and shows each player's colour.

### Fixed
- **On a laptop you could not sign out or reach your profile.** The top bar now opens the same More menu as the phone.
- **The kaiwhakawā panel misspelled its own title.** It now reads Kaiwhakawā.
- **"Units" was counted before it was explained.** Your colours page now says what a unit is.
- **Nothing asked for your bodyweight band** until your strength events had already gone ungraded. Your dashboard now asks.
- **Keyboard users could not see where they were.** Every button and link now shows a focus ring, and the filter chips on the live game screen are big enough to tap.

## [0.8.1.0] - 2026-09-17

### Added
- **My Events now shows your best efforts from logged workouts.** A best you set on your own sits alongside your game results, marked "logged" (or "logged · witnessed" when a kaiwhakawā logged it for you). It is only on your own page: the leaderboard and Top % still count official games alone, and so do your average placement and wins.

### Fixed
- **A corrupt logged score could have counted toward your colours.** The database accepts "infinity" as a number, so a score sent straight to it, bypassing the log page, would have graded as the top colour. Those scores are now ignored everywhere.
- **Switching between family members on My Events could briefly mix two players' results** if the previous player's scores arrived late. Each player's page now only ever shows their own.
- **Events you had only done the drills for showed "No results" beside your best.** On events that end in a real game, My Events shows your win, draw and loss record; with no games to count it now shows your best score instead.

## [0.8.0.0] - 2026-09-16

### Added
- **Log any workout.** A new Log page takes anything you do between games (a road ride, a set of deadlifts, a session with your coach) and fits it to one of the 120 events. How much you did becomes training toward your next colour in that domain, and your best effort (the fastest 1km of a ride, your heaviest set) counts toward the standards just like a game score. Workouts can be dated up to a week back.
- **Anything that matches no event is kept.** It waits in a "not fitted yet" list and counts as soon as it is fitted: pick the event yourself, or a kaiwhakawā fits that activity for everyone, earlier logs included.
- **Parents can log for their tamariki, and a kaiwhakawā can log for anyone.** A workout a kaiwhakawā logs for a player is marked witnessed.

### Changed
- **Each new colour now needs games and training as well as the standards.** Games are official games played in the room, from 1 for Kiwikiwi to 100 for Taniwha. Training is units in that domain since your last colour there, and every game score earns them too. Your colours page shows all three for every domain, and the dashboard says which one is holding each colour back.
- **Colours now move up one at a time**, because the training for each colour starts again once the one below it is confirmed.
- **Effort tasks are gone from the live game screen.** Each event now shows the training units you have earned toward your colours instead.

### Privacy
- Training logs are private to you, your parent and kaiwhakawā, never public and never on a leaderboard. They are included in "Download a copy of my data" and deleted with your account.

## [0.7.1.2] - 2026-09-11

### Fixed
- **Golf rounds said "4 holes" twice.** A repaired round read "Game (4 Holes) · 18 strokes (4 holes)" on Personal Bests. Tidied on 23 scores.

### Changed
- The working tables kept during the difficulty rebuild have been removed now that the rebuild is done and checked. They held deleted scores and the state of every score before it was rewritten, and were exported and verified before being dropped.

## [0.7.1.1] - 2026-09-11

### Fixed
- **The history repair aborted on its own safety check, and this is what it caught.** Ten scores sit on events that already had difficulty levels before the review, but were recorded before those levels existed, so no level was ever stored against them and nothing in the repair covered them. They are archived and removed with the rest of the scores that no longer line up. Nothing else changed: the repair runs as one transaction, so the failed attempt left the database exactly as it was.

## [0.7.1.0] - 2026-09-11

### Fixed
- **Historical scores now line up with the levels they were set on.** The level review changed, renamed or removed rungs across the roster, and a score records the name of the level it was set on. Where a level was simply renamed, the score follows it, so your personal bests survive. Where a level genuinely left the ladder, the score is archived and removed, because it no longer describes anything you can do. Scores on the events that only just gained levels, like Carrom, Badminton and Basketball, are placed on the level they belong to with the real result kept: a win stays a win, a golf round keeps its strokes and is ranked against the others played that day, and a sprint keeps its time.
- **Climbing scores set before this release are corrected.** Climbing had been ranked longest-time-wins on an event that is a race. The scores themselves were recorded correctly and are re-read the right way round now, so the Climbing order changes and the new order is the true one.
- **Placements and win counts are recomputed** for every affected game, so nothing is left ranked against a score that no longer exists.

## [0.7.0.1] - 2026-09-10

### Fixed
- **Your win/loss record came back on 26 events.** Volleyball, Tennis, Basketball, Netball, Archery and twenty-one more gained difficulty levels in the last release, and Personal Bests was still looking for wins in the old place, so those events showed a score label instead of your record. It reads the result off the level now, so a win counts as a win whichever way the event is scored.
- **A win on the Game level of a sprint or T-Race showed as a time.** Those three events are races, so the app reads the number as seconds, and a win came out as two hours and forty-six minutes. It now shows Win, Draw or Loss.
- **Javelin, Shotput and Leg Ext Hold can earn effort points again.** They changed how they are scored last release and the effort tasks were not updated with them, so there was nothing to earn.

### Changed
- Personal Bests and the event pages now ask one shared rule whether an event records a win, draw or loss, instead of each deciding for itself. A test now checks every event on the roster can actually be scored, which is what these three fixes have in common.

## [0.7.0.0] - 2026-09-10

### Added
- **Every event now has difficulty levels, and they have all been reviewed.** Eighty-six events carry a ladder; the other thirty-four deliberately carry none, because a deadlift or a sprint is already one honest number. Each level was set by hand rather than guessed, and the judging standard for each one is written next to it, so a kaiwhakawā can settle a level on the spot.
- **Team and skill events now have a way in.** Volleyball, Tennis, Basketball, Archery, Darts and twenty more used to be a single win, draw or loss, so if you could not play the full game you scored nothing. They now start with the skill itself, a pass, a hit, a shot at the target, and step up through distance to the real contest at the top. Playing the game still beats every drill below it, whatever the result. A beginner, an injured player, or an odd number on the day now has something to record.
- **Throws grade by the implement.** Javelin and Shotput step from a stick or a tennis ball up to the full weight, and the distance is still measured. A short throw with the real implement beats a long one with the light one.

### Changed
- **Weighted levels record your reps as well as the weight.** The top rung of Pause Dips, Pause Chinup and GHD Situp asks for both. Heaviest wins, and the reps you did are kept on the record beside it.
- **Leg Ext Hold is graded by the load you choose,** not by a fixed ladder. Heavier wins; if two of you hold the same weight, the longer hold takes it.
- **Duck Walk has become Animal Crawl,** with crawls and bear crawls below the duck walk itself. Duck Walk survives as two of its levels.

### Fixed
- **The hardest level on a weighted event used to rank below the second easiest.** A twenty kilogram weighted dip scored twenty, while five reps at the level below scored ten thousand and five, so loading the bar made your score worse. The weighted rung now sits at the top of its ladder where it belongs.
- **Climbing was ranked backwards.** It is a race, so the fastest ascent should win, but a mismatch in the code meant the app had been ranking the longest time as the best since June 2026. Climbing scores set before this release are corrected by the history repair that follows this release.

### Note
Historical scores are corrected separately, in the release after this one. Until then, scores set before this release may show against the wrong level.

## [0.6.5.2] - 2026-09-06

### Fixed
- **Every Saturday morning game was recorded on the wrong day.** The app worked out a game's date from Coordinated Universal Time rather than New Zealand time, and at 9am in Ōtautahi it is still the previous evening in UTC. So a Saturday game was filed as Friday. Twenty-five of the sixty-two games AllSport has played carried the wrong date — every Saturday morning session, and about as many weekday mornings. The Selwyn Winter Jam of Saturday 4 July sat in the records as the 3rd. Every one of those dates has been corrected, and the date a game is filed under is now worked out by the database itself from the moment the game actually started, so no future version of the app can get it wrong again. You will see this on your play history, your personal bests, and any game report: sessions that used to read Friday now read Saturday, and a few games shift a day in the order they are listed. Those dates were wrong before; these are the real ones.

## [0.6.5.1] - 2026-08-29

### Fixed
- **Event placements counted your extra attempts as extra players.** When the app worked out who came first in an event, it treated every score you submitted as a separate competitor — so playing three rounds of a sport event, or logging effort work, put you in the field three times. Three things went wrong quietly. The "at least three players" rule that decides whether a win counts could be satisfied by one person submitting three times. Everyone below you in an event was pushed down the order. And a single win was counted once for every score you had logged, so progress toward a discipline's crown ran ahead of reality — wins were running at more than double the true number. Every placement in the app's history has been recomputed from the corrected rule: your best score in an event is your one entry, and the field is the number of players in it. **Domain win counts have come down as a result — they were overstated, and the new numbers are the real ones.** No crown has been taken away; nobody had earned one yet, which is why this was worth correcting now rather than later.

## [0.6.5.0] - 2026-08-29

### Added
- **Lunges joins Anaerobic Endurance**, with four tiers to pick from: assisted elevated, elevated, floor, and jumping. Declare your tier, count both legs, and a higher tier always beats a lower one no matter the reps.

### Changed
- **The eleven taniwha nobody has drawn yet now look like taniwha.** Until their artwork exists they borrow the whānau taniwha's body, drawn in their own colour — so picking Te Tere or Te Kaha shows you a creature assembling piece by piece instead of the faint outline it used to. They will each get their own artwork; until then the piece they carry is a pair of hands rather than the bow or barbell they will end up with.
- **How To Play tells you about taniwha, not colours.** The last step still said your points build an annual total and named a ladder from Mā to Taniwha — a system that was replaced, and a yearly reset that stopped happening when points went lifetime. It now explains the twelve taniwha, the piece every 1,000 points buys, and that the crown has to be earned.
- **The effort tasks listed on How To Play match what the app actually asks of you.** Holds said two minutes when a plain hold wants 80% of your best, timed events were lumped in with holds, and an extra match said "any opponent" when it has to be a new one.
- **The front page counts the events instead of rounding them.** It said "100+" while the events page said 120.

### Fixed
- **You can go back to Te Taniwha o te Whānau.** Switching away from it was a one-way door: the whānau taniwha is the only one that does not belong to a discipline, and the switcher only offered the ten disciplines, so once you left, the pieces you had already placed on it were stranded with no way to return. It is now first in the list, and the pieces waiting there are shown before you switch.
- **The front page fits on a phone.** The list of twelve taniwha was about 55 pixels wider than a phone screen, which pushed the whole page out and cut the end off the rainbow stripe across the top. Each taniwha now wraps onto two lines.
- **The leaderboard explains the column it is actually showing.** The key described crowns; the column has shown pieces since the last release.
- **Sign-in and registration name the right organisation.** Two pages carried a name that is not ours.

### Removed
- **Toe Squat** leaves the roster, replaced by Lunges. Anaerobic Endurance still holds twelve events. Toe Squat scores you have already set stay in your history, but they do not carry over to Lunges — it is a different movement, and crediting one to the other would claim you had done something you had not.

## [0.6.4.0] - 2026-08-28

### Added
- **Your taniwha now tells you how many games the next piece costs.** Every screen that mentioned your progress quoted it in points — "310 of 1,000", "690 to go" — and nothing anywhere said what a session is actually worth, so the number meant nothing unless you had sat down and worked it out. The card and the end-of-game screen now say "About 7 more games", alongside the note that a good session is worth 100 to 200 points. The estimate deliberately assumes the slower end of that range, so if you are winning you will get there sooner than it said rather than later.
- **A first screen for players who have not played yet.** Signing up and opening your stats used to show four zeros and an empty chart, which reads as something broken rather than something not started. It now says what will fill the page once you play, and points at the 120 events waiting for you.

### Changed
- **The leaderboard works on a phone.** It was a wide table squeezed into a phone-width column, so more than half of it sat off the right-hand edge with nothing to suggest you could scroll — including the season points, which is the column the whole board is sorted by. On a phone each player is now a card showing every figure the table had: rank, name, points, taniwha, games, wins, and your strongest domain and event. The full table is unchanged on a laptop.
- **The Taniwha column on the leaderboard shows something real.** It counted crowns, and nobody has one yet — a crown needs 10,000 lifetime points and the highest anyone has reached is a little over 5,000 — so it read "0 Whānau" against all 27 players. It now counts the pieces you have actually placed, which differ from player to player today, and switches back to crowns the moment somebody earns one.
- **One word for the pieces you collect.** They were called limbs in one place, pieces in another and parts in a third, and "limbs" was wrong anyway for a head, a tongue or a barbell. Everything says pieces now.
- **The event guide is reachable again when you are signed in.** The Events tab goes to your own events and bests, which left the guide to all 120 — how to perform each one, what the judge is looking for, the difficulty tiers — with no way in. It is in the More menu.
- **My Koha and Koha no longer sit next to each other looking identical.** The public one is now "Give koha".
- **Small labels across the stats screens got bigger and lighter** so they can actually be read. The worst was the note explaining which way round the skill chart works, which was the least legible text on the page.

### Fixed
- **The rule that decides whether a win counts is now written down.** A win needs you to finish first in an event that at least three players in your division pool actually played. That has always been true, and it was explained nowhere, so beating one other player and watching your win count stay at zero looked like a fault. It is stated on My Taniwha and on My Events.
- **"Won outright" no longer claims something the sport does not do.** Ties share a win, so the word was wrong.
- **The colours era shows its real colours again.** The history of colours you earned before the taniwha replaced them was drawing every single one as the same grey dot.
- **The last few mentions of the old colours ladder are gone from the public pages.** The leaderboard was still explaining how colours worked directly above the panel explaining taniwha, and inviting you to start at Mā.
- **The taniwha card no longer shows two different totals out of eleven.** Pieces out of eleven and crowns out of eleven sat side by side meaning entirely different things.

## [0.6.3.0] - 2026-08-28

### Changed
- **The live session screen opens much faster on gym wifi.** Before it could show you anything it asked the database five questions in a row — your profile, your whānau, the session, its events, then everyone's scores — each one waiting for the answer to the one before it. None of them actually needed the others. It now asks all five at once. That is the difference between staring at a blank screen for several seconds when the connection is poor and having it fill straight away, on the one screen you are using while a game is running.
- **The front page no longer downloads the live-scoring machinery just to say hello.** Every page in the app was quietly loading the code that keeps scores updating in real time during a game — including the front page, where nothing updates and nobody is signed in. It is only fetched now once you are actually signed in.
- **The front page also stopped carrying the rulebook.** It lists the ten domains and their events, and to do that it was sending your phone the full written how-to and judging rules for all 120 events. It now sends the names, which is all it was ever showing. Between these two, opening the front page is about a third lighter than it was, and it becomes usable sooner.
- **Event and taniwha pictures appear straight away instead of popping in.** Every icon used to show its emoji stand-in first and swap to the real picture a moment later, once the app had checked the picture existed. Now every event has a picture, that check was only ever adding a flicker. Most noticeable on Personal Bests, where dozens changed at once.
- **The pictures themselves are a lot smaller.** The taniwha artwork is a tenth of the weight it was and the event icons about half, with no visible difference at any size they are drawn. They were being stored at several times the size the app ever uses, and a mistake in the tool that shrinks them meant it had been reporting the small size while quietly saving the big one.
- **The leaderboard asks the database once instead of twice**, and the check that closes a game whose hundred minutes ran out now happens inside that single request instead of ahead of it.

### Fixed
- **The top bar can no longer come up empty.** If your phone failed to fetch part of the app — a dropped moment on mobile data is enough — the bar could be left with no Dashboard and no Sign out at all, and stay that way until you closed and reopened the page. It now falls back to something you can actually use, and tries again the next time you move between pages.
- **Signing out on a patchy connection no longer looks like it worked when it didn't.** The menu closed the moment you tapped, whether or not the sign-out had gone through. It now stays open until it has, so a tap that failed is visible and you can tap it again.

## [0.6.2.0] - 2026-08-27

### Added
- **Your dashboard is a stats page now.** It opens on who you are and where you sit on the board, then the taniwha you are currently building — assembling piece by piece, with the points that bought each one — then four numbers that sum up your playing: games, events won, games won, personal bests. Everything that used to be a wall of coloured tiles is either a button along the bottom or one tap behind the taniwha.
- **A shape that shows what you are good at.** Ten spokes, one per discipline, each reaching further out the better you rank against everyone in your division who has played those events. Your strongest and weakest are named underneath so you never have to work the shape out. It is the first screen in the app that answers "what should I train" without you doing the arithmetic.
- **A bar along the bottom of every screen.** Play, Stats, Board, Events, More — always there, always one tap. Play knows what you are doing: it takes you straight into a session that is running, and straight to the kaiwhakawā panel if you are running it. The hamburger menu is gone, and so is everything that was hidden inside it.
- **Switch between everyone on your account, from anywhere.** If you have tamariki on your account their names sit in a row at the top of the screen. Tap one and the whole app follows — stats, personal bests, taniwha. A red band tells you whose numbers you are reading, and it only appears when you are not looking at your own. If you are the only person on your account you will never see any of this.
- **My Taniwha.** All twelve in one place: how many you have started, how many pieces you have placed, how many crowns. Open any one to see its eleven pieces by name and exactly what its crown still needs.
- **Taniwha History.** Every piece you have earned with the date and the session it landed in, every game you have played, and the colours you earned back when the app still had colours. This is also where you change which taniwha you are building.
- **The first taniwha actually draws now.** Te Taniwha o te Whānau assembles from its real artwork as you earn each piece. The other eleven show a placeholder outline until they are drawn.

### Changed
- **My Events shows three numbers at once.** Your best, your average placing, and how many times you have won it — side by side for every event, instead of one at a time behind a toggle. Above the list, the ten disciplines are ranked strongest to weakest, so what you are good at is the first thing you see.
- **Switching between people on your account is instant.** The app fetches everybody's numbers together when the page opens, so tapping between you and your tamariki has nothing to wait for.
- **The taniwha names lost a macron.** They read `Te Taniwha o te ___` now. Still awaiting a reo speaker on four of the discipline names.

### Fixed
- **Switching to your child now works everywhere.** It only ever changed the dashboard. Open Personal Bests after switching and you were quietly looking at your own scores under their name — no error, nothing to notice. Every screen follows the switch now, and a stored choice that does not belong to your account is ignored rather than trusted.
- **The buttons along the bottom are big enough to hit.** They were a little under the size a thumb reliably lands on.
- **My Koha is reachable again.** Its only way in was the old dashboard tile, so the redesign left the page working but with nothing pointing at it. It sits under More now, above the public Koha page.

## [0.6.1.0] - 2026-08-26

### Changed
- **Each taniwha now carries the tool of its own discipline.** The tenth part you earn is an implement — a barbell for Maximal Strength, a bow for Aim & Precision, an oar for Aerobic Endurance — and it is the one part that differs between the twelve. Every one is taken from an event you actually play in that discipline. Te Taniwha ō te Whānau has no discipline, so it holds many hands instead: its crown is a referral, and the sport needs no equipment to start. Te Kāhui carries the other eleven.
- **Neck and head are one part now, and wings were added.** A neck on its own was never worth unlocking. A taniwha is built from ten body parts and a crown: head, body, tail, four limbs, wings, tongue, implement, then the crown.
- **The head comes first now.** It is the most recognisable single piece, so your very first award already looks like a taniwha rather than a headless body.
- **Nothing about the pace changed.** Still one part for every 1,000 lifetime points, still a crown for every 10,000, and the full set still sits at 110,000. Nobody's progress moved.

### Added
- **The first taniwha has been drawn.** Te Taniwha ō te Whānau, all eleven pieces, assembling one at a time as you earn them. Eleven to go.

## [0.6.0.1] - 2026-08-25

### Changed
- **The taniwha are live.** Both database migrations are applied and verified: 197 event wins were backfilled from every session ever played, and all 27 players now have their first taniwha started. The leaderboard, the dashboard and Personal Bests have switched over on their own.
- **The old Colours screens are gone.** They were kept as a safety net while the database caught up, and it has. What survives is the record: the colours you actually earned, on the dates you earned them, still show in your points history.
- **The leaderboard asks the database once again.** Taniwha progress used to be a second request; it now comes down with everything else. Personal Bests loads its two halves at the same time instead of one after the other.

### Fixed
- **A whole test file had never been able to run.** Two testing packages were listed but never installed, so the only tests covering on-screen components had been failing for weeks and nobody could see them pass or fail. Installed, and the component tests now cover the taniwha alert and the coach's watchlist instead.

## [0.6.0.0] - 2026-08-25

### Added
- **The Colours ladder becomes a collection of twelve taniwha.** Instead of climbing nineteen colour rungs, you now build taniwha: one for the whānau, one for each of the ten disciplines, and Te Kāhui when you hold all eleven. Every taniwha is made of ten parts — Tinana, Kakī, Pane, Hiku, the four limbs, Arero and finally Tikitiki, the crown.
- **Nine of those parts are earned by turning up.** Every 1,000 lifetime points adds another part, and those points still never reset. What changes is that the tenth part, the crown, has to be *done*: a discipline taniwha is crowned by winning 9 of its 12 events, and the whānau taniwha is crowned by bringing someone into the sport who sticks for ten sessions. It is the only crown nobody can earn alone.
- **A taniwha whose crown is not ready simply waits.** Your points always keep building something, so a player who trains for years without winning is never stuck — they finish the body, park it, and start the next. Nothing you earn is ever taken away.
- **You choose which taniwha to build next, and you can change your mind.** Parts stay on the taniwha you put them on, so switching costs you time, not work already done.
- **The Personal Bests page is now also your win sheet.** Every event you have won outright carries a gold mark, and each discipline shows how many of its twelve you hold.
- **The live session tells you when a win matters.** Line up an event in the discipline you are building and it says so: *a win here takes you to 7 of 9*.
- **The kaiwhakawā is told while you are still in the room.** A crown landing now shows on the live screen, and the coach releases the moment with a tap rather than everyone finding out after they have gone home. The app only ever says "earned" when the result can no longer be taken back by anyone else's score.
- **The judge's player list shows what is actually holding someone up** — more points, more wins, or more parts — instead of a single guess at how many sessions away they are.

### Changed
- **Each of the ten disciplines now has its own colour**, and the twelve taniwha wear them: red for Maximal Strength through to black for Aim & Precision, with gold for the whānau and the rainbow for Te Kāhui.
- **The leaderboard still resets every January.** The taniwha you hold are for life; the season race is not. That was deliberate — one number became two.

### Fixed
- **Four of the ten disciplines were sharing a colour with another discipline.** The palette only ever had six colours stretched across ten, so Maximal Strength and Flexibility were both red, and three more pairs matched. Every event icon, discipline icon, the Personal Bests page and the live session progress bar were all affected. There are now ten distinct colours, defined in one place instead of five.
- **Games could fail to close when a signed-in player opened the app.** The hundred-minute lock ran, then tripped over a security check and abandoned the whole thing, so the session stayed open and nobody was awarded anything until a background job swept up minutes later. Oddly it worked fine for logged-out visitors, which is why it went unnoticed.

## [0.5.11.1] - 2026-08-23

### Changed
- **The browser is now told the site may load fonts only from AllSport.** The typefaces were moved onto our own servers in v0.5.11.0, which stopped every visitor's IP address being sent to Google. The permission to fetch them from Google was still in place though, so a single line added back later would have quietly restored the leak with nothing appearing broken. That permission is now withdrawn, and a test fails if anyone reinstates it.

## [0.5.11.0] - 2026-08-21

### Changed
- **The app is far lighter on a phone, especially on mobile data.** Opening the homepage used to pull down just over a megabyte, and three quarters of that was a single copy of the crest at poster resolution being shrunk to fit the screen. It now sends the size actually needed, so the homepage is roughly a fifth of what it was and the crest appears much sooner.
- **The live session screen no longer downloads hundreds of kilobytes of event icons.** Every icon was a large image being drawn at about the size of a fingernail. Same pictures, around a twentieth of the weight — which matters most on patchy gym wifi in the middle of a game.
- **The leaderboard now asks the database once instead of seven times.** It was making seven requests at the same moment and they got in each other's way: the same query took over two and a half seconds in that crowd and about a tenth of a second on its own.
- **Images and icons are remembered between visits** rather than being re-checked with the server every single time the app opens. Repeat visits do almost no downloading.
- **The fonts now come from AllSport instead of Google.** Text appears in the right typeface sooner because there is no detour via another company's servers, and opening the app no longer tells Google anything about it.
- **Event pages are built in advance**, so tapping an event opens it immediately instead of being assembled on request. All 120 of them.
- **Signed-in pages start loading sooner.** Every one of them used to check in with the login server and wait for an answer before it could ask for anything else. They now read the session already on the device.

## [0.5.10.1] - 2026-08-21

### Changed
- Two leftover database tables from the old bonus points system, replaced back in May, have been removed. Nothing had read them since, but one of them would accept writes from anybody at all, so it is better gone. The six real records in them were copied to a locked archive first rather than deleted.
- Housekeeping on the last of the security review: an internal report function now has the same protection as every other one, and joining a game by code matches the code exactly instead of treating it as a search pattern.

## [0.5.10.0] - 2026-08-21

### Added
- **You can now download everything we hold about you.** One button on your profile gives you a single file with your profile, every score you have ever set, your session summaries, your colours, your koha and any wellbeing answers. Previously you had to email and ask.
- **You can now erase your account yourself.** Also on your profile. It permanently destroys your name, email, phone, date of birth, location, any parent or guardian details, your username and icon, and every wellbeing check-in you have given. Your scores stay in each session's record as "Former player", because removing them would change where everybody else finished in games that have already been scored and whose points are already banked as colours. The button explains all of this before you confirm.

### Changed
- **Your full name is no longer required to register.** It is only ever used for insurance and safeguarding, and most players compete under a username, so asking for a legal name as the price of joining a koha-based community sport was more than we need. The field says what it is for, and you can leave it blank.
- **We ask which division you compete in, rather than asking your gender.** That was always the only thing the answer was used for. If neither Men's nor Women's fits, you now choose your own starting division instead of being placed in the Men's one by default. A kaiwhakawā can still move anyone at any time.
- **A body weight field has been removed from the database.** It was added in April 2026, never shown, never filled in by anybody, and read by nothing. Collecting a body weight is a significant thing to do to someone — especially the tamariki in Juniors — and doing it by accident is worse than doing it on purpose.

## [0.5.8.0] - 2026-08-20

### Fixed
- **Games did not end when the clock ran out, so nobody got their points.** A session was meant to lock itself after 100 minutes, but the only thing that ever closed it was the live-session screen, and only when a kaiwhakawā had that screen open at the exact minute the clock hit zero. Any other time the game stayed "running" indefinitely. That matters because placements and points are only worked out when a game closes: the scores were saved, they just never became a result. The Tuesday 19 August game sat open overnight with nobody placed. Ending is now handled by the database, and any game that has run out of time is closed the moment anyone opens the app.
- **A stranded game from before this release is closed and scored automatically** when the update is applied, so no session is left without its points.
- **A game now ends on its own even if nobody has the app open.** The database checks every five minutes, so a session that runs out at 6:54pm is closed and scored by 6:59pm whether or not anyone is watching. Tuesday's game went unscored precisely because the last person shut their phone before the clock ran out.
- Players were shown "Session Ended" while the game was still open in the database. The screen and the database now agree.

### Changed
- The player search used when nominating who referred you is now available only to signed-in players, and reads from the same safe roster as everything else, so it can never reach a private detail. Searching for a name also behaves as a plain search again: typing `%` looks for the `%` character instead of matching everybody.

## [0.5.7.3] - 2026-08-19

### Fixed
- **The public leaderboard would have shown "Anonymous" for every player.** The board fetched player names through a shortcut that reads the full player table, which is exactly what the next database change closes off. Once that change is applied, the shortcut returns nothing, and because a permission denial arrives as an empty answer rather than an error, nothing would have logged, thrown, or looked broken during testing — the board would simply have shown a list of strangers. The board now reads names from the safe roster like every other screen. This had to land before the lockdown, not after.

### Changed
- **Privacy questions now go to privacy@allsport.nz, and partnership and koha enquiries to kiaora@allsport.nz.** Both pages previously published Tāne's personal email address.

## [0.5.7.2] - 2026-08-19

### Fixed
- **A database change that was live had never been written down.** The fix that works out ages in New Zealand time rather than UTC was applied to the live database but its file was missing from the project, which blocked every further database update. On a birthday morning UTC is still on yesterday, so a child could read a year younger and the age-group badge could go to the wrong player. The fix itself has been live since 19 August; this just records it where it belongs, so the project and the database agree again.

## [0.5.7.1] - 2026-08-19

### Fixed
- **The database update would have stopped half-way through, leaving the privacy fix unapplied.** One migration still tried to redefine the player roster with column names that no longer match the live one, which PostgreSQL refuses outright. It would have applied the two protections before it, then failed, then never reached the change that actually closes off player contact details. Only one migration defines that roster now, and it rebuilds it from scratch rather than assuming what it will find.

## [0.5.7.0] - 2026-08-19

### Fixed
- **Anyone at all could read every player's contact details.** No account, no password, nothing: one request to our database returned all 27 players with 19 email addresses, 9 phone numbers, 25 legal names and everybody's exact date of birth. Eight of those players are under 18, and one of them had a parent's name, email and phone attached. This has been open since the database was rebuilt in April 2026. Your details are now visible only to you, to your parent or guardian if you are on a family account, and to a kaiwhakawā.
- **The live session and game report show names again.** The player roster gained a column while v0.5.6.1 was being written, which left those two screens asking for names that were no longer there. Both now match the roster as it actually stands, checked against the live database rather than assumed.

### Added
- **A privacy policy, linked from the point where we ask for your details.** It says plainly what is collected, what other players can see, and what happens to a child's information.
- **"Show my division" now actually works.** Turning it off hides your Masters or 60+ badge on the live leaderboard. You are still ranked in your pool, because the standings cannot be opted out of without changing everybody else's placings.

### Changed
- The location toggle has been removed from your profile and from registration. It offered to publish a city and region that nothing has ever displayed, so it was a promise about data we never showed.

## [0.5.6.1] - 2026-08-19

### Fixed
- **The live session showed no players, and the game report showed no names.** v0.5.6.0 asked the database for player details using column names that did not match the ones actually there, so three screens got an error back instead of a list: the in-game leaderboard, the kaiwhakawā player picker, and the full game report. The leaderboard, dashboard and My Koha were unaffected. Everything now asks for the columns that exist, and all five were checked against the live database rather than assumed.
- **Running the database migrations would have failed part-way through.** One migration tried to redefine the player roster with different column names, which PostgreSQL refuses to do, so it would have stopped after applying the two before it. It now matches what is already there, and carries a note explaining why changing a column in it is not a one-line edit.

### Changed
- The age brackets on the Junior leaderboard (U10/U12/U14/U16) are worked out in the app again rather than in the database, because the roster the app reads provides a plain age. No visible difference.

## [0.5.6.0] - 2026-08-16

### Fixed
- **A player could make themselves a kaiwhakawā.** Nothing stopped an ordinary account from granting itself the judge role, which carries the power to edit or delete anybody's scores, void sessions, and see every player's koha donations and who voted for what. Only Tāne was ever meant to have it. The role is now locked, and the only way to grant it is still by hand in the database.
- **A player could enter scores into games that had already finished.** You could add or change a score in a session from weeks ago, including sessions you never turned up to, and set your own points total directly. Scores can now only be entered while a session is actually running, points are worked out by the server and never accepted from a phone, and only a kaiwhakawā can add a guest player. Judges keep the ability to correct a score after a session has closed, because that is a real part of the job.
- Your score itself is still something you type in, and that is on purpose: the sport already requires a result to be filmed or witnessed. What changed is that a score can no longer be quietly rewritten later.

### Added
- **A safe public roster.** The leaderboard, the game report and the live session all need to show other players' names and divisions. They now read a roster that contains only that, and no contact details at all. This is the groundwork for the next release, which closes off the rest.
- **Your "show my full name" choice now actually does something.** You are asked at registration whether your legal name should appear on public leaderboards, and it defaults to no. That answer was never checked, so full names were readable regardless. It is now enforced where it should have been all along, in the database.

### Changed
- **Your exact date of birth no longer leaves the database.** The Junior age chips and the U10/U12/U14/U16 badges need an age bracket, not a birthday, so the bracket is now worked out server-side and only the bracket is sent.
- One small consequence of that: a player who has turned 17 but is still listed in Juniors no longer gets a U16 badge. Previously the badge had no upper limit, so any age from 14 up showed as U16.

## [0.5.5.0] - 2026-08-13

### Fixed
- **A page that logged you in could be stored by a shared cache.** Sign-in responses were marked publicly cacheable, so in principle a cache sitting between you and the site could hold one player's logged-in session and hand it to somebody else. Those responses are now marked never-store, which is what Supabase intended all along.
- **Your login is now marked HTTPS-only.** The session cookie never carried the flag that stops a browser sending it over an insecure connection.
- **A sign-in link could be crafted to bounce you somewhere else.** The "where to go after login" part of the address is now checked, so it can only ever send you to a page on AllSport. Previously a link could be written that looked like allsport.nz but landed you on another site with the login screen still showing.

### Added
- **The site now tells your browser exactly which other sites it is allowed to talk to** — AllSport itself, our database, and Google Fonts, and nothing else. If anything ever got injected into a page, it has nowhere to send your data.
- **AllSport can no longer be embedded inside another site's page.** This is what stops a copycat page framing the live scoring screen and collecting taps meant for us.
- **Camera, microphone and location are switched off at the browser level.** The app never asks for them, and now it cannot.

### Changed
- Pages are no longer served with a header inviting any other website to read them.
- Twenty-seven tests now cover the security settings above, because a security setting is the kind of thing that breaks silently: remove it and nothing looks wrong.

## [0.5.4.0] - 2026-08-07

### Added
- **Your colours never reset.** Every point you have ever earned counts toward your next colour, for as long as you play. Cross a threshold and that colour is yours permanently — it can't be taken back, even if a session is later voided or a score corrected.
- **Nine more colours beyond Taniwha.** Past Taniwha the colours begin again — Taniwha Kiwikiwi, Taniwha Whero, and on — each another 10,000 points, ending at **Ngā Taniwha** on 100,000, where you earn the whole crest. The Colour Key on the leaderboard hides these behind a "Beyond Taniwha" reveal until you want to see them.
- **Your kaiwhakawā knows before you do.** During a session, the Kaiwhakawā tab shows who is about to earn a colour, and tells them the moment it is certain — certain meaning it holds even if you finish last from here. They tap Celebrated, and that is when you find out. The moment happens in the room instead of arriving on your phone after everyone has gone home.
- **A colour timeline.** Tap your Colours card and you now see every colour you have ever earned, with the date and the session it happened in. Backfilled from your real history, so it is full from day one.
- **"Approaching a colour" on the judge panel** — who is closest to their next colour, measured in sessions rather than points, so a session can be planned around it.
- **A colour moment at the end of a session.** Earn a colour and it leads the end-of-session screen, above your placement.

### Changed
- **Your colour and your leaderboard rank are now two different things.** The leaderboard still resets every January, so there is always a fresh race and a new player can climb it. Your colour comes from your lifetime total and only ever goes up.
- **Historic points from 2025 have finally been applied** — Rodrigo, Salvador and Zeke's earlier play now counts toward their colours. It had never actually taken effect.
- The Colours card drops its year tabs — with lifetime points there is nothing to switch between.

### Fixed
- A colour announced by a kaiwhakawā could, in rare cases, not actually have been awarded if scores changed at the same moment. The app now confirms with the server before saying anything out loud.
- Kōwhai rendered as two slightly different yellows depending on which screen you were on.

## [0.5.3.0] - 2026-08-01

### Added
- **Seven new events, bringing the roster to 120** — **Arm Wrestling** and **Tug of War** join Power, **Capture the Flag** and **Kabaddi** join Speed, **Wheelbarrow Push** and **Wheelbarrow Pull** join Aerobic Endurance (same weight ladder as Weighted Carry, 5kg through 100kg over 200m, fastest wins), and **Kubb** returns to Aim & Precision. All seven have full how-to and rules text and their own icons, so every one of the 120 events now has artwork.

### Changed
- **Every domain now holds exactly twelve events** — the roster has been reconciled against the current programming, so no domain is bigger than another when an event is drawn.
- **Leg Extension is now Leg Ext Hold** — it changes from a heaviest-weight lift to a timed hold with seven difficulty tiers, from bodyweight up to 24kg. Hold both legs locked out for as long as you can; longest hold at your tier wins.
- **Events renamed for clarity** — Pause Squat is now Pause Back Squat, Pause Chin Up is Pause Chinup, Turkish Get Up is Turkish Getup, Flag is Human Flag, Finger Push Up is Finger Pushup, Ham Curl is Hamstring Curl, Foot Behind Head is Foot Behind Head Pose, and Toe Balance is Toe Squat. Your history for all of these carries over.
- **Some events moved domain** — Headstand and L-Sit Hold move to Calisthenics, Toe Lift and Toe Squat move to Anaerobic Endurance, and American Football moves to Speed.

### Fixed
- **Personal bests that had gone missing are back** — renaming an event used to quietly detach every score you'd ever set on it, so those bests stopped showing on your Personal Bests page and stopped counting toward your Top %. Scores from before a rename now reattach, including events renamed in earlier releases such as Handbalance, Rope Climb, Zercher Deadlift, Shot Put and Javelin Throw.
- **Weight entry on Pause Chinup's top tier** — the Weighted Chinup tier takes a weight instead of reps, and the rename would have silently turned that back into a rep count on both new and past sessions.

### Removed
- **Nine events retired** — Reverse Hyper, Triple Jump, 400m Race, 50m Sprint, Football Dribble, Hockey Dribble, Walking, Backwards Walk and Airsoft. Scores you already set on them stay in your session history.

## [0.5.2.0] - 2026-07-30

### Changed
- **Kaiwhakawā scoring now looks and works like the player screen** — the judge tab was still on the old two-column card grid while players moved to the new layout. It now uses the same event list, the same tap-to-score quick-entry sheet, and the same progress bar, so there's one way to score in AllSport instead of two.
- **Pick a player by tapping their name** — the dropdown is gone. Everyone in the session is a chip along the top: tap to score for them, tap again to go back. Guests you've already scored get their own chip too, so you never retype a guest's name mid-session. "+ Player" reaches anyone else registered, and "+ Guest" takes a new name.
- **See who still needs scoring at a glance** — with nobody selected, the tab now shows the session roster: every player with a progress bar and how many of the ten events they've done, so you can go straight to whoever is behind. Tap a row to start scoring them.
- **Score confirmations name the player** — a kaiwhakawā scoring for several people in a row now sees "Meredith — Deadlift — 95kg × 3", so it's obvious the score landed on the right person. Personal-best alerts still show. The player-only celebrations (effort cap, all-ten-events, new event unlocked) stay on the player's own screen.

### Fixed
- **Wrong personal best when switching players quickly** — the judge tab kept the previous player's season PR on screen while the new player's loaded, which also fed the wrong target into their effort task. It now clears immediately and ignores out-of-order responses. Easy to hit now that switching players is a single tap.

### Removed
- **The old judge event-card grid** — around 510 lines of duplicated scoring code deleted. Scoring now runs through one code path for players and kaiwhakawā alike.

## [0.5.1.0] - 2026-07-16

### Changed
- **"My 100" is now "My Events"** — the dashboard card and its modal are renamed, and the confusing "skill" score is gone. Instead you now see how you actually rank against your division: **Top X%** on every event and domain (the share of players who've played it that your best beats), or **1st** when nobody has beaten your best.
- **My Events dashboard card** — cleaner at a glance: one colourful bar shows how many of the 105 events you've played (with the count), plus your **Top Domain** and **Top Event** with their icons and your Top % in each. The old wins/average/events row and the busy dot grid are gone.
- **My Events modal** — opens to your session wins, average placement, and total games played, then your **strongest and weakest** events side by side. Every domain is now expandable: tap to see each event with its icon and your Top %, including the events you haven't played yet (shown dimmed) so you can spot where the easy ranking wins are.
- **Leaderboard Top Domain / Top Event** — now read as "Power · Top 8%" or "Deadlift · 1st", so the whole app speaks one ranking language.

## [0.5.0.1] - 2026-07-15

### Changed
- **Personal Bests page — domains now collapse** — /prs opens with all ten domains collapsed. Each domain row shows its own icon, the domain name in its colour, and a PB count (events with a result / total in that domain). Tap a domain to expand its event rows; each event now shows its pictogram icon, dimmed for events you haven't scored yet. Domains open independently, and event rows still expand to full PB history. New `DomainIcon` component and `public/domain-icons/` icon set (masked and tinted the domain colour like the event icons).

## [0.5.0.0] - 2026-07-14

### Added
- **Skill ratings** — every player now has a 0–100 skill score per event and per domain, computed from a multiplayer Elo run over session results (each event is a mini tournament within your division pool). 50 is the division average; 100 takes sustained dominance. Shown on the My 100 card, the new My Stats modal, and the leaderboard. Lives in `lib/rating.ts` with unit tests.
- **My Stats modal** — tapping My 100 opens a full breakdown: session wins, average placement, events played, your top event and top domain, and a per-domain skill bar with coverage.
- **Bowling** — new Aim & Precision event (head-to-head W/D/L over a set number of frames). Brings the catalogue to 105 events.
- **Quarterly wellbeing check-in** — a short, validated survey (WHO-5 wellbeing, physical-activity days, self-rated fitness, and confidence/enjoyment/belonging) that appears on the dashboard no more than once a quarter. Answers stay private to the player; kaiwhakawā see only aggregate trends by cohort (with small groups suppressed) plus a CSV export for funder evidence. Migration `20260714_wellbeing_survey.sql`.

### Changed
- **My 100 is now a stat card** — alongside the coverage dots it shows wins, average place, events played, per-domain skill scores, and your top event, and opens the My Stats modal instead of jumping straight to /prs.
- **Leaderboard columns** — Avg Place is replaced by Wins, Top Domain, and Top Event. The board now also filters to the current season only (it was mixing seasons before).
- **Difficulty tier names shortened** — 73 overflowing tier names that ran off the in-game event buttons are trimmed; the detailed judge criteria move to a new per-tier "detail" line shown in the HOW TO sheet and on event pages.
- **Selwyn Winter Jam** — the /schedule block is now a results recap with division champions instead of an advert for a past date.

### Fixed
- **Double-counted games and points** — every player was being recorded as playing each session twice, doubling their season points and session count. Root cause: an orphaned second trigger (`on_session_end`) left over from an April schema migration fired alongside the real one on every session close. Migration `20260713_fix_double_award.sql` drops the orphan, makes the award function claim each session atomically so it can never double-fire again, and rebuilds 2026 rankings from the (correct) session summaries.
- **Breath Hold ranked backwards** — it now correctly rewards longer holds (was `time` mode / shorter-wins); its effort task is 80% of your PR. Existing scores are flipped by migration `20260713b_breath_hold_duck_walk.sql`.
- **Duck Walk ranking** — retiered to distance walks only (10m–200m, faster wins) and added to the timed-effort set; historical scores re-encoded by the same migration.

## [0.4.1.0] - 2026-07-07

### Added
- **Session-end moment** — when a session ends, players who played see a full-screen wrap-up: final division placement, placement + effort points earned, every PR set today, and their colour bar animating the session's points in, with a link to the full game report. Shows once per session; if points haven't been finalised yet it shows a provisional total computed from the live scores.
- **Session milestones** — your 10th, 25th and 50th session are called out in the wrap-up. The 10th also tells you your inviter's referral just qualified.
- **PR and unlock toasts** — a new personal record now gets a gold rainbow-striped toast with a pop animation, and playing an event for the very first time gets a "New event unlocked" toast. Effort credit earned by a submission ("+5 effort") is shown on any toast.
- **Effort maxed moment** — hitting effort level 20/20 shows a one-time congratulation, and scoring all 10 events plays a one-time shimmer across the progress bar with an "All 10 events played" label.
- **My 100 dashboard card** — lifetime event coverage as 10 domain-coloured dot rows ("{n} of 100 events played"), tapping through to your personal bests.
- **Next session countdown** — the dashboard's Join a Game card now shows the next scheduled session ("Next session: Thursday 4:30pm — in 26 hours", NZ time) instead of a grey "No Session Running". The countdown maths lives in `lib/schedule.ts` with 9 unit tests.

### Changed
- **Players land on their own tab** in a live session — the leaderboard stays one tap away.
- **Live session banner celebrates rank improvements** — moving up the division briefly animates "3rd → 2nd"; rank drops stay quiet.

### Fixed
- **Leaderboard Avg Place column** — was "—" for every player; a new DB trigger + backfill (migration `20260707_leaderboard_cleanup.sql`, run in the Supabase SQL Editor) now maintains each player's season average placement.
- **Felix Bates no longer appears twice on the leaderboard** — his orphaned 'Youth' rankings row is merged into 'Juniors' by the same migration.
- **Grandmaster leaderboard tabs were always empty** — the tab keys said "Grandmasters" but the database divisions are "Grandmaster Men/Women"; the legacy Youth tab is gone too.
- **Leaderboard copy corrected** — colours are earned the moment you cross a threshold (not "awarded at year end"); points reset each January.

## [0.4.0.0] - 2026-07-05

### Added
- **Quick-entry score sheet** — tapping an event in a live session now opens a bottom sheet pre-filled from your best score today (or your season PR), with big +/− steppers (weight ±2.5kg, reps ±1, time ±5s), one-tap quick picks ("Today · 120kg × 3", "PR · 140kg", "PR +2.5kg"), a tier chip selector, and Win/Draw/Loss buttons with opponent quick-picks. The submit button always restates exactly what you're submitting. Most scores now go in without ever opening the keyboard.
- **How To at the point of play** — a HOW TO button inside the score sheet flips to how-to-perform instructions, rules and standards, and the full difficulty tier list for the event you're about to play.
- **Event how-to content for all 104 events** — 94 events that previously said "Content coming soon" now have written how-to-perform and rules content, covering judge standards, tier declaration, and scoring direction for every event.
- **Event pictograms** — every event now shows a silhouette icon in its domain colour across the live session screen, replacing domain numbers. Icons live in `public/event-icons/{slug}.png` and are recoloured automatically for the dark theme; events without an icon fall back to their emoji.
- **Session progress bar** — the live session screen shows ten domain-coloured segments that fill as you score events, plus your effort level.
- **Scoring unit tests** — the raw_score encoding logic for every input mode is now extracted to `lib/scoring.ts` with 28 unit tests (including the timed-effort inversion and Shoulder Dislocate's narrower-is-better encoding).

### Changed
- **Live session event grid replaced by a "Still to play" / "Scored" list** — unplayed events are highlighted with a "Tap to score" prompt; scored events show your score and your live "Nth in event" division rank. Judge tabs (Kaiwhakawā and Summary) keep the original card layout.
- **Score entry logic unified** — the judge card and the new player sheet now share one code path for all score encodings, so they can never drift apart.

## [0.3.3.0] - 2026-07-03

### Changed
- **Homepage redesigned** — new hero headline "One Sport, Every Sport." over the true brand rainbow, refreshed copy (better at everything / one sport for everyone / play solo or with whānau), and a koha-only badge.
- **Landing page pulled onto the official brand palette** — replaced the off-brand hero and section colours (#e63946, #2563eb, #9333ea, yellow) with the canonical tokens (#EA4742, #2371BB, #B87DB5) and the pink-inclusive six-colour rainbow. Scoped to the landing page; global tokens are unchanged.
- **Event pools refreshed** to current lists (Sandbag to Shoulder, Ultimate Frisbee, Rats & Rabbits, Speed Chess, Foot Juggling).
- **Colour ladder** now shows the point threshold for each grade (0–499 … 10,000+).
- **Metadata title and description** updated to the new tagline.

### Added
- **Session times band** on the homepage — Tuesday and Thursday 4:30pm, Saturday 9am at 26 Carbine Place, Sockburn, with a link to the full schedule.
- **"How it works" stat row** (10 disciplines · 100 minutes · lowest total wins) folded into the What Is AllSport section.

### Removed
- **Clunky "One session, all of you" format section** — replaced by the inline stat row above.

## [0.3.2.0] - 2026-06-10

### Fixed
- **Women's / Masters Women now appear on the leaderboard** — root cause was that the Masters/Grandmaster chips switched the entire ranking pool, making any player registered as "Masters Women" invisible unless the chip was toggled. All women (Women's + Masters Women + Grandmaster Women) now rank together in a unified pool. Same fix applied to Men's.
- **Leaderboard auto-refreshes without manual page reload** — added a 15-second polling fallback alongside the existing realtime subscription so scores appear automatically.
- **Men's, Women's, and Juniors sections always visible** — previously hidden entirely when no scores were submitted. Now always rendered with a "No scores yet" placeholder.

### Added
- **Total placement score on every leaderboard row** — each player row now shows their cumulative placement score (e.g. `9pts`), the sum of ordinal event placements (lower = better).
- **Masters/Grandmaster sub-division rank badge** — when viewing the full Men's or Women's pool, Masters and Grandmaster players show a secondary rank label (e.g. "1st Masters") below their overall rank.
- **Judge Game Summary tab** — a new "Summary" tab (visible to Kaiwhakawā only) shows all three divisions with all players ranked by total placement score. Each player is expandable to see all event scores and ordinal placements. Judges can delete any score directly from this view, live or post-session.

## [0.3.1.0] - 2026-06-08

### Changed
- **Live session in-game screen redesigned** — top banner now shows the player's current division placement (ordinal) and time remaining side by side, replacing the removed join-code display.
- **Event cards collapsed view updated** — now shows Score, Division rank for that specific event (with medal colours for top 3), and Effort Level. Personal record removed from collapsed view.
- **Event cards expanded view** — "Today's Top Score" is now the player's own session best; "All Today's Scores" shows the player's own submissions only.
- **Live session leaderboard replaced** — tab-based system replaced by three simultaneous sections: Men's, Women's, and Juniors. No effort leaderboard (effort shown on event buttons only).
- **Leaderboard top 3 expandable** — tap any top-3 row to see all event scores and ordinal placements. "Show all" expands ranks 4+.
- **Logged-in player pinned** — current player appears pinned below top 3 with their actual rank and a "YOU" label.
- **Masters/Grandmaster toggle per gender section** — replacing the section outright rather than adding extra rows.
- **Junior age year chips** — exact age shown (not cumulative U-age), only ages present in the session; combinable with event filter.
- **Event filter** — replaces overall ranking with event-specific flat list; age + event filters work together.

## [0.3.0.2] - 2026-06-02

### Changed
- **Domain names and order clarified across the entire app** — five domains renamed and four renumbered. New canonical order: Maximal Strength (1), Calisthenics (2), Power (3), Speed (4), Anaerobic Endurance (5), Aerobic Endurance (6), Flexibility (7), Body Awareness (8), Coordination (9), Aim & Precision (10). Old names (Relative Strength, Muscular Endurance, Flexibility & Mobility, Speed & Agility, Co-ordination) are retired.
- Updated all pages: homepage, How To Play, scoring setup, event voting, and judge panel now show the new names and order.
- DB migration `20260602_rename_domains.sql` backfills all historical session and vote data to the new domain numbers and names.

## [0.3.0.2] - 2026-05-07

### Fixed
- **Leaderboard now ranks players by total session placement** — the competitive tab shows players ordered by their combined placement score across all events (lowest = 1st), not an event-by-event list. Expand any player row to see their per-event score and placement.
- **Single-row tab bar** — the two-level Competitive / Effort split is gone. The first tab is always "Effort Level (All-Divisions)" (purple); remaining tabs are division-specific competitive views, shown only when a player from that division has submitted a score. Age labels added: Juniors (U17), Masters Men (40+), Masters Women (40+), Grandmaster Men (60+), Grandmaster Women (60+).
- **Effort tasks unlock on first submission** — effort tasks are now locked only until the player submits their competition score for an event. The session score acts as the baseline PR when no season PR exists, so tasks generate immediately after the first submission.
- **Event button always shows "Effort Level: N"** — unscored events no longer display "— pts"; the effort level counter starts at 0 and increments with qualifying submissions.
- **Reps and hold mode effort tasks** — `reps` events now generate 3/5/8-set tasks at 90/80/70% PR; `hold` events generate a fixed 2-minute task.
- **Difficulty+time task times are proportional** — tasks use ×1.5/×2.0/×3.0 multipliers on the PR hold time, stepping down D-1/D-2/D-3 tiers (previously used fixed 60/120/240s regardless of PR).

## [0.3.0.1] - 2026-04-30

### Fixed
- **Session code not displaying** — the join code was never written to the database when a session was created, leaving the JudgeCard badge and the in-game banner blank. New sessions now generate and store a 6-character alphanumeric code on creation.

## [0.3.0.0] - 2026-04-28

### Added
- **Event pages** — browse all 100 events at `/events`, or go deep on any single
  event at `/events/[slug]`. Each event page shows how to perform it, the rules,
  scoring method, difficulty tiers (D1–Dn), disadvantage options, and your
  personal best for that event if you're logged in.
- **Personal bests page** — `/prs` shows your best result for every one of the
  100 events, grouped by domain. Tap any event to expand the full history with
  PB badge, championship flags, and difficulty tier labels. Switch between this
  season and all-time with the tab at the top.
- **Difficulty tiers** — 24 skill events now have D1–Dn tier selectors in the
  live scoring view. Breakdancing and Standing Split use a tier × time formula
  so harder variations always rank above easier ones regardless of performance time.
- **Disadvantage system** — players can self-declare a small or large disadvantage
  before competing. Strength events (Domain 1 and 2) apply a 1.2× or 1.5× score
  multiplier. All events record the declaration for future reference.
- **All-Divisions tab** — the combined division tab is now labelled "All-Divisions"
  throughout the live scoring leaderboard.
- **Missing score = last place** — players who submit at least one result in a
  session but miss an event are assigned last place for that event in the standings.

### Changed
- **Dashboard Colours section** — the grade section is now called "Colours" and
  the progress bar uses the colour of your current grade (White → Taniwha Black).
  Year tabs are computed from your actual ranking history (no placeholder years).
- **Session history summary** — each recent session on the dashboard now has a
  "View Summary" popup showing your per-event scores and placements.
- **Browse all events link** — the How to Play page now links to `/events` and
  each domain accordion links to the full event list.
- **Difficulty tier labels** — D1–Dn range is shown on event buttons in session
  setup and on event rows in the live session event list.
- **T-Race** renamed from T-Test; **Chin Hang** renamed from Chin Lift — updated
  across scoring setup, live session, and event data.
- **My Personal Bests** — the dashboard now links to `/prs` instead of showing
  a stub card.

### Fixed
- **Post-game standings lookup** — player lookup in the post-game popup now uses
  `player_id` rather than display name (display name changes no longer cause a
  missing placement).
- **Judge edit clears adjusted_score** — editing a result as a judge now sets
  `adjusted_score = null` so the override isn't contaminated by a prior
  disadvantage multiplier.
- **Difficulty tier guard** — if a tier name is no longer found in event data,
  score computation returns 0 rather than a large negative value.
- **Ordinal suffixes** — 11th, 12th, 13th now display correctly (was 11st/12nd/13rd).
- **Personal best query** — event detail page now correctly filters results by
  event name (was returning the global best across all events).
- **React key collision** — no-score ghost entries now use `player_id` as the
  key component to avoid collisions with real players who have similar names.
- **Session summary null guard** — View Summary button in the dashboard now guards
  against a null `userId` before fetching results.
- **CURRENT_YEAR** — personal bests page now derives the season year from the
  system clock rather than a hardcoded 2026 constant.

## [0.2.0.1] - 2026-04-23

### Fixed
- **Google OAuth registration loop** — new players completing registration via Google
  sign-in were stuck in an infinite loop ("No player profile found") because the
  `players` table had no RLS INSERT policy for self-registration. Added
  `Players can insert own profile` and `Players can update own profile` RLS policies.
  Profile save errors are now surfaced in the UI rather than silently swallowed.

## [0.2.0.0] - 2026-04-22

### Added
- **Family accounts** — parents can add whānau profiles from the dashboard and submit
  scores on their behalf during sessions. The "Submitting as" switcher in the live
  session view makes it easy to record results for each family member. Division is
  set automatically based on age, with a gender toggle for adult family members.
- **Automatic point calculation** — session points are now awarded automatically when a
  session closes (either by judge or by the 100-minute timer). The trigger runs
  placement scoring, bonuses, and multipliers and writes to rankings immediately.
- **Sign out button** on the desktop navbar, matching the existing mobile experience.
- **Family accounts DB migration** — `parent_id` column and RLS policies so parents can
  insert, update, and delete their linked child profiles and submit results for them.
- Welcome email task added to P2 backlog.

### Fixed
- Registration now works correctly during live sessions — switched to the SSR-aware
  Supabase client, uses upsert on profile creation, and handles the email-confirmation
  path gracefully.
- Auth callback creates a minimal player profile when an OAuth user signs in without
  completing the registration form (covers the email-confirmation edge case).
- **Point gap calculation** — `v_player_count` now counts distinct players, not total
  result rows. Previously a 5-player session with 10 submitted events per player was
  treated as a 50-player session, giving everyone near-minimum points.
- **Masters Women multiplier** — the ×1.4 branch was unreachable due to ELSIF ordering.
  Masters Women now correctly receive ×1.4 instead of ×1.2.
- Timer in live session no longer makes repeated DB calls after the session ends.
- `handleAddMember` button no longer gets permanently stuck in disabled state if the
  auth check fails.
- Removing a family member now checks for errors before updating the UI.

### Changed
- Legacy `lib/supabase.ts` client deprecated and replaced with a deprecation stub.
  All components now use `supabase-browser.ts` which handles SSR sessions correctly.
