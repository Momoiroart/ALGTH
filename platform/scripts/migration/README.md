# Migration tools

Counts-only tooling for the move off the old system (MIGRATION_PLAN r2 sections 7.7-7.8; DATA_RULES rules 23-25). Everything here is synthetic-tested. No real file is opened by tests, and nothing here contacts a database.

## R3 toolkit

- `handler.ts` · `runMain(main)`: the one top-level handler every script that reads real data runs under. From the call on, console output and process warnings are dropped and counted. A stdout or stderr write that is not made wholly of safe lines is dropped and counted. An uncaught exception or unhandled rejection stops the process at once. A failure prints only `error <code> [sqlstate X] [row n] [column n]`: never a message, stack, cause, Postgres DETAIL or hint, or an API body. Output is synchronous; the process exits 0 (`ok`) or 1.
- `output.ts`: the only line shapes (`<key> <count>`, `ok`, the error line) and `Counts`. Keys are registered codes joined by dots. In a by-date breakdown, counts 1-4 print as `<5` (rule 23).
- `codes.ts`: the registry of every printable code. A code is never built from data.
- `errors.ts`: `MigrationError(code, {row, column})` and `mapError`. `mapError` maps SQLSTATE, PostgREST, Auth, Node system and parse errors to fixed codes. A database raise's exact fixed text maps through the caller's table (K21).
- `refs.ts`: `keyedRef('reg' | 'app', id, key)` gives the K11 refs `reg:<16 hex>` / `app:<16 hex>` (HMAC-SHA256 over kind NUL id after NFC, trim and upper-case). `parseRefKey` reads the 64-hex key file kept in `D:/algth-realdata`.
- `files.ts`:
  - `sha256File`;
  - `safeName` (folder and file names are fixed words, dates and counters);
  - `runName` (`YYYYMMDD-HHmm-NN`, Bangkok);
  - `checkOutputRoot` and `openRunFolder`. These check real paths, so links are resolved. Real inputs write only under `D:/algth-realdata`, synthetic runs never write there, and nothing is written inside the repository.

An entry imports only the handler statically and loads its work inside `main`, so a failure while loading is mapped too:

```ts
import { runMain } from './handler.ts';
await runMain(async io => {
  const { project } = await import('./project.ts');
  await project(io, process.argv.slice(2));
});
```

## Tests

```powershell
cd platform
npx vitest run scripts/migration
```

- `toolkit.test.ts` covers the unit behaviour.
- `canary.test.ts` runs 26 scenarios, each in its own process through `testing/canary-harness.ts`, with a fresh Thai and Latin marker in every channel. The channels are thrown messages, causes, DB DETAIL and hints, Auth codes, file paths, console, raw writes, warnings, rejections, uncaught exceptions, module load, unsafe keys and names. No trace of the marker may reach stdout, stderr or a file or folder name, and every printed line must be safe.
- Mutation check, 29 Sep: the canary failed for each of four handler breaks (console kept, write guard removed, default warning printer kept, fatal printing the error text).

## R4 projection and workbook (`project`)

```powershell
node scripts/migration/cli.ts project --classdb <csv> --registrations <csv> --applications <csv> --feedback <csv> `
  --key D:/algth-realdata/keys/ref-key.txt --root D:/algth-realdata --go-live 2026-10-06 --as-of <export date> `
  [--drift-from 2026-08-01] [--previous D:/algth-realdata/migration/<earlier run>]
```

- Reads the four exports: strict UTF-8, the strict CSV parser, and a layout check (widths 54/50/65/51; non-personal headers by index) that stops on a change with the position only. Only the allow-listed columns in `project.ts` (C, R, A, F) are read. Teaching Feedback reads the submission time, class label and class date and time only (rule 11).
- Writes `<root>/migration/<YYYYMMDD-HHmm-NN>/`: `workbook/01-running-classes.csv` ... `09-roster.csv` (tabs.ts), `load-plan.json` (minimized, keyed by row ID, a hash per row) and `manifest.json` (SHA-256, size and record count per file, options, counts). It prints counts and problem codes only.
- Running suggestion (7.7): not ended at go-live, and a uniquely linked report in the 3 weeks before `--as-of`, or a start within 4 weeks before go-live or later, and no closed hint. Candidates shown: a report in the last 6 weeks or a start from `--drift-from`. The decision is pre-filled from the suggestion; the admin confirms.
- Codes: a code on more than two rows is a placeholder, on two a duplicate. Those, and missing codes, go to `02-codes` with content IDs; unique codes key `cls:<code>`, and an odd shape is flagged `code_shape`.
- Schedule: weekdays (English or Thai), time range with the start-time column as fallback, `weekday_derived`, `multi_day`, `pattern_missing`, `unusual_duration` (not 60/90/120/180), and `end_date_suspect` (the end date is then treated as open). `slot_drift`: 3+ reports since `--drift-from` and most off the recorded weekday or start (30 minutes); the most common reported slot and its share are suggested.
- Teachers: phone to application in memory only. The workbook and plan hold the keyed ref, email (Gmail, else the second email) and label; problems are `teacher_unmatched`, `teacher_multiple_applications` and `teacher_no_login_email`.
- Pupils: `reg:` keyed refs, and the display name from the child-name field (bracketed nickname, else one word, else the first given name, which is flagged `name_review`), never a surname. Problems are `pupil_unregistered` and `pupil_duplicate_registration`.
- Rooms, branches and courses: one row per normalized source label. The admin types canonical names (no links, IDs or passcodes); pay level and kind are suggested. Rows without a decision are `room_unmapped`, `branch_unmapped` or `course_unmapped`.
- Clashes: weekly teacher and room overlaps among suggested classes, within their own date ranges from go-live.
- `--previous` (the Sunday diff): each row is `new`, `changed` or `same` against the earlier run's plan hashes, and the decisions read back from its workbook are carried for unchanged rows.
- `workbook.ts` writes each tab as UTF-8 CSV with a BOM and CRLF, with every cell through the formula guard (`toCSV`, now in `apps/web/src/features/operations/csv.ts` so plain Node can load it; `domain.ts` re-exports it). It never overwrites a file. `readDecisions` reads back only the decision columns, by row ID. It requires the BOM that Excel's "CSV UTF-8" writes, and strict UTF-8, the same header and unique row IDs; each value is validated, so a Windows-874 save or a changed layout is refused with its position only.
- For the admin: type times as `17:30`, not `17.30` (Excel turns `17.30` into `17.3`, which is refused), and save each tab with File > Save As > "CSV UTF-8".
- Decision columns (read back by `apply` only, validated in workbook.ts):
  - running: run/skip;
  - codes: run/skip plus `code_fix`;
  - teachers: load/skip;
  - rooms: `room` and shared yes/no;
  - branches: `branch`;
  - courses: `course`, `pay_level` and `kind`;
  - schedule: `days_fix`, `start_fix`, `minutes_fix` and `end_date` keep/clear;
  - roster: load/skip plus `nickname` (the one typed value: a single word, 1-40 characters).

