# Local sheet-sync preparation

Approved synthetic scope, 20 October 2026. These tools do not connect to Google, use credentials, start a server, touch Supabase or write operational records.

## Restricted ClassDB synthetic mapping

`classdb-fixture.mjs` generates 1,200 invented class rows, 120 teacher labels,
18 rooms, six courses and a single lesson-test student reference. Dates include
2022 history and 2026 sessions. It does not create users or load the application.
Contact cells are non-dialable `TEST-CONTACT-*` placeholders.

`classdb-mapping.mjs` accepts JSON text containing that synthetic envelope and
the exact 11-column projection, in source-position order:
3, 6, 7, 8, 9, 16, 18, 20, 21, 23, 43. It does not change the existing
five-column pull reader or connect to any source.

Start dates use `17sep22`; timetable headings use `รอบที่ N (course)` and
numbered lines such as `1. Sat 24-Oct26 9.00-10.30`. The parser validates real
dates, weekday agreement, increasing dates and numbering, matching course
labels, and durations from 30 through 240 minutes. Dates remain local calendar
strings rather than timezone-dependent timestamps. Two-digit years mean 20YY.

One invalid row holds the entire result: no partial records are returned.
Empty input is also held. Diagnostics contain codes and one-based row,
projection column, original source column and timetable-line coordinates;
headers occupy row 1. Diagnostics never echo a rejected value. Successful
records contain the synthetic labels needed by the future demo.

Room codes must be `SY`, `PK`, `EK` or `Z` plus a number from 1 to 99 (the
fixture uses SY1-3, PK1-4, EK1-3 and Z1-8). Anything else, including a branch
label swapped into the room column, holds the result with `ROOM_CODE` at
projection column 7 / source column 18.

`compareWithAcceptedClassDb(mapped, acceptedClassIds)` is the rule 40h check
for a future live reader: the mapper is stateless, so the caller passes the
class IDs of the last accepted snapshot. Losing 50% or more of them returns
`hold: 'LARGE_DELETION_REQUIRES_CONFIRMATION'` and `publish: false`, with
counts only and no IDs. The first snapshot (no accepted IDs) may publish; an
unpublishable mapping never does; a malformed accepted list fails closed as
`ACCEPTED_SNAPSHOT`. The 50% threshold matches the synthetic-sync example and
is not adopted production policy; the rolling 24-hour baseline stays in
`synthetic-sync.mjs`. No live ClassDB reader exists yet.

```powershell
node --test --test-isolation=none .\classdb-fixture.test.mjs .\classdb-mapping.test.mjs
```

The full fixture maps to 1,200 classes and 3,600 sessions. A separate malformed
fixture exercises rejection without real data. No live adapter, archive-cutoff
decision, persistent state, UI, auth, account creation or operational write is
included. This is a fixture/parser handoff for Relief, not a real-data gate.

## Synthetic board input candidates (offline only)

`classdb-board-input.mjs` exports `createSyntheticBoardInput(json, options)`. Reuse
`createClassDbFixture` from `classdb-fixture.mjs` (there is no
`generateSyntheticClassDb` export), serialize in memory, and pass the same explicit
`cutoffDate` and `completeTimetableClassIds` options as the archive preview. No
source files, account objects, network, persistence or database are involved.

It reuses `mapSyntheticClassDb` and `previewSyntheticClassDbArchive`; it does not
reimplement timetable parsing, calendar grouping, conflict or availability logic.
Each of `currentCandidate`, `archiveCandidate`, and `needsReview` has class/meeting
counts and an `input` containing allowlisted `classes`, `sessions`, `rooms`, and
`profiles` arrays. All meetings of a candidate class remain together, even those
before the cutoff. Counts reconcile across all groups; held records are not lost.
Invalid snapshots expose no groups and unknown (`null`) meeting totals, because
the atomic mapper cannot safely enumerate their meetings. A rejected preview on
an otherwise valid snapshot reports all validated counts as held.

