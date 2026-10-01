# R17: the cloud rehearsal on the TEST project (Sat 3 Oct, 08:30-11:30)

Relief R17. See MIGRATION_PLAN 8.1, go/no-go 1 (section 3) and section 10, and DATA_RULES rules 8, 24 and 33. The
whole Monday load, rehearsed at full volume on the TEST project with synthetic data only, including the undo and the
removal of no-login pupils. Every command runs from `D:\algth-cloud` in a plain terminal, using the absolute reviewed
script paths below, and the Owner types it. Agents never hold the TEST project's database password or a CLI token;
they only read the count lines you paste.

**Scenario, not a confirmed launch date:** the existing commands rehearse go-live **6 October**, using the generator's
**4 October** snapshot. The proposed **14 October** launch needs the Owner's date/window decision and a reviewed
rehearsal scenario with fresh counts. The generator currently fixes its snapshot at 4 October; `synthetic-exports`
has no `--as-of` option. Changing only the projection dates is not evidence that a new scenario has been validated.

## 0. Before the window

- The TEST project is set up on the current reviewed commit (docs/runbooks/cloud-setup.md sections 1 to 4): the
  migrations are pushed, the functions deployed, the school bootstrapped with the `test` marker (so it stays
  unmarked), the nine provisional rates loaded, the rehearsal admin created, and the TEST site deployed.
- Use Node **24.x** and pnpm **10.34.5**. Confirm the [Owner TEST preflight](../reviews/2026-10-01-test-preflight.md).
- The source checkout is on that same commit, so the CLI runs the code the TEST project runs. `git -C D:\prototype1 rev-parse HEAD`
  prints the `<sha>` the TEST project was set up from (the commit named in TEAM_CHAT).
- TEST holds no account left from earlier runs. In the TEST dashboard's SQL editor, this prints `0` (if not, tell
  the agents before you go on):
  ```sql
  select count(*) from auth.users where lower(email) like '%@example.test'
    or lower(email) like '%@students.algorithmics.invalid' or lower(email) like '%@nologin.algorithmics.invalid';
  ```
- No REAL-DATA WINDOW is open: in TEAM_CHAT, the last OPEN has its CLOSED (DATA_RULES rule 21).
- Reserve the demo DB container for the TEST dump. R17 cannot overlap RD1/RD2 or any private-stack window: the dump
  runs in the demo container, and refuses a running real-data container. It does not load the workbook into the
  demo DB. MIGRATION_PLAN's older "no local stack" summary does not remove this dump requirement.
- The TEST project's Authentication settings match cloud-setup.md section 1, including "Secure password change" and
  "Require current password when changing password" (Owner 30 Sep), so the rehearsal runs with the live project's
  password rules.
- Type the credentials at every prompt. Never pipe them in, and never put them on a command line or in an env var.
- E1-E4 and G1: go/no-go 1 needs them tested in every database that holds a no-login pupil, and TEST holds some from
  section 3 on. Before section 1, run the live check on TEST. One terminal only. It asks for the rehearsal admin's
  email and password:
  ```powershell
  cd D:\algth-cloud
  node D:\prototype1\platform\scripts\migration\cli.ts nologin-check --target test
  ```
  It must end with `nologin.refused 6`, `nologin.removed 1` and `ok`. Any other ending stops the rehearsal: post the
  output to the team, and do not run it again, except as below. E3 and E4 are covered
  by the reviewed commit's Edge tests, because trying them live would make a login if they were broken. Section 4's
  spot check shows the site side: a no-login pupil shows "No login", with no reset, invite, freeze or pause.
  - If the check is stopped (Ctrl+C or a closed window) during E7's wait, it prints nothing. Let it run until its
    last line (the waits alone take 7 s). If it was stopped anyway, run nologin-check again at once. If that rerun
    ends in `ok`, then run `node D:\prototype1\platform\scripts\migration\cli.ts health --target test`: if `roster_pupils_without_class` is
    above 0, run `sweep-classless` as below; if it is 0, nothing more. A `nologin.removed 0` here means stop and post
    the output, with no second rerun and no load.
  - `nologin.removed 0` (E7 did not remove it in 3 tries) leaves a 'Check Pupil' with no login in no class (nobody
    can sign in as it). Right away, run nologin-check once more (never after `nologin_not_refused`). A pupil that
    still holds the ref is removed first, and `nologin.leftover 1` prints. That one rerun has three results:
    - `ok` with `nologin.leftover 1`: done.
    - `ok` without a `nologin.leftover` line: the ref is gone (its Auth delete had failed), so before the first
      load (section 3), run `sweep-classless` with section 1's `$run` and the Owner's DR number (before the first
      load every classless pupil is a check pupil):
      `node D:\prototype1\platform\scripts\migration\cli.ts sweep-classless --run $run --request DR-YYYY-NNN --target test`
    - `nologin.removed 0` again: stop, post the output, no load.
