# Algorithmics Thailand — local platform

Phase 0 creates a separate workspace alongside the existing Robotics app. React 19 was explicitly approved by the owner. The original Robotics, Luau and SalaryRevision sources remain intact.

This is a **setup preview**, not a login system. `/learn`, `/family`, `/teach` and `/admin` show bilingual role layouts without private data, accounts or authorization. Authentication, organization schema, RLS and synthetic demo accounts are Phase 1 work. Luau and Robotics packages currently establish workspace boundaries; their runtimes and lessons have not been migrated.

## Start

Use Node 24 and Docker Desktop with Linux containers. Run these commands from `D:\prototype1\platform`:

```powershell
npm exec --yes --package=pnpm@10.34.5 -- pnpm install --frozen-lockfile
npm exec --yes --package=pnpm@10.34.5 -- pnpm db:start
npm exec --yes --package=pnpm@10.34.5 -- pnpm dev
```

If pnpm 10.34.5 is already available, use `pnpm` directly. It is pinned because the pnpm 12.6.0 npm launcher failed on this Windows installation; no global package manager or system configuration was replaced.

Open [the platform](http://127.0.0.1:5175/). The existing Robotics preview uses its separate port. Local Supabase Studio is at [localhost:54323](http://127.0.0.1:54323/).

`db:start` creates a dedicated Docker network that publishes ports on loopback, starts local Supabase, and writes **only** the local URL and public browser key to ignored `apps/web/.env.local`. It never prints private keys. The first startup downloads Docker images and can take several minutes. Sanitized CLI logs stay in ignored `.local/`.

If Supabase was started separately, run `pnpm env:local`. An existing manually managed `.env.local` is preserved rather than overwritten.

## Verify

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm db:reset
pnpm test:db
pnpm db:lint
pnpm test:e2e
```

Use the same `npm exec --yes --package=pnpm@10.34.5 --` prefix if pnpm is not on PATH. The browser suite uses installed Microsoft Edge and requires the real local database. Its screenshots and report are written to ignored `test-results/`. It covers four role previews in both languages at 390 × 844 and 1440 × 900, keyboard navigation, language persistence, accessibility, and recovery from a malformed response. Emulation does not replace a physical iPhone, iPad or Android test.

`db:reset` rebuilds **only this local development database** from migrations and the seed files in `supabase/seed/`. Phase 0 intentionally seeds no people or school records. `test:db` runs pgTAP against the tableless `platform_health()` function. There are no application tables or RLS policies yet; these checks are not evidence of future role isolation.

Use `pnpm db:status` for a key-free status summary and `pnpm db:stop` to stop the stack while retaining local Docker volumes.

Test and review tooling runs only on the local demo stack (DATA_RULES rules 3 and 9). `scripts/demo-target.mjs` (`assertDemoTarget`) refuses, once per process and failing closed, a database whose `public.ops_settings` has a `real_data_marker` (for `db:reset`, every database in the demo cluster, because reset removes the whole volume), a database container that is not `supabase_db_<project_id>` publishing the `[db]` port on loopback, an API URL off the `[api]` port (both ports read from `supabase/config.toml`), any other running `supabase_*` stack (one local stack at a time), and a `.env*` file in `platform/` or `platform/supabase/` that sets a `SUPABASE_` variable. Every script that launches the Supabase CLI passes `--workdir` and strips `SUPABASE_` variables from its environment (`supabaseCliArgs`, `supabaseCliEnv`), so the CLI acts on the stack `config.toml` names, the one the guard checked. It guards `db:reset`, `test:db`, `db:lint`, `env:local`, `db:start` (before start: no other stack, no redirecting `.env`; after: its env step), the Playwright test server (every Playwright config, including review packs), `tests/support/local-db.ts`, the race and check scripts in `scripts/`, and the Edge integration scripts.

## Boundaries

- `apps/web`: React + TypeScript, Vite, React Router and TanStack Query; all visible copy is in `src/i18n/{th,en}.ts`.
- `packages/ui`: shared initial visual tokens; `packages/course-sdk`: initial course identifiers.
- `courses/{luau,robotics}`: package placeholders for later migrations.
- `supabase`: versioned SQL, repeatable seed, policy/function tests and future Edge Functions.
- Vite permits only the reviewed local URL and public key variables; cloud URLs and privileged/unknown browser variables are rejected.
- Private teaching history, credentials, dependencies, vendor software and generated artifacts are ignored. Do not copy real names/comments into fixtures or logs.

Follow the approved [plan](../docs/Plan.md), [audit](../docs/AUDIT.md), and [progress record](../docs/PROGRESS.md). Complete the current gate and obtain owner approval before each next phase. Commits stay local; no push is authorized.

Setup follows the official [pnpm workspace documentation](https://pnpm.io/workspaces) and [Supabase local development workflow](https://supabase.com/docs/guides/local-development/cli/getting-started).
