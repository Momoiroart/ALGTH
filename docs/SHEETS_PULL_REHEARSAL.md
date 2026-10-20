# Service-account pull: draft and rehearsal gate

The Owner's 20 October 17:49 decision restores service-account pull. The Apps Script branch is parked. The key already exists and remains exclusively with the Owner. This document does not ask for the key, its email, a sheet ID, or a real file.

## What this draft does

The implementation under `scripts/sheet-sync/` uses injected fake token and Sheets endpoints. There is no default network transport, credential-file loader, cron installation, database connection or deployed function.

| Module | Responsibility |
| --- | --- |
| `google-auth.mjs` | Synthetic service-account assertion, token exchange, cache, timeout and cancellation |
| `sheets-reader.mjs` | Fixed source registry and five-column projection, bounded response validation, reread consistency check |
| `pull-worker.mjs` | Multiple sources, one recovery model per source, scheduled/manual refresh and kill switches |
| `admin-refresh.mjs` | Signed server request, trusted active-admin authentication, organization check, replay and rate limits |
| `synthetic-sync.mjs` | Existing last-good snapshot, held deletion, rollback and quarantine model |

The synthetic source has only `classCode`, `courseCode`, `roomCode`, `day`, `time`. Codes must start with `SYN-`; no pupil names, contacts, payments, notes or links are read. Source configuration is server-owned. A request cannot choose a file, range or field list.

Google's service-account protocol signs an assertion and exchanges it for a token. This draft tests that protocol with an ephemeral key generated in test memory and a deliberately invalid synthetic issuer. Production should use a reviewed official auth library rather than adapting this fixture into a general credential loader. Only the Sheets read-only scope is intended; no impersonation or domain-wide delegation. See [Google's service-account guide](https://developers.google.com/identity/protocols/oauth2/service-account).

The reader models `spreadsheets.values.get` with row-major data and formula rendering, so formulas cannot quietly become accepted synthetic strings. It reads only the configured `SyntheticMirror!A:E` projection. The response is bounded to 1 MiB and 1,000 data rows. A production HTTP adapter must enforce the size limit while streaming, before buffering. See [Google's values.get reference](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get).

## Schedule and manual refresh

The worker's global switch and each source switch start off. A successful source check is due again after 60 seconds; failures wait 300 seconds. The admin action uses the same source lock and timing limit, rather than creating a second reader. A kill during token acquisition or reading prevents late publication. Rolling back a source pauses it.

“Refresh now” must travel through an authenticated application server. Its trusted authentication adapter verifies the current session, named active admin and organization membership before allowing source access. A caller-supplied `role` value is not authentication. The browser never receives a Google key or the internal signing secret.

The signed body is `{"action":"refresh","sourceId":"synthetic-..."}`. The server signs the exact body, timestamp and nonce; replay and stale requests fail. Production needs a shared durable replay store, source lease and organization-scoped source registry. The current tests do not create a live admin button or route.

## Consistency and storage limits

Two matching full-range reads detect a change observed between them. They do **not** prove an atomic Google snapshot: an edit may happen before, during or after either read. The local content revision is a worker sequence number, not a revision supplied by Google. Before real-data rehearsal, agree a complete-read contract, such as an Owner-maintained immutable exported generation with a verified marker. Do not silently describe the current reread as transactional.

All snapshots, source sequences, leases and replay state are in memory. A restart loses them. The existing model demonstrates 30-day retention but does not provide a durable 30-day backup. Quarantine contains only validated synthetic rows; this is not production storage for rejected private payloads.

The synthetic 50% deletion threshold and rolling 24-hour baseline require a production policy decision. Failed and held reads preserve the published last-good copy. A held candidate requires review of that exact run; rollback changes the pointer and pauses the source. Neither operation creates or updates operational classes, sessions, pay, logins or family links.

## Owner rehearsal sequence

There is no runnable real-data rehearsal command in this draft.

1. **Relief reviews the synthetic implementation.** Verify fake token expiry/revocation, role and organization denials, quotas, replay, partial/changed reads, kill races, held deletions and rollback. No real key is needed.
2. **Finish the local persistent implementation.** Relief gates organization isolation, durable snapshot publication, shared leases/replay, bounded storage and the full rule-40j behavior. Approve the field mapping and complete-read contract.
3. **Owner prepares access privately.** The Owner retains the key, approves restricted source files and read-only sharing, and chooses the precise fields. Do not paste configuration into agent chat, logs or review packs. No Supabase secrets or hosted setup are authorized at this stage.
4. **Owner explicitly opens the real-data window.** Specify the local database, approved files and scope. Use a reviewed configuration path outside source control and agent-readable outputs. Agents do not inspect real rows or source responses.
5. **Run a bounded rehearsal while present.** Start with switches off, verify the last-good backup and stop control, enable only the approved source, refresh once, and reconcile the permitted result privately. Exercise stop and rollback with the reviewed procedure. Do not enable unattended scheduling merely because one refresh succeeded.
6. **Close and record the window.** Disable the worker, remove temporary access as agreed, preserve or purge rehearsal data according to the adopted rules, and record only approved aggregate outcomes. Production remains a separate rule-34/Owner gate.

## Review access

The combined isolated suite passes **77/77**: 13 profiler, 23 existing recovery, 10 auth, 9 reader, 6 worker, 11 admin-refresh and 5 integration tests. These are synthetic checks, not rule-40j acceptance of a persistent system.

This draft has no live URL or working student, parent, teacher or admin flows. Its tests are local synthetic units. Relief's existing demo server is separate and is not evidence that this draft is integrated.
