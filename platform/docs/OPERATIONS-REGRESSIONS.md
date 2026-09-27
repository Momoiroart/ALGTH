# Operations regression repair

Branch: gpt/operations-regressions. This ports GPT-owned trial files onto current master; it is not a completed Phase6 release.

The five defects were: my_pay_summary counted nonpayable/ineligible amounts; draft LogForm lost attendance and guests; update_session accepted a student as teacher; locked periods accepted submissions; evidence accepted guest-only or unrelated lesson activity.

Fixes: aggregate only eligible/payable values and distinguish log/session status; persist guests and read attendance; validate active teacher/room in own org; serialize period closing and log writes on an org/period advisory lock; require recorded activity for covered lesson slug/UUID and disclose unverified guests. The evidence result is advisory; admin approval remains separate.

Validation ledger:
- Initial rollback reproduction: five assertions failed out of seven; the first probe had an interaction (successful invalid teacher mutation changed evidence). Reordered independent probes before final validation.
- Final regressions:12/12 pass, including positive eligible-pay, correct teacher and correct-lesson activity controls.
- Existing operations pgTAP:92/92 pass in a separate transaction.
- Saved form rendering:2/2 pass; same tests fail when old checkbox/guest defaults are restored, then fixed source restored.
- Typecheck/unit/build results are in team handoff and local review README. Tests use synthetic records only; DDL/data rollback, no shared reset.

Reproduction: concatenate BEGIN, this branch's20260927020000_operations.sql, seed/30_ops.sql, and either operations*.test.sql without its first BEGIN. Send to local psql with ON_ERROR_STOP; the test's final ROLLBACK removes migration and fixtures. Inspect pgTAP not-ok lines; SQL exit alone does not detect assertion failures.

Published evidence: D:/prototype1/review/2026-09-27_1840_operations-regressions. Saved-draft images render the actual component against synthetic props; they are not a full authenticated route/save test.

Integration still required before shipping:
- Claude wires OperationsPage into teach/admin routes after review; browser operations.spec.ts then runs against migrated test DB. No full operations browser gate claimed.
- Claude owns audit triggers for profiles/class_lesson_access if required; this migration audits only owned operations tables and reuses20260927010000_audit.sql without broader audit grants.
- B will remove direct class_courses writes; ClassesTab's existing assignment control must switch to the agreed RPC when B is implemented.
- Validate actual concurrent period-lock/write calls, draft remount/resave in browser, real devices, and overall clean reset before merge.

The inherited trial tests covered happy-path approval and pay math but missed ineligible summaries, reopened drafts, editing teacher identity and writes after period locking. New regressions cover those paths; integration/concurrency coverage remains explicit follow-up.
