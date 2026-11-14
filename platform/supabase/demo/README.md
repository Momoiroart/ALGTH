# Demo data (local only)

The files in this folder add synthetic demo rows to a **local** database. They are not in `config.toml` `sql_paths`, so
`pnpm db:reset` never loads them. Never run them against a hosted project.

| File | Adds |
| --- | --- |
| `course-catalog-demo.sql` | Demo course catalog classes and courses |
| `admin-filled-states-demo.sql` | Filled admin pages (G9): one room shared by two classes ("Shared room · permitted"; not a Today issue), three reports to review, a course with no lessons, queue entries, a sealed import, audit rows and fee rows. Also one admin who teaches (14b): `demo.staff.both` |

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
- Meeting dates are fixed at the first load: 16:00 Bangkok on the load day's weekday, two weeks back to one week ahead.
  A rerun on another day adds nothing, so the "today" pair stays on the first load's weekday. To move it, reset and load
  again on the day you want.

## Accounts added by `admin-filled-states-demo.sql`

Password for both: `LocalDemo!2026` (log in with "Student").

- `demo.student.shared` — Demo Pupil Shared, in Demo Shared Room Class 1.
- `demo.student.waiting` — Demo Pupil Waiting, linked from a sign-up but in no class (shows in the Queue).

The sign-up emails `demo.parent.queue@example.test` and `demo.parent.review@example.test` are queue rows only, not logins.

Staff login (Owner 14b), password `LocalDemo!2026`, log in with "Parent, teacher or admin":

- `demo.staff.both@example.test` — Demo Staff Both, an admin who also teaches. It teaches only "Demo Staff Both Class"
  (PK2, 16:00-17:30 Bangkok on the load day's weekday, this week and next; Demo Pupil Shared is its one pupil). In
  Teaching it sees only that class and its own meetings; in Office it sees the whole school. The class has no reports,
  so after the load day's meeting ends Office shows one missing report.

## Fee page switch

The fee rows load, but the fee feature stays off: the switch and the finance grant are Owner SQL only (DATA_RULES 41i).
Only with the Owner's go, on a local demo database, these two lines turn it on for Demo Admin A:

```sql
-- insert into fee_private.settings(org_id,enabled) values('11111111-1111-4111-8111-111111111111',true) on conflict(org_id) do update set enabled=true;
-- insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',false);
```
