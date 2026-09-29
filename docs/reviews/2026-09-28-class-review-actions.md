# Class review actions — 28 September 2026

GPT task branch: `gpt/class-review-actions`, from `3ca65e6`. Claude's core decline commit `28c84ce` is adopted unchanged as `5c43d64`. This record covers the requested decline/cancellation correction and Claude's 21:46 review items. It does not claim completion of the whole platform or a master merge.

## Summary

A pending urgent class had only Confirm. Its calendar link navigated to meeting details, and the calendar's future-only action condition also hid cancellation for eligible past meetings. Admins now have a distinct Decline class action with a required reason and one atomic database transaction. Unapproved meetings are cancelled, their submitted reports are rejected, and all history is retained. Meetings with any approved/imported report remain unchanged.

## Reproduction and cause

On the previous candidate, open Admin → Classes and select a class with `needs_admin_review=true`: only Confirm is rendered. Follow Class calendar to a past scheduled meeting: the original shared `canChange` condition requires a future start for both moving and cancelling. These are missing action paths, not failed network connections.

The existing class audit also interprets `needs_admin_review` changing to false as confirmation. Reusing that update for a decline would create false confirmation history. Existing `cancel_session` refuses submitted reports and cannot implement the Owner's whole-class decision. A chain of browser writes would leave partial results if a later meeting is in a locked pay period.

## Fix

- Claude migration `20260928082000_urgent_class_decline.sql` owns the class state, private helper, immutable declined fields, history visibility and single `class.urgent_declined` audit. The pending flag remains true internally; `declined_at` distinguishes closed history in the interface.
- GPT migration `20260928083000_decline_class_meetings.sql` exposes the authenticated same-school admin RPC. It locks the organization, class, sessions and logs, checks every affected pay period, rejects the affected submitted logs, cancels eligible meetings, then calls the private helper last. Failure rolls back every write and audit.
- Approved/imported reports protect their entire meeting, including other authors' reports. Previously cancelled meetings, drafts, attendance, approved pay and payouts remain history. No rates are invented.
- Session/log `NOWAIT` locks turn existing save/submit lock-order contention into retryable `55P03`. Scheduling reads the current class and default teacher after acquiring the organization mutex.
- `ClassesTab` shows Confirm and Decline together, maintains selection, labels pending/declined states separately, exposes the reason in teacher/admin history and hides closed-class management controls. The dialog retains the reason on failure and blocks duplicate submission.
- `CalendarTab` separates future-only rescheduling from eligible past/future cancellation. Submitted/approved report reads fail closed; blocked actions explain the reason and link to reports. Errors remain inside the dialog.
- All ten Claude 21:46 P3 items are addressed: accessible field errors, consistent confirmation terminology, classless-mode explanation, marked pending-first picker, singular pupil label, nonempty teacher groups and stronger test mutation tripwires/draft retention.

## Why the gap survived earlier checks

The earlier urgent-class flow tested creation, report submission and admin confirmation. It did not implement or exercise a whole-class decline decision. Calendar tests covered future actions without asserting cancellation for past eligible meetings. New tests cover both paths and their different report/pay boundaries.

## Validation

| Evidence | Result and scope |
| --- | --- |
| Candidate SQL before installation | 172 rollback assertions: core 32, operations 59, shared rooms 56, urgent guards 25 |
| Full installed database suite | 985/985 across 26 files; all transactions rolled back; class/access/profile/learning snapshots unchanged |
| Real simultaneous transactions | 12/12; schedule/default teacher, urgent create in both orders, save, submit, approval, period close, confirmation and duplicate decline; fixture and worker counts zero after cleanup |
| Real browser mutations | 3/3: English desktop, Thai tablet and Thai phone; 2 cancellations, 1 submitted rejection, 1 approved meeting protected, exact reason/admin/audit and teacher history checked |
| Approved record preservation | Entire approved log and meeting compared as UTF-8 hex before/after the actual browser RPC: identical |
| Intercepted decline browser checks | 36 distinct cases: 24 initial plus 6 post-commit read-failure recovery and 6 cancelled-report guidance cases; EN/TH at 390/834/1440; one RPC despite retry, stale actions disabled, focus restored |
| Other changed UI paths | 24 class review, 6 keyboard focus, 18 calendar cancellation, 63 distinct report/recovery cases pass |
| Additional screen sizes | 40 EN/TH cases at 1024×768, 1280×720, 1366×768, 1920×1080 and 2560×1440 pass; no horizontal overflow or clipped dialog controls. After the report-prose width correction, 10 affected wide checks plus 6 at the original sizes pass again |
| Existing local roles | Four actual demo sign-ins and desktop accessibility pass |
| Units and build | 183 passed + 1 expected Windows skip; Luau 27; Robotics 35; Edge handler 36; typecheck/build pass |

