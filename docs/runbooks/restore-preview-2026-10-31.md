**Use this card only if you, the Owner, decide to restore. It has never been run. Agents never start it.**

# Restore card: put the preview database back to the 31 October backup

**What this does:** it puts the hosted **preview** database back to the backup you made in [release card](release-2026-10-31.md) steps 4.5 to 4.8, just before the push. It uses the same preview project and the same command-line tool as the release card. No connection string, no `psql`, nothing new to install.

**What it costs:** everything written to the preview database after the backup time is lost. See [What a restore overwrites](#what-a-restore-overwrites).

**Who does what:**
- You run every command yourself, in a plain Windows PowerShell window, in the release export folder from release card step 2.
- Agents pause from R1.1 until the cleanup in R6.1 passes. They never open `D:\algth-cloud`, the backup or the restore file, and you never send them their content.

Prepared by GPT for Relief's check. Every command, flag and message here was checked on this PC only, with the tool's own help and code and with git (see [How the commands were checked](#how-the-commands-were-checked)). Text in `<...>` is a placeholder: replace all of it, brackets included.

---

## R0: when to use this card

Use it **only when you decide to**, in your own words. An agent never starts a restore and never offers one as a quick fix.

- **A broken website alone is not a reason.** Then the database is fine: use the release card's **Rollback** (restore the last working deploy in Netlify) and stop there.
- Use this card only when **both** are true:
  1. The backup passed: release card 4.8 showed `data.sql` and `schema.sql`, each with a Length above `0`.
  2. The **database** is wrong after the push. For example, 4.9 stopped partway, or Relief's step 9 checks find that the migrations broke data or sign-in, and Relief says a forward fix is not possible today.
- If the release card stopped before 4.9, nothing was pushed and there is nothing to restore.

This card is the only exception to the release card's "don't reset" (Safety rule 6 and the 4.4 stop rule), and only on your decision.

## Safety rules for this card

1. The release card's Safety rules 1, 3, 6 and 7 still apply: one command per step, always the preview project, stop on any failure, and never use `LocalDemo!2026` on the hosted site.
2. **One destructive command only: R3.** It runs only after you type `yes` yourself, and then `y` at the tool's own question. Two other steps change something outside this PC, as in the release card: R1.2 republishes the older site in Netlify, and R1.4 logs in and links the preview project. Every other step only reads, or makes a new local file that is never overwritten.
3. **Never add `--yes`** to any command (it answers every question for you).
4. **Never run `db reset` in any other form.** Above all, never without `--sql-paths`: without it the tool loads the local test seed, which holds demo accounts with a known local password, into the hosted preview.
5. **No connection string, no password.** With `--linked` this tool makes a temporary login role (`Initialising login role...`), so no password question is expected. If one appears anyway, type the password only at that prompt in that window. Never put it in a command, a file, a saved command or a chat.
6. **Never change, move or delete the backup folder** `D:\algth-cloud\backup-2026-10-31`. R2 only reads `data.sql`.

---

## What a restore overwrites

**Lost:** everything written to the preview database since the backup time (the time you wrote down at release card 4.8). For example:
- student progress, answers and saved code;
- lesson access changes, class and room changes, swaps and approvals;
- teacher logs and reports, parent registrations and slips;
- the course SQL from release card step 6 (the 6A title fix and 6C);
- sign-ups and password changes made after the backup.

**How objects that already exist are handled:**

| What | What R3 does with it |
|---|---|
| Tables, views, functions, types and sequences in `public` and in the app's private schemas (`import_private`, `staff_password_private`, `schedule_export_private`, `history_private`, and the newer ones) | Dropped. Then rebuilt by the migrations up to the backup's version (R1.6). Some migrations put rows in (for example settings), so the restore file first empties these tables and then loads the backup rows. |
| Private schemas newer than the backup (for example `registration_private` and `slip_private`, if the dry run showed 30) | Dropped and not rebuilt. They come back with the next release. |
| Sign-in data (`auth`: users, identities, sessions) | Emptied, then loaded from the backup. Accounts made after the backup are gone. People who signed in after the backup must sign in again. |
| Row access rules (policies), in every schema | All dropped, then rebuilt by the migrations. Rules added by hand in the dashboard are **not** rebuilt. |
| Extensions | `btree_gist` is dropped and rebuilt by migration `20260927020000_operations.sql`. The others the platform needs (for example `pgcrypto`, `pg_net`, `uuid-ossp`) stay. |
| Migration history | Emptied, then rewritten up to the backup's version. |
| Storage buckets and files | **Not touched** (hand-made storage policies are dropped; see Row access rules). The `payment-slips` bucket that the push made stays, empty (uploads are off). If the backup holds a bucket or file row that still exists, the load stops on a duplicate key and nothing is loaded (R1.8 and R5). |
| The 15 server functions (release card 4.10), secrets, sign-in settings, Netlify | **Not touched.** The functions stay at the new version. If Relief's checks show one failing on the restored database, Relief writes the steps to deploy the old version's functions. They are not in this card. |

---

## Step R1: before the restore

**R1.1** Release card [step 3](release-2026-10-31.md#step-3-tell-the-agents-to-pause): post or say to the agents **"pause, cloud session starting"**.

You should see: each agent stops working until you say "cleanup passed".

**R1.2** If you uploaded a new site in release card step 7, first do the release card's **Rollback**: in Netlify, publish the last working deploy (the one before today's). Then the old site meets the old database. If you never reached step 7, skip this.

You should see: the older deploy marked **Published**.

**R1.3** Use a plain PowerShell window in the release export folder. If the window from the release card is closed, open a new one and run only release card **2.5, 2.8 and 2.12** again (never the export itself).

You should see: the prompt ends in `...\preview-source-<RELEASE_SHA>\platform>`. If 2.12 says the folder does not exist, stop and tell Relief.

**Keep this one window open from R1.3 to R6.1.** R2 and R3 need what R1.6, R2.1 and R2.2 set in it. If it closes after R2.1, stop and tell Relief.

**R1.4** Release card **4.1** (log in), **4.2** (link the **preview** project) and **4.3** (the row marked **●** is the preview). Use the same "You should see" and stop rules as in the release card.

**R1.5** Check the two backup files. This only lists them, it never opens them:
```powershell
Get-ChildItem -LiteralPath D:\algth-cloud\backup-2026-10-31 | Select-Object Name, Length, LastWriteTime
```
You should see: two rows, `data.sql` and `schema.sql`, each with a Length above `0`, and a LastWriteTime within a few minutes before the time you wrote down at release card 4.8. This card loads only `data.sql`.
- **Stop rule:** a missing file, a Length of `0`, or a LastWriteTime outside those few minutes means no restore. Go to [R6.1](#step-r6-after-the-restore) (cleanup) and tell Relief the step number and what you saw.

**R1.6** Set the version the database goes back to. Use the count you saw in the dry run at release card 4.4:

| Dry run at 4.4 showed | Paste in place of `<VERSION>` | Last migration kept |
|---|---|---|
| **30** | `20261016130000` | `20261016130000_code_cases.sql` (84 migrations) |
| **70** | `20261002180500` | `20261002180500_mixed_unpriced_course_recovery.sql` (44 migrations) |

```powershell
$restoreVersion = '<VERSION>'; if ($restoreVersion -cnotin '20261016130000', '20261002180500') { throw 'Use 20261016130000 (dry run showed 30) or 20261002180500 (dry run showed 70).' }
```
You should see: nothing. If you are not sure which count you saw, stop and ask Relief: it is in your "cleanup passed, dry run showed …" message from release card 5.7.

**R1.7** Check the migration history. This only reads:
```powershell
pnpm exec supabase migration list --linked
```
You should see: `Initialising login role...`, then a table with the columns **Local**, **Remote** and **Time (UTC)**. Every row up to and including your `<VERSION>` shows the same number under Local and Remote. Rows after it may have a Remote number (pushed) or an empty Remote (the push stopped before them). Both are fine.
- **Stop rule:** if any row up to `<VERSION>` has an empty Remote, stop. Go to R6.1 and tell Relief "R1.7, Remote missing".

**R1.8** Check the storage buckets in the dashboard (read only). First check the top bar and the address bar show the **preview** project. Then open **Storage**.

You should see: no bucket, or only `payment-slips`.
- **Stop rule:** any other bucket may also be in the backup and would clash in R3. Stop. Go to R6.1 and tell Relief "R1.8, another bucket". Do not delete it.

**R1.9** Only if the dry run showed **30**: check for old imported teacher logs (read only). In the preview dashboard (top bar and address bar show the **preview**), open **SQL Editor**, paste this one line and click **Run**:
```sql
select count(*) from public.teaching_logs where status = 'imported';
```
You should see: one row with `0`. Why: migration `20261005174500_retire_imported_teaching_logs.sql` (#63, inside the 84) adds a guard that refuses any teacher log with status `imported`, and it works even while the backup loads. One such row in the backup stops part 3 of R3.
- **Stop rule:** any number other than `0` means no restore. Go to R6.1 and tell Relief "R1.9" and the number. Do not change or delete the rows.
- If the dry run showed 70, skip R1.9: version 44 has no such guard.

---

## Step R2: build the restore file (on this PC only)

Nothing in the cloud changes in R2. The restore file is a short header that empties the app tables, followed by the exact bytes of `data.sql`. It goes in a new folder inside this export, so the tool can find it, and the backup is only read.

**R2.1** Make the restore folder:
```powershell
if (-not $previewSource) { throw 'Run 2.5 and 2.8 first.' }; $restoreDir = "$previewSource\platform\supabase\restore-2026-10-31"; if (Test-Path -LiteralPath $restoreDir) { throw 'The restore folder exists. Stop and tell Relief.' }; New-Item -ItemType Directory -Path $restoreDir | Out-Null
```
You should see: nothing. If it says the folder exists, this is a second try: stop and tell Relief. Do not delete or reuse it.

**R2.2** Set the header. Paste the whole block at once, from `$restorePrelude = @'` down to and including the last `'@` line:
```powershell
$restorePrelude = @'
set session_replication_role = replica;
-- Restore card R2: empty the app tables the migrations filled, so the backup rows can go in.
do $restore$
declare r record;
begin
  for r in
    select schemaname, tablename from pg_tables
    where schemaname in ('public', 'import_private', 'staff_password_private', 'schedule_export_private',
      'history_private', 'registration_private', 'slip_private', 'fee_private', 'sheet_private')
  loop
    execute format('truncate table %I.%I cascade', r.schemaname, r.tablename);
  end loop;
end $restore$;

'@
```
You should see: the prompt again, with no red text. The first line turns on replica mode, as `data.sql` itself does. Without it, the append-only guards (on the audit log, the import tables, the migration run steps and the history tables) refuse to be emptied, and part 3 of R3 always rolls back. The list names all eight private schemas the migrations make. A schema that does not exist at your version is simply not found, so the same block fits both 30 and 70.

**R2.3** Write the restore file. This makes a new file (it refuses to overwrite one) and copies `data.sql` into it after the header:
```powershell
if (-not $restoreDir -or -not $restorePrelude) { throw 'Run R2.1 and R2.2 in this window first.' }; $restoreFile = "$restoreDir\restore-data.sql"; $out = [IO.File]::Open($restoreFile, 'CreateNew'); try { $bytes = (New-Object Text.UTF8Encoding($false)).GetBytes($restorePrelude); $out.Write($bytes, 0, $bytes.Length); $in = [IO.File]::OpenRead('D:\algth-cloud\backup-2026-10-31\data.sql'); try { $in.CopyTo($out) } finally { $in.Dispose() } } finally { $out.Dispose() }
```
You should see: nothing. If it says `Run R2.1 and R2.2 in this window first.`, the window was closed after R2.1 (R2.1 refuses to run twice): stop and tell Relief. Any other red text means stop and tell Relief the step number and the red text.

**R2.4** Check the sizes:
```powershell
Get-Item -LiteralPath $restoreFile, D:\algth-cloud\backup-2026-10-31\data.sql | Select-Object Name, Length
```
You should see: `restore-data.sql` is bigger than `data.sql` by the header only: **546** bytes, or **559** if the paste kept Windows line endings. Any other difference means stop and tell Relief. Never open either file.

---

## Step R3: reset the preview database and load the backup

**This is the only destructive step.** Before you type `yes`, be sure you accept losing everything listed in [What a restore overwrites](#what-a-restore-overwrites).

**R3.1** Run this as one line. It checks the folder, the restore file and the version first, then asks you:
```powershell
if ((Get-Location).Path -ne "$previewSource\platform") { throw 'Run 2.12 first.' }; if (-not (Test-Path -LiteralPath "$previewSource\platform\supabase\restore-2026-10-31\restore-data.sql")) { throw 'Do R2 first.' }; if ($restoreVersion -cnotin '20261016130000', '20261002180500') { throw 'Do R1.6 first.' }; if ((Read-Host 'Type yes to reset the preview database and load the backup') -ceq 'yes') { pnpm exec supabase db reset --linked --version $restoreVersion --sql-paths ./restore-2026-10-31/restore-data.sql } else { 'Stopped. Nothing changed.' }
```
You should see, in this order:
1. `Type yes to reset the preview database and load the backup:` Type **`yes`** (lowercase) and press Enter. Anything else prints `Stopped. Nothing changed.`
2. `WARNING: --sql-paths overrides [db.seed].sql_paths and seeds the remote database selected by --linked or --db-url.` This is expected: it means the backup is loaded instead of the test seed.
3. Maybe `Initialising login role...`. This is normal.
4. The tool's own question, `Do you want to reset the remote database?`. Type **`y`** and press Enter (the default is No). If you answer No, nothing changes. The tool may then print a red line that says it was cancelled (the word may be spelled `canceled`). That is not a failure: go to [R6.1](#step-r6-after-the-restore), not R5.
5. `Resetting remote database to version: 20261016130000` (or `20261002180500`).
6. `Applying migration ...` lines, one per migration: **84** lines if you saw 30, **44** if you saw 70. The first is `20260926000000_platform_health.sql` and the last is your `<VERSION>` file.
7. A line that starts `Seeding data from` and ends with `restore-data.sql...`. This can take a few minutes for a big backup.
8. The prompt comes back with no red text. This version of the tool prints no "Finished" line here.

**Stop rule:** any red text, or a `WARN:` line that says `no files matched pattern`, means go to [R5](#step-r5-if-r3-stops). Do not run R3 again. **One exception:** a red line about cancelling, right after you answered No at item 4, means nothing changed: go to R6.1, not R5.

**How R3 handles errors.** The tool works in three parts and stops at the first error. It never goes on to the next part.
1. **Removing the old objects:** one transaction. If it fails, nothing changed.
2. **The migrations:** one at a time, each kept when it finishes. If one fails, the earlier ones stay.
3. **The restore file (header + backup):** one transaction (`BEGIN` … `COMMIT`). Its first line turns on replica mode, so the append-only guards do not stop the emptying. The first error rolls back the whole file, so the data is never half-loaded.

So R3 is **not** one transaction from start to end: the tool has no such mode. If it stops in part 2 or 3, the preview has the old structure but **no data**, and nobody can sign in. The backup is unchanged, so R3 can run again once Relief knows the cause. It starts by removing everything again.

---

## Step R4: check the restore

**R4.1** Check the migration history (read only):
```powershell
pnpm exec supabase migration list --linked
```
You should see: every row up to and including your `<VERSION>` has the same number under Local and Remote, and every row after it has an **empty** Remote. Anything else means stop, go to R6.1 and tell Relief "R4.1" and what you saw.

**R4.2** In the preview dashboard (top bar and address bar show the **preview**), open **Authentication › Users**.

You should see: your hosted preview accounts from the release card's [Accounts](release-2026-10-31.md#accounts) list, and **no** account that starts with `demo.`.
- An empty list means stop, go to R6.1 and tell Relief "R4.2, no users".
- Any account that starts with `demo.` means the local test seed was loaded: stop, go to R6.1 and tell Relief "R4.2, demo accounts".

Then go to [R6](#step-r6-after-the-restore).

---

## Step R5: if R3 stops

1. Do **not** run R3 again and do not try anything else.
2. Write down where it stopped:
   - before `Resetting remote database`: nothing changed;
   - during the `Applying migration` lines: part 2, structure part-built, no data;
   - after `Seeding data from`: part 3, structure built, the load rolled back, no data;
   - a `WARN: ... no files matched pattern` line: the reset ran but the backup was **not** loaded, no data.
3. Do [R6.1](#step-r6-after-the-restore) (cleanup).
4. Tell Relief only: "R3 stopped", the last normal line before the problem, and the red text. Never send keys, refs or other cloud output.

Relief writes the next steps with GPT. For example, a `duplicate key` on a storage row means a hand-made bucket or file clashed (see R1.8). Then you decide whether to run R1 and R3 again. Until R3 finishes, the hosted preview has no accounts.

---

## Step R6: after the restore

**R6.1** Do release card [step 5](release-2026-10-31.md#step-5-cleanup-always-do-this-even-after-a-failure) (5.1 to 5.7), always, even after R5. In 5.7, tell the agents only **"cleanup passed, restore finished"**, or **"cleanup passed, restore stopped at R…"** with the step number. Agents may resume now.

**R6.2** Leave `D:\algth-cloud\backup-2026-10-31` and the restore folder as they are. The restore file holds a full copy of the preview data, so keep it in `D:\algth-cloud` with the backup. You decide later when to tidy `D:\algth-cloud`. Agents never open it.

**R6.3** Release card [step 9](release-2026-10-31.md#step-9-hosted-checks-relief-runs-them-you-sign-in): Relief runs the hosted checks, and you sign in each role yourself. **Checks 1, 2, 6 and 8 always run**, unchanged (check 2 is the `LocalDemo!2026` refusal). Relief changes the checks that include what this release adds to the old version's checks: checks 4 and 5 (the HKICO courses and the POSN Python title fix), and 7 if the dry run showed 70 (class setup and swaps came in migrations #80 to #83, above 44). Nothing counts as restored until Relief's hosted pack is written.

**R6.4** A later release try needs a **new** backup folder name. Release card 4.5 refuses `backup-2026-10-31` because it exists, so Relief updates card 4.5 to 4.8 first.

---

## How the commands were checked

All on this PC, with no cloud command, no `psql` and no connection string. Nothing in this card has been run.

**The tool:** Supabase CLI **2.118.0**, the version in the platform lockfile. Checked with `supabase db reset --help` and `supabase migration list --help`, and by reading the tool's own code on this PC.
- `db reset --linked` asks `Do you want to reset the remote database?` (default No). The global `--yes` would skip that question.
- `--version` keeps the migrations up to and including that number. It refuses a number with no local file (`glob supabase/migrations/<VERSION>_*.sql: file does not exist`) and a bad number (`invalid version number`).
- `--sql-paths` replaces the seed list and turns seeding on. With `--linked` it prints the WARNING in R3.1. `--no-seed` cannot be used with it.
- The seed path is read relative to the `supabase` folder, the same way as `./seed/10_core.sql` in `config.toml`. The tool looks for the file only after the reset has started: that is why R3.1 checks it first, and why `no files matched pattern` is in R5.
- Part 1 runs as `BEGIN` … `COMMIT`. It drops the app's schemas, every object in `public` and every policy in every schema. It empties `auth` and `supabase_functions` (except their own migration tables) and the migration history, and leaves storage alone.
- Each migration runs and is kept on its own. Each seed file runs as `BEGIN` … `COMMIT`, with `ROLLBACK` on the first error.
- The seed reader handles `do $name$ … $name$` blocks: `seed/10_core.sql` uses `do $seed$` and loads in every local reset.
- With no password, `--linked` prints `Initialising login role...` and uses a temporary login role.
- The 4.7 data backup starts with `SET session_replication_role = replica;` (triggers and foreign keys off while loading). It turns pg_dump's `\restrict` lines into comments, ends with `RESET ALL;`, and leaves out the migration history tables, so this tool can load it.

**git, on `e3fd8ce5`:**
- 114 migrations. The 84th is `20261016130000_code_cases.sql` (the 17 October release, `ccbeb338`) and the 44th is `20261002180500_mixed_unpriced_course_recovery.sql` (`2a87486`).
- The eight private schemas in R2.2 are all the `create schema` lines in the migrations.
- Only `20261019150000_payment_slips.sql` makes a storage bucket. It uses `on conflict (id) do update`, so a later push still works with the bucket left in place.
- No migration writes into `auth`, and none uses `pg_cron` or `net.http`.
- Every BEFORE TRUNCATE guard keeps the default firing mode, so it does not fire in replica mode: `audit_log_no_truncate` (`20260927010000_audit.sql`), the four `no_truncate_import_*` (`20260929060000_import_staging.sql`), `migration_run_steps_no_truncate` (`20261005120000`), and the `history_private` and `erased_refs` ones (`20261005150000`, whose header says so). That is why R2.2 starts with replica mode.
- The `enable always` triggers fire even in replica mode. All but one fire only on update or delete. The one that fires on insert is `guard_retired_imported_log` on `public.teaching_logs` (`20261005174500`, #63): that is R1.9.

---

## Not checked

1. **Never run by GPT, not even locally.** Before PASS, Relief rehearses the R2 header and the data load locally, in a rolled-back transaction on synthetic data (no reset, no hosted call). A local reset (`--local`) takes the tool's local path and never runs the remote drop, so no local rehearsal covers part 1 of R3.
2. **Hosted permissions** of the temporary login role: emptying and filling the `auth` tables, and `SET session_replication_role`. If either is refused, part 1 or part 3 stops with `permission denied` (R5).
3. **Rows the reset does not empty:** storage (R1.8 checks buckets only, not files), and `net` or `cron` rows if the dashboard or a webhook made any. A clash stops part 3 (R5).
4. **Backup size** and how long part 3 takes.
5. The exact wording and colours of the tool's question and its error lines on the hosted project.
6. Whether the old Netlify deploy works with the restored database. It worked with that database before the push. It has not been tested after a restore.
7. The 15 server functions stay at the new version and are not tested against the old database.
8. Changes made by hand in the dashboard since 17 October (policies, buckets, settings): agents cannot see them, and this card does not rebuild them. `schema.sql` holds them, and this card does not use it.
9. If Supabase updates its sign-in service between the backup and the restore, the `auth` columns may differ and part 3 may stop.
10. R2.4's 546 and 559 bytes were counted from this card's text (14 header lines, with Unix or Windows line endings), not measured in a real PowerShell paste.
11. **Old imported teacher logs (30 case).** R1.9 reads today's preview database, not the backup. A row with status `imported` that was in the backup but deleted after it would still stop part 3 with `Imported teaching logs are retired` (R5).