- The repo-root `.env` holds the `TEST_` URL and publishable key. `--target test` reads them.
- The rehearsal admin's email and password are in the password manager. They are synthetic and never reused.
- A timer. The timed run is Monday's part: sections 2 and 3, from the dump command to the health line. Go/no-go 1
  needs it under 2 hours.

## 1. Synthetic data (no real file is involved)

```powershell
cd D:\algth-cloud
node D:\prototype1\platform\scripts\migration\cli.ts synthetic-exports --out $env:TEMP\algth-r17
node D:\prototype1\platform\scripts\migration\cli.ts project `
  --classdb $env:TEMP\algth-r17\classdb.csv --registrations $env:TEMP\algth-r17\registrations.csv `
  --applications $env:TEMP\algth-r17\applications.csv --feedback $env:TEMP\algth-r17\feedback.csv `
  --key $env:TEMP\algth-r17\ref-key.txt --root $env:TEMP\algth-r17 --go-live 2026-10-06 --as-of 2026-10-04
$run = (Get-ChildItem $env:TEMP\algth-r17\migration -Directory | Sort-Object Name | Select-Object -Last 1).FullName
node D:\prototype1\platform\scripts\migration\cli.ts synthetic-decide --run $run
Set-Content -Path $env:TEMP\algth-r17\closure-days.txt -Value '2026-10-13', '2026-10-23' -Encoding ascii
```

- Expected: `classes.suggested 214`, `teachers 50`, `pupils 300`, `memberships 370`, `problems.slot_drift 62`,
  `clashes 11`, then `files 3` and `writes 93`. A different seed or a newer projection may shift these slightly.
- `closure-days.txt` holds the rehearsal's closure days, one per line: 13 and 23 Oct, the holidays plan D8 names.
  Section 3's sessions steps skip them.
- Everything stays in the system temp folder, which the CLI treats as synthetic: it refuses to send this run to the
  real-data DB or to production.

Then, still before the timer, make one teacher login in the app, as the Owner makes the real ones on Saturday (plan
8.3):
- In the TEST site, as the rehearsal admin: Classes, Teacher accounts, Create a teacher account, with the email
  `teacher03@r17-rehearsal.test` and the display name `ครูทดสอบ03`.
- The workbook loads this teacher, so section 3's teachers step only links this login: Monday's link-only path.
- Keep the card's password in the password manager (it is synthetic). Section 4 signs in with it.

## 2. The dump, first (the timed run starts here)

Monday's load starts with a production dump (plan 8.4 step 4), so the rehearsal does too. Before you start the timer:

- The demo stack runs and the real-data stack does not: a TEST dump runs pg_dump in the demo stack's database
  container. This must list `supabase_db_algorithmics-thailand` and no name that contains `algth-realdata`:
  ```powershell
  docker ps --format "{{.Names}}"
  ```
  If the demo stack is stopped, have the root assistant arrange an exclusive demo window, then the Owner runs
  `node D:\prototype1\platform\scripts\local-supabase.mjs start` from `D:\algth-cloud` before the timer.
- Allow your address under the TEST project's Network restrictions.
- Download the TEST project's CA certificate: TEST dashboard > Project Settings > Database > SSL Configuration >
  Download certificate. Save it in any folder outside the repo. It is not a secret.
- The pooler host is the one the TEST dashboard shows under Connect, Session pooler.
- In the command, give `--ca-cert` the certificate's full path (for example `C:\Users\<you>\Documents\test-ca.crt`).

Start the timer, then:

```powershell
node D:\prototype1\platform\scripts\real-data-stack.mjs dump-production --target test --pooler-host aws-N-<region>.pooler.supabase.com --ca-cert "<folder outside the repo>\<TEST certificate>.crt"
```

- It asks you to retype the TEST project ref, then the TEST database password (not shown).
- TLS is checked against the certificate (verify-full). This rehearsal is the first run against a hosted pooler, so a
  refusal here is worth a message to the agents before Monday.
- It prints `dump.bytes` and `dump.entries`, and writes the dump and its `.sha256` in the temp folder
  `algth-test-dumps`. The dump is read back in full: the table of contents, then all the data. It is streamed in, so
  no copy is left in the container. A dump that fails its read-back is renamed `.unusable` and has no `.sha256`, and
  a stopped run leaves only a `.partial` file: neither is a backup.
- The check: `dump.bytes` and `dump.entries` are both above 0, and this prints `True` (the SHA-256 matches):
  ```powershell
  $dump = (Get-ChildItem $env:TEMP\algth-test-dumps\*.dump | Select-Object -Last 1).FullName
  (Get-FileHash -Algorithm SHA256 $dump).Hash -eq (Get-Content "$dump.sha256").Split(' ')[0]
  ```
- Then delete both files (`Remove-Item $dump, "$dump.sha256"`), and remove your address from the TEST project's
  Network restrictions.

## 3. The load, step by step (time each one)

Each step asks for the rehearsal admin's email and password, then prints counts.

```powershell
node D:\prototype1\platform\scripts\migration\cli.ts cutover --run $run --target test
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step teachers --window R17
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step rooms
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step classes
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step pupils
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step sessions --dry-run --closure-days $env:TEMP\algth-r17\closure-days.txt
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step sessions --closure-days $env:TEMP\algth-r17\closure-days.txt
node D:\prototype1\platform\scripts\migration\cli.ts apply --run $run --target test --step close
node D:\prototype1\platform\scripts\migration\cli.ts verify --run $run --target test --registrations $env:TEMP\algth-r17\registrations.csv
node D:\prototype1\platform\scripts\migration\cli.ts health --target test
```

- teachers: on a synthetic target the step creates a login for each teacher the workbook loads (cards are dropped),
  then links them. With the default seed that is 47: two teachers have no login email and one has two applications,
  so they stay unloaded and their classes are skipped (`classes.teacher_unmatched`).
  - teacher03 already has a login (section 1), so it counts under `teachers.existing` and is only linked. Expect
    `teachers.linked 47`.
- sessions: the dry run writes `apply-sessions-dry-run-clashes.json`. Some synthetic clashes are expected (the
  generator makes 8 teacher clashes).
  - The real step skips each clashing meeting, lists it in `apply-sessions-clashes.json`, and goes on. A class the
    server refuses as a whole goes to `apply-sessions-issues.json`.
  - Both runs skip the closure days, so the real step's `sessions.closed_days` is above 0.
- verify: every `verify.*_must_be_0` line is 0, `verify.cutover_is_go_live 1`, and `verify.classes_not_algonova 0`.
  With the registrations file it also prints the privacy counts: every `privacy.*` line is 0.
- health: `health.attention 0`, and `health.teachers_never_signed_in` equals the teachers loaded, since none has
  signed in.
  - `health.classes_without_session_next_7d` is high, and that is expected in R17: no meeting is generated before
    go-live (6 Oct), so each class whose first meeting is more than 7 days away counts. It does not add to
    `health.attention`.

To start again after a stop:
- A step that stopped part way resumes: run its line again.
- To start the whole rehearsal again, run section 5 until `undo.failed 0`. Then project again with section 1's
  `project`, `$run` and `synthetic-decide` lines, because an undone run cannot be applied again (`synthetic-exports`
  is not repeated: it never writes over its files). Then start from section 3. The teachers step now counts all 47
  logins under `teachers.existing`.

## 4. What the Owner checks in the TEST site

- Sign in as the rehearsal admin in the TEST site and time `/admin` and `/admin/classes` at this volume.
- For `/teach`: sign in as teacher03 (the card from section 1) in another browser profile, and change the password
  if the site asks. teacher03's own classes and meetings were loaded, so time `/teach`, the calendar
  (`/teach/calendar`; the meetings start on 6 Oct) and the report page. The report page lists only meetings that have
  started, so before 6 Oct it is empty: time its load only.
- Spot-check 3 classes: code, branch, weekly time, dates, roster (no-login pupils show "No login").
- Try "Change this session" on one meeting.
- Leave out "Add pupil (no login)": a pupil added in the app is not a run item, so the undo would not remove it and
  section 5 could not end at 0. The W4 browser gate covers that flow.

## 5. The undo and the removal of no-login pupils

```powershell
node D:\prototype1\platform\scripts\migration\cli.ts undo --run $run --target test
node D:\prototype1\platform\scripts\migration\cli.ts sweep-orphans --target test
node D:\prototype1\platform\scripts\migration\cli.ts verify --run $run --target test
```

- Repeat `undo` until `undo.failed 0`; `undo-people.json` in the run folder keeps the IDs still to remove.
- Then repeat `sweep-orphans` while `orphans.failed` is above 0 or `orphans.removed` is 100 (one run removes at most
  100), as in migration-runs section 5.
- Verify comes last: `verify.classes 0`, `verify.sessions 0`, `verify.roster_pupils 0`, and every `_must_be_0` line 0.
- The teacher logins the rehearsal made (teacher03's too) stay in the TEST project; they are synthetic.

## 6. Optional: load again for the walkthrough

After section 5, TEST is empty. The admin walkthrough (plan 8.6: the Owner and the named admin, on the test site,
before go/no-go 2) needs a loaded school:
- Project again with section 1's `project`, `$run` and `synthetic-decide` lines (an undone run cannot be applied
  again).
- Run section 3's block again, without the timer, and do not undo it.
- Before any later rehearsal on TEST, undo it (section 5). Pupils added in the app during the walkthrough are not run
  items, so the undo leaves them, and section 0's account check counts them.

## 7. Report back (counts and times only)

Paste into TEAM_CHAT: the count lines of every step, the time of each step (the dump's too: Monday has five) and of
the whole timed run, the load times of the pages, the dump check's `True`, and any `error <code>` line. Never a
screenshot. R17 passes when the timed run takes under 2 hours, verify passes, the undo and the removal both end at 0,
and the dump passes its check.
