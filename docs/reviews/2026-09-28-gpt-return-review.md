# GPT return review — 28 September 2026

**Status: source checkpoint `02b504a` committed on `gpt/ops-return-review`; cross-review corrections implemented and checked.** The earlier full browser checkpoint passed182 tests with4 expected viewport skips. The final focused checks passed36 tests across three sizes (15calendar,12navigation,9urgent choices), with3 extra focus reruns passing. Claude accepted the SQL/report-model fixes at17:50; final confirmation of the remaining corrections is requested. Owner17:58 authorized branch commits; merging still requires review and Owner approval.

Open the [live app](http://127.0.0.1:5175/login) and [Start here review deck](http://127.0.0.1:5181/2026-09-28_gpt-return-review/start-here.html). The completed deck contains 26 review scenarios and 99 images across desktop, tablet, and phone. Every image is indexed with its expected behavior.

## Local review accounts

These are synthetic local demo accounts. Each password is deliberately public for testing.

| Role | Login choice | Username or email | Password | What to inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | `/learn`: classroom, lesson entry, and existing learning experience. |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | `/family`: linked-child summary and calendar; verify the page remains usable on a phone. |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | `/teach/calendar`, `/teach/logs`, `/teach/income`: calendar filters, report selection, urgent-class choices, and confirmed versus waiting pay. |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | `/admin/calendar`, `/admin/logs`, `/admin/pay`: class details, room sharing, review queue, and pay visuals. |

## What changed and why

**Urgent-class privacy.** A former teacher could create a new unscheduled meeting for a reassigned class. That new assignment made later-enrolled students visible through historical report context, before admin approval. The original rollback reproduction failed two of 16 assertions. Creation now requires the class's current teacher, checked under a row lock; reports for existing historical assignments remain available. The final regression file passes all 25 assertions, including historical attendance, role, organization, archived-class, and locked-period checks. See the [new guard migration](/D:/prototype1/.worktrees/gpt-review/platform/supabase/migrations/20260928050000_unscheduled_guards.sql) and [guard tests](/D:/prototype1/.worktrees/gpt-review/platform/supabase/tests/database/unscheduled_guards.test.sql).

**Withdrawal and locked pay periods.** A real two-transaction reproduction showed that withdrawal could read an old session date, wait while an admin moved the session and locked its new period, then cancel it anyway. Withdrawal now takes the scheduling lock before reading and locking the current session row. The same race now rejects the withdrawal and preserves the session. Actual concurrent submission and 20th-versus-21st urgent-claim checks also pass. Fixtures were removed and audit history retained. See [the race harness](/D:/prototype1/.worktrees/gpt-review/platform/scripts/unscheduled-guard-race.mjs).

**Calendar continuity and recovery.** Calendar metadata and monthly meetings now load separately, with caches keyed by user and organization. Changing months preserves filters, search, and unsaved room fields. Loading or failed reads say the data is unavailable instead of reporting zero classes. A phone reproduction proved that a failed reconnect read left an empty native dialog blocking Retry; the corrected dialog closes when its selected meeting disappears. Unknown class links display “Class from link,” allowing All to clear the filter. See [CalendarWorkspace](/D:/prototype1/.worktrees/gpt-review/platform/apps/web/src/features/operations/CalendarWorkspace.tsx), [CalendarTab](/D:/prototype1/.worktrees/gpt-review/platform/apps/web/src/features/operations/CalendarTab.tsx), and [browser regressions](/D:/prototype1/.worktrees/gpt-review/platform/tests/calendar-navigation.spec.ts).

**Report selection.** Overnight meetings now use the same half-open date rule for calendar counts, day choices, and month selection. Picking the same day again keeps the existing form and its unsaved entries. New urgent-class choices match the current-teacher database rule. See [reportSelectionModel](/D:/prototype1/.worktrees/gpt-review/platform/apps/web/src/features/operations/reportSelectionModel.ts) and [LogsTab](/D:/prototype1/.worktrees/gpt-review/platform/apps/web/src/features/operations/LogsTab.tsx).

**Cross-review follow-ups.** Incomplete month text cannot enter calendar state. A separate input draft permits character-by-character entry on browsers without a native month picker; invalid text restores the committed month on blur. Navigation stays enabled during read errors, cached metadata preserves room/session forms, and only write controls are disabled. Retry and stale-dialog recovery restore keyboard focus without duplicate error announcements. A no-current-class hint replaces an empty urgent chooser in EN/TH; existing historical reporting remains available, and reassignment moves focus to that hint. Active operations tabs stay visible on narrow screens without moving the document or stealing focus. Calendar regressions now use fixed response-only data instead of current-month seed assumptions.

**QA helper recovery.** Both local race helpers now handle interruption once, stop sending work, avoid pre-fed waiter commits and support identity-checked `--cleanup-only`; the room audit check is scoped to the run start. Their14 isolated lifecycle checks passed. Earlier five real concurrency checks predate this helper hardening; real backend termination/recovery is explicitly not certified by the fake harness. Claude has the shared DB window for the mock lesson, and a follow-up window has been requested.

The visual Income/Pay changes retain the existing server amounts and SalaryRevision rates. Submitted reports may show an estimate; confirmed and payable amounts remain zero until admin approval. A real approval regression verified the unchanged 600 THB fixture result.

## Verification checkpoint

| Check | Current result |
| --- | --- |
| Full database suite | **766/766 passed**, including the 25 new guard assertions |
| Urgent-session concurrent transactions | **3 scenarios passed**, plus cleanup |
| Platform unit tests | **163 passed**, 1 test skipped on Windows; rerun after final source corrections |
| Luau / Robotics tests | **27 / 35 passed** |
| Type checking / production build | **Passed** |
| Targeted browser checks | **9 passed** across desktop, tablet, and phone |
| Full browser checkpoint before final cross-review UI corrections | **182 passed, 4 expected viewport-specific skips**, 186 cases in 23.0 minutes |
| Screenshot run before the final cross-review | **30/30 passed** after the phone picker polish |
| Final focused browser regressions | **36 passed**: calendar15, active-tab navigation12, urgent-class choices9; reassignment focus3 reruns also passed |
| New race-helper lifecycle verification | **14 fake-process/fake-SQL cases passed**; syntax checks passed; live interruption/recovery verification awaits the next coordinated DB window |
| Visual audit | **Passed** for pay, logs, calendar recovery, dense-day lists and room conflicts across all 3 sizes; pay/log/dense screens in EN and TH |
| Restored room-sharing race harness | **2 scenarios passed**, plus cleanup |
| Database lint | **Clean** |
| Claude's external source review | SQL/report model accepted at17:50; requested follow-ups implemented, final re-review pending |

The four SQL/test files adopted in commit `71ad0a4` match the preserved GPT content after Git line-ending normalization; three raw files differ only by LF versus CRLF. The four skips are viewport-specific: two non-phone login checks and two non-desktop orbit checks are deliberately skipped outside their applicable size. The one platform-unit skip covers Unix half-close behavior on Windows. The build retains the existing large lesson-chunk warning; it completes successfully.

## Owner inspection steps

1. As teacher or admin, choose calendar filters and type a class search. Change months and return. The choices should remain selected. Expand room management as admin and enter an unsaved name; month navigation should preserve it.
2. Open a class from a date's list. Check class ID, teacher, room, branch, and times. Use the deck's 70-class examples to inspect Samyan, Pinklao, and Eakamai grouping; those test fixtures are not permanent demo-school data.
3. As teacher, open Class logs. Select several meetings, type into a report, and click its day again. The entered text should remain. The custom-class dialog should offer currently assigned classes.
4. Inspect Income and Pay: confirmed and waiting amounts have distinct labels, and the visual counts remain readable on a phone. Use the saved review evidence for synthetic approval/withdrawal scenarios; their temporary fixtures are cleaned up.
5. Compare phone, tablet, and desktop screenshots in the deck. The **phone month picker now has 228 px of space** at 390 px viewport width; the complete month/year remains visible, previous/next targets are 44 px, and the final changed-path run verifies both calendar and class-log layouts.

## Limits and release state

- A first urgent meeting without an existing scheduled pay template remains **no-rate**. Admin approval alone does not make it payable; no rate or payroll rule was invented.
- Physical iPhone, iPad, Android, and robot testing remains unverified. Browser viewport tests do not certify real devices or hardware connections.
- Cloud deployment, historical import/reconciliation, and the option B reset gate remain unverified in this checkpoint.
- Claude owns the requested PDF mock lesson; it is outside this operations candidate and awaits its own integration and review evidence.
- Migration `20260928050000` was applied incrementally to the local database after [the backup](/D:/prototype1/backups/20260928-before-unscheduled-guards/public-and-history.sql). The original applied migration was preserved. **No database reset or cloud changes were made. Owner17:58 authorized a GPT branch commit after the final checks.**

The local database writer window is **CLOSED**; disposable test fixtures were removed and audit history retained. Claude can now seed and test the mock lesson. Next: obtain Claude's final review of02b504a and a short DB window for live helper recovery, then Owner visual/merge approval. No merge or push is authorized by the commit permission.

Recovery copy: `backups/20260928-gpt-return-review-before-commit/candidate.zip` contains changed source, current documentation, review images and selected QA logs; environment credentials and dependency folders are excluded.
