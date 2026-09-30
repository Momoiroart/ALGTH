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
4. `D:\algth-realdata\backups` may be read by the Owner's Windows account only, before its first dump. Create the
   folder if it is missing. In its Properties, Security, Advanced: Disable inheritance (choose Convert), then remove
   every entry but the Owner's (add the Owner's account with Full control first if it is not listed).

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

First, with the Owner's OK, an agent posts OPEN for the window in TEAM_CHAT (rule 21). Only one local stack runs at a
time: the demo stack is stopped for the whole window.

```powershell
pnpm db:stop
node scripts/real-data-stack.mjs prepare
node scripts/real-data-stack.mjs start
node scripts/real-data-stack.mjs dump
node scripts/real-data-stack.mjs migrate
node scripts/real-data-stack.mjs check
```

- `dump` comes before `migrate`: a dump before every schema change (rule 29).
- `start` reuses the database volume, so `migrate` applies every migration merged since the last window (for example
  C5's 040000, which the undo rehearsal needs). It must print `migrate.ok 1` before `check`.

- **First time only:**
  - `node scripts/real-data-stack.mjs bootstrap`: the school, its marker, and its entry in the CLI's allow-list.
  - `node scripts/real-data-stack.mjs admin`: the Owner's admin login. It asks for an email, a name, and the password
    twice.
- **RD2 starts from an empty database:**
  - `node scripts/real-data-stack.mjs rebuild` dumps first, then asks you to type REBUILD.
  - Then run bootstrap and admin again.
- **Before the first apply on a new database** (RD1, and RD2 after the rebuild): E1, E2 and G1 must be tested live
  before the database holds its first no-login pupil (go/no-go 1). One terminal only. It asks for the admin's email
  and password:
  ```powershell
  node scripts/migration/cli.ts nologin-check --target real-data
  ```
  It must end with `nologin.refused 6`, `nologin.removed 1` and `ok`. Any other ending: no apply in this window.
  Post the output to the team, and do not run it again, except as below.
  - If the check is stopped (Ctrl+C or a closed window) during E7's wait, it prints nothing. Let it run until its
    last line (the waits alone take 7 s). If it was stopped anyway, run nologin-check again at once. If that rerun
    ends in `ok`, then run `node scripts/migration/cli.ts health --target real-data`: if `roster_pupils_without_class`
    is above 0, run `sweep-classless` as below; if it is 0, nothing more. A `nologin.removed 0` here means stop and
    post the output, with no second rerun and no apply in this window.
  - `nologin.removed 0` (E7 did not remove it in 3 tries) leaves a 'Check Pupil' with no login in no class (nobody
    can sign in as it). Right away, run nologin-check once more (never after `nologin_not_refused`). A pupil that
    still holds the ref is removed first, and `nologin.leftover 1` prints. That one rerun has three results:
    - `ok` with `nologin.leftover 1`: done.
    - `ok` without a `nologin.leftover` line: the ref is gone (its Auth delete had failed), so before the first
      apply, run `sweep-classless` with the Owner's DR number (before the first apply every classless pupil is a
      check pupil):
      `node scripts/migration/cli.ts sweep-classless --run D:\algth-realdata\migration\<latest run> --request DR-YYYY-NNN --target real-data`
    - `nologin.removed 0` again: stop, post the output, no apply in this window.

Project again with the same exports (RD2: add `--previous D:\algth-realdata\migration\<RD1 run>`, so the admin's
decisions carry over), then apply one step at a time. Each step asks for the admin's email and password, and prints
counts:

