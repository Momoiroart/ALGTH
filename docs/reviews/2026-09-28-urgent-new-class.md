# Urgent new class - implementation and QA record

Candidate: `gpt/urgent-new-class`, source checkpoint `24ea737` (original base `202e56d`). Final follow-ups to Claude's 21:15 review add account documentation, permission regressions and two dashboard help strings. This is a local review checkpoint, not a release approval. **The fresh full browser gate completed: 287 PASS and 4 expected viewport skips in 23.3 minutes (exit 0).** Post-browser database verification and scoped cleanup also passed. The final help-copy, unit, typecheck and production-build checks also passed; review and merge approval remain separate. No master merge, push, reset or cloud deployment is included.

## Current behavior and Owner decisions

Teacher > Class logs > Class not on the calendar? > Existing class or New class > name/date/Bangkok time/duration/optional room > Create and report. Creation is atomic: a scheduling conflict leaves neither a spare class nor a spare session. The new class belongs to the teacher and starts without copied pupils, courses, lesson access or a pay template.

The Owner's 28 September admin-only decision supersedes the earlier teacher-provisioning design: **only admins create pupil accounts and add, move or remove pupils in every class.** Teachers read their own roster. They may reset passwords or invite parents only for pupils already in their own reviewed active/paused classes. A pending class cannot grant those account tools, even if an admin has added a pupil. Class confirmation does not approve the teaching report or its pay. Pending-member reads remain possible when an admin deliberately adds that member; this is a management restriction, not a blanket privacy embargo.

No-template urgent meetings show the no-pay limitation in New mode, applicable Existing mode, and before admin approval. Approval records no pay; this meeting's pay setup cannot currently be edited here. This limitation applies to every meeting without a suitable scheduled template, not only the first meeting. A submitted-session pay-edit workflow remains outside this change; no rate has been invented.

## Foundation adoption and backups

Claude's reviewed helper `7102cd9` was adopted unchanged as `7441411` (060000). Subsequent reviewed foundation changes are adopted and applied locally:

| Migration | Claude source | Adopted commit | Purpose |
| --- | --- | --- | --- |
| 061000 | `917ea44` | `62b49af` | Pending urgent-class flag and reviewed-class management boundary |
| 071000 | `3c0a07b` | `e2692cd` | Audit-scoped legacy backfill and atomic `class.urgent_confirmed` event |
| 072000 | `b75ae41` | `a67ddae` | Admin-only rosters and pupil provisioning |

Claude's documentation-only foundation contract correction `34d058a` was reviewed and adopted unchanged as `3e214c0`; no SQL or runtime change is implied.

The GPT 070000 wrapper composes the private class helper and guarded session RPC under the scheduling mutex, returning the actual session and adding its linked class audit. 061000 was initially applied only after an atomic zero-legacy-audited-class assertion; 071000 supplies the durable upgrade backfill. Transaction-only adoption checks passed: 061000 had 77, 071000 had 86, and 072000 had 212 assertions. Database resets were not used.

Current source checkpoint backup: `backups/20260928-urgent-new-class-before-commit/candidate.zip`, 507 verified entries, 39,749,456 bytes, SHA256 `7ff39dd2ca9a823775e77fd3bb32c0d4aba8bbcf91693848dd9a7a060178f445`. Its `manifest.json` records the included files.

Backups remain at their original root paths. The review evidence copies only their metadata manifests, not SQL snapshots or private credentials.

- Source: `backups/20260928-before-urgent-new-class/source-202e56d.zip` - 456 members, ZIP integrity passed.
- Before 070000: `backups/20260928-before-urgent-new-class-db/public-and-history.sql`, 1,531,644 bytes; SHA256 `4967f2007e603b5c393e444b92a8554b989417e9f80ad9df6b651a520d9b7e7d`.
- Before 061000: `backups/20260928-before-urgent-class-review-db/manifest.json`; snapshot SHA256 `5bb549ff3885462c0f3430012c5f3f24cf10aad354353323c29984bb1f191036`.
- Before 071000: `backups/20260928-before-urgent-class-audit-db/manifest.json`; snapshot SHA256 `446beb978ee4dc85ec88f9fa9163d0dd49c38fb6c03dc1993474d333f5f0e681`.
- Before 072000: `backups/20260928-before-admin-only-rosters-db/manifest.json`; snapshot SHA256 `9f1526ff0b9d0005aac72b920cd2ba8fc83419b04356d2d4c1b8781174c3f6c0`.

