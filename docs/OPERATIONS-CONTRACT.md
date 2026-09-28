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
