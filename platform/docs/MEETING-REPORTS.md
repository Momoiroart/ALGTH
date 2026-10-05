# W8 — meeting attendance and reports

Admin Calendar → select a meeting → Class details now shows Attendance & reports. Admin Classes → Class details → open the current round shows the same summary under each visible meeting. One batch loads the visible page (20 meetings plus the selected meeting); no all-history attendance read is added to the calendar.

Each author report remains separate, numbered in creation/ID order. The calendar receives report IDs, status, and four counts only. It receives no author or pupil identities, notes, comments, contact fields, payment or salary fields. Never add counts across reports. A successful empty report list says Not reported. Loading, failed, missing or malformed reads do not mean absence and hide earlier counts.

Draft/imported counts are withheld. Submitted/returned/approved counts come from explicit attendance rows: true = recorded present, false = recorded absent. Missing rows are Not recorded, computed against the saved roster total minus guests; guests have their own count. Inconsistent totals withhold all counts. Returned reports say that these are their last recorded counts. Cancellation is the meeting's existing separate status, not a pupil absence.

Open report links to `/admin/logs?report=<id>`, the existing authenticated operations read. It focuses the selected report and shows identity/attendance/comments only there, under the existing report RLS. Submitted reports by another author in a scheduled meeting use the existing ReviewCard and review/pay/end-time guards. Draft, returned, approved, imported, own and cancelled reports are read-only here. No new attendance writer exists; the existing save/submit/return workflow remains authoritative.

Existing successful operations invalidate the summary and the existing calendar report gate. Visible summaries also refresh on window focus, every 30 seconds while visible, or with Refresh reports. This is polling, not an instantaneous cross-device subscription. Report absence before the teacher saves remains Not reported. A permission failure becomes unknown; no raw server message is shown. Roles and org/user identities scope each query; late replies cannot render in a non-admin view.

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
