# Report date selection — W6

Branch: `gpt/ops-report-selection`, based on W4 `748bd32`. This is the Owner-approved W6 UI slice; it does not add bulk submission or change the report/pay server contract.

Teachers and teacher/admin users can select independent days across months. A busy day still opens the meeting chooser; the calendar shows both counts and a checkmark for days containing a selected meeting, with a Thai/English accessible annotation. A compact selected list shows class, Bangkok date/time, code and room when available, and opens the corresponding form. Remove/Clear only change the selection. Forms remain mounted, hidden, while unselected so unsaved edits survive removing/reselecting during this page visit. Leaving the page still requires saving drafts. No browser/local storage is added. Cancelled, submitted and no-longer-reportable meetings lose their editable forms.

Builder evidence: 51 operations unit files / 804 passed before the final jump-focus case; final focused results are in the DONE handoff. Typecheck passed. Isolated React tests cover cross-month and class-filter retention, busy-day choice, clear/remove focus, deduplication, cancellation and zero submit calls during selection. Native dialog/focus/scroll behavior and layout still require Relief.

## Relief acceptance

1. Current W1-W4 dependency gates remain in force. Recheck this UI with W2's forthcoming explicit-pay-choice correction and Claude's companion; do not treat it as an independent release bundle.
2. Teacher/teacher-admin: select January and February, select two meetings on one day, select the month twice, filter classes, and verify counts, identifiers and one form per meeting. Include overnight meetings and 70 meetings/day.
3. Edit attendance, lessons, guest count, note and pupil comments; change filters/months, remove/reselect and clear/reselect. Edits stay on this page. Save/reload, failed save, cancelled/submitted meetings and loss of authority remain governed by existing flows. No selection action submits a report.
4. Verify all controls with keyboard and touch; removal focuses selection status, jump opens/focuses/scrolls the matching report without obstruction. Calendar selection uses checkmark/text as well as colour. Verify empty-day message only for the displayed month, long Thai class names, dark/light and zoom.
5. Produce the accepted numbered TH/EN PC/tablet/phone pack, candidate account card and build/evidence verification. No new browser or DB checks were run by GPT.

## Synthetic accounts / preview limits

Baseline: http://127.0.0.1:5175/login — existing master, **not the W1-W6 candidate**. Relief supplies the actual candidate URL and verifies accounts after its gate. The baseline is not freshly verified by this builder.

| Role | Login choice | Username/email | Password | Inspect on the candidate |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing lessons, no operations/report editing |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing linked-child view, no report editing |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Class logs: cross-month selection, remove/clear/reselect draft retention |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Review queue unaffected; teacher controls only if also assigned the teacher role |

Only local synthetic credentials are listed. No hosted release, real-device or independent QA acceptance is claimed.
