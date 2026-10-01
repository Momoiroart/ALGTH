# Owner TEST/R17 preflight — 1 October 2026

Status: documentation preparation independently reviewed and Approved by GPT. Command paths, target/window guards, scenario dates and 14 local references were checked against source. No hosted command, deployment, rehearsal, private-data read or launch approval was performed by this task.

## First unfinished step

The projects and Netlify account exist; W2 private-stack isolation and W4 local gates are complete. These do not certify hosted settings or a deployed TEST build. Current TEST migrations/functions/bootstrap/site deployment and R17 execution remain unverified.

The Owner first approves the exact combined deployment commit and reserves a terminal window. The class-browser candidate and R18 payroll work need their own review/merge decisions before a final combined build is frozen. Do not substitute a branch tip or assume the existing local screenshots prove a hosted deployment.

## Owner checklist before the session

- [ ] Name the approved full `<sha>` in TEAM_CHAT and freeze the source checkout used by the absolute script paths at that commit. CLI, migrations/functions and web build must agree. From `D:\algth-cloud`, `git -C D:\prototype1 rev-parse HEAD` must match it.
- [ ] Reserve the Owner terminal session. Pause agents before Supabase CLI login; the account-wide token can access production. Every cloud command stays in a plain terminal outside the repo, never an agent `!` command or tool.
- [ ] Use Node 24.x and pnpm 10.34.5. Keep `supabase link` and locked dependency installation in the clean `git archive` export under `D:\algth-cloud`; never link the repo or push demo seeds.
- [ ] Privately identify the TEST project and Netlify site. Keep the TEST database password and a unique synthetic rehearsal admin email/password in the password manager. Admin password: 16+ characters, never reused in production. The Owner types prompts; no password/key/token/project ref goes to an agent, argument, environment variable or transcript. Existing repo-root public `TEST_` configuration is read only by the reviewed tools; agents do not open `.env`.
- [ ] Owner verifies TEST region Singapore, Pro daily backups, Supabase-account MFA, and the settings in [cloud setup section 1](../runbooks/cloud-setup.md#1-dashboard-settings-test-project): public signup off; minimum password 10; secure password change and current-password requirement on; leaked-password protection on; inactivity timeout chosen; JWT expiry 3600; TEST-only site/redirect URLs; exposed schemas limited to public (plus graphql_public if listed). Local config and `db push` do not prove these dashboard settings.
- [ ] Use the same commit's bootstrap SQL. TEST has one school, no real-data marker, imports/pay locks off and nine unconfirmed provisional rates: `1, true, false, false, 9`. Owner reviews Security Advisor: zero errors and every warning reviewed. Do not repeat bootstrap on an existing school.
- [ ] Confirm the R17 scenario and window. The existing runbook uses go-live 6 October / snapshot 4 October. A 14 October launch is proposed, not adopted; its scenario/date checks and counts need a fresh reviewed baseline. The generator currently fixes `asOf` at 4 October; `synthetic-exports` exposes no snapshot-date option.
- [ ] No REAL-DATA WINDOW is open. The TEST dump needs the running demo DB container and a stopped private stack; R17 cannot overlap RD1/RD2. Reserve the root assistant's exclusive dump/DB window; do not run a second local stack or reset/reseed the retained demo.
- [ ] Owner obtains TEST Session pooler host and CA certificate outside the repo, temporarily permits their address under TEST Network restrictions, and uses an interactive terminal. The dump checks the typed project ref, certificate and SCRAM authentication before keeping a backup.

Real class/teacher/slot decisions are needed for RD0/RD1/RD2, separately and privately with the named admin. Synthetic TEST preparation does not require an agent to read those facts. Privacy/purge remains parked under the Owner's 30 September decision; DATA_RULES prerequisites are not waived. Resolve the applicable prerequisite at the launch gate before real staff/pupil cloud processing; this task does not restart that work.

## Owner-run sequence and counts to return

1. Follow [cloud setup sections 2–4](../runbooks/cloud-setup.md#2-database-and-functions-terminal): archive the approved commit outside the repo; install locked dependencies; login/link; inspect migration dry-run; push without seeds; deploy every function; set TEST-only ALLOWED_ORIGINS; unlink/logout; bootstrap once; build and drag the checked dist folder into Netlify. `build.problems 0` is required before deploy. Use a fresh export folder; the build refuses an existing output folder.
2. After each CLI login session: `supabase unlink`, `supabase logout`, then `supabase projects list` must fail with no access token. Netlify uses drag-and-drop; if its CLI was used, log out there too. Delete deployment exports carrying project traces as the runbook directs. Resume agents only after the logout check. No production/service-role secret is copied to this PC or Netlify.
3. Follow [R17 section 0](../runbooks/r17-rehearsal.md#0-before-the-window): account-cleanliness query must be zero; `nologin-check --target test` must end with refused 6, removed 1 and `ok`. Unexpected refusal/removal results stop the session; use only the documented bounded recovery, never an automatic repeat loop.
4. Follow [R17 section 1](../runbooks/r17-rehearsal.md#1-synthetic-data-no-real-file-is-involved): create synthetic exports/project/decisions in a fresh unused system-temp folder. Existing 6 October scenario counts are suggested classes 214, teachers 50, pupils 300, memberships 370, drift 62, clashes 11, then files 3 / writes 93. They are scenario-specific; unexplained differences need review. The synthetic teacher03 login is created in TEST before timing; its card stays in the Owner's password manager.
5. Time [R17 sections 2–3](../runbooks/r17-rehearsal.md#2-the-dump-first-the-timed-run-starts-here): TEST dump/full readback/SHA, cutover, teachers, rooms, classes, pupils, sessions dry-run, sessions, close, verify and health. Return step timings, dump bytes/entries above zero and SHA `True`; verify must-be-zero/privacy counts zero, cutover correct, classes all Algonova, health attention zero. Existing scenario expects teachers linked 47 and closure days skipped.
6. Owner inspects [R17 section 4](../runbooks/r17-rehearsal.md#4-what-the-owner-checks-in-the-test-site): time admin/classes and teacher/calendar/report loads, check three classes and no-login labels, then move one meeting. Do not add pupils during this rehearsal: those app-created pupils are not run items and undo would leave them.
7. Complete [R17 section 5](../runbooks/r17-rehearsal.md#5-the-undo-and-the-removal-of-no-login-pupils): undo until failed zero, sweep while failures remain or the removed batch is 100, then verify classes/sessions/roster pupils and all must-be-zero checks are zero. Synthetic teacher logins remain. Delete checked TEST dumps and remove the temporary Network restriction allowance.
8. Report only counts, timings, fixed error codes and the approved commit. Existing R17 passes when the timed dump/load is under two hours, verification is clean, undo/removal finish cleanly and the dump SHA check passes. Hosted screenshots, row values and credentials do not go in TEAM_CHAT.

Additional proposed capacity checks: cold/warm query counts and bytes, save latency on weak staff devices, and a load test at an Owner-agreed simultaneous-user peak. These are not existing R17 pass thresholds. UI pagination alone does not prove capacity for 100–1000 daily users.

## Documentation checks and source references

Static review follows the tracked scripts; no commands in these instructions were executed. [cloud-build.mjs](../../platform/scripts/cloud-build.mjs) builds a clean commit export, verifies project separation/keys/local URLs and adds CSP/redirect checks. [migration/targets.ts](../../platform/scripts/migration/targets.ts) refuses production/listed/marked targets for synthetic runs. [real-data-stack.mjs](../../platform/scripts/real-data-stack.mjs) selects only the demo container for TEST dumps and requires certificate verification/full readback. [synthetic.ts](../../platform/scripts/migration/synthetic.ts) holds the fixed 4 October snapshot. Node/pnpm versions come from [platform/package.json](../../platform/package.json).

The corrections affect only cloud-setup, r17-rehearsal and this checklist. PLAN, MIGRATION_PLAN, DATA_RULES and canonical TEAM_CHAT/PROGRESS are unchanged. W2/W4 evidence is reused, not rerun; no launch certification is implied.

## Local review links and accounts

Local candidate: http://127.0.0.1:5177/login . Approved baseline: http://127.0.0.1:5175/login . Class-browser deck: http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html ; account card: http://127.0.0.1:5181/2026-10-01_0217_class-browser/accounts.html . These links use the prior verified local synthetic handoff; this documentation task did not re-test them.

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Home/map; preserve retained POSN state |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Linked child and calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Assigned classes, calendar and reports |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Branch counts, search/filter/page, Open/Back and Teacher accounts |

Hosted TEST URL and its credentials are unknown/unverified. The Owner selects the synthetic admin credentials privately; teacher03's card is created during the session. No hosted student/parent flow is certified. Physical iPad/iPhone/Android, robot upload, production and concurrent capacity remain unverified.
