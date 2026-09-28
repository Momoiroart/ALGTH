# Pending-class decline contract — 28 September 2026

Owner chose: **Decline the new class and cancel its unapproved meetings, with a reason.**

The local database now has Claude's reviewed 082000 core contract and GPT's 083000 operations wrapper, installed atomically after backup and 172 rollback assertions. Claude's core commit 28c84ce was adopted unchanged as 5c43d64. All 12 real two-connection races pass and their fixtures have been removed. End-to-end browser verification is still in progress; this is not a completed release gate.

## Behavior

- Admin sees Confirm class and Decline class together on a class waiting for confirmation.
- Decline opens a short confirmation dialog naming the class and explaining the effect. A trimmed reason of1–500 characters is required. Closing it changes nothing.
- One transaction records the declined state/reason, cancels its scheduled meetings without approved/imported logs, and rejects submitted logs belonging to those cancelled meetings. All rows and history remain.
- If **any** log on a meeting is approved or imported, preserve that entire meeting and every one of its logs. Do not change approved amounts, rates or payouts.
- A locked pay period containing an affected meeting rejects the whole operation. No partial decline, cancellations or audit events remain.
- A confirmed class is outside this action. Individual eligible meetings can be cancelled from Calendar, including past meetings. Submitted logs must be reviewed first; approved logs block individual cancellation.
- Declined classes must not still say “Waiting for admin confirmation,” expose Confirm, or accept new meetings. The teacher must be able to read the decline reason in history.

## Ownership boundary

Claude owns the class-state representation, private mutation helper, class RLS/helper implications and confirmation-audit behavior. Existing071000 interprets every needs_admin_review true→false as confirmation; that must not happen for decline. A direct status archive alone does not fulfill this contract.

GPT owns the public `decline_urgent_class(p_class uuid,p_reason text)` operations wrapper, cancellation/report updates, operations audit, scheduling races, EN/TH interface and tests. Claude's private `decline_urgent_class_for_current_admin(uuid,text)` returns void and owns the single class audit. It sets `declined_at`, `declined_by`, `decline_reason` and archived status, retaining `needs_admin_review=true` to avoid a false confirmation event. The UI uses `declined_at` to distinguish history from a pending class.

## Implemented operations transaction

1. Verify an active same-organization admin and reason; take the organization scheduling mutex.
2. Lock and recheck the pending class. Core helper must recheck authority and state before committing its transition.
3. Lock all class sessions in a deterministic order with `FOR UPDATE NOWAIT`, then all related logs in a deterministic order with `FOR UPDATE NOWAIT`.
4. Derive the affected set from the locked rows: scheduled meetings with **no** approved/imported log of any author, including teaching assistants.
5. Acquire open-pay-period guards for affected meetings in chronological order. Preserve already-cancelled meetings/logs and protected approved/imported meetings.
6. Reject submitted logs only for the affected set, recording the reason and admin. Cancel those meetings. Leave draft/rejected logs and their attendance intact as history.
7. Invoke the private class helper last. It writes the single `class.urgent_declined` event with teacher, previous status and reason; existing operations triggers audit the session/report changes. Return the class ID and cancelled, rejected and preserved counts. Any error aborts the entire transaction.

`NOWAIT` is deliberate: existing save locks session→period→log, while submit locks log→session→period. Waiting for both in the new operation would introduce a deadlock. SQLSTATE55P03 must give a retryable message and retain the typed reason. Session locks also block new log inserts through the foreign key until the decision commits.

`schedule_sessions` now reads class status **and derives the default teacher** after the organization mutex with a fresh class `FOR SHARE` read. Both stale-class and stale-default-teacher races passed. Existing urgent creation already takes mutex→class share and rejects archived classes; both create/decline orders passed.

## Evidence and remaining checks

- Passed: core 32, operations 59, shared rooms 56 and urgent guards 25 pgTAP assertions, each transaction rolled back before installation.
- Passed: 12 real two-connection races and cleanup verification. Forced process-interruption recovery is source-reviewed only.
- Backup: `backups/20260928-before-class-decline-db/public-and-history.sql`, SHA256 `761dce647197c1072d666c9d92d1fea7b8d7dfdff572454c20e917b835a8c0ea`. Source backup remains independently verified.
- Remaining: integrated intercepted/browser actual-database checks, final composed gate, review screenshots and Claude's final source review.

- Real database: admin success with mixed no-log/draft/submitted/rejected/approved/imported sessions; teacher/student/parent/anonymous/cross-org/frozen denial; private-helper grants; blank/oversize reason; stale confirmed/declined class; zero-meeting class; immutable approved values and retained history.
- Atomic rollback: one locked affected period; helper failure; no class confirmation audit on decline; exact cancellation/rejection/audit counts. Protected meetings in locked periods must not be rewritten.
- Real two-connection races: decline vs new scheduled/urgent meeting, save, submit, approval, confirmation, pay-period locking and another decline. Either valid serial result or retryable55P03; no deadlock, double audit or post-decline booking.
- Browser: admin opens the real action, validation, cancel/Escape, success, failure/retry, duplicate clicks, safe post-write read retry, teacher history and clear confirmed-vs-declined state. EN/TH on390/834/1440; visible focus and at least44px controls.
- Calendar fix: 18 intercepted browser checks pass. P3 review corrections have separate browser evidence. They do not replace the actual-database decline browser checks.
