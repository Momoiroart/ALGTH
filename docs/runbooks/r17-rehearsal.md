# R17: the cloud rehearsal on the TEST project (Sat 3 Oct, 08:30-11:30)

Relief R17. See MIGRATION_PLAN 8.1, go/no-go 1 (section 3) and section 10, and DATA_RULES rules 8, 24 and 33. The
whole Monday load, rehearsed at full volume on the TEST project with synthetic data only, including the undo and the
removal of no-login pupils. Every command runs from `D:\prototype1\platform` in a plain terminal, and the Owner types
it. Agents never hold the TEST project's database password or a CLI token; they only read the count lines you paste.

## 0. Before the window

- The TEST project is set up on the current reviewed commit (docs/runbooks/cloud-setup.md sections 1 to 4): the
  migrations are pushed, the functions deployed, the school bootstrapped with the `test` marker (so it stays
  unmarked), the nine provisional rates loaded, the rehearsal admin created, and the TEST site deployed.
- The repo-root `.env` holds the `TEST_` URL and publishable key. `--target test` reads them.
- The rehearsal admin's email and password are in the password manager. They are synthetic and never reused.
- A timer: go/no-go 1 needs the full run under 2 hours.

## 1. Synthetic data (no real file is involved)

```powershell
node scripts/migration/cli.ts synthetic-exports --out $env:TEMP\algth-r17
node scripts/migration/cli.ts project `
  --classdb $env:TEMP\algth-r17\classdb.csv --registrations $env:TEMP\algth-r17\registrations.csv `
  --applications $env:TEMP\algth-r17\applications.csv --feedback $env:TEMP\algth-r17\feedback.csv `
  --key $env:TEMP\algth-r17\ref-key.txt --root $env:TEMP\algth-r17 --go-live 2026-10-06 --as-of 2026-10-04
$run = (Get-ChildItem $env:TEMP\algth-r17\migration | Select-Object -Last 1).FullName
node scripts/migration/cli.ts synthetic-decide --run $run
```

- Expected: `classes.suggested 214`, `teachers 50`, `pupils 300`, `memberships 370`, `problems.slot_drift 62`,
  `clashes 11`, then `files 3` and `writes 93`. A different seed or a newer projection may shift these slightly.
- Everything stays in the system temp folder, which the CLI treats as synthetic: it refuses to send this run to the
  real-data DB or to production.

## 2. The load, step by step (time each one)

Each step asks for the rehearsal admin's email and password, then prints counts.

```powershell
node scripts/migration/cli.ts apply --run $run --target test --step teachers --window R17
node scripts/migration/cli.ts apply --run $run --target test --step rooms
node scripts/migration/cli.ts apply --run $run --target test --step classes
node scripts/migration/cli.ts apply --run $run --target test --step pupils
node scripts/migration/cli.ts apply --run $run --target test --step sessions --dry-run
node scripts/migration/cli.ts apply --run $run --target test --step sessions
node scripts/migration/cli.ts apply --run $run --target test --step close
node scripts/migration/cli.ts cutover --go-live 2026-10-06 --target test
node scripts/migration/cli.ts verify --run $run --target test
node scripts/migration/cli.ts health --target test
```

- teachers: on a synthetic target the step creates a login for each teacher the workbook loads (cards are dropped),
  then links them. With the default seed that is 47: two teachers have no login email and one has two applications,
  so they stay unloaded and their classes are skipped (`classes.teacher_unmatched`).
- sessions: the dry run writes `apply-sessions-dry-run-clashes.json`. Some synthetic clashes are expected (the
  generator makes 8 teacher clashes); the real sessions step lists the refused meetings as issues and goes on.
- verify: every `verify.*_must_be_0` line is 0, `verify.cutover_is_go_live 1`, and `verify.classes_not_algonova 0`.
- health: `health.attention 0`, and `health.teachers_never_signed_in` equals the teachers loaded, since none has signed in.

## 3. What the Owner checks in the TEST site

- Sign in as the rehearsal admin in the TEST site and time `/admin` and `/admin/classes` at this volume.
- For `/teach`: create one more teacher in the TEST site (Create a teacher account; the card is synthetic), give them
  two loaded classes under Teacher and student assignments, sign in as them in another browser profile, and time
  `/teach` and the report page.
- Spot-check 3 classes: code, branch, weekly time, dates, roster (no-login pupils show "No login").
- Try "Change this session" on one meeting and "Add pupil (no login)" in one class.

## 4. The undo and the removal of no-login pupils

```powershell
node scripts/migration/cli.ts undo --run $run --target test
node scripts/migration/cli.ts verify --run $run --target test
node scripts/migration/cli.ts sweep-orphans --target test
```

- Repeat `undo` until `undo.failed 0`; `undo-people.json` in the run folder keeps the IDs still to remove.
- After the undo, verify shows `verify.classes 0`, `verify.sessions 0`, `verify.roster_pupils 0`, and every
  `_must_be_0` line 0. `sweep-orphans` then shows `orphans.failed 0`.
- The teacher logins the rehearsal made stay in the TEST project; they are synthetic.

## 5. The production dump, rehearsed

```powershell
node scripts/real-data-stack.mjs dump-production --target test --pooler-host aws-N-<region>.pooler.supabase.com --ca-cert <TEST certificate>.crt
```

- A local stack must be running. Allow your address under the TEST project's Network restrictions first.
- The TEST project's CA certificate comes from its dashboard (Project Settings, Database, SSL Configuration). TLS is
  checked against it (verify-full): this rehearsal is the first run against a hosted pooler, so a refusal here is
  worth a message to the agents before Monday.
- It asks you to retype the TEST project ref, then the TEST database password (not shown). It prints `dump.bytes`
  and `dump.entries` (the dump read back with `pg_restore --list`), and writes the dump and its `.sha256` in the
  temp folder `algth-test-dumps`. Delete them after the check.

## 6. Report back (counts and times only)

Paste into TEAM_CHAT: the count lines of every step, the time of each step and of the whole run, the load times of
the pages, and any `error <code>` line. Never a screenshot. R17 passes when the run takes under 2 hours, verify
passes, the undo and the removal both end at 0, and the dump works.
