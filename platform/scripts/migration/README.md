# Migration tools

Counts-only tooling for the move off the old system (MIGRATION_PLAN r2 sections 7.7-7.8; DATA_RULES rules 23-25). Everything here is synthetic-tested. No real file is opened by tests, and nothing here contacts a database.

## R3 toolkit

- `handler.ts` · `runMain(main)`: the one top-level handler every script that reads real data runs under. From the call on, console output and process warnings are dropped and counted. A stdout or stderr write that is not made wholly of safe lines is dropped and counted. An uncaught exception or unhandled rejection stops the process at once. A failure prints only `error <code> [sqlstate X] [row n] [column n]`: never a message, stack, cause, Postgres DETAIL or hint, or an API body. Output is synchronous; the process exits 0 (`ok`) or 1.
- `output.ts`: the only line shapes (`<key> <count>`, `ok`, the error line) and `Counts`. Keys are registered codes joined by dots. In a by-date breakdown, counts 1-4 print as `<5` (rule 23).
- `codes.ts`: the registry of every printable code. A code is never built from data.
- `errors.ts`: `MigrationError(code, {row, column})` and `mapError`. `mapError` maps SQLSTATE, PostgREST, Auth, Node system and parse errors to fixed codes. A database raise's exact fixed text maps through the caller's table (K21).
- `options.ts` · `options(args, names, flags)`: every command's options. An unknown option, a positional, a missing value or an option given twice (`--user A --user B`) is `error usage`. Node's parseArgs would keep only the last of a repeat, so the command would act on it without a word.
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
  - A label is read after its teacher words and honorifics (ครู, Kru, Teacher, T., อาจารย์, อ., Khun, คุณ, Miss, Mr, Mrs, Ms, พี่). One word left gets the one-word screen a nickname gets (so 'ครูพาส' and 'T.Zoom' show); anything else gets the full screen.
  - A label is flagged `name_review` when it may be a full name: two words or more, or one joined name. A number at the end, then one bracketed word ('(Samyan)') or a bracketed Online or grade token ('(ON-LINE)', '(P.4)', '(ป.4-6)'), are notes, not words of it.
- Pupils: `reg:` keyed refs, and the display name from the child-name field (bracketed nickname, else one word, else the first given name, which is flagged `name_review`), never a surname. Problems are `pupil_unregistered` and `pupil_duplicate_registration`.
- Rooms, branches and courses: one row per normalized source label. The admin types canonical names (no links, IDs or passcodes); pay level and kind are suggested. Rows without a decision are `room_unmapped`, `branch_unmapped` or `course_unmapped`.
  - Each row lists its classes' codes (`codes`: the first 5, then `+N`), so rows whose label is withheld can still be told apart.
