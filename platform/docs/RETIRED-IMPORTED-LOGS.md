# Live imported teaching-log retirement

Owner adoption: TEAM_CHAT 5 October 2026 16:56, H0 revision 3 decision 13.
GPT implementation; Relief independently reviews and runs the database gates.

## Behavior

`20261005174500_retire_imported_teaching_logs.sql` adds one trigger on
`public.teaching_logs`. Every insert or update whose final status is `imported`
is rejected. Updates of an existing imported row are also rejected, including
relabeling it as draft or approved. Otherwise changing the label could turn
legacy history into live work and later pay. No rows are rewritten or deleted;
existing read permissions and authorized deletion/erasure paths are unchanged.
The old check constraints and the rate engine's `imported-history` exclusion
remain as additional protection and compatibility for old records.

The trigger is AFTER ROW, so it examines the result of BEFORE triggers, runs
on every UPDATE (not just explicit status assignments), and is ENABLE ALWAYS.
There is no role, owner-DML, import-run or session-setting exemption. The
function uses invoker rights and a fixed `pg_catalog` search path, accesses no
table, returns no data, and has no public/anon/authenticated/service-role EXECUTE
grant. Its only error is `55000 / Imported teaching logs are retired` with no
row values. Earlier existing constraints can reject invalid rows first.
An owner able to change schema can still remove/disable a trigger: this is a
normal-DML boundary, not protection against deliberate owner DDL.

PostgreSQL defines AFTER-row visibility and trigger execution in
[CREATE TRIGGER](https://www.postgresql.org/docs/current/sql-createtrigger.html),
and ENABLE ALWAYS in
[ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html).
Relief must prove these properties on the actual local PostgreSQL version.

Payroll export and admin pay scope use the teaching log's approved-only status
boundary. They no longer check a nonexistent imported session status. An
approved record with a meeting status other than scheduled/cancelled is an
export issue, not a silent exclusion. If the selected scope has any issue,
PayTab hides its reports and totals, shows the unavailable-total state, and
blocks the whole CSV until the issue is resolved. Duplicate and missing-class
issues count once. Invalid meeting statuses are exercised in unit fixtures
only: the database allows only scheduled/cancelled sessions.
Legacy imported logs, with or without a meeting, never enter payable totals.
Current booking, pay rates, approval snapshots and public history import are
unchanged. H0's separate `history_private` store remains Claude's work.

## Checks and handoff

Builder evidence: before the client fix, the new payroll status regression
matrix reproduced 4 failures / 90 passes. Final affected checks pass 140/140 in
6 files (export/scope/UI units, pay rules and static migration contracts).
Typecheck and build pass. The build uses a synthetic compile-only key and must
not be served; the existing Luau externalization/large-chunk warnings remain.
Pglast 8.4 accepts all four SQL statements and the PL/pgSQL body; a broken-body
control is rejected. Its high-level trigger-AST JSON decoder failed, so the raw
PL/pgSQL parser was used for syntax only. This is not runtime compilation proof.
No database, real data, browser, migration application or live role test by GPT.

### Review return — 5 October, Relief 18:21

The real PayTab render test in `reportModel.test.ts` omitted `sessions.status`.
Its approved report therefore raised an export issue; `invalidScope` emptied
all report groups. This was a malformed synthetic fixture, not a reason to
weaken the application guard. The earlier six-file run missed this consumer.

- Repro: that file failed 1/22, with the draft report missing. Source tracing
  connected export validation to PayTab's report/totals suppression.
- Differential: adding only `status: 'scheduled'` to the fixture meetings
  passes 22/22 without changing the dates, pay values, assertions or runtime.
- Full `pnpm test` with `VITEST_MAX_WORKERS=2`: 157 Vitest files, 4,592 passed
  and 1 skipped; Luau 37/37; Robotics 35/35. Typecheck passes. No build rerun
  for this test/document-only correction; production source is unchanged.
- Relief independently reported 2,631/2,631 database checks across 58 files
  on its scratch composition, including 31 guard checks. Its full-unit and
  payroll-browser return gate remains required; no merge approval is inferred.

The wording above now records the whole invalid selection being hidden and
the impossible-status cases being unit-only, as requested in the same review.

Relief gates before approval:

- Valid imported INSERT and normal-to-imported UPDATE fail for owner SQL,
  service_role and privileged RPC writers; auth/anon cannot gain a write path.
  Repeat with `session_replication_role=replica`; assert ALWAYS in pg_trigger.
- An old imported row survives migration without changed contents; every UPDATE
  of it fails, including a same-status edit and conversion to draft/approved.
  DELETE remains subject to the old privileges/policies/cascades. Use an isolated
  scratch/pre-migration synthetic fixture, not a production bypass.
- Multirow and ON CONFLICT updates roll back atomically; a pre-existing BEFORE
  trigger cannot insert an imported final row unnoticed. No partial audit/pay
  changes survive a failed statement; errors contain no canary values.
- Normal draft/save/submit/reject/approve/recalculate and locked-period behavior
  still pass, including temporary objects and the existing RLS boundaries.
- Update your legacy pgTAP fixtures that insert imported logs:
  `class_decline_operations.test.sql:66`, `migration_runs.test.sql:219`,
  `ops_switches.test.sql:193`, `relief_r1_pay_course_recovery.test.sql:67`.
  Keep legacy defense coverage using an explicit isolated pre-migration setup;
  do not remove assertions or add an application bypass. The existing
  `operations.test.sql:44` payable-import constraint case still rejects before
  this AFTER trigger. No Relief-owned test source was edited by GPT.

## Current demo and inspection

Live URL: http://127.0.0.1:5175/login, Relief's existing operations candidate,
**without this migration or client change**. All local synthetic passwords:
`LocalDemo!2026`. Roles are not freshly reverified by GPT.

| Role | Login choice | Username/email | Inspect on Relief's composed candidate |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Unchanged learning; no pay access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Unchanged family view; no pay access |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Normal report lifecycle and personal pay |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Pay filters, approved totals, CSV blocked for invalid/duplicate data |

There is no new history UI. Earlier ops/ideas decks do not evidence this guard.
Relief retains the standard numbered TH/EN PC/tablet/phone deck for any affected
UI evidence, with pack-specific accounts and candidate verification. No merge,
deployment, history load, private-data window or rules adoption is included.
