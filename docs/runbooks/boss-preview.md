# Boss preview: current build, fictional data only

Owner approved B1–B3 in GPT's session on 1 October 2026: a **separate Supabase preview**, the Owner's Netlify site, and an Owner cloud session. The Owner expects to return around **05:00 Bangkok, Friday 2 October**. The requested trial is **noon Bangkok, 2 October**. These are targets, not evidence of a completed deployment.

This page prepares that session. It does not change production, the operations TEST/R17 project, pay rates, or [DATA_RULES](../DATA_RULES.md). Do not copy the retained local database or its public passwords to the cloud.

## 1. Release card — complete before the cloud session

| Item | Required value / current state |
| --- | --- |
| Reviewed release | Owner records one full 40-character combined commit after Relief approves the required branches. **Not assigned yet.** |
| Content and learner dependency | `claude/boss-preview-learner` at `ea729dfc7558e2e6cc9f181784b6b6d35746bd19`: Relief approved the source at `46e8ce12d39602ab3644e743d96676cb6be6182e` and this documentation delta at 00:05 on 2 October. It includes the content bootstrap, real-data/confirmation guards, count self-check, complete access rows and corrected parent `/invite` instructions. The older separate content branch `953a75b` is superseded; do not merge it separately. |
| Packaging dependency | `gpt/boss-preview`: Relief approved `6e41a67355042d755cea9d5f104baf7563fb9ac2` at 00:09 on 2 October, with the remaining findings classified P3. This updated builder/runbook candidate still needs Relief's check before replacing that head. Use the final approved head in the combined release. |
| Backend | Separate, disposable, synthetic-only Supabase project. Owner verifies it is different from TEST and production. Actual project details stay in the Owner's private setup. |
| Frontend | Owner's Netlify preview site, using its default HTTPS address. A custom domain is unnecessary for this trial. |
| Verification owner | Relief: required source/security checks, database replay, hosted role journeys and the standard review deck. |
| Source state | Export migrations, functions, SQL bootstrap and web content from the same approved commit. No unreviewed branch substitution. |
| Readiness | No hosted URL, populated accounts or passing hosted test record exists at authoring. |

The measurement and September reconciliation preparation branches do not change the app and are not automatically prerequisites for this preview. Relief decides whether any pending finding blocks this release. Keep unrelated fixes and full POSN expansion out of the frozen preview unless required to pass a concrete gate.

## 2. What the boss can try

| Role | Included journey | Limit to explain |
| --- | --- | --- |
| Student | Username login, explorer setup, open Luau lesson, Run, hints, saved progress; current selected POSN exercises | POSN currently has 20 tracing exercises. Complete paper coverage and topic-first progression come later. |
| Parent | Linked fictional child, available progress and upcoming calendar | Full weekly metrics and world snapshots are unfinished. |
| Teacher | Assigned class, learner access/progress, calendar, teaching report | Hosted **My income** is intentionally hidden while pay remains in shadow mode. |
| Admin | Branch class browser, rooms/scheduling, account tools, report approval and export eligibility display | Fictional demonstration only. Relief found duplicate-row and unpriced-export defects in the existing CSV path; do not use that path as payroll acceptance or promise a valid payable export before its separate fix is reviewed. |

Full world editing, remaining rewards/wardrobe, integrated robotics, real robot upload, PWA/offline use, real-device certification and 100–1000-user capacity are not claimed by this release.

## 3. Before logging into any cloud CLI

The Owner performs this section in their own browser/terminal. Agents do not read `.env`, cloud dashboards, passwords or tokens.

