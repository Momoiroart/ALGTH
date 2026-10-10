# Audit admin read: statement-level gates

The new migration replaces only `audit_admin_read`. A row still requires both
`org_id = current_org()` and an admin role in that same active organisation.
Each stable helper sits inside an uncorrelated scalar SELECT. This lets the
planner use InitPlans instead of evaluating a row-dependent role call; actual
plan shape and timing have not been measured by the builder.

`has_role` already checks the active organisation. The replacement supplies
that organisation directly and retains the row equality. Inactive profiles
still obtain NULL from `current_org`; a SELECT policy must evaluate to true to
allow a row. No helper definitions, table grants, events, write permissions or
append-only triggers change. No UI or course-specific behaviour changes.

Builder verification: `python -B scripts/migration/audit_read_contract.py`
from `platform` with the existing `pglast` installation. Six source-only
checks parse the migration, inspect the AST for access restrictions and
uncorrelated scalar gates, and reject correlated, OR, non-admin, extra-grant
and invalid-SQL controls. These checks do not execute SQL or prove RLS.

Relief DB handoff: apply in the authorised synthetic DB window; check same-org
admin reads, other-org admin denial, teacher/parent/student/anon denial and
inactive-profile denial. Confirm original append-only/write-denial cases.
Compare EXPLAIN on a synthetic admin audit read before/after; record helper
InitPlans and loops and timing with enough rows to exercise the org index.
Do not infer speed-up from this syntax change alone. No real audit data is
needed. No application build or login flow exists for this SQL-only branch.
