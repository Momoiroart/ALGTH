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

Batch metadata cannot be deleted by ordinary DML. Payload DELETE is allowed only while a private helper sets a transaction-local batch UUID flag and the current role is `postgres`; a spoofed flag alone grants nothing. The helper restores the previous flag on success and error. Source/proposal UPDATE remains forbidden.

## Restaging and duplicates

A wrong mapping, parser version or history range remains immutable in its original batch. The operator discards that batch, then the admin selects the original file and corrected settings. The same bytes and deterministic upload key create a **new batch UUID**; retries within an active batch remain idempotent. Old batch IDs never resume, even if a delayed request carries identical bytes or rows.

Retiring a canonical batch also retires its linked duplicates, so their upload keys cannot trap the browser in a permanently unusable duplicate. Purging the canonical batch scrubs those duplicate filenames as well. It does not purge a later corrected generation with the same source hash. For a deletion request covering the source across generations, the operator must enumerate every matching batch in the requested organization and purge each canonical generation (and any independent unsealed uploads); this helper deliberately does not expand an explicit batch request silently.

A duplicate seal immediately deletes its redundant source chunks and records that release in the existing duplicate audit event. The canonical copy remains. Historical `received_bytes`, `chunk_count`, `raw_count` and `stage_count` describe what was received/staged; they are not retained-storage counts. Terminal timestamps and status distinguish an erased batch. Purged row lists are empty and row-detail access is denied.

Canonical source uniqueness and upload-key uniqueness exclude terminal states. Upload begin, seal and retirement take the same organization/source-hash advisory mutex before batch locks. Row append/review take batch then child-row locks. Retirement and a concurrent seal/key reuse therefore serialize; late writes to retired IDs fail.

## Retention and deletion scope

There is no automatic retention duration or scheduled purge. The Owner must set an operational retention policy and decide whether normal administrators should have a reviewed deletion workflow before deployment. This correction provides the necessary private, audited on-request erasure primitive without inventing that policy.

Discarded/abandoned payload is retained until explicitly purged. Purge affects the active staging database, not database backups, exported files, source files on the operator computer, materialized records or other generations. Backup expiry, audit retention and any later materialization-specific erasure require the deployment policy. Audit and opaque metadata are retained by design; do not describe this as erasing all organizational history or all copies everywhere.

The migration is still uninstalled on the shared app database, so the original migration can be corrected before first adoption. Once adopted, later changes must use a new migration rather than editing applied history.

## Verification

- Before: the existing isolated clone reproduced a retained duplicate chunk and missing retirement helper; existing tests also proved changed pinned settings were rejected. Log: `platform/.local/qa/import-staging/lifecycle-before.log` (69 existing assertions pass, two added reproduction assertions fail).
- After: **175/175** rollback assertions pass on isolated `gpt_import_20260929_62116`, with `ROLLBACK_CONFIRMED|0`. This temporarily installs the candidate within one transaction, then restores the clone's original schema.
- Tests cover all eleven RPC grants/fixed search paths, all private helpers, real authenticated non-admin/frozen-admin denials, cross-organization reads/writes, deny-all RLS, immutable DELETE, spoofed maintenance flags, same-key restaging, linked duplicates, terminal late requests, exact payload removal, idempotent audits and prior-flag restoration.
- Before/after counts **and row digests** of sessions, teaching logs, attendance, payouts, pay rates and pay periods match. The checks no longer use a UUID prefix that random imported IDs could evade. Staging and maintenance produce no operational/pay data.
- The first candidate run exposed a quoting defect in the new test snapshot helper; the next exposed an expected-error mismatch in the new test. Both were test-only corrections, preserved in `lifecycle-first-error.log` and `lifecycle-assertion-error.log`.
- **2/2 deterministic concurrent clone checks pass**: seal waits behind retirement and creates one new canonical source; same-key begin waits behind retirement, returns a new batch and remains idempotent. Blocking was observed through PostgreSQL advisory-lock wait state, not inferred from elapsed sleeps. Evidence: `platform/.local/qa/import-staging/lifecycle-races.json`.
- Race cleanup restored the exact original clone schema (SHA-256 `607ff4f294f2c5d9e310460f49131a1d09bf3ee86e6f47bf32c55069d9634cc4`), with zero remaining import fixtures or named worker connections. Nine synthetic append-only import audit rows intentionally remain only in that scratch clone. The first race harness attempt used a transaction-local auth claim outside a transaction; its cleanup also succeeded before the corrected rerun.
- No shared database fixture, schema, cloud or real CSV changes have occurred. Candidate migration SHA-256 tested by the race gate: `2c206639209dd2acfab0ccb9019946b9e9f809b2e262c4ddbf4cf4025aa7ae56`.

Source: [migration](../../platform/supabase/migrations/20260929010000_import_staging.sql), [SQL tests](../../platform/supabase/tests/database/import_staging.test.sql).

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