The composed database gate overlays eight count literals in an ignored copy of `foundation_rls.test.sql` for Claude's installed POSN seed and the Owner-created class. It changes no policy assertion or committed test/seed. The evidence manifest records source hashes and the exact reason. The earlier 894-assertion and 287-browser gates belong to the previous candidate; they are not presented as fresh runs of this correction.

Final source review found and fixed misleading resubmission guidance for rejected reports on cancelled meetings. Six EN/TH regressions verify both cancelled and still-scheduled cases. Actual heading focus and skip-link state passed; a full-page screenshot stitching artifact was avoided by capturing the current viewport.

Owner's 23:19 screen guidance exposed report paragraphs stretching to 1624px at 1920 and 2264px at 2560. `reports.css` now caps only report prose at 70ch (measured 672px with the current font); cards and data grids retain the available width. The maintained browser regression measures rendered text width. Pending-class explanations already cap at 65ch. This is a focused audit of class review, decline, calendar cancellation and report history, not a claim that every platform screen has been audited at all eight sizes.

## Backups and local installation

- Source: `backups/20260928-220651-before-class-review-actions/source-3ca65e6.zip`, 473 verified entries; SHA256 `a320de6a082adc52eb9b05115a9327288f786e2adbefec4f16ab19d8876021be`.
- Database: `backups/20260928-before-class-decline-db/public-and-history.sql`; SHA256 `761dce647197c1072d666c9d92d1fea7b8d7dfdff572454c20e917b835a8c0ea`.
- 082000 and 083000, including migration history, were installed in one transaction. No database reset, hosted migration, push or master merge occurred. Owner class and POSN preview access were preserved. Dedicated test classes/accounts were removed; append-only synthetic audit records remain.

## Review links and accounts

Live: <http://127.0.0.1:5175/login>. Review guide: <http://127.0.0.1:5181/2026-09-28_class-review-actions/start-here.html>.

All accounts below are synthetic and local. Each password is `LocalDemo!2026`.

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Inspect Admin → Classes → a class awaiting confirmation: both actions should be visible. Decline opens a short reason dialog; Keep closes it without change. Actual screenshot groups show the final cancelled/retained history from the disposable tests, whose exact classes no longer exist. The assistant did not decline the Owner's class. Calendar details explain submitted/approved report restrictions and provide eligible past cancellation. Teacher report errors stay with the form and preserve entries.

Physical iPad/iPhone/Android behavior, robot hardware, hosted deployment, load and live pilot remain unverified. Browser emulation is not physical-device certification.

## Parallel Claude reviews

Corrected core `79a8661`, family refusal `10e6c27` and POSN `6ef4d8a` are source-approved. Independent POSN trace tests (28) and the production static-import check pass. Actual read-only Teacher → Demo Other Class shows the POSN lesson Open at desktop and phone sizes, without data writes. The GPT preview does not yet contain those separate core/family/player changes. Claude's requested POSN browser rerun follows the shared DB writer-window handoff.

The GPT Edge handler now maps only exact `42501 / Staff accounts cannot be parents` to `403 staff_account`. Unit coverage passes; actual staff refusal follows separate adoption of Claude's 080000 policy. No other raw database messages are exposed.
