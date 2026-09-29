# Migration runs: RD0, RD1, RD2, and the Monday load

Relief R14. See MIGRATION_PLAN 7.7, 7.8, 8.4 and 9, and DATA_RULES rules 2, 3, 7, 9, 25 and 29. These are the exact
steps for each run window. Every command is run from `D:\prototype1\platform` in a plain terminal.

## 0. Rules for every run

- **The Owner types the commands.** An agent runs the CLI on the originals only with the Owner's OK (rule 7), and it
  never opens a workbook or looks at a row.
- **Paste back only the count lines.** They look like `classes.suggested 41` or `error layout_mismatch row 1 column 9`.
  Never paste a workbook cell, a name or a screenshot.
- **Real files stay in two places:** the originals in `D:\prototype1\data`, and everything else in `D:\algth-realdata`.
- **The originals are never edited, renamed or moved.**
- **Excel:** open a workbook tab, fill only its decision columns, and save it as "CSV UTF-8 (Comma delimited)". That
  keeps the byte-order mark the CLI requires. Never add, remove or reorder rows or columns.

## 1. Once, before RD0

1. The Owner has done the O3 PC checks. `D:\algth-realdata` exists, with the Owner's deny rules (plan 8.2).
2. Create the ref key once:
   `node scripts/migration/cli.ts create-ref-key`
   - It writes `D:\algth-realdata\keys\ref-key.txt`.
   - Copy the file's content into the password manager (rule 15). A second run refuses to overwrite it.
3. W2 has run: the real-data stack exists with synthetic data, and `node scripts/real-data-stack.mjs check` passed.

## 2. RD0 (Thu 19:30-20:00): the first projection, files only

```powershell
node scripts/migration/cli.ts project `
  --classdb "D:\prototype1\data\<class database export>.csv" `
  --registrations "D:\prototype1\data\<registrations export>.csv" `
  --applications "D:\prototype1\data\<teacher applications export>.csv" `
  --feedback "D:\prototype1\data\<teaching feedback export>.csv" `
  --key D:\algth-realdata\keys\ref-key.txt --root D:\algth-realdata `
  --go-live 2026-10-06 --as-of 2026-10-01
```

