# Owner manual and current-build capture handoff

GPT resumed Relief's `d5eb7ab` handoff on `gpt/manual-completion` under the Owner's one-time ownership override. This change prepares the existing gallery artifacts and their evidence mapping; it changes no product code. No browser, database, unit-test or typecheck run was performed by this helper.

## Current state

- W4 installer confirmed the incremental installation of all 11 pending migrations, total ledger 38/head `20260930110000`, volume-preserving restart, typecheck/build and current web app on port 5175. The current capture source is `e8a9e87`; subsequent handoff documentation has no app changes. SQL/browser gates and the current picture pack are now complete.
- The manual contains 49 functions: 36 previously available in the demo, 13 tagged as additions in W4. Existing functions also include W4 improvements, so these are manual inventory counts, not a project completion percentage.
- Every function has Thai/English purpose, click path, numbered steps, an actual entry route and an inspection target. Earlier illustrations are dated and explicitly labelled as earlier demo captures. Current C4 views replace the earlier simulated test-page pictures.
- Final regeneration uses 238 unique illustration files: all 168 current-build images and 70 explicitly dated contextual images. All 16 originally planned picture IDs are mapped; no placeholder remains. The source names `2026-10-01_0032_current-build` as CURRENT_PACK.
- Launch remains pending. Week 1 is teacher/admin operations; student/parent rollout and the five-year history follow later. Pay stays in parallel until reconciliation. My income is available on the loopback demo; the launch settings hide teacher income.
- Owner 30 Sep 23:47 paused all legal/privacy work until after go-live. Before Monday's load the Owner decides whether to resume notices or amend the data rules. This handoff does not resume or claim delivery of parked documents or deletion tools.

## Assigned artifacts

- `D:/prototype1/review/2026-09-30_2215_user-manual/build-manual.py` - source, current-edition corrections, route inventory, evidence captions and intended device coverage.
- `D:/prototype1/review/2026-09-30_2215_user-manual/index.html` - generated bilingual illustrated manual.
- `D:/prototype1/review/2026-09-30_2215_user-manual/planned-pictures.json` - generated completed capture mapping: 16 captured IDs, zero pending.
- `D:/prototype1/review/2026-09-30_2215_progress-summary/index.html` - existing visual style, updated boss-facing summary and honest milestone states.
- Gallery `review/index.html` belongs to root and was left untouched. Canonical TEAM_CHAT/PROGRESS belong to root and were left untouched.

## Root-confirmed final gates

- Fresh scratch SQL replay: 38 migrations, 4 seed files, 45 pgTAP files, 2,093/2,093 passing; scratch removed. The installed preserved demo has 43 files green; 11 assumptions in two legacy files depend on untouched fixtures, as explained in root's W4 review.
- App unit checks: 1,677 passing, 1 skipped. Luau 27, Robotics 35, shared Edge 121. Typecheck and production build pass.
- W4 browser checks: 27 distinct passing (24 initial, 3 cutover follow-up). C4 browser checks: 9 distinct passing (6 first-password/paused-reset initial, 3 corrected Retry follow-up). The Retry test correction changed no product code.
- Current manual capture: 56/56 passing, zero skips, 5.7 minutes. 42 screen IDs x 2 languages x 2 devices = 168 PNG files, all present and referenced in the manual. Root visually inspected six new PC/phone Thai/English pictures including card blurring, the Luau workspace, report comments and phone session-type change.

## Capture window: root only (completed; command retained for reproduction)

Existing committed capture spec: `platform/tests/review/manual.review.ts`, Relief `d5eb7ab`, unchanged by this helper. Before running, bring the current master into this branch and install its packages offline. The spec deliberately filters tablet out.

```powershell
# In D:/prototype1/.worktrees/relief-review/platform, inside the authorized demo window
$env:REVIEW_TOPIC = 'current-build'
pnpm review manual.review.ts --project=desktop --project=phone
Remove-Item Env:REVIEW_TOPIC
```

