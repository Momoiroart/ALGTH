# Import staging lifecycle design

Status: correction candidate; shared schema is still uninstalled. This note covers private staging only, before identity mapping or historical log materialization.

## Lifecycle and operator rights

The existing flow remains `uploading -> sealed -> staging -> staged`, with `duplicate` pointing to the canonical source. This correction adds two terminal states:

- **discarded**: stop work on this batch and release its canonical fingerprint and upload key. Keep its immutable source, parsed rows and pinned settings for review. Discard is **not deletion**.
- **purged**: also delete source chunks, raw cells, proposals and review reasons. Replace the filename with `[purged]` and clear headers, column mapping and parser version. Preserve opaque batch/organization/operator IDs, fingerprint, historical counts, timestamps and append-only audit events.

Only a trusted database operator using the `postgres` role can call:

```sql
select import_private.retire_import_batch(
  '<batch UUID>', 'discard', 'incorrect_settings'
);
select import_private.retire_import_batch(
  '<batch UUID>', 'purge', 'deletion_request'
);
```

Other supported reason codes are `abandoned_upload` and `operator_request`. Reasons are codes, not free text: source names, pupil names, comments and private review text do not enter audit details. `actor_id` is null for maintenance; the event records database operator `postgres`, requested batch, prior state and deleted payload counts. An authorized operator must record the requesting person and external request reference in the operational request system; this private primitive does not invent a new application permission.

Authenticated administrators can still stage and review through the existing eleven bounded RPCs. Administrators, teachers, parents, students, anonymous callers and `service_role` cannot call maintenance helpers or directly access the private tables. No public deletion RPC or delete button is added.

The triggers reject ordinary batch metadata DELETE, source/proposal UPDATE and statement-level TRUNCATE on all four private tables. Payload DELETE requires the current role to be `postgres` and the transaction-local flag to equal the exact target batch UUID. A wrong-batch flag fails. The trusted `postgres` operator can set that flag directly (or change database objects), so it is an accidental-deletion guard, not a security boundary against that operator. Use the private lifecycle helper for audited maintenance; it restores the previous flag on success and error. Application roles have no schema/table/helper privileges, and setting the flag does not grant them deletion authority.

## Restaging and duplicates

A wrong mapping, parser version or history range remains immutable in its original batch. The operator discards that batch, then the admin selects the original file and corrected settings. The same bytes and deterministic upload key create a **new batch UUID**; retries within an active batch remain idempotent. Old batch IDs never resume, even if a delayed request carries identical bytes or rows.

Retiring a canonical batch also retires its linked duplicates, so their upload keys cannot trap the browser in a permanently unusable duplicate. Purging the canonical batch scrubs those duplicate filenames as well. It does not purge a later corrected generation with the same source hash. For a deletion request covering the source across generations, the operator must enumerate every matching batch in the requested organization and purge each canonical generation (and any independent unsealed uploads); this helper deliberately does not expand an explicit batch request silently.

A duplicate seal immediately deletes its redundant source chunks and records that release in the existing duplicate audit event. The canonical copy remains. Historical `received_bytes`, `chunk_count`, `raw_count` and `stage_count` describe what was received/staged; they are not retained-storage counts. Terminal timestamps and status distinguish an erased batch. Purged row lists are empty and row-detail access is denied.

Canonical source uniqueness and upload-key uniqueness exclude terminal states. Upload begin, seal and retirement take the same organization/source-hash advisory mutex before batch locks. Row append/review take batch then child-row locks. Retirement and a concurrent seal/key reuse therefore serialize; late writes to retired IDs fail.

After same-organization authorization, every mutating RPC targeting an existing discarded or purged batch returns SQLSTATE `55000` with exactly `Import is retired`. This includes stage begin/finish and row review, before metadata or missing-row checks; a stale page must not interpret retirement as pinned settings or try to refill them. Unauthorized and cross-organization callers still receive the generic access error.

## Retention and deletion scope

There is no automatic retention duration or scheduled purge. The Owner must set an operational retention policy and decide whether normal administrators should have a reviewed deletion workflow before deployment. This correction provides the necessary private, audited on-request erasure primitive without inventing that policy.

Discarded/abandoned payload is retained until explicitly purged. Purge affects the active staging database, not database backups, exported files, source files on the operator computer, materialized records or other generations. Backup expiry, audit retention and any later materialization-specific erasure require the deployment policy. Audit and opaque metadata are retained by design; do not describe this as erasing all organizational history or all copies everywhere.

The migration is still uninstalled on the shared app database. Before first adoption it was renamed from version `20260929010000` to `20260929060000`, after the installed `20260929050000` data migration. A read-only ledger check confirmed both import versions were absent and the new version was unused in the source history. Once adopted, later changes must use a new migration rather than editing applied history.

## Verification