- **Output:** counts only. Paste them back. The workbook is in `D:\algth-realdata\migration\<run>\workbook\`
  (tabs 01 to 09).
- **Admin pass:** the named admin and the Owner fill the decision columns:
  - 01 run/skip;
  - 02 code fixes;
  - 03 teachers;
  - 04 rooms (one distinct name per room, e.g. "Samyan Room 1");
  - 05 branches (pre-filled: Samyan, Pinklao, Ekkamai or Online);
  - 06 courses and pay levels;
  - 07 schedule fixes;
  - 09 roster and nicknames.
- **Counts to read at once:**
  - `problems.multi_day`: classes that meet on 2+ days with one recorded time. If it is not 0, tell Relief; the
    schedule tab then needs a per-day time.
  - `problems.duplicate_code` and `problems.placeholder_code`: rows that need a code fix on tab 02.
  - `privacy.*`: must be 0 after the dry run's verify.

## 3. RD1 (Fri 20:00-23:00) and RD2 (Sat 12:00-15:00): dry runs on the real-data DB

Only one local stack runs at a time: the demo stack is stopped for the whole window.

```powershell
pnpm db:stop
node scripts/real-data-stack.mjs prepare
node scripts/real-data-stack.mjs start
node scripts/real-data-stack.mjs check
node scripts/real-data-stack.mjs dump
```

- **First time only:**
  - `node scripts/real-data-stack.mjs bootstrap`: the school, its marker, and its entry in the CLI's allow-list.
  - `node scripts/real-data-stack.mjs admin`: the Owner's admin login. It asks for an email, a name, and the password
    twice.
- **RD2 starts from an empty database:**
  - `node scripts/real-data-stack.mjs rebuild` dumps first, then asks you to type REBUILD.
  - Then run bootstrap and admin again.

Project again with the same exports (RD2: add `--previous D:\algth-realdata\migration\<RD1 run>`, so the admin's
decisions carry over), then apply one step at a time. Each step asks for the admin's email and password, and prints
counts:

```powershell
$run = "D:\algth-realdata\migration\<run>"
node scripts/migration/cli.ts apply --run $run --target real-data --step teachers --window RD1
node scripts/migration/cli.ts apply --run $run --target real-data --step rooms
node scripts/migration/cli.ts apply --run $run --target real-data --step classes
node scripts/migration/cli.ts apply --run $run --target real-data --step pupils
node scripts/migration/cli.ts apply --run $run --target real-data --step sessions --dry-run --closure-days D:\algth-realdata\closure-days.txt
node scripts/migration/cli.ts apply --run $run --target real-data --step sessions --closure-days D:\algth-realdata\closure-days.txt
node scripts/migration/cli.ts apply --run $run --target real-data --step close
node scripts/migration/cli.ts verify --run $run --target real-data --registrations "D:\prototype1\data\<registrations export>.csv"
```

- **Refusals to expect, and what to do:**
  - `error duplicate_code`: `duplicate-codes.json` in the run folder lists the row IDs. Fix their codes on tab 02,
    project again, and apply again.
  - `error run_busy`: another apply is running in that folder. If none is, delete `apply.lock`.
  - `error run_open`: an earlier run is still open. Close it with `--step close`, or undo it.
  - `error plan_changed`: the workbook or the plan changed after projection. Project again.
- **Clashes:** the dry run writes `apply-sessions-dry-run-clashes.json` (class row IDs, dates, times, kinds and the
  other class's code only). Settle each clash in the workbook, then run the real sessions step.
- **Closure days:** `closure-days.txt` holds one `YYYY-MM-DD` per line, for the school's closed days in the four weeks
  from go-live.
- **verify:** every `verify.*_must_be_0` and `privacy.*` line must be 0.
- **Spot checks:**
  - `node scripts/real-data-stack.mjs app` serves the app at http://127.0.0.1:5190.
  - Only the Owner and the named admin open it. Agents never do.
  - Check 5 classes against the old sheet, then close the app window and stop the command with Ctrl+C.
- **If a run is wrong:** run `node scripts/migration/cli.ts undo --run $run --target real-data`.
  - It is refused once a report exists.
  - Run it again until `undo.failed 0`. `undo-people.json` in the run folder keeps the IDs still to remove.
- **End of the window:**
  ```powershell
  node scripts/real-data-stack.mjs dump
  node scripts/real-data-stack.mjs stop
  pnpm db:start
  ```
  The real-data database keeps its data. Nobody runs `db reset` or `stop --no-backup` on it (rule 3).

## 4. The Monday load (Mon 5 Oct, 09:00-13:00; plan 8.4)

1. Sunday: RD3. Project the fresh exports with `--previous <RD2 run>`, then review only the rows that are new or
   changed.
2. Monday:
   - Dump production to `D:\algth-realdata\backups\` (R16 gives the exact command) and note the time of Supabase's
     daily backup.
   - Then put production on the allow-list: `node scripts/real-data-stack.mjs allow-production`.
3. The same steps as section 3, but with `--target production --window LOAD`.
   - The CLI refuses production before Monday.
   - It asks for the typed project ref before any password.
   - Teachers were made in the app on Saturday; the teachers step only links them.
4. Run `verify`. Then an admin confirms the rates the Owner confirmed.
5. Afternoon:
   - spot checks on phones (admin and 3 teachers);
   - the delta list;
   - go/no-go 2 at 17:00.
6. After the load: `node scripts/real-data-stack.mjs forbid-production`.

## 5. Rollback before T (plan section 9)

1. Run `undo` on the load run: `--target production`, repeated until `undo.failed 0`.
2. Stay on the old sheet and form, and apply the delta list back to the old sheet.
3. Send the prepared rollback message.
4. Retry on Plan B (Wed 14 Oct).

## 6. Health check, morning and evening (Tue 6 to Mon 19 Oct; plan 8.6)

In a plain terminal, from `platform/` (the Owner, or the named admin beside the Owner):
1. `node scripts/real-data-stack.mjs allow-production`
2. `node scripts/migration/cli.ts health --target production`: type the project ref, then the admin email and password.
3. `node scripts/real-data-stack.mjs forbid-production`, every time, so no other command can reach production.
4. Act on the block. Paste only the `health.*` lines into TEAM_CHAT, never anything else from the screen:
   - `health.attention` above 0: a must-be-0 check failed, or the CLI saw a key it does not know. Tell the agents the key name.
   - `reports_waiting_over_48h`: approve or return the waiting reports.
   - `sessions_unreported_over_48h`, `reports_returned`, `reports_draft_over_48h`: remind the teachers in the help channel.
   - `teachers_never_signed_in`: reach those teachers (cards, help channel).
   - `classes_without_session_next_7d`: check those classes in the calendar (a skipped week or a missing weekly time).
   - `classes_sessions_end_within_14d`: the generated weeks end on Mon 2 Nov. When this rises (from about 19 Oct), tell the agents: extending schedules is outside week 1 (plan section 11) and must be ready before then.