- 14 groups x 2 locales x 2 devices = 56 non-tablet runs. Workers must stay 1; no concurrent heavy run. The original handoff estimates about 40 minutes.
- `playwright.review.config.ts` starts this checkout's own local test server on `PW_PORT` (default 5176), with `reuseExistingServer=false`; do not set it to occupied port 5175. The spec's required-W4 guards inspect migration, Edge 401 and current web support.
- Synthetic fixture rows are made and removed by this run's IDs. Shared demo passwords are not changed. Login-card passwords are blurred in captures. No real files or production stack are used.
- Output: `D:/prototype1/review/<date>_<time>_current-build`, with manifest and old-style index. Root returned `2026-10-01_0032_current-build` with 56/56 passes and zero skips; current mapping is activated.
- Mapping rule: for every ID below, add desktop/ID-th.png + desktop/ID-en.png and phone/ID-th.png + phone/ID-en.png to AFTER_W4. Current spec deliberately takes one visible phone screen for each function so these names do not need stitched-page suffixes.
- Numbered captures may replace earlier illustrations of the same function as mapped in the spec header. Reuse older specialist illustrations when they show an unchanged detail, with the existing earlier-capture caption intact.

## Intended device coverage and actual evidence

| Device | Intended UI | Evidence in this handoff |
| --- | --- | --- |
| PC 1440x900 | Full navigation and wider workspace | 42 current screen IDs x 2 languages; passed capture |
| Phone 390x844 | Responsive navigation, stacked panels or lesson tabs | 42 current screen IDs x 2 languages; passed capture |
| Tablet 834x1112 | Responsive intermediate layout | Current manual spec skips tablet; no current capture claim |

## Known unavailable or limited flows

- My World is a preview. Decoration placement, a shop and gift-box opening are not available in the current registered route map.
- Current lesson registry has Luau and POSN/trace. The earlier Robotics simulator remains separate; a real-robot connection is unverified in this platform build.
- POSN is a prepared compiled C result and replay, not arbitrary C compilation in the browser. Shared Demo Class A has POSN lessons locked; current capture creates a throwaway learner with access.
- First-login and password-change checks require throwaway accounts. Do not use `demo.teacher.first`: migrations-only W4 did not reload seeds.
- Production imports, official platform pay/period locks, family rollout and historical-load work are outside week 1. Imports in the demo stage synthetic rows; they do not pay history again.

## Review URLs and synthetic role accounts

Live app: http://127.0.0.1:5175/login. Gallery: http://127.0.0.1:5181/index.html. Manual: http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html. Summary: http://127.0.0.1:5181/2026-09-30_2215_progress-summary/index.html. Current demo sign-ins and workflows were exercised in the passed root capture; production remains unlaunched. Root owns the gallery availability and shared-account handoff.

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Home, Luau, Me, world preview; POSN in shared class is locked |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Child summary, teacher notes and calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Classes, roster, lesson access, calendar, reports and demo income |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Classes, accounts, calendar, rooms, approvals, pay and audit |

Use shared accounts for inspection only. First-password/New card/Pause/Resume/own-password checks use the spec's synthetic accounts and cleanup, not these shared roles.

## Full function-to-route inventory

