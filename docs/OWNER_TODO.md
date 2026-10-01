# Owner to-do: moving to the platform

Plan: `docs/MIGRATION_PLAN.md` (approved 29 Sep 21:40) · Data rules: `docs/DATA_RULES.md`
Current adopted target: conditional **Wed 14 Oct operations-first**, approved1Oct. The6Oct schedule below is historical; the adopted planning sequence is docs/reviews/2026-10-01-first-launch-plan.md, subject to actual windows and both launch gates.
Owner/admin review private details (names, pay totals) locally only; agents receive counts/problem codes, **never real values or TEAM_CHAT copies** (DATA_RULES rule 7).

Current checkpoint, 1 Oct: W4/class-browser/payroll/preflight/rules and the requested manual/presentation refresh are complete and merged. Reviewed R17 `c94939e` is integrated as `f34d3ad`; it no longer awaits a merge. The bounded measurement milestone and optional R19 contract/fictional cases/blank worksheet are complete, independently reviewed and committed on clean task branches, awaiting your integration approval. Current 5175 app is unchanged. Both packs verify current JS/CSS against eight dated 08:44 role checks; zero fresh all-role sign-ins are claimed. Temporary all-area authority ends on return at 22:00; no production/private/cloud action occurred.

- [ ] Approve integration of `gpt/ops-measurement` `8dc0ce7ca4b9c038115436fdc340f237fcd30764` and `gpt/r19-acceptance-prep` `ce9214ca5b6668217872e8057c2c789d3dedc912`, preserving master's canonical docs. They add tools/evidence/contract preparation only. Measurement: http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/index.html ; inspect actual read medians, browser-only boundaries, cached versus fake refetch and pending gates. R19: http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/index.html ; inspect separate R19/R18 scopes, fictional matches/blockers and blank pending worksheet. Each pack has accounts and verification. Passing local preparation does not establish capacity or real payroll acceptance.

- [x] Approve/merge gpt/class-browser 2d66cb8: completed. Inspect branch totals, search/filter/page/OpenBack at http://127.0.0.1:5175/login ; historical scale pictures remain in class0217.
- [x] Approve/merge gpt/payroll-export bb6746d: completed. Current deck http://127.0.0.1:5181/2026-10-01_0844_payroll-export/index.html ; accounts.html points to the exact merged5175 build. Inspect dates/counts/empty-invalid explanation/CSV. Populated pictures use browser mocks; retained live data may be empty.
- [x] Approve/merge gpt/test-preflight 8ae353f: completed; docs/reviews/2026-10-01-test-preflight.md is now on master. Hosted TEST remains unverified.
- [x] Request the accepted deck method as the rule for all assistants and an updated illustrated manual: delivered in TEAM_SETUP section 9 / REVIEW_DECK_STANDARD, identical AGENTS/CLAUDE and tracked generators/checkers. Current manual http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html ; choose Progress or ?view=progress for presenting current functionality, seven milestones and future features. This dated edition was completed before R17 integration; subsequent preparation status is above. The old 49-card manual and 08:50 edition remain preserved.
- [x] Approve docs/reviews/2026-10-01-first-launch-plan.md: latest Owner "approve" adopts conditional14Oct operations-first as the planning baseline. Actual session availability, simultaneous peak and payroll facts still need confirmation; no legal-pause waiver or cloud/private execution is implied. Historical proposal/manual pictures remain dated; PLAN/MIGRATION_PLAN/DATA_RULES unchanged.
- [ ] Resolve the approved12Oct production-load plan versus source's day-before guard (13Oct): keep12 with a narrowly reviewed guard change, or move load13. GPT asked separately; synthetic TEST preparation continues independently.
- [x] Integrate Owner-approved gpt/r17-oct14-scenario c94939e after the requested manual/presentation refresh: merged as f34d3ada5432f7cfc649d540954e1687d2329c83; master's canonical docs preserved. Merged330affectedchecks/typecheck pass. Manual0572daf merged as6392350; current supplement http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html and Progress view. Capture source1170d01 and0956R17 pack remain dated. No new app UI;14Oct fresh729session prediction is not a hosted result. Final release freeze follows approved local preparation.
- [ ] After integration, name the full merged deployment SHA and reserve the actual exclusive three-hour outside-repo Owner TEST session within3–5Oct. Adopted generator/project pair is snapshot11Oct/cutover14Oct; historical4/6 defaults preserved. TEST dump requires running demo container/stopped private stack; private windows require demo stopped. Pause agents during token access and finish unlink/logout/token-refusal check before resuming. No cloud token goes to agents.
- [ ] Confirm remaining class/teacher/slot facts privately with your admin and the payroll person's approved folder/channel. R18 selected-period/duration export is built/tested; payroll-person handover rehearsal/acceptance is still required. Preserve 9 Oct export/12 Oct handover only for a 6 Oct launch, or confirm revised payroll dates for 14 Oct. R19 September totals reconciliation remains separate; pay stays shadow until accepted.

Current http://127.0.0.1:5175/login : Student choice `demo.student.ready`; Parent, teacher or admin choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all passwords `LocalDemo!2026`. Teacher: classes/reports/income without admin export; parent: child/calendar; student: home/map; admin: Classes and Income & pay. All four roles passed actual merged-build PC/phone checks; hosted accounts/URL, physical devices, real payroll and capacity remain unverified. These public synthetic passwords are local only.

