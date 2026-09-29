# Private history staging — 29 September 2026

Branch: `gpt/import-staging`, based on `b8aa960` plus selectively recovered parser commits `b33672d` and `98e928c`. This checkpoint implements staging and review, not completed history import or payroll reconciliation. The later class UI correction `a53eb4c` is separate and has not been adopted here.

## Result

An admin can inspect a CSV, choose its column mapping and history dates, upload exact source bytes in resumable chunks, and review bounded pages of normalized proposals. Selected row details retain original text; skipping needs a reason, and stale edits are rejected. Source and parsed proposals are immutable. The importer creates no student accounts, classes, meetings, teaching logs, attendance or pay.

The import screen is outside the ordinary operations data loader and is unavailable to non-admin roles. Parsing runs in a worker. Only bounded pages cross to the interaction thread; each page is acknowledged before requesting the next. The source is capped at 32 MiB, 100,000 data records and 128 columns. All eight student slots are retained, including orphan status/comment details, with explicit review flags instead of truncation or guessed identities.

## Security and retry contract

Four tables live in a private, unexposed schema with RLS and no direct API-role grants. Every public RPC requires an active same-organization admin, uses a fixed search path, and returns safe errors. Detail reads load one selected row; list APIs return counts and metadata, not child comments. Audit entries contain metadata only.

The expected source hash is recorded before any chunk, so a same-size wrong file cannot take over a zero-chunk batch. The server verifies exact bytes and SHA-256 at sealing. `begin_import_stage` pins mapping, headers, parser version, history interval and expected records before any parsed row; exact metadata retries are allowed. This fixes a reproduced case where swapped empty source columns could pass early row replay but change later records. Finish verifies the pinned contract and complete row count.

The adapter binds each request to its original Auth token and discards a late response after an account switch. Upload stops on account change or cancellation. Lost committed responses can be retried without duplicate rows. Skip/reset uses row revision checks; if the write succeeds but refresh fails, Retry only reloads data.

Staging proposals are browser-derived review material. Future materialization must independently verify source/mappings, identities, scheduling constraints and `status=imported, payable=false` at the server boundary. This migration does not authorize materialization.

## Verification

| Check | Result and scope |
| --- | --- |
| Final composed units | 248 passed, 1 expected Windows skip; includes 63 scoped CSV/normalizer/client checks |
| Course runtimes | Luau 27 and Robotics 35 passed |
| Typecheck/build | Passed; existing course bundle warnings remain |
| Isolated import pgTAP | 69/69, including admin/role/organization isolation, direct-grant denial, immutable sources/settings, retries, revisions and rollback |
| Clone scale integration | 1,001 and 37,098 synthetic records passed through the real normalizer/client wire format and SQL RPCs; large case used 30 chunks/371 pages, 38 review rows, zero retained batches after rollback |
| Actual browser worker | 37,098 synthetic records, 371 pages, maximum page 198,901 bytes; about 11.6 seconds with measured UI heartbeat; no database upload |
| Browser UI | 47 distinct scenarios across scoped runs: baseline 33; affected 26 plus 4 expected viewport skips; immutable contract 18; final validation 6. Counts overlap and are not added together |
| Standard test registration | `import-staging.spec.ts` registered; 51 configured cases, including 4 deliberate viewport skips |
| Review artifacts | 38 labeled synthetic/intercepted screenshots, provenance and safe evidence; no original CSV, SQL dump, Auth state or secrets published |

The immutable-contract clone benchmark took about 76.9 seconds under the concurrent local test load. It is not a production load guarantee. The worker's earlier Node peak-memory comparison showed about 38% reduction after removing whole-file proposal cloning; this is not physical-phone memory certification.

## Current limits and next work

The staging migration is not installed in the shared app database. The live preview correctly reports that staging is not enabled; file inspection remains available. Browser-to-actual-import-backend validation follows peer review and coordinated backed-up installation. No real history was uploaded.

Identical file bytes with a renamed filename currently need Resume on the original batch. A fresh upload instead returns a safe conflict because the deterministic upload key retains the original filename. The original batch remains intact; duplicate messaging is a documented follow-up.

Remaining Phase 6 work: explicit teacher/class/course mapping, correction records, legacy identities without login accounts, preserved oversized comments, atomic nonpayable history materialization, ICS parsing and September reconciliation. Physical devices, cloud, real-data rehearsal and production load remain unverified.

## Inspect

[Review deck](http://127.0.0.1:5181/2026-09-29_import-staging/start-here.html) · [Live source preview](http://127.0.0.1:5178/login) → `/admin/imports`

Inspect explicit template selection, readable private row details, issue/skip filters, read-only Retry after a committed save, and restored fixed mapping/date settings on resume. The deck demonstrates synthetic intercepted staging; the live backend remains uninstalled.

All accounts are local synthetic accounts. Each password: `LocalDemo!2026`.

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Student, parent and teacher must not open admin imports or call its RPCs. The screen adds no new non-admin feature.
