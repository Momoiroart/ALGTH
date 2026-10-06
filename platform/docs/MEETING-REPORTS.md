# W8 — meeting attendance and reports

Admin Calendar → select a meeting → Class details now shows Attendance & reports. Admin Classes → Class details → open the current round shows the same summary under each visible meeting. One batch loads the visible page (20 meetings plus the selected meeting); no all-history attendance read is added to the calendar.

Each author report remains separate, numbered in creation/ID order. The calendar receives report IDs, status, and four counts only. It receives no author or pupil identities, notes, comments, contact fields, payment or salary fields. Never add counts across reports. A successful empty report list says Not reported. Initial loading, failed, missing or malformed reads do not mean absence. Background refresh keeps the last successful rows and the same focused links/buttons mounted with aria-busy; a failed refresh hides prior counts. Unrelated calendar actions do not disable this read. Each report link includes its meeting date/time in its accessible name.

Draft/imported counts are withheld. Submitted/returned/approved counts come from explicit attendance rows: true = recorded present, false = recorded absent. Missing rows are Not recorded, computed against the saved roster total minus guests; guests have their own count. Inconsistent totals withhold all counts. Returned reports say that these are their last recorded counts. Cancellation is the meeting's existing separate status, not a pupil absence.

Open report links to `/admin/logs?report=<id>`, the existing authenticated operations read. It focuses the selected report and shows identity/attendance/comments only there, under the existing report RLS. Submitted reports by another author in a scheduled meeting use the existing ReviewCard and review/pay/end-time guards. Draft, returned, approved, imported, own and cancelled reports are read-only here. No new attendance writer exists; the existing save/submit/return workflow remains authoritative.

Existing successful operations invalidate the summary and the existing calendar report gate. Visible summaries explicitly opt into refresh on window focus (overriding the app default), every 30 seconds while visible, or with Refresh reports. This is polling, not an instantaneous cross-device subscription. Report absence before the teacher saves remains Not reported. A permission failure becomes unknown; no raw server message is shown. Roles and org/user identities scope each query; late replies cannot render in a non-admin view.

## Builder evidence and remaining gates

- 57 distinct affected units passed (model, static UI, isolated React interaction, existing class details/disclosure and saved report forms). Typecheck passed.
- SQL is source only: GPT did not run migrations, DB tests, HTTP integration, Playwright or screenshots. Relief must independently test the function, its permission boundaries and the browser journeys. No live installation/acceptance is claimed.
- No new table, grants to underlying attendance, pay/schedule writer or parent/learner API change. The admin-only `meeting_report_summaries(uuid[])` security-definer function has a fixed search path, explicit active-admin/org/whole-input validation, 100-input and 500-report caps, and no mutation. An oversized read refuses rather than truncating.

## Relief review and numbered deck

Use the accepted REVIEW_DECK_STANDARD. Synthetic fixtures only. TH/EN, PC 1440, tablet 834 and phone 390, keyboard/focus and no page overflow. Candidate URL/build identity must be recorded by Relief when served.

1. No report: admin meeting detail and class-round list say Not reported, with no absence number.
2. Teacher saves a draft using the existing form; admin refresh sees Draft with counts withheld. Check re-opened draft checkboxes and comments retain their saved state.
3. Submit after the meeting ends: known synthetic present/absent/guest/gap counts appear separately. Do not fabricate absences from absent rows. Missing row, zero roster, inconsistent legacy totals and imported report cases.
4. Two authors (including assistant): independent report rows, distinct links and no combined pupil total. Identity appears only after Open report, alongside the selected original report.
5. Open draft/returned/approved/cancelled/own reports: no new approval or edit bypass. Another author's submitted scheduled report retains original review controls; return, edit and re-submit through the teacher flow updates summaries.
6. Block/restore the RPC: prior numbers disappear, unknown + retry, successful retry focuses the heading. Role removal, frozen profile, org change and late response never leak the previous summary.
7. Teacher/student/parent/anon/service-role execution, other-school and mixed-school input, null/duplicate/missing input IDs: refusal. Boundaries 1/100 sessions and 500/501 reports; no silent PostgREST truncation.
8. Canary all excluded identity/comment/pay fields and inspect calendar RPC/lanes/.ics. No additions from W8. A successful save invalidates current reads; a second admin browser updates within polling/focus/refresh. No duplicate reports from retry.
9. Query counts: closed round does not fetch all meetings; opening/paging batches only visible IDs. No named attendance query for the calendar. No payroll/scheduling changes.

Baseline live URL: http://127.0.0.1:5175/login serves W1–W6, not this feature branch. Existing `review/2026-10-05_0150_ops-workflow/index.html` proves W1–W6 only. Relief's active DB window may affect availability; do not restart or replace the server.

| Role | Login choice | Username/email | Password | Inspect on candidate |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | No report/absence access |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | No report/comments access |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Existing save/draft/submit/returned-edit workflow |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Meeting/class summaries and original report links |

These are local synthetic accounts only; no private-data or hosted verification was performed.

## Review return, 5 October

Relief 12:07: fail-first isolated tests reproduced both vanished counts and a removed focused link during a pending background read (2 failures, 25 passes). The key/identity stayed unchanged, ruling out a role or session transition. Corrected pending-versus-fetching display and added focus opt-in; failed reads and role removal still hide prior data. Relief owns browser focus and screen-reader verification. A fresher summary can still reach an operations snapshot that has not caught up; direct report-fetch recovery remains a separate P3 follow-up. No new SQL or schema changes.

Validation after the 12:07 return: 53 focused report/detail units pass, typecheck and synthetic build pass. The shared isolated DOM helper now recognizes native anchors as focusable; all 18 affected helper-using files (139 tests) pass. This proves the React unit path, not browser or screen-reader acceptance. Relief retains those gates.
