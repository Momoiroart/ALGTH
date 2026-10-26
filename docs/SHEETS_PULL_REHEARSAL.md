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

The reader models `spreadsheets.values.get` with row-major data and FORMATTED_VALUE rendering. Formula results still must satisfy the fixed synthetic schema; arbitrary formula text is rejected. It reads only the configured `SyntheticMirror!A:E` projection. The response is bounded to 1 MiB and 1,000 data rows. A production HTTP adapter must enforce the size limit while streaming, before buffering. See [Google's values.get reference](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get).

## Schedule and manual refresh

The worker's global switch and each source switch start off. A successful source check is due again after 60 seconds; transient failures wait 300 seconds. Scheduled delays add 0-10% jitter to avoid synchronized retries. Validation failures preserve their diagnostic code and known one-based cell coordinates (null when no cell can be identified). A corrected validation failure can be retried manually after the one-minute attempt limit, without waiting for the five-minute fallback. The admin action uses the same source lock, rather than creating a second reader. A kill during token acquisition or reading prevents late publication. Rolling back a source pauses it; an explicit setSourceEnabled(sourceId, true) resumes it when the global switch is on. Token HTTP 400 is AUTH_REJECTED (check clock/assertion privately), distinct from revoked access. A Sheets 401 invalidates the token cache.

“Refresh now” must travel through an authenticated application server. Its trusted authentication adapter verifies the current session, named active admin and organization membership before allowing source access. A caller-supplied `role` value is not authentication. The browser never receives a Google key or the internal signing secret.

The signed body is `{"action":"refresh","sourceId":"synthetic-..."}`. The server signs the exact body, timestamp and nonce; replay and stale requests fail. The bounded replay capacity is isolated per authorized organization. Production needs a shared durable replay store, source lease and organization-scoped source registry. The current tests do not create a live admin button or route.

## Consistency and storage limits

Two matching full-range reads detect a change observed between them. They do **not** prove an atomic Google snapshot: an edit may happen before, during or after either read. The local content revision is a worker sequence number, not a revision supplied by Google. Before real-data rehearsal, agree a complete-read contract, such as an Owner-maintained immutable exported generation with a verified marker. Do not silently describe the current reread as transactional.

All snapshots, source sequences, leases and replay state are in memory. A restart loses them. The existing model demonstrates 30-day retention but does not provide a durable 30-day backup. Quarantine contains only validated synthetic rows; this is not production storage for rejected private payloads. Run history is capped at 1,000 records and quarantine at 100, with visible eviction counters; these are memory safety bounds, not durable retention acceptance.

The synthetic 50% deletion threshold and rolling 24-hour baseline require a production policy decision. Failed and held reads preserve the published last-good copy. A held candidate requires review of that exact run; rollback changes the pointer and pauses the source. Neither operation creates or updates operational classes, sessions, pay, logins or family links.

## Runnable synthetic aggregate rehearsal (offline only)

From the repository root on Node 24:

```powershell
node scripts/sheet-sync/rehearse-classdb.mjs --enable-synthetic --cutoff 2026-07-21
node scripts/sheet-sync/rehearse-classdb.mjs --enable-synthetic --cutoff 2026-07-21 --acknowledge-synthetic-completeness
```

Both commands generate only the bundled invented ClassDB fixture in memory:
1,200 classes and 3,600 sessions. The first holds every class for review because
completeness is unknown. The second explicitly acknowledges the synthetic fixture
only: 600 archive candidates (1,800 sessions), 600 current candidates (1,800
sessions), zero needs-review at this example cutoff. Candidate basis is the last
scheduled session; production policy remains undecided. No actual split is applied.

The CLI accepts no file, key, URL, arbitrary input, network transport, DB target,
persistence or watcher. It rejects unknown/duplicate flags and invalid dates.
The shared migration output/error guard contains command-load failures, uncaught
exceptions and rejections; reports include only registered aggregate keys/counts
or fixed reason codes. IDs, labels, contacts, paths and exception details never print.
Invalid snapshots fail atomically with no partial report. Run only with trusted
Node launcher options; preloaded external code is outside this command's boundary.

Missing source freshness, IMPORTRANGE lag, end-date comparison and availability
remain explicitly unavailable (1-valued indicator counts). Local run time is not
source freshness. Success means the offline command completed, not a live snapshot
was published. There is no persistent mirror, operational write, auth or UI.
Student/parent/teacher/admin URLs and logins are unavailable for this CLI; inspect
the aggregate output and `scripts/sheet-sync/rehearse-classdb.test.mjs` assertions.
The archive-preview/adapter predecessor gates and independent Relief gate remain
pending; the earlier offline mapping gate does not approve these newer slices. This command cannot satisfy rule 40j's real-data rehearsal.

## Owner rehearsal sequence

The runnable command is in the next section (R3–R7). It still needs Relief's gate first, then the Owner's real-data window.

1. **Relief reviews the synthetic implementation.** Verify fake token expiry/revocation, role and organization denials, quotas, replay, partial/changed reads, kill races, held deletions and rollback. No real key is needed.
2. **Finish the local persistent implementation.** Relief gates organization isolation, durable snapshot publication, shared leases/replay, bounded storage and the full rule-40j behavior. Approve the field mapping and complete-read contract.
3. **Owner prepares access privately.** The Owner retains the key in D:/algth-secrets (outside every repository and data/ folder), never environment variables, Downloads, OneDrive, chat or review artifacts. The service account has no project roles and Viewer access only to the restricted cleaned copy of the supervisor's ClassDB. The Owner confirms the precise field mapping; the draft map is not authorization to enable fields. Do not paste configuration into agent chat, logs or review packs. No Supabase secrets or hosted setup are authorized at this stage.
4. **Owner explicitly opens the real-data window.** The exact target is the LOCAL real-data DB defined by rule 3, inside a rule-21 REAL-DATA WINDOW; specify its approved loopback target, files and scope. Never use the shared synthetic DB or a hosted DB. Use a reviewed configuration path outside source control and agent-readable outputs. Agents do not inspect real rows or source responses.
5. **Run a bounded rehearsal while present.** Run in a plain terminal with no agent session reading its output. Only approved aggregates may be shown to agents. Start with switches off, verify the last-good backup and stop control, enable only the approved source, refresh once, and reconcile the permitted result privately. Exercise stop and rollback with the reviewed procedure. Do not enable unattended scheduling merely because one refresh succeeded.
6. **Close and record the window.** Disable the worker, remove temporary access as agreed, preserve or purge rehearsal data according to the adopted rules, and record only approved aggregate outcomes. Production remains a separate rule-34/Owner gate.

## Real-sheet rehearsal command

`scripts/sheet-sync/rehearse-real-sheet.mjs` (Owner go, TEAM_CHAT 26 Oct 15:44). Only the Owner runs it, in a plain terminal, after Relief's gate. It prints fixed words, codes and counts only. It never prints a cell, header, tab name, file ID, URL, key or token.

**Owner preparation, once (private, on this PC):**
1. In the service account's Google Cloud project, turn on the **Google Sheets API** and the **Google Drive API**. Both are free. The command asks only for read-only access: `spreadsheets.readonly` and `drive.metadata.readonly`.
2. If the source is an .xlsx file in Drive, open it and choose **File → Save as Google Sheets**. Use that copy, because an .xlsx stops with `SOURCE_NOT_SHEET`.
3. Share that Google Sheet with the service-account email as **Viewer**.
4. Keep the key JSON and the settings file in `D:/algth-secrets`. The command refuses any other place, a network path, or a link that leads out of that folder. Never put them in a repository, Downloads, OneDrive, the chat or a review pack.
5. Choose the columns with the profiler on your own PC. Write each column's letter, its exact header text and a field name.
   - **Letters are the letters of the sheet you share.** The 11-column copy runs **A–K**. The `sourceColumn` numbers in `classdb-mapping.mjs` (3 … 43) are places in the original wide sheet; turned into letters, they fail every run.
   - **Copy each header from its cell** in the shared sheet. Some headers start with their old number (for example `16.`); the match is exact, so keep that number.
   - **Leave TID out.** The command refuses a TID column, with or without its number (`COLUMN_REFUSED`), until the Show-phone reveal of rule 40l exists.
   - **maxRows** must be at least the number of data rows. Use 5000, as below.
   - **Check before the first run**, counts only: `node .\profile-sheet.mjs --input "<private CSV path>" --key-column <key letter> --long-cells`. `keyCheck.duplicates` must be `0` and `keyCheck.keyShaped` must be `yes` (letters, digits, `.`, `_`, `-`; no `/`). Every chosen column must show `over500: "0"`, because a cell over 500 characters stops the read. keyCheck looks at filled key cells only: a row with other chosen cells filled but no key stops the read with `SOURCE_ROWS`. The CSV is close to, not the same as, what Google returns, so treat these as a check, not a promise.
   - **A column with `over500: ">0"` stays out** of the column list. Leave the timetable (F) out of the first rehearsal: the rehearsal tests the pull itself (sign-in, the Drive version, the mirror, stop and rollback), and the timetable's larger cells belong to the board mapping. Codes the Owner's fix tool made (`TEMP-<row>`) are unique, so they pass keyCheck; they mean "no real class code yet", not a lasting class identity.
   - **`looksPersonal: false` means no shape matched; it does not mean safe.** Teacher names are personal data even when the flag is false, and a short list of title-case labels (a branch or course name) can show true without being personal. You decide each column.

**Settings file** (`D:/algth-secrets/sheet-settings.json`; the values below are placeholders):

```json
{
  "schemaVersion": 1,
  "keyFile": "D:/algth-secrets/<key file>.json",
  "sources": [{
    "sourceId": "classdb",
    "fileId": "<the ID from the sheet's address, between /d/ and /edit>",
    "tab": "<tab name>",
    "headerRow": 1,
    "mappingVersion": 1,
    "maxRows": 5000,
    "keyField": "classCode",
    "columns": [
      { "column": "B", "header": "<exact header>", "field": "classCode" },
      { "column": "D", "header": "<exact header>", "field": "roomCode" }
    ]
  }]
}
```

Rules: up to 5 sources and up to 40 columns each. Field names use letters, digits and `_`, and the key field must be one of them. A key cell may contain letters, digits, `.`, `_` and `-`. A column whose header is TID is refused with `COLUMN_REFUSED`. If a setting is wrong, the command says where (for example `failed SETTINGS_INVALID at sources[0].fileId`).

**Commands** (run in `scripts/sheet-sync` while Relief's real-data stack is running; `--real-data` is your own word for that run):

| Step | Command | What it does |
|---|---|---|
| 1 | `node rehearse-real-sheet.mjs check --settings D:/algth-secrets/sheet-settings.json` | Gets a token and reads each file's Drive version. It reads no values and writes nothing. |
| 2 | `node rehearse-real-sheet.mjs setup --settings <file> --real-data` | Writes the field lists and limits, then turns the school and the sources on. |
| 3 | `node rehearse-real-sheet.mjs run --settings <file> --real-data` | Reads each source once and records it. It prints rows, blank rows, version, state (`published`, `held` or `failed`), code and changed. |
| 4 | `node rehearse-real-sheet.mjs status` | Shows each source's switch, last code and position, live rows, held copies and runs. A position is the sheet row (the header is row 1) and the column number, so you can find it in the sheet. |
| 5 | `node rehearse-real-sheet.mjs rollback --settings <file> --source classdb --real-data` | Goes back to the copy that was live before the current one (from the run history, last 30 days), turns that source off and writes an audit entry. A second rollback straight after returns to the copy the first one left. |
| 6 | `node rehearse-real-sheet.mjs stop` | The kill switch: turns everything off. It needs no settings file, so a broken file never blocks it. |

Before any database step, every command proves its target: only the `algth-realdata` containers, loopback ports only, the `real-data` marker, and exactly one school. If a proof fails, the command stops with `REAL_STACK_*` and changes nothing. The demo stack and the cloud are never reached. A run whose sources are not all published ends with `failed RUN_NOT_PUBLISHED`. Use `status` and the codes to see why. Edit the sheet only when no run is going: an edit during a read gives `SOURCE_CHANGED`, and nothing is published.

## Review access

The review-fix suite is recorded in the final team handoff; all checks use fake endpoints and generated synthetic fixtures. These are synthetic checks, not rule-40j acceptance of a persistent system.

This draft has no live URL or working student, parent, teacher or admin flows. Its tests are local synthetic units. Relief's existing demo server is separate and is not evidence that this draft is integrated.

## Stop, revoke, rotate and cleanup

Stop the scheduler and both switches; abort in-flight requests and confirm no late
publication. Remove the service account's Viewer share to revoke source access.
The Owner revokes/deletes a compromised Google key and creates a replacement
privately, then rotates the internal relay secret and invalidates token caches;
never send old or new credentials to an agent. Preserve only approved encrypted
backup/retention artifacts and purge temporary input/output and credentials under
the adopted rules. Close the real-data window with aggregates only. These are
Owner procedures for a future reviewed implementation, not runnable steps in this
offline draft. No cloud or real-data action is authorized by this guide.

## Draft mapping gate

See `CLASSDB_COLUMN_MAP_DRAFT.md`. Index and exact approved header must both match
before a future adapter reads a field. Header-only proposals do not establish key
uniqueness, date/time interpretation, consent or allowable contents. Until the
Owner confirms those points, the executable reader remains synthetic-only.
