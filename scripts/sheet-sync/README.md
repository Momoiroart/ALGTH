# Local sheet-sync preparation

Approved synthetic scope, 20 October 2026. These tools do not connect to Google, use credentials, start a server, touch Supabase or write operational records.

## Owner-run profiler

`profile-sheet.mjs` profiles **one explicitly selected UTF-8 CSV file**. It does not enumerate Drive, list folders, inspect XLSX files, download files or follow spreadsheet links.

The Drive backup is confirmed real. For a real source, use only the approved private local location and procedure; never open it through an agent, paste rows into chat or put it in a fixture. Relief must independently review this profiler and its canaries before real-data use. Do not alter the retained original export.

From this directory, the Owner’s command (replace the placeholder privately):

```powershell
node .\profile-sheet.mjs --input "<Owner-selected private CSV path>"
```

Output contains total data rows, column count, one-based column indexes and filled counts. Per-column filled counts under five are suppressed. Empty counts and percentages are not printed, but when filled is exact, empty = total rows minus filled remains derivable; this is not a guarantee that every small aggregate is hidden. The row total is exact, including totals below five, as allowed by rule 23. Exact generic headers from a fixed allowlist may appear. All other headers become `column_N`, because even a header may contain a person’s name. No body value, filename, path, raw error, stack or exception cause is printed. Mapped failures include row/column indexes when available.

Limits: 16 MiB, 250,000 data records, 256 columns, 1 Mi characters per cell. Invalid UTF-8, broken quoting or inconsistent widths stop the profile. The parser supports quoted commas/newlines and doubled quotes. It reports broad lexical types only: numeric-like, boolean-like and text. It does not infer dates, identities, formulas or permitted mappings. The complete type partition is suppressed if any nonzero bin has fewer than five values, so subtraction cannot reveal a small bin. Fill percentages are deliberately omitted when they could reconstruct suppressed counts.

An unknown numbered header needs the Owner’s private mapping decision. This tool cannot decide which unknown columns are safe to import. No real input was used during development.

## Synthetic sync prototype

Run one offline refresh:

```powershell
node .\synthetic-sync.mjs --enable-synthetic --once
```

Optional foreground demonstration, stopped with Ctrl+C:

```powershell
node .\synthetic-sync.mjs --enable-synthetic --watch
```

`--watch` reads only the bundled invented `synthetic-sheet.json`; it waits 60 seconds after a successful poll and 300 seconds after a transient/quota failure. The model defaults off; the explicit CLI flag enables only this bundled offline demonstration. It is not installed as a service, background watcher or production scheduler. No such process is left running by this delivery.

The fixture contains only strict `SYN-CLASS-*`, `SYN-COURSE-*`, `SYN-ROOM-*` codes, weekday and time. Unknown fields and non-synthetic codes are rejected. There is no arbitrary input-path or network option. Do not replace it with real rows.

The model demonstrates:

- a default-off switch, cancellation of in-flight publication and one bounded read at a time;
- complete snapshots validated from an owned plain-data copy, accessor/proxy rejection, stable keys, duplicate detection and source revision checks;
- last-good data retained on failures; empty or large deletions held for explicit acceptance of the exact run;
- snapshot metadata and one-action pointer rollback within 30 days, without another source read; rollback pauses syncing, reconciles removed rows and records both pointer endpoints;
- separate attempt, successful-check and content-change timestamps, plus paused/fresh/stale/never states;
- 30-day removed-row retention, expiry and restoration when a key reappears;
- failed/held quarantine records containing only mapped codes, counts, times and row/column positions. Only previously validated invented rows survive in the synthetic inspection API; rejected values are discarded.

API: `setEnabled`, `poll`, `status`, `snapshot`, `history`, `rollback(snapshotId)`, `acceptHeld(runId)`, `runs`, `quarantine`, `inspectQuarantine`, `retained`. These are local model methods, **not authenticated endpoints**. A 50% removal threshold and rolling 24-hour baseline of recently seen keys are conservative synthetic examples, not adopted production policy. Both per-poll and cumulative disappearance are checked; accepting a specific held run resets the baseline. Identical held candidates reuse quarantine storage while retaining separate run records and occurrence counts. Run positions are one-based data rows and schema columns, with null when no location applies.

**Limits:** all state is in process memory, so exiting loses it. This is not a durable backup, Google integration or real-data rehearsal. There is no organization isolation, admin authorization, persistent storage, live UI, source authentication or distributed lease. Quarantine holds only validated synthetic rows; it is not a production failed-payload archive. Production diagnostic retention and storage limits must be specified before persistent implementation. The offline tests cannot pass rule 40j's full org/role gate. Relief must independently review this slice, and the integrated implementation needs a later gate before any real rehearsal. Native F4 is a design proposal, not a connected app.
## Reproducible synthetic checks

```powershell
node --test .\profile-sheet.test.mjs .\synthetic-sync.test.mjs
```

Tests use invented fixtures and a fake clock. Profiler canaries cover header/body/path leakage, malformed input and uncaught failures. Sync tests cover snapshot preservation, partial/invalid inputs, reordering, duplicate keys, expiry, reappearance, stale state, concurrency and late timed-out reads.

## Service-account pull draft

The Owner's 20 October 17:49 decision restores Sheets API pull; the Apps Script branch remains parked. [The rehearsal guide](../../docs/SHEETS_PULL_REHEARSAL.md) describes the current synthetic modules and the gates before an Owner-only local real-data rehearsal.

Auth, reader, worker and signed admin refresh have **mandatory injected fake transports** and no live CLI. Tests generate an ephemeral RSA key in memory; they never read an existing key, email, sheet ID or credential file. The reader accepts only synthetic source/file identifiers and exact five-column fixtures. Its matching rereads detect observed changes but cannot prove an atomic Google snapshot.

```powershell
node --test .\google-auth.test.mjs .\sheets-reader.test.mjs .\pull-worker.test.mjs .\admin-refresh.test.mjs .\pull-integration.test.mjs
```

The worker has separate recovery instances for up to five sources. Both global and source switches default off. Scheduled and admin refresh calls share the same lock and rate limit. No real scheduler, authenticated application route, database storage, or deployed Edge Function is supplied. Persistent state, role/org gates, complete-read contract and real-data authorization remain separate requirements.

Related: [proposal](../../docs/LIVE_SHEETS_SYNC_PROPOSAL.md), [withdrawn draft notice](../../docs/RULE_40_LIVE_SYNC_DRAFT.md). Canonical master `docs/DATA_RULES.md` rule 40 is adopted. It permits no agent access to real rows and requires an independent synthetic gate before an Owner-run local rehearsal. The Owner holds all keys. This feature branch changes no policy.

### Profiler launch regression, 20 October

Relief reproduced an empty successful response when the script was launched through a directory junction. The entry guard compared the unresolved argv path with Node's resolved module URL, so the CLI body never ran. A regression test compares direct and junction invocation on the same invented CSV. Canonicalizing both paths fixes the guard. The first asynchronous realpath attempt failed the existing startup-crash canary because it yielded before installing error handlers; synchronous realpath preserves that protection. All 13 profiler tests pass on Windows. No real file was used, and ordinary module imports still do not execute the CLI.
