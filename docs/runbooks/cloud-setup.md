# Cloud setup: the TEST project, then production

Relief R11. See MIGRATION_PLAN 8.1 and DATA_RULES rules 8 and 34. The TEST project comes first, for the synthetic
rehearsal R17 (Sat 08:30). The production base setup is the same run with the production values in section 7, and
only with the Owner's OK.

## 0. Rules for every cloud step

- **The Owner types every command below in a plain terminal (Windows Terminal or PowerShell), never through an
  agent.** A `!` command in an agent session puts the prompt and its output into the transcript.
- **Keep the terminal outside the repo:** use `D:\algth-cloud`, or the clean deployment export below. Absolute script
  paths let the reviewed tools find the public project configuration without changing the terminal's folder.
- **Pause the agents before `supabase login` and resume them only after `supabase logout`.** The login token opens
  every project of the Supabase account, production included. Section 2's final logout check confirms it is gone.
- **Nothing here goes into chat.** No key, password, token, project ref, or screenshot of the dashboard. Paste back
  only the lines the steps name, such as `build.problems 0`.
- **Never `supabase link` inside `D:\prototype1`.** Work in the export folder of one reviewed commit. The reviewing
  assistant names the Owner-approved combined commit in chat; do not substitute an unreviewed branch or `HEAD`.
- **Never `db push --include-seed`.** The seeds hold the demo accounts and their public password.

Before you start:
- Use Node **24.x** and pnpm **10.34.5**, the versions required by `platform/package.json`.
- Confirm the approved `<sha>` and the Owner terminal window. The source checkout used by absolute script paths
  must be on that same commit. See the [TEST preflight checklist](../reviews/2026-10-01-test-preflight.md).
- The repo-root `.env` holds `TEST_VITE_SUPABASE_URL`, `TEST_VITE_SUPABASE_PUBLISHABLE_KEY`,
  `PROD_VITE_SUPABASE_URL` and `PROD_VITE_SUPABASE_PUBLISHABLE_KEY`.
- The TEST project's database password is in your password manager.
- In the commands below, `<sha>` is the reviewed commit, `<test-ref>` is the 20 letters in the TEST project URL, and
  `<test-site>` is the TEST site on Netlify.

## 1. Dashboard settings (TEST project)

1. Project settings > General: the region is Southeast Asia (Singapore).
2. Authentication > Sign In / Providers > Email: sign-ups **off** ("Allow new users to sign up" off).
3. Authentication > Settings (Passwords and Sessions):
   - minimum password length **10**;
   - "Secure password change" **on**;
   - "Require current password when changing password" **on** (Owner 30 Sep; MIGRATION_PLAN 8.1). That is the name
     Supabase's Password security guide gives it; the dashboard switch sits with the password settings or next to
     "Secure password change", and its own words may differ slightly. Our functions change passwords with the admin
     API, so nothing of ours is affected;
   - leaked-password protection **on**;
   - an inactivity timeout (proposal: 12 hours).
   - GoTrue's update-user path skips the Edge minimum, so this setting is the real floor.
4. Authentication > URL Configuration: the Site URL is `https://<test-site>.netlify.app`. The redirect URLs list
   holds that address only.
5. Leave the JWT expiry at 3600 seconds.
6. Database > Backups: daily backups on (Pro plan).
7. Settings > Data API: exposed schemas `public` only (plus `graphql_public` if it is listed; nothing else).

## 2. Database and functions (terminal)

```powershell
mkdir D:\algth-cloud -Force
cd D:\algth-cloud
node --version
pnpm --version
git -C D:\prototype1 archive --format=zip -o D:\algth-cloud\deploy-<sha>.zip <sha> platform
Expand-Archive D:\algth-cloud\deploy-<sha>.zip D:\algth-cloud\deploy-<sha>
cd D:\algth-cloud\deploy-<sha>\platform
pnpm install --offline --frozen-lockfile
npx supabase login
npx supabase link --project-ref <test-ref>
npx supabase db push --dry-run
```

1. Pause the agents before `supabase login`. It opens the browser.
2. `supabase link` asks for the TEST database password: take it from the password manager.
3. `db push --dry-run` lists the migrations it would apply. Check that the list matches the files in
   `supabase\migrations` and that no seed file is listed. Then:

```powershell
npx supabase db push
npx supabase functions deploy
npx supabase secrets set ALLOWED_ORIGINS=https://<test-site>.netlify.app
npx supabase unlink
npx supabase logout
npx supabase projects list
```

4. `functions deploy` with no name deploys every function in `supabase\functions`. Each one checks the sign-in
   itself, so the gateway's JWT check is off in `config.toml` (it rejects the new ES256 tokens; Supabase issues
   41691, 42244 and 42810).
5. `ALLOWED_ORIGINS` is the only secret to set. `STUDENT_LOGIN_DOMAIN` keeps its default, which the web app also
   uses.
6. The last command must fail with "Access token not provided". Only then resume the agents.
7. Keep the export for section 3's bootstrap. Afterwards, delete `D:\algth-cloud\deploy-<sha>` and its zip;
   its `supabase\.temp` holds the project ref. For an incremental deploy with no bootstrap, delete it after logout.

## 3. School bootstrap (dashboard SQL editor)