These DB backups cover local public schema and migration history. Auth credentials are not included in the review pack. 071000/072000 manifests additionally retain migration hashes; 072000 retains the pre-change contract hash.

## Completed evidence at this checkpoint

| Check | Result | Raw record under candidate `platform/.local/` |
| --- | --- | --- |
| Composed database suite | **894/894 PASS**, 24 files; repeated after broad browser completion | `urgent-final-db.log`, `urgent-post-browser-db.log` |
| Scoped fixture cleanup | **PASS**, urgent/workflow classes and interrupted Learner 62 all zero; Owner preview still OPEN | `urgent-final-cleanup.json` |
| Real account Edge integration, admin-only contract | **70/70 PASS** | `urgent-final-edge-integration.log` |
| Account handler units | **33/33 PASS**, including a fresh boundary-test cleanup rerun | `qa/admin-only-pupils-unit.log`, `qa/admin-only-pupils-impact-sweep-unit.log` |
| Platform units | **180 PASS + 1 Windows-specific skip** after four new reviewed-class cases; earlier 176-pass checkpoint retained as history | `urgent-final-polish-unit.log`; historical `urgent-final-unit.log` |
| ClassesTab focused regression | **6/6 PASS**, agent-observed focused tool result (no separate raw log); included in the final 180-pass suite | `urgent-final-polish-unit.log` records the complete unit suite |
| Luau / Robotics | **27/27 / 35/35 PASS**, final polish rerun | `urgent-final-polish-unit.log` |
| Database lint | **PASS**, no schema errors | `urgent-final-lint.log` |
| Typecheck / production build | **PASS**, final polish rerun; existing chunks-over-500-kB warning only | `urgent-final-polish-typecheck.log`, `urgent-final-polish-build.log` |
| Dashboard help-copy follow-up | **12/12 PASS**, EN/TH teacher/admin across three viewports, read-only | `workflow-dashboard-help.log` |
| Urgent EN/TH UI and income | **18/18 PASS**, 3 viewports | `qa/claude-review-urgent-intercepted.log` |
| Final admin-only report wording rerun | **6/6 PASS**; supersedes those earlier wording assertions | `qa/admin-only-report-copy-intercepted.log` |
| Save/read recovery | **12/12 PASS**, 3 viewports | `qa/claude-review-refresh-intercepted-fixed.log` |
| Actual new-class/confirmation workflow | **3/3 PASS**, 1.3 min, 3 viewports | `urgent-final-live-browser.log` |
| Fresh full browser suite | **287 PASS + 4 expected viewport skips**, 23.3 min, exit 0 | `urgent-final-full-browser.log`; HTML report in `evidence/full-browser-report/index.html` |

Root separately reported 12 recovery-focus and 18 class-review intercepted checks passing. Their screenshots and guide are maintained by the calendar/UI QA agent. The final lint rerun is complete and reports no schema errors. The composed browser runtime baseline is now complete. After the complete broad runtime baseline, two localized role-help descriptions were clarified. That copy-only follow-up passed 12 dashboard checks, then the final unit/typecheck/build run passed. The complete 287-pass browser suite was not rerun after those two copy edits; their focused regression is reported separately. The earlier 176-unit record is preserved as history; the final suite includes 180 passing tests and one Windows-specific skip.

Actual 3/3 used real local RPCs without response fixtures. It proved: initially classless teacher creates a pending class/session; exact Bangkok 10:00 to 03:00 UTC start and entered end persist; an overlapping attempt leaves no extra class; report survives reload; admin adds a pupil while pending without unlocking teacher reset/invite; teacher can still read that admin-added roster; admin confirmation records exactly one attributed audit and leaves the report submitted; approval records pay 0 with `no-rate`; afterward teacher reset/invite appear while pupil Create remains absent. The final review deck contains 96 images in 32 groups: 18 actual urgent-flow DB captures (six per viewport), 12 fresh local-demo teacher/admin dashboard captures and 66 intercepted UI captures. The image manifest has no duplicate rows; test screenshots are labelled by origin. Dedicated fixtures are cleaned; append-only audit entries remain.

