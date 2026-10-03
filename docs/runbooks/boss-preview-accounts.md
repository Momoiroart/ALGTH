# Boss preview: synthetic accounts and fixture worksheet

Prepared for the separate disposable Supabase preview and Owner's Netlify site, approved 1 October 2026. This is a setup procedure, **not evidence that a hosted account or flow works**. GPT writes the procedure; the Owner performs credential/dashboard steps; Relief owns database/browser verification and the numbered review pack. Use the exact combined commit accepted for deployment.

## Which build these counts describe

As of 3 October 2026, the hosted preview remains on **`420692a`**; local master **`4c9dec3`** includes more POSN content. They are different releases:

Here **the POSN P3 lessons add-on** means the curriculum's stage-3 content script ([learner section 1c](boss-preview-learner.md#1c-posn-p3-lessons-after-1b-at-the-next-preview-update), `posn-p3-lessons.sql`), not a review severity. It grows with later lesson stages; the counts below are the **`4c9dec3` snapshot**, not permanent totals.

| Content state | Luau | POSN | Total lessons | Access implication |
| --- | --- | --- | --- | --- |
| Frozen hosted release / original `content.sql` | 18 | 20 | 38 | Original setup fixture below; actual class access may have changed since setup |
| Local `4c9dec3` / preview with that release's learner sections 1b and 1c | 18 | 37 | 55 | The add-on preserves existing access and adds **no access rows** for this release's 17 new lessons |

