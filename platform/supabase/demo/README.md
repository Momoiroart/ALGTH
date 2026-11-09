# Demo data (local only)

The files in this folder add synthetic demo rows to a **local** database. They are not in `config.toml` `sql_paths`, so
`pnpm db:reset` never loads them. Never run them against a hosted project.

| File | Adds |
| --- | --- |
| `course-catalog-demo.sql` | Demo course catalog classes and courses |
| `admin-filled-states-demo.sql` | Filled admin pages (G9): a shared-room clash, three reports to review, a course with no lessons, queue entries, a sealed import, audit rows and fee rows |

## How to load

Run after a normal `pnpm db:reset` (which loads `seed/*.sql`), from the repo root:

```sh
psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f platform/supabase/demo/admin-filled-states-demo.sql
```

Each file runs in one transaction and uses fixed ids with `on conflict do nothing`, so running it twice changes nothing.

## Before you load

- Run pgTAP and e2e on a clean reset, **not** on a database with demo rows: the extra classes, meetings and reports
  change counts that those tests expect.
- Undo only with `pnpm db:reset`. Import batches cannot be deleted and the audit log is append-only.
- A dry run inside a rolled-back transaction still moves sequences (the audit log identity). Reset afterwards.

## Accounts added by `admin-filled-states-demo.sql`

Password for both: `LocalDemo!2026` (log in with "Student").

- `demo.student.shared` — Demo Pupil Shared, in Demo Shared Room Class 1.
- `demo.student.waiting` — Demo Pupil Waiting, linked from a sign-up but in no class (shows in the Queue).

The sign-up emails `demo.parent.queue@example.test` and `demo.parent.review@example.test` are queue rows only, not logins.

## Fee page switch

The fee rows load, but the fee feature stays off: the switch and the finance grant are Owner SQL only (DATA_RULES 41i).
Only with the Owner's go, on a local demo database, these two lines turn it on for Demo Admin A:

```sql
-- insert into fee_private.settings(org_id,enabled) values('11111111-1111-4111-8111-111111111111',true) on conflict(org_id) do update set enabled=true;
-- insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',false);
```