| Function | Entry route |
| --- | --- |
| Open the demo and sign in (`start-signin`) | `/login` |
| The top bar: language, spaces and sign out (`start-topbar`) | `/learn` |
| When sign-in does not work (`start-help`) | `/login` |
| First sign-in: choose an own password (`student-first`) | `/first-password` |
| Make an explorer (`student-explorer`) | `/onboarding` |
| Home (`student-home`) | `/learn` |
| My lessons (`student-lessons`) | `/learn/courses` |
| A Luau lesson: code that changes a 3D world (`student-luau`) | `/learn/courses` |
| POSN written test: find the output (`student-posn`) | `/learn/courses` |
| My world (`student-world`) | `/learn/world` |
| Me: the explorer and the app colours (`student-me`) | `/learn/me` |
| A class that learns on learn.algonova.id (`student-elsewhere`) | `/learn` |
| Your child at a glance (`parent-glance`) | `/family` |
| Class calendar (`parent-calendar`) | `/family` |
| Link a child with an invitation (`parent-link`) | `/family` |
| A child who learns on learn.algonova.id (`parent-elsewhere`) | `/family` |
| First sign-in with a card: choose a new password (`teacher-first-password`) | `/account/password` |
| Overview: the teacher home (`teacher-home`) | `/teach` |
| Classes: pupils and their accounts (`teacher-classes`) | `/teach/classes` |
| Lesson access (`teacher-access`) | `/teach/classes` |
| Calendar (`teacher-calendar`) | `/teach/calendar` |
| Write a class report (`teacher-report`) | `/teach/logs` |
| A class that is not on the calendar (`teacher-extra`) | `/teach/logs` |
| Move this session (`teacher-move`) | `/teach/calendar` |
| Comments on pupils in a report (`teacher-comments`) | `/teach/logs` |
| My income (`teacher-income`) | `/teach/income` |
| Change my password (`teacher-password`) | `/account/password` |
| Overview: the admin home (`admin-home`) | `/admin` |
| Create a class (`admin-create-class`) | `/admin/classes` |
| Find and filter classes (`admin-find-class`) | `/admin/classes` |
| Class details (`admin-class-details`) | `/admin/classes` |
| Teacher and student assignments (`admin-assign`) | `/admin/classes` |
| Create pupil accounts and print login cards (`admin-create-students`) | `/admin/classes#accounts` |
| Pupil accounts: reset, invite and pause (`admin-pupil-accounts`) | `/admin/classes#accounts` |
| Add pupil (no login) (`admin-add-nologin`) | `/admin/classes` |
| Courses and lesson access (`admin-course-access`) | `/admin/classes` |
| Confirm or decline a teacher’s new class (`admin-confirm-class`) | `/admin/classes` |
| Create a teacher account (`admin-create-teacher`) | `/admin/classes` |
| Teacher accounts: pause and resume (`admin-teacher-accounts`) | `/admin/classes` |
| New card, and the still-to-change list (`admin-new-card`) | `/admin/classes` |
| A teacher leaves, or loses a phone (`admin-leaver-lostphone`) | `/admin/classes` |
| The school calendar (`admin-calendar`) | `/admin/calendar` |
| Change or cancel a session (`admin-change-session`) | `/admin/calendar` |
| Change the session type (`admin-session-type`) | `/admin/calendar` |
| Weekly sessions, and rooms (`admin-schedule-rooms`) | `/admin/calendar` |
| Review class reports (`admin-review`) | `/admin/logs` |
| Reports & pay (`admin-pay`) | `/admin/pay` |
| Audit history (`admin-audit`) | `/admin/audit` |
| Import history (demo only) (`admin-imports`) | `/admin/imports` |

## Completed planned-picture mapping

| Picture ID | Manual function |
| --- | --- |
| `student-first-password` | `student-first` |
| `student-world` | `student-world` |
| `student-learns-elsewhere` | `student-elsewhere` |
| `parent-link-child` | `parent-link` |
| `parent-learns-elsewhere` | `parent-elsewhere` |
| `teacher-calendar-move-session` | `teacher-move` |
| `teacher-report-pupil-comments` | `teacher-comments` |
| `admin-classes-create-class` | `admin-create-class` |
| `admin-classes-filters` | `admin-find-class` |
| `admin-classes-details` | `admin-class-details` |
| `admin-classes-add-pupil-nologin` | `admin-add-nologin` |
| `admin-teacher-accounts` | `admin-teacher-accounts` |
| `admin-teacher-accounts-new-card` | `admin-new-card` |
| `admin-teacher-accounts-help` | `admin-leaver-lostphone` |
| `admin-calendar-session-type` | `admin-session-type` |
| `admin-report-review-comments` | `admin-review` |

## Independent static review and encoding correction

The independent read-only reviewer confirmed all 49 functions/49 route entries and 22 unique valid entry routes. The final manifest has 168 unique images (84 desktop, 84 phone); every phone file is 390x844. The manual references all 168 current files, has 49 function cards, no duplicate IDs or missing local links, and 53,007 Thai codepoints with no corrupted question-mark runs. The summary has 4,998 Thai codepoints and no missing references or corrupt runs. Mapping JSON has 16 captured records and zero pending records. It found the progress-page shell-to-Python ASCII pipeline fault; Thai text was restored with explicit UTF-8 on both sides. The initial corrected summary had 4,414 Thai characters; final current-build content has 4,998 Thai characters, without corrupt runs. Gate-qualified launch dates, pre-W4 session wording, launch-only teacher income, and simulated C4 captions were corrected. The last teacher-report and migration-pay date rules explicitly depend on the Owner approving the 6 October launch in both languages. No app or database test was run by this helper.

## Next bounded step

Root completed the live gates and capture; GPT mapped all current images and inspected PNG headers, manifest records, local references, anchors and bilingual Unicode. Root owns independent final review, gallery/accounts links, integration, commits and canonical progress/chat. No product code was changed in the manual task.