These are content counts, not counts of lessons unlocked for a student. A new frontend build alone does not install the content or open lessons. For the next **Owner-approved** hosted update, follow [learner setup sections 1b and 1c](boss-preview-learner.md#1b-posn-topic-modules-p2-after-contentsql-or-at-the-next-preview-update), then explicitly choose the access setup in section 3 below. Do not rerun `content.sql` on the existing preview. The 37 POSN lessons are the implemented subset, not completion of every supplied paper.

For a later approved release, verify the installed lessons using **that release's learner section 1c checks**, and record its POSN count as **N** with the commit in the private worksheet. While Luau remains 18 lessons and this access policy stays the same, complete access setup produces **18 + N rows, 5 + N open, 13 locked**. Do not assume N is still 37 or use these formulas to excuse a count that differs from the reviewed release.

## Before account setup

1. Finish the [preview deployment checklist](boss-preview.md): reviewed migrations, all account Edge Functions, exact hosted `ALLOWED_ORIGINS`, Auth settings and the preview build. Keep the operational TEST project and its R17 state separate. Follow [DATA_RULES](../DATA_RULES.md), especially rule 8: pause agents for the Owner's cloud credential session; cloud commands and dashboard secrets stay outside agent sessions.
2. This page continues **after `boss-preview.md` section 6** has bootstrapped the school and admin. Do not repeat `school.sql`, `admin.sql` or create another admin. That school uses marker input `test`, leaving `real_data_marker` null, `imports_enabled=false` and `pay_locks_enabled=false`. Do not run local seeds or `db push --include-seed`.
3. Claude's [learner runbook](boss-preview-learner.md) is the authoritative course/access/onboarding dependency. Use Relief-approved `ea729dfc7558e2e6cc9f181784b6b6d35746bd19` in the Owner's combined release: source approved at `46e8ce12d39602ab3644e743d96676cb6be6182e`, documentation delta approved at 00:05 on 2 October. The separate content `953a75b` branch is superseded. Follow its section 1 **once, after school/admin bootstrap**, unless the deployment checklist has already recorded content as loaded: `select set_config('algth.preview_target', 'preview', true);` followed by the whole `content.sql` in one dashboard query. Open the UTF-8 SQL file in **Notepad**, copy the whole file there, and paste it after the setting line; never copy through PowerShell or `Get-Content`. Expected content: 2 courses, 2 versions, 12 modules, 38 lessons, 30 items, 10 achievements, 3 compliments. A second `content.sql` run is deliberately refused; do not rebootstrap an existing preview to resume setup.
4. **Fresh preview with the expanded POSN release:** after step 3's `content.sql` check, and **before section 3's class-access setup**, run learner section **1b** (`posn-topic-modules.sql`), then **1c** (`posn-p3-lessons.sql`), from the same Owner-approved release. Follow each section's preview confirmation and verification; record N before continuing. For the `4c9dec3` snapshot, expect N = 37 and 55 lessons total. A fresh preview deliberately reproducing frozen `420692a` skips both add-ons and keeps N = 20. Updating the existing hosted preview still requires its separate Owner-approved cloud session; do not repeat the base bootstrap.
5. Do not set `STUDENT_LOGIN_DOMAIN`: both app and function use `students.algorithmics.invalid`. Leave public signup off. Fictional adult addresses below cannot receive mail; dashboard-created adults need **Auto Confirm User**. Parent invites are codes shown in the app; the app does not send email.
6. `pay_rates.sql`, if included in the approved bootstrap package, contains the existing provisional rules; it is not a source of preview-specific rates. Leave them unconfirmed. This fixture uses no payable course mapping. Do not enable imports/pay locks, confirm rates, edit pay amounts or bypass class/access/password guards to make a screenshot succeed.

Dependency blockers: missing/unapproved content and learner bootstrap; incomplete preview migrations/functions; unknown final URL/origin/build; unverified hosted Auth; unavailable Owner credential session; pending Relief hosted gate. Record each unresolved item in the release handoff. The original bootstrap in step 3 loads 20 POSN lessons; step 4's add-on raises that to the reviewed release's count (37 at `4c9dec3`). Record the deployed build and content stage separately.

## Fixture names and private account card

These are proposed **fictional identifiers**, not existing or verified hosted accounts. Use four separate accounts; the parent must never also have a student, teacher or admin role.

| Role | Identifier | Display name | Creation path |
| --- | --- | --- | --- |
| Admin | `preview.admin@example.test` | Preview Admin | Reuse the admin already created in `boss-preview.md` section 6 |
| Teacher | `preview.teacher@example.test` | Preview Teacher | Admin app: Create a teacher account |
| Student | `preview.student` | Preview Explorer | Admin app: Create students and print login cards |
| Parent | `preview.parent@example.test` | Supplied by the existing invite-accept flow | Owner: Auth dashboard; parent role/link comes from accepting the invitation |

Choose fresh Owner-private preview passwords, never the public local demo password and never a production password. Admin password: unique 16+ characters. Other chosen passwords must satisfy the actual Auth policy (at least 10 characters; the app also rejects control characters and more than 72 UTF-8 bytes). Temporary teacher/student card passwords are generated by the existing functions; replace them through their first-password screens. Clear cards after successful replacement. Keep all passwords and invitation codes out of git, TEAM_CHAT, screenshots and public review packs.

Copy this blank worksheet to the Owner's private delivery location; complete it only after actual hosted checks. Password cells in the tracked/public copy stay blank. Give the boss credentials through the Owner's private channel. A public review card must say “Owner-private hosted credential; not published” rather than advertise a local password as hosted.

| Field | Value to complete privately |
| --- | --- |
| Live login URL | `https://________________/login` |
| Exact source commit / deployed build identity | __________________ |
| Installed content stage / verified POSN count N | __________________ |
| Checked by / Bangkok timestamp | __________________ |
| Review pack / verification record | __________________ |

| Role | Login choice | Actual username/email | Password, Owner-private only | What to inspect | Hosted result/time |
| --- | --- | --- | --- | --- | --- |
| Student | Student | __________________ | __________________ | First-password/onboarding completed; Luau and POSN map; saved lesson state | Unverified: ______ |
| Parent | Parent, teacher or admin | __________________ | __________________ | Only Preview Explorer linked; learning summary and class calendar | Unverified: ______ |
| Teacher | Parent, teacher or admin | __________________ | __________________ | Assigned class/roster/access, calendar, submitted report; income hidden hosted | Unverified: ______ |
| Admin | Parent, teacher or admin | __________________ | __________________ | Class/platform/pins, accounts, room, approval evidence and the unpriced-export limitation | Unverified: ______ |

Use separate signed-in browser contexts for each role. English labels below match current source; change the language selector to English for setup, then Relief checks both Thai and English. Never call a flow verified from this source-derived checklist alone.

## 1. Reuse admin; create the parent once (Owner dashboard)

On the **dedicated preview**:

1. Verify the admin from `boss-preview.md` section 6 exists and its normal adult sign-in opens `/admin`. Use its existing private password. If bootstrap is incomplete, return to that exact unfinished step; do not recreate the school/admin or manually insert roles.
2. Authentication → Users → Add user: create `preview.parent@example.test` with a different fresh private password and **Auto Confirm User on**. Do this once; if already created in the same setup session, reuse it. Do not assign any app role or create a guardian link in SQL. The brand-new Auth-only account is intentional until section 5.
3. Complete the cloud-session logout/cleanup checks in the deployment runbook before agents resume. Hand back only the permitted non-secret result. The preview URL and synthetic identities may be placed in the final handoff; private project values and credentials must not be.

## 2. Teacher and internal-platform class (admin app)

1. At the preview `/login`, choose **Parent, teacher or admin**, sign in as the preview admin and open `/admin/classes` → **Create a teacher account**. Enter **Teacher name** `Preview Teacher` and **Teacher email** `preview.teacher@example.test`; press **Create teacher** once. Retain its initial password privately until step 2. If the app reports that account setup needs administrator investigation, stop rather than retry the creation.
2. In the teacher context, sign in with that email and initial password. On **Choose a new password**, fill **Password on the card**, **New password**, **Type the new password again**; press **Save new password**, wait for success, then **Continue**. Store the chosen password privately, clear the admin's login card, and sign out of the teacher context until needed.
3. Admin → **Classes** → **Create a class**: the empty school's first form shows only **Class name** and **Teacher**. Enter name `preview01 · Luau + POSN` and teacher `Preview Teacher`, then press **Create class** once. Do not create another class to reach the extra fields: the later create form defaults to Algonova.
4. Open the class just created → **Teacher and student assignments**. Set/check **Code** `preview01`, **Branch** `Samyan`, **Where pupils learn** `On this platform`, **Class teacher** `Preview Teacher`, **Class status** `Active` → **Save class settings**. The reviewed DB default for the first row is `ours`; make the final state explicit through this existing class's settings.
5. The class must be active, not declined, and admin-confirmed (`needs_admin_review=false`). Admin-created classes start confirmed. If **Waiting for admin confirmation** is shown, inspect the fictional class and use **Confirm class**; do not use a teacher-created urgent class as a shortcut.
6. Open **Create students and print login cards**. Enter exactly this one line and press **Create accounts** once:

   ```text
   preview.student,Preview Explorer
   ```

   `provision-students` creates Auth/profile/student role and this class membership together. Record the provisioning time for section 6; retain the generated temporary password privately until section 4. Verify the roster row shows the username and **First password needed**. Do not use **Add pupil (no login)** for this learning account. If the username already exists, inspect the retained fixture instead of creating a duplicate.

## 3. Pin versions and create the complete access map (Owner dashboard)

Confirm **Before account setup step 4** is complete (or explicitly skipped for frozen `420692a`), then follow **section 3 of the [learner runbook](boss-preview-learner.md)** from the final reviewed export. This sets the complete demo access layout; it is not required merely to install the POSN content add-on. While agents are paused, open its `supabase/bootstrap/preview-learning.sql` in **Notepad**, copy the whole file there, and paste it after this prefix in **one dashboard SQL query**. Never copy the file contents through PowerShell or `Get-Content`:

```sql
select set_config('algth.preview_target', 'preview', true), set_config('algth.class_code', 'preview01', true);
```

The exact confirmation is required in this same query; otherwise the script refuses with `Not confirmed for the preview`. It also refuses a marked database. Check the dashboard's project before typing confirmation; unmarked operations TEST is still excluded by this runbook. If it says **No such class on this platform**, return to that existing class → **Teacher and student assignments**, set **Code** `preview01` and **Where pupils learn** `On this platform`, then **Save class settings** and run the same reviewed query again. Do not create a duplicate class or edit the script.

After this access script, expect two `class_courses` pins, Luau `luau-2026-09-v1` and POSN `posn-2026-09-v1`, with `open_at` null on every access row:

| Content installed when the access script runs | `class_lesson_access` rows | Open | Locked | Playable lessons |
| --- | --- | --- | --- | --- |
| Original bootstrap, including frozen release `420692a` | 38 | 25 | 13 | Luau 1–5 and the original 20 POSN lessons |
| `4c9dec3` content through learner setup section 1c (37 POSN) | 55 | 42 | 13 | Luau 1–5 and all 37 installed POSN lessons |
| Later reviewed POSN add-on, with Luau/policy unchanged | 18 + N | 5 + N | 13 | Luau 1–5 and the verified N POSN lessons |

Luau lessons 6–18 remain locked; the first locked lesson is **Choose with if** (`if-solid`). The script is deliberately rerunnable but rewrites access, including earlier teacher changes and scheduled openings. Do not rerun it after a demonstration unlock without intending to restore this fixture. **Installing the add-on alone does not produce the expanded access layout:** existing access stays as it was and new lessons remain invisible until an admin/assigned teacher saves their access in **Classes → Lesson access**, or the Owner deliberately runs this complete access setup.

In the same preview dashboard, check the layout with this read-only query:

```sql
select
  count(*) filter (where a.state = 'open') as open,
  count(*) filter (where a.state = 'locked') as locked,
  count(*) filter (where a.open_at is not null) as scheduled,
  (select count(*)
   from public.class_courses cc
   join public.classes c on c.id = cc.class_id and c.org_id = cc.org_id
   where c.code = 'preview01') as pins
from public.class_lesson_access a
join public.classes c on c.id = a.class_id and c.org_id = a.org_id
where c.code = 'preview01';
```

Immediately after the complete access setup, expect **(5 + N) | 13 | 0 | 2**, in that order: **25 | 13 | 0 | 2** for original N = 20, or **42 | 13 | 0 | 2** for N = 37 at `4c9dec3`. These are setup expectations, not a recorded hosted result or the local seed's access policy. If the add-on alone was installed, or normal access controls were used afterward, compare with the class's recorded access choices instead. Stop dependent setup on an unexplained difference; do not repair access with ad-hoc SQL.

The student map inner-joins access rows: a missing row means an invisible lesson, not a visible lock. An active student, internal-platform class, membership, matching published version, explicit access row and completed first-password/onboarding remain required. Admin/assigned teacher **Classes → Lesson access** is the existing normal control for later changes; choose a state, leave **Open at (Bangkok, optional)** blank and press that row's **Save**. Do not replace the reviewed script with ad-hoc SQL or a different unlock convention.

## 4. Student first password, explorer and one saved lesson

Use [learner setup section 4](boss-preview-learner.md#4-a-ready-student--once-by-the-owner-on-the-preview-site) for the authoritative first-password/onboarding sequence; the fixture choices below make this particular account reproducible.

1. Student context → `/login` → **Student** → username `preview.student` and the generated temporary password. Do not enter or display the internal email address.
2. **Make this password yours**: enter a fresh private password in **Your new password** and **Type it again** → **Save my password**. Wait for success; if Auth rejects the chosen password, follow the displayed message. Do not clear the password gate manually.
3. Complete all **five** current onboarding screens: **Choose your explorer**, **Face and head**, **Pick an outfit**, **Your favorite color**, **Name your world**. A reproducible fictional choice is Human → Classic, any displayed face/hair, Purple outfit/color, world `Preview Garden`. Use **Next**, then **Let's explore** (shown with a typographic apostrophe in the app). Successful `complete_student_onboarding` lands at `/learn`.
4. Open the class/course map. After section 3's complete access setup, Luau's first five lessons and **N installed POSN lessons** must be playable (20 for frozen `420692a`; 37 for the `4c9dec3` content snapshot). **Choose with if** and Luau 7–18 remain locked. If existing access was intentionally preserved, check the recorded class choices instead; content in local source does not imply it is open on the hosted site. Unexpected empty/locked content is a failed access-chain check, not permission to change SQL guards.
5. For the retained demonstration state, open **Find the missing platform**. In **Luau code editor**, change `workspace.Bridge.Platfrom` to `workspace.Bridge.Platform`, leaving `platform.Transparency = 0`. Before the first run, choose **Predict first** → **It will pass the checks**. Press **Run code**. Expect **Your code meets these checks**, the completion celebration and the header's **Saved** status. A successful run calls the existing completion function automatically; no separate Finish action is required. Leave **Give your variable a job** ready for the boss. Record the actual completion time and any failed save; do not write progress/XP directly.
6. Sign out and back in with the chosen password. Expect `/learn` without password/onboarding prompts and the retained completion/progress. Parent summary and teacher grid are checked after this. Relief's learner gate also saves a POSN answer and checks it after reload, per the linked learner runbook; opening its workspace alone does not satisfy that gate. The remaining open lessons stay available for the boss.

## 5. Exact-email guardian link

1. In the assigned teacher context, `/teach/classes` → the confirmed preview class → Preview Explorer row → **Parent invite**. Enter exactly `preview.parent@example.test`. The prompt says the invitation is **not emailed**. The returned code is single use and expires after three days; keep it private and clear it after use.
2. Parent context → `/login` → **Parent, teacher or admin** → the dashboard-created parent email and private password. A newly signed-in account with no app role can initially show an unavailable/setup message; open the same site's **`/invite`** explicitly.
3. On **Join your child's learning journey**, paste the code in **Invitation code** → **Accept invitation** → **Open family space**. The service verifies the confirmed Auth email matches the invited address and consumes the invitation while creating the parent role/profile and verified link.
4. Expect only Preview Explorer in `/family`, with that child's learning state. The future meeting is created later in section 6.4; check the parent's upcoming schedule then. Teacher/admin accounts must not be reused as the parent. If the email is unconfirmed/wrong, the token expired, the class unconfirmed, or acceptance fails, pause this flow, record the error and correct through the normal dashboard/invite controls. Continue only after invitation acceptance succeeds; do not insert `guardian_links` by hand.

## 6. Room, ended meeting, report and admin export

Use fictional meetings only. `Samyan` is an existing selectable branch label used for this preview fixture; it does not claim any real class or booking. The current UI has branch selectors, not a separate branch-creation screen.

1. Admin → `/admin/calendar` → **Rooms** → **Add room**: **Room name** `Preview Room 1`, **Branch** `Samyan`, **Capacity** `8`; leave shared-room permission unchecked → **Add room**. The form calls `save_room`; do not write rooms directly.
2. Choose a recent Bangkok-time demonstration window that has **already ended**, starts after any configured cutover, and contains the actual provisioning/lesson activity from section 4. Set its end to a whole minute after membership creation and completion, and wait until that minute is past before reporting. Choose a duration in 15-minute increments (15–480 minutes). For example, when setup/activity finished at 09:12, a 09:00–09:15 synthetic meeting can be reported after 09:15. Do not backdate membership or activity. A meeting ending before the pupil joined omits that pupil from the report roster.
3. **Schedule weekly sessions**: class `preview01 · Luau + POSN`, teacher `Preview Teacher`, room `Preview Room 1`, **First class (Bangkok time)** = that window's start, **Minutes** = its duration, **Weeks** `1`, **Session type** `Weekly`, **Pay type** `Regular`, **Course for pay** `—` → **Add sessions**. The scheduler uses `p_course_levels=[]`; this deliberately leaves pricing unresolved and must not be described as a valid payable example. If there is a conflict/cutover refusal, use an eligible window; do not disable the guard.
4. Repeat the scheduler once for one meeting **after the boss's noon trial**, for example **Friday 2 October at 15:00 Bangkok**, 30 minutes, one week, same class/teacher/room and blank pay mapping. If setup or the trial moves later, choose a time that remains in the future for both. Confirm both dates on the calendar, then reopen the parent context's `/family` and check that the later meeting appears in the upcoming-class view. Use **Export this month** to inspect the synthetic `.ics` download when included in Relief's checks.
5. Teacher → `/teach/logs` → choose the preview class, the ended meeting's day and its report. In **Write log**, list `find-the-platform` only if it was actually completed/worked on during the window; otherwise leave lessons empty and label the missing evidence. Check Preview Explorer present only if that synthetic activity occurred; **Guests without an account** `0`; English/assistant flags unchecked; **Note for the school** `Synthetic preview session; no real class or payroll.` Keep pupil comments empty. Press **Save draft**, reopen/check it, then **Submit for approval** once.
6. Admin → `/admin/logs` → **Waiting for review**. Read **Evidence check** and the actual attendance/lesson/note. This uses a different account from the report author. An evidence flag is retained evidence, not an instruction to overwrite data. If the report is correct for the fictional scenario, use **Approve**; otherwise **Send back** with a fictional reason and let the teacher correct/resubmit normally. If approval is refused, record the code/visible message and stop; never force the status.
7. Admin → `/admin/pay` → **Payroll export**. Choose **Teaching dates: from/to** containing the ended meeting within one pay period (1–15 or 16–month end; using that single teaching date for both fields is sufficient). The approved fixture is unpriced: its empty regular-course mapping matches no rate, and approval stores that snapshot. Look for **No confirmed rate** (`no-rate`) under **Reports by class → Recorded pay**. There is no distinct `no_pay` outcome, and zero is not accepted payroll pricing. The export panel depends on the frozen release:
   - **If Relief-approved `gpt/payroll-export-guards` `87a4b0c47127e1d7fce035a53aeccc666bebd37f` is included:** expect the red **Export is blocked** alert, no export summary counts and no available CSV download for this fixture. This is the intended result; do not confirm rates to remove the alert.
   - **If that fix is not included:** the existing panel can show one approved report, **Not payable: 1**, **Unpriced: 1** and a payable total of zero while still enabling **Download payroll CSV**. Record that known defect and the exact deployed release; it does not pass the required export gate.
8. **Stop the payroll-export walkthrough at the result above.** Required behavior is to block an unpriced export. Do not download/advertise this as accepted payroll output, confirm rates, invent a priced fixture or change the snapshot to bypass it. The expected blocked alert in a release containing the reviewed fix is a successful refusal check, not a setup failure. Relief decides release acceptance if the unfixed behavior remains. The separate `.ics` flow remains available for download verification.

Hosted limitation: **My income / Income & pay is intentionally hidden from teachers when the backend is hosted**; `/teach/income` redirects to teaching home. The loopback-only classifier preserves the local demonstration. Admin review/export remains separate. Pay locks and imports remain off. Empty parent teacher-notes are also possible: this report form has no “share with parents” control; do not promise that its school note appears in the family view.

Payroll limitation, recorded by Relief at 23:01: duplicate approved logs from paged reads can duplicate export rows/totals, and the existing unpriced-report path does not block download. The separate correction `87a4b0c47127e1d7fce035a53aeccc666bebd37f` still needs its own Relief approval and Owner merge; do not assume it is in the preview. If included, apply the blocked-alert expectation in step 7 and rerun its affected gate. This four-role preview cannot certify real payroll/export readiness. Source path for the unpriced fixture: `CalendarTab.tsx` → `schedule_sessions(p_course_levels=[])` → `review_teaching_log` in migration `20260930080000` → `compute_session_pay` in `20260927020000` (no matching regular course; reason `no-rate`) → approval snapshot → `payrollExportModel.ts`.

## Relief handoff and setup stop conditions

Relief verifies the final hosted candidate, all four available roles, first-password/onboarding/guardian linking, course visibility and persistence, teacher/admin permissions, report evidence, the unpriced-export limitation and any `.ics` download. A download check must inspect the actual bytes; a button screenshot is insufficient. Use the accepted [review-deck standard](../REVIEW_DECK_STANDARD.md): numbered Thai/English PC/tablet/phone viewport images, exact URL/source/build, account-card handling above, manifest and limits. This file adds no DB reset, browser suite or new seed runner.

Record these non-secret facts in the handoff: completed setup steps; source/build and content version; class code; role availability; actual check times; expected versus observed unlocks; whether the retained lesson/report succeeded; export limitation; unresolved dependency/error; private credential delivery status. Mark every unexecuted step **unverified**. Existing local credentials are not the preview credentials.

Pause dependent setup on a missing published version, account cleanup warning, inaccessible class, absent membership, unresolved first-password/onboarding save, guardian acceptance failure, wrong project/origin, scheduler guard refusal or unexpected report/export result. Preserve the exact error. The class-settings recovery in section 3, the initial role-less parent route to `/invite` in section 5.2, and the normal invitation corrections in section 5.4 are documented continuations; resume only after their stated checks pass. An expected **Export is blocked** result in section 6.7 is not a setup failure. For other failures, ask the responsible builder/Relief to handle them; do not apply ad-hoc SQL, switch off RLS or replay creation blindly.

Source anchors: `platform/supabase/bootstrap/{school,admin}.sql`; `platform/supabase/functions/README.md`; `platform/apps/web/src/features/operations/{TeacherAccounts,ClassesTab,RoomManager,CalendarTab,LogsTab,PayrollExport,OperationsPage}.tsx`; `classFacts.ts`; `platform/apps/web/src/features/{auth/FirstPasswordPage,student/Onboarding,family/AcceptInvitePage}.tsx`; `PlatformApp.tsx`; Luau/POSN `catalog.ts`. Content bootstrap dependency is named above; no hosted source/result is implied until integration and verification.
