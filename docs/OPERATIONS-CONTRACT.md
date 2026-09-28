# Operations contract

Phase 4/6 operations use existing organization and class authorization. No private CSV imports or real payouts occur automatically.

- `OperationsPage` is the route-aware teacher/admin workspace. It uses the signed-in profile and existing Edge account functions; temporary passwords and invite codes exist only in component memory for printing/copying.
- Student account creation and roster changes are admin only (Owner, 28 September 2026). Teachers may reset passwords and invite parents only for pupils in their own reviewed active/paused classes.
- Rooms and class scheduling are admin-managed. Sessions share one source of truth. Teacher overlaps are blocked; exclusive-room overlaps are blocked, while rooms explicitly marked shared by an admin may host overlapping classes. Recurring insertion is one transaction.
- Teachers see and submit their own session logs; administrators approve/reject with an evidence note. Future sessions and empty attendance cannot become payable.
- SalaryRevision observed rules are provisional: regular course base 500/600 per 90 minutes, IL 300 per 60 minutes, CUD 900 per 90 minutes; group and English bonuses 100 except CUD; duration scales the entire total; TA halves the entire total; round to two decimal places. IL other than 60 minutes requires review. No taxes, overtime or travel rules are inferred.
- An administrator must explicitly confirm an effective-date rate policy before approving a payable log. Approval captures the policy and computed amount immutably. Pay periods are days 1-15 (payday 16) and 16-month end (payday next month 1), in Asia/Bangkok.
- Historical/imported records are not payable. Payroll approval is an audited administrative record, not a bank transfer.
- ICS exports use real session times and an absolute reminder at 08:00 Asia/Bangkok on the preceding date.

Implementation and validation are in progress. No test or deployment success is claimed here yet.

## Pending-class decline — 28 September 2026

- Admins can confirm or decline a class awaiting confirmation. Decline uses `decline_urgent_class(p_class uuid,p_reason text)` with a trimmed 1–500 character reason. Confirmation does not approve reports or pay.
- Any approved/imported log protects its entire meeting and all records. Other scheduled meetings are cancelled; their submitted reports are rejected with the decline reason. Draft/rejected records and attendance remain history.
- A locked affected pay period rolls back everything. Conflicting save/submit/review work returns retryable 55P03. The private core helper writes one class.urgent_declined event; operations triggers audit session/report changes. Teachers retain readable class reason and report/pay history without roster or lesson management.
- Calendar cancellation is admin-only for eligible past/future meetings. Submitted/approved reports block it with a link to reports. Failed report-state reads fail closed and offer Retry.
- Local 082000+083000, 985 composed database assertions, 12 actual races and 3 actual browser flows pass. Eight seed-count literals are overlaid in an ignored test copy for the POSN seed and preserved Owner class. Cloud, load and physical devices are not certified.
