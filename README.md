# AllSport Aotearoa

A decathlon-style community sport from Ōtautahi (Christchurch), Aotearoa New Zealand.
Each game is 100 minutes and 10 events, one drawn from each of 10 domains (Maximal
Strength, Calisthenics, Power, Speed, Stamina, Endurance, Flexibility, Control,
Coordination, Aim) out of a roster of 154 sports and exercises. It is koha-based:
free to play, donations welcome.

This repository is the web app at [allsport.nz](https://allsport.nz): players
register, find and play live games, log their own workouts, earn **colours** (the
only progression) and appear on the season leaderboard. Kaiārahi run games, and
the head staff (Kaiwhakawā) manage programmes, rosters, timesheets and funder reports.

## Stack

- **Next.js 16** (App Router), **React 19** with the React Compiler, TypeScript.
- **Supabase**: Postgres, Auth (email and Google), Realtime Broadcast, pg_cron.
  There is no separate backend: the browser talks to Supabase under row-level
  security, and business rules live in pure TypeScript (`lib/`) and SQL
  (`supabase/migrations/`).
- Hosted on **Vercel**. One server route: `app/api/grades/recheck`.

## Getting started

```bash
npm install
npm run dev   # http://localhost:3000, after creating .env.local (below)
```

`.env.local` needs:

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL. The build fails without it. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only: the colour recheck route and two admin scripts. Never prefix it with `NEXT_PUBLIC_`. |

## Checks

Run all of these before opening a pull request (there is no CI):

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
node scripts/check-react-compiler.cjs   # must print nothing
```

Tests are Vitest (`__tests__/`), pinned to `TZ=Pacific/Auckland`. Many are
structural: they read the SQL migrations and fail if a security or scoring rule
is dropped.

## Database changes

Schema and server logic are SQL migrations in `supabase/migrations/`, created
with `supabase migration new` (never hand-named). Migrations are **not** applied
by deploys: they are applied from `main` by someone with CLI access, normally
after the code that needs them is live. See section 12 of `CLAUDE.md` before
touching one.

## Where things are

| Path | What |
|---|---|
| `app/` | Routes (public pages, player pages, `/judge` panel, live scoring) |
| `components/`, `components/play/` | Shared UI and the scoring sheet |
| `lib/` | Pure logic (scoring, grading, schedules, reports) plus the data loaders beside it |
| `lib/eventData.ts` | The 154-event roster, compiled from `EVENT_DIFFICULTY_REVIEW.md` |
| `lib/standards.ts` | Colour standards, compiled from `GRADING_STANDARDS_REVIEW.md` |
| `supabase/migrations/` | Every schema, policy, trigger and RPC change |
| `scripts/` | Sheet compilers, replay and refresh tools, asset checkers |
| `public/` | Event and domain icons, art, logos |

## Documentation

- **`CLAUDE.md`**: the current briefing (architecture, rules, security model). Start here.
- `AGENTS.md`: the operating manual for anyone (or any agent) changing the code.
- `CHANGELOG.md` and `VERSION`: what shipped, and when.
- `TODOS.md`: open work.
- `docs/PROJECT_HISTORY.md`: the full decision record since March 2026.
- `MULTI_LOCATION_PLAN.md`: the plan behind games at several sites (in progress).
- `docs/archive/`: finished plans and drafts, kept for the reasoning behind them.

## Language

Display text uses te reo Māori where the sport does: *koha* (donation),
*Kaiārahi* (whoever runs a game), *Kaiwhakawā* (head staff), *hapū* (groups) and
the colour names (Mā to Taniwha).