```powershell
$run = "D:\algth-realdata\migration\<run>"
node scripts/migration/cli.ts cutover --run $run --target real-data
node scripts/real-data-stack.mjs dump
node scripts/migration/cli.ts apply --run $run --target real-data --step teachers --window RD1
node scripts/real-data-stack.mjs dump
node scripts/migration/cli.ts apply --run $run --target real-data --step rooms
node scripts/real-data-stack.mjs dump
node scripts/migration/cli.ts apply --run $run --target real-data --step classes
node scripts/real-data-stack.mjs dump
node scripts/migration/cli.ts apply --run $run --target real-data --step pupils
node scripts/migration/cli.ts apply --run $run --target real-data --step sessions --dry-run --closure-days D:\algth-realdata\closure-days.txt
node scripts/real-data-stack.mjs dump
node scripts/migration/cli.ts apply --run $run --target real-data --step sessions --closure-days D:\algth-realdata\closure-days.txt
node scripts/migration/cli.ts apply --run $run --target real-data --step close
node scripts/migration/cli.ts verify --run $run --target real-data --registrations "D:\prototype1\data\<registrations export>.csv"
```

- **Refusals to expect, and what to do:**
  - `error duplicate_code`: `duplicate-codes.json` in the run folder lists the row IDs. Fix their codes on tab 02,
    project again, and apply again.
  - `error room_shared_mismatch`: `room-sharing.json` lists room rows that name one room but differ on shared. Make
    them agree on tab 04 and apply again. A passing apply removes the old list (and `duplicate-codes.json`).
  - `error run_busy`: another apply is running in that folder. A lock whose process is gone is taken over by the next
    apply by itself; if none is running and it still refuses, delete `apply.lock`.
  - `error run_open`: an earlier run is still open. Close it with `--step close`, or undo it.
  - `error plan_changed`: the workbook or the plan changed after projection. Project again.