1. Have the separate empty Supabase project and Netlify site available. Confirm Free-project availability and the Netlify account's current hosting/deploy allowance in their dashboards; do not delete/reuse TEST or production to free a slot or assume a paid upgrade. If creating the requested project is unavailable, stop for a target decision.
2. Choose Singapore for the Supabase preview. Record its database password privately. Never reuse production account passwords.
3. Keep all four preview roles fictional; use the identities in [the account setup](boss-preview-accounts.md). Admin gets a unique password of at least 16 characters. Do not use `LocalDemo!2026` on the hosted site.
4. In Supabase Auth, disable public signup; set minimum password length 10, Secure password change on and Require current password on where exposed. Keep JWT expiry 3600. Set Site URL and allowed redirect to exactly the preview site's HTTPS origin; avoid wildcard redirects.
5. Expose only `public` (and `graphql_public` if listed) through the Data API. Check Security Advisor and resolve errors before handing over the link; Relief assesses warnings with the Owner.
6. A free **fictional preview** cannot be treated as the paid operations TEST/production gate: leaked-password protection and session inactivity limits are paid Auth features, and automatic daily backups are not included on Free. Record these as preview limitations, use unique disposable credentials, and sign out after the trial. Do not mark the production backup/security prerequisites complete. If a supposedly available required Auth control is missing, report it rather than silently widening access.
7. Add only these **public build values** to the repo-root `.env`, preserving existing TEST/PROD entries. Do this privately; send agents no file contents, key, project reference or dashboard screenshot.

