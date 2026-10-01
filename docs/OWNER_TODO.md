# Owner to-do: moving to the platform

Plan: `docs/MIGRATION_PLAN.md` (approved 29 Sep 21:40) · Data rules: `docs/DATA_RULES.md`
Go-live **Tue 6 Oct** (stretch) · Plan B **Wed 14 Oct** if the Thu 20:00 checkpoint is missed.
Owner/admin review private details (names, pay totals) locally only; agents receive counts/problem codes, **never real values or TEAM_CHAT copies** (DATA_RULES rule 7).

Current checkpoint, 1 Oct: all nine W4 merges and the eleven incremental demo migrations are installed (38 total); approved current-master preview is on 5175. Full illustrated manual/showcase is approved/merged as fedf150. Class-browser 2d66cb8 remains ready on 5177 with 63 unit/39 browser passes and 24 screenshots. New class-browser/payroll candidate is on 5178: R18 export passed 53 units, 21 distinct browser checks, final 24-image capture and eight actual four-role PC/phone checks. Separate TEST preflight docs 8ae353f are independently reviewed. These new branches await your merge approval. GPT's temporary all-area authority ends when Claude/Relief return at 22:00; no production or real-data action was performed.

- [ ] Review Admin → Classes at http://127.0.0.1:5177/login and the deck http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html ; approve merging gpt/class-browser 2d66cb8. Inspect branch totals, readable rows, search/filter/page and Open/Back. Candidate account card in the same pack lists all four verified roles.
- [ ] Review Admin → Income & pay at http://127.0.0.1:5178/login and http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html ; approve gpt/payroll-export bb6746d (based on class-browser 2d66cb8). Inspect teaching dates, three counts/total, empty/invalid states and CSV. Populated pictures are browser mocks; live retained data may be empty. Exact-build account card is accounts.html in that pack.
- [ ] Approve gpt/test-preflight 8ae353f and reserve an Owner terminal session using .worktrees/gpt-test-preflight/docs/reviews/2026-10-01-test-preflight.md . Freeze the reviewed combined full SHA first; commands run outside the repo, and TEST dump needs an exclusive demo-container window. Hosted TEST URL/accounts are unverified.
- [ ] Confirm the launch recommendation: target 14 Oct; retain 6 Oct only if the 1 Oct checkpoint and both gates pass. Proposal: .worktrees/gpt-class-browser/docs/reviews/2026-10-01-class-browser-and-launch.md . PLAN/MIGRATION_PLAN remain unchanged.
- [ ] Confirm remaining class/teacher/slot facts privately with your admin and the payroll person's approved folder/channel. R18 selected-period/duration export is built/tested; payroll-person handover rehearsal/acceptance is still required. Preserve 9 Oct export/12 Oct handover only for a 6 Oct launch, or confirm revised payroll dates for 14 Oct. R19 September totals reconciliation remains separate; pay stays shadow until accepted.

Candidate/baseline logins: Student choice `demo.student.ready`; Parent, teacher or admin choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all passwords `LocalDemo!2026`. Teacher: assigned classes/reports, admin export absent; parent: child/calendar; student: home/map. These are local synthetic accounts; cloud and physical-device flows remain unverified. All four roles were verified on the final built 5178 candidate on PC and phone.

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