- **Clashes:** the dry run writes `apply-sessions-dry-run-clashes.json` (class row IDs, dates, times, kinds and the
  other class's code only). Settle each clash in the workbook, then run the real sessions step.
- **Closure days:** `closure-days.txt` holds one `YYYY-MM-DD` per line, for the school's closed days in the four weeks
  from go-live.
- **dump:** before every import step (rule 29). Each prints `dump.bytes` and `dump.entries`. In the database
  container, the dump is read back in full: the table of contents, then all the data. An error line instead means
  there is no usable dump: stop there. A dump that fails its read-back is renamed `.unusable`, and a stopped run
  leaves only a `.partial` file: neither is ever a backup. Names go to the second, so dumps a few seconds apart never
  collide.
- **cutover:** runs first, as in plan 8.4 step 5. It sets the cutover line T (00:00 Bangkok on 6 Oct) with pay locks
  off, and prints `cutover.checked 1` and `cutover.go_live.<go-live date> 1` (for this plan
  `cutover.go_live.2026-10-06 1`). Any other date: stop.
- **verify:** every `verify.*_must_be_0` and `privacy.*` line must be 0, including
  `verify.pay_locks_enabled_must_be_0 0` and `verify.imports_enabled_must_be_0 0`. Also expect
  `verify.cutover_is_go_live 1`, and `verify.classes_not_algonova 0` for a load of the old system's classes.
- **Spot checks:**
  - `node scripts/real-data-stack.mjs app` serves the app at http://127.0.0.1:5190.
  - Only the Owner and the named admin open it, in the real-data browser profile (rule 22: no extensions; sync,
    autofill, enhanced spell-check and page translation off; downloads ask, into `D:\algth-realdata\exports`). Agents
    never do.
  - Check 5 classes against the old sheet, then close the app window and stop the command with Ctrl+C.
- **If a run is wrong:** run `node scripts/migration/cli.ts undo --run $run --target real-data`.
  - It is refused once a report exists.
  - Run it again until `undo.failed 0`. `undo-people.json` in the run folder keeps the IDs still to remove.
- **End of the window (rule 21's close checklist):**
  ```powershell
  node scripts/real-data-stack.mjs dump
  node scripts/real-data-stack.mjs stop
  docker ps --filter "name=algth-realdata" --format "{{.Names}}"
  ```
  - The `docker ps` line must print nothing: no real-data container runs.
  - Close the real-data browser profile.
  - Then an agent posts CLOSED in TEAM_CHAT, and only then: `pnpm db:start`.
  - The real-data database keeps its data. Nobody runs `db reset` or `stop --no-backup` on it (rule 3).

## 4. The Monday load (Mon 5 Oct, 09:00-13:00; plan 8.4)

1. Sunday: RD3. Project the fresh exports with `--previous <RD2 run>`, then review only the rows that are new or
   changed.
2. Monday:
   - With the Owner's OK, an agent posts OPEN for the load in TEAM_CHAT (rule 21).
   - Right after OPEN, close every agent session (Claude Code and the others). They stay closed until the last
     production dump.
   - Run the real-data stack, not the demo one: `pnpm db:stop`, then `node scripts/real-data-stack.mjs start`.
     `dump-production` runs pg_dump only inside its database container, and refuses while any demo container runs.
     - Plan section 4 says "R17 and production steps use no local stack"; `dump-production` is the exception, here
       and in R17's dump rehearsal.
   - Note the time of Supabase's daily backup. Allow your address under Network restrictions for the morning (8.1).
   - Once, before the first dump: download the project's CA certificate (Dashboard, Project Settings, Database, SSL
     Configuration, Download certificate) into `D:\algth-realdata\`. It is not a secret, but it stays with the rest.
   - Dump production (rule 29). The pooler host is the one the dashboard shows under Connect, Session pooler:
     `node scripts/real-data-stack.mjs dump-production --pooler-host aws-N-<region>.pooler.supabase.com --ca-cert D:\algth-realdata\<certificate>.crt`
     - TLS is checked against that certificate (verify-full), so a host with any other certificate never gets the
       password; without the file it refuses to run.
     - It asks you to retype the project ref, then the database password (not shown). It writes
       `D:\algth-realdata\backups\production-<time>.dump` and its `.sha256`, and prints `dump.bytes` and `dump.entries`.
       The dump is read back in full: the table of contents, then all the data. It is streamed in, so no copy is left
       in the container. An error line instead means there is no usable dump: do not load. A dump that fails its
       read-back is renamed `.unusable` and has no `.sha256`, and a stopped run leaves only a `.partial` file: neither
       is a backup.
     - Rehearse it before Monday on the TEST project (R17 section 2): add `--target test`, and give `--ca-cert` the
       TEST project's certificate, downloaded the same way from the TEST dashboard into any folder outside the repo.
       The dump goes to the temp folder. A TEST dump runs in the demo stack's database container, so first check that
       `docker ps --format "{{.Names}}"` shows no name that contains `algth-realdata`.
   - Then put production on the allow-list: `node scripts/real-data-stack.mjs allow-production`.
3. Section 3's second block, from cutover to verify, with `--target production` (and `--window LOAD` only on the
   teachers line, where section 3 has `--window RD1`), and
   `dump-production` (with its `--pooler-host` and `--ca-cert`) in place of each `dump` line (rule 29): a production
   dump before teachers, rooms, classes, pupils and sessions.
   - The CLI refuses production before Monday.
   - It asks for the typed project ref before any password.
   - Teachers were made in the app on Saturday; the teachers step only links them.
4. `verify` must show the values in section 3. Then an admin confirms the rates the Owner confirmed.
5. Close the window (rule 21's close checklist; no local `dump`, since the real-data DB did not change):
   ```powershell
   node scripts/real-data-stack.mjs forbid-production
   node scripts/real-data-stack.mjs stop
   docker ps --filter "name=algth-realdata" --format "{{.Names}}"
   ```
   - The `docker ps` line must print nothing.
   - Remove your address from Network restrictions.
   - Close the real-data browser profile. Then an agent posts CLOSED in TEAM_CHAT, and only then: `pnpm db:start`.
6. Afternoon:
   - spot checks on phones (admin and 3 teachers);
   - the delta list;
   - go/no-go 2 at 17:00.

## 5. Rollback before T (plan section 9)

1. Undo the load run, check it, and sweep no-login Auth users left without a profile. Section 4 took production off
   the allow-list, so these get one pair:
   ```powershell
   node scripts/real-data-stack.mjs allow-production
   node scripts/migration/cli.ts undo --run "D:\algth-realdata\migration\<load run>" --target production
   node scripts/migration/cli.ts verify --run "D:\algth-realdata\migration\<load run>" --target production
   node scripts/migration/cli.ts sweep-orphans --target production
   node scripts/real-data-stack.mjs forbid-production
   ```
   - Repeat the undo line until `undo.failed 0`. Then verify: its class, member and session counts are 0
     (`verify.classes`, `verify.members`, `verify.sessions`). Its roster-pupil and orphan counts are checked at the
     end of step 2.
   - Then run the sweep again while `orphans.failed` is above 0 or `orphans.removed` is 100 (one run removes at most
     100), and only then run forbid-production.
2. Remove the pupils added in the app since the load. 'Add pupil (no login)' does not make run items, so the undo
   leaves them in no class (health: `roster_pupils_without_class` above 0). With a deletion-request number from the
   Owner for this rollback (DR-YYYY-NNN):
   ```powershell
   node scripts/real-data-stack.mjs allow-production
   node scripts/migration/cli.ts sweep-classless --run "D:\algth-realdata\migration\<load run>" --request DR-YYYY-NNN --target production
   node scripts/migration/cli.ts verify --run "D:\algth-realdata\migration\<load run>" --target production
   node scripts/real-data-stack.mjs forbid-production
   ```
   - It purges them through E7, 25 at a time, and prints `classless.removed` and `classless.failed`. Repeat the
     sweep-classless line until `classless.failed 0`.
   - Then verify: now `verify.roster_pupils 0` and `verify.nologin_orphans_must_be_0 0`. Then run forbid-production.
     If either count is above 0, tell the agents.
3. Stay on the old sheet and form, and apply the delta list back to the old sheet.
4. Send the prepared rollback message.
5. Retry on Plan B (Wed 14 Oct).

## 5b. Rollback from T ([B] in the rollback message; plan section 9)

The rollback message's [B] line (docs/guides/announcement-and-rollback.md section 2) tells teachers that reports
already approved in the platform count. Reports that are waiting, marked "Needs changes" or still a draft, and classes
not reported yet, go in the old form. So, from the time in that message, tell the admins to stop approving (and
returning) reports in the platform. A waiting report now goes in the old form too, so a later approval would count it
twice.

## 6. Health check, morning and evening (Tue 6 to Mon 19 Oct; plan 8.6)

In a plain terminal, from `platform/` (the Owner, or the named admin beside the Owner):
1. `node scripts/real-data-stack.mjs allow-production`
2. `node scripts/migration/cli.ts health --target production`: type the project ref, then the admin email and password.
3. `node scripts/real-data-stack.mjs forbid-production`, every time, so no other command can reach production.
4. Act on the block. Paste only the `health.*` lines into TEAM_CHAT, never anything else from the screen. A remedy that
   runs the CLI on production has its own allow-production and forbid-production lines, as written below:
   - `health.attention` above 0: a must-be-0 check failed, or a count was missing or unexpected. Tell the agents the key name.
   - An `error <code>` line instead of counts: tell the agents the code.
   - `reports_waiting_over_48h`: approve or return the waiting reports.
   - `sessions_unreported_over_48h`: if the class did not meet, cancel the session; if it met at another time, move it
     (Calendar, Change this session). Then remind the teacher in the help channel.
     - A leaver with a report returned for changes may keep the account for at most 3 days after the last day, only
       to fix and resend that report (DATA_RULES 27, the Owner's exception of 30 Sep). Then the account is paused
       anyway, and a report still not approved is settled as in the next line.
     - A meeting that a teacher who has left taught, with no approved report (none, a draft, or one returned): a
       paused teacher cannot send it. For a report returned for changes, wait the 3 days above first. Cancel the
       meeting with the neutral reason 'สอนแล้ว บันทึกนอกระบบ' ('Taught; recorded outside the platform'), since
       everyone who sees the class sees the reason. No pupil names. Then tell the Owner, who settles that pay outside
       the platform.
   - `reports_returned`, `reports_draft_over_48h`: remind the teachers in the help channel.
   - `teachers_never_signed_in`: reach those teachers (cards, help channel).
   - `classes_without_session_next_7d`: check those classes in the calendar (often a week skipped for a clash). A
     closure day in the next 7 days is expected: the classes that meet that day count until it has passed.
   - `classes_sessions_end_within_14d`: the generated weeks end on Mon 2 Nov, so this starts rising on Tue 13 Oct.
     Sessions for weeks 5-8 are due by about 20 Oct (plan section 4) and must exist before Tue 3 Nov: tell the agents.
     - In a window generated again, a meeting's first planned start is never made again (K18), so a meeting that its
       teacher or an admin moved is not created twice. A slot a meeting only passed through, or a wrong week an admin
       corrected, is made normally.
     - A meeting moved exactly onto another week's regular slot takes that week's place: a window generated again
       skips that week. If an admin then adds that week by hand and the moved meeting later leaves the slot, the next
       generation makes that week's meeting again, beside the one added by hand. So for a class with such a change,
       check for a double after the weeks 5-8 extension (and after any other generation).
     - The app cannot change a class's weekly pattern. When a class changes its time for good, an admin moves its
       upcoming meetings and tells the Owner before the weeks 5-8 extension. Before that extension, ask the admins
       which classes changed time for good, and update their `weekly_pattern` first. Otherwise weeks 5-8 are made at
       the old time. After go-live this is production, and only the Owner runs production commands (DATA_RULES 8):
       the agents prepare the update (a reviewed command with no real values), and the Owner runs it in a plain
       terminal or the dashboard SQL editor. Name the classes only on this PC, never in TEAM_CHAT (DATA_RULES 7
       and 23). For such a class, generate from Tue 3 Nov only, or first check that every meeting of weeks 1-4 was
       moved.
   - Ended classes should be archived, once their last meeting is reported (Classes, Teacher and student assignments,
     Class status Archived, Save class settings). The two class keys above count active classes only.
   - `roster_pupils_without_class`: a pupil who left needs nothing; a pupil missing from a class goes back into it
     (Classes, Teacher and student assignments, Add an existing student).
   - `migration_runs_open_must_be_0`: close the run (or undo it):
     ```powershell
     node scripts/real-data-stack.mjs allow-production
     node scripts/migration/cli.ts apply --run "D:\algth-realdata\migration\<run>" --target production --step close
     node scripts/real-data-stack.mjs forbid-production
     ```
   - `pay_locks_enabled_must_be_0`: run cutover again (it sets pay locks off), always with the load run: it takes the
     go-live date from that run's plan. Never another run: a later date would move the cutover line and refuse the
     reports of every meeting before it.
     ```powershell
     node scripts/real-data-stack.mjs allow-production
     node scripts/migration/cli.ts cutover --run "D:\algth-realdata\migration\<load run>" --target production
     node scripts/real-data-stack.mjs forbid-production
     ```
     It must print `cutover.checked 1` and `cutover.go_live.2026-10-06 1` (the load run's go-live date). Any other
     date: stop and tell the agents.
   - `imports_enabled_must_be_0`: tell the agents at once; only owner SQL can change it.
   - `nologin_orphans_must_be_0` (server-wide: an orphan has no school): run the middle line again while
     `orphans.failed` is above 0 or `orphans.removed` is 100 (one run removes at most 100).
     ```powershell
     node scripts/real-data-stack.mjs allow-production
     node scripts/migration/cli.ts sweep-orphans --target production
     node scripts/real-data-stack.mjs forbid-production
     ```
   - `nologin_bad_account_must_be_0`: tell the agents at once (a no-login account lost its shape).