Plan checks were verified against the official [Supabase password settings](https://supabase.com/docs/guides/auth/password-security), [session controls](https://supabase.com/docs/guides/auth/sessions), [backup availability](https://supabase.com/docs/guides/platform/backups), [project billing rules](https://supabase.com/docs/guides/platform/billing-on-supabase) and [Netlify plan details](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/). A one-hour JWT expiry does not impose a one-hour overall session. Email recovery/delivery is unverified unless configured and tested; the fictional parent setup uses manual confirmation and an in-app invitation code. Check that the Free preview is running before the meeting because [inactive Free projects can pause](https://supabase.com/docs/guides/platform/free-project-pausing).

Throughout this runbook, text inside angle brackets is a placeholder. Replace the entire `<...>` expression, **including both `<` and `>`**, with the actual value privately before running a command or saving configuration. Keep any surrounding quotes and the rest of the command unchanged. Never type the angle brackets literally; PowerShell can interpret them as operators.

```dotenv
PREVIEW_VITE_SUPABASE_URL=https://<preview-project-ref>.supabase.co
PREVIEW_VITE_SUPABASE_PUBLISHABLE_KEY=<preview-publishable-key>
```

Use the publishable `sb_publishable_…` key, never a secret or service-role key. The preview builder refuses a configured TEST/PROD project used as the preview, has no fallback to another target, and checks the bundle for both other configured project references. The Owner still verifies the intended project in the dashboard before any database command.

Keep the two PREVIEW assignment names and formatting exactly as shown. Reserved TEST/PROD URL assignments accept case, spacing, an `export` prefix, trailing slash and inline comments. A present assignment with no recognizable hosted project reference, including a blank or placeholder, stops the build with **A configured TEST or PROD URL has no recognizable project reference.** The Owner privately corrects that reserved URL to its actual value; do not erase a reservation or point the preview elsewhere to bypass the refusal. An absent TEST/PROD assignment is allowed; do not add a placeholder.

## 4. Export the reviewed release outside the repository

**Stop here until Relief has reviewed the source and the Owner has named the combined release SHA.** Complete the release card in section 1; do not type `HEAD` as the release.

The Owner uses a plain PowerShell terminal. Run commands one at a time and stop on any error. Node must be 24.x and pnpm 10.34.5. Export the explicit approved commit after Relief has merged the approved branches into `preview1029` and the full gate has passed there (Owner, 29 October 2026: publish from `preview1029`; `master` stays untouched). It must be an ancestor of `preview1029` and its `platform` tree must match `preview1029`; later commits outside `platform` are allowed. The preview builder separately verifies that its executing script matches that exact export.

```powershell
New-Item -ItemType Directory -Path D:\algth-cloud -Force | Out-Null
Set-Location D:\algth-cloud
node --version
pnpm --version
$previewRelease = '<approved-full-40-character-sha>'
if ($previewRelease -cnotmatch '^[0-9a-f]{40}$') { throw 'Use the approved full release SHA.' }
git -C D:\prototype1 merge-base --is-ancestor $previewRelease preview1029
if ($LASTEXITCODE -ne 0) { throw 'Approved release must be on preview1029.' }
git -C D:\prototype1 diff --quiet $previewRelease preview1029 -- platform
if ($LASTEXITCODE -ne 0) { throw 'Platform differs from preview1029; confirm the approved release before export.' }
$previewArchive = "D:\algth-cloud\preview-source-$previewRelease.zip"
$previewSource = "D:\algth-cloud\preview-source-$previewRelease"
if ((Test-Path -LiteralPath $previewArchive) -or (Test-Path -LiteralPath $previewSource)) { throw 'Use a fresh export location; do not overwrite a previous export.' }
git -C D:\prototype1 archive --format=zip -o $previewArchive $previewRelease platform
if ($LASTEXITCODE -ne 0) { throw 'Release export failed.' }
Expand-Archive -LiteralPath $previewArchive -DestinationPath $previewSource
Set-Location "$previewSource\platform"
pnpm install --offline --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw 'Locked dependency installation failed.' }
```

This export must contain `supabase/bootstrap/content.sql`; if it is absent, the release is incomplete. Keep the export for the SQL steps below. Do not link Supabase inside `D:\prototype1` or any worktree.

## 5. Owner cloud session — all agents pause

[DATA_RULES rule 8](../DATA_RULES.md) requires: **“The Owner runs every cloud command in a plain terminal, from a folder outside the repo, never through an agent.”** The CLI token can access other projects, so tell all three agents to pause **before login**. Keep them paused until logout and the no-token check pass. No agent tool or agent `!` command runs this block.

From the clean export's `platform` folder, run each command separately. Replace placeholders privately. The reviewed CLI 2.118.0 uses a temporary login role and does not request the database password: link prints `Finished supabase link.` and push prints `Initialising login role...`. If a command requests `SUPABASE_DB_PASSWORD`, stop and complete credential cleanup; never put a DB password on a command line or in an environment variable ([DATA_RULES rule 8](../DATA_RULES.md)).

```powershell
pnpm exec supabase login
pnpm exec supabase link --project-ref <preview-project-ref>
pnpm exec supabase projects list
pnpm exec supabase db push --dry-run
```

After `projects list`, check that the linked **●** row is the separate preview, not TEST or production, before running the dry run. On a fresh preview, the dry run must list **every migration in the export**, beginning with `20260926000000_platform_health.sql`, then `20260926010000_foundation.sql`: as many as `(Get-ChildItem supabase\migrations\*.sql).Count` prints in the export's `platform` folder (114 on `preview1029` at 31 October). An existing preview lists only the migrations it does not have yet; use the dated release card's exact list ([31 October](release-2026-10-31.md)). An `up to date` result, fewer than the expected list or a different linked project means stop before push, unlink and log out. Do not treat that result as an invitation to reset or reuse the target. No seed file is allowed.

```powershell
pnpm exec supabase db push
pnpm exec supabase functions deploy
pnpm exec supabase secrets set ALLOWED_ORIGINS=https://<preview-site>.netlify.app
```

Deploy every function from the export; `config.toml` specifies each function's internal authentication. Do not change its JWT settings or set `STUDENT_LOGIN_DOMAIN`. Keep the default student username mapping. `ALLOWED_ORIGINS` must be the preview site's exact origin.

Always finish the credential session, including after a failure:

```powershell
pnpm exec supabase unlink
pnpm exec supabase logout
pnpm exec supabase projects list
```

When `supabase logout` asks **Do you want to log out?**, type **y**: the default is No. The final `projects list` must refuse with no access token. If it still lists projects, run logout again, explicitly confirm **y**, and repeat the no-token check. Keep agents paused until it refuses. If the Netlify CLI was used separately, log out there too. Tell the agents only that cleanup/no-token refusal passed, or the fixed failure stage; never copy raw cloud output or credentials into chat.

## 6. Bootstrap the fresh fictional school

The Owner uses the Supabase dashboard SQL editor on the **preview project only**, taking every SQL file from the approved export. Open **each SQL file in Notepad**, copy the whole file there, and paste it into the editor after its setting line; run both together as one query/transaction. Never copy file contents through PowerShell or `Get-Content`, which can corrupt Thai titles. If an independently approved procedure uses `psql`, set `PGCLIENTENCODING=UTF8` and use `-1 -c "<the setting line>" -f <file>` so the confirmation and script share one transaction. Do not run local seeds.

1. Run the following line followed immediately by the complete `supabase/bootstrap/school.sql`:

```sql
select set_config('algth.marker', 'test', true),
       set_config('algth.org_name', 'Algorithmics Preview', true);
```

`test` here means the existing synthetic/unmarked database marker; it does not select or authorize the separate operations TEST project. The actual connection must remain the preview.

2. Run the complete `supabase/bootstrap/pay_rates.sql`. These are the existing provisional, unconfirmed rules; do not invent or confirm a rate for the demonstration.
3. In Auth → Users, create the fictional preview admin from the account guide, using a new private password and **Auto Confirm User**. Copy its ID privately. Run this setting line followed by the complete `supabase/bootstrap/admin.sql`:

```sql
select set_config('algth.admin_user', '<preview-admin-auth-user-id>', true),
       set_config('algth.admin_name', 'Preview Admin', true);
```

4. Verify the selected dashboard is the separate preview. Run this confirmation line followed immediately by the **whole** `supabase/bootstrap/content.sql` in the same query:

```sql
select set_config('algth.preview_target', 'preview', true);
```

It loads published current content/rewards for the one school. Missing/wrong confirmation refuses with `Not confirmed for the preview`; a marked real-data/production database refuses with `Not a preview database`; missing school settings also refuse. The block checks the final counts itself and rolls back on `Content incomplete`. A repeated content load must refuse. Do not bypass a guard or rerun school/admin setup on an existing school. This typed confirmation is an intent check, not a technical distinction between two unmarked projects: the Owner must still verify the separate preview, never operations TEST.
5. Check counts and flags (no account rows, passwords or names):

```sql
select
  (select count(*) from public.orgs) as schools,
  (select count(*) from public.courses) as courses,
  (select count(*) from public.course_versions) as versions,
  (select count(*) from public.modules) as modules,
  (select count(*) from public.lessons) as lessons,
  (select count(*) from public.items) as items,
  (select count(*) from public.achievements) as achievements,
  (select count(*) from public.compliments) as compliments,
  real_data_marker is null as unmarked,
  imports_enabled,
  pay_locks_enabled
from public.ops_settings;
```

Expected on this fresh preview after the reviewed content script: **1 school, 2 courses, 2 versions, 12 modules, 38 lessons, 30 items, 10 achievements, 3 compliments**; `unmarked = true`, imports and pay locks `false`. These are expected counts, not evidence that this run has happened. Stop and report counts if they differ.

## 7. Build for preview and upload the complete output folder

After credential cleanup, the Owner runs the reviewed builder outside the repo:

```powershell
Set-Location D:\algth-cloud
node D:\prototype1\platform\scripts\cloud-build.mjs --target preview --commit <approved-full-40-character-sha>
```

It builds a clean commit export under `D:\algth-cloud\preview-<first12SHA>`, adds security headers, checks SPA redirects and refuses local/secret/other-project contamination. It also checks that the executing preview builder matches the selected release. Any nonzero `build.problems` or failed command means **do not upload**.

In the Owner's Netlify site → Deploys, drag the **entire folder printed by `build.folder`**. The folder must contain `index.html`, `_headers`, `_redirects` and its asset subfolders. Upload the built folder, not the source repository. This manual upload does not require a Git remote or a new remote push. Changing Netlify environment settings afterward does not retarget a compiled build.

This follows Netlify's [manual deployment instructions](https://docs.netlify.com/manage/projects/add-new-project/) and [SPA rewrite rule](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/).

Keep the output's `dist.sha256` and release SHA as the artifact identity. If the builder refuses an existing export folder, preserve the earlier artifact and ask for the explicit retry/cleanup path; do not overwrite or recursively delete an unknown folder.

Complete [the fictional account/class setup](boss-preview-accounts.md) in the hosted app. A successful page load alone is not a ready demo.

The account guide creates class code `preview01` and delegates learning setup to [Claude's learner guide](boss-preview-learner.md): `preview-learning.sql` pins both current versions and creates all 38 access rows (25 open, 13 locked). It runs only after the class exists. This is part of the combined release dependency above; the link is unresolved on GPT's isolated branch until the approved learner branch is integrated.

## 8. Hosted gate and boss handoff — Relief owns verification

Once logout cleanup is confirmed, Relief checks the actual deployed candidate using only approved synthetic identities. Keep private credential entry out of transcripts. Do not label the local demo account card as hosted proof.

The Owner can sign in the four fictional roles in separate browser contexts for Relief's checks; do not send private passwords or session tokens to an agent or publish them in the review deck. Agree the accessible, already-signed-in contexts with Relief before the verification window. The final boss account card is completed and delivered privately by the Owner.

Required results:

- All four role logins work; each role reaches the intended page. Direct URLs cannot give a student, parent or teacher admin access.
- An open Luau lesson runs, completes and remains saved after reload/sign-out; current POSN answer/progress is saved. Locked lessons remain inaccessible directly.
- The parent sees the linked fictional child and cannot read an unrelated one.
- The teacher submits a valid fictional report; the admin sees its approval state and export eligibility. The guide's unpriced fixture must never acquire an invented amount. Relief's 23:01 review identified that the current CSV button ignores unpriced rows and that duplicate input rows can be counted twice; these are separately queued fixes before R18. Do not download an unpriced file as accepted payroll output or call this part of the gate passed. Record this known preview limitation explicitly; Relief determines release acceptance. If the fix is included, an unpriced fixture should block the download.
- Refreshing `/login`, a course/lesson route and an admin route works on Netlify. Thai/English and PC/tablet/phone layouts have no blocking clipping or covered controls. Physical-device testing is separately identified.
- Review pack follows the existing standard: exact release/build, dated evidence, all-role login choices, account handoff, where to look/expected results and clearly stated limitations. Production/private credentials never enter the pack.

The final handoff names the actual URL and verified roles, the five short walkthrough tasks, known limits and any failed/unavailable flow. Do not mark B3 complete from a local unit/build pass.

## 9. Noon checkpoints and recovery

| Proposed checkpoint, Bangkok time | Required outcome |
| --- | --- |
| Around 05:00, Friday 2 October | Owner returns, checks Relief's final approvals, merges the approved release and records its full SHA. The separate-target cloud session can then begin; all agents pause before login. |
| 2 October, 09:00 | A populated hosted candidate is available for Relief; logins and content are usable. |
| 11:00 | Required hosted journeys pass, or Owner receives the specific blocker and a revised estimate. |
| Before noon | Fixes have affected rechecks, and boss receives the verified URL/account handoff. |

These checkpoints are a stretch schedule, not a booked QA slot or permission to skip a failed check. No new feature is necessary to hit them. If an essential gate fails, use an Owner-led local walkthrough and the existing guide as the fallback; it does not substitute for a working public link.

For a frontend regression, the Owner may restore the last verified Netlify deploy for this preview after identifying its exact build. If no prior verified deployment exists, withhold the link. Never point the site at TEST/production as a workaround. Database retry/rebuild needs an explicit scoped recovery decision; no automatic reset, content deletion or bootstrap replay is authorized. Preserve the retained local demo and operations TEST.

After the session, the Owner removes credential/project trace files from the outside-repo source export according to the existing cloud rule, checking the exact paths first and preserving the verified static artifact/hash as needed. No cleanup command touches `D:\prototype1`, TEST or production.

## Local references (dated; not hosted evidence)

Local app: http://127.0.0.1:5175/login. Existing guide/presentation: http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html (Progress view for the roadmap). Existing review gallery: http://127.0.0.1:5181/.

| Role | Login choice | Local synthetic username/email | Local password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Home/map and retained progress |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Linked child/calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Classes/reports; hosted income differs |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Branch browser, approvals and CSV |

These accounts are for the retained local demo only. No fresh local sign-in, hosted deployment, physical-device check, payroll acceptance or concurrency certification is claimed by this preparation document.