IDs are synthetic strings, not operational UUIDs: class codes stay intact; room
(branch + room), teacher label and session (class + round + number + date) keys
are deterministically SHA-256 hashed. Editing the date changes that meeting ID;
reordering rows or changing the cutoff does not. Display labels are readable
`Synthetic Teacher 001`, `Synthetic Room 001`, and `Synthetic Branch 001` ordinals
from globally sorted unique entity keys, consistent across all candidate groups
and input reordering. Adding/removing entities can renumber labels; join IDs stay
stable. Labels never echo source text. No contacts (including TEST-CONTACT placeholders),
student references, pupil counts, course labels or `adminContactsByClassId` escape.
Only the explicit synthetic class statuses Active/Finished/Archived are retained
as `sourceStatus`; other statuses hold the entire adapter result without echoing
raw values. The mapper and preview themselves remain unchanged.

Compatibility inspected at dependency `dc1ee54f`:
- `denseDayModel.ts` / `DenseDayInput` joins string IDs and reads the four arrays,
  `selectedDate`, and optional locale. Callers would add an explicit selected date
  and locale; this adapter deliberately does not choose a day or filter meetings.
- `dayLanesModel.ts` / `buildSafeDay` projects safe administrative labels; no pupil
  fields enter its display/search projection. It does not require UUID IDs when
  explicit codes and names are provided. These generated IDs need no fake UUIDs.
- `admin-v2/roomBoardModel.ts` uses `starts_at`/`ends_at` and treats **only** session
  status `scheduled` as conflict context; timestamps here retain `+07:00`.
- `CalendarTab.tsx`, `admin-v2/RoomBoard.tsx` and `AdminPeriodBoard.tsx` consume these
  arrays but also need application auth/data/action props. This is NOT those props.
- `admin-v2/periodBoardModel.ts` requires explicit full-day coverage and a false
  unavailable flag before displaying available days. The adapter always returns
  `periodOptions: { unavailable: true }`, no coverage, and `availability: 'unknown'`.

**Deliberate integration limit:** ClassDB class status is not session status. No
`scheduled`, `cancelled` or completed session value is invented. Candidate sessions
have no `status`; the existing board therefore cannot calculate meaningful live
workload/conflicts from them. No `allSessions`, teacher-switch recommendation,
sharing/overlap permission, free capacity or complete board-read claim is supplied.
Completeness acknowledgment permits candidate classification only, not availability.
A future application adapter must supply verified session semantics and coverage,
keep unresolved/archive groups separate, and gate day rendering with the existing
unavailable mechanism. This script alone is not a runnable visible demo or a full
`CalendarTab` integration. No shared types or UI changes are needed for this bounded
candidate preparation; application wiring remains separately gated.

```powershell
node --test --test-isolation=none scripts/sheet-sync/classdb-board-input.test.mjs
node --test --test-isolation=none scripts/sheet-sync/*.test.mjs
```

No live URL or role login is available for this pure-function adapter. Student,
parent, teacher and admin flows are unavailable/unverified. Inspect the assertions
and allowlisted candidate output, not application behavior. Relief retains the
browser, database and review-deck gates; integrate scripts only, not branch ancestry.

## Aggregate-only ClassDB rehearsal CLI

From the repository root, using the project's Node 24 runtime:

```powershell
node scripts/sheet-sync/rehearse-classdb.mjs --enable-synthetic --cutoff 2026-07-21
node scripts/sheet-sync/rehearse-classdb.mjs --enable-synthetic --cutoff 2026-07-21 --acknowledge-synthetic-completeness
node --test --test-isolation=none scripts/sheet-sync/rehearse-classdb.test.mjs
```

This one-shot command generates the bundled 1,200-class / 3,600-session fixture in
memory. It accepts only the shown flags, each once; the synthetic enable flag and
valid explicit cutoff are mandatory. Unknown flags, positional values, duplicate
flags and invalid dates fail with `error usage`. No input/file/key/URL, transport,
DB, persistence or watch option exists. Ordinary imports do not run the command.
Node's own launcher/preload options are outside the CLI trust boundary; do not
run with untrusted NODE_OPTIONS or loaders.

