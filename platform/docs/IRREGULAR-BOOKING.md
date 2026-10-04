# W4 irregular meeting batches

Based on W3 `8926845`; inherits W1/W2 and the still-pending Claude foundation/auth companions. Not a standalone merge or deploy.

## Behaviour

Admin Calendar > Choose meeting dates opens a date picker beside a selected-meeting list (stacked on narrow screens). Select and deselect dates across months. Up to 60 dates, one meeting per selected date in this first UI; additional meetings on the same date can be booked in a separate checked batch. Choose common teacher/room/time/duration defaults, then override individual rows. Defaults affect newly added dates only. A class cannot switch while its dates are selected. Closing the disclosure keeps its draft and uncertain attempt mounted.

The review list shows date, start, calculated Bangkok end, duration, teacher and room. Optional round uses the class's current round if blank. W2 supplies catalog pay rules; an unassigned catalog retains the existing manual pay inputs. IL still requires 60 minutes. Nothing books until Check succeeds and the admin presses Book. Changing the prepared choices requires Change these dates and another check.

Preview reports per-row teacher/room availability, course eligibility, IL duration, cutover and overlap issues, including overlaps inside the batch. Shared rooms follow their existing admin setting. Preview is advisory: final booking validates again under the org lock. A calendar conflict or changed course/default-round revision returns to checking with the dates intact. An unknown save reply locks the draft and retries the exact request UUID and payload. Confirmed success invalidates affected calendar/class-meeting queries; no automatic second batch.

## Server contract

`20261004123000_irregular_session_batches.sql` adds admin-only `session_booking_batches`: org/request key, exact UUID/time/input payload, created session IDs, timestamp. RLS restricts SELECT; no caller direct writes. No new profile FK or contact data. The operations audit records IDs/count only.

- `preview_session_batch(class, round, meetings, kind, pay_kind, course_levels)` returns normalized rows, issues, effective round and detail/course revision context. Private `prepare_session_batch` validates scope after acquiring the org mutex and holds the class `FOR SHARE NOWAIT` (retryable 55P03 rather than a class-update/org-lock inversion). It accepts at most 60 well-shaped rows and finite starts from 2000 through 2100.
- `book_session_batch(request, same inputs, expected_settings)` authorizes after the lock, returns an identical prior receipt before checking mutable scheduling state, refuses request reuse with a different payload, validates the current batch and revision context, then inserts chronologically and records one receipt/audit in the same transaction. Any failure rolls back every new meeting and its audits. No partial batch is returned.
- Existing session INSERT triggers remain authoritative for room sharing, pay inheritance and stable round numbering. Existing exclusion constraints still reject teacher/private-room overlaps. This migration does not replace legacy weekly/custom scheduling or reprice history.
- Builder discovered an additional legacy lock concern: existing weekly/generation callers still use class FOR SHARE without NOWAIT. The new Claude class-teacher trigger must coordinate that before W1 merge; request recorded in TEAM_CHAT 12:29. This W4 RPC uses NOWAIT; it does not silently modify those other functions.

## Builder checks and limits

- Operations units: 50 files / 799 passed. Two additional checks then passed in the final focused run (2 files / 10 tests): repeated booking submission and selected-day accessibility. Typecheck and synthetic local-config production compilation pass. Existing large-chunk/externalization warnings remain.
- Earlier W3 full run remains 4,112 pass / 1 known Claude-owned W1 focus-inventory failure / 1 known skip. W4 does not claim that failure is fixed or the full suite green.
- No GPT SQL execution/reset, pgTAP, Playwright, hosted or physical-device testing. An isolated React DOM harness is not browser acceptance.

## Relief gate

1. Review the dependent stack with the Claude companion. Add pgTAP for the new receipt table and all RPCs, including denied direct writes, anon/student/parent/teacher/frozen/admin/cross-org access. Private helper must not be callable by clients.
2. Atomicity: fail the last row after earlier rows would insert; verify no sessions/receipt/audits survive. Identical retry returns original IDs, including after a class/course/calendar later changes. Same UUID with a changed body fails. Competing same-key calls create one batch only.
3. Conflicts: within-batch versus existing teacher/room overlaps, back-to-back boundaries, explicit shared rooms, cancellations, inactive/ineligible teachers, inactive/cross-org rooms, cutover equality, malformed/null/infinite dates, empty/61-row batches, IL duration and pay inheritance. Concurrent room/default/pay/class changes must be refused or serialize coherently.
4. Round allocation concurrent with weekly/urgent bookings; chronological numbering, distinct classes/rounds, cancelled gaps, all prior sessions and approved pay unchanged. Simulate class-row UPDATE versus org-lock acquisition to verify 55P03 rather than deadlock here, and review the legacy dependency separately.
5. Browser: pick Wed/Thu/Mon across months; toggle/remove/clear; override one room/teacher/time; inspect Bangkok end across midnight. Close/reopen retains state. Lost preview/reply, double tap, stale defaults, keyboard focus, auth/class change and failed refresh must not duplicate or silently discard work.
6. Produce the standard numbered TH/EN PC/tablet/phone deck, candidate account card, manifests, image-link checks and evidence limits. Check existing weekly calendar and multi-date report selection since SessionCalendar adds an opt-in multiple-date mode.

## Baseline accounts, not this candidate

http://127.0.0.1:5175/login is the existing master baseline; **W1-W4 are not merged into it**. GPT has not reverified its runtime/accounts. Relief supplies the actual W4 candidate URL and all-role verification.

| Role | Login choice | Username / email | Password | What to inspect on the candidate |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Existing learning; no batch booking |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Linked child; no batch booking |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Own calendar, existing report selection; no admin booking |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Irregular picker, per-meeting overrides, review/conflicts and retry |

Only local synthetic accounts. No private preview passwords, contact fields, cloud changes or merge approval are included.