The Edge 70 run additionally checks teacher provisioning returns 403 before creation in pending/reviewed/paused/other classes, leaves no orphan Auth user or pupil profile, and permits admin creation using the same rejected usernames. Teacher resets/invites remain limited to exact reviewed-class membership. Independent source review approved the handler, unit fixtures and integration harness. No real pupil password is used by these tests.

## Explicit database fixture overlays

The installed local database includes Claude's unmerged lesson 019 metadata. With Claude's explicit authorization, the ignored test overlay adjusts exactly six seed-count expectations: foundation access/metadata 21 to 22, 23 to 24, 22 to 23, 23 to 24, 41 to 43; learning lesson count 18 to 19. The generator requires each original assertion to occur exactly once. Committed tests preserve Claude's adopted policy assertions; these six metadata changes are not written into committed test or seed source.

One additional Owner-preview OPEN access row for lesson 019 in Demo Other Class is changed to locked only inside `learning.test.sql`'s existing transaction. Rollback restores the live OPEN state, which was checked afterward. This is declared fixture isolation, not an application change or approval of Claude's PDF lesson. Exact scope is preserved in `evidence/urgent-db-suite-manifest.json` and `evidence/prepare-urgent-db-suite.mjs`.

## Earlier runs and failure chronology

1. The first broad 252-case baseline ended 245 PASS, 4 expected size skips and 3 failures caused by an ambiguous stale Class selector after the mode radios were added. The corrected selector passed all 3 reruns. Logs: `urgent-final-browser.log`, `urgent-selector-rerun.log`. These results predate the final security/Owner contract and are historical, not final-green evidence.
2. A later broad run was deliberately interrupted for Claude's review and the Owner's admin-only contract. It was not counted as complete. The interruption left exactly synthetic Learner 62 (`00000000-0000-4000-8000-000005176562`, runner 5176). Root matched it to the known `freshLearner` slot 62 and used the existing `removeFixtureSql` cleanup. No unrelated records were deleted. Seven resulting count failures cleared. Logs: `urgent-security-browser.log`, `urgent-final-db-interrupted-fixture-failure.log`.
3. The latest real 3-case run initially failed only because the confirmation success-message assertion still expected the old wording. No application failure was inferred. The assertion was corrected, then the entire real 3-case suite passed. Logs: `urgent-live-confirmation-copy-failure.log`, `urgent-final-live-browser.log`.
4. The pending-class investigation reproduced four account bypasses before the reviewed-class guard. The later Owner admin-only rule reproduced teacher provisioning 200 instead of 403 before the new Edge guard. Current account evidence is 33 units and 70 actual assertions; the earlier 31/32-unit and 57-assertion contract is superseded.
5. Save/read debugging first reproduced LogsTab unmounting after a committed save and failed classes read. Cached children now survive; Retry repeats only reads and opens the new class/report even when neither existed in the previous metadata. A separate open-modal failure was reproduced and fixed by closing the modal, retaining drafts and focusing Retry. The final 12-case suite includes these paths.
6. The first expanded recovery run used `toBeDisabled()` on a fieldset. Playwright reported the fieldset enabled despite its disabled attribute and correctly disabled controls. The test was corrected to inspect the actual button/select, with no application change. Final 12/12 passed. Both the interrupted test-only failure log and corrected log are retained.
7. Phone visual QA caught a sticky footer covering fields and hidden error feedback. Normal-flow actions, focused RPC failure messages, inline field errors and invalid-field styling address this. Empty-time copy, stale-error clearing on reopen, actual `form.requestSubmit()` during a pending RPC, exact UTC payloads, and singular/plural included-guest counts are covered by the focused browser cases.
8. Calendar review corrected supported 1970-2100 bounds, month navigation, retry/focus recovery, unavailable counts and accessible errors. Focused navigation/boundary checks passed earlier; the fresh broad gate is the final composed verification.
9. Helper recovery previously passed five real races, two forced-termination/cleanup-only cases with blocked PostgreSQL workers/orphan connection, and two JavaScript SIGTERM handler cases. An unrelated read-only connection survived; scoped fixtures/backends were removed and audits retained. Initial Windows file-URL and idle-psql observer issues were test-harness failures, corrected before the recorded passing run. This does not certify OS-level Windows signal delivery.

## Reproduction and archived records

Run from `D:/prototype1/.worktrees/gpt-review/platform`. Database writers require the team's coordinated local window.

