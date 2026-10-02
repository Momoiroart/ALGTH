# Local operations measurement

This is the Owner-approved preparation for the conditional 14 October operations-first release. It measures the existing implementation without changing queries, rates, permissions or ordinary demo data. Complete it before optional R19 preparation. Hosted TEST, private rehearsals and launch acceptance remain separate gates.

## What each mode means

| Mode | Data and execution | What the result establishes |
| --- | --- | --- |
| Actual local | Signed-in public synthetic teacher/admin; retained small demo database; built loopback preview | Measured local cold Classes reads and warm client filtering/navigation for that small dataset |
| Browser fixture | Real synthetic Auth, deterministic operation-response fixtures for empty/500/501/1000 classes | Pagination and browser rendering at the boundaries; mock/browser overhead, not database performance |
| Unit fake client | Real exported loadOpsData, readAllRows and runAction with an in-memory backend and fake successful action | Request budgets, exact-multiple terminal-page behaviour and full refresh after success, without an operation write |

The 25-row class list only bounds rendering. Operations still reads complete tables in batches of up to500, audit up to200, and admin/teacher extras. The cursor reader follows each nonempty page with another request until an empty page proves exhaustion, including when the API returns fewer than500 rows. Empty tables cost one read each; an empty load has21 admin reads,20 teacher reads or22 with both roles, excluding Auth/health. A499- or500-row table costs two reads;501 or1000 costs three. Refetch after a successful action repeats the complete query. Cursors avoid offset drift; these reads are not an atomic database snapshot.

The measurement fixture sorts by the requested key tuple and returns the final empty cursor page. Its guard accepts one exact ascending cursor expression; it rejects duplicate cursor parameters, arbitrary extra filters and a cursor mixed with a nonzero offset. Cursor values remain in memory and do not enter the aggregate report. The earlier dated baseline packs retain their original offset-reader results.

Record individual sequential samples and minimum/median/maximum only. There is no concurrent-load test or certified percentile. Daily user count is a different measure from simultaneous activity. Agree the real peak and acceptance thresholds, then measure the hosted TEST release before choosing query improvements or claiming readiness for 100–1000 daily users.

## Run discipline

Relief owns browser/DB/deck execution under the current TEAM_SETUP, one worker, without a simultaneous private/cloud session. Builders run isolated unit/type/build checks only. Read the latest canonical TEAM_CHAT first. The existing demo-target guard refuses a marked database, another local stack, wrong ports or ambiguous target. Its fixed messages do not print environment values. Do not use a service-role client or copy private data into the harness.

The network guard permits only the known built loopback preview, named local read tables/read-only empty-body RPCs and the selected public synthetic Auth password/refresh exchange. Everything else is refused. Auth bookkeeping is the only expected persisted effect. No operations, learning, SQL fixture, reset, seed, Edge, storage or GraphQL write is needed. Browser traces, video, login screenshots and storage state are disabled. The measurement configuration also sets Playwright 1.63's PLAYWRIGHT_NO_COPY_PROMPT guard to prevent automatic failure DOM snapshots; a fixed-error/source context file can still exist. The network-free fictional-canary probe verifies this behaviour with an intentional fixed failure, without logging the captured runner output or visiting the app.

The collector retains fixed operation names and numeric aggregates only. No rows, response text, full URLs/query strings, request bodies/headers, passwords/tokens or raw error text enter the report. Response bodies are inspected in memory only to count decoded UTF-8 bytes and returned rows. These bytes are not wire-transfer sizes. Summed request durations are not elapsed page time. HTTP error responses and transport failures are counted separately. Warm Income & pay→Classes navigation includes the named teacher pay-summary read when it occurs; Auth, health and password-status checks remain excluded.

Wait for the expected UI state and for all observed operation requests/body-reading work to finish. Network idle alone does not establish a completed measurement. Pending work at finalization is a failure, and a forbidden operation attempt must fail the run rather than quietly disappear from the report.

## Reproduce

Use the reviewed task checkout with existing dependencies and the unchanged built preview on 5175. Select a fresh ignored main-checkout review folder; old packs must not be overwritten. Configuration/code checks are root-owned. The forthcoming evidence note records the exact command, source SHA, dataset mode and checks actually executed.

The browser harness still pins the original approved web tree and asset hashes. It intentionally refuses a changed candidate. Before measuring the paging build, Relief must verify the approved candidate and update those evidence pins; the pure compatibility tests below do not certify a new browser measurement. For source-file comparisons use `git show <commit>:<path>` bytes (LF Git blobs), or explicitly label working-tree CRLF hashes; do not compare the two as though identical.

```powershell
pnpm exec vitest run scripts/measure/ops-measurement.test.mjs scripts/review/ops-measurement-evidence.test.mjs tests/support/ops-measurement.test.ts apps/web/src/features/operations/pagedRead.test.ts apps/web/src/features/operations/r9Wiring.test.ts
pnpm exec tsc --noEmit
node scripts/measure/verify-failure-artifacts.mjs
$env:OPS_MEASURE_DIR = 'D:/prototype1/review/YYYY-MM-DD_HHMM_ops-measurement'
pnpm exec playwright test --config playwright.measure.config.ts --workers=1
$env:REVIEW_DIR = $env:OPS_MEASURE_DIR
$env:REVIEW_TOPIC = 'ops-measurement'
pnpm review ops-measurement.review.ts
node scripts/review/verify-ops-measurement-deck.mjs YYYY-MM-DD_HHMM_ops-measurement
```

The same numbered TH/EN PC/tablet/phone gallery method is used for the measurement summary. Review-only report panels are labelled and bound to the exact measured JSON. They are not screenshots of hosted execution or a fabricated terminal. The pack includes ordinary-file/image/link checks, source/build hashes, a verification record and an all-role account card. Unchanged dated role evidence can be reused only after current app asset hashes match; any new sign-in checks must be identified separately.

## Owner inspection and next gate

Live local app: http://127.0.0.1:5175/login . All public synthetic passwords are `LocalDemo!2026`.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Student | Student | demo.student.ready | Home/map; preserve shared learning progress |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Linked child/calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Classes/reports/income, without admin export |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Classes branch/search/page/Open/Back and Income & pay |

The actual retained dataset may be empty or small. It does not reproduce the mocked boundary volumes. Hosted accounts/URL, physical iPhone/iPad/Android, real payroll, robot upload and simultaneous capacity remain unverified. Legal/privacy/purge work is paused; applicable data prerequisites are not waived. The production 12 versus 13 October load-date decision remains with the Owner. This tool does not authorize cloud/private execution, deployment or source merges beyond the currently approved preparation scope.