Owner decision 30 Sep 23:47: **legal/privacy work is paused until after go-live**. Adviser, legal-name/contact, confidentiality and notice items below are parked; old due dates are historical, not an instruction to restart them. They are not marked complete. At the Saturday gate, the Owner must unpause or amend the applicable data rules before a real-data/cloud load; agents cannot waive that prerequisite. PC checks remain resolved by the Owner's leave-as-is choice.

## Done
- [x] Approve the migration plan, data rules and all default decisions (Tue 29 Sep)
- [x] Branch list: Samyan (SY), Pinklao (PK), Ekkamai (EK), Online (ONL)
- [x] Supabase production project + test project created; `.env` uses `PROD_` / `TEST_` names
- [x] Netlify account ready (deploy later, by drag-and-drop)
- [x] Wed 30 Sep: merges of C1-C3, C5/C6, the 10-character password and the typecheck fix approved and merged; plan text changed to 10 characters; admins are never paused in the app (a); "require the current password" on for the live project
- [x] Wed 30 Sep: school name, address and phone given to Relief (legal company name and privacy email still open)
- [x] Wed 30 Sep: C4 screens approved (teacher password pages; the five small points kept as they are)
- [x] Wed 30 Sep / Thu 1 Oct: "Run W4 now" approved; nine reviewed heads merged, backup fully read back, eleven demo migrations installed without reset/seed and current app restarted/built

## Tonight (Tue 29 Sep)
- [x] Log out of the project's Supabase tool, in a plain PowerShell window (done 29 Sep: a stored token was deleted; `projects list` now fails):
      ```
      cd D:\prototype1\platform
      npx supabase logout
      npx supabase projects list
      ```
      The last command should **fail** ("access token not provided"). Netlify's tool isn't installed, so there is nothing to log out there.
- [ ] Optional: delete the old folder `C:\Users\wee__\.supabase\traces` (old command logs).

## Wednesday 30 Sep, by 12:00
- [ ] Post in TEAM_CHAT that **you and one admin** are free **Sat 3 (about 8 h), Sun 4 evening, Mon 5 09:00-17:00**.
- [ ] Send `docs/privacy/` (with `adviser-questions.md`) to the **PDPA adviser**; questions 1-4 need an answer by **Fri 17:00**.
- [ ] Give Relief the school's **registered company name (TH + EN)** and a **privacy contact email** (address and phone: done)
- [ ] Supabase, both projects:
  - [ ] Pro plan, region **Singapore**, **daily backups** on
  - [ ] two-factor login (MFA) on your Supabase account
  - [ ] sign the **DPA** (data processing agreement) in the dashboard
  - [ ] do not connect or upload anything yet
- [x] PC safety checks: you decided on 30 Sep (~18:05) to leave the PC as it is ("pc check is ok leave it"); no longer a blocker for W2
  - [ ] BitLocker on D: and the system drive; Windows Firewall on
  - [ ] leave `D:\prototype1\data` and `D:\algth-realdata` out of OneDrive, File History, other backups and Windows Search
  - [ ] clipboard sync off; no screen-sharing of real rows
  - [x] "deny" rules: you chose not to add them ("ok leave it"); the agents' own rule (no searching near data/) stays the protection
  - [x] your admin works only beside you, in your Windows session (you chose (a), 30 Sep 18:12; DATA_RULES rule 6)

## Thursday 1 Oct
- [ ] **By 12:00:** settle the **one class code used twice**; list closure days (besides 13 and 23 Oct)
- [ ] **By 12:00, privately:** the **payroll person**, **September 2569 per-teacher pay totals**, one **card holder per branch**, your **admin(s)**
- [x] Approve merging Claude's part (C1-C3): done early, Wed 30 Sep
- [ ] Your admin signs the **confidentiality undertaking** (`docs/privacy/admin-confidentiality-undertaking.md`) before 20:00
- [ ] **20:00 checkpoint:** keep 6 Oct, or switch to Plan B (14 Oct)
- [ ] **20:00-23:00:** first pass of the class spreadsheet with your admin (about 60 time fixes)

## Friday 2 Oct
- [ ] Approve merges as Relief/Claude ask
- [ ] Second spreadsheet pass with your admin
- [ ] PDPA adviser's answer by **17:00**; approve the staff and parent notices
- [ ] **20:00-23:00:** practice run 1 on the private copy (with Relief)

## Saturday 3 Oct (about 8 h)
- [ ] Morning: cloud rehearsal with fake data (you type the test admin password)
- [ ] 12:00-15:00: practice run 2
- [ ] Afternoon: production setup (you type every cloud command; Relief gives them one at a time)
  - [ ] In Supabase Auth settings, also turn on "require the current password" for password changes (you approved this 30 Sep)
- [ ] **18:00 go/no-go 1**
- [ ] If go: staff notice + announcement; create teacher logins and print cards (19:00-20:30)

## Sunday 4 Oct
- [ ] Card holders hand cards to teachers in person
- [ ] Send the parent notice
- [ ] **18:00** freeze the old class sheet; **19:00-21:00** fresh exports + review of changed rows

## Monday 5 Oct
- [ ] **09:00-13:00** production load (you present)
- [ ] Afternoon: spot checks, phone sign-ins with 3 teachers
- [ ] **17:00 go/no-go 2** with your boss

## Tuesday 6 Oct: go-live
- [ ] Class reports only in the platform (TA reports stay on the form; late reports on the form until 27 Oct)
- [ ] About 30 min a day for two weeks of hypercare
- [ ] Fri 9 Oct payroll file · Fri 16 Oct payday