Without the acknowledgment, all 1,200 classes / 3,600 sessions remain needs-review.
With it, this example cutoff yields 600 archive candidates / 1,800 sessions and
600 current candidates / 1,800 sessions, with zero needs-review. This is an explicit
acknowledgment of generated fixture completeness, not source completeness evidence.
Other cutoffs can produce different partitions or held snapshots; fixture dates
are limited to the mapper's 20YY range. No production split or policy is selected.

Only registered aggregate keys/counts and fixed error codes print. Invalid snapshots
emit no partial report. The existing migration `runMain` guard is installed before
dynamic loading; `Counts` validates output before printing. IDs, labels, contacts,
student references, paths, messages, stacks and causes never enter reports.
`source_freshness_unavailable`, `importrange_lag_unavailable`,
`availability_unavailable`, `end_date_comparison_unavailable`, and
`production_basis_undecided` are **1-valued unavailable/undecided indicators**, not
measurements. There is no local-time-as-freshness substitution. `operational_writes`
is zero. Success ends with `ok` (exit 0); failure is a fixed error (exit 1).

No live URL or role login exists for this CLI: student, parent, teacher and admin
flows are unavailable/unverified. Inspect aggregate reconciliation and the unit
canaries, not a calendar screen. This is not the Owner's real-data rehearsal or a
visible demo; archive-preview/adapter gates and Relief review remain required.

## Owner-run profiler

`profile-sheet.mjs` profiles **one explicitly selected UTF-8 CSV file**. It does not enumerate Drive, list folders, inspect XLSX files, download files or follow spreadsheet links.

The Drive backup is confirmed real. For a real source, use only the approved private local location and procedure; never open it through an agent, paste rows into chat or put it in a fixture. Relief must independently review this profiler and its canaries before real-data use. Do not alter the retained original export.

From this directory, the Owner’s command (replace the placeholder privately):

```powershell
node .\profile-sheet.mjs --input "<Owner-selected private CSV path>"
```