- Before: the existing isolated clone reproduced a retained duplicate chunk and missing retirement helper; existing tests also proved changed pinned settings were rejected. Log: `platform/.local/qa/import-staging/lifecycle-before.log` (69 existing assertions pass, two added reproduction assertions fail).
- First correction checkpoint: **175/175** rollback assertions passed on isolated `gpt_import_20260929_62116`, with `ROLLBACK_CONFIRMED|0`. This temporarily installed the candidate within one transaction, then restored the clone's original schema.
- Tests cover all eleven RPC grants/fixed search paths, all private helpers, real authenticated non-admin/frozen-admin denials, cross-organization reads/writes, deny-all RLS, immutable DELETE, spoofed maintenance flags, same-key restaging, linked duplicates, terminal late requests, exact payload removal, idempotent audits and prior-flag restoration.
- Before/after counts **and row digests** of sessions, teaching logs, attendance, payouts, pay rates and pay periods match. The checks no longer use a UUID prefix that random imported IDs could evade. Staging and maintenance produce no operational/pay data.
- The first candidate run exposed a quoting defect in the new test snapshot helper; the next exposed an expected-error mismatch in the new test. Both were test-only corrections, preserved in `lifecycle-first-error.log` and `lifecycle-assertion-error.log`.
- **2/2 deterministic concurrent clone checks pass**: seal waits behind retirement and creates one new canonical source; same-key begin waits behind retirement, returns a new batch and remains idempotent. Blocking was observed through PostgreSQL advisory-lock wait state, not inferred from elapsed sleeps. Evidence: `platform/.local/qa/import-staging/lifecycle-races.json`.
- Race cleanup restored the exact original clone schema (SHA-256 `607ff4f294f2c5d9e310460f49131a1d09bf3ee86e6f47bf32c55069d9634cc4`), with zero remaining import fixtures or named worker connections. Nine synthetic append-only import audit rows intentionally remain only in that scratch clone. The first race harness attempt used a transaction-local auth claim outside a transaction; its cleanup also succeeded before the corrected rerun.
- No shared database fixture, schema, cloud or real CSV changes have occurred. Candidate migration SHA-256 tested by the race gate: `2c206639209dd2acfab0ccb9019946b9e9f809b2e262c4ddbf4cf4025aa7ae56`.

### 04:34 review follow-up — final scoped SQL evidence

- Before runtime fixes, the expanded rollback suite reproduced **13 expected failures out of 189 assertions**: four missing TRUNCATE guards and nine retired-state/error-code mismatches. `lifecycle-v2-before.log` retains the result and `ROLLBACK_CONFIRMED|0`.
- The final suite passes **190/190** on the same isolated clone. It adds all four TRUNCATE guards, wrong-batch maintenance flags under `postgres`, discarded/purged stage begin/finish and review errors, original-key selection of the corrected generation and a third identical upload linked to the corrected canonical source. The final rollback check includes all four synthetic upload keys. Log: `platform/.local/qa/import-staging/lifecycle-v2-after.log`.
- Two deliberate in-memory SQL mutations are rejected by the added regressions: accepting any nonempty maintenance flag, and removing the retired-state filter from key reuse. The latter initially escaped an ordinary ID assertion because the query selected the active row first. The test now enables PostgreSQL's `plpgsql.extra_errors=too_many_rows` diagnostic and asserts the retry has one unambiguous active match as well as the correct ID. Neither mutation changed the working source; both clone transactions rolled back with zero retained batches. Evidence: `lifecycle-v2-mutants.json` and the two `lifecycle-v2-mutant-*.log` files.
- The two real lock races pass again with this final migration: a seal waits behind retirement, and same-key begin waits behind retirement then stays idempotent. The original clone schema was restored, with zero fixture batches/connections; this race run intentionally retains nine synthetic audit rows only in the scratch clone. Evidence: `lifecycle-v2-races.json` / `.log`.
- Final migration filename: `20260929060000_import_staging.sql`. SHA-256 in both race and counterfactual evidence: `ec89c364d6c8222177700c4ddf20bbb5ff9510c63af8d91787223d5d07465420`. No shared schema installation, real source upload, browser run or full database-suite rerun was performed for this correction.
- Which hash is which: `ec89c364…` is the Windows working copy that was tested. It has CRLF line endings except for 25 lines saved with LF only. Git stores the file with LF line endings: `git show HEAD:platform/supabase/migrations/20260929060000_import_staging.sql | sha256sum` gives `9f1c87881c6cf9775b5e87142f660dced18ebd8f4d3d868501c39f5f87147034` (the same at 489dd0d). Removing the carriage returns from the tested copy gives this same hash, so the tested SQL is the committed SQL. A fresh Windows checkout (`core.autocrlf=true`, every line CRLF) gives `153ed5a7a4bc3e4d0f2e6095190117a72a6aecea0593ccdc6ac7b4f5edfdaf0b`. Check future copies against the LF hash.

Source: [migration](../../platform/supabase/migrations/20260929060000_import_staging.sql), [SQL tests](../../platform/supabase/tests/database/import_staging.test.sql).

## Local review handoff

Live: http://127.0.0.1:5178/login -> `/admin/imports`. Review deck: http://127.0.0.1:5181/2026-09-29_import-staging/start-here.html (prior intercepted staging evidence, not proof of installed lifecycle controls). The shared live app correctly reports imports unavailable until reviewed migration adoption. Inspect terminal batch messaging and corrected-file staging after a later coordinated installation; operator purge currently has no UI.

All passwords: `LocalDemo!2026`.

| Login choice | Username or email | Scope |
| --- | --- | --- |
| Student | `demo.student.ready` | Imports unavailable |
| Parent, teacher or admin | `demo.parent.a@example.test` | Imports unavailable |
| Parent, teacher or admin | `demo.teacher.a@example.test` | Imports unavailable |
| Parent, teacher or admin | `demo.admin.a@example.test` | Import staging/review |

Synthetic local only. Physical devices, real history imports, cloud deployment, policy-driven automatic retention and browser-to-installed-lifecycle behavior remain unverified.