Each block runs as one query, so it is one transaction. Use the bootstrap files from the same reviewed `<sha>`
export: `platform\supabase\bootstrap\`.

1. School and settings: paste this line, then the whole of `school.sql`, and press Run.
   ```sql
   select set_config('algth.marker', 'test', true), set_config('algth.org_name', 'Algorithmics Thailand', true);
   ```
   On the TEST project the marker is `test`. The school stays unmarked, because the synthetic rehearsal refuses any
   marked target. Production uses `production` (section 7).
2. Pay rates: paste the whole of `pay_rates.sql` and press Run. The nine provisional rates load unconfirmed, from
   1 October 2026.
3. The admin account:
   - Authentication > Users > Add user: the rehearsal admin's email and a 16+ character password from the password
     manager, with "Auto Confirm User" on.
   - Copy the new user's ID.
   - Paste this line, then the whole of `admin.sql`, and press Run:
   ```sql
   select set_config('algth.admin_user', '<user id>', true), set_config('algth.admin_name', 'Rehearsal Admin', true);
   ```
4. Check:
   ```sql
   select (select count(*) from public.orgs) as schools, s.real_data_marker is null as unmarked, s.imports_enabled, s.pay_locks_enabled,
     (select count(*) from public.pay_rates where confirmed_at is null) as unconfirmed_rates from public.ops_settings s;
   ```
   Expected: `1, true, false, false, 9`.
5. Advisors > Security Advisor: 0 errors. Read every warning and tell Relief about it in words (no screenshot).

## 4. Web app build and deploy (terminal, then Netlify)

```powershell
cd D:\algth-cloud
node D:\prototype1\platform\scripts\cloud-build.mjs --target test --commit <sha>
```

- The script builds from a clean export of `<sha>` in `D:\algth-cloud\test-<first 12 SHA characters>`. It uses only the TEST URL and
  publishable key. It adds the Netlify `_headers` (CSP: the app may contact only the TEST project; no referrer; no
  framing) and ships the `_redirects` file.
- It then checks the bundle: no local address, no secret or service key, no production project, and the TEST project
  present.
- Paste back only `build.problems 0`.
- In Netlify, open the TEST site > Deploys, and drag the folder printed after `build.folder` onto the page.
- Then open `https://<test-site>.netlify.app`, sign in as the rehearsal admin, and check that the admin pages load.

## 5. What agents may do with the TEST project

- The TEST project holds synthetic data only. The migration CLI reaches it for R17 with `--target test`.
- Agents still never hold its database password or a CLI token. Every command in sections 2 and 3 stays with the
  Owner.

## 6. After a new reviewed commit

Repeat section 2 from the export with the new `<sha>`. `db push` applies only the new migrations. Then repeat
section 4. Do not repeat the bootstrap.

## 7. Production (base setup Thu or Fri, with the Owner's OK; the load on Monday)

Same steps, with these differences:
- the production ref and database password;
- `ALLOWED_ORIGINS` = the production site's address only;
- marker `production` in step 3.1;
- the admin is the Owner's own account, with TOTP MFA set up before the history load (plan 8.1);
- the build uses `--target production`.
- section 1 applies in full (sign-ups off, the minimum of 10, "Secure password change" and "Require current password
  when changing password" on, leaked-password protection on, the inactivity timeout), except step 4: the Site URL and
  the only redirect URL are the production site's address (plan 8.1).

On Saturday, only section 2 runs again (an incremental `db push` and the functions deploy), then section 4.

Then, still on Saturday and before any real data, the no-login check runs on production once (MIGRATION_PLAN K17, rule 33;
Claude 30 Sep 07:31). One terminal only. Note the time of the check. It asks you to retype the project ref, then the
admin's email and password:

```powershell
cd D:\algth-cloud
node D:\prototype1\platform\scripts\real-data-stack.mjs allow-production
node D:\prototype1\platform\scripts\migration\cli.ts nologin-check --target production --run D:\algth-realdata\migration\<latest run>
node D:\prototype1\platform\scripts\real-data-stack.mjs forbid-production
```

- Run forbid-production whatever the ending.
- It must end with `nologin.refused 6`, `nologin.removed 1` and `ok`. Any other ending: no load on production. Post the
  output to the team, and do not run it again, except as below.
- If the check is stopped (Ctrl+C or a closed window) during E7's wait, it prints nothing. Let it run until its last
  line (the waits alone take 7 s). If it was stopped anyway, run the three node commands again at once. If that rerun ends in
  `ok`, then run the three node commands with `node D:\prototype1\platform\scripts\migration\cli.ts health --target production` as the middle command:
  if `roster_pupils_without_class` is above 0, run `sweep-classless` as below; if it is 0, nothing more. A
  `nologin.removed 0` here means stop and post the output, with no second rerun and no load.
- `nologin.removed 0` (E7 did not remove it in 3 tries) leaves a 'Check Pupil' with no login in no class (nobody can
  sign in as it). The way out: right away, run the three node commands again (never after `nologin_not_refused`). A pupil
  that still holds the ref is removed first, and `nologin.leftover 1` prints. That one rerun has three results:
  - `ok` with `nologin.leftover 1`: done.
  - `ok` without a `nologin.leftover` line: the ref is gone (its Auth delete had failed), so on Monday, before the
    load's first step, run `sweep-classless` with the Owner's DR number (before the first load every classless pupil
    is a check pupil). Production takes it only from the day before go-live (Monday). Run it after allow-production:
    `node D:\prototype1\platform\scripts\migration\cli.ts sweep-classless --run D:\algth-realdata\migration\<latest run> --request DR-YYYY-NNN --target production`
  - `nologin.removed 0` again: stop, post the output, no load.
- It works only from 3 days before the run's go-live to the day before it.
- It records a synthetic pupil, 'Check Pupil' (ref `new:000000000000c4ec`), and removes it with reason undo. Its audit
  rows hold IDs and counts only, never the name or the ref: E5 writes `person.recorded_without_login` (rows 1,
  created 1, and the pupil's ID), and E7 writes `person.purged` for that ID (no request number, reason undo, total 1).
  They hold no personal data, and the time you noted shows they are the check's.