Tests:
- `project.test.ts` runs the rules on a synthetic four-file fixture. It also checks that no phone, status text, surname, contact, raw ID or other non-allowed column reaches any tab or the plan.
- `parse.test.ts` (32) and `workbook.test.ts` (23) cover the field parsers and the workbook writer and reader.
- `project-canary.test.ts` runs the real CLI in a child process with cx markers in every non-allowed column. Nothing reaches the output or names, no cx marker, phone or raw ID reaches any written file, allowed fields do appear, and the plan has only its allow-listed keys. A non-UTF-8 file and a changed header are refused before anything is written.

- Mutation check, 29 Sep: the R4 tests failed when the status text was written into the running tab (3 failures) and when a teacher phone was written into the load plan (2 failures).

## R8 apply, verify and undo

```powershell
node scripts/migration/cli.ts apply --run <run folder> --step teachers|rooms|classes|pupils|sessions|close --target real-data [--window RD1] [--closure-days <file>]
node scripts/migration/cli.ts verify --run <run folder> --target real-data [--registrations <csv>]
node scripts/migration/cli.ts undo --run <run folder> --target real-data
```

- Targets (DATA_RULES rule 9):
  - A run folder under `D:/algth-realdata` is real, and goes only to a target named in `D:/algth-realdata/targets.json`. That is the real-data DB on 127.0.0.1, or production at `https://<ref>.supabase.co`. The target must carry the matching `ops_settings.real_data_marker`, and for production the admin types the project ref first.
  - A synthetic run (tests, the R17 rehearsal) takes `--url` and `--anon-key`, and refuses any listed or marked target.
- Sign-in: the admin types their email and password at the prompt; the password is not echoed.
  - The session lives in memory only, is refreshed before the token expires, and is signed out at the end.
  - A real run needs an interactive terminal. The password never comes from a file, a pipe, an argument or an environment variable.
- HTTP goes only to the target, over node:http(s) with no connection reuse, so the process exits cleanly. Error bodies are read only to pick a code.
- Row checks: `apply` reads back only decision columns. Their row IDs must be the ones `project` wrote (`workbook_row_id`), and every class on the running tab needs run or skip (`decision_missing`).
- Steps (every one idempotent on the server; re-run a step to resume):
  - `teachers`: on the real-data DB (dry runs), logins through provision-teacher, with the cards dropped in memory; on production, links only (8.3). Then `import_link_teachers`.
  - `rooms`: the admin's canonical names, branch and sharing, through `import_rooms`.
  - `classes`: `classdb:<code>` classes with the name `<code> · <course> · <Day HH:MM>` from canonical values.
    - The schedule fixes, a cleared end date and code fixes apply.
    - A class whose teacher is not kept is skipped (D6).
  - `pupils`: E5 `bulk-people` in pages of 25.
    - The nickname decision wins over the display name.
    - A pupil joins from the class start, or from today when the class starts later.
  - `sessions`: `generate_class_sessions` for 4 weeks from go-live, with the course's pay level and kind and the closure days.
  - `close`: closes the run with the counts summed over all steps.
- Files in the run folder:
  - `apply-state.json` keeps IDs and counts only.
  - `apply-<step>-issues.json` lists refused or missing rows by row ID and code (a SQLSTATE or `missing`), never a value.
- `verify` prints the server's section 10 counts as `verify.<check>`. With the registrations file it adds the local privacy counts (`privacy.*`, each must be 0).
- `undo` calls `undo_migration_run`, which is refused once a report exists, then removes the run's no-login people through E7 in pages of 25.
- Tests:
  - `session.test.ts` (8): sign-in, refresh, sign-out, codes only, allow-list and marker.
  - `apply.test.ts` (10): every step against a fake remote, and the row checks.
  - `apply-canary.test.ts` (3): the real CLI against a local fake target, with markers in every value, including the card the server returns and error bodies.
  - Mutation check, 29 Sep: keeping the card password in the state file made the canary fail.