Optional checks before a real-sheet rehearsal (counts only, never suppressed because they say 0/>0 or yes/no): `--key-column <letter>` adds `keyCheck` (duplicates among the filled key cells `0`/`>0`, and `keyShaped` `yes`/`no` by the R6 reader's key rule); `--long-cells` adds `over500` (`0`/`>0`) to each column, because the reader stops on a cell over 500 characters. `--shapes` may be combined with them.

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

API: `setEnabled`, `poll`, `status`, `snapshot`, `history`, `rollback(snapshotId)`, `acceptHeld(runId)`, `runs`, `quarantine`, `inspectQuarantine`, `retained`. These are local model methods, **not authenticated endpoints**. A 50% removal threshold and rolling 24-hour baseline of recently seen keys are conservative synthetic examples, not adopted production policy. Both per-poll and cumulative disappearance are checked; accepting a specific held run resets the baseline. Identical held candidates reuse quarantine storage while retaining separate run records and occurrence counts. The `maxQuarantine` cap evicts only diagnostic or already accepted entries, oldest first; an unaccepted held candidate is never evicted (rule 40i), so holds alone may exceed the cap and `quarantineCount` shows it. Run positions are one-based data rows and schema columns, with null when no location applies.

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
node --test .\google-auth.test.mjs .\sheets-reader.test.mjs .\pull-worker.test.mjs .\admin-refresh.test.mjs .\pull-integration.test.mjs .\fetch-transport.test.mjs .\mirror-bridge.test.mjs
```

`fetch-transport.mjs` is the HTTP adapter the rehearsal guide asks for: https to `sheets.googleapis.com` and `oauth2.googleapis.com` only, redirects always refused, a timeout (10 s by default), and the byte cap enforced while the body streams (1 MiB for the reader, 16 KiB for a token). `readerTransport` and `authTransport` fit it to the two existing call shapes. Its tests use a fake `fetch` only. `mirror-bridge.mjs` `recordRead` turns one read, or one failed read, into one `ingest_sheet_snapshot` call (migration `20261024150000_sheet_mirror.sql`) through an injected rpc, codes and positions only. Every row position, from the reader or from the database, is the sheet row (header = row 1): migration `20261026170000_sheet_row_numbers.sql` adds the reader's list of sheet rows to the ingest call, so blank rows the reader skips do not shift the numbers (O51a). The big-deletion hold stays at half of the live copy. The synthetic reader's revision counter lives in memory; the real-sheet command below uses the Drive file version instead, which survives restarts.

## Real-sheet rehearsal command (R3–R7, Owner go 26 Oct 15:44)

`rehearse-real-sheet.mjs` is the Owner-run command for one read of the real sheet into the mirror of the private real-data stack. Agents never run `setup`, `run` or `rollback`, and never read its settings, key or output rows. The full Owner steps are in [the rehearsal guide](../../docs/SHEETS_PULL_REHEARSAL.md#real-sheet-rehearsal-command).

- `drive-version.mjs` (R3): the Drive file `version` is the revision. It is read before and after the values; a difference stops the read with `SOURCE_CHANGED`. A non-Google-Sheets file (an uploaded .xlsx) is `SOURCE_NOT_SHEET`.
- `official-auth.mjs` (R4): the token from google-auth-library's JWT client, scopes `spreadsheets.readonly` and `drive.metadata.readonly`, codes only.
- `private-settings.mjs` (R5): the settings and key files must be absolute local paths whose real place (after every link and junction) is inside `D:\algth-secrets` (whole folder names, any letter case) and not in a git folder. A network (UNC) path is refused. Errors name the place (`sources[0].fileId`), never the value.
- `column-reader.mjs` (R6): one `values:batchGet` of the header row plus each approved column. Every header must match exactly, keys must be unique, cells must be text up to 500 characters, and a row must fit the mirror's 32 KiB row limit; a failure names the sheet row (and column for a cell). Trailing rows of spaces only are blank and do not count against `maxRows`. An HTTP 400 (a bad tab or range) is `SOURCE_RANGE` and is not retried.
- `real-mirror-db.mjs` (R7): psql as postgres inside `supabase_db_algth-realdata`, so no Supabase key is needed. Before anything it proves loopback-only ports, the `real-data` marker and one school. Rows go in on stdin only. Setup, stop and rollback each run as one transaction (`-1 -f -`). Rollback takes its target from the run history: the copy that was live before the current one. A rollback straight after a rollback returns to the copy the first one left.

```powershell
pnpm install --frozen-lockfile   # once, in scripts/sheet-sync: google-auth-library 11.2.0 only
node --test --test-isolation=none .\column-reader.test.mjs .\official-auth.test.mjs .\private-settings.test.mjs .\real-mirror-db.test.mjs .\rehearse-real-sheet.test.mjs .\fetch-transport.test.mjs
```

The tests use fakes for Google, Docker and the file system, plus one load check of the installed library. Not covered here: the real Google answer, the real database, and the SQL itself (Relief's pgTAP and real-stack gate). Shortcuts: a stop or timeout during a token request only stops waiting (the library call cannot be cancelled); a held copy cannot be accepted from this command; the guard refuses (fails closed) if any real-data container reports no port map.

The worker has separate recovery instances for up to five sources. Both global and source switches default off. Scheduled and admin refresh calls share the same lock and rate limit. No real scheduler, authenticated application route, database storage, or deployed Edge Function is supplied. Persistent state, role/org gates, complete-read contract and real-data authorization remain separate requirements.

Related: [proposal](../../docs/LIVE_SHEETS_SYNC_PROPOSAL.md), [withdrawn draft notice](../../docs/RULE_40_LIVE_SYNC_DRAFT.md). Canonical master `docs/DATA_RULES.md` rule 40 is adopted. It permits no agent access to real rows and requires an independent synthetic gate before an Owner-run local rehearsal. The Owner holds all keys. This feature branch changes no policy.

### Profiler launch regression, 20 October

Relief reproduced an empty successful response when the script was launched through a directory junction. The entry guard compared the unresolved argv path with Node's resolved module URL, so the CLI body never ran. A regression test compares direct and junction invocation on the same invented CSV. Canonicalizing both paths fixes the guard. The first asynchronous realpath attempt failed the existing startup-crash canary because it yielded before installing error handlers; synchronous realpath preserves that protection. All 13 profiler tests pass on Windows. No real file was used, and ordinary module imports still do not execute the CLI.


## ClassDB synthetic mapping review corrections (21 October)

`createClassDbFixture({count:1200, cutoffDate:'2026-07-21'})` produces Active,
Finished and Archived examples, including finished schedules on both sides of the
supplied cutoff. Status labels are invented source data, not a production classification.
`mapSyntheticClassDb(JSON.stringify(fixture), {cutoffDate:'2026-07-21'})` reports
`archiveCutoff` with `basis: CUTOFF_BASIS_UNDECIDED` and `splitApplied:false`.
The mapper option validates a boundary only: **no records are partitioned or discarded**.
Default mapper boundary is null. The separate synthetic candidate preview below does
not settle the production basis or apply a split.
The example date is deterministic fixture input, not a rolling production calculation.

### Synthetic archive candidates (no production split)

`previewSyntheticClassDbArchive(JSON.stringify(fixture), {cutoffDate:'2026-07-21',
completeTimetableClassIds:['SYN-CLASS-000001']})` is an explicit offline preview.
It reuses the mapper's validated dates and returns only candidate groups of class IDs
and counts, never records, source labels or contacts. The existing mapper is unchanged.

The recommended candidate basis is the last scheduled session **when the timetable is
complete**. Parsing successfully does not prove that a series is complete: a truncated
but valid schedule is indistinguishable here. `completeTimetableClassIds` is a per-class
caller acknowledgment for synthetic exercises only, not independently verified evidence.
Without that acknowledgment, the class is `needsReview`. Unknown or duplicate acknowledgment
IDs reject the preview. A course-heading warning also requires review.

Supply a validated, explicit cutoff for the approved last-three-months-plus-future window;
this function computes neither a rolling boundary nor month-end arithmetic. Last session
strictly before the cutoff proposes `archiveCandidate` for Finished/Archived source status.
On/after the cutoff, including future sessions, proposes `currentCandidate` for Active/Finished.
Old Active, on/after-cutoff Archived, and unknown statuses require review. Finished means
completed teaching, not automatically outside the retention window. Statuses are never rewritten.
These exact status spellings are synthetic examples, not a production status normalization policy.

Missing/malformed/conflicting dates reject the entire mapped snapshot and return `groups:null`;
no partial candidate preview escapes. Missing or invalid cutoff also returns no groups.
Missing completeness evidence in an otherwise valid snapshot returns IDs under `needsReview`.
The source has **no endDate column**: `endDateComparison` explicitly reports unavailable,
with no invented end date or comparison. `archiveCutoff.basis` stays
`CUTOFF_BASIS_UNDECIDED` and `splitApplied:false`, even when candidates are shown.
Production completeness evidence, status handling, actual cutoff and final basis remain gated.
No live URL or role login exists for this pure-function preview; all application role flows
are unavailable/unverified here. Inspect the Node assertions and ID-only output, not a UI.

TID is excluded from ordinary `records`. `adminContactsByClassId` is a separate
admin-only map: **Show phone + audit only**. Do not serialize it into board payloads,
ordinary exports or logs. These offline functions have no authenticated route; a
future caller must enforce admin authorization and audited reveal before serving it.
Only non-dialable TEST-CONTACT placeholders are accepted. A failed snapshot returns
neither records nor contacts. Coordinate-only course-heading mismatches are needs-check
warnings pending an authorized rehearsal; column21 remains the record label.
Timetable months require title casing, for example Oct rather than OCT.

`publishable` means the stateless synthetic parser found no structural error. It is
not permission to replace a live snapshot. A future live reader must compare against
the last accepted snapshot and enforce rule40h deletion holds before publication.

Regression reproduction found contacts on ordinary records, only Active statuses,
and accepted uppercase months. Focused tests now cover each defect, atomic contact
discard, cutoff non-partitioning and warning-only label mismatch.

```powershell
node --test --test-isolation=none scripts/sheet-sync/classdb-fixture.test.mjs scripts/sheet-sync/classdb-mapping.test.mjs
```