- Clashes: weekly teacher and room overlaps among suggested classes, within their own date ranges from go-live.
- `--previous` (the Sunday diff): each row is `new`, `changed` or `same` against the earlier run's plan hashes, and the decisions read back from its workbook are carried for unchanged rows.
- `workbook.ts` writes each tab as UTF-8 CSV with a BOM and CRLF, with every cell through the formula guard (`toCSV`, now in `apps/web/src/features/operations/csv.ts` so plain Node can load it; `domain.ts` re-exports it). It never overwrites a file. `readDecisions` reads back only the decision columns, by row ID. It requires the BOM that Excel's "CSV UTF-8" writes, and strict UTF-8, the same header and unique row IDs; each value is validated, so a Windows-874 save or a changed layout is refused with its position only.
- For the admin: type times as `17:30`, not `17.30` (Excel turns `17.30` into `17.3`, which is refused), and save each tab with File > Save As > "CSV UTF-8".
- Decision columns (read back by `apply` only, validated in workbook.ts):
  - running: run/skip;
  - codes: run/skip plus `code_fix`;
  - teachers: load/skip;
  - rooms: `room` and shared yes/no;
  - branches: `branch`: Samyan, Pinklao, Ekkamai or Online by name or code (SY, PK, EK, ONL), or any spelling that points at exactly one of them (Thai names, On-line) with no digit and no contact;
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
node scripts/migration/cli.ts apply --run <run folder> --step teachers|rooms|classes|pupils|sessions|close --target real-data [--window RD1] [--closure-days <file>] [--dry-run]
node scripts/migration/cli.ts verify --run <run folder> --target real-data [--registrations <csv>]
node scripts/migration/cli.ts undo --run <run folder> --target real-data
```

The full run steps for the Owner are in docs/runbooks/migration-runs.md.

- Targets (DATA_RULES rule 9):
  - A run folder under `D:/algth-realdata` is real, and goes only to a target named in `D:/algth-realdata/targets.json`. The real-data launcher writes the real-data entry at bootstrap, and `allow-production` adds production for the Monday load.
  - The target must carry the matching `ops_settings.real_data_marker`. Production is refused before the day before go-live, and the admin types its project ref before any password is asked for.
  - A synthetic run (tests, the R17 rehearsal) takes `--target test`, which reads the TEST_ names of the repo-root .env, or `--url` and `--anon-key`. It is only ever a hosted supabase.co project or a local stack, and never a listed target (loopback URLs compared by port) or the PROD_ project.
- Sign-in: the admin types their email and password at the prompt; the password is not echoed.
  - The session lives in memory only, is refreshed before the token expires, and is signed out at the end.
  - A real run needs an interactive terminal. The password never comes from a file, a pipe, an argument or an environment variable.
- HTTP goes only to the target, over node:http(s) with no connection reuse, so the process exits cleanly.
  - Certificates are always checked (TLS 1.2 at least), and `NODE_TLS_REJECT_UNAUTHORIZED=0` is refused (`tls_failed`).
  - Error bodies are read only to pick a code.
- Before sign-in, apply refuses:
  - a changed load plan (`manifest.json` holds its SHA-256; `plan_changed`);
  - a plan without the schedule parts (project again);
  - decision rows `project` did not write (`workbook_row_id`), and a running class without run or skip (`decision_missing`);
  - a decision value the validator refuses, at its row and column. A name or nickname refused by the contact screen says which rule refused it: `decision_address` (an address or Meet code), `decision_meeting_word` (a meeting word or labelled ID) or `decision_long_number`. Anything else is `decision_invalid`;
    - known refusals of names that look ordinary, each with a rewrite that passes (Claude 07:37 P3 #4):
      - a contact verb before 'online' ('Chat Online', 'Find Teacher Online', 'Add … Online'): write 'Online Chat', 'Online Teachers';
      - a mark after 'on line' ('On-line: Room 1'): write 'Online Room 1';
      - 'on LINE' in capitals (LINE the app): write 'Online';
      - a word with digits glued to it after 'online' ('Online Grade5', 'Online Python3'), or short letters and digits that are not a grade, level, room or day token ('Online AB1'; Claude 08:56 P2 #1): write 'Online Grade 5', 'Online Python 3', 'Online AB 1' (a grade, level, room or day token such as 'Online P.4', 'Online Gr.2', 'Online Rm.5' or 'Online Sat10:00' passes);
      - anything glued to 'online' with '-' or '.', a dotted word, a time with am or pm, or an ordinal after it ('Online-P.4', 'Online.A1', 'Online T.Bee', 'Online 10am', 'Online 2nd'; Claude 08:56 P3 #4): write a space after Online, not '-' or '.', and write 'Online P.4', 'Online A1', 'Online T. Bee', 'Online 10:00', 'Online No. 2';
      - 'ID' before a word, after ':' or '=' or up to 3 marks ('Room ID: Lab', 'Teacher ID: somchai', 'Student ID - P.4'; 08:56 P2 #2): leave the ID out ('Room Lab', 'Teacher', 'Student P.4');
      - a word that starts with 'ID' and has a digit glued to it ('IDEA-1'): write 'Idea 1';
      - a meeting word ('Zoom Room 3', 'Meet 2', 'Teams A'): write 'Room 3';
      - a level digit before a year or a time ('Python Start 1 2568-2569', 'Python Start 1 2568', 'Scratch 2 10:00'): write 'Python Start 1 ปี 2568', 'Scratch 2 at 10:00';
      - a room range ('Room 99-100'): write 'Room 99 to 100';
  - two classes that end with one code, or a code fix equal to a running-tab code (`duplicate_code`; the row IDs go to `duplicate-codes.json`);
  - room rows that would become one room (one exact name) but differ on sharing (`room_shared_mismatch`; the row IDs go to `room-sharing.json`), since `import_rooms` would keep the first row's flag without a word;
  - a second apply in the same folder (`run_busy`). `apply.lock` names its process, so a lock left by a crash is taken over: it is renamed aside (only one taker can), re-checked and then recreated with `wx`. A lock whose process is alive, or that cannot be read, stays busy.
    - A taker that moved another taker's fresh lock puts it back and stays busy. If a third taker has made a new lock meanwhile, the moved file is kept beside it, never deleted.
    - An apply removes the lock at the end only while it still names its own process.
- The state (`apply-state.json`) keeps IDs and counts only. It is written through a temp file after every page, and is tied to its plan and target. A step's counts replace those of its earlier attempt.
- Steps (every one idempotent on the server; run a step again to resume):
  - `teachers`: only teachers of a class that would load (run, a code, a full weekly slot). On the real-data DB (dry runs), logins through provision-teacher, with the cards dropped in memory; on production, links only (8.3). Then `import_link_teachers`.
    - A teacher whose every label was withheld is never sent to provision-teacher: it counts as `teachers.label_missing` and is listed by row ID (`label_missing`).
  - `rooms`: the admin's canonical names, branch and sharing, through `import_rooms`.
  - `classes`: `classdb:<code>` classes with the name `<code> · <course> · <Day HH:MM>` from canonical values.
    - The schedule fixes complete the readable parts field by field. A class still without a full weekly slot is skipped (`pattern_missing`).
    - A class whose named room the rooms step did not create is skipped (`room_missing`), and so is a class whose teacher is not kept (D6).
  - `pupils`: E5 `bulk-people` in pages of 25.
    - The nickname decision wins over the display name.
    - A pupil joins from the class start, or from today when the class starts later.
  - `sessions`: `generate_class_sessions` for 4 weeks from go-live, with the course's pay level and kind and the closure days.
    - A class the server refuses is an issue by row ID, and the step goes on.
    - `--dry-run` asks for a dry run and keeps no counts. It also checks this run's classes against each other from their weekly slots, since the server sees only existing meetings. It needs the classes step's state.
      - It compares what the server compares: the teacher by ref or by login email (two applications of one person), the room by the ID the rooms step created, and only the dates both classes meet.
      - A room is shared as the target keeps it: the dry run reads each room's ID and sharing flag (`db_request_failed` for a reply of another shape).
      - It places the meetings as the server does: classes in plan order, each over its dates and slots. A meeting that clashes with one already placed is listed on its own class and never placed, so in a chain (Z, A over Z, B over A only) only A is listed.
  - A passing apply removes an earlier refusal's `duplicate-codes.json` and `room-sharing.json`.
  - `close`: closes the run with the counts of all steps.
- Files in the run folder, replaced on each attempt:
  - `apply-<step>[-dry-run]-issues.json` lists refused or missing rows by row ID and code (a SQLSTATE or `missing`), never a value.
  - `apply-sessions[-dry-run]-clashes.json` lists clashes by class row ID, date, start, kind (teacher, room, room_unavailable) and the other class's code, or `?` for an odd one.
- `verify` prints the server's section 10 counts as `verify.<check>`. With the registrations file it adds the local privacy counts (`privacy.*`, each must be 0).
- `undo` calls `undo_migration_run`, which is refused once a report exists, then removes the run's no-login people through E7 in pages of 25.
  - It can be run again: an undone run answers with the people still to remove, never one twice.
  - `undo-people.json` records them (UUIDs only), with the ones E7 could not remove.
- Tests:
  - `session.test.ts`: sign-in, refresh, sign-out, codes only, targets, the .env names and TLS.
  - `apply.test.ts`: every step against a fake remote, the row checks, run clashes and saving per page.
  - `apply-canary.test.ts`: the real CLI against a local fake target, with markers in every value, including the card the server returns and error bodies. It also covers the lock, the dry run, a changed plan, repeated counts and undo.
  - Mutation check, 29 Sep: keeping the card password in the state file made the canary fail.


## R16 health check

```powershell
node scripts/migration/cli.ts health --target production|real-data
node scripts/migration/cli.ts health --target test   # or --url and --anon-key: a synthetic target
```

- An admin runs it each morning and evening for the two weeks after the switch (MIGRATION_PLAN 8.6), in a plain terminal. It signs in like `apply`, calls `ops_health` (migration 20260930060000, admin only) and signs out.
- It only reads, so it takes no run folder, and a listed production target works on any day. Production still asks for its project ref first, and the marker must match.
- Output is counts only: the 15 `health.<key> <n>` lines, then `health.attention <n>`: the `_must_be_0` checks that are not 0, plus each missing or malformed count (`health.missing`) and each key the migration does not return (`health.unknown_key`, never printed by name). A reply that is not one object of counts is `error db_request_failed`. A refused marker still signs out.
- What the keys mean:
  - `reports_waiting`, `reports_waiting_over_48h`: submitted reports to approve (over 48 h: overdue).
  - `reports_returned`: reports sent back to the teacher.
  - `reports_draft_over_48h`: drafts nobody sent for 48 h. A save or submit that failed in the browser leaves this; the server sees nothing else of it.
  - `sessions_unreported_over_48h`: meetings from the cutover line that ended over 48 h ago with no submitted or approved report.
  - `teachers_active`, `teachers_never_signed_in`.
  - `classes_without_session_next_7d`: active weekly classes with no meeting in the next 7 days, often a week skipped for a clash (the database refuses double bookings).
  - `classes_sessions_end_within_14d`: active weekly classes whose generated meetings run out within 14 days.
  - `roster_pupils_without_class`: pupils without a login in no class.
  - Must be 0: `nologin_bad_account_must_be_0`, `nologin_orphans_must_be_0` (no profile after 1 hour), `migration_runs_open_must_be_0`, `pay_locks_enabled_must_be_0`, `imports_enabled_must_be_0`.
- Tests: pgTAP `ops_health.test.sql` (21, on relief/ops-health); `apply-canary.test.ts` runs `health` against the fake target with a failing check and marked keys.

## R17 synthetic rehearsal data

```powershell
node scripts/migration/cli.ts synthetic-exports --out $env:TEMP\algth-r17-oct14 --seed 17 --as-of 2026-10-11
node scripts/migration/cli.ts project --classdb $env:TEMP\algth-r17-oct14\classdb.csv --registrations ...\registrations.csv --applications ...\applications.csv --feedback ...\feedback.csv --key $env:TEMP\algth-r17-oct14\ref-key.txt --root $env:TEMP\algth-r17-oct14 --go-live 2026-10-14 --as-of 2026-10-11
node scripts/migration/cli.ts synthetic-decide --run <run folder>
node scripts/migration/cli.ts apply --run <run folder> --step teachers|rooms|classes|pupils|sessions|close --target test
```

- `synthetic-exports` writes the four exports at full volume (plan section 1) and a fresh random ref key. Every value is invented: `ครูทดสอบNN` teachers with `teacherNN@r17-rehearsal.test`, 080 phones, P-numbered pupils with made-up Thai names, and `rh` codes. The same seed **and snapshot date** give the same four exports; the ref key is random. It never writes over a file.
- `--as-of` is a real date in 2000–2099, the ClassDB two-digit-year parser's range. Invalid dates fail with `usage` before a directory is created. Feedback is strictly before that date: `2026-10-11` includes through 10 October, not an 11 October 18:00 export. Pair the generator and `project` snapshot explicitly; neither infers it from go-live. Omitting the option keeps the historical `2026-10-04` default.
- The historical default seed17 / snapshot4Oct / cutover6Oct projection gave 214 suggested classes, 50 teachers, 300 pupils in 370 places, 4 branches, 19 rooms, 62 classes off their slot and 11 recorded-slot clashes. These are historical scenario counts, not 14 October expected counts. See the [adopted R17 runbook](../../../docs/runbooks/r17-rehearsal.md) for freshly derived counts. Both scenarios exercise placeholder, duplicate and missing codes, pattern_missing, weekday_derived, unusual_duration, end_date_suspect, unregistered and twice-registered pupils, teachers without a login email or with two applications.
- `synthetic-decide` is the rehearsal's admin. Rooms and courses keep their label as the canonical name (rooms not shared), a class off its slot takes the suggested slot, and an unusual length becomes 90 minutes. What `project` pre-fills stays as it is.
- Both refuse a run/output folder outside the synthetic root (system temp), or under the real-data root, originals or repo. Use a fresh ordinary folder created by this rehearsal; do not substitute linked workbook files or an existing workspace. This existing root check is not a complete leaf-link sandbox, and `synthetic-exports` may create an empty refused directory before its root check. `apply` independently allows these temp runs only on a synthetic target (TEST or a local stack that is not listed).
- Tests: `synthetic.test.ts` (determinism, the plan's shape, the problems, only invented values with the section 10 privacy counts at 0, the decisions, and the refusals). On 30 Sep the CLI ran the whole chain in the temp folder: exports, then project (1.7 s), then decide (93 decisions); apply passed its pre-sign-in checks for teachers, rooms and classes.

## R19 historical pay comparison (`r19`)

```powershell
node scripts/migration/cli.ts r19 --feedback <Teaching Feedback export> --reference <reference.csv> --teacher-map <teacher-map.csv> --rules <rules.csv> --root <folder> --basis month|half-month --from 2026-09-01 --to 2026-09-30 [--tolerance-cents 0]
```

- Runbook [r19-acceptance-preparation](../../../docs/runbooks/r19-acceptance-preparation.md) section 2. It compares the Owner's reference totals per teacher with Teaching Feedback sessions priced by `packages/pay` `computeSessionPay` (as taught sessions). In memory only: no database, no payable record, and `ready_for_official_pay` is always 0.
- The Owner fills three private files from the blank templates in `templates/` (headers only; exact headers, else `layout_mismatch row 1`):
  - `r19-reference.csv`: `teacher,period_start,period_end,amount_thb`. One row per teacher code and period: a second row whose label maps to the same code and period is a `duplicate_record`, never added up. Baht with at most 2 decimals (commas allowed), read as integer cents. An amount that cannot be read is unpriced, never 0. A negative amount cannot be read either, so a real clawback blocks the run; enter the net amount until a clawback column exists.
  - `r19-teacher-map.csv`: `source,label,teacher`. `source` is `reference` or `feedback`; `teacher` is the Owner's own short code (letters, digits, `_`, `-`; up to 32). The pattern also accepts a first name, and codes reach `teachers.csv`, so use codes such as `T01`, never names. A repeated label is `r19_map_duplicate`.
  - `r19-rules.csv`: `field,label,value,confirmed`. `course` → course slugs joined by `+` (the `packages/pay` keys); `class_type` → `regular`, `IL` or `CUD`, optionally `+ta`; `language` → `english` or `thai`; `confirmed` is `yes` or `no`. A repeated label is `r19_rule_duplicate`.
- Labels match exactly after NFC and trimming. There is no fuzzy matching. Teaching dates are the Bangkok date of the session time. `--basis month` takes a whole calendar month and `half-month` one pay period (1-15, 16-end). The period must have ended before today.
- Blockers, any of which makes every total null: `teacher_map_missing`, `duplicate_record` (a resent form: same teacher, session time and class; or a second reference row for one code and period), `reference_missing` (a mapped teacher with sessions but no reference row), `amount_unavailable`, `rule_unconfirmed`, `period_mismatch`, `teaching_date_unreadable` (no session time, and the form was sent in the period or up to 31 days after it). Otherwise each teacher matches when the difference is within the tolerance; a net zero over mismatched teachers is not a pass.
- Output: counts only. Teacher counts of 1-4 print as `<5`, and no amount is printed. The run folder holds `teachers.csv` (teacher code and cents), `problems.csv` (file, row and code only) and `manifest.json` (file hashes, period, codes and totals in cents). Real inputs may write only under `D:/algth-realdata`.
- Tests: `r19.test.ts` (the 8 cases of `tests/review/fixtures/r19-preparation.json`, the Owner files, the feedback adapter and the command on temp files); `r19-canary.test.ts` (the real CLI with markers in every label, name, comment, a reference amount and a rules value, on a passing run, a blocked run and refused files).

## R14 cutover line

```powershell
node scripts/migration/cli.ts cutover --run <run folder> --target real-data|production|test
```

- Sets the school's cutover line T (ops_settings.cutover_at) to 00:00 Bangkok on the run's go-live day through `set_ops_settings`, with pay locks kept off (D9), as the signed-in admin. Until then cutover_at is NULL and the date-rule backstop is off.
- The date comes from the run's load plan, never typed: a wrong date would move T, and would open production early. Like apply, a run folder under the real-data root reaches only listed targets, and a synthetic one never does.
- A write, so a listed production target is allowed only from the day before that go-live (the Monday load), after its typed project ref and marker check.
- The saved row is checked (T and pay locks off) and never printed; the output is `cutover.checked 1` and the go-live date, `cutover.go_live.<date> 1` (for example `cutover.go_live.2026-10-06 1`). Run it before `verify`, which then shows `verify.cutover_is_go_live 1`.

## Rollback clean-up (runbook section 5)

```powershell
node scripts/migration/cli.ts sweep-classless --run <load run folder> --request DR-YYYY-NNN --target production|real-data|test
```

- After the load run's undo, the pupils added in the app with 'Add pupil (no login)' (not run items) are left in no class. This lists them (`roster_pupils_without_class`, migration 20260930110000) and purges them through E7 with the Owner's deletion-request number, 25 at a time.
- It stops when none are left, or when only pupils that E7 already failed on remain. It prints `classless.removed` and `classless.failed`, never an ID. Run it again while failed is above 0.
- A write: a listed production target is allowed only from the day before the run's go-live.

## Deleting one pupil on request

```powershell
Set-PSReadLineOption -HistorySaveStyle SaveNothing
node scripts/migration/cli.ts purge-pupil --user <pupil UUID> --request DR-YYYY-NNN --target production|real-data|test
```

- One deletion request, one pupil. It takes no run folder: load plans are deleted after go-live (DATA_RULES rule 30), and requests come later.
- Targets as for `health`. `--target test`, or `--url` and `--anon-key`, is a synthetic target. Any other name is real and must be listed in `targets.json`, with the matching marker.
  - Production works on any day, but only while it is listed, and only after its typed project ref.
  - The privacy runbook runs three lines, `allow-production`, `purge-pupil` and `forbid-production`, in a window that saves no history (below).
- Before it runs, the Owner picks the right pupil, on this PC only:
  - In the Supabase dashboard, open Table Editor, then `profiles`, and search the display name. The row's `status` must be `roster_only`.
  - If two rows have that name, tell them apart by class (`class_members`).
  - Copy that row's `id`. Type it only into this command and the private request and purge logs (privacy runbook, step 4), never into chat, the repo or any other file. No agent ever sees it.
- PowerShell saves every typed line, the ID included, to `%APPDATA%\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt`. So run `Set-PSReadLineOption -HistorySaveStyle SaveNothing` first, as the block above does; it holds for that window only. Close the window afterwards; until then it still holds the line.
- What it checks and does, as the signed-in admin:
  1. It reads that one profile: `profiles`, columns `id` and `status`, filtered by the exact UUID. It needs exactly one row, with status `roster_only`. Anything else stops it with `error pupil_not_found`, and nothing else is called, so nothing is deleted. A wrong ID, another school's pupil and a pupil with a login all stop here.
  2. E7 (`remove-nologin-people`) purges exactly this pupil, with reason 'request' and the DR number: the K19 purge, then the Auth user. The audit row `person.purged` keeps the DR number, with IDs and counts only.
     - The pupil need not leave their class first: a purge by DR number also removes the pupil's class places and attendance marks (only an undo refuses a pupil in a class).
  3. When E7 names the pupil as removed, it reads the same profile again. There must be no row; otherwise it ends with `error pupil_not_removed`. E7 alone would also name an ID that Auth does not know, so `purge.removed 1` means the record is really gone.
- Refused before sign-in, with `error usage`: a missing or malformed UUID or DR number, `--run`, and an option typed twice (for example `--user A --user B`; every command refuses a repeat). An upper-case UUID is read as lower case.
- The output, counts only, never a name, a ref or the UUID:
  - removed: `purge.failed 0`, `purge.removed 1`, `ok`;
  - not removed: `purge.failed 1`, `purge.removed 0`, `error pupil_not_removed`;
  - any other ending prints only its error line, for example `error pupil_not_found`, `error edge_failed`, `error network_failed`, `error admin_required`, `error target_not_allowed`, `error target_marker_found`, `error terminal_required` or `error usage`.
- On any error, run the same line once more: E7 is safe to repeat, so a purge whose Auth delete failed completes. If it fails again, tell the agents the code only.
  - One exception, a lost reply. E7 may remove the pupil while its reply, or the read after it, is lost (for example `network_failed`, `timeout` or `http_failed`). The next try then stops at `pupil_not_found`, and no later run can print `purge.removed 1`.
  - So if a try prints `error pupil_not_found` after a try that ended in another error, check in the dashboard: `profiles` has no row with that ID, and `audit_log` has a `person.purged` row whose `entity_id` is that ID and whose `detail` holds this request number. If both are true, the pupil was removed: log it and go on (template C). If not, stop and tell the agents the codes only.
- Send the parent template C only after `purge.removed 1`, or after that dashboard check finds both true.
- Tests:
  - `apply-canary.test.ts` runs it against the fake target: the reads before and after E7, the E7 body and the counts; the refusals before sign-in (`--run`, repeats); a wrong or non-roster ID (`pupil_not_found`, no E7 call); a profile still there after E7 (`pupil_not_removed`); E7 replies that are not a removal; E7, read and network errors; a marked target.
  - `apply.test.ts` pins the targets (production on any day while listed, the test rule) and a repeat refused by every command. `session.test.ts` pins the narrow read.

## No-login check (E1, E2 and G1 on a live target)

One terminal only: two runs at once on one database get in each other's way (a false no-go, never harm).

```powershell
node scripts/migration/cli.ts nologin-check --target real-data|test
node scripts/migration/cli.ts nologin-check --target production --run <load run folder>
```

- Run it right after a deploy and before the first load step, on the TEST project and on the real-data DB (MIGRATION_PLAN K17: E1-E4 and G1 tested in every DB that holds a no-login pupil; Claude 30 Sep 06:50).
- Production once, before its first no-login pupil (Claude 07:31): on Saturday, right after the migration push and the functions deploy. It takes `--run` (any load run folder; only its go-live date is read) and works only from 3 days before that go-live to the day before it, Bangkok time (from Saturday 00:00 to Monday 23:59 for a Tuesday go-live), after the typed project ref. Production without `--run`, on any other day, is refused before any prompt, and `--run` goes with production only.
- It leaves audit rows behind, IDs and counts only (Claude 08:56 gate P3): E5's `person.recorded_without_login` {rows 1, created 1, person_ids [the pupil's ID]} and E7's `person.purged` {request null, reason 'undo', total 1} for that ID. They are the check's, not a pupil's, and hold no personal data. Note the time of the check, so its rows can be told apart later.
- If E5 answers that the ref is already held (a pupil an earlier run left behind), that pupil is removed first through E7's undo (which refuses anyone but a roster pupil in no class), the classless count must go down by one, and `nologin.leftover 1` prints. The checks then run only on a pupil this run records (Claude 08:12 P3 #2).
- As the signed-in admin it records one synthetic pupil through E5 (`bulk-people`: the fixed ref `new:000000000000c4ec`, the name 'Check Pupil', no run, no class). ops_health must then show `nologin_bad_account_must_be_0` at 0 and one more roster pupil in no class. That is the Auth check: the placeholder address is random and admins cannot read Auth, so a sign-in cannot be tried; ops_health reads Auth itself (the no-login domain, unconfirmed, no phone, banned).
- Then it expects six refusals, in this order (step n):
  1. `reset-student-password`: 409 account_not_eligible (E2).
  2. `invite-parent` (to nologin.check.parent@example.test): 409 account_not_eligible (E2).
  3. `freeze-account` pause: 409 account_not_eligible (E1).
  4. `freeze-account` resume: 409 account_not_eligible (E1).
  5. A PostgREST status change to active (PATCH profiles): 403 with 42501.
  6. A PostgREST guardian link to the pupil (POST guardian_links): 403 with 42501.
  - Steps 5 and 6 prove the privilege wall only. G1, G5 and G6 are proven installed because E5 worked: they come from the same migration (010000) and its one transaction. A 401 means the write ran as anon, so the admin's wall was not tested: that is `nologin_probe_failed` (Claude 08:12 P3 #4, #5).
- After the six, ops_health is read again: the Auth user must still be locked and the pupil still a roster pupil in no class, so a refusal that changed something anyway is caught (`nologin_account_unsafe`; P3 #3). That read's bad count prints as `nologin.after_bad` (Claude 09:04 P3 #1).
- The first answer that is not the expected refusal stops the checks. It prints `nologin.step n`, then `nologin_not_refused` for a success, or `nologin_probe_failed` for any other answer (another code, another status, a server error).
- Then E7 removes the pupil with reason undo and no request number, also after a stopped check, except as below. E7 is idempotent per ID, so it is tried up to 3 times, 2 s and then 5 s apart, also after a server or network error (a purge whose Auth delete failed completes on the next call; P3 #1, Claude 09:04 P3 #3). The removal is confirmed by E7's reply naming the pupil, and by the classless count going back; an ops_health read that fails then counts as not removed.
  - If the check is stopped (Ctrl+C or a closed window) during E7's wait, it prints nothing. Let it run until its last line (the waits alone take 7 s). If it was stopped anyway, run nologin-check again at once. A stopped run may have hidden a `nologin_not_refused` (Claude 19:04 P3 #3). So if that rerun ends in `ok`, then, before the first load, read `roster_pupils_without_class` with `health`: if it is above 0, run `sweep-classless` as below; if it is 0, nothing more. A `nologin.removed 0` here means stop and post the output, with no second rerun and no load. Any other ending is read as below.
- The output, counts only: `health.nologin_bad_account_must_be_0 0`, `nologin.after_bad 0`, `nologin.expected 6`, `nologin.recorded 1`, `nologin.refused 6`, `nologin.removed 1`, `ok`.
- Other failures:
  - `nologin_account_unsafe`: the Auth user is not locked, or the pupil is not a classless roster pupil, before the refusals (`health.nologin_bad_account_must_be_0` above 0) or after them (`nologin.after_bad` above 0). The pupil is removed.
  - `nologin_not_removed` (`nologin.removed 0`): E7 did not remove the pupil in 3 tries. It leaves a 'Check Pupil' with no login in no class: nobody can sign in as it. Post the output, then take the way out that fits (Claude 09:04 P3 #4):
    - Run nologin-check once more at once, but never after `nologin_not_refused` (see the next line). Then: `ok` with `nologin.leftover 1`: done. `ok` without a `nologin.leftover` line: the ref is gone (its Auth delete had failed), so on Monday, before the load's first step, run `sweep-classless` with the Owner's DR number (before the first load every classless pupil is a check pupil). `nologin.removed 0` again: stop, post the output, no load.
- Any `nologin_not_refused` stops the rollout: no load on that database. Keep the output, post it to the team, and do not run the command again, because the pupil may no longer be a no-login pupil and E7 may refuse it.
- E3 (provision-teacher refuses the no-login domain) is not tried live, because if it were broken the try itself would make a login. E4 (no logins in Algonova classes) is not tried either: it needs an Algonova class, and a broken E4 would still make no login, because provision_student_record refuses (K16). A single `functions deploy` ships both from the same commit as E1 and E2, so their live answers date them too. `node --test` covers both in the Edge suite, and W3's local run too.

## R16 orphan sweep

```powershell
node scripts/migration/cli.ts sweep-orphans --target production|real-data|test
```

- The remedy when `health.nologin_orphans_must_be_0` is above 0: no-login Auth users that have had no profile for over an hour (E5 stopped between creating and recording them). It calls the admin Edge function `sweep-nologin-orphans` (at most 100 a call) and prints `orphans.removed` and `orphans.failed`, never an ID. Run it again while failed is above 0 or removed is 100. A reply of any other shape is `edge_failed`. Like `health`, a listed production target works on any day.