- `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm db:lint`.
- `node --test supabase/functions/_shared/auth-functions.test.mjs` - pure fixtures, no backend writes.
- `node supabase/functions/auth.integration.mjs` - local-only real account fixtures and scoped cleanup.
- `pnpm exec playwright test tests/urgent-new-class-live.spec.ts --workers=1` - real DB writer.
- `pnpm test:e2e --workers=1` - completed broad gate: 287 passed and 4 expected viewport skips.
- `node .local/prepare-urgent-db-suite.mjs`, then `pnpm exec supabase --network-id algorithmics-thailand-local test db --local .local/urgent-db-suite` - explicit overlay described above.
- `node .local/qa/real-race-recovery.mjs --local-exclusive --run-real-recovery --include-in-process-signals` - preserved local recovery harness.

Selected raw records and source harnesses are copied to `review/2026-09-28_urgent-new-class/evidence/`; `evidence/manifest.json` records original paths, byte counts and SHA256 hashes. Historical failing/interrupted logs retain their original names and are labelled above. No fabricated console transcripts, environment files, private keys or database dump contents are included. `evidence/pre-security-screens/` is retained only as historical imagery; follow the current guide for review. The final HTML browser report is archived at `evidence/full-browser-report/index.html`; its one HTML file and embedded ZIP were checked for JWT, secret-key and private-key patterns, with none found. It contains no trace/attachment files. These checks are evidence hygiene, not a new application security certification.

## Local review access

- Live: http://127.0.0.1:5175/login
- Guide: http://127.0.0.1:5181/2026-09-28_urgent-new-class/start-here.html
- Screenshots: http://127.0.0.1:5181/2026-09-28_urgent-new-class/index.html
- [Full browser HTML report](http://127.0.0.1:5181/2026-09-28_urgent-new-class/evidence/full-browser-report/index.html) (287 passed, 4 expected viewport skips).

| Role | Login choice | Username/email | Password |
| --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 |

Inspect Teacher > Class logs > New class for concise no-pay/confirmation guidance, draft retention, visible errors and the opened report. On Teacher > Classes, account creation and roster editing must remain absent even after confirmation. Admin > Classes must offer pupil creation and login cards, Add existing and Remove. A transfer is Remove in the original class plus Add existing in the destination; there is no separate Move button. Admins can also confirm the class; only then do teacher reset/invite controls become available. Admin > Class logs warns before approving a no-rate report. These are synthetic local accounts; the review guide is being refreshed alongside this checkpoint.

## Remaining gate and limits

The full browser gate is complete. The final documentation/help follow-up commit, Claude's final re-review and Owner merge gate remain. No implementation test gate remains for this scoped milestone. Source checkpoint `24ea737` is committed; later documentation and pure-unit cleanup are explicitly separate. GPT posted the DB writer window CLOSED at 21:33 after post-browser 894/894 assertions and scoped cleanup: urgent fixture classes 0, workflow fixture classes 0, interrupted Learner 62 count 0, and the Owner lesson 019 preview still OPEN. The subsequent help-copy/unit/typecheck/build checks are complete and passing. No master merge or push is claimed.

Physical phones/iPads, cloud deployment, robot hardware, imports/reconciliation and production-load certification are not covered. Device checks use browser emulation. The missing-pay correction workflow remains unavailable; approval alone cannot produce pay for an unconfigured urgent meeting.

Separate Claude-core follow-ups remain outside this milestone. The installed pending flag enforces teacher account reset/invite restrictions, but the teacher lesson-access SQL policy is still ungated for pending classes (the UI already blocks it). Claude prepared 081000 (`cb844d7`) to align that policy. The Owner has now decided that a staff account may not also be a parent; Claude prepared 080000 (`f41bee4`) for that rule and acceptance-time invite-authority checks. GPT source-approved 081000 and requested three corrections to 080000: a legacy-state preflight, consistent account/profile lock order and protection against issuer-authority changes during acceptance. Neither migration is adopted, installed or certified by the 894-assertion milestone. No blanket pending-class privacy restriction is claimed. The Owner-approved Plan wording was updated separately in master `f985bc6`. Claude took the local DB writer window at 21:36 for the independent POSN lesson, so the archived cleanup/seed state describes the completed GPT window, not a promise that later seed contents remain unchanged.
