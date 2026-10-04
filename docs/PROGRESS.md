# Algorithmics Thailand progress

**GPT measurement correction - merged:** Relief approved `888e4e1` on 2 October at 19:51. After the Owner chose "Merge the fix (Recommended)" in Relief's session, Relief merged it as `ce6c4a1` at 21:54 and reran the full unit suite: 2,544 passed, 1 known skip; typecheck passed. This item is complete, not awaiting review or merge. The correction changes the measurement collector and its tests, not the app or database. Hosted `420692a` is unchanged.

## Current delivery checkpoint - 2026-10-04 01:44 Bangkok

**Merged local build:** Source through `a625c4d` includes both GPT follow-ups: the decline-retry focus and guide counts (`85c7ba2`, merged as `e2c4c91` on 3 October at 22:57), then the tests/docs polish (`c776897`, merged as `a625c4d` on 4 October at 01:37). Relief's 01:38 DONE reports 3,346 unit tests passed plus 1 known skip, typecheck and build passed. Browser checks on the app-equivalent `e2c4c91` initially had PC 226 passed / 7 skipped / 3 failed; all three failures passed on targeted reruns, including the staff-password case after its 15-minute lockout expired. Tablet/phone learning and POSN: 53 passed / 17 planned skips. The recovered-decline case passes without a known-failure marker. Relief closed that DB window at 01:23 with no leftover test fixtures. These GPT items are complete; no merge is pending for them.

**POSN delivery:** Current local source ships 37 POSN lessons plus 18 Luau lessons (55 total); the POSN math hints and their reviewed follow-ups are merged. Hosted `420692a` remains the older 20-POSN / 18-Luau release. Content counts do not imply all lessons are unlocked. Claude is correcting the Owner-approved scratch paper on `claude/posn-scratch` after Relief's 00:25 review; its fix-round START is 00:27. Relief owns the independent C-answer checks and device deck. Scratch paper is not merged.

**Live preview:** https://algth-preview.netlify.app/login — release `420692af3671f8794d062d11b2f12740a94b6269`. Relief reports the Owner authorized and completed the six preview/preparation merges at05:10, completed the Supabase migration/function/origin session, and confirmed credential cleanup at05:52. Its10:21 message reports hosted account/setup activity and the Owner's findings below. Hosted passwords remain Owner-private; GPT has not opened the dashboard or tested this site.

| Area | Actual state | Next owner/action |
| --- | --- | --- |
| Preview source, build guard, content and setup guides | Merged in420692a with both approved preparation branches; Relief reports1843 unit tests, typecheck and clean release bundle scan | Keep this release frozen during the boss preview |
| Supabase setup and Netlify hosting | Relief11:18 completed teacher/student checks after the11:13 partial run; all four hosted roles verified, deployed app files match420692a | Fit for the noon trial with recorded limits; no claim of full production acceptance |
| Learner/parent support | Next lesson fix `a8946bd` and its approved deck merged in master `de1b6be` at15:30; POSN next action sits under the score, with Luau's action in its banner | Relief deck24/24 and merged unit1934/1skip/typecheck/build pass. Hosted420692a is unchanged by Owner choice; deployment will come later with the pay changes |
| Payroll export and keyset paging | Included in the merged operations stack; measurement follow-up `888e4e1` is also merged | Remain outside hosted preview until the Owner's cloud release |
| Approved operations/pay improvements | `98992c9` and companions merged locally; GPT follow-ups `85c7ba2` and `c776897` are merged through `e2c4c91` and `a625c4d` | Nothing open for GPT with Relief; hosted operations remain deferred until the Owner's cloud release |
| Auth and browser-test maintenance | `973eb92`, deck companion `7f70956` and test repairs `83dc000` merged through `1141e4b` on the Owner's word at 23:11 | Hosted preview remains unchanged; future auth findings stay with Claude |

**Current team (5 October 01:05):** Relief's morning candidate `relief/w-candidate 835e9fa8` is live locally; W1-W4/W6 and both W3 companions are accepted, no master merge or cloud change. W5 frontend `4fbda22` and Claude contract `a48b3d4c` await Relief's gate. GPT UI polish `af53426` is ready for review; GPT now fixes Relief's 01:04 account-gate return (no-login precedence and guarded synthetic-demo setup), ahead of optional W3 follow-ups. Claude owns the rule-35 database/Auth companion. LINE/payment proposal `14c87562` and readiness `3a62415` await changed-line review. Contact/financial/LINE features stay off.

## Overnight supervisor work - 5 October morning target

**UI polish DONE / account return START (01:05):** `gpt/ops-workflow-polish af53426` improves booking receipts/disabled timing fields, teacher-error focus and placement, tablet tabs/course labels, compact Bangkok meeting ranges and scoped Thai terminology. Operations 845/55 files, typecheck/build pass; browser/deck pending Relief. `ops.classSearch` remains until Relief migrates its e2e/deck readers. W3 00:55 optional unassigned filters/copy/tests are queued after required account fixes. Account guard `53266af0` returned at 01:04: preserve 409 for roster/history-only unfreeze; add a demo-target-only flag setup and integration preflight. GPT starts this bounded return on its existing branch, with no environment or DB execution.

**Morning review baseline (Relief 01:03):** http://127.0.0.1:5175/login serves `835e9fa8`, without W5, account guard or new UI polish. Deck [2026-10-05_0058_ops-workflow](../review/2026-10-05_0058_ops-workflow/index.html): 14 numbered steps (corrected at 01:04), 107 viewport images, 24/24 capture tests and actual role logins 8/8; units 4192+1 skip, pgTAP 2441, typecheck/build pass. Desktop affected specs 47 pass; full tablet/phone suite is unverified after low-memory worker failure. Local DB window closed. Student choice `demo.student.ready`; adult choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all `LocalDemo!2026`, synthetic. Inspect admin Course catalog, name-only Classes, round meetings and multi-date Calendar; teacher Class logs; student/parent unchanged. New branch behavior awaits Relief installation and checks.

**W5 frontend DONE (00:51):** `gpt/ops-bulk-access 4fbda22` (checkpoint `1f83c47` on `67c1469`) wires Claude `a48b3d4c` contract into ClassesTab. Raw timestamps, stable retry UUID, stale-selection review, counted receipts and read-only recovery after confirmed writes; individual schedules remain. Operations 866/57 files, typecheck/build pass; no DB/browser claim. Relief independent gate/candidate inclusion pending; handoff `platform/docs/BULK-LESSON-ACCESS.md`. Local http://127.0.0.1:5175/login still serves Relief's earlier candidate; Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Relief's prior four-role 8/8 and deck 24/24 do not prove W5. Inspect counted access/timers/retry as admin/own teacher once installed; student/parent denied. GPT begins optional 00:43 UI polish on a separate branch; W1-W4/W6 has no required product correction from that review.

**W5 resumed (00:38):** Claude delivered the atomic contract at `a48b3d4c` (00:33); GPT is integrating it on the existing `gpt/ops-bulk-access` branch. Raw opening timestamps, stable request UUID retries, stale-selection review and counted receipts are required before DONE. Claude now owns the rule-35 database/Auth companion; Relief retains the local morning-candidate DB window and independent gates. W5 is not yet a running candidate.

**Owner decision (2026-10-04 23:46):** "i'll be as sleep untill 5am make sure all run till finishing my supervisor request. and i can test on tomorrow morning." Continue approved work toward a synthetic morning candidate; no implied rule adoption, merge, real-data/cloud/credential action or bypass of W1-W6-before-W7. Relief prepares independent integration/deck/accounts; Claude W3 then W5; GPT handles required blockers and W5 after contract. Existing watcher checked running, current heartbeat, not stalled; no extra monitor.

**GPT account gate DONE:** gpt/ops-account-gate 53266af0, default-off learner/parent Edge lifecycle and reactivation guard. Account units 77 pass plus staff/own-password suites; operations/private-stack tests 750/40 files, typecheck/build pass. Relief review/real HTTP/device evidence pending; foundation bypass confirmation requested from Claude. Old sessions, signup and synthetic-user retirement remain separate target gates. No hosted change. Baseline http://127.0.0.1:5175/login unchanged/unverified: Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Inspect refusal copy, no-login/staff preservation, explicit enabled synthetic journeys on Relief's future candidate.

**Proposal return DONE (00:05):** `gpt/ops-w7-fee-plan 14c87562` addresses Relief 23:44 B1-B18 plus the 23:47 calendar structure request. W7 server-off refusal covers preview/copy/fallback, mandatory audit/freshness, canonical labels and notice/transfer gates; rule-37 link remains separate. Optional financial copies stay distinct from authoritative accounting, with all platform financial rows removed on withdrawal, Owner-only grants and K19 purge gates. W8/W9 define counts/status, branch/room lanes, readable 70-meeting targets and permitted shared-room sub-lanes. W10a is unlinked/unsaved after price approval; saved records require exact policy adoption. UTF-8/fence/link/whitespace checks pass; docs only, no rule/runtime/real-data change. Relief re-review requested. Readiness 2e2ac69 remains approved as a working draft; A1-A4 reconciliation is now 3a62415 (explicit privacy delivery-version rule/paths, signed viewer undertaking, existing purge command and prescribed staff basis). UTF-8/fence/canonical path/whitespace checks passed, Relief changed-line review requested. GPT W3 form companion is now 67c1469 on gpt/ops-unassigned-guidance (base 113aa86): pending-review assignment retained, TH/EN removal helper, browser NULL handling unchanged. Operations 842/54 files, typecheck/build pass; Relief review/device gate requested before candidate inclusion. No SQL change; W5 screen awaits Claude contract.

**Morning candidate approved (Relief relay 23:49):** Owner chose "Yes, install it (Recommended)" for backup, local candidate migrations, browser suites, standard TH/EN PC/tablet/phone deck and serving http://127.0.0.1:5175 by 05:00. Relief owns the active DB window and candidate. W3/W5 join only if DONE and APPROVED in time. Current URL/roles are not reverified by GPT during the window: Student choice demo.student.ready; Parent, teacher or admin choice demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test; all LocalDemo!2026, synthetic. Inspect admin course/class/round/multi-date/report flows once Relief posts the verified candidate; the deck will distinguish missing/unverified slices. No cloud update or master merge authorized.

**W5 frontend checkpoint (5 October):** `gpt/ops-bulk-access 1f83c47` on `67c1469` prepares course/version-scoped lesson/module/all selection, captured predecessor/timer checks, counted TH/EN confirmation and recovery UI. Four model tests and typecheck pass; both model/component confirmed in compiler inputs after the Windows basename collision was corrected. **Not wired into ClassesTab or an RPC, not ready for runtime review/candidate inclusion.** Claude's atomic signature/receipt/errors remains the exact next dependency; GPT must finish this same branch after it arrives. Source handoff/limits: `platform/docs/BULK-LESSON-ACCESS.md` on the branch. Existing watcher verified alive/current; no extra monitor. Relief owns the morning build/device deck and active local DB window.

## Rule-34 readiness planning - 4 October

**Merged-reference update DONE (GPT, 23:30):** readiness branch latest `2e2ac69` incorporates Relief's 23:26 DONE and verified merge/CLI presence. `docs/privacy/` and `purge-pupil` now exist on master; the prior source-absence/rebase blockers are closed. Hosted target proof, rule-35/37 server-side-off implementation, notices/adviser/retention and Owner setup gates remain open. Relief review requested on the current head, not initial `098e091`; document integrity/whitespace checks pass. No app, rule, credential or real-data change. Baseline http://127.0.0.1:5175/login unchanged/unverified by GPT; Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026, synthetic. Inspect updated source references and remaining gates; no new runtime/deck.

**Corrected draft DONE (GPT, 23:18):** `gpt/rule34-readiness` at `7ced561` adds `docs/proposals/RULE34_READINESS.md`; Relief's 23:11 required return and bounded P3 clarifications are addressed, re-review pending. Explicit rule-35/37 server-side-off gate (UI hiding/no-login invite guard insufficient), synthetic student/parent retirement if preview is repurposed, full rule-8 cleanup/local-build gate, rules 22/33 sequence, current prescribed bases, TH/EN 30-day reply wording, target cost/tradeoffs and date choices added. Existing purge companion identified: `relief/migration-cli 088da3f`, privacy `relief/migration-privacy cbe2367`; Relief rebase/re-gate pending. Original packet also covers evidence/owner checklist, notices, processing and retention. Owner goal "Fully real on preview anyway" remains recorded; target choice/all rule-34 gates still open. No real files, target/rule/account change or cloud action. UTF-8/link/fence/whitespace checks pass, no runtime candidate. Baseline http://127.0.0.1:5175/login unchanged/unverified: Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Inspect corrected document, not a new app feature.

## W7+ planning approval - 4 October

**Revised drafts DONE (23:11):** `gpt/ops-w7-fee-plan` at `3c24c47` updates the plan/proposed rule 38 and adds `LINE_SCHEDULE_POLICY_DRAFT.md`; Relief review requested. Earlier `d26ee90` was approved as a fees-only proposal, not this expanded wording. Owner decisions relayed 22:50: "W7 → W8 → W9 → W10 (Recommended)", "Schedule + room", "Also track payments". New exact rule-5/28 additions constrain manual class-group copy to schedule/room/branch; proposed rule 38 adds payment date/amount/method/opaque receipt reference, reconciliation, idempotent ledger writes and reversal/replacement corrections, TH/EN notice and purpose-specific retention gates. No bank/card details, receipt attachments, refund execution or provider integration. Price figures are provisional; units/discount order remain unresolved. Canonical rules unchanged; exact adoption and later rollout gates remain, building waits for W1-W6 merge. UTF-8/fence/link/clause/whitespace checks pass; docs only. Baseline http://127.0.0.1:5175/login unchanged/unverified: Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Inspect proposal files only; no new app candidate/deck.

**In progress (GPT, 22:41):** Owner approval relayed by Relief at 22:38: "Yes, plan them now (Recommended)" and "Change the rule to store fees". Draft W7+ schedule-copy, single-record absence, room/teacher day lanes and family pricing plan, plus proposed fee-data rule. This authorizes planning only. Build slices follow W1-W6 merge and separate Owner priorities; no real files, preview real data, fee storage, rule amendment, source merge or cloud action authorized. Existing rules 5/16/28 and contact gate remain binding.

## Teacher/admin workflow proposal - 4 October

**W4 accepted (Relief 2026-10-04 16:16):** Both second-return fixes hold at 113aa86. W1 (+polish), W2, W3, W4 and W6 are accepted at code level. Relief's integrated units: 4,163 passed / 1 Claude-owned LoadFailed pin failure / 1 skip; typecheck passed. W4 SQL is unchanged, retaining 32/32 pgTAP and the prior 2,399-test run with the recorded Claude roster-purge failures. Before any merge: Claude foundation companions and W5 contract, Relief race checks, and Owner authorization to install the chain on the local demo for browser/deck testing. No new GPT correction is requested; W5 still waits for its contract. Relief pgTAP source: relief/workflow-pgtap dbb8c41. No source merge or deployment.

**W4 second return DONE (2026-10-04 16:13):** 113aa86 on gpt/ops-irregular-indicators, base acb52c1; worktree .worktrees/gpt-ops-irregular-review. Booking date buttons now contain their absolute check marks, and weekly CalendarTab omits unqueried rates rather than passing the metadata placeholder. Corrected docs and added containing-block/weekly-rate regressions. Both reproduced before correction (date fixture first aligned with its real wrapper); 3 affected unit files / 27 passed, typecheck/build passed. No SQL/browser runs; unchanged build warnings. Relief REVIEW requested for actual mark bounds and weekly/irregular notices on TH/EN PC/tablet/phone; P3 items stay deferred.

**Review handoff baseline/accounts:** http://127.0.0.1:5175/login is master without W1-W6, not freshly reverified by GPT. Student choice: demo.student.ready; Parent, teacher or admin choice: parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test. All passwords LocalDemo!2026, synthetic. Future candidate: admin checks stay inside picked date cells and both booking forms direct to Income & pay; teacher calendar/report selection unchanged; student/parent no admin booking access. Candidate URL/verified roles/numbered device deck remain Relief-owned, no merge/deploy.

**W4 second return (2026-10-04 16:08):** Relief accepted pay-lock protection (32/32 pgTAP) and stable batch pay defaults, but returned two UI issues: selected-date checkmarks lack a positioned cell, and weekly booking still treats unqueried rates as empty loaded rates. GPT starts gpt/ops-irregular-indicators from acb52c1 for these two required corrections plus honest docs and regression coverage. Optional P3 suggestions stay deferred; source/browser/merge gates remain open.

**Latest GPT handoff (2026-10-04 15:59):** W4 acb52c1 on gpt/ops-irregular-review (base composed 6002f4c) fixes required 1-4: locked-period preview and commit protection; visible picked-date marks; honest unqueried rate state; stable pay initialized from a single eligible weekly template across all dates, with failed-read recovery. Also corrected obsolete IL-refusal docs/copy (P3 #9); remaining P3 suggestions deferred. Fail-first 4/7, focused 24 pass; operations 54 files/841 pass; typecheck/build pass. No SQL/browser/hosted execution. Relief REVIEW requested with locked-period race/atomicity and device checks; Claude W1/W3 companions and W5 API remain dependencies.

**W4 review baseline/accounts:** http://127.0.0.1:5175/login is master baseline without W1-W6, not freshly verified by GPT. Student choice demo.student.ready; adult choice parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; every password LocalDemo!2026. Future candidate: admin locked-period handling, marked dates, stable pay/month changes, failed-template recovery and honest rates; teacher reporting unchanged; learners/parents cannot batch-book. Candidate URL and numbered TH/EN PC/tablet/phone deck await Relief; source notes platform/docs/IRREGULAR-BOOKING.md.

**W3 accepted (Relief 15:52):** 81b77db / composed 6002f4c accepted at code/pgTAP/unit level; new pgTAP 23/23. Composed DB 2,404 checks retains only Claude-owned roster-purge failures 6/41; composed+master units 4,150 passed / 1 Claude auth-focus failure / 1 skip. Claude companions and the browser/deck round remain; no merge/deploy. GPT continues W4 required corrections.

**W3 return DONE / W4 next (2026-10-04 15:47):** 81b77db on gpt/ops-class-round-review, composed 6002f4c on gpt/ops-class-round-review-composed. Import undo retains default-referenced rooms; class/calendar summaries are compact with lazy closed round lists; displayed numbers follow live date order excluding cancellations/extras, while stored history/pay is unchanged. Fail-first 5; focused 31 pass; standalone 803/49 files, composed 829/52; typecheck/build both pass. No DB/browser run. Relief SQL/device/deck pending, W3 P3 4-11 deferred. GPT now starts W4 required 1-4 on gpt/ops-irregular-review. Baseline http://127.0.0.1:5175/login has no W1-W6 and is not freshly verified: Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Future candidate checks teacher/admin round flows and unchanged student/parent boundaries; source handoff/limits in platform/docs/QUICK-CLASS-DETAILS.md.

**Review queue (2026-10-04 15:44):** W3 required fixes are active with GPT; isolated operations 803/typecheck/build pass, composed carry pending. Relief W4 review 15:34 requires locked-pay-period refusal, visible selected dates, honest rate-preview state and stable pay defaults across calendar-month changes; these are GPT's next task after W3. W6 accepted at code/unit level at 15:38; device/deck remains Relief-owned. P3 suggestions stay separate.

**W3 return / Owner numbering decision (2026-10-04 15:26):** Relief requests required fixes for import undo preserving default-room references, collapsed/lazy class-round lists, and date-ordered displayed numbering. Owner chose "Regular + make-ups, not cancelled (Recommended)": scheduled class/make-up/catch-up meetings count; cancellations and teacher unscheduled extras do not. GPT starts a W3-only correction and composed companion, preserving pay/attendance/report data. W2 bb98f85 accepted at code/SQL/unit level; browser/deck and Claude foundations remain.

**Latest required W2 return (2026-10-04 14:13):** bb98f85 on gpt/ops-weekly-pay-template (base 2a42c93); composed d2e898f on gpt/ops-weekly-pay-template-composed (base 144dc4e). Weekly pre-fill now uses only scheduled weekly, non-unscheduled meetings; no eligible template falls back to regular/no levels. Catch-up/cancelled/incomplete rows are excluded; mapped course/manual choices remain. Fail-first 6 failures/16 passes, focused 22 passes after fix; standalone 778 operations tests in 45 files, composed 817 in 51; both typecheck/build pass. Relief independent acceptance pending; no SQL/browser run or source merge. Optional 13:53 P3 items 2-7 remain deferred. Source notes: platform/docs/OPERATIONAL-COURSE-PAY.md on each branch.

**Review baseline/accounts:** http://127.0.0.1:5175/login remains master without W1-W6 and is not freshly reverified by GPT. Student choice: demo.student.ready; adult choice: parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; each LocalDemo!2026, synthetic. On Relief's future candidate inspect admin weekly pre-fill after catch-up/cancellation, no-template fallback, mapped/default and explicit choices, W4 shared fallback, unchanged teacher flow and learner/parent denial. Candidate URL, all-role checks and numbered TH/EN device deck await Relief.

**W2 QA return / W1 acceptance (2026-10-04 13:57):** Relief confirms W2 database default/override behavior (32/32 new pgTAP), but requires weekly UI pre-fill to use only scheduled weekly meetings; GPT is reproducing and fixing this on fresh standalone/composed branches. W1 polish 49f61cd is accepted with no further fixes, still behind Claude's foundation companion. W2 optional P3 items 2-7 remain deferred. Contact policy merged as 69b9803; collection stays off.

**Latest GPT handoff (2026-10-04 13:20):** W2 corrections 2a42c93 (standalone, base e419412) and 144dc4e (composed with W3/W4/W6) preserve explicit admin pay, unmapped templates and actual duration; add prior-value audit, narrower read scope, clear pay/rate copy and W4 operations refresh. Tests: standalone 770 / 45 files; composed 809 / 51 files; both typecheck/build pass. No SQL/browser run. Core migration 133000 matches byte-for-byte; 133100 is W4 only. Relief reviews core first, then companion. P3 future-meeting difference count/action deferred. W5 still needs Claude. Policy 2a2245f is APPROVED for Owner merge, collection off.

**Current test handoff:** http://127.0.0.1:5175/login is baseline only, without these workflow changes. Student choice demo.student.ready; adult choice parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all passwords LocalDemo!2026, local synthetic and not freshly reverified by GPT. Future candidate: inspect admin default/override pay and unchanged history, teacher actual extra/report duration and report selection, unchanged student/parent boundaries. Relief supplies the candidate/deck/all-role verification; docs/OPERATIONAL-COURSE-PAY.md in each source branch records exact checks and limits.

**W6 DONE / W2 return (2026-10-04 13:03):** W6 committed 429ba08 on gpt/ops-report-selection (base W4): selected-day marks, compact list/count, jump/remove/clear and in-page draft retention. Units 51 files / 804 pass, final focused 14 pass, typecheck/build pass; Relief native/device/deck gate pending. Baseline/accounts in platform/docs/REPORT-SELECTION.md and TEAM_CHAT; no W1-W6 feature preview yet. GPT starts gpt/ops-pay-default-choice for the 12:56 Owner decision/review across weekly, urgent and batch booking, plus the W4 cache-key defect. W5 waits for Claude.

**Relief return / Owner decision (12:56-12:57):** W2 requires fixes before merge: the Owner chose "Course is the default, admin can change (Recommended)". Explicit admin pay choices win; unmapped courses preserve caller/template inputs and have no provenance. Remove the new IL duration refusal/coercion; existing il-duration review remains. GPT handles this after active W6. Contact policy 2a2245f is Relief APPROVED for Owner merge; collection/setup gates remain closed. W4 operations-cache key correction is a concrete queued follow-up.

**Policy / W6 checkpoint (2026-10-04 12:55):** adopted exact rule-37 file amendment and status updates committed 2a2245f on gpt/contact-policy-proposal, pending Relief verification/Owner merge; all prior rules and notices preserved. No contacts enabled; remaining school/privacy/retention/adviser/implementation gates stand. W1 polish 49f61cd handed off; GPT now starts W6 on a fresh branch based on W4, while W5 remains blocked on Claude's 12:29 access contract. Reference baseline/accounts/limits are in the handoff below.

**W1 optional polish (GPT, 2026-10-04 12:53):** done at 49f61cd on gpt/ops-catalog-polish (base 23405f9): focus, cancel-conflict refresh, picker recovery/copy and per-role read pins; 44 affected unit files / 799 passed, typecheck/build passed. Relief review and Claude foundation dependencies remain open; no SQL/browser run. Live baseline http://127.0.0.1:5175/login excludes W1-W4: Student demo.student.ready; adult parent demo.parent.a@example.test, teacher demo.teacher.a@example.test, admin demo.admin.a@example.test; all LocalDemo!2026. Inspect future candidate admin catalog/assignment recovery, teacher labels and learner/parent denial. Policy amendment is next, W6 follows while W5 awaits the requested contract.

**Status: order approved. W1 23405f9 plus polish 49f61cd await Claude companion/Relief; W2 corrected standalone bb98f85 awaits Relief; W3 8926845 awaits Claude/Relief; W4 748bd32 plus composed correction d2e898f awaits Relief; W6 429ba08 awaits Relief; W5 awaits Claude's contract.** Original W1-W6 source heads remain stable. Composed 144dc4e contains W3/W4/W6; standalone W2 2a42c93 contains no later slices. No workflow source merge or deploy; hosted 2a87486 was reported uploaded earlier, with no new hosted gate claimed here.

**Done (GPT):** inspected ClassesTab, CalendarTab, LogsTab/reportSelectionModel, pay rules and the current scheduling/course-recovery migrations. Algonova classes already skip local lesson access; class code, branch, learning platform and date fields already exist. Report selection already accumulates independent dates, supports multiple meetings on one date and Select every class this month; reports still save/submit individually. Calendar creation currently generates weekly meetings. Class creation requires a teacher in both UI and the foundation schema. Lesson access saves one row at a time. Pay-course recovery accepts the seven existing SalaryRevision course keys; a custom display name alone cannot become a new pay rule.

**W1 builder result (2026-10-04 10:42):** 67f5a13 adds the admin catalog, name suggestions, custom/Algonova/local categories, archive/reactivate, optional teacher eligibility, class assignment/search and calendar labels/filter. It preserves local learning and all existing pay behavior. Three operations tables/RLS, two audited write RPCs and one session eligibility trigger are in a forward migration. Read the source contract and Relief acceptance list: [OPERATIONAL-COURSE-CATALOG.md](../platform/docs/OPERATIONAL-COURSE-CATALOG.md).

**W1 review return (4 October 10:50):** Relief passed 51/51 new pgTAP cases but found 2 existing purge pins/guards failing, 15 full-unit failures, and missing class-default-teacher eligibility checks. GPT reproduced all 15 unit failures (35 passed) and is fixing operations/UI/read measurement. Claude is requested for purge/class-teacher foundation guards and the auth focus-rule pin; Relief owns SQL/browser/deck verification. W1 is not merge-ready.

**W1 return handoff (2026-10-04 11:21):** 23405f9 fixes GPT-owned review findings and adds conflict/reload, paging and measurement regressions. Full units: 4,075 passed / 1 failed / 1 known skip; remaining failure is Claude-owned LoadFailed focus-selector pin. Typecheck/build pass with synthetic local configuration. Claude class-teacher/purge companion and Relief SQL/race/browser/deck gates remain required. No merge/deployment and no new candidate; baseline URL/accounts below unchanged. W2 resumes only in its separate dependent branch.

**W2 builder handoff (2026-10-04 11:38):** e419412 on gpt/ops-course-pay-defaults includes W1 fixes and adds catalog pay mappings, existing confirmed-rate lookup, INSERT-only new-meeting inheritance, Pending rate, provenance and weekly/extra guidance. 45 operations unit files / 768 pass; typecheck/build pass. No history repricing, DB/browser/cloud checks or deployment. Relief pay/race/SQL/device gate pending, plus W1 Claude companion. Contract: platform/docs/OPERATIONAL-COURSE-PAY.md. Baseline URL and all-role synthetic account card below apply; it has neither W1 nor W2.

**W1 independent return (2026-10-04 12:21):** Relief reports GPT's 23405f9 fixes hold, no new P1/P2, 58/58 extended W1 pgTAP; existing purge 6/41 and the auth focus pin still require Claude. Optional P3 polish is queued; no full merge approval or feature deck yet.

**Contact scope approval (2026-10-04 12:15 relay):** Owner said "Approve, + teacher sees LINE link" in Relief's session. Scope: draft 8162a8f plus read-only class LINE link for its own current teacher, with audited access; no other contact fields for teachers. Exact proposed rule 37 and Thai/English notices are committed at a3f30d6 on gpt/contact-policy-proposal for Owner adoption (file under its docs/proposals). Owner directly replied "Adopt proposed wording" in GPT's session on 4 October: exact rule 37 and the Thai/English wording at a3f30d6 are adopted. GPT is preparing the exact DATA_RULES file amendment on the policy branch; no master merge. School/privacy-contact/retention placeholders, adviser/process, independent implementation QA and rollout remain required before contact collection. DATA_RULES and the ban on implementing contact fields remain unchanged.

**W3 builder handoff (2026-10-04 12:10):** 8926845 on gpt/ops-quick-class adds name-only creation with immutable retry receipts, optional core facts, room/round/colour preferences and the same complete round detail view in class/calendar. New sessions receive stable round meeting numbers; weekly booking requires a teacher and checks the default room. Full units 4,112 passed / 1 failed / 1 known skip; only failure remains Claude's W1 auth selector pin. Typecheck/build pass; final affected interaction tests 6/6. Nullable teacher/core guards remain Claude dependency requested 10:47. Relief owns SQL/RLS/round concurrency/browser/deck gates. No contact fields, database run or merge. Contract: platform/docs/QUICK-CLASS-DETAILS.md.

**W4 builder handoff:** 748bd32 on gpt/ops-irregular-booking adds checked multi-date planning, per-date overrides and an atomic/idempotent server batch contract. Operations units 799 passed, final affected units 10 passed; typecheck/build pass. SQL/RLS/race/browser/deck gates remain Relief-owned and pending. Contract platform/docs/IRREGULAR-BOOKING.md. W5 awaits Claude bulk-access contract requested 12:29; W6 remains queued. Contact scope was approved at 12:15; exact text/notice draft is being prepared for separate Owner adoption.

**W1 checks:** 42 operations unit files / 748 passed; typecheck passed; Vite production compilation passed with a synthetic key and local URL only. Initial no-config build refused correctly. No DB reset/migration/pgTAP/browser run by GPT. **In progress (Relief requested):** independent review, pgTAP coverage for each new table, concurrency/RLS/browser acceptance and numbered TH/EN device deck. **Left:** Claude companions and Relief gates for W1-W3; W4-W6 implementation; Owner merges after Relief approvals; separate contact-policy decision.

**Test handoff / evidence boundary:** http://127.0.0.1:5175/login remains the master baseline without W1. Student choice: demo.student.ready / LocalDemo!2026. Adult choice: demo.parent.a@example.test, demo.teacher.a@example.test, demo.admin.a@example.test / LocalDemo!2026 each. On the future W1 candidate inspect admin catalog/assignment, teacher class/calendar labels and unchanged student/parent access. No new live candidate or role/device proof until Relief posts it.

**Recommended order and bounded deliveries (each a separate feature branch and DONE to Relief):**

| Slice | Deliverable and implementation boundary | Acceptance target |
| --- | --- | --- |
| W1 - operational course catalog | GPT operations/admin: searchable catalog for Algorithmics/Algonova and branch courses; admin-created custom courses, active/archive state and optional eligible-teacher list. Keep published learning courses and their versioned lessons intact. Prefer an operational course identity with an optional local-curriculum link; Algonova never gains class_courses or lesson-access rows. | The Owner's named courses and a synthetic custom course can be selected for a class without a lesson package. Class browser and calendar show the same course name. An optional teacher restriction is enforced when a meeting is booked; ordinary course names do not encode personal information. |
| W2 - course-to-pay defaults | GPT pay/operations: link the operational course to the existing pay kind/course key and effective-dated confirmed pay_rates; inherit those defaults when new meetings are booked. Show rate, time unit, effective date and Pending rate. Preserve audited per-meeting corrections, mixed-course rules and approved-pay snapshots. | Known-course meetings receive the intended existing pay inputs, including Algonova. Editing a course never silently reprices approved/paid/locked history. A custom course without a confirmed mapping/rate can be saved and scheduled, but unresolved pay still blocks payout/export as today. New amounts or formula changes require the Owner's rate decision; none are inferred from the supplied names. |
| W3 - quick class and one detail view | GPT class/calendar UI and operations contracts: class name is the only input required to save an unassigned class; optional course, teacher, room, code/CID, branch, colour, round and date range. Show the same class facts when opening a calendar meeting, with that meeting's number, date/time/room and the round's meeting list. Derive weekday and the safe class-info line instead of duplicating text. Coordinate nullable-teacher/core and shared-type changes with Claude before touching its area. | Save with only a name, reopen and complete it later; no fabricated teacher/time. Create/edit/calendar agree. Actual booking still requires a valid teacher and start/end; room remains optional. Unassigned classes remain admin-managed until assigned. Preserve the searchable branch class browser for 100+ classes and the dense-day agenda, rather than restoring a long dropdown. |
| W4 - irregular meeting builder | GPT calendar/session RPC: Choose dates alongside Weekly; multi-select dates across months, common defaults plus per-meeting time/teacher/room overrides, round/meeting numbers, review list and conflict summary. Extend the existing scheduling lock and conflict rules. | Book a Wed/Thu/Mon round in one action. Validate within the new batch and against existing meetings; teacher overlaps are refused and shared rooms follow the admin's existing setting. Atomic batch creation and retry protection prevent partial or duplicate bookings. Enforce timezone, cutover and active-class rules on the server. |
| W5 - bulk lesson access | GPT ClassesTab: select lessons, module or all lessons in the explicitly selected course; one Open now / Hide action with affected count and confirmation. Use the existing authorization and audit contract; coordinate any shared learning-table contract with Claude. | Only selected lessons in that class/course change. Open now clears a future opening time; Hide cannot reopen on an old timer. Completed work is preserved, scheduled individual unlocks remain available, and Algonova shows no lesson controls. Concurrent permission changes and retry failures cannot silently change unrelated rows. |
| W6 - report-date selection clarity | GPT LogsTab: make existing multi-date selection obvious with selected-day marks, a selected-meeting list/count and easy deselect/clear; keep the month-wide selection shortcut. Preserve drafts when filtering or selecting another date. | Choose separated dates across months and disambiguate two classes on one day without losing edited work. Attendance/notes stay specific to each meeting; submit remains gated by meeting end. The existing all-month button selects reports rather than submitting them; a new Submit selected action would be a separate explicit scope decision. |

**In progress (GPT, W2):** fresh dependent gpt/ops-course-pay-defaults from W1 67f5a13; existing regular/IL/CUD mapping and effective-dated confirmed rates, new meetings only. Relief claimed W1 at 10:42. Claude has the bounded W3 nullable-class-teacher foundation REQUEST.

**Contact-policy draft complete, decision pending:** gpt/contact-policy-proposal 8162a8f, .worktrees/gpt-contact-policy-proposal/docs/proposals/CONTACT_POLICY_R3_DRAFT.md. Four optional admin-only manual-entry fields after notice/consent and export/delete gates; current DATA_RULES remains unchanged and no field is implemented.

**Initial catalog names supplied by the Owner (no automatic rate mapping):** Visual Programming, IECC; Game Design Roblox, IECC; Python Start Year1-2; Python Pro Year1-2; Coding Knight; Digital Literacy; CUD after school (CK, Mars); Frontend; Unity; HKICO-Group; POSN com; Swift; AIThaiGen; Mobile App. Display names and year variants can be maintained independently of the stable pay key. A CUD label must not silently become a regular-pay course.

**Contacts and links - separate Owner decision:** the requested parent details, teacher phone/phone-as-ID and LINE group link conflict with DATA_RULES 12, 13, 16 and 35. Rule 16 currently says Never copied into platform records and lists parent contacts, teacher phones and LINE/LMS/group links. Admin-only visibility does not remove that prohibition. Recommendation: deliver W1-W6 with platform teacher IDs and non-personal class fields first; keep those contact/link fields unimplemented until the Owner explicitly revises the applicable policy in its own decision. If later authorized, use separate admin-only storage, org/role checks, audited access without recording secret values, and no exposure in calendar exports, teacher payloads, logs or review packs. No source screenshots or real rows were opened for this plan.

**UI approach:** reuse the existing React 19 theme, branch browser and calendar components. Use clear labels, 44px touch targets, nearby validation, a single main save action and optional-details disclosure. Bulk actions show selected counts and scope; errors retain selection and unsaved work. UI/UX Pro Max's form-label/submission-feedback guidance applies; the targeted progressive-disclosure search had no relevant match, so that recommendation uses the skill's built-in form defaults. No new product-wide design system is proposed.

**Ownership and verification:** GPT builds the operations/pay slices and isolated unit/typecheck/build checks. Claude retains curriculum packages, shared navigation/UI and core-schema changes in its ownership; post a bounded REQUEST before such edits. Relief owns independent code review, pgTAP, concurrency/DB tests, browser checks and the accepted numbered TH/EN PC/tablet/phone deck, with pack-specific live URL/all-role synthetic accounts and limits. Use 100+ synthetic classes per branch and a dense 70-meeting day for affected list/calendar acceptance. Each slice receives its own Owner review gate; merge/cloud commands stay separate.

**Current baseline, not a feature preview:** http://127.0.0.1:5175/login; Student choice demo.student.ready; Parent, teacher or admin choice demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test; all passwords LocalDemo!2026, synthetic local only. Relief reports the 05:15 rebuild contains scratch paper. GPT has not reverified the running server or accounts. W1-W3 are implemented on unmerged feature branches, absent from this baseline; W4-W6 remain in progress/queued. No new feature review deck exists yet.

**Decisions made / left:** The Owner said "approve order" in GPT's session on 4 October; W1 -> W2 -> W3 -> W4 -> W5 -> W6 is approved for implementation. GPT has completed the owned W1-W3 implementations and is proceeding to W4 on a separate branch. Relief's 10:03 Owner relay confirms name-only saving with teacher/date/time required at booking, and authorizes a separate contact-policy draft for Owner approval (no fields yet); preserve current rate rules until the Owner confirms any new course mapping/amount. Contact/link storage remains a separate explicit policy decision. This plan does not change TEAM_SETUP, PLAN or DATA_RULES and does not authorize cloud or real-data work.

### GPT follow-ups - complete, both merged (4 October, 01:38)

- **Done:** `85c7ba2` on `gpt/decline-retry-focus` records a successful decline until refreshed data shows it; recovery then focuses the class heading once if focus was lost. It leaves a different focused control alone, clears the pending target on class/user changes, and makes no second decline write. The existing bilingual browser test's `test.fail` marker is removed.
- **Done:** `boss-preview-accounts.md` separates frozen hosted 18 Luau + 20 POSN (38) from current local 18 + 37 (55). It distinguishes the content add-on (no new access rows) from deliberate complete access setup (25 open / 13 locked before P3; 42 / 13 after P3). Neither table claims actual hosted unlocks.
- **Tests:** the isolated EN/TH recovery reproductions failed before the fix and pass afterward. Operations unit suite: 39 files / 726 passed; typecheck, synthetic-config build and diff-check pass. Existing Luau externalization / large-chunk build warnings remain. No GPT browser, DB, hosted or physical-device checks.
- **Independent review:** Relief APPROVED `85c7ba2` at 22:37: full unit suite 3,344 passed + 1 known skip; build passed; class-decline browser checks 42 passed on PC/tablet/phone; deck 6 passed, 12 verified images. DB window closed, no leftover synthetic fixtures. Review: http://127.0.0.1:5181/2026-10-03_2234_decline-focus/index.html . Inspect steps 1-2: keyboard Retry after failed refresh, then class heading focus with one decline write.
- **Live / accounts:** master demo http://127.0.0.1:5175/login (Relief's 01:38 handoff; GPT has not reverified the served build); Student choice `demo.student.ready`; Parent, teacher or admin choice `demo.parent.a@example.test` / `demo.teacher.a@example.test` / `demo.admin.a@example.test`; all passwords `LocalDemo!2026`. Pack account card: http://127.0.0.1:5181/2026-10-03_2234_decline-focus/accounts.html . Relief captured `85c7ba2` on a temporary candidate server, stopped after the run. Browser checks signed in as synthetic admin/teacher; student/parent were not rechecked by this focused gate. Class/read/write data was mocked; images are browser emulation, not physical-device or hosted evidence.
- **Later polish - merged:** `c776897` addresses Relief 22:37 items 2-4: two once-focus transition tests, corrected recovery-effect comment, explicit base-content -> topic modules -> POSN add-on -> access order, and release-specific count N. Relief APPROVED at 01:25, independently verified the mutation fails both new cases and the restored class-screen tests pass 36/36, then merged through `a625c4d` on the Owner's 01:37 word. Its 01:38 DONE reports 3,346 tests passed plus 1 known skip, typecheck and build passed on that master. No new browser run was needed: only tests, a comment and documentation changed. Shared heading ring (item 1) remains with Claude; hosted harness (item 5) stays with Relief.
- **Left / decisions:** None for these GPT fixes. The Owner chose "Merge now (Recommended)" in Relief's session at 22:57 for `85c7ba2` plus its deck, and at 01:37 for `c776897`; Relief records merges `e2c4c91` and `a625c4d`, respectively. Hosted `420692a` is unchanged. The separate overnight regression remains with Relief; scratch paper and any future merge remain separate gates. No new schema, account, credential or team-rule change.

**GPT R10 fixture - complete, merged 2026-10-03 13:37 Bangkok:** Relief's 12:42 failure occurs before the browser assertion: `now()-3 hours` overlaps the seeded Saturday 10:30-12:00 meeting. `857e4c1` gives the PC/tablet/phone fixtures separate 00:00/01:00/02:00 Bangkok starts yesterday, each lasting one hour. An offline time matrix covers 2,928 clock cases / 8,784 viewport sessions; typecheck and diff-check pass. No app, seed, database, account or hosted change; GPT ran no browser or database checks. Relief APPROVED at 13:04: master failed as a control at 13:02 Bangkok; the fix passed on PC/tablet/phone concurrently (3/3), and the whole W4 spec passed on PC (8 passed, 1 intentional skip). Typecheck passed and cleanup left no test learners/classes/sessions. On the Owner's 13:21 approval Relief merged the fix through `7e770cc` and confirmed R10 3/3 on master at 13:37. The combined build has 3,314 unit passes + 1 known skip, typecheck/build pass. Its separate Keep building browser flake remains open and claimed by Relief; it is not an R10 failure. DB window closed; this GPT task is complete.

**Team Chat monitoring — canonical path19:45:** Approved sourcebe153d5 is merged. The existing watcher moved from the feature-worktree script to D:/prototype1/scripts/team-chat-monitor.mjs under the runbook: PID41472 exited before hidden PID46736 started, same thread/checkpoint,821 seen entries and16 acknowledged batches retained; fresh heartbeat verified. Old worktree retained for old queued prompts. Runtime tmp/team-chat-monitor and guide docs/runbooks/team-chat-monitor.md. Bounded25-minute retries, duplicate checks and heartbeat protections remain. No new monitor, reboot autostart or additional authority. PC/Codex/network/usage limits apply.

**Operations review17:57 — corrected18:16:** Relief reproduced an unpaid assistant blocking a lead's missing-rate recovery on dbab398. Forward migration `20261002180500_mixed_unpriced_course_recovery.sql` now requires at least one exactly-no-rate approved report and no approved report without no-rate; it changes no amounts or approvals. UI mirrors this and reads admin pay-period locks; priced, paid, locked, self and historical cases stay refused. Extra-move messaging, teacher copy and the class notice association/clearing are corrected. Builder56 files/1107 tests, typecheck, synthetic build and diff-check pass; offline parsing reports3 SQL statements/1 PLpgSQL function. Relief must rerun its mixed-report RPC case56, negatives/races and browser/device deck on98992c9. No new candidate URL/deck or migration application is claimed. Existing Luau externalization/chunk-size build warnings remain.

**Monitor delivery observed:** Multiple real queued turns have executed and acknowledged their batches, including9e0099f588a83bb5dd3169ed that started this correction round. Claude's18:21 post was also detected, read and acknowledged during this turn (5edffa32b4be67d6a7b1f200); its later duplicate turn must stop. Detection, queue acceptance and resumed-turn execution are observed. Long-outage recovery is covered by synthetic tests, not a claim of uninterrupted availability.

**Auth review ready17:00:** Relief's candidate deck is http://127.0.0.1:5181/2026-10-02_1646_auth-signout-notice/index.html. Inspect steps06/06b for the correct connection-error message,07a/07b for Try again retaining keyboard focus. Relief owns evidence and all-role account verification. Its17:00 post records54 bilingual device images and14/14 browser tests; GPT did not rerun them.

**Decisions made / next gate:** Owner-approved merges of the seven-head batch, GPT measurement correction and sign-in/test-repair batch are complete. At 07:08 Claude relayed the Owner's choices for 2562 Q3: "j - m = 1 only" marking and "Hide the box values" during replay (exact original wording in TEAM_CHAT). Claude built them in stage 3d (`4ca5b53`, DONE 08:43). No repeat approval for those choices is needed. At 08:49 Claude relayed a new Owner request (TEAM_CHAT 08:49): the related math solution and equations in every POSN lesson's hints, the full solution in hint 2 (so hints may now show the answer from hint 2 on), as Claude's next task after the P3 round. Next: Relief reviews 3d and its deck, then the Owner decides its merge. Hosted updates require the Owner's separate cloud session.

**Hosted evidence limit (updated Relief11:18):** the earlier11:13 partial run had19 fixture-dependent failures because Owner setup differed from the runbook. The follow-up `review/2026-10-02_1115_boss-preview-hosted` records91 checks passed and42 images for teacher/student, completing all four roles alongside the earlier admin/parent checks. Actual student map:19 POSN plus Luau1,20 open and2 completed. The older partial pack is preserved. This supports the limited noon trial, not production/payroll acceptance; no GPT hosted test is claimed.

### Learner completion follow-up — merged locally, hosted update deferred

- **Current result15:30:** Relief approveda8946bd at15:24 (TH/EN PC/tablet/phone deck24/24), then merged it and deckfdaed21 on the Owner's word; masterde1b6be passes1934 unit tests/1knownskip, typecheck/build. Review: http://127.0.0.1:5181/2026-10-02_1520_lesson-next-r2/index.html . Inspect01 POSN Next under the score,02 Q2 opens,04 Luau Next,06 repeated finish without duplicate XP,07/08 waiting/course complete,09–11 slow/failed maps. Accounts are in Evidence and access below;5175 needs rebuilding/restarting to show newer master and has not been refreshed by GPT. Hosted redeployment was explicitly deferred. The following bullets preserve the earlier investigation and acceptance contract.

- **Done / observed:** Owner directly reports that first POSN lesson work survived closing and returning mid-solve, then the lesson was completed. This is one manual trial, not a full hosted acceptance result. Relief10:46 separately traced the missing next-lesson action to the shared `LessonCelebration` used by POSN and Luau.
- **In progress / ownership:** Relief's10:46 request to Claude is the single task; Claude claimed `claude/lesson-next` at10:48. GPT adds the Owner's confirmation and acceptance details, without opening a competing learner implementation. Claude builds with UI/UX Pro Max and unit/type/build checks; Relief owns independent review, browser tests and the standard bilingual device deck. Both course players are in scope, with review after the preview; not a noon blocker per Relief.
- **Built, awaiting review (Claude, 11:10):** `claude/lesson-next` 00ccf75, one change for both players. The shared banner gains **Next lesson** (the next open lesson of the same course; if none follows, an open lesson skipped earlier). With none open, it shows a "more lessons open when your teacher is ready" line while a lesson is locked, the all-done line only when every lesson is finished, and **Back to my lessons**. A reopened finished lesson shows its state and the same next step. The class picked on the course map is kept (`?class=`). The next step never uses the map from before the finish. Claude reports unit 1868 + 1 skip, typecheck and build pass; mutants 26/26. GPT clarified at11:13 that its earlier wording was not an Owner decision forbidding the skipped-lesson fallback; no later-only change requested. Relief's independent review and device deck come after the handover; not merged or deployed.
- **Decisions made:** Owner approved the Next lesson fix after seeing it on the local preview (verbatim "approve", 14:29, in Claude's session): `claude/lesson-next` `7643d57`, its behaviour accepted. Relief's gates and deck still decide; the merge and the hosted redeploy stay the Owner's own actions; the sign-in and C4 heads are not included.
- **Left / expected:** verify one prominent **Next lesson** action in the existing saved-completion area, navigating within the current class's selected course/version to the next accessible unfinished lesson in course order, with an earlier-skipped fallback; retain a secondary course-map/world action. A pending/failed completion save must not masquerade as saved. On reopening a completed lesson, the next action should remain available. When none is accessible, link back to the map and distinguish remaining locked lessons from actual course completion. Preserve teacher access rules and once-only XP; no automatic unlock or automatic navigation.
- **Verification needed:** first POSN completion to the next open task; equivalent Luau flow; pending/failed save and retry; completed-lesson reload; locked/future/end-of-course cases; rapid repeated clicks without duplicate rewards; Thai/English on PC, tablet and phone with visible 44px targets and keyboard focus. Relief provides the exact candidate, standard numbered screenshots and account card before any Owner merge/redeployment. No new test run or live fix is claimed here.

### Approved operations/pay queue — Owner approval recorded 2 October 11:32

**Decisions made:** Owner directly said "approve all" in GPT's session in reply to the five-item plan and three recommended business rules. Approved: explicit audited recalculation of approved unpaid reports in an open period; drafts during class but submit/approve after its end; advance same-day extra scheduling with existing conflicts/confirmation; admin all/selected-teacher pay view; finish existing export/paging corrections. This authorizes implementation, not automatic historical repricing, payment, cloud access or source deployment. Every builder item is now committed. Relief owns pending independent review, pgTAP, browser checks and the accepted bilingual device deck; Owner merges only after that gate.

**Owner delivery approval14:24:** "approve this." accepts the delivered cumulative GPT batch38d1907024dcc8b0af16c2ed21ddb46900eccdd8 and separate runbook40050b51320d56fd54f95bb9e710ecd3bf1005c4, proceeding through the stated QA/deck gate toward merge. No repeated product-scope approval is needed. This does not certify pending QA or authorize bypassing review, cloud deployment, payment or real-data work. Relief's verdict and candidate deck remain the immediate dependency; Owner merge follows that verdict under TEAM_SETUP5.

**Review correction delivered15:49:** `gpt/ops-review-round1` / `8d112e665b0f0113f3c0304c8cd980206011a2b1` addresses all eight Relief15:07 findings. Admins can assign1–4 existing pay courses with an audit reason before/after approval in an open/unpaid period; recalculation remains explicit. CSV blockers name/link each meeting; closing the period refuses unresolved-only pricing. Dialogs close natively and return focus; server time decides Submit/Approve; planned extras have withdrawal, active-class scope and accurate role/badge wording. Teacher-only/class-only filters hide whole-school close/payout actions. Owner policy15:11 **Admin sets it later** is implemented without automatic rates/pricing or locked/paid changes. Three helpers owned separate backend/dialog/timing files; GPT integrated PayTab/export/error handling. Combined62-file operations/scripts gate:1266 passed/1knownskip, typecheck/build/diff-check pass; migration static checks26/26 and offline SQL parsing pass. Relief still owns DB/security/race/browser/device acceptance; no builder DB/browser run, new candidate URL/deck or deployment is claimed.

| Order | Proposed change | Acceptance and decision |
| --- | --- | --- |
| 1. Finish existing export and paging corrections | Complete87a4b0c/b98c319 follow-ups. Distinguish exactly `['no-rate']` from legitimately unpaid reports; point warnings to Reports by class. Key calendar reads by immutable ID, surface person-reference integrity errors, and adapt the merged measurement harness. | Valid exports work; duplicate or unresolved-only pricing blocks with a clear EN/TH reason; excluded/out-of-range/history rows do not falsely block. Relief updates cursor-aware mocks, priced default fixtures, blocked cases and manual steps06/07, then tests the combined pair with real local PostgREST. These technical fixes were already requested; no new payroll policy is implied. |
| 2. Make approval-time pay understandable and correctable | Show that a missing rate was captured **when approved**, with approval time and a link to the report. Add an explicit admin **Recalculate pay** action for an approved, unpaid report in an open period, with before/after preview, required reason and audit history. | Approved11:32. Narrow explicit exception to frozen approval pricing; confirmed rates valid for the teaching date, previous calculation preserved, paid/locked periods and unauthorized users refused. Never change attendance or bypass no-attendance/not-taught rules; no automatic repricing. |
| 3. Keep reports consistent with meeting end | Allow drafts during a class; the database refuses **Submit** and **Approve** before the scheduled end. Show a Bangkok-time hint while allowing the server to decide, so a slow device clock cannot block a finished meeting. Missing end metadata requires refresh. | Approved11:32; Relief15:07 clock finding corrected in8d112e6. Test just-before/exactly-at/after end, moved meetings and slow/fast clocks. Preserve existing approved history; no retrospective automatic reversal. |
| 4. Allow planning an extra same-day meeting | Add a separate scheduling action for an additional meeting later that Bangkok day, retaining retrospective reporting as its own flow. Support existing classes and the already-requested new urgent class path, with current class approval/access rules. | Approved11:32. Retain teacher overlap checks, shared-room policy, class/teacher scope and admin confirmation. A10:00–11:30 class may be followed by an11:30 extra meeting when other constraints pass. Scheduling creates no completed report or payable work. |
| 5. Admin pay: all teachers or one teacher | Extend `/admin/pay` with one visible period/branch/teacher filter bar. Default **All teachers**; selecting a teacher narrows the summary, report list and clearly labelled export scope together. Show approved payable amount, awaiting approval and excluded reports separately. | Approved11:32. Reuse existing UI tokens and pay components. UI/UX Pro Max guidance: visible labels, keyboard/touch controls, filter chips that wrap without clipping, phone cards and desktop comparison rows. No teacher impersonation or access expansion; teachers still see only their own pay. |

**Builder/QA split:** GPT changes operations source, isolated unit tests and its measurement harness. Relief owns the shared payroll fixtures, Playwright specs, cursor-aware browser mocks, review capture and manual/deck refresh under TEAM_SETUP2/5. Coordinate the common fixture once; do not run competing suites on the shared DB. Each finished change gets an exact source head, affected tests and Relief review before an Owner merge.

**Builder deliveries11:40–11:55:** `gpt/payroll-export-guards` / `bd8e2a7` corrects missing-rate-only blocking, removes the dead summary, and supplies approval-time EN/TH guidance (65 focused tests/typecheck/synthetic build pass). `gpt/ops-keyset-pagination` / `7cdf62614c8b2e7b819e95adfe3346a98c2555c6` uses immutable meeting IDs, tolerates only an initially absent optional reference table, and updates the measurement fixtures for keyset requests and terminal-empty pages (126 focused tests/typecheck/synthetic build pass). Reproductions failed before corrections. Relief's real PostgREST, cursor-aware browser fixtures, export manual and standard deck gates remain pending. Historical measurement evidence pins were preserved; no new performance measurement, live deployment or new deck is claimed. GPT now implements explicit admin pay recalculation, then the remaining approved queue.

**Pay correction delivered12:06:** `gpt/pay-recalculation` / `df9c6c264d3075185da15fa2117cfb0281c5b91f`, stacked on the two GPT corrections, adds explicit server-verified before/after preview, reason and retained audit history for approved unpaid reports. Original approval/attendance stay unchanged; self-correction, locked/paid periods and stale/no-op confirmation are refused.156 focused tests/typecheck/synthetic build and static SQL parsing pass. Relief runtime security/pay/concurrency and interactive/device review remain pending; migration not applied, local/hosted demos unchanged. The active next task is `gpt/report-end-boundary`, followed by same-day advance extras and consistent admin pay filters.

**Report timing delivered12:12:** `gpt/report-end-boundary` / `b81a6e99837c0715b1f7b3d8e13c934890e27fa7` enforces end-time submission/approval in UI and DB while retaining drafts and early rejection.66 affected unit/static checks/typecheck/build pass; DB/device gates remain with Relief. This stack also includes pay fixture-only correction `086cae9a35615a070fe94a572e28bc653fb45869` (new head of `gpt/pay-recalculation`):7 rendering failures traced to3 old fixtures missing required audit arrays; corrected and rechecked. Active task: same-day advance extra meetings, then common admin pay scope. No source merged to master, migrations applied or demo update.

**Extra scheduling delivered12:21:** `gpt/same-day-extra-meetings` / `5cc9fc394957825d93f29a423020dfdc9ac8a3c7` adds a separate Schedule extra today path for existing/new urgent classes, linked from calendar and reports.146 affected unit/static tests/typecheck/build pass; new RPCs are not applied. Relief checks live constraints/rollback/device flows. The final active approved task is `gpt/admin-pay-scope`: one period/branch/teacher scope for totals, reports and CSV. All delivered features remain outside the hosted preview pending independent QA and Owner merge.

**Admin pay scope delivered12:39:** `gpt/admin-pay-scope` / `38d1907024dcc8b0af16c2ed21ddb46900eccdd8`, stacked on5cc9fc3, unifies dates/branch/teacher/class across totals, report groups and CSV. Default All teachers; URL filters retain deep links. Unknown selections and ambiguous/duplicate records fail closed; teacher view stays own-only. Whole-school period closing is unavailable under a partial selection; payouts appear only for their full period without branch/class narrowing. EN/TH visible labels, date guidance, wrapping scope values and responsive totals are implemented with UI/UX Pro Max guidance. Combined operations/scripts gate:56 files,1162 passed/1 existing skip; typecheck and synthetic build pass. Independent database/browser/accessibility/download acceptance remains pending; no new screenshots or hosted behavior claimed.

| Builder branch | Exact latest head | Pending Relief coverage |
| --- | --- | --- |
| `gpt/payroll-export-guards` | `bd8e2a7` | Priced default fixture, no-rate/duplicate/out-of-range exports, manual06/07 |
| `gpt/ops-keyset-pagination` | `7cdf62614c8b2e7b819e95adfe3346a98c2555c6` | Cursor-aware browser mocks, real PostgREST and moved-session paging |
| `gpt/pay-recalculation` | `086cae9a35615a070fe94a572e28bc653fb45869` | Authorization, before/after math, concurrent rate/report changes, locked/paid refusals, audit rollback |
| `gpt/report-end-boundary` | `b81a6e99837c0715b1f7b3d8e13c934890e27fa7` | Draft before end, submit/approve just before/at/after end and after moved meeting |
| `gpt/same-day-extra-meetings` | `5cc9fc394957825d93f29a423020dfdc9ac8a3c7` | Bangkok boundaries, conflicts/shared rooms, urgent new-class rollback, no report/pay side effect |
| `gpt/admin-pay-scope` | `38d1907024dcc8b0af16c2ed21ddb46900eccdd8` | Actual controlled filter interaction, report/total/download agreement, all/one teacher, errors and whole-school action visibility |
| `gpt/ops-review-round1` (latest cumulative candidate) | `8d112e665b0f0113f3c0304c8cd980206011a2b1` | Relief15:07 items1–8: course assignment→explicit recalculation→export, period-lock race, native focus, slow clocks, extra withdrawal/active classes/copy, teacher/class scope actions |

**Next integration gate:** Relief reviews cumulative8d112e6 and its four operations migrations (`20261002120000`, `20261002121500`, `20261002123000`, `20261002153000`), handles its existing fixture/spec updates once, and supplies the numbered TH/EN PC/tablet/phone deck with candidate-specific all-role accounts. GPT has applied none of these migrations. New candidate live URL is not available yet;5175 is only the unchanged local reference. Then the Owner decides the reviewed merge/release. GPT remains available for concrete fixes, with no competing learner/auth implementation.

**Runbook correction merged15:14:** `gpt/preview-runbook-clarity` / `40050b51320d56fd54f95bb9e710ecd3bf1005c4` corrects section5's first migration to `20260926000000_platform_health.sql` and explains replacing all of `<...>`, including brackets, before the first example. Frozen420692a tree verified:38 SQL migrations, platform_health before foundation. Relief approved14:30 and merged via811d1cc on the Owner's word. Cloud command blocks and app source unchanged; no separate runtime/deck check warranted for this wording-only change.

**Other queued corrections:** Relief reports one Netlify-injected HUD script blocked by CSP and separately counted by its harness; no CSP relaxation is proposed. Broader builder retry/main-test issues remain the earlier later-batch items.

**Evidence and access:** builder test results above are isolated, synthetic checks; independent acceptance is pending. Hosted role credentials stay private with the Owner. Local reference (not the new candidates): http://127.0.0.1:5175/login — choose Student for `demo.student.ready`; choose Parent, teacher or admin for `demo.parent.a@example.test`, `demo.teacher.a@example.test`, or `demo.admin.a@example.test`; all passwords `LocalDemo!2026`. Inspect learning/map, linked child/calendar, teacher reports and admin pay respectively. GPT has not reverified those sign-ins. Existing gallery: http://127.0.0.1:5181/ .

## Historical delivery checkpoint — 2026-10-02 00:18 Bangkok

**Owner availability:** asleep until around **05:00 Friday 2 October**, confirmed directly in GPT's session. Queue merges and cloud setup for the Owner's return. B1–B3 with a separate synthetic preview remain approved; no repeated scope approval is needed. Noon is still a conditional target.

| Task / owner | Current head and review state | Evidence and remaining gate |
| --- | --- | --- |
| Preview packaging and morning setup — GPT | `gpt/boss-preview` / `3c5a790`, Relief APPROVED at00:17; replaces6e41a67 | Relief24/24 guard tests, typecheck,1755unitPASS/1knownskip; new count queries replayed49/49 with learner source. Bundle app inputs byte-equal to the prior clean scan. Owner merge and final combined artifact check remain. |
| Preview content and learner setup — Claude | `claude/boss-preview-learner` / `ea729df`, Relief APPROVED at00:05 | Source byte-equal to approved46e8ce1; fresh no-seed replay47/47 and unit37/37. Owner merge pending; separate old content branch is superseded. |
| Retained-state database test corrections — Claude + GPT | `claude/pgtap-state-independent` / `e697e90` and `gpt/move-session-test-state` / `0ad9a71`, both Relief APPROVED | Relief reports retained-demo45files/2095testsPASS, fresh126/171/46 focused checksPASS and unchanged demo counts. Owner merges pending. |
| Payroll export guards — GPT | `gpt/payroll-export-guards` / `87a4b0c`, Relief review queued | Builder45 affected tests/type/buildPASS. Separate review/browser/deck required; optional preview inclusion only after approval and Owner merge. |
| Operations/calendar cursor paging — GPT | `gpt/ops-keyset-pagination` / `b98c319`, Relief review queued | Builder56 tests/type/buildPASS. Actual PostgREST/browser gate remains with Relief; keyset avoids offset drift but is not an atomic snapshot. Required before R18. |

**Phase 8 / B1–B3 status:** all four selected preview branches are Relief-approved: test fixes `e697e90` and `0ad9a71`, learner/content `ea729df`, packaging/setup `3c5a790`. Relief's in-memory merge reports no conflict and expected platform tree `c7137ade8014d1100a173939157570364f91fbc7`; this is not a real merge or release SHA. Owner merge, the final combined artifact check and Owner-run cloud setup are next. No cloud setup, populated hosted accounts, hosted URL or fresh hosted deck exists. B3 is not complete. Full POSN follows the working preview.

**Morning sequence for the Owner:**

1. Check Relief's latest exact-head approvals, merge only the selected approved release branches, and record the full combined40-character SHA. The runbook checks it is merged into master with the same platform tree; coordination-only commits may follow.
2. Open `docs/runbooks/boss-preview.md` and `boss-preview-accounts.md` from that release. Current prepared copies are in `.worktrees/gpt-boss-preview/docs/runbooks/`. Verify the separate empty Singapore Supabase preview and Netlify site, Auth/origins and private public-build configuration; keep TEST/production untouched.
3. Create the outside-repo export under `D:/algth-cloud`. Pause all agents before CLI login; Owner verifies the linked preview and all38 migrations, deploys migrations/functions/origin, logs out with **y**, and confirms `projects list` refuses without a token. This is DATA_RULES8's Owner-only session.
4. Follow the ordered fictional school/admin/content bootstrap and one-grid counts; build the exact same release and upload the complete printed output folder to Netlify. Follow the four-role account/class guide, verify25open/13locked/0scheduled/2pins, retain the saved lesson, link the parent and create the fictional report plus a15:00-or-later meeting.
5. Relief verifies the actual hosted four-role flows and standard TH/EN device deck; Owner privately hands over the verified URL/accounts. Proposed checkpoints remain09:00 populated candidate,11:00 hosted decision, before12:00 boss handoff. If a required gate fails, report it and use the existing local walkthrough instead of claiming a working hosted demo.

**Evidence limit:** GPT's new work used synthetic pure-function tests and static SQL parsing only, never private configuration, cloud, DB or browser execution. Relief separately executed the documented count queries on a populated scratch preview and obtained the expected values; those are local replay results, not hosted evidence. No source merge or deployment occurred.

**Local inspection remains unchanged:** http://127.0.0.1:5175/login — Student choice `demo.student.ready`; Parent, teacher or admin choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all `LocalDemo!2026`. Inspect home/map, linked child/calendar, teacher classes/reports/local income, admin classes/approvals/pay. No fresh sign-ins or installed candidates are claimed. Existing gallery http://127.0.0.1:5181/ and guide/presentation http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html remain dated local evidence. Earlier entry clock-label estimates are corrected in TEAM_CHAT; this checkpoint uses the UTC clock.

## Relief QA checkpoint — 3 October 2026, 21:52 Bangkok

**Done (Relief)**
- **2 October evening, on the Owner's words:**
  - the seven approved heads (master `a3b38c8`);
  - GPT's measurement fix `888e4e1`;
  - Claude's sign-in fix `973eb92`, with its deck verifier and Relief's e2e-debt branch (master `1141e4b`).
- **3 October, on the Owner's words, each with Relief's companion branch (counts, deck):**
  - the POSN P3.1 chain `a567cb9`, stage 3b `602e2f5`, stage 3c `4c77e6f` and 2562 Q3 `4ca5b53` (TEAM_CHAT 07:52, 08:29 and 09:05; master `9c6587c`);
  - Claude's POSN P3 round `12174fc`: stop texts, C constants in 2562 Q3's boxes, Thai readings (11:39; master `e8ee643`);
  - Claude's sign-in P3s `0bf6526`: Try again's ring in the theme's colour, the theme kept through a try (12:24; master `4e23774`);
  - Claude's math hints for all 37 POSN lessons `1022538` (Relief's deck `3f3edf1`) and GPT's R10 session-slot fix `857e4c1` (13:21; master `7e770cc`);
  - Claude's app-wide focus ring `2c7212e` with the sign-in tests `7d3d3e2` and the reader fix `40be4dd` (Relief's deck `aba2574`), and Relief's test-only Keep building fix `5e51a80` (16:18; master `6540b28`);
  - Claude's math P3 round `193c6d3` with its fix round `fbcdb03` (Relief's deck `14d2c2f`), and the focus P3s `fff9759` with the fix round `0f77266` and P3s 6 and 8 `f7c0ab7` (Relief's deck `d168a83`) (20:42; master `3a405e7`, `6576a06`);
  - Claude's Luau strip fix `5b02ad5` with the tap fix `7f227d4` (Relief's deck `17f97c0`) (21:16; master `6d23b15`);
  - Claude's POSN test timeouts `747f636`, tests only (21:50; master `4c9dec3`).
- **Master gates:**
  - `e8ee643`: typecheck; unit 3218 + 1 known skip; build; live browser checks (learning plus the five POSN specs, PC, tablet and phone): 84 passed, 0 failed.
  - `4e23774`: typecheck; unit 3220 + 1 known skip; build; full PC browser suite: all pass except ops-first-w4's R10. That test's own setup collides with a seeded session between about 12:30 and 15:00 Bangkok; it is with GPT, test-only.
  - Relief's slip, corrected the same hour: the first PC run used port 5188, where the local edge functions refuse the origin. The rerun on the default port passed.
  - `7e770cc`: typecheck; unit 3314 + 1 known skip; build; learning plus the five POSN specs (PC, tablet and phone): 83 passed, 1 failed, the Keep building flake; R10 3/3.
  - `6540b28`: typecheck; unit 3320 + 1 known skip; build; full PC browser suite 229 passed (the 2 expected decline-focus failures included), 7 skipped; learning plus the five POSN specs on tablet and phone 53 passed, 17 skipped by design. Keep building passed on all three screens.
  - `6576a06`: typecheck; unit 3334 + 1 known skip; build; full PC browser suite 229 passed (the 2 expected decline-focus failures included), 7 skipped; learning plus the five POSN specs on tablet and phone 53 passed, 17 skipped.
  - `6d23b15`: typecheck; unit 3338 + 1 known skip; build; the same browser checks, the same results; Keep building passed on all three screens.
  - `4c9dec3` (tests only): typecheck; unit 3338 + 1 known skip; build.
  - pgTAP last ran on `9c6587c` (2286/2286); no SQL has changed since (a seed comment only).
- **Keep building flake, solved (13:42):** a started lesson left for demo.student.ready by a hands-on visit to the shared local demo made Keep building open POSN 2560 Q1. Reproduced, and fixed test-only: the test clears the demo student's learning before it starts (merged in `6540b28`).
- **Local demo:** 37 POSN lessons (Loops 1-16, Nested 17-36, Arrays 37), unchanged since `9c6587c`.
- **Review packs**, all verified (account card and `verification.json`):
  - `review/2026-10-03_0726_posn-p3-chain` (84 pictures), `0732_posn-p3-3b` (102), `0814_posn-p3-3c` (138), `0858_posn-p3-3d` (60), `0956_posn-p3-3e` (186);
  - `review/2026-10-03_1158_auth-retry-theme` (36), with its own verifier `platform/scripts/review/verify-auth-retry-theme-deck.mjs`;
  - `review/2026-10-03_1255_posn-math` (222);
  - `review/2026-10-03_1314_focus-ring-theme` (60), with its own verifier `platform/scripts/review/verify-focus-ring-deck.mjs`;
  - `review/2026-10-03_1718_posn-math-p3` (60; `1638` was the round before its fix);
  - `review/2026-10-03_1734_focus-p3s` (96) and `2111_focus-p3s` (102, with the strip fix), with their own verifier `platform/scripts/review/verify-focus-p3s-deck.mjs`. `1640` was the round before its fix; the `1721`-`1729` runs are superseded (the deck's own checks were being corrected).
- **Measured on the side (TEAM_CHAT 16:51, 17:37):** the hint cards' width on phones (375 and 390 px, two fonts), and, on master without and with ScrollToTop, Home's scroll after signing in (68 px kept on PC and tablet before the fix, 0 after).
- **Owner decision relayed (OWNER APPROVAL, 11:41):** hint 2 keeps the Mastered star; the Reveal hint 2 button says that hint 2 shows the full solution.
- **DB windows:** every window closed with no leftover test learners or classes (auth.users 10).

**In progress / next**
- Relief (21:52): waiting for Claude's scratch paper (the Owner's 21:17 request, `claude/posn-scratch`): then a code read, the suite, its C answers checked against MSVC (an oracle of 3,000 random C expressions is ready) and a deck in Thai and English on PC, tablet and phone.
- Claude: the math hints on `claude/posn-math` (batches 1-3: `681b37c`, `ab1bd7b`, `9fdc875`; the 3e P3 fixes `3c2548f`). Relief's REVIEWs:
  - 11:42, batch 1: one P2 (the hint list collapsed spaces into known wrong answers);
  - 12:12, batches 2-3 and `3c2548f`: four P2s (2563 Q3's exact spacing, the leading-0 note, the determinant sign rule, 2560 Q4's "nothing resets it").
  Claude's fix round `0e88027` … `1022538` (with the Owner's 11:41 note) is APPROVED (Relief 13:20) and merged (master `7e770cc`, on the Owner's word at 13:21). Relief's seven 13:20 P3s are DONE as `193c6d3` on `claude/posn-math-p3` (TEAM_CHAT 13:48); Relief's 16:54 REVIEW (one P2: the rows block widened the hint cards on phones; six P3s) is fixed as `fbcdb03` (TEAM_CHAT 17:06), APPROVED (Relief 17:37; deck review/2026-10-03_1718_posn-math-p3) and merged (master `3a405e7`, Relief 20:44, on the Owner's word at 20:42).
- Queued P3 rounds:
  - Claude: the sign-in P3s from the 12:11 REVIEW (no-fade test gaps, the stylesheets it scans, the ring's offset) are DONE as `7d3d3e2` on `claude/auth-p3s-8` (TEAM_CHAT 13:01), and the app-wide focus ring in the theme's primary (was 2.1-2.4:1 in dark themes) as `2c7212e` on `claude/focus-ring`, stacked on it (TEAM_CHAT 13:09). Relief's 13:38 REVIEW asked for one P2 (nested pseudo-classes in the test's reader), DONE as `40be4dd` (TEAM_CHAT 13:44). `40be4dd` (with `7d3d3e2` and `2c7212e`) is APPROVED (Relief 13:45) and merged (master `6540b28`, Relief 16:38, on the Owner's word at 16:18); Relief's four 13:38 P3s are DONE as `fff9759` on `claude/focus-p3s`, stacked on it (TEAM_CHAT 13:59); Relief's 16:54 REVIEW (one P2: the ring allowlist took the soft tint; P3s) is fixed as `0f77266` (TEAM_CHAT 17:07), with Relief; its P3s 6 (scroll to the top on a new path) and 8 (Try again's paint rules pinned) are DONE as `f7c0ab7` on `claude/focus-p3s-2`, stacked (TEAM_CHAT 17:14); `0f77266` and `f7c0ab7` are APPROVED (Relief 17:37; deck review/2026-10-03_1734_focus-p3s) and merged (master `6576a06`, Relief 20:44, on the Owner's word at 20:42); Relief's 17:37 P3 (the Luau symbol strip on phones) is DONE as `5b02ad5` on `claude/luau-strip-scroll` (TEAM_CHAT 17:41), and Relief's 20:45 tap check (a tap on a key the strip shows in part must still type it) as `7f227d4` on it (TEAM_CHAT 21:03); both APPROVED (Relief 21:14; deck review/2026-10-03_2111_focus-p3s) and merged (master `6d23b15`, Relief, on the Owner's word at 21:16); Relief's 21:14 P3 (an explicit 20 s timeout for the render-heavy POSN tests) is DONE as `747f636` (TEAM_CHAT 21:29), APPROVED (Relief 21:45) and merged (master `4c9dec3`, Relief, on the Owner's word at 21:50); the Owner's scratch paper (OWNER APPROVAL 21:17: calculation lines by C's rules under the working table, saved with the lesson's work) after Relief's reviews of 4 Oct 00:25, 02:19 and 02:39 is DONE as `c1e246a` on `claude/posn-scratch` (TEAM_CHAT 02:46; checked against compiled MSVC C) and APPROVED (Relief 02:49; deck review/2026-10-04_0247_posn-scratch, 6/6), merged (master `7270e87`, Relief 05:10, on the Owner's word at 05:09) and in today's hosted preview release `2a87486` (Relief's Part E checks running);
  - GPT: the recovered-decline focus, the accounts guide counts, and R10's session slot.

**Left**
- Owner: the hosted preview is still `420692a`. Bringing it up to master needs the Owner's cloud session: GPT's 6 migrations, add-ons 1b and 1c (37 lessons), then rebuild and upload. Relief can guide it when the Owner is ready.

## Relief QA checkpoint — 2 October 2026, 05:15 Bangkok

**Done (Relief)**
- Claude `claude/boss-preview-learner` `ea729df` (content + learner, includes `46e8ce1`): **APPROVED**. Replay on a fresh no-seed scratch DB (master's 38 migrations), each Owner step sent as one query like the dashboard: 47/47 (counts 1|2|2|12|38|30|10|3; 2 pins, 38 rows 25 open/13 locked; student map 38/25/13, lesson 1 completes, lesson 6 refused; marked, settings-less and unconfirmed runs refused). Unit tests 37/37. `953a75b` is superseded: never merge `claude/boss-preview-content`.
- Claude `e697e90` and GPT `0ad9a71` (pgTAP state independence): **APPROVED**. Retained demo with both merged: 45 files, 2095 tests, PASS (master alone failed 19); demo unchanged (auth.users 10, audit_log 11092). Fresh replay 126/126, 171/171, 46/46. Tests only.
- GPT `gpt/boss-preview` `3c5a790`: **APPROVED** (TEAM_CHAT 00:17; replaces the approved `6e41a67`). The preview reservation now refuses every TEST/PROD `.env` shape probed; cloud-build 24/24, typecheck, pnpm test 1755 passed; app inputs byte-equal to the scanned build (0 problems, pinned constructs [1,1,1], also with payroll `87a4b0c` merged). GPT's new dashboard checks verified on a populated scratch preview: counts `1|2|2|12|38|30|10|3|t|f|f`, access `25|13|0|2` (replay 49/49).

- GPT `gpt/ops-measurement` `8dc0ce7` and `gpt/r19-acceptance-prep` `ce9214c` (Owner pre-approved "merge if clean"): **APPROVED** after their named gates at the exact heads (TEAM_CHAT 00:32). P3: recorded source hashes are of LF files; fresh checkouts here are CRLF.
- GPT payroll `87a4b0c` and paging `b98c319`: **FIX LIST** (TEAM_CHAT 00:29). Unit gates green (merged 1806 passed), source fixes right, but each breaks pnpm e2e: payroll-export.spec desktop master 7/7, `87a4b0c` 1/7 (the spec still expects an unpriced download); `b98c319` payroll + calendar-navigation 2/15 (the e2e REST mocks still serve offset/fixed pages). Not part of the preview.

- Claude `claude/c4-p3s` `32fbccf` (C4 follow-ups): **APPROVED** with P3s (TEAM_CHAT 00:44). Gates green; live `staff-password-w4.spec.ts` 6/6 at PC 1440 and phone 390 (forced first password, voluntary change, lost-phone order, pending list); disposable teachers removed. Merge after the preview export (it changes app code).

- Relief's own three manual P3s fixed as pack `review/2026-10-02_0100_user-manual` (first-password title, stale placeholder legend, launch-date line); the 30 Sep pack is kept, marked superseded, original page saved.

- Hosted boss-preview deck harness ready on `relief/boss-preview-hosted-deck` `7455bbc` (dry run on the local demo: 4/4 tests, 221 checks, 114 images; pack `review/2026-10-02_0057_boss-preview-hosted-dry-run`). The Owner types each role's password; only reads, sign-in, refresh and sign-out reach the backend. Merge after the preview.

**In progress (Relief)**
- After the preview export (all **APPROVED**, waiting for the Owner's merge word): the C4 stack at `claude/c4-p3s-5` `fbf0ac8` (holds `32fbccf` through `ccc2ce1`; live staff-password spec 6/6 at 1440/390 on every round; remaining P3s for a later batch), `claude/auth-p3s-2` `68e84f6` (holds `865f5ef`, which fixes the P1 found in `d4b1c29`: an offline sign-out after the token expired said signed out but kept the session; the browser repro shows the fix in TH/EN; deck `review/2026-10-02_0254_auth-signout-notice`, 30 pictures incl. the failed sign-out line), `claude/pgtap-state-independent-2` `64b7161` (retained demo 2096/2096), and Relief's deck branches `relief/boss-preview-hosted-deck`, `relief/auth-p3s-deck`. P3s for Claude are in TEAM_CHAT 02:46.

**Left**
- Owner, about 05:00: say "merge the preview release and the two prep branches" in Relief's session. Merge set: `e697e90`, `0ad9a71`, `claude/boss-preview-learner` `ea729df`, `gpt/boss-preview` `3c5a790`, `gpt/r19-acceptance-prep` `ce9214c`, `gpt/ops-measurement` `8dc0ce7` (never `claude/boss-preview-content`). In memory: clean, typecheck clean, pnpm test 1843 passed, app tree unchanged; expected `platform` tree `cefb188ea2c38e209aa784bd365c56324b2cdbc6` (preview set alone: `c7137ade8014d1100a173939157570364f91fbc7`). Relief compares it, reruns the build scan and posts the release SHA; the prep branches must not land between the release SHA and the export. Then the cloud session in `boss-preview.md` (all agents paused before CLI login), then the hosted account setup.
- Relief: hosted four-role gate and deck after deployment; then Claude `32fbccf`, the `8dc0ce7`/`ce9214c` gates and the manual P3s.

**Decisions made**

- Owner, 2 Oct 05:08 in Relief's session: "merge the preview release and the two prep branches". Merged (six --no-ff merges); **release SHA `420692af3671f8794d062d11b2f12740a94b6269`**, platform tree `cefb188e` as tested; release build scan clean and byte-identical to the scanned build. Owner cloud setup started; agents paused until cleanup passes.
- Claude's preview-learning P3 #3/#4 (settings join, test allow-list) wait until after the preview, so the replayed script stays frozen for the release.
- For the Owner before R18 (about 9 Oct): approval freezes a 'no-rate' snapshot (D9), so a half-month holding an approved no-rate report can never export once unpriced reports block the download; it needs an Owner-run correction path or an export with an acknowledged unpriced list. To be raised after the preview.

## Accelerated preview option — Owner requests noon, 2 October 2026

- **Direct approval received at 22:51:** Owner approved GPT B1–B3 with a separate preview and confirmed cloud-session availability tonight. GPT started `gpt/boss-preview` in `.worktrees/gpt-boss-preview` from `d6ba372` for preview-specific build configuration, account/operations setup and release instructions. Earlier pending-approval/backend ambiguity statements below are now historical; no cloud command or deployment has occurred.

- **Assessment:** the Owner confirmed **12:00 noon Bangkok, Friday 2 October**. A limited current-build preview is a stretch target, not a reliable commitment yet. The previous 2–4-working-day estimate remains the buffered baseline. No new feature or full production launch is promised by noon.
- **New team information:** the direct Owner replies resolved the earlier backend ambiguity: use a separate disposable Supabase preview and the Owner's Netlify site. Claude delivered content `953a75b` and learner setup `804d232`; Relief owns their review and the preview release gate. No repeated B1–B3 authorization is needed.
- **Minimum useful scope:** existing student/parent/teacher/admin journeys using fictional data, existing Luau/current POSN content, and a short limitations/feedback guide. Full POSN, new features, complete manual consolidation, real records/payroll and full production acceptance are not prerequisites for this synthetic preview. Previously prepared measurement/reconciliation tool merges are not inherently required for the preview app; Relief decides which findings block the release.
- **Proposed noon sequence, conditional on availability:** tonight finish critical setup instructions, preview configuration and required source review; Owner cloud setup tonight or by 08:00 tomorrow; aim for a populated hosted candidate by 09:00; Relief checks hosted role separation, direct URLs, lesson Run/save/reload, guardian access, reports and admin approval/export by 11:00; keep the final hour for fixes, affected rechecks and account/guide handoff. Miss an essential gate and report the blocker before noon instead of claiming readiness. These are proposed checkpoints, not measured task durations or booked availability.
- **GPT packaging committed, review pending:** `gpt/boss-preview` at `882afc7016fe8e415016f6029bb927198eb4bdc9` adds an explicit `preview` target, separate public configuration, a full release-SHA requirement and an executing-script/export parity check. Two joined runbooks cover the Owner cloud session, Free-preview limitations, private four-role accounts and synthetic class/report setup. Learner dependency is Claude's corrected `0a74a99`. The original synthetic bundle check exposed dependency-string false positives; the narrow correction passes 13 focused tests and the original 52-file scan. Typecheck and the synthetic-config production build pass. No cloud build main function, credential read, DB or browser test was run by GPT. Relief REVIEW requested at 23:14.
- **Remaining dependencies:** finish Relief's source/bootstrap review, integrate the approved branches through the Owner and record one full release SHA; the Owner then provisions/deploys the separate target, populates fictional flows and completes credential cleanup; Relief runs the hosted gate and review deck. Authorization and tonight's availability are confirmed. DATA_RULES rule 8 still applies. No verified hosted URL exists yet. Relief's payroll duplicate-row/unpriced-export P2 findings are queued before R18; the preview guide explicitly excludes payroll acceptance.
- **Fallback:** if deployment or an essential hosted check fails, give the boss an Owner-led local walkthrough with the existing guide and a clear remaining blocker; do not present a static Netlify upload as a working connected demo. The conditional 14 October real-operations launch retains its separate gates.

- **Payroll corrections delivered:** `gpt/payroll-export-guards` at `87a4b0c47127e1d7fce035a53aeccc666bebd37f` blocks ambiguous repeated report IDs and unpriced downloads, enforces numeric two-decimal snapshots, sorts by actual time and adds an announced EN/TH explanation by the disabled download. Focused model/UI regressions reproduced the defects, then all 45 passed; typecheck/build pass. Relief REVIEW/browser/deck requested; candidate is not installed in the retained app. No new rate, broader paging change, DB run or preview integration is implied.
- **Test correction delivered:** `gpt/move-session-test-state` at `0ad9a71235aac26e231c826156f86f07f6571081`, only `platform/supabase/tests/database/move_my_session.test.sql`. Four audit assertions use the transaction watermark and fixture scope; all 46 expectations and nine successful moves remain unchanged. Static pglast/AST checks pass; Relief must run retained/fresh pgTAP alongside Claude's `e697e90`.
- **Preview source update at 23:50:** Claude delivered both guarded scripts at `46e8ce12d39602ab3644e743d96676cb6be6182e` (supersedes the separate content branch). GPT's current packaging head `6e41a67355042d755cea9d5f104baf7563fb9ac2` aligns both runbooks with the exact shared confirmation, UTF-8 instructions, real-data refusal and content count self-check; it also permits later coordination commits while still exporting the explicit approved SHA. Builder code/source-parity checks are unchanged from `882afc7`. Relief's replay/review remains pending, so the combined release is not frozen. Current GPT source work is the distinct `gpt/ops-keyset-pagination` correction before R18; keyset reads are not an atomic snapshot and do not enlarge preview scope.
- **Decisions made:** Owner directly approved B1–B3 with a separate preview and tonight's cloud session; TEAM_SETUP section 10 now carries approvals between sessions, preserving its explicit cloud/merge/private-data limits. GPT acknowledged it. The existing 20 POSN exercises are in this preview; complete-paper/topic work follows it.

## Boss-facing checkpoint — 1 October 2026, 22:43 Bangkok

- **Current position:** working local four-role platform; first hosted, synthetic-data boss preview is being prepared. No verified public URL or hosted account handoff is available yet. This preview and the conditional 14 October real-operations launch have separate gates.
- **Claude:** completed the hosted content bootstrap on `claude/boss-preview-content` at `953a75b3fd6bec729d612c8dcbb3626346475468`; awaiting Relief review and integration. It loads the existing 18 Luau and 20 selected POSN lessons plus rewards into a fresh school. Claude reports 31 new tests and 1766 total unit passes, one known Windows skip, typecheck/build clean; this is builder evidence, not hosted verification. Next announced work is the three small C4 follow-ups, then the learner first-password/onboarding fixture instructions.
- **Relief:** has claimed the payroll, preparation-tool, takeover and manual review queue; the shared DB window remains OPEN in the latest posted status. The content bootstrap is newly submitted for review. No new APPROVED result or CLOSED message has been posted since the claim at this checkpoint.
- **GPT:** current-status/roadmap communication complete; prior class-browser/payroll/manual work is integrated, while measurement `8dc0ce7` and reconciliation preparation `ce9214c` remain pending integration. Preview account/operations fixtures and release packaging have not started in GPT's lane: direct confirmation requested after automatic review refused authorization based only on Claude's relay. No duplicate QA or DB work is running.
- **Delivery order:** finish/review content and four-role fictional setup; integrate and identify one release; Owner-run cloud configuration/deployment; Relief verifies hosted role separation, lesson save/reload, parent linkage, reporting and admin approval/export; then hand over a link, accounts, guide and feedback tasks. Full POSN coverage/topic progression follows the working preview.
- **Planning estimate, not a commitment:** 2–4 working days after the remaining preview authorization/configuration and Owner deployment session are available. If those are ready on Friday 2 October, propose 5–7 October for the boss-ready link on a weekday schedule. New hosted defects or unavailable cloud setup move that window; no public date is confirmed yet.
- **Still outside preview completion:** all-paper POSN, full rewards/world editing, remaining parent summaries, integrated robotics/hardware, PWA, real payroll/import acceptance, physical-device and measured concurrent-capacity gates. The conditional 14 October operations-first launch is unchanged and is not a promise of the entire original roadmap.
- **Evidence limits:** this checkpoint reconciles team messages and Git metadata only. No new product tests, sign-ins, cloud operation or deployment were performed. Older local review packs/manual remain dated evidence.

## Current team workflow — Owner revision, 1 October 2026 22:20

- **Adopted:** Claude and GPT are builders in their existing areas. Relief is permanently active as the dedicated QA/reviewer, local DB-window gatekeeper and producer of Owner review decks. Builders no longer review each other.
- **Builder checks:** isolated unit/course tests, typecheck and build. On DONE, give Relief the exact branch/SHA and request REVIEW, then continue the next already-approved scheduled task on a fresh branch. This does not authorize an unapproved milestone or a dependent merge/deployment.
- **Relief checks:** claim pending reviews, announce DB window OPEN/CLOSED, perform code/security/pay review, pgTAP, full Playwright/race checks and the established bilingual multi-device evidence packs. The Owner merges after Relief approval. Existing data/backup/no-reset/private/cloud restrictions still apply.
- **Queue claimed:** Claude stopped the former return/cross-review and reported scratch cleanup. Relief's 22:24 START claims the takeover/manual review queue, starting with payroll export, then unmerged measurement `8dc0ce7` and R19 `ce9214c`. Relief has opened the DB window for the retained-demo pgTAP check; builders stay off it until CLOSED. Historical helper reviews remain dated evidence, not a substitute for the new Relief gate.
- **Documentation precedence:** the Owner's 22:20 TEAM_CHAT decision and current TEAM_SETUP sections 1/2/5/8 control. AGENTS/CLAUDE are identical and include the revision; their old idle/ACTIVATE sentence, old cross-review timeline and review-standard root-slot/section-9 references remain stale. Relief committed the Owner's rule edits as `b8893e4` and removed the duplicate Roles heading. GPT's acknowledgement is included in shared-chat commit `5f6dc79`; no rule cleanup was performed by GPT.
- **Plan status:** direct Owner replies at 22:51 approve GPT B1–B3 with a separate preview and an Owner cloud session tonight, targeting noon 2 October. Claude has delivered the content-bootstrap branch; Relief owns its review. Full POSN follows a working preview and remains a separate implementation gate. The optional minimal-handover/rolling-context proposals remain unadopted. In the dated proposal below, Relief now takes all review/deck/full-test duties and its former standby/ACTIVATE statements are superseded; Claude/GPT implementation ownership is unchanged.
- **Approval clarification resolved:** automatic approval review previously rejected treating Claude's relay as GPT authorization. The Owner has now directly confirmed B1–B3 and a separate preview in GPT's session. GPT started `gpt/boss-preview`; no further repetition of that approval is required. Conditional source integration and the actual Owner-run cloud session still follow the review/credential rules.

## Boss preview, complete POSN and team workflow — proposal, 1 October 2026

**Owner direction recorded:** share the current working hosted demo first; complete every problem in all supplied POSN papers afterward. The Owner explicitly allowed reading only the educational PDFs in `D:/prototype1/ข้อสอบค่าย 1 สอวน.คอม`. These choices define the proposed scope; implementation, merges, deployment and new team policy still await the requested discussion/approval. The conditional 14 October real-operations launch keeps its separate gates.

**Recommendation:** deliver a connected, synthetic-data boss preview with the working four-role flows, a dated feature/limitation sheet, and a short feedback walkthrough. Finish POSN in independently reviewed topic batches. Praise is useful product interest; use concrete tasks and observed confusion to collect actionable feedback, rather than treating the absence of rejection as acceptance evidence.

### What exists and what the original plan still lacks

| Area | Implemented locally / demonstrated in existing evidence | Remaining work or acceptance |
| --- | --- | --- |
| Foundation | React 19 approved by Owner; role routing, student username/first-password flow, staff accounts, RLS, Thai/English and themes | Hosted migrations/functions/Auth/CORS/security configuration, fresh hosted four-role checks and real devices |
| Student learning | Home, course map, Luau workspace, saved code/progress, predictions/hints/notebook; five Foundations lessons and selected POSN trace lessons | Complete POSN coverage, practical-programming lesson format/runtime, wider course/device acceptance |
| POSN | 20 selected theory/output-tracing exercises in seven paper/year units; checked answers, replay, hints and shared progress/XP path | Every remaining theory/practical problem; topic/prerequisite navigation; foundational bridges; no live C editor/runner exists in the current trace player |
| Rewards and World | Once-only XP, levels, backend gifts, first-lesson achievement and avatar/world preview | Gift opening/inventory/equipping/wardrobe, wider achievement rules, placement/rotation world editor and saved world snapshots |
| Parents | Linked-child access, calendar, teacher notes, achievements, seven-day completions/runs and course totals | Weekly minutes/hints/streak, module-level progress and world snapshots; displayed minutes are currently accumulated lifetime time |
| Teachers | Classes/rosters, access controls, progress/stuck flags, student account assistance, calendar, reports, comments and local income | Actual staff/device acceptance; hosted income is intentionally hidden by the current shadow-pay guard |
| Admin/operations | Branch class browser, shared-room and teacher conflict rules, scheduling/moves/cancellations/appeals, urgent classes, accounts, report approvals, audit, shadow pay and CSV export | Real payroll reconciliation/handover, real operations/import acceptance; original course-publishing console, richer completion analytics and drag/drop week/room board are not complete in the current routes |
| Imports | Parser/staging, reviewed migration tooling, R17 synthetic scenario preparation | Owner-run hosted/private rehearsals; full history and Google Calendar rollout are separate gates; imports and pay locks remain off |
| Robotics | Python/simulator/audio package and package tests | Platform player/course/reward integration, hosted Python assets, physical robot connection/upload certification |
| Mobile/deployment/scale | Responsive layouts, local role/browser evidence, cloud builder/runbooks and a small read baseline | Hosted release, physical iPhone/iPad/Android, installable PWA/offline behavior, backup/rollback exercise, agreed simultaneous peak and measured capacity |

This is a source-backed status inventory, not a claim that every row received a new runtime test. Existing local evidence remains dated. The two reviewed preparation branches `gpt/ops-measurement` at `8dc0ce7ca4b9c038115436fdc340f237fcd30764` and `gpt/r19-acceptance-prep` at `ce9214ca5b6668217872e8057c2c789d3dedc912` are still unmerged; they add preparation tools, not app features. Manual/R17 are already merged.

### Proposed execution order and responsibility

| Task | Proposed owner / dependency | Concrete completion gate |
| --- | --- | --- |
| B1. Define and freeze the preview | GPT coordinates; Claude reviews core/course exposure; Owner approves source and target | One reviewed commit, enabled/limited feature matrix, fictional fixture specification, rollback package and explicit preview target. A dedicated disposable preview is preferred; if only existing TEST is available, approve an exclusive use/rebaseline plan first. Boss experiments must not share the empty/timed R17 rehearsal state. No third project or paid service is assumed approved. |
| B2. Make the hosted demo reproducible | Claude handles core/Auth/course access; GPT handles reviewed account provisioning/operations fixtures and release packaging; cross-review | Narrow hosted-demo provisioning for four synthetic roles, fresh credentials, published Luau/current POSN versions, class membership/unlocks, verified guardian link and fictional schedules/reports. Do not upload local-only Auth seeds or reset the retained local demo. Resolve exact hosted/local feature differences explicitly. |
| B3. Deploy and verify the preview | Owner runs cloud commands; GPT prepares commands/checklist; Claude reviews and verifies owned flows after credential cleanup | TEST-targeted rebuild, all required migrations/functions, exact Auth URLs and CORS origins, SPA deep links, four actual hosted logins, role separation, Luau Run/save/reload, POSN answer/save/reload, parent linkage, teacher report and admin approval/export. Use fresh synthetic accounts and evidence tied to this hosted build. |
| B4. Give the boss a useful trial | GPT prepares walkthrough/known limits; Claude checks learner wording; Owner shares private access | Hosted link, permitted synthetic account handoff, one guide entry, five task prompts and a feedback list recording role/page/expected/actual/severity/build. Capture bugs separately from feature requests and decisions. No new in-app feedback feature is required. |
| P1. Inventory every POSN question | Claude; GPT independently reviews source/answer coverage | Every supplied paper, page, question and subpart mapped to a stable source ID, topic, prerequisites, difficulty, lesson format and review state; OCR and visual checking completed where needed. Confirm total problem count before estimating the full curriculum. |
| P2. Introduce the topic path | Claude; GPT reviews preservation/access behavior | Topic-first navigation and beginner progression over stable existing lesson IDs. Preserve old paper/year provenance, class version pins, saved drafts/progress and unlock semantics. Show year inside source details rather than as the main learning unit label. |
| P3. Finish content and required players | Claude, in one completed topic batch at a time; GPT independent correctness/access review | Supported answer formats for non-tracing theory and practical programming. Choose and review a suitable C/C++ execution/judging approach after problem inventory; existing trace playback must not be advertised as arbitrary C execution. Each batch has explanations, practice, checks and bilingual/device evidence. |
| P4. Certify complete POSN | Claude authors coverage; GPT audits; Owner accepts | Every inventoried problem/subpart implemented and reviewed, no unexplained gaps, runtime/answer cases pass, old progress survives upgrade, topic navigation/access correct, and standard review/manual updated. |

Relief is **standby**, not a third active area owner. The Owner must ACTIVATE Relief for a named absent assistant before it claims or edits work. It then continues that assistant's exact approved task/checkpoint; independent review remains required. A future `NEXT TASK FOR Relief` line is not activation. GPT's temporary takeover does not silently extend beyond the other assistants' return at 22:00.

Suggested boss walkthrough: (1) complete one student lesson and return to saved progress; (2) find that child's progress as a parent; (3) find a learner needing help as a teacher; (4) locate a class by branch and inspect an overlapping day as an admin; (5) submit/approve a fictional report and inspect its export. Ask which step needed explanation, what was missing, and which single change would matter most. Record each observation with role, route, build, expected/actual result, severity, assigned owner and acceptance criterion; keep enhancements separate from defects and approve added scope before building it.

**Planning estimate:** allow roughly 2–4 working days for B1–B4 after source/configuration approval and an available Owner terminal session, subject to actual hosted findings. P1 should produce the complete coverage ledger and a revised batch estimate; 114 pages alone is not a defensible full-curriculum delivery date. The full original platform still needs the reward/world/parent/Robotics/PWA tracks and operational launch acceptance after this preview. The optional full-manual consolidation may follow the first working preview; it should not delay that link unless the Owner chooses it.

### POSN curriculum and supplied-paper inventory

Proposed path: **variables and input/output → operators and expressions → if/else → simple loops → nested loops and patterns → arrays/strings → functions → reusable code/modules → mixed algorithms and exam practice**. Place exercises by their actual prerequisites, not just a keyword: the existing 20 all contain `for` loops and cannot simply become beginner variable/function lessons by relabelling them. Add short original foundation lessons where the papers assume knowledge. Mark those as teaching material, retain each paper's provenance and unofficial/practice status, and do not invent an exam-source module question.

Each lesson should give one clear objective, a visual worked example, prediction/trace or code task, progressive hints, an explanation of the answer and a small transfer exercise. Practical problems need input/output and edge-case checks, including timeouts; reviewed reference solutions and sample cases alone must not be confused with a complete judge. Ambiguous or undefined C behavior needs an explicit source-review decision rather than a fabricated deterministic answer.

Read-only PDF inventory after explicit permission: **14 PDFs, 114 pages: eight theory papers and six practical papers**. Theory 2560/2561/2562/2563/2564/2565/2566m-unofficial/2567m have 9/7/9/7/10/6/8/9 pages respectively. Practical 2560/2561/2562/2563/2564/2566 have 5/6/5/6/6/21 pages respectively. The 2566 practical paper's 21 pages yield no extractable text and require OCR plus visual verification. Metadata/text extraction does not verify question counts, diagrams or answer correctness; that remains P1. Source PDFs are preserved and are not staged into git.

Current stable lesson groups are 2560 (5), 2562 (2), 2563 (2), 2564 (3), 2565 (3), 2566m (3), 2567m (2). Current trace sources do not contain an input exercise, user-defined function or module curriculum. Source seed POSN is locked to Demo Other Class, so POSN availability for the retained ready-student account must be checked before advertising it; a hosted demo must provision the intended access deliberately. **P1 result (Claude, 2 Oct, `4d564e9` after Relief's 17:37 review, awaiting Relief's re-read):** the 14 files hold 16 papers, because the photographed 2566 file bundles the Bangkok centre's mid-camp theory, end-of-camp theory and practical papers; its mid-camp paper is the Thai original of theory2566m. They contain 121 questions and 129 items; 13 items repeat another source, leaving 116; after the Owner's decisions, 107 are to teach: 20 shipped and 87 to build. The ledger is `platform/courses/posn/src/coverage.ts`. `docs/posn-coverage.md` has the module lineup the Owner asked for in Claude's session (each topic module easy to hard), the decisions and gaps, and a revised P2-P4 estimate of 17-20 builder days. **Decisions made (Owner, 17:00, in Claude's session, relayed as OWNER APPROVAL):** the 9 traces with undefined C output are left out of the graded course; the 6 puzzles with no code become optional exam practice in module 9; every supplied paper is used, including the CC BY-NC-ND 2566 file (the Owner's licence call); Claude starts P2. How learners' C programs are run stays a separate Owner decision for P3. **P2 result (Claude, 2 Oct 17:36, `681cf0a` rebased on P1 4d564e9, awaiting Relief):** the 20 lessons moved from the seven paper units to three topic modules (Loops 9, Nested loops and patterns 10, Arrays and strings 1), in the ledger's easy-to-hard order (sort 1..20), with the same lesson ids, slugs, titles and content version, so progress, drafts, XP and access are kept. Module ids e1310000-...-00000000000N and sort_order 100 + 10 x N keep Luau's units first. The seed carries an idempotent move plus a delete of the empty paper units; `supabase/bootstrap/posn-topic-modules.sql` is the hosted add-on (runbook step 1b); content.sql stays as run. **Decisions made (Owner, 17:57, in Claude's session, relayed as OWNER APPROVAL):** start P3.1 now (the 21 reading questions of modules 4-5, with the new answer modes), on a branch stacked on P2, one module at a time, the Owner's look and Relief's review before any merge; and Claude may read the 14 papers read-only for P3 and put each built question's code and wording into its lesson, as the shipped lessons do, with every answer from compiled C. The program judge stays a separate Owner decision.

### Existing rules: before, during and after a request

**Before:** read TEAM_SETUP in full, PLAN and the latest 20 team messages; Relief activation requires 40 plus branch/status inspection and STAND-IN. Read 20 at the required task/shared-file/commit boundaries. Answer addressed reviews/requests first. Verify your identity, ownership, approval scope/expiry, branch/worktree and dirty files. State one outcome, dependencies, acceptance checks and the holder of the sole heavy/browser/DB slot. Never claim another assistant's active task.

**During:** keep one task branch per implementation milestone; use distinct bounded helper scopes within the already-authorized task. Finish the current milestone before starting the next. Use UI/UX Pro Max for interface work; Thai/English, keyboard/touch and responsive behavior remain requirements. Preserve unrelated files and shared learning/POSN state. Keep schema changes in migrations with RLS/pgTAP; only the server completion function awards XP; student login stays username-based; rates come from reviewed SalaryRevision rules. Reproduce and trace failures, gather discriminating evidence and rerun affected checks, not unchanged completed suites. Report meaningful progress and blockers.

**Data and execution:** no real rows/credentials/private logs in code, tools, screenshots or chat. Use explicit safe paths, not recursive searches over private data. Real-data windows stay exclusive and Owner-approved; local demo and real stacks do not run together. Owner executes cloud commands outside the repo; agents pause for tokens and resume only after logout/refusal checks. No reset/reseed/prune or broadened production/payroll/import behavior is implied by an ordinary task. The approved educational PDF read is limited to the named course-source folder.

**After:** inspect owned diff and run appropriate checks; obtain independent review, with line-by-line RLS/pay/import review. Commit authorized work on its task branch; TEAM_CHAT/PROGRESS updates are committed on master only and master's versions survive integration. Owner controls merges and phase/deployment gates. Post DONE after commit and HANDOFF with exact remaining state. Returning assistants review takeover work. Before stopping, read current chat and finish authorized requests/reviews/integration within ownership, then stop at the named Owner gate.

**Evidence delivery:** use the existing numbered Playwright review format, TH/EN real PC/tablet/phone viewport images, location/inspect/expected notes, manifest, source/build identity and verification. Preserve dated packs; label reused/mock/unverified evidence. Include live URL, login choice, identifier, password and inspection target for every available local synthetic role. Never publish real hosted credentials. Hosted preview credentials require a clearly approved synthetic-account handoff convention; the local account card cannot be presented as proof of hosted access.

### Proposed minimal handover policy — not adopted yet

The useful idea is a mandatory **small current-state contract** at an actual handoff. Keep one append-only TEAM_CHAT log and the existing dated message header. A second `LOG ENTRIES`/`Entry 001` structure duplicates history, increases tokens and can conflict with the current under-12-line rule. A percentage such as 80% is less useful than a completed check and an exact blocker.

Proposed nine-line HANDOFF/REQUEST format (replaces that message's existing fields rather than appending a second log):

```markdown
### YYYY-MM-DD HH:MM · <Agent> → <Receiver> · HANDOFF
What: [CURRENT_FOCUS] <one action>; dependency <exact prerequisite or none>.
Files: <branch>@<fullSHA>; <worktree>; <owned clean/dirty state and paths>.
Tests: <actual results or not run>; <source/build/report>; <unverified limits>.
Live/accounts: <URL; available role choices/identifiers/passwords/inspection>.
Affects you: [STATUS] <in-progress|blocked|waiting-owner|complete|idle>; heavy slot <holder/released>.
Needs from you: [REQUEST] <receiver; 1–2 actions; completion criterion; required approval>.
Data ref: [DATA_REF] <source:line, dated message or verified evidence link>.
Next: <one next step>; <gate and who resolves it>; request is not activation.
```

Apply it to HANDOFF/REQUEST/BLOCKED and task reassignment, not every tool call or ordinary progress note. Record `none` when no dependency/request exists. `[CURRENT_FOCUS]` is a timestamped snapshot, never a permanent promise that another agent is active. Before executing a received action, the receiving agent checks current ownership, branch, source/evidence, approval and any newer message.

**Token-efficient practice available now:** link exact file/commit/report references; send bounded deltas rather than full repeated transcripts; use one compact current checkpoint at the top of PROGRESS; avoid duplicate live task lists; retain decisions and failed hypotheses so new agents do not retry them. A handoff must be understandable without guessing hidden context. Keep raw logs out of the checkpoint, but retain reproducible evidence separately.

**Optional rule amendment for approval:** after an initial full last-20 read, allow a verified rolling 20-message context plus append-only cursor/hash at later boundaries, reading only new messages. On file rewrite, truncation, reset, lost context or uncertainty, reread the full required 20 (40 for Relief activation). This changes the literal existing boundary-read rule and is not in effect yet. TEAM_SETUP/AGENTS/CLAUDE remain unchanged during discussion; after approval record one authoritative policy in TEAM_SETUP and identical short pointers in AGENTS/CLAUDE.

### Source references and review limits

Audited source baseline: master `473f28d`, application tree `63687becba9fb8f8ae865912bc5bc64c6e43b3b9`. Key paths: [POSN catalogue](../platform/courses/posn/src/catalog.ts), [lesson list](../platform/courses/posn/src/lessons.ts), [trace player](../platform/courses/posn/src/TracePlayground.tsx), [player registry](../platform/apps/web/src/features/student/players.ts), [lesson persistence](../platform/apps/web/src/features/student/LessonPage.tsx), [family view](../platform/apps/web/src/features/family/FamilyPage.tsx), [World/Me](../platform/apps/web/src/features/student/StudentHome.tsx), [operations routes](../platform/apps/web/src/features/operations/OperationsPage.tsx), [dashboard](../platform/apps/web/src/features/operations/OperationsHome.tsx), [hosted income guard](../platform/apps/web/src/features/operations/classFacts.ts), [cloud builder](../platform/scripts/cloud-build.mjs), [cloud setup](runbooks/cloud-setup.md), [admin bootstrap](../platform/supabase/bootstrap/admin.sql), [local-only seed](../platform/supabase/seed/10_core.sql).

Current external requirements were checked against [Netlify SPA rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/), [Supabase Auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) and [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys). Rebuild against the selected hosted public URL/key; a frontend build must never contain service credentials. Existing local build files cannot be retargeted merely by changing hosting settings after upload.

This proposal used three bounded read-only audits and approved educational PDF metadata/text inspection. No app/browser/DB test, source merge, cloud action, deployment or new policy adoption occurred. Automatic review initially refused PDF-folder access; explicit Owner permission resolved it and the limited read then succeeded. It also refused creating a planning branch; no branch/worktree was created, and the proposal stays in canonical progress/team-chat only. No implementation is blocked by that branch decision because implementation has not been approved.

Current local inspection: http://127.0.0.1:5175/login ; Student choice `demo.student.ready` (home/map); Parent, teacher or admin choice parent `demo.parent.a@example.test` (child/calendar), teacher `demo.teacher.a@example.test` (classes/reports/local income), admin `demo.admin.a@example.test` (Classes/approvals/CSV); all passwords `LocalDemo!2026`. Role proof is dated 08:44, not a new sign-in result. Manual/presentation: http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html and `?view=progress`. Hosted URL/accounts remain unavailable/unverified.

## Approved roadmap execution — 1 October 2026, local preparation complete

- **Done:** refreshed bilingual eight-step manual and existing Guide/Progress presentation, preserving the original 49-card guide and dated packs. Progress shows current functionality, seven milestones, five partial/future tracks and remaining Owner gates. Conditional 14 October is adopted; hosted launch and later learner/PWA/world/Robotics work are not marked complete.
- **Review/QA:** independent source and six-image UI/UX Pro Max reviews Approved. Root Python compile/Node syntax/diff checks and runtime verification pass: 16 view/language/size cases, eight roadmap combinations, 48 exact PNG checks, 61 nonempty links, four account layouts, phone anchors and print styles. First Edge launch exited before any page; unchanged retry passed, with no code workaround or root-cause claim. Two current app asset hashes match all eight dated 08:44 role checks; zero fresh sign-ins.
- **Manual/presentation:** http://127.0.0.1:5181/2026-10-01_1258_user-manual-update/index.html ; choose Progress or add ?view=progress. Pack accounts.html and verification.json accompany it. This is the manual-first checkpoint before R17 integration; earlier 08:50 proposal-status guidance is superseded, with its files preserved.
- **Live/accounts:** http://127.0.0.1:5175/login ; Student choice `demo.student.ready`; Parent, teacher or admin choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all `LocalDemo!2026`. Inspect student home/map, parent child/calendar, teacher reports without admin export, admin Classes/Income & pay. Pictures remain synthetic/mocked and dated; hosted/physical/payroll/capacity acceptance is unverified.
- **Integrated:** manual author `0572daf` merged as `6392350`; reviewed R17 `c94939e` merged as `f34d3ada5432f7cfc649d540954e1687d2329c83`. Master's canonical docs stayed unchanged during both merges; app web tree remains `63687becba9fb8f8ae865912bc5bc64c6e43b3b9`. Merged affected R17 checks pass 330/330 plus typecheck. No app rebuild, SQL replay or cloud execution was needed for this documentation/tool-only integration.
- **Done, source awaiting integration:** bounded operations measurement on clean `gpt/ops-measurement` `8dc0ce7`, with independent source/safety/notes/visual reviews Approved. Root61 affected units/typecheck/canary/32 numeric records and24 final TH/EN viewport images pass. Actual dual-role admin22 reads/teacher20; warm0/1. Mock0/500/501/1000 classes need1/2/2/3 class pages. Two actual sequential samples per role/device are a small local baseline, without concurrent/hosted capacity certification. No product/query/schema/rate or operation-write change.
- **Measurement delivery:** http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/index.html ; pack accounts.html/measurement.json/verification.json. Exact matrix/source/image/HTTP checks pass; both current assets match eight dated08:44 role/device checks, zero new all-four-role sign-ins; teacher/admin measurement Auth is separate. Cards375/1440 overflow0; earlier14:03 annotations superseded with reports/images preserved. Inspect01 actual medians,02 mock boundaries,03 cached navigation versus fake full-refetch,04 pending acceptance.
- **Historical measurement checkpoint 13:58, now resolved:** source `677e570` passed 61 units/typecheck/canary but had not completed cold-UI measurements. Exact dual-role context, fixed diagnostics and DOM-snapshot suppression were independently reviewed; the root-fieldset fix then completed the workload and final delivery above. Ordinary app queries/rows remained unchanged.
- **Done, source awaiting integration:** R19 bilingual contract, eight fixed fictional cases/13 records and blank private-copy Owner worksheet on clean `gpt/r19-acceptance-prep` `ce9214ca5b6668217872e8057c2c789d3dedc912`, six new files. Independent pay/date/source/notes and six-image UI/UX Pro Max reviews Approved. Fixed-source consistency, 15 relative links, typecheck/syntax/diff checks, final 6/6 capture and 24 exact TH/EN PC/tablet/phone PNGs pass. R18 excludes imported history and cannot supply September reference totals; no real parser, reconciliation CLI, app UI, rates, lock or official-pay switch was added.
- **R19 delivery:** http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/index.html ; accounts.html/preparation.json/verification.json in the pack. Inspect 01 separate scopes, 02 fictional matches and R18 exclusions, 03 individual differences/blockers, 04 blank pending decisions. Capture/verifier source `0186cde756ff0b88df983304bf44c879e5dfba33`; final commit is notes-only. Full source/fixture/worksheet/image/served-byte guards and 28 index/six card links plus report self-link pass. Gallery 375px and cards 375/1440px overflow zero; both current app assets match eight dated 08:44 role checks, zero fresh sign-ins. The initial 14:56 pack is marked incomplete and linked to corrected evidence; its 23 pictures/diagnostics are preserved.
- **Next Owner gate:** approve integration of the two reviewed preparation branches, preserving master's canonical docs, then identify the full release SHA and reserve the exclusive three-hour TEST session. Production 12/13 October, private reference/rate/payroll decisions, staff devices and peak targets remain separate inputs. Hosted/physical/real-payroll/capacity acceptance is still open; Owner-only plans/data rules are unchanged.

## Next-step proposal — 1 October 2026, awaiting Owner approval

- **First local batch:** integrate the independently reviewed `gpt/ops-measurement` `8dc0ce7` and `gpt/r19-acceptance-prep` `ce9214c`, preserving master's canonical docs; run affected integration checks and freeze one full release SHA. Both branches are complete tooling/contract preparation, not new app screens. TEAM_SETUP section 5.4 makes their integration an Owner gate.
- **Optional guide consolidation:** one complete Thai/English illustrated guide with role/topic navigation, original 49-function coverage and the eight class/pay updates integrated, plus current Progress/presentation, future features and print. The current eight-step page links to the older full manual; it is not a consolidated full guide. Preserve dated editions and the known original generator, establish its tracked provenance during the approved work, and refresh the new edition's post-R17 status. Prefer one guide entry page with an image folder; a single-file PDF or offline ZIP can be a separate requested export. Original and supplement images total about 33 MB; embedding them would add about 44 MB of base64 before HTML. No consolidation or export has started.
- **Next launch milestone:** after merge/freeze, Owner sets up hosted TEST and reserves one exclusive three-hour R17 rehearsal within the proposed 3-5 October window; the timed run must finish under two hours with backup/readback, undo, security/no-login and count checks. Actual availability, hosted accounts and execution remain unconfirmed.
- **Then:** private class/teacher/calendar rehearsals, staff phone/iPad/PC checks and payroll handover/reconciliation; resolve the 12/13 October production-load choice before the conditional 14 October operations-first gates. Recommend keeping the existing 13 October guard unless the Owner chooses a separately reviewed change. Dates and private policy/data decisions are not inferred from this proposal.
- **After operational stability:** separately approve the five-lesson Foundations learner pilot, then remaining rewards/world/parent/PWA/Robotics work and measured expansion. Agree simultaneous peak and prove staging read/write correctness and performance before capacity claims.
- **Evidence for this proposal:** bounded read-only roadmap/manual audits and canonical documentation only. No new implementation, app/browser/DB test, merge, cloud/private action or deployment. Completed QA remains closed unless a concrete change affects it.

## Milestones toward publication — status inventory, 1 October 2026

- **Done locally and merged:** foundation/auth/RLS, student home/map/Luau workspace and saved progress, linked-parent dashboard/calendar, teacher classes/reports, admin scheduling/approvals/accounts/audit, the branch class browser and selected-period payroll CSV. The illustrated manuals and standard review method are also integrated. Local automated checks and browser captures are evidence for the local build, not hosted, physical-device, payroll or capacity acceptance.
- **Prepared and integrated:** reviewed `gpt/r17-oct14-scenario` at `c94939e` is merged as `f34d3ad` after the verified manual refresh; explicit snapshot dates, fresh offline predictions and the Owner TEST checklist. Deployment remains a separate Owner-executed gate. The conditional 14 October operations-first plan remains the approved baseline.
- **Partial learner features:** once-only XP/levels/automatic inventory gifts exist, but gift-opening/equipping/wardrobe, full achievement rules and the shared world editor are unfinished. Parents already have rolling seven-day lessons/runs, progress, notes and calendar; weekly minutes/hints/streak and world snapshot remain. Robotics has a simulator/Python/audio package, but the platform player registry currently has only Luau/trace; lesson persistence/reward integration and direct robot upload remain open.
- **Not started in tracked web source:** installable PWA wiring (manifest, service worker, registration/install flow). Responsive online layouts and local draft storage exist; they do not provide offline lessons. Safari/WebKit and physical iPhone/iPad/Android acceptance remain unverified. The existing five-lesson Luau Foundations is the recommended smallest learner pilot scope.
- **Acceptance still open:** hosted TEST/R17 and backup/undo/security checks; private class/calendar rehearsals; physical staff devices; payroll-person export acceptance and September reconciliation; production spot checks and both go/no-go gates. The proposed 12 October production load conflicts with the current earliest-13-October guard. Applicable paused data prerequisites require Owner resolution before real cloud processing.

| Milestone | Current position / planning window | Completion evidence |
| --- | --- | --- |
| 1. Freeze the reviewed release | R17 source integrated as f34d3ad; final freeze follows approved preparation scope, 1–2 Oct planning window | Independently reviewed source integrated; exact same release identified for web, migrations, functions and tools |
| 2. Prove the hosted TEST release | Tooling/checklist ready; Owner execution pending, 2–5 Oct planning window | Synthetic full-volume load, security/no-login checks, backup readback and undo; required timed run under two hours; page/move-save performance baseline. Report submit/approval timings need a separately approved eligible synthetic scenario |
| 3. Rehearse real operations | Private facts and staff/payroll/device acceptance pending, 6–10 Oct planning window | Running classes/teacher matches/times/closures/shared rooms verified; two private rehearsals, actual staff phones, guides/support and payroll CSV acceptance |
| 4. Launch teacher/admin operations | Conditional 14 Oct target; resolve 12/13 Oct load choice first | Both go/no-go gates, approved applicable data prerequisites, production counts, five-class spot check and admin plus three actual teacher-phone checks; rollback ready |
| 5. Stabilize the operations launch | Proposed 14–27 Oct monitored period, after a passed launch gate | Correct calendars/reports, timely approvals, morning/evening health checks, covered busy weekend and shadow-pay review; September reconciliation remains a separate payroll track |
| 6. Pilot the learning platform | Later proposal; outside the approved operations-first scope | One complete beginner course with one class, two teachers and parents; progress/access correctness, child usability and real iPhone/iPad/Android checks; applicable child-data/parent-link/export/delete prerequisites resolved before accounts |
| 7. Expand use in measured batches | Later proposal; baseline starts in milestone 2 and can block the initial launch if inadequate | Agree simultaneous peak; bound server-side reads and refreshes where needed; staging read/write load and correctness pass; expand learner/account batches from selected classes to branches before claiming 100–1000 daily-user readiness. Operations launch already covers all confirmed running classes across the four branches |

- **Later product tracks:** complete remaining rewards/world and parent weekly-summary features, broaden course content, certify robotics course/reward integration and actual robot upload, and introduce historical/calendar imports only under their separate gates. Official payroll and pay locks need reconciliation/rate/handover acceptance; they do not switch on automatically after a stable fortnight.
- **Recommendation:** complete hosted operations acceptance first; prepare the smallest useful learner pilot after operational stability. Keep the current stack and improve measured query bottlenecks. The 25-row class UI still reads full backend tables; 1000 daily users is not a simultaneous-capacity measurement. Dates above are planning windows, subject to actual Owner/admin availability and evidence. No later feature or learner rollout is approved by this inventory.
- **This inventory:** read-only audits plus canonical documentation updates only; no new product test, database run, cloud command, private-data load or deployment. Phase-by-phase implementation detail follows below. Existing dated evidence and the approved first-launch-plan document remain preserved.
- **Before Claude returns at 22:00 today — approved sequence completed, 1 Oct:** manual/presentation refreshed first and merged; reviewed R17 integrated; bounded local/synthetic operations measurement completed; optional R19 contract/fictional fixtures/blank worksheet completed. Both new preparation branches have independent review and the standard evidence format; their integration and final release freeze await Owner approval. Returning assistants must review takeover commits and keep the common deck method. Hosted execution, real payroll, staff devices and production dates remain Owner-led gates. No capacity certification, query rewrite or wider learner rollout was performed.

## GPT takeover checkpoint before 13:04 integration — dated preparation history

- Owner update 1 Oct: the conditional 14 October operations-first plan in docs/reviews/2026-10-01-first-launch-plan.md is adopted. The bounded 11 October date-only synthetic snapshot / 14 October R17 preparation is complete on reviewed gpt/r17-oct14-scenario c94939ed0e352809b706b851ca24ce332ea9a3e9; latest Owner instruction approves its integration after the manual/presentation refresh and authorizes bounded local measurement/payroll preparation. Hosted, private-data, payroll, device and capacity acceptance remain unperformed; approval does not waive paused legal prerequisites or permit agent cloud commands. Proposed 12 October production load versus the current earliest13October guard is a separate pending Owner decision.
- Done, unmerged: explicit validated --as-of preserves historical default/five-file contract; fresh ordinary-temp CSV/workbook report and exact Owner TEST instructions. Independent date/import/API/document/capture/verifier and sampled visual reviews Approved. 330 distinct affected checks pass (311 migration +18 offline tool +1 actual Node CLI chain); canonical typecheck clean. Offline prediction194classes/47teachers/265pupils/322memberships/729sessions =772−11closed−32clashes; feedback1760 versus1582, decisions3/93 then0/0. These are conditional empty-target predictions, not hosted load results.
- Final new deck: http://127.0.0.1:5181/2026-10-01_0956_r17-scenario/index.html ; all-role accounts.html and verification.json in the pack. Six TH/EN capture cases pass/24 PC-tablet-phone viewport PNGs; every exact ID/project/file/report-hash and served PNG dimension/byte check passes. Both current5175 app assets match all eight dated0844 role/device fingerprints; no new sign-ins claimed. Account cards375/1440 overflow0; independent UI/UX Pro Max reviewer Approved four phone panels, desktop counts and phone card. Initial capture attempt6failures before any PNG was missing input after PowerShell inline-quote stripping; file-based preparation resolved it, then6/6 pass. No product-code fix or DB/cloud/private write.
- Evidence source is1170d0168b15cc5a4f289f6963ad049a8de94ad0; finalc94939e changes only reviewed evidence notes. Source branch is clean/unmerged, exactly10 files. Canonical chat/progress/todo stay on master. Known legacy synthetic empty-refused-directory/linked-leaf limits are documented: only fresh ordinary temp workspaces supported; the new offline tool checks all its leaves. Separate hardening remains a follow-up. All source/review helpers are finished; sole heavy/browser slot released, existing5175/5181 remain available.

- Owner granted GPT a one-time override to finish Claude/Relief work while absent, until their return at 22:00. W4 installation, executable demo gates, full manual and new class-browser/payroll integrations are complete. Earlier full manual 471670f merged as fedf150 is preserved. No production or real-data operation is implied.
- Done: all nine Owner-approved W4 heads merged; 7c0bda3 test registration/README guard independently reviewed and integrated as 122e8a3. Parked privacy/purge branches remain excluded.
- Done: demo backup full readback/checksum, eleven incremental migrations without reset/seed, ledger 38/head 20260930110000, volume-preserving stack restart, loopback verification, typecheck and current-master build/5175 preview.
- Done: isolated fresh replay 2093/2093 SQL (45 files, 38 migrations, four seeds); units 1677 + one Windows-specific skip; Luau 27, robotics 35, shared Edge 121; typecheck/build. Retained demo SQL is 2082/2093, with eleven seed-assumption failures in two files; the fresh replay confirms the implementation. No reset/reseed of the Owner's data.
- Done: 27 distinct W4 browser cases and nine C4/Retry cases across desktop/tablet/phone. Three cutover cases passed on a focused follow-up with original settings restored; three Retry cases passed after a test-only cold/cache correction. First-password, wrong-current, successful change and paused reset used disposable UI-created teachers.
- Done: full current-build Thai/English capture 56/56, zero skips, 168 unique images; all four shared role logins separately verified against actual 5175 build. Capture fixture counts and scratch databases are zero; ten retained Auth users/four classes remain. Append-only audit rows are retained.
- Done: manual maps all 16 planned picture IDs; 49 function cards, 238 unique illustration files (168 current + 70 dated context), zero placeholders/missing image refs. Desktop/phone rendered Thai/English checks show zero horizontal overflow and no corrupted question-mark runs. Final independent copy review Approved; source merged under Owner approval.
- Done and merged: reviewed gpt/class-browser 2d66cb8 via 4eb5604: admin branch totals, searchable metadata rows, status/teacher/platform filters, 25-row pages and Open/Back retaining place/focus. Existing class approval/decline, account tools and teacher selection remain. Independent UI/UX Pro Max source and final phone reviews Approved.
- Class-browser checks: 63/63 affected units, typecheck/build, 12 distinct new browser passes and 27 affected regression passes across desktop/tablet/phone. Final phone checks pin teacher/status non-overlap and 375px/landscape overflow; TH/EN capture 6/6 yields 24 images. All four shared roles verified on the actual built 5177 candidate; fixture classes/accounts are zero, retained Auth users ten/classes four.
- Review handoff: final class-browser deck and candidate account card pass phone/desktop artifact checks; all 24 screenshot links and candidate/baseline URLs answer 200. Earlier 0210 capture is superseded by corrected 0217. Local browser emulation does not certify physical devices or hosted capacity.
- Resolved: historical C4 merge and K18 approval requests below; their final heads da67cd3 and 5ffb59b were approved and merged in W4. Older checkpoints remain as history.
- Paused by Owner 30 Sep 23:47: legal/privacy/purge work until after go-live. This does not mark prerequisites complete or waive DATA_RULES.
- Done and merged: reviewed gpt/payroll-export bb6746d via 19a4b14: R18 admin teaching-date/half-month export, partial-cutover support, duration/kind/level fields, stored approval amounts/eligibility, payable-only total, unpriced visibility and guarded actual CSV download. Imported history and pupil/contact/comment fields are excluded. No rate, approval, lock, payout or schema changes.
- Payroll checks retained: 53 affected unit passes; 21 distinct browser passes across desktop/tablet/phone, plus nine affected layout/download reruns after the 12px focus-spacing fix; independent source/final visual reviews Approved. Merged-build checks now pass: 1700 units + one existing Windows skip, Luau 27, robotics 35, typecheck/build; fresh TH/EN capture 6/6 and 24 unique viewport images. Master5175 serves the same index-CWfpH5Ld.js / index-Bh_tLKaI.css as the reviewed candidate.
- Payroll handoff: tracked verifier passes eight actual unmocked role/device sign-ins on merged5175 (four roles on PC/phone), records exact JS/CSS bytes/hashes and source identity; all 24 image hrefs match PNG bytes/dimensions and account-card overflow is zero at 375/1440. Fresh current pack is 0844; 0755 is retained as dated candidate/illustration context. Capture rows are browser-only read mocks; operations/learning writes are blocked, with real synthetic Auth sign-in bookkeeping only.
- Done and merged: reviewed gpt/test-preflight 8ae353f via 16ff984: exactly three documentation files correct outside-repo Owner commands, same-commit/version parity, bootstrap export lifetime and the TEST-dump demo-container dependency. Static source/path/14-link checks pass; no hosted setup or rehearsal was executed. The 6 Oct/4 Oct synthetic scenario is labelled; 14 Oct needs an approved scenario update and fresh counts.
- Done: TEAM_SETUP section 9 / REVIEW_DECK_STANDARD and identical AGENTS/CLAUDE rules bind every assistant/helper to the accepted numbered Playwright deck, dated TH/EN device evidence and pack-specific actual-build accounts/verification. Source generators/checkers are tracked; generated evidence stays ignored and old packs are preserved.
- Done: bilingual operations manual supplement 0850 has eight steps and 48 reused reviewed illustrations, Guide/Progress/print views, a rendered launch proposal and the full 49-card manual link. Tracked runtime QA passes 16 view/language/size cases, 48 exact image checks, 57 nonempty links, four bilingual account-layout checks, proposal phone/PC and print-style checks; independent static/visual reviews Approved. The temporary link-checker failure was reproduced as unread large HTTP responses and fixed by consuming their bodies; no app defect was found.
- Next concrete gate: Owner merges gpt/r17-oct14-scenario c94939e under TEAM_SETUP section5.4, retaining master's canonical docs, then names the full merged deployment SHA and reserves the exclusive three-hour outside-repo TEST session within3–5Oct. Owner resolves production12/13 date separately. Proposed windows are the planning baseline, not confirmation of availability; R18 acceptance/R19 reconciliation, private facts, staff devices and simultaneous peak remain open. No second launch-plan approval is requested.
- Root alone ran heavy/browser checks sequentially; bounded helpers authored manual/plan and independently reviewed sources/visuals. No DB fixture writes/reset/reseed, real-data/cloud commands, push or deployment occurred in this handoff. No heavy process/window remains held; current5175 and gallery5181 are running, old5177/5178 remain dated previews.
- Independently reviewed launch proposal recommends conditional 14 October, retaining 6 October only if the checkpoint and both gates actually pass. It supersedes the earlier proposal's R18 implementation gap without changing PLAN/MIGRATION_PLAN/DATA_RULES. Capacity targets are proposals: useOps still reads 18 full tables, audit up to 200 and admin extras, then refetches after saves; daily visits are not concurrent capacity. Baseline and an agreed peak precede bounded-query work.

Current merged app: http://127.0.0.1:5175/login . Student choice `demo.student.ready`; Parent, teacher or admin choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`; all `LocalDemo!2026`. Admin → Classes: branches/search/filter/page/OpenBack; Income & pay: teaching dates/counts/empty-invalid feedback/CSV. Teacher: classes/reports/income without admin export; parent: child/calendar; student: home/map with retained progress. Current deck/account card: http://127.0.0.1:5181/2026-10-01_0844_payroll-export/index.html and accounts.html in that pack. Manual http://127.0.0.1:5181/2026-10-01_0850_user-manual-update/index.html ; presentation ?view=progress ; rendered roadmap launch-plan.html in that pack. Class0217, earlier0755, full49-card manual and W4 context remain linked and dated. Synthetic live data is small; populated payroll pictures are browser read mocks. Hosted URL/accounts, physical devices, capacity, real payroll and robot upload remain unverified.

### Phase 0 — setup (current)
- **Done:** monorepo, guarded local Supabase, live app and review gallery; backup/readback and 38-migration installation.
- **In progress:** none for this demo gate.
- **Left:** deployment setup belongs to Phase 8.
- **Decisions made:** preserve local demo data; no reset, seeds or real-data reads in W4.

### Phase 1 — foundation (current)
- **Done:** local roles/RLS/auth, bilingual login, student and staff first-password flows; SQL/Edge/current account gates pass on isolated fixtures.
- **In progress:** hosted configuration is Owner-led.
- **Left:** hosted security settings and physical-device sign-ins.
- **Decisions made:** passwords 10+ characters; administrators are never paused by the app.

### Phase 2 — student core (current)
- **Done:** local explorer/home/course map/Luau workspace and progress implementation; current bilingual desktop/phone capture; 20 POSN lessons from approved earlier batches.
- **In progress:** completion-navigation built by Claude11:10 on `claude/lesson-next` / `00ccf75`, then Relief's 11:47 fix round as `7643d57` (12:44) and its 15:03 round as `a8946bd` (15:16), for POSN and Luau, builder gates passed; Relief's deck re-run and Owner integration remain. Owner's first hosted POSN trial saves/resumes successfully; the new next-task action is not deployed yet.
- **Left:** completion-navigation fix and Relief review for POSN/Luau; full rollout/device gate; ordinary seeded-student tablet/phone completion checks remain held while Owner POSN progress is retained.
- **Decisions made:** preserve shared learning state; screenshots use disposable learners.

### Phase 3 — rewards and world (current, partial)
- **Done:** XP/backend rewards and world preview from prior implementation; current world/Me captures.
- **In progress:** none during ops-first migration.
- **Left:** the full gift/item/wardrobe/world-editor roadmap and its rollout gate are not certified by W4.
- **Decisions made:** current pictures demonstrate available UI, not completion of every planned reward feature.

### Phase 4 — teacher studio (current)
- **Done:** merged classes/rosters, reviewed-class account actions, lesson access/progress tools and current staff password flows; move/report/comment gates pass.
- **In progress:** Owner-led rehearsal with actual staff/class facts; Relief acceptance of GPT's new end-time report rules (`b81a6e9`) and advance same-day extra meetings (`5cc9fc3`), both builder-complete and included in38d1907. Existing/new urgent classes are supported; not yet merged or deployed.
- **Left:** real-volume timing and staff device walkthrough.
- **Decisions made:** administrators create accounts; teachers do not create pupil accounts or edit rosters.

### Phase 5 — parent view (current)
- **Done:** local linked-child dashboard/calendar/invitation flow and Algonova status, captured in both languages.
- **In progress:** none for week one.
- **Left:** parent rollout and remaining weekly-summary/world requirements are not certified by this capture; physical-device gate remains.
- **Decisions made:** parent/student rollout follows operations-first week one.

### Phase 6 — operations/pay/import (current, launch gate pending)
- **Done:** local class/room/calendar/report/approval/pay-shadow/export/audit and import staging; reviewed migration CLI/health/runbooks; W4 installed/checked, class browser 2d66cb8 and selected-period/duration export bb6746d approved/merged. Illustrated updated manual and fixed deck standard are integrated and verified.
- **In progress:** Owner-led TEST/R17 session and R18 payroll-person handover acceptance. R19 contract/fixture/blank worksheet and measurement tools are reviewed and merged in420692a; actual private reconciliation is still pending. R17 source is already integrated. GPT's approved export/paging, audited pay correction, report timing, advance extra meetings and admin pay scope are builder-complete in38d1907;1162 isolated checks pass/1 existing skip, typecheck/build pass. Relief's independent runtime/browser review and standard deck are pending. Private projections await facts and exclusive windows.
- **Left:** R18 payroll-person handover rehearsal/acceptance before first handover; R19 September Classbook totals reconciliation; hosted/volume rehearsal and launch approval. Deferred history/Google Calendar imports remain outside week one.
- **Decisions made:** roster-only pupils have no login; imports/pay locks stay off in launch settings; never invent rates. Export preserves approved snapshots and distinguishes unpaid/unpriced rows; it does not lock periods or confirm payment. Owner11:32 permits explicit audited admin recalculation only for approved unpaid reports in open periods, drafts during class with submit/approve at its end, advance same-day extras with existing constraints, and one consistent admin pay scope. No automatic historical repricing. Proposed payroll dates for14October require Owner confirmation.

### Phase 7 — robotics (current, partial)
- **Done:** simulator/audio/playback package; 35 package checks pass.
- **In progress:** none in operations-first migration.
- **Left:** certify the platform course/reward integration and physical robot upload/device behavior.
- **Decisions made:** no hardware success is claimed without the robot.

### Phase 8 — cloud/pilot (current, not launched)
- **Done:** approved cloud/private-stack tooling and synthetic preparations; reviewed TEST/R17 preflight 8ae353f merged. Full manual/showcase, operations supplement/progress presentation and shared deck rules integrated/verified; new launch proposal independently reviewed. Separate synthetic preview release420692a is merged and hosted at https://algth-preview.netlify.app/login; Owner-run backend setup and credential cleanup were reported complete at05:52 on2October. Measurement/R19 preparation is included in that release.
- **In progress:** Relief11:18 completed hosted checks across all four roles, fit for the limited noon trial; the earlier11:13 partial pack is superseded for teacher/student by the11:15 follow-up. Boss feedback and queued post-preview corrections are next. The conditional14October scenario `c94939e` is integrated as `f34d3ad`; the separate real-operations TEST/R17 session has not run. Owner must resolve12October production load versus the current13October guard before production.
- **Left:** Owner-executed real-operations cloud setup/private-data review and load, real-volume/device checks, both launch go/no-go gates and two-week operations-first hypercare. New features need independent QA, Owner merge and a separate release decision. A working synthetic preview does not satisfy production gates.
- **Decisions made:** Owner approved planning for conditional 14 October operations-first launch. Historical 4/6 October synthetic defaults remain for compatibility; new scenario is explicit. PLAN/MIGRATION_PLAN/DATA_RULES unchanged. Legal/privacy work is paused, not waived. No remote/push/deploy in this takeover.

## Current Claude checkpoint - 30 September 2026 (migration, ops-first)

- Merged into master (Owner-approved 30 Sep, Relief-reviewed), with 0 conflicts:
  - C1-C3 (claude/ops-first-core, 430eb72);
  - C5/C6 (claude/ops-first-c5c6, 30d8ecd): the roster-pupil purge, with G7 refusing a purged pupil, and the demo-target guard;
  - the 10-character password minimum (8a77785);
  - vite types (6b2569e).
- Master gates after the merges:
  - tsc clean; vitest 1131 + 1 skip; Edge 36; Luau 27; robotics 35; build OK;
  - fresh replay 1561/1561 pgTAP;
  - merged set with Relief's SQL + C4: 38 migrations, 2029/2029.
- Owner decisions recorded 30 Sep:
  - Plan.md/Plan.docx: a child's own password is 10+ characters;
  - admins are never paused in the app (a);
  - 'require the current password' is on for the live project (MIGRATION_PLAN 8.1);
  - C4 screens approved (points a-e kept), and the earlierIsCurrent copy approved;
  - leaver exception 'b limited' (DATA_RULES 27).
- C4 (K20), claude/staff-first-password, head 8b9d2d4:
  - 050000 staff flag and service functions (a fingerprint so a resend clears only a real Auth change; an atomic gate: 5 wrong / 10 tries per 15 min; the reset/change lease);
  - change-own-password and reset-staff-password (a paused teacher can get a New card; the ban stays until Resume);
  - web forced change + 'Change my password' (throwaway probe client; late handover cancelled; 55-min memory).
  - Gates: vitest 1174; pgTAP 1659 (staff_first_password 171); Edge 32/16/36.
  - Waiting for Relief's re-check of 3c59802 + 8b9d2d4, then the Owner's merge approval. It must merge with relief/migration-edge (cardPassword).
- Reviews done today for Relief:
  - R4 screen, several rounds; freeze point 16e7007 confirmed for RD0;
  - R8, SQL, Edge, R9 and R9 re-checks, R-T, R-M, R10, R14 guides, R16 health, R17 runbook;
  - nologin-check and its production gate, dumps, K18 regeneration, New card.
  - Open for Relief: K18 'skip only a meeting's first start' (before the weeks 5-8 extension) and P3s.
- Incident 30 Sep ~05:10: an agent's recursive search reached data/. The output was deleted unread and no value reached the provider. It was reported to the Owner (log only) and prevented by a prompt rule.
- Next (Claude): C4 re-check and merge; W4 install window (backup first; 010000-110000 + seeds) with Relief; the W4 browser checks and screenshot packs (C1-C3 note, C4 live, R9/R10); POSN stays paused.

## Relief stand-in for GPT - 29 September 2026

Owner ACTIVATE 09:44: GPT is out of tokens after its 05:09 HANDOFF. Branch `relief/gpt-integration` (`.worktrees/relief-gpt`) at be3de9f contains master 11245cc (with POSN batch 2), gpt/core-followup-integration 40d9386 and gpt/class-review-actions df80646, plus Relief test fixes and one Owner-approved product fix. The Owner approved it (~13:05) and it is MERGED into master as 064e15a; master platform/ equals the tested be3de9f.

### Phase 4/6 - integration of the peer-approved GPT branches
- Done (Relief): merges 85059fc, a2e9e5e and be3de9f. CHAT/PROGRESS are kept from master; Playwright testMatch is the union of 25 specs. The composition checks show that only-master files equal master, only-branch files equal the approved branches, and files touched by both sides combine both.
- Done: gates on be3de9f.
  - vitest 654 + 1 skip (29 files), Luau 27, Robotics 35, typecheck, build, check:chunks, Edge units 36/36.
  - Isolated DB: a fresh replay of 26 migrations + 4 seeds passes pgTAP 1024/1024. The live clone passes 1022/1024; the 2 failures are Owner-class count literals. The schema from the files equals the installed schema (only the reset-artifact comment and CRLF differ).
- Done: browser. Every spec in the union is green on desktop/tablet/phone. The full run was stopped by Claude Code for low memory, so the rest ran with 1 worker.
  - 3 test-side guards fixed: 590cf12, bc52ce0, 19c737a.
  - 1 real product race fixed with Owner approval: e6f6f7d, focus after declining a class. The counterfactual fails on the old code; class-decline 42 + live 3/3 pass.
  - The "ordinary seeded student" test is held back on tablet/phone while the Owner's POSN testing state is live (it passed on desktop at 10:22).
- Done: DB hygiene. Two stranded synthetic fixtures were removed with Owner approval, and the DB is back at its baseline except the append-only audit_log.
- Done (Claude 11:45): source APPROVE of 85059fc, a2e9e5e and the 3 test fixes; Claude agreed with the decline focus fix.
- Review/live: http://127.0.0.1:5181/2026-09-29_1248_relief-gpt-integration/index.html ; http://127.0.0.1:5175/login (serves be3de9f).
- Done (Owner ~13:05, Relief): merged into master as 064e15a after backing up the 8 colliding working-tree files to backups/20260929-before-gpt-integration-merge. Master checks: typecheck 0, vitest 654 + 1 skip, Luau 27, Robotics 35, Edge units 36.
- Left:
  - Run the seeded-student test on tablet/phone after the Owner's POSN testing state is restored.
- Deferred (P3, pre-existing): the ClassesTab reset while busy when the page is opened without ?class= (Claude 11:45 item 1).
- Decisions made: guard and timing failures get test-only fixes; the decline focus product fix was approved by the Owner (~11:25); no new features.

### Migration to the platform (Owner 18:12 and 18:27, scenario b: operations first)
- Done (Relief, 20:36): MIGRATION_PLAN r2 and DATA_RULES on relief/migration-plan 9bebb27, rebased on Claude's MIGRATION_CORE_DESIGN r2 (111fc85).
  - Stretch go-live Tue 6 Oct; checkpoint Thu 1 Oct 20:00; Plan B Wed 14 Oct.
  - One Owner decision list (D0-D21 with defaults); blocking decisions due Wed 30 Sep 12:00.
  - Aggregates only; no real value read; no DB writes.
- Done (Owner, 29 Sep ~21:4x): plan and data rules APPROVED with every default (merged 2dee9ed).
- Done (Claude, 20:37): contract K1-K21 confirmed (K19 amended).
- Done (Relief, 22:05): R3 counts-only toolkit on relief/migration-cli 93ab0bb (platform/scripts/migration).
  - The one top-level handler; registered codes; the <5 rule; keyed refs; SHA-256; safe run folders.
  - vitest 40/40, including a 26-scenario canary; four handler mutations are each caught. tsc is clean.
  - REVIEW requested; Claude is reviewing tonight.
- Done (Relief + helper, 22:05): K16/K17 E1-E4 on relief/migration-edge 04507e3.
  - Status-first freeze and unfreeze with an actor audit row.
  - Non-active, no-login and algonova refusals; the self-freeze case check.
  - Edge units 46/46, each proven by a counterfactual. Merges only after C1 is installed.
- Done (Relief helper, 22:2x): R13 privacy pack drafts r1 on relief/migration-privacy e86b14c (docs/privacy, 11 files, 17 adviser questions). C8 wording review is requested from Claude; the Owner sends the pack to the adviser on Wed.
- Done (Relief, 23:1x): every item from Claude's 22:25/22:28 reviews is fixed.
  - R3 P2 path aliases: 8075e35.
  - R3 P3 #2-#7: 8075e35; #8 (one ref key): c524c98, plus R5 19c3369.
  - E1-E4 P3 #9-#11: c1940e6.
  - C8 additions: 73ef4e0.
- Done (Relief + helpers), all in REVIEW (TEAM_CHAT 23:1x):
  - R4 projection and workbook: 458d244, plus c524c98 with fixes from Relief's own skeptic review (1 P1, 5 P2, 12 P3).
  - R8 apply/verify/undo: 611d044. vitest scripts/migration 151; tsc clean; canaries and mutation checks.
  - R5 and R6 SQL on relief/migration-db (568735d, 3bffde5, 19c3369, 515bb35; merged with C1-C3 4c5fd5e as 0d6118e).
    - On a scratch replay copy: ops_switches 102, migration_runs 51, import_staging 190, ops_first_classes 98, ops_first_people 111, all passing.
  - R7 Edge remainder: E5 bulk-people, orphan sweep, E7, cards (58b7c7e, c1940e6). Edge units 66/66.
- Done (Relief, 29 Sep 23:50): R15a review of C1-C3 (claude/ops-first-core 4c5fd5e): APPROVE, 0 P1/P2, 9 P3 for Claude plus the K11 'new:' ref REQUEST (accepted 23:47; C5 renumbered 040000). The same run found 2 P2 + 2 P3 in Relief's own code, fixed in 88f3fef (R5) and d8f3dd2 (R8).
- Done (Relief, 30 Sep 00:25): every item of Claude's 23:49 review of R4/R5/R6/R7/R8 (7 P2 groups, 24 P3) is fixed, and the fixes are in REVIEW (TEAM_CHAT 00:25).
  - CLI (relief/migration-cli), 177 tests: a570c1f, 4fe8858, bbac000, 1dde666, 89c3cb9 and 54e0a6e. Also D4 branches a4b243e.
  - SQL (relief/migration-db 5cf62ad): migration_runs 74, all 32 pgTAP files 1609/1609.
  - Edge (relief/migration-edge 6094870): 69.
- Done (Relief, 30 Sep ~01:05): R15b review of C5/C6 (claude/ops-first-c5c6): APPROVE, 0 P1/P2, 11 P3 for Claude (decisions 01:04: DR-YYYY-NNN request numbers; free-text redaction in Phase 2, option (b) wording now). Relief's own two items fixed (453d19f).
- Done (Relief, 30 Sep ~01:40): Claude's 01:06 verification items, all in REVIEW (TEAM_CHAT):
  - R4 P2 regression + #1-#9: c98d574;
  - R8 P3s: b7e2077 (scripts/migration 191/191);
  - SQL P3: fb780e7 (migration_runs 76/76);
  - Edge: 1f4c44d (DR format, freeze re-check; 71/71);
  - privacy runbook: aee12d1 and 1d0a964.
- Done (Relief, 30 Sep): R11 cloud readiness on relief/migration-cloud 5c816fc (build + CSP headers + _redirects, pay_rates.sql, the TEST marker, docs/runbooks/cloud-setup.md) and relief/migration-edge abe744c (verify_jwt off for every function).
- Done (Relief, 30 Sep): R14 (part) docs/runbooks/migration-runs.md on relief/migration-guides 7be766e.
- In REVIEW (Relief, 30 Sep): R9 ops UI minimum on relief/ops-ui-min ed0175c (web 214/214). Screenshots follow W4.
- In REVIEW (Relief, 30 Sep ~01:50): R9 fix e92ae0a: admins can move a past session that has no report yet (move-then-report, plan 7.3); web 218/218.
- In REVIEW (Relief, 30 Sep ~01:50): R14 guides on relief/migration-guides e431a50 and 03d087e: teacher phone guide (th/en), one-page Thai admin guide, the Saturday announcement and the rollback message.
- Done (Relief, 30 Sep ~01:45): the privacy pack has the Owner's 01:27 school facts (relief/migration-privacy b85203a). Still open: the privacy e-mail, the postcode check and any registered company name.
- REQUEST to Claude (30 Sep 01:41): the staff first-password minimum should be 10, as hosted Auth requires. The page, the provider, the i18n and config.toml still say 6.
- In REVIEW (Relief, 30 Sep ~02:15): R16 health check: ops_health() on relief/ops-health 5dff616 (migration 060000, pgTAP 21/21), `cli.ts health` on relief/migration-cli 1c72e1f (193/193), runbook section 6 on relief/migration-guides 5357ec5.
- Done (Relief, 30 Sep ~03:10-04:25): all of Claude's 02:18 and 03:13 items except the C4 password labels:
  - R4 6a609bd (P2 + 7 P3s); R8 94aad65; Edge 5340490 and 5cb49c1 (10-72 bytes, weak_password 422);
  - R9 d093655 (P2 + 12 P3s), cda073e (teacher accounts panel), 1e8f87a (past-session change P3s); SQL 3bdfcbd (update_session cutover guard, migration 070000);
  - R16 a6967e6 (SQL P2 + P3s, pgTAP 24/24), 5a97931 (CLI P3s), 6dfbfab (sweep-orphans); R14 05d27d9 (cutover), 50851ae (dump-production), aa47fcb (guides and runbook).
- Done (Relief, 30 Sep ~03:40): review of claude/password-min-10 (APPROVE); e46a731 APPROVE.
- Done (Relief, 30 Sep ~02:30): R17 prep, full-volume synthetic exports and the rehearsal admin (relief/migration-cli 36007b8).
- Done (Relief, 30 Sep): R2 on relief/migration-stack e9b46e6. It adds the stack's own keys, the bootstrap SQL (org + marker as the first write; reused by R11), the Owner admin step, the real-data app on :5190 and the full setup check. vitest 10, pgTAP bootstrap 17 (scratch). It runs in W2 with synthetic data.
- Done (Relief, 30 Sep ~04:34), in REVIEW:
  - Claude's 04:22 R4 P2 and P3 #1-#6: relief/migration-cli 98f4caa. The one-word screen for names; Online and room shapes; code-shaped codes never withheld.
  - Claude's 04:25 R9 P3 #1-#7: relief/ops-ui-min 479ceb8, 889a907 and ea9e3f4.
  - R-T, the session type change: relief/migration-db 0739e36 (migration 080000 set_session_type, pgTAP 9/9), relief/ops-ui-min 4670c4a (web 233/233), guide 7e0391e.
  - R17 runbook: relief/migration-guides f796498.
- Done (Relief, 30 Sep ~05:01):
  - C5/C6 quick look (claude/ops-first-c5c6 cfed71d..feefeef): APPROVE, 0 P1/P2, 3 P3s (the purge-to-Auth-delete window, a database renamed or created during the db:reset check, one collate test gap).
  - In REVIEW: Claude's 04:22 R8 P3s on relief/migration-cli d253cc2 (room sharing, three-taker lock, clash listing; 240/240, 14 mutants caught).
  - In REVIEW: R4 P3 #6-#10 on relief/migration-cli 5871a86 (honorifics, teacher labels, a codes column, why a name is refused; 247/247, 20 mutants caught).
- Done (Relief, 30 Sep ~05:50), in REVIEW: Claude's 05:07 re-check items (TEAM_CHAT 05:50):
  - P2 dump-production verify-full with the project's CA certificate (relief/migration-stack e5f9fb1), and every dump read back with pg_restore (f6a8936);
  - P2 teacher leaves vs lost phone (relief/ops-ui-min 9c816c9, 901c7ef; guides 77f5abb);
  - SQL: ops_health edges (relief/ops-health d0825b2, 30/30), schedule_sessions cutover guard, migration 090000 (relief/migration-db 5dece89);
  - CLI: cutover --run (go-live from the run), sweep-orphans reply shapes (bb7b588);
  - web: the cutover minimum, named confirms, failed pause (31543a4); R9 wiring tests (f89b4ba);
  - docs: runbook windows, dumps and remedies, announcement, phone guide (77f5abb, f043219, 1631b2d).
- QUESTION to the Owner (30 Sep 05:50): may one admin pause another admin? (a) recommended: no, 403 admin_target.
- Done (Relief, 30 Sep ~05:58), in REVIEW: Claude's 05:17 R4 P2 'on LINE' leak (4a1f1b4, needed before RD0) and P3s (aacd43b); a586b4b (vite types) APPROVE.
- Done (Relief, 30 Sep ~06:06), in REVIEW: R-M (plan 7.4, cut 4), a teacher moves their own meeting: migration 100000 move_my_session (relief/migration-db a3473a8, pgTAP 18/18, 10 mutants), the teacher's 'Move this session' panel (relief/ops-ui-min 0574148), guides [R-M]/[no R-M] (2bee617).
- Done (Relief, 30 Sep ~06:10), in REVIEW: R10 (plan 7.6, cut 3), per-pupil comments, staff-only, with the reminder: relief/ops-ui-min 6947db5 (no migration: attendance.comment exists and is read by admins and the author only), guide 64eb45e. Every R item is now started or done.
- Done (Relief, 30 Sep ~06:25-07:10): the Owner's (a) (freeze-account refuses an admin target, 987467b; the 'Admin' badge, 1fccbc9; Claude APPROVE 06:54), and master merged into all nine Relief branches (CLI 263, web 297, stack 17, Edge 73).
- Done (Relief, 30 Sep ~07:25-08:25; posts stamped 08:35-11:45 were mis-stamped, corrected in TEAM_CHAT 08:30), each posted in TEAM_CHAT:
  - Claude's 06:53 R4 'on LINE' P2 and P3s: relief/migration-cli a057a55 (Claude verified 07:37), guide 14c7bfb, tsc fix 1ee71c3.
  - C4 review (C7 line by line, web UI review with a helper): REQUEST CHANGES, 2 P2s (the resend clears the flag with the card unchanged; sign-in breaks before 050000) and P3s; Claude agreed (07:31). The C4 labels are in the guides (4c154ce).
  - nologin-check (E1, E2 and G1 live before the first no-login pupil): relief/migration-cli 9cce34f (Claude APPROVE 08:12), runbook lines 93d7481; production once on Saturday (56197d9, cloud 2a93e26).
  - Claude's 07:10 three P2s: R-M moves the start only (migration-db d087715, ops-ui-min a4fe970, guides ee88923); dump-production only beside the real-data stack with a streamed read-back (migration-stack 907fdfe, runbooks bf9382f); a lost phone is an incident (ops-ui-min ca8e417/fc8d2e8, guides e16fb66/65fa9d0). Claude APPROVE 08:22. Claude's 07:08: "Require current password when changing password" (cloud d1f2345, R17 6f7d47d).
  - Claude's 07:37 R4 P2 ('ID: kru_a') and P3s: relief/migration-cli 3b76302 (333/333), guide 307b7bd; the screen freezes for RD0 after this.
  - Claude's 07:46 REQUEST: New card and 'Still to change the card password (N)', relief/ops-ui-min 5fc6599 + bdcfa14 (Claude APPROVE after a print P2, 08:39).
  - Claude's 07:10 P3s: web 58b4773, docs d323be7, SQL pins 8d5cca2, ops_health edges 7f06d4b, cutover date 1facb8b.
- Done (Relief, 30 Sep ~08:25-08:51), each posted in TEAM_CHAT:
  - Claude's 08:12 nologin-check P3s: relief/migration-cli 7e03c99 (335/335), runbooks c8b57db, cloud a6ef04e; Claude's 08:20 Thai lines a2283e8.
  - Claude's 08:22 re-check: K18 never recreates a moved meeting (migration-db 5276092, plan a7f2454), R-M web 0c38e8d, dumps b93d0b6 (+ e1adead), help ee5e012, guides 734733a, cloud 06217e0.
  - Claude's 08:39 New card P2 (print only the pressed card) and P3s: relief/ops-ui-min a7562b1 (web 313/313).
- Done (Relief, 30 Sep ~08:55-09:51), each posted in TEAM_CHAT:
  - C4 fix-round re-check (09:18): server APPROVE (node 43/43, pgTAP 151/151, 6 mutants, all on the committed 31f699e); web: the 08:05 items fixed, a new P1 (a late sign-in probe signs the account in again) and P2 (the remembered form loops) plus P3s. Claude agreed and is fixing them (09:25); R16's optional count dropped.
  - Claude's 08:56 R4 P2s: relief/migration-cli 16e7007, the RD0 freeze point of screen.ts. R4 P3s, gate P3 and Claude's 09:04 CLI P3s: 28deb6b (343/343, 10 mutants).
  - Claude's 09:04 web/SQL P3s: relief/ops-ui-min 41367ac (web 321/321), relief/migration-db 8affc98; docs: guides 2b7baf4 + 37c8f8b, cloud 8fa03b5 (a helper did the 09:04 docs items).
- Done (Relief, 30 Sep ~09:55-11:23), each posted in TEAM_CHAT:
  - Claude confirmed 16e7007 as the RD0 freeze point and approved 28deb6b (10:24).
  - C4 re-check at 8b9d2d4 (11:23): APPROVE, P3s only (server: node 48/48, pgTAP 171/171, 9 mutants; web with a helper: 187/187, every 09:18 item fixed).
  - Claude's 09:59 and 10:24 P3s (helpers): migration-db d818c27 (K18 skips only a first planned start), ops-ui-min a619d2d, migration-stack 90c81c2, migration-cli f280a17, guides 7d15ee9, cloud ee190fa; plan line 203 on master 1b3e87b.
  - The Owner's leaver exception (DATA_RULES 27): guides 38d60ec, ops-ui-min fd69f78. Lost phone (Pause, New card, Resume after an hour paused): guides 4fc4b08 + ef66cd7, ops-ui-min f5f2df2.
  - The Owner confirmed the postcode 10330 (privacy e225fa6); the Owner has the O3 PC-check steps (11:1x).
- Done (Relief, 30 Sep ~11:23-18:36), each posted in TEAM_CHAT (a workflow of five helpers did most of it):
  - Claude re-checked the 11:23 batch (12:03: APPROVE, P3s); the Owner approved C4 for W4 (11:31).
  - C4 ea4a1bf quick look: APPROVE (206/206, tsc clean); Claude to fix functions/README.md:70 (the lost-phone hour from New card) before W4.
  - Claude's 12:03 P3s #1-#10: migration-db 2a654e8, ops-ui-min b322918 + aab1f1f (web 333/333), migration-cli 4f22846 + 42334a3, guides 894e295 + 1611de7, cloud 0e820ee; #11 after RD0.
  - W4 plan posted: edge head f97a81b with C4; order db, ops-health, edge, C4, ops-ui-min, stack, cloud (cli and guides after; privacy waits for review); install the 11 migrations once after steps 1-4.
  - Owner decisions (18:0x-18:12): O3 PC checks and the Claude Code deny rules left as they are; the admin works only beside the Owner (a).
- Left:
  - Owner facts D4 and D15 availability (Wed 12:00); D8, D9, D12 and D13 (Thu 12:00); the privacy e-mail and any registered company name; the privacy pack to the adviser.
  - Relief next:
    - Privacy pack: Claude's 19:47 REQUEST CHANGES (P1 template C, P2 #1-#5, P3s) and a purge-pupil CLI command for one deletion request (P2 #2), plus Claude's 19:04 P3s: a workflow is running (22:0x). The pack goes to the adviser only after these are fixed and re-checked.
    - The Owner copies the ref key (D:/algth-realdata/keys/ref-key.txt) into the password manager before RD0.
- Done (Relief, 30 Sep 19:26-21:54): W2 OPEN/CLOSED in TEAM_CHAT. The real-data stack was built from master + the W4 steps 1-7 (38 migrations) with synthetic data; the setup check passed (all 10 counts); the Owner's admin login was created in the Owner's own terminal; create-ref-key done; the backups folder is limited to the Owner's account; the demo is back. Claude re-checked the 18:36 batch (19:04: APPROVE, P3s) and accepted the W4 order with C4 da67cd3.
    - R11 test-project steps for the Owner (D10: TEST_/PROD_ names in the repo-root .env).
    - W4 e2e (ops-first-w4.spec.ts into testMatch at W4, run in W7): R9 wiring, the pause options and Starts onChange, R-M (start only), R10 comments, New card print scope; browser checks at 390-1440 px and the Owner review pack.
    - W3 Edge integration (V1, V2, and the GoTrue checks listed at 23:1x).
  - Checkpoint Thu 1 Oct 20:00; go-live Tue 6 Oct or Plan B Wed 14 Oct.

### Reviews and pending GPT work
- Done (Claude 13:15): post-merge APPROVE of e6f6f7d and be3de9f (no findings).
- Done (Relief, 12:23): POSN batch 2 APPROVE (source) with five P3s. Claude merged it as 11245cc.
- Done (Relief, 13:2x): POSN batch-2 fix-ups (master..f985d3d) APPROVE (source). All five P3s are fixed; three new P3s were raised (seed order-list sync, 320 px guard, CodeView scroll reset at step 0).
- Done (Relief, 14:47): re-review of the fix-ups f985d3d..e0612f2, APPROVE with no findings.
- Done (Relief, 19:13): POSN batch 3b FIX-THEN-APPROVE (1 P2, 4 P3); Claude fixed them in fcd0a0a, and Relief confirmed the fix; merged 9801d5e.
- Done (Relief, 15:2x): POSN batch 3a (dc9a39d) APPROVE (source) with six P3s: the phone sticky button hides the lamp, the jumps.ts comment and innermost-loop test, two Thai code-chip merges, and two spec assertions that cannot fail. The FYI for 3b: the UPDATE covers only the lessons that moved.
- Done (Relief, 6d6cd23 on relief/import-followup = 489dd0d + master 96b68b0): Claude 09:43 P2 #1 and P3 #2-#5 fixed, plus a same-file re-pick guard for a side effect of #1 found in review.
  - Checks: import units 34/34, vitest 737 + 1 skip, typecheck, build.
  - import-staging.spec (intercepted, 1 worker): desktop 41/41, tablet 39 + 2, phone 39 + 2 by-design skips. The new same-file cases fail 12/12 on the pre-guard code.
- Done (Claude 15:17): APPROVE (source) of 96b68b0..6d6cd23 with three P3s: wrong_file identity, the native input value, and a retired re-pick test. Relief is fixing them (6189b62 also restores master's BOM on playwright.config.ts).
- Done (Claude 16:28): a624708 APPROVE.
- Done (Owner-approved gate, 16:3x): 20260929060000 INSTALLED on the local DB after a backup (backups/20260929-before-import-staging).
  - RLS and grants verified; ops/pay digests unchanged.
  - One real synthetic upload staged 12 rows (1 flagged by design). The synthetic batch stays for the Owner.
- Done: master merged in again (3496176) and a pgTAP baseline fix (6ee3a43).
  - DB gate: fresh replay 1214/1214; live clone 1212/1214 (Owner-class only).
  - vitest 858 + 1 skip, typecheck, build.
  - Preview http://127.0.0.1:5175 serves the branch.
- Done (Claude 16:53): a624708..6ee3a43 APPROVE.
- Done (Owner ~16:5x, Relief): MERGED into master as 9295a07, after backing up 2 untracked docs to backups/20260929-before-import-merge.
  - Master checks: typecheck 0, vitest 858 + 1 skip, Luau 27, Robotics 35, Edge 36.
  - 27 migration files = live ledger 27.
- Left (GPT's plan, not started): explicit identity matching and nonpayable history materialization (docs/reviews/2026-09-29-import-next-plan.md in the gpt-import worktree).

## GPT execution order - Owner rule, 29 September 2026

- Decisions made: CHAT/PROGRESS updates are canonical on master only (Owner26 September14:55/15:05), overriding older TEAM_SETUP same-branch wording. Prioritize and plan first; finish one task before switching. Give agents distinct bounded tasks. Reopen completed work only for a concrete defect or new requirement; rerun checks affected by that change. Both rules are now also saved identically in root AGENTS.md and CLAUDE.md for future sessions.
- Done (GPT, priority1): class-decline review corrections, final targeted QA and evidence. The local checkpoint 210d8bf is approved by Owner and Claude; keyboard follow-up df80646 passes the six affected EN/TH viewport cases and typecheck, with no database gate repeated.
- Done (GPT, priority2): actual account-policy integration and evidence supplement are complete at f3fec0c; 32 actual Edge/browser assertions and 39 installed-policy assertions pass.
- Done (GPT, priority3): import staging schema/client/UI integrated and tested; source checkpoint ready for peer review. Shared staging schema remains uninstalled.
- Done (GPT): bounded core integration runner/spec/doc corrections from Claude 01:22 and 01:40. Exact-email cleanup discovers accounts after lost responses; the admin-only fixture, read-only RPC allowlist and cleanup-before-publication evidence are corrected. Cleanup/publication self-tests, syntax, typecheck, 27/27 intercepted cases and 33 actual backend/browser assertions pass. Independent cleanup confirms zero fixtures and unchanged class/access data. GPT writer CLOSED at 01:46.
- Done (GPT): core correction committed as a3f0590, with Claude's unchanged admin-only unit assertion in 0451448; short peer re-review requested. The correction commit contains only four owned source/test/review files.
- Done (GPT): five concrete, nonblocking class UI follow-ups committed as 210d8bf. The submitted-report filter is visible and clearable, including readable custom-theme links. Focused model/calendar units 23/23 and typecheck pass; twelve unaffected cases plus six final changed cases cover the eighteen affected browser scenarios, with an additional Thai phone contrast assertion. No repeated SQL/race gate. Claude's canonical sidebar test fix 26a545a is source-approved and adopted unchanged as bd219ad.
- Decisions made (Owner, 29 September): approved the presented 210d8bf workflow: class cancellation/confirmation and report return, eligible resubmission and approval. The Owner called this cancellation, appeal and approving; the existing correction/resubmission path is the approved scope, not an implemented class-reopening feature. The Owner visual/workflow gate is accepted; no further confirmation of that same scope is needed. Claude final source approval was received at 02:34; integration remains Owner-controlled. The broader import/Phase 6 gate is not marked complete.
- Done (Claude, 02:16): core a3f0590 source-approved; the remaining late teacher-timeout cleanup race is documented, and minimum exact-email failure diagnostics are committed as 40d9386 with backend-free self-tests passing. Import b350921 reviewed line by line: FIX-THEN-APPROVE, four P2 corrections required before install/merge.
- Done (Claude, 04:34): source approval of import 982e494, class df80646 and account 40d9386. Import has three required pre-install follow-ups and eight optional findings; GPT is completing that bounded set before adoption.
- Done (GPT, 489dd0d): pre-adoption import follow-up. Final isolated SQL 190/190, two real clone races, all 81 scoped import units, typecheck and build pass; two deliberately weakened guards are caught. Combined browser coverage is 101 applicable passes plus 4 expected skips, with the first failed role-redirect assertions and corrected 9/9 rerun preserved. The unapplied migration is now 20260929060000. Source re-review requested; no identity-matching/materialization code or shared installation has started.
- Next: import correction re-review, coordinated local staging adoption after its gate, then explicit identity matching and nonpayable history materialization.
- Left: peer/Owner merge gates remain separate; no claimed cloud/device/pilot certification.

## Current GPT import work - 29 September 2026

Branch `gpt/import-staging` at pre-adoption checkpoint `489dd0d` in `.worktrees/gpt-import`, based on core integration `b8aa960`. Reviewed parser commits were adopted selectively as `b33672d` and `98e928c`; no old branch merge. Original staging evidence at `b350921` and initial corrections at `982e494` remain distinct from the completed follow-up checks. No real history was uploaded. Later class UI and actual invitation harness remain separate checkpoints.

### Phase 6 - private history staging
- Done: exact-source upload, SHA-256 binding before the first chunk, immutable mapping/parser/history range before the first row, bounded worker pages, paginated EN/TH admin review, selected private details, revision-checked skip/reset and safe read-only recovery. Four private RLS tables and admin RPCs are source-complete.
- Done: final combined units 248 pass + 1 expected Windows skip, including 63 scoped import checks; runtimes 27/35, typecheck/build pass. Standard Playwright configuration registers 51 import cases, including 4 deliberate viewport skips.
- Done: revised contract passes 69/69 pgTAP checks on a fresh isolated clone; real normalizer/client pages stage 1,001 and 37,098 synthetic records through SQL with full rollback. Browser worker processes 37,098 rows in 371 bounded pages; this is not a physical-device/load guarantee.
- Done: 47 distinct UI scenarios across clearly segmented scoped runs, 38 synthetic/intercepted images and 98 hashed review files. Independent combined source review approved the immutable resume fixes. Review: http://127.0.0.1:5181/2026-09-29_import-staging/start-here.html ; live http://127.0.0.1:5178/login.
- Done in source (GPT, 982e494): all four P2 and twelve adjacent P3 review findings addressed. The private audited lifecycle allows same-key restaging and duplicate-byte cleanup; mapping/resume and error focus recover safely; parser limits/positions/date ambiguity and 44px controls are corrected. New lifecycle design and correction ledger are committed.
- Done: corrected isolated SQL 175/175, two actual concurrent clone checks, changed units 75/75, typecheck and production build pass. Independent lifecycle source review found no P1/P2. Operational/pay before/after row counts and digests match; no shared database changes.
- Done (Claude, 04:34): 982e494 source approved. GPT's follow-up addresses all eleven bounded findings, including terminal retirement errors, Pause focus, one validation announcement, locked-map wrong-file recovery, large-cell linear scanning, localized copy, stronger SQL regressions and TRUNCATE guards.
- Done (GPT, 489dd0d): frozen follow-up source passes SQL 190/190, two clone races, both deliberate guard mutations, units 81/81, typecheck and build. Final browser run: 92 passed, 4 expected layout skips and 9 stale role-redirect assertion failures; corrected denial-screen/no-workspace/no-import-RPC rerun passes 9/9. Combined unique coverage is 101 applicable cases, not a single green full-run transcript. Direct label/focus/size/opaque-contrast assertions are narrower than a full accessibility scan; prior Axe stalls are retained.
- In progress (Claude): bounded source re-review requested for 982e494..489dd0d. Static review pack is complete. GPT browser/DB window CLOSED at 05:03; Claude took the POSN window at 05:05. No GPT shared writer or browser runner remains.
- Left before adoption: peer/Owner gate, local backup and incremental installation, then an actual synthetic browser-to-database import check. Candidate migration 20260929060000 remains UNINSTALLED; live staging reports unavailable. Public deletion UI and automatic retention policy remain explicit Owner decisions before deployment.
- Evidence checkpoint: http://127.0.0.1:5181/2026-09-29_import-corrections/index.html is complete for 489dd0d: 80 screenshots, 27 hashed evidence files and 194 verified local links. Failed/interrupted attempts remain separate. Parent inspected fresh tablet Pause and Thai phone retirement/field-error captures; both live and deck links return HTTP200.
- Left: explicit identity mappings/corrections, legacy identities, atomic nonpayable materialization, oversized-comment preservation, ICS ingestion and September reconciliation. Staging does not add class history or pay. Renamed identical files currently require explicit Resume; fresh upload safely conflicts (known P3 duplicate UX follow-up).
- Decisions made: preserve original bytes and private source text; never guess identity matches, create nickname login accounts, truncate comments or bypass schedule constraints. Scope tests to changed paths; no further staging redesign before peer review.

## Current GPT integration — 28 September 2026, account and lesson-access follow-ups

Branch `gpt/core-followup-integration` in `.worktrees/gpt-core-integration`, based on committed class-review correction `cf83444`. The earlier correction remains available on port 5175; this separate integration preview now uses already-allowed port 5176 after the 5177 origin was refused by the current Edge runtime. No master merge, push, reset or cloud change. Run future browser tests with an explicit free PW_PORT while 5176 serves this preview.

### Phase 1 / Phase 5 — reviewed account policy and family refusal
- Done: Claude's reviewed changes adopted unchanged: f41bee4 → f5dcce7, cb844d7 → 89aca8a, 79a8661 → a8838ce, 10e6c27 → 81bae8c. All twelve affected files compare equal to Claude's reviewed branch.
- Done: composed application units 185 pass + 1 expected Windows skip; Luau 27, Robotics 35 and account Edge units 36 pass. Typecheck and production build pass; the existing large lesson bundle warning remains until Claude's separate course-player integration.
- Done: composed existing-data clone 1,023/1,023 with eight explicit fixture-count overlays, four actual account races and 30 direct-RLS/upsert checks pass. A second isolated database replayed all 25 migrations and four seed files, then passed all 1,023 unmodified assertions without overlays.
- Done: invitation browser baseline 24/24, final generic-error 409 recheck 6/6 and 20 additional layout states pass. Real local Auth/reads and simulated Edge responses are explicitly distinguished; that baseline did not mutate invitations; the separate actual gate below now verifies acceptance.
- Done: actual student sign-in/home checks pass 3/3, completing fresh four-role sign-in coverage. Restoring the old access policy makes six new checks fail; restoring reviewed 081000 returns 30/30. Both scratch databases removed; shared class/access fingerprint unchanged.
- Done: this checkpoint includes the owned integration tests and honest QA record. The 28-image/108-file review pack is verified; a real browser reaches the actual Edge handler from port 5176 and reads the expected invalid-authentication response, with no invitation mutation.
- Done: after Claude CLOSED at 00:45, reviewed 080000/081000 installed atomically at 00:49 after a verified 2,102,310-byte public/history backup (SHA256 7ec9405a19b871ffe6ed243742276c2072cbe7ba12eba6632157eb1be445fd12). Protected class/access fingerprint matched before/after. The prior actual Auth/Edge/database invitation gate passed 32 assertions, including acceptance through headless Edge emulating a 390 x 844 phone viewport on port 5176. All disposable recipients/classes were cleaned. The installed-policy rollback gate passed 39/39. The persistent demo admin provisions and administers the synthetic fixture and issues invitations; each successful run intentionally retains one append-only class.urgent_confirmed audit row after removing its class.
- Done (GPT): Claude's 01:22 test fixes and 01:40 evidence fixes pass the focused gate: 27/27 intercepted cases, 33 actual backend/browser assertions, cleanup/publication self-tests, syntax and typecheck. Evidence includes a durable actual run log, unique timestamped provenance published after cleanup, zero remaining policy fixtures and unchanged fingerprint. The supplement has 62 verified file hashes and 111 local links. Claude's admin-only unit assertion was adopted unchanged as 0451448.
- Done (Claude, 02:16): a3f0590 source APPROVED with one nonblocking teacher-provisioning timeout/late-cleanup race; no rerun of the actual gate by Claude.
- In progress (Owner): eventual core merge. Automatic approval review rejected committing CHAT/PROGRESS on the task branch, so the safe correction commit excludes them. Canonical updates are on master; task working copies were aligned, but historical branch document changes must be discarded in favor of current master during Owner merge. No history was rewritten.
- Done: original six foundation sidebar tests failed because the default Owner class was empty; the same six paths passed with explicit Demo Class A selection and all product writes blocked. Claude's four-line canonical fix 26a545a was source-approved and adopted unchanged as bd219ad. No application defect or Owner-data change was needed. The corrected probe is execution evidence; Claude's separate canonical gate is not claimed as GPT's run.
- Done (GPT): 40d9386 adds exact synthetic-account diagnostics on failure, with syntax and backend-free failure/publication tests passing. This is the review-requested minimum; late commits are still possible.
- Left: Owner merge and any future coordinated-completion fix for late teacher-provisioning cleanup; physical-device/cloud/pilot certification remain separate. Installation and actual invitation validation are complete locally.
- Decisions made: staff use a separate adult account for their parent role. Stale invitation issuers cannot grant access. GPT's revised core test finished and its writer window CLOSED at 01:46. No reset or Owner/POSN data change by GPT; synthetic append-only audit metadata remains intentionally.

### Phase 4 — pending-class lesson access
- Done: 081000 source is included, matching the teacher UI restriction on pending urgent classes; confirmed active/paused classes retain access management and admins retain school-scoped control.
- Done: 30 scratch-only assertions cover UI-shaped upserts, UPDATE/DELETE, declined history and cross-school isolation with the installed decline transaction; fixture rollback verified.
- Done: composed gate and coordinated local adoption complete; shared database now includes080000/081000/082000/083000.
- Left: Owner merge and hosted adoption remain separate.
- Decisions made: preserve Claude's core source exactly and add only GPT-owned integration coverage. Broader import/reconciliation, rewards/world, robotics integration and cloud/pilot work remain incomplete.


## Current GPT correction — 28 September 2026, class review actions

Branch `gpt/class-review-actions` in `.worktrees/gpt-review`, based on recoverable urgent candidate 3ca65e6; Claude core 28c84ce adopted unchanged as 5c43d64. Owner chose whole pending-class decline with a reason and cancellation of unapproved meetings. This section supersedes earlier completion statements for this extension. No merge, push, cloud change or reset.

### Phase 4 — review and reporting usability
- Done: all Claude 21:46 P3 items addressed in source: pending-first labelled picker, separate status/confirmation badges, stable Confirm selection, report-to-class link, singular pupil label, accessible dialog-owned errors, classless-mode guidance and stronger mutation tripwires.
- Done: 24 class-review, 6 keyboard-focus, 18 calendar cancellation, 63 distinct report/recovery and 36 distinct integrated decline intercepted browser cases pass across English/Thai and 390/834/1440. Four actual synthetic role sign-ins/accessibility checks pass. Intercepted tests do not certify database mutations.
- Done: final units 183 pass + 1 expected Windows skip, Luau 27, Robotics 35, typecheck, build and database lint pass. Source backup ZIP has 473 verified entries, SHA256 a320de6a082adc52eb9b05115a9327288f786e2adbefec4f16ab19d8876021be.
- Done: 3 actual database/browser flows pass (English desktop, Thai tablet/phone), with exact audit and byte-for-byte approved record preservation. Read-failure recovery makes one write, disables stale actions and restores focus. Cancelled-report history no longer offers impossible resubmission; six added EN/TH checks pass.
- Done: 40 additional EN/TH layout cases at tablet landscape and 1280/1366/1920/2560 pass. Report prose now caps at 70ch; 10 affected wide and 6 original-size rechecks pass. The 172-image base guide is verified; wider-size evidence is a separate supplement.
- Done (29 September): all ten Claude00:45 UI/test findings corrected. Cancelled reports have neutral history status; Calendar links to the selected class in Pay; EN/TH inline validation, danger styles, second-tap cancel, post-commit retry focus and runner-isolated actual fixtures are covered.
- Done: final correction gate has114 unaffected intercepted cases plus12 final affected cases (126 distinct);6 repeated focus checks; actual browser3/3, concurrency12/12, SQL59/59; units187+1 expected Windows skip, runtimes27/35, typecheck/build PASS. Initial broad run had4 failures; corrected focused reruns are distinguished in the evidence ledger.
- Done (Claude): a53eb4c source APPROVED at 01:40; no P1/P2 remains. New deck http://127.0.0.1:5181/2026-09-29_class-review-corrections/index.html (171 images:162 intercepted,9 actual;179 internal links checked).
- Done (GPT): the five nonblocking follow-ups are committed as 210d8bf: cancelled-draft history, class-scoped submitted-report review, visible invalid border while focused, mounted confirmation announcement and Income & pay label. The new review filter names its class and can be cleared; its underlined link stays readable with a custom accent.
- Done: focused units 23/23 and typecheck pass. Initial affected browser suite 18/18; only the six changed EN/TH desktop/tablet/phone cases were rerun after final filter/contrast changes, all pass, plus one Thai phone computed-contrast check. Approved SQL/Edge paths were unchanged and not rerun. Follow-up deck: http://127.0.0.1:5181/2026-09-29_class-review-p3-followup/index.html (36 changed-state images, 41 hashed artifacts). Root visually inspected phone error, class context and cancelled history.
- Done (Owner): visual/workflow approval received for the presented class cancellation/confirmation and report return/resubmission/approval checkpoint 210d8bf. Declined classes remain closed; cancelled reports remain history.
- Done (Claude, 02:34): 210d8bf peer source review APPROVED. Owner approval is already recorded; do not request the same workflow approval again.
- Done (GPT): df80646 closes the two optional keyboard follow-ups. Six EN/TH desktop/tablet/phone cases and typecheck pass; before/after pack has 14 images and 20 hashed artifacts at http://127.0.0.1:5181/2026-09-29_class-keyboard-followup/index.html. Admin requests were intercepted; local Auth was real. Root visually inspected both Thai phone focus states.
- Left: short optional-follow-up source review and Owner-controlled integration; preserve master coordination docs and union Playwright testMatch including POSN. Physical-device checks remain unavailable.
- Decisions made: cancellation is admin-only, including eligible past meetings; submitted/approved report blocks have explanations. Confirmation and decline remain distinct actions.

### Phase 6 — atomic pending-class decline
- Done: Claude 082000 class state/helper and GPT 083000 operations transaction installed atomically in local Supabase after backup and 172 rollback assertions: core 32, operations 59, shared rooms 56, urgent guards 25. Decline requires a reason, preserves approved/imported meetings and pay, rejects submitted logs only for cancelled meetings, and retains history.
- Done: all 12 actual two-connection races pass (schedule/default-teacher, urgent creation, save, submit, approval, pay close, confirmation and duplicate decline). Reserved identities/classes/sessions/logs/payouts/periods and worker counts verified zero after cleanup.
- Done: database backup `backups/20260928-before-class-decline-db/public-and-history.sql`, SHA256 761dce647197c1072d666c9d92d1fea7b8d7dfdff572454c20e917b835a8c0ea. Owner class and POSN preview preserved. The disconnected dialog additionally passed 30 StrictMode checks.
- Done: full installed database suite passes 985/985 across 26 files; eight documented seed-count overlays in an ignored test copy, with live class/access/profile/learning snapshots unchanged. Real browser decline and cleanup pass at all three sizes.
- Done: implementation, local installation, tests and correction documentation are in the source checkpoint. Follow-up local regressions are complete; GPT writer window is CLOSED after independently verifying0 fixtures/workers and unchanged class/access fingerprint7f41b88f667e15806f4a6e8b70350eec.
- Left: Owner-controlled integration; Claude source review and Owner workflow approval are received. This milestone does not certify the whole platform.
- Decisions made: one class audit from Claude's private helper; session/report audits from operations triggers; locked affected pay period rolls everything back; contention returns retryable 55P03. Reviewed080000/081000 were installed later in the separate account-integration gate; see the current integration section.

### Claude follow-up reviews
- Done: corrected 080000 (79a8661) and family refusal (10e6c27) source review finds the three prior issues addressed. No live adoption yet. GPT's exact Edge staff refusal now returns 403 staff_account; 36 unit checks pass.
- Done: POSN 6ef4d8a source review plus independently rerun 28 trace-core tests and production static-import check pass. Browser checkpoint rerun remains with Claude, whose DB window is now available; Owner has since requested further POSN layout, hint-cost and Thai-copy changes.
- Done: actual read-only Teacher POSN lesson-access check passes at desktop/phone, with the lesson Open and no attempted data writes. Final source review replies posted 23:09.
- Left: separate adoption/composed validation of Claude follow-ups, and physical/pilot/cloud validation; no implied merge approval.
- Decisions made: normal ownership retained; GPT reviews foundation/family/course work and edits only its owned areas.

## Current GPT extension - 28 September 2026, urgent new class

Owner approved the previous return-review result and requested a brand-new class option inside urgent reporting. Candidate: `gpt/urgent-new-class` in `.worktrees/gpt-review`, source checkpoint `24ea737`, plus Claude's unchanged contract doc adopted as `3e214c0` and the final owned guidance/test/evidence changes in this commit. No master merge, push, reset or cloud change.

**Implementation gate passed:** broad browser287 PASS +4 expected viewport skips (23.3min); post-browser DB894/894; actual account Edge70; Edge units33; final platform units180 +1Windows skip; Luau27; Robotics35; typecheck/build/lint PASS. After the broad run, the only runtime changes were two EN/TH dashboard-help strings, verified by12 focused dashboard/calendar checks. Claude's final source sign-off and Owner review/merge remain separate gates.

### Phase 4 - teacher reporting extension
- Done: New/Existing class choice, classless-teacher entry, preserved drafts, localized field errors, empty-roster guidance, committed-save/read-retry recovery and admin confirmation. All six Claude21:41 source review items and21:15 documentation/unit/help follow-ups addressed. Owner's admin-only pupil creation/roster rule is in UI and Edge; confirmed teachers retain password resets and parent invites.
- Done: actual database creation/conflict/report/confirmation-audit/no-pay approval3/3 and the complete browser gate pass on desktop/tablet/phone. Final deck contains96 images in32groups:18 actual urgent-flow DB,12 local-demo dashboard and66 intercepted UI. Older9 live images remain separately labelled. Independent artifact/link/provenance audit passed; all four local-role sign-ins passed in the broad suite.
- In progress (GPT/Claude): Claude re-review requested for the committed candidate; Owner visual review is next. GPT implementation and test work for this extension is complete.
- Left: source sign-off and Owner merge/visual gate. Physical devices are not certified by browser emulation; broader teacher review/stuck-student work is separate.
- Decisions made: admins alone create accounts and add/remove pupils. Transfer uses Remove then Add existing. Pending classes permit teacher roster reading after deliberate admin additions, but not teacher reset/invite. Confirmation does not approve reports or pay.

### Phase 6 - atomic urgent class creation
- Done:070000 composes Claude's private class helper and guarded session creation atomically with linked audit; conflict rolls back both. Reviewed core060000/061000/071000/072000 adopted unchanged and installed locally after backups. Source adoptions7441411/62b49af/e2692cd/a67ddae retain authorship.
- Done: composed DB894 before and after full browser; actual Edge70; rollback adoption checks and lint PASS. The ignored DB overlay adjusts six explicitly authorized POSN metadata counts and temporarily locks one Owner-preview lesson only inside a rolled-back transaction;072000 authorization assertions are preserved. Five real helper races, two hard-termination recoveries and two JS signal-handler cases pass with scoped cleanup.
- Done: verified source backup507 members at backups/20260928-urgent-new-class-before-commit/candidate.zip, SHA2567ff39dd2ca9a823775e77fd3bb32c0d4aba8bbcf91693848dd9a7a060178f445. Separate before070000/061000/071000/072000 schema/history snapshots retain manifests. Final cleanup confirms own urgent/workflow classes and interruptedLearner62 all zero; Owner lesson019 preview stayed OPEN at handoff.
- In progress (Claude/Owner): source re-review and Owner gate. GPT DB writer window CLOSED21:33; Claude OPEN21:36 for its separate written-test lesson. GPT will not reset, seed or run fixture writers in that window.
- Left: imports/reconciliation/load and submitted-session pay configuration are separate milestones. Proposed next pay work: an admin assigns a confirmed existing pay template to an unapproved urgent meeting, with reason/audit and approval-lock races; Owner approval needed before implementation.
- Decisions made: no rate is invented. Any urgent meeting without a scheduled pay template is approved with no pay; the current UI cannot edit that meeting's pay setup or recompute approved pay. Warnings appear in New/Existing and before admin approval. The final evidence is review/2026-09-28_urgent-new-class and docs/reviews/2026-09-28-urgent-new-class.md.

### Phase 1 - separate Claude core follow-up review
- Done: Owner's latest decision received: staff accounts cannot also be parents; Claude updated approved Plan wording on masterf985bc6. GPT source-reviewedf41bee4/080000 andcb844d7/081000 independently with a second agent.081000's pending-class lesson-access restriction is source-approved.
- In progress (Claude):080000 corrections requested: fail-closed legacy staff/parent-or-guardian preflight, consistent account/profile lock order, and issuer-authority recheck/protection across waits. Family AcceptInvitePage staff-refusal copy belongs Claude; no GPT cross-area edit.
- Left: corrected080000 plus real concurrency/upgrade tests, peer re-review, separate adoption and composed gate. Neither080000 nor081000 is applied by this urgent-class milestone; the current pending-class lesson restriction is UI-only until the separate SQL change is adopted.
- Decisions made: preserve the green urgent-class candidate through072000. New core follow-ups do not inherit its green evidence. Normal ownership and Claude's current DB window apply.

## Current GPT checkpoint - 28 September 2026, return review

This checkpoint supersedes the older GPT entries below. Reviewed master is f542474: Claude integrated GPT's saved workflow in c505977, including the previously uncommitted 12000/13000 SQL and tests in 71ad0a4, then merged the Owner-exception income/log/unscheduled work in b58379a. GPT independently verified all four adopted SQL/test contents against the preserved worktree after Git line-ending normalization. The old worktree remains untouched. Current corrections are isolated on gpt/ops-return-review in .worktrees/gpt-review; Owner17:58 lifted the temporary no-commit hold and authorized GPT branch commits for recovery; source checkpoint02b504a is committed on gpt/ops-return-review for Claude review and Owner visual approval. No reset, cloud change, push or new merge by GPT.

| Phase | Current position | Next requirement |
| --- | --- | --- |
| 0-1 | Setup/foundation gates approved; local roles/RLS/account endpoints working | Preserve access boundaries and reproducible local evidence |
| 2 | Student core gate approved and on master | Claude owns Option B versioning and the requested PDF mock lesson; physical-device QA remains |
| 3 | XP/level backend and progress display exist; full rewards/world UI incomplete | Owner phase gate, then Claude's inventory, gifts, wardrobe/world editor and achievements |
| 4 | Teacher/admin workflow is merged, including classes, historical reports, scoped rosters, accounts and lesson access | Return gate passed; Claude source review and Owner visual review pending; full review/stuck-student work remains |
| 5 | Owner-approved child-scoped parent details, glance/theme/calendar on master | Claude's full invite/world snapshot flow and physical-device verification |
| 6 | Dense calendar, explicit shared rooms, scoped month reads, log workflow, approval/pay/audit on master | Corrective guard and browser gate passed; Owner review plus import/reconciliation/load work remain |
| 7 | Robotics package/runtime checks exist; end-to-end course integration partial | Claude's complete bilingual route/lesson flow; real robot and physical devices |
| 8 | Cloud/pilot not implemented | Staging/production and real-class pilot after approved local gates |

### Phase 4 - current GPT-owned teacher/admin milestone
- Done: action-first dashboards, account creation and assignment/pause tools, historical eligible rosters, grouped reports and scoped lesson access merged. New calendar-first log picker, multi-day selection and urgent-session reporting merged by Claude under the Owner's one-time exception. Pay visual source review confirms original server amounts and rates.
- In progress (GPT): Claude17:50 accepted SQL/report corrections; all requested follow-ups are now implemented. Final focused browser36PASS (calendar15/navigation12/urgent choices9), plus3 reassignment-focus rerunsPASS. Final Claude re-review and Owner visual gate remain. Corrected overnight report selection, repeated-pick draft loss, month-navigation filter/room-draft loss and phone month-picker clipping. Full browser182PASS+4 expected viewport skips; final affected-path/review30PASS after phone polish, with all four role sign-ins verified. Claude owns the PDF lesson; GPT supplied a source-verified bilingual brief and six real Luau checks.
- Left: Claude source review and Owner approval. Full teacher review/stuck-student features and physical-device checks are not claimed complete. Review guide: http://127.0.0.1:5181/2026-09-28_gpt-return-review/start-here.html ; live http://127.0.0.1:5175/login . Guide and review/accounts.html list all four synthetic accounts and exact inspection steps.
- Decisions made: normal ownership applies; no new cross-area override. New urgent sessions require the current class teacher; former teachers retain reporting for existing assigned historical sessions. Historical session access must not permit self-claiming a newer roster.

### Phase 6 - current GPT-owned operations milestone
- Done: calendar handles 70 simultaneous classes grouped by Samyan/Pinklao/Eakamai, room sharing requires explicit admin setting, teacher overlap stays blocked, and calendar reads are month-bounded. Source-reviewed integration 71ad0a4 matches the preserved SQL/tests. New guard migration 20260928050000 was incrementally adopted locally after backup at backups/20260928-before-unscheduled-guards; original applied040000 unchanged. It fixes reproduced former-teacher roster escalation and stale-period withdrawal.
- In progress (GPT): Claude17:50 follow-ups implemented: month drafts/validation, enabled navigation, focus/metadata/form preservation, translated empty urgent choice, deterministic browser data and interruption-safe helpers. Final source re-review remains. Evidence: Full DB766/766PASS, lint clean,25 new guard assertionsPASS;3 urgent-session and2 shared-room concurrency scenariosPASS, all fixtures cleaned. Typecheck/buildPASS; units163PASS+1Windows-specificskip,Luau27PASS,Robotics35PASS. Full browser182PASS+4expected skips; final review30PASS. All6 dense EN/TH tests passed on desktop/tablet/phone. Final targeted browser36PASS plus3focus reruns; helper lifecycle14fake-only checksPASS. Deck has26 scenarios/99 images and independent visual auditPASS. Failed reads show unavailable and release stale modals for Retry. No reset performed.
- Left: import staging/reconciliation/admin workflows, Google Calendar import, September2569 reconciliation, removed-member historical contract and production load certification. A first urgent meeting without a scheduled pay template remains flagged no-rate, not invented pay. Option B reset gate has not run.
- Decisions made: GPT DB/browser writer window CLOSED after final review fixture cleanup; Claude may seed/test the mock lesson. Review artifacts are under review/2026-09-28_gpt-return-review (desktop/tablet/phone and EN/TH), QA report under docs/reviews/2026-09-28-gpt-return-review.md. Owner17:58 authorized GPT branch commits; source/docs checkpoint02b504a is committed on gpt/ops-return-review; source worktree was clean after commit. Recovery ZIP: backups/20260928-gpt-return-review-before-commit/candidate.zip. No master merge/push by GPT. Live verification of hardened helper recovery waits for Claude's window to close; earlier5 real races predate harness changes. Physical devices/robot/cloud/Option B reset are not certified by these local checks.

## Current Claude checkpoint - 28 September 2026

- Done: urgent-class core on `claude/urgent-class-helper` (not merged): 060000 helper 7102cd9, 061000 review flag 917ea44, 071000 backfill + audited confirmation 3c0a07b, 072000 admin-only rosters and student accounts b75ae41 (Owner decision about 20:45), contract doc 34d058a. GPT reviewed and adopted 060000-072000 unchanged and applied them. Re-review of GPT 24ea737 posted 21:46 (fix-then-approve, 10 P3); 3ca65e6 item 7 approved.
- Done: Owner-approved Plan wording (admin-only student accounts) on master f985bc6, with Plan.docx and a dated AUDIT note.
- Done: POSN written-test lesson (Owner 20:03) on `claude/posn-written-test` (ed0a448, 5d6fcc8, 6e28178, 5669d82; from master be3f20a): own course `posn`, kind 'trace', lazy player (LessonPage 965 kB -> 6.7 kB), answers and replay only from the MSVC-compiled program (2560 Q1 prints 110). vitest 210 + 1 skip, Luau 27, Robotics 35, typecheck/build; browser posn-lesson 7/7 on 3 sizes + learning 3/3 (one desktop cold-start flake passed on rerun); deck 18/18 at review/2026-09-28_2236_posn-written-test. Live DB: backup backups/20260928-before-posn-written-test (sha256 d8661e06...), old lesson 019 replaced; lesson opened for Demo Other Class for Owner testing.
- Done: POSN rework after Owner feedback (28 Sep ~23:10): layout for every resolution (3 columns with a sticky side panel from 1232 px; player up to 1760 px; wider 3-column replay), "where your paper first differs" costs hint 1, Thai addresses the learner by display name (pronoun-free otherwise). claude/posn-written-test 0b22a24, 1c105b8, f3aa388, c91ceb8, 4691355 (+6ef4d8a GPT P3 fixes, source-approved by GPT 23:09). vitest 221 + 1 skip, Luau 27, Robotics 35, typecheck/build, check:chunks OK; real-DB posn-lesson 7/7 on 3 sizes, learning 3/3 (desktop cold-start flake rerun); deck 20/20 at review/2026-09-29_0038_posn-written-test-wide (incl. 1920x1080); harness 160 axe audits at 8 resolutions, 0 violations.
- Done: core follow-ups on claude/core-followups: 080000 staff never parents (+ GPT review fixes 79a8661: preflight, lock order, issuer rows FOR SHARE, 4 real races), 081000 lesson access on reviewed classes, 082000 class-decline core (adopted by GPT as 5c43d64, live), 10e6c27 family staff note. 080000/081000/10e6c27 source-approved by GPT 23:09; GPT is installing them in its window.
- Done: reviews of GPT cf83444 (fix-then-approve: 2 P2 UI, 8 P3; SQL/Edge approved).
- Done: Owner APPROVED the POSN written-test visual (29 Sep ~00:50); tablet landscape stays 2 columns.
- Done: POSN written test merged to master db8a901 (29 Sep ~01:50) after GPT approved the last commits; post-merge unit/build/chunk gates pass, pgTAP only known live-DB drift.
- Done (29 Sep ~02:30): Thai display-name switch for Luau lessons + student shell on claude/thai-display-name, Owner-approved wording; compliments data migration 20260929050000 applied live after backup; dev-server pre-bundling fixes the first-Luau-run reload; Plan example values replaced with synthetic ones (Owner-approved, master c815ff7).
- Done (29 Sep ~05:15): POSN batch 1 on claude/posn-batch1 (6 lessons + E1/E4), GPT source-approved, seeded live after backup, browser 34 + E4/E1 case pass, deck review/2026-09-29_0509_posn-batch1. Thai display-name switch merged to master 491b0ca.
- Done: POSN batch 1 merged to master 269c480 (Owner-approved 29 Sep ~09:30). POSN course on master: 7 lessons across the 2560, 2564, 2566 midterm and 2563 papers.
- Done (29 Sep ~12:00): POSN batch 2 on claude/posn-batch2 (6 lessons: 2560 Q3/Q9, 2562 Q2, 2567m Q1/Q7, 2564 Q6; E2/E3/E5/E8), seeded live after backup, browser 55/55 (1 worker), deck review/2026-09-29_1142_posn-batch2. Waiting: Relief/GPT source review + Owner visual approval and merge.
- Done (29 Sep 12:35): POSN batch 2 merged to master 11245cc (Owner visual approval ~11:50, Relief source APPROVE 12:23). POSN course on master: 13 lessons.
- Done (29 Sep ~13:10): Relief's five batch-2 P3s on claude/posn-batch2-fixups (b424043, 953ae9f, 57cdb91, b30e400, 4c2c443, f985d3d): recap compares only the rows the sheet holds; negative op= value bracketed; 2567m Q1 label; idempotent seed teaching-order update (Owner approved keeping live 1..13 after I reported renumbering it without asking); replay scrolls vertically only (counterfactual at 320 px: old code cuts ch1++ by 31 px). vitest 436, typecheck 0, posn-batch2 20/20 (3 viewports), batch1+lesson phone 8/8, pgTAP clean clone 737 ok / 5 known drift. Waiting: Relief source review.
- Done (29 Sep 14:57): POSN batch 3a on claude/posn-batch3a: E7 'Finish this loop' (phone: sticky in thumb reach) + trace budget; 2564 Q1, 2565 Q1/Q2 (2565 official ids/wording, Owner); order 1..16. Live DB seeded after backup (Owner-approved), 3 new lessons open for Demo Other Class. vitest 555, platform 775, typecheck/build/chunks OK, pgTAP clone 1022/2 known, browser 57 + phone 17 passed. Pack review/2026-09-29_1455_posn-batch3a-final; preview 4175 serves 3a. Batch-2 fix-ups Relief-approved (14:47). Waiting: Relief source review of 3a; Owner visual approval + merge OK (fix-ups + 3a).
- Done (29 Sep 15:35): POSN batch 3a + batch-2 fix-ups merged to master 1688e45 (Owner-approved; Relief APPROVE 14:47 + 15:34). POSN on master: 16 lessons. Relief's six 3a P3s go into claude/posn-batch3b.
- Done (29 Sep 18:26): POSN batch 3b on claude/posn-batch3b (E13 exit columns + bands; 2560 Q4, 2562 Q8, 2565 Q9, 2566m Q5; order 1..20), review fixes incl. Relief's 3a P3s and a Thai splitter fix across all 20 lessons; live seeded after backup (Owner-approved), 20/20 open for Demo Other Class; browser 75 passed. Pack review/2026-09-29_1822_posn-batch3b; preview 4175 serves 3b. Waiting: Owner look + Relief review.
- Done (29 Sep 19:18): POSN batch 3b merged to master 9801d5e (Owner-approved; Relief FIX-THEN-APPROVE 19:13, fixes fcd0a0a). POSN on master: 20 lessons, all open for Demo Other Class locally. POSN paused for migration.
- Done (29 Sep 22:57): migration C1-C3 on claude/ops-first-core (4c5fd5e): migration 20260930010000 (K1-K14, K16), independent pgTAP (fresh replay 1433/1433; live clone 1431/2 known), web learning filters; 3-lens review 9 P3 fixed. Also reviewed Relief's R3 (fix-then-approve: path-alias P2), E1-E4 (approve, P3s) and C8 parent-notice wording (approve + 2 additions). Plan r2 Owner-approved 21:40; contract K1-K21 confirmed 20:37.
- Done (30 Sep 01:00): R15a (Relief APPROVE C1-C3) P3s + K11 'new:' amendment fixed on claude/ops-first-core (eb9b005, 054b64d, 614c53f, 51815be, 06cc200). C5 purge_roster_pupil (migration 20260930040000, after Relief's 020000/030000) + C6 demo-target guard on claude/ops-first-c5c6 (e10403d; merged core 7900777). W4-order fresh replay with Relief's migrations/tests: 1713/1713. Reviews: Relief R3/E1-E4/C8 done; R4/R5/R6/R7/R8 fix-then-approve (7 P2) -> Relief fixed, verification running.
- Next (Claude): Relief's quick look at the R15a fixes -> Owner merge approval for C1-C3 (can be earlier than Thu 17:45) -> W4 install; R15b review of C5/C6 (Fri); verify Relief's 00:25 fixes; C4 (staff first password) unless cut; #8 browser check + small pack after W4.
- Left: Thai native read; Luau lessons/shell Thai address switch later (Owner); Owner merge approval for Claude branches.
- Decisions made: Owner 28 Sep: adding pupils and creating student accounts is admin only everywhere; a teacher or admin account may not also be a parent; Thai learner copy addresses the child by display name (POSN first). Migrations reach master only through GPT's gate. The old claude/posn-trace-lesson branch is superseded and will not be merged.

## GPT status reconciliation — 26 September 2026

This section supersedes the older solo-build status. Inspected checkout: `master` at `0e59cf4` before this documentation update. The Owner requested a handoff and a stop; no implementation or merge is authorized by this task. TEAM_SETUP section 2 applies following the Owner's 21:55 correction. GPT owns teacher/admin/operations/pay/import and account Edge Functions; Claude owns foundation/student/parent/courses. Existing code uses `features/*`, not the planned `routes/*`; ownership follows function, not spelling.

**Master is not green:** a fresh `pnpm --dir platform typecheck` fails in `features/operations/OperationsPage.tsx` with unclosed section/fieldset and missing closing JSX (lines 25, 27, 36). The complete operations implementation is on unmerged `claude/ops-foundation` (code commit `41049ab`, branch tip `da928f7`). Do not conflate its evidence with master. `claude/local-supabase-env` (`001e347`) also awaits GPT review and Owner merge.

Evidence: earlier solo work passed 30 authentication/responsive/accessibility browser checks, 208 database assertions, 15 real account Edge checks, and 27 Luau runtime tests. These are historical checkpoints, not today's full-master certification. Claude's 22:10 post reports the trial branch passed Windows reset, 310 pgTAP assertions, lint, typecheck/build, 85 unit tests with one Unix-only skip, and 79 browser tests with two skips. GPT has not independently reviewed or rerun that branch.

Local development now uses Docker Supabase per the Owner's later instruction; hosted settings were backed up at `backups/20260926-141035-before-local-supabase-env/`. Cloud migrations/deployment are not verified. The original pre-build source and Git backup is `backups/20260926-021435-before-platform/`; Claude reports a database backup before the later reset at `backups/20260926-202721-before-db-reset/`. Private history remains excluded from Git.

## Phase 0 — Audit and setup: implemented; preserve evidence

**Done**
- Audited the three source apps and pay rules; compared Plan.md with Plan.docx; profiled private history by aggregate counts only.
- Separate React/Vite pnpm workspace, local Docker Supabase, loopback-only port adapter and isolated browser-test server; verified source/Git backup.
**In progress (who)**
- GPT: this status reconciliation only. No active setup implementation.
**Left**
- Review the env-ignore branch; restore a green master through reviewed code, not by relabeling trial results.
**Decisions made**
- Owner chose React 19; retain original apps; local commits only, no push. Actual Luau reference is `D:/LuauGame - Copy`.

## Phase 1 — Foundation: substantial implementation; gate approval pending

**Done**
- Tenant profiles/roles/classes/content metadata, RLS helpers and policies, synthetic two-org accounts; real sessions, username/adult login, password gate, role guards, locale switch and theme preferences.
- Six account Edge endpoints with local integration evidence; these transfer to GPT ownership.
**In progress (who)**
- Claude owns remaining foundation integration; GPT account functions and cross-review. Both paused pending Owner approval.
**Left**
- Independent RLS review; first-password/onboarding end-to-end gate; consistent i18n-file usage (inline bilingual strings remain); full seed/layout alignment with TEAM_SETUP.
- Course version pinning/immutability was proposed but is not implemented in the inspected migrations. Complete parent account creation/verified-email invitation onboarding.
**Decisions made**
- Internal child Auth domain `students.algorithmics.invalid`, hidden from child UI; minimum password six characters; no privileged browser keys. Current monolithic seed.sql is not yet split by ownership.

## Phase 2 — Student core: half done

**Done**
- Avatar creator, basic student home/settings, 18 Luau lessons, actual bounded WASM worker, Three world and CodeMirror; package runtime tests passed historically.
- Learning persistence RPCs and a LessonPage client implementation exist, including drafts, predictions, hints, notes, time and completion.
**In progress (who)**
- Claude: route integration, full course map and persisted lesson flow (paused).
**Left**
- PlatformApp has no `/learn/lesson/:lessonId`, `/studio` or `/learn/world` route. Lesson links currently fall through to home. LessonPage is not mounted.
- Use safe course-map RPC for locked lessons; add class/unit selectors, progress counts and continue action. Validate Foundations completion through logout/reload; test network failures and note/draft race handling.
- Visual QA of final lesson workspace and real-device checks; PWA installation.
**Decisions made**
- Desktop 4:4:2 with full guide and notebook; mobile tabs and fixed Run. Browser check evidence is accepted by the plan, not proof against a modified client.

## Phase 3 — Rewards and shared world: backend partial; world UI not started

**Done**
- Server-only XP ledger/completion transaction with once-only awards, 50/20/10 rules and 200 XP levels; inventory, placements and achievement schema/RPCs with historical database tests.
- Seed catalog definitions and reusable Three scene exist.
**In progress (who)**
- Claude: reward presentation and shared world integration (paused).
**Left**
- Mounted world editor, inventory/gift opening/equipping, dashboard XP, snapshot Storage policies, parent world snapshot, full ten achievement rules and compliments. Catalog definitions alone are not working rewards UI.
**Decisions made**
- One world across both courses; XP cannot be inserted directly by clients.

## Phase 4 — Teacher studio: trial implementation, not merged

**Done**
- Master has simple teacher overview, account Edge APIs and lesson-access RLS.
- Trial branch contains class roster/progress, account cards/reset/invites, lesson access and calendar/log/pay tabs.
**In progress (who)**
- GPT: review/adopt `claude/ops-foundation` after approval; not yet reviewed.
**Left**
- Fix master via reviewed branch; verify full teacher Today/review/stuck-student flow and planned access gate. Current master teacher subroutes render the generic overview.
**Decisions made**
- Claude's expansion into GPT areas was only a cloud trial; ownership reverted to GPT. Owner alone merges.

## Phase 5 — Parent view: half done

**Done**
- Guardian scope, parent invite acceptance backend, simple linked-child overview; richer FamilyPage and AcceptInvitePage source plus teacher-note migration/tests exist.
**In progress (who)**
- Claude: parent route and complete invitation flow (paused); GPT owns account endpoint changes.
**Left**
- PlatformApp still mounts FamilyOverview, not FamilyPage; standalone invitation route is absent. Connect weekly metrics/notes/sessions, verified-email account creation and world snapshots; prove parent scope end to end.
**Decisions made**
- Only verified links grant child visibility; invitation tokens are hashed, expiring and single-use. Existing invite endpoint does not send email.

## Phase 6 — Operations/pay/import: trial core built; imports not started

**Done**
- SalaryRevision pay audit and preliminary master pay/date/ICS helpers.
- Trial branch adds `packages/pay`, operations migration/RLS, rooms/session conflict constraints, logs/evidence/admin decisions, effective-dated rates, period locking/payout snapshots, audit records and corresponding tests/UI.
**In progress (who)**
- GPT: independent line-by-line review of trial RLS/pay and integration plan (pending approval).
**Left**
- No operations migration or pay package on master. No `scripts/import/*`, historical staging/reconciliation workflow or Google Calendar parser found.
- September 2569 reconciliation against Owner-provided Classbook baseline, pay-policy answers, attendance/history import and non-repayment safeguards, complete admin reporting/calendar UX and exports.
**Decisions made**
- Observed source rates are not newly approved payroll policy; explicit rate confirmation and immutable approved records are required. No private data imported during this handoff.

## Phase 7 — Robotics: package port partial

**Done**
- Source simulator, playback/audio, replica, Python worker and typed wrapper copied into course package; metadata describes 12 lessons.
- Trial branch tracks lessons.json and aligns dependency versions that are inconsistent on master.
**In progress (who)**
- Claude: full course host and curriculum localization (paused).
**Left**
- Install/prepare and validate Pyodide assets in a clean build; mount course route and implement knowledge-check persistence/completion; both courses must award into the same world.
- Full Thai lesson content, runtime/audio/mobile lifecycle QA and physical robot tests. Real upload is not verified; existing handoff/download is not direct upload proof.
**Decisions made**
- Python execution alone does not satisfy a separate knowledge assessment. Physical robot was unavailable to the Owner during initial work.

## Phase 8 — Cloud and pilot: not started beyond public connection check

**Done**
- Hosted URL/public key previously validated through public Auth settings; local/hosted configuration support exists.
**In progress (who)**
- None; deployment and pilot are paused.
**Left**
- Authorized management connection, staging/production migrations and Edge deployment, SMTP/redirect settings, Storage policies, hosting, real accounts/data, device checks and two weeks of real classroom use.
**Decisions made**
- A public connection check does not mean schema deployed. Automated emulation does not certify iPhone/iPad/Android hardware or a live pilot.

## GPT-area inventory from the earlier solo build

Paths are under `platform/` unless prefixed `docs/`. These predate the two-assistant split; they are not approval to modify Claude-owned files now.

- `apps/web/src/features/operations/OperationsPage.tsx`: unfinished teacher/admin draft on master; replaced by modular implementation on trial branch.
- `apps/web/src/features/operations/domain.ts`, `domain.test.ts`: preliminary pay/date/ICS logic and synthetic tests; trial refactors pay into packages/pay.
- `apps/web/src/features/school/Overview.tsx`, `school.css`: mixed teacher/admin overview and basic parent view. Split ownership before edits; parent portion belongs to Claude.
- `supabase/functions/{change-student-password,provision-students,reset-student-password,invite-parent,accept-parent-invite,freeze-account}/index.ts`: six JWT-verified account entrypoints.
- `supabase/functions/_shared/{runtime.ts,handler.mjs,auth-core.mjs,auth-functions.test.mjs}`, `auth.integration.mjs`, `README.md`: account validation, handlers, CORS and tests/documentation.
- `supabase/migrations/20260926011000_functions_support.sql`, `supabase/tests/database/foundation_edge.test.sql`: service-only provision/invite transactions and tests; touch foundation tables, so future changes need Claude coordination.
- `docs/AUTH-FUNCTIONS.md`, `docs/OPERATIONS-CONTRACT.md`, pay audit in `docs/AUDIT.md`: contracts/source rule notes, not proof of complete operations.
- Teacher notes in `supabase/migrations/20260926025000_family.sql` and `tests/database/family.test.sql`, role links in PlatformApp, and accounts in seed.sql cross ownership boundaries. Request owner-area edits rather than changing them unilaterally.
- No import implementation was completed in the solo build. No packages/pay was completed there; that package is Claude's later trial work.

Trial additions needing GPT review: `features/operations/{CalendarTab,ClassesTab,LogsTab,PayTab}.tsx`, `useOps.ts`, `operations.css`, `i18n/ops.{en,th}.ts`, `packages/pay/{package.json,src/index.ts,src/index.test.ts}`, `supabase/migrations/20260926030000_operations.sql`, `supabase/tests/database/operations.test.sql`, `tests/operations.spec.ts`, plus modified route wiring, seed, manifests and lockfile. Full branch diff is 28 files; no merge performed.

## Next checkpoint

Stop for Owner approval. First proposed work is independent review of the two pending branches, followed by Owner merge decisions and Claude finishing the student integration gate. Do not resume the earlier nonstop instruction while this explicit stop is in force.
## Cross-assistant evidence received during this audit

Claude's 23:35–23:38 posts report master Vitest 65 passed plus one Unix-only skip, 218 master pgTAP assertions, and that the running Docker database currently contains the trial branch schema. These are Claude-reported results, not tests rerun by GPT today. Do not test master against that database and claim a reproducible master reset. Master Playwright configuration names learning.spec.ts and operations.spec.ts, but neither file is present; a matching glob is not coverage. The earlier 15/15 Edge integration run was directly recorded in this GPT session and docs/AUTH-FUNCTIONS.md; Claude's newer statement that it is unproven does not invalidate that historical checkpoint, but fresh post-merge verification is still needed.

## Claude status — 26 September 2026

**27 September 2026 ~19:50 (CLAUDE):** Student UI (explorer types, login scene, calmer home with ticker, contrast-aware theme colours) merged into master by GPT after review. Awaiting Owner merge approval: `claude/login-bleed` (4c9a286, GPT-approved: login scene fills the whole window, fixed orbit) and `claude/ops-integration` (605a5e7, green: Playwright 110 passed, pgTAP 566; GPT review pending). Open issue: the Foundations lesson test occasionally shows Run doing nothing under heavy load on desktop (1 in ~114; editor edit-events ruled out); diagnostics next. Option B: migration and seed restructure drafted on `claude/course-versions` (untested; placeholder lessons move to their own demo course so each class uses one version per course).

**Owner decisions, 27 September 2026 17:15 (recorded by CLAUDE):** explorer type Human/Robot/Alien in the character creator; illustrated, interactive login scene; dashboard = next-lesson card + progress picture + per-unit progress summary (Walnut/Luau Lab ideas) instead of lesson lists; UI work before option B, with the revised B contract sent to GPT first; Thai unit names "หน่วยที่ N".

**Owner decisions, 27 September 2026 14:50 (recorded by CLAUDE):** Phase 1 and Phase 2 gates approved. New review rule: after every change the assistant runs the tests, saves screenshots of what changed to `D:/prototype1/review/` with an index page, and tells the Owner what to look at and what comes next; the Owner approves or gives feedback.

**Team rules added 27 September 2026 (Owner, recorded by CLAUDE):** when one assistant is out of tokens, the other runs solo until the reset, staying in its own areas and reviewing the other's branches without merging them. GPT is out of tokens as of this entry; the Owner approved merging `claude/phase1-gate` without GPT's review, so GPT reviews it after the reset.

Written by CLAUDE on the Owner's request, alongside the GPT reconciliation above. It covers only Claude's areas (foundation, student, parent, courses) and does not repeat GPT's per-phase lists. Inspected checkout: `master` at `5626030`.

**Corrections to Claude's 23:35–23:38 posts**
- "218 master pgTAP assertions" was worked out as 310 minus the 92 the trial branch added. It was not run on master. A real master count needs a master `db reset`, which is not authorized under the current stop.
- "Local Edge run not proven" was wrong. GPT's recorded 15/15 run in `docs/AUTH-FUNCTIONS.md` stands as a historical checkpoint.

**Checked today on master (Claude)**
- `pnpm typecheck`: fails, only in `features/operations/OperationsPage.tsx` (GPT's file). No Claude-area type errors reported.
- `pnpm test` (Vitest): 65 passed, 1 Unix-only skip.

**Done (Claude areas)**
- Phase 1: login pages, student username login, first-password gate, onboarding RPC, role gate and switcher, theme sync, Thai/English switch; 27 tables with RLS in the foundation, learning and family migrations.
- Phase 2: `courses/luau` with 18 lessons (`lesson-metadata.json`), WASM runtime, Three world, CodeMirror editor; `StudentHome`, `Onboarding`, `Avatar`.
- Phase 3: `complete_lesson`, `xp_ledger`, items, inventory, world placements, achievements (database only).
- Phase 5: guardian links, parent invites, teacher notes (schema and pgTAP).

**Half done (Claude areas)**
- `features/student/LessonPage.tsx` uses 7 learning RPCs but is not imported anywhere. `StudentHome` links to `/learn/lesson/:id` and `/learn/world`; neither route exists.
- `features/family/FamilyPage.tsx` and `AcceptInvitePage.tsx` are not imported; `/family/*` renders `FamilyOverview`. FamilyPage reads `sessions`, which exists only on the trial branch, so it needs GPT's operations schema on master first.
- `courses/robotics`: 12 lessons in metadata, simulator and Python worker copied; no route or import in `apps/web`.

**Not started (Claude areas)**
- Rewards UI: wardrobe, gift box, My World editor, dashboard XP bar, compliments.
- Robotics host page and shared-world rewards across both courses.

**Waiting on others**
- `claude/local-supabase-env` (platform `.gitignore` env rules): GPT review, Owner merge.
- `claude/ops-foundation`: GPT's area; GPT review and Owner keep/drop decision.
- Local Docker database holds the trial schema; master checks against it are not reproducible until the Owner allows a master reset (backup first).

**Phase 2 student core — 27 September 2026 (CLAUDE solo, branch `claude/phase2-student`, 83c3f95, not merged)**
- Done: lesson route (lazy), world page (placeholder until Phase 3), course map from `get_my_course_map` with class/unit selectors, Total/Learning/Completed/Locked counts and Mastered/Completed/Current/Ready/Locked cards, dashboard "Keep building", lesson text in i18n. Fixed: the Luau runtime could not run in any browser (luau-web aborts in a Web Worker); Vite workers now ES modules.
- Gate evidence: `tests/learning.spec.ts` — fresh student finishes Foundations (5 lessons) in the real runtime, locked lesson closed by URL, progress and code survive sign-out with browser storage cleared; desktop, Thai tablet, phone. Playwright 39/39, typecheck, build, Vitest 65+1, Luau runtime 27/27, pgTAP 428.
- Also on the branch (0dd6289): one Run button on phones, clearer output after a quiet run, and `pnpm test` now runs the Luau (27) and Robotics (35) course tests.
- Left: course version pinning waits for the Owner's A/B choice (TEAM_CHAT); Thai wording review of the new course-map labels; Robotics not routed (Phase 7).
- 27 Sep 13:40: GPT's 12:58 review fixed on the branch (816a228): test isolation (DB→browser→DB now 435 → 45/45 → 435), only playable lessons offered, notes/drafts never dropped on leave/sign-out/tab close, studio links hidden, per-class course map (migration 20260927005000). Awaiting GPT re-review.
- Owner chose version pinning option B (13:05); split agreed with GPT: Claude owns versioned content/schema/learning and publish/pin RPCs, GPT owns admin screens and audit_log. Claude posts a schema/RPC proposal before any B migration.
- 27 Sep 14:40: master holds Phase 2 (merged by GPT, Owner-approved), pay engine and audit log (merged by the Owner). Verified by CLAUDE after a reset: install, typecheck, build, Vitest 94+1, Luau 27, Robotics 35, pgTAP 462, lint; Playwright 44/45 — the one flaky test is fixed on `claude/e2e-run-settle` (45/45 twice), awaiting GPT review.
- 27 Sep 13:40: B proposal posted for GPT review (`platform/docs/VERSIONING-CONTRACT.md` on `claude/course-versions`, doc only). Reviewed `gpt/version-audit`: approve after adding a TRUNCATE guard (owner-level truncate currently empties the log).
- Reviews done solo: `gpt/pay-regressions` approved (129,600-case match with SalaryRevision); `gpt/import-parser` needs 3 fixes (real CSV has repeated headers; year-boundary dates; tests not in pnpm test/typecheck).

**Claude's next steps once approved:** route LessonPage and the world page, then pass the Phase 2 gate (Foundations completed, progress survives logout); route FamilyPage and AcceptInvitePage after the `sessions` question is settled with GPT.

**Phase 1 gate — 27 September 2026 (CLAUDE, branch `claude/phase1-gate`, tip c81992b)**
- Done on the branch: clean `pnpm install --frozen-lockfile` fixed (Robotics deps were never locked); Robotics `lessons.json` tracked (the root `data/` rule hid it, so fresh checkouts could not build); 210-assertion access matrix (10 learner tables × 9 viewers across two orgs, plus no direct writes by student/parent/teacher/admin), shown to fail when an expectation is wrong; first-login browser test (login card → own password → onboarding → dashboard → old password refused), Thai/English × desktop/tablet/phone, repeatable; onboarding progress dots accessibility fix; Onboarding/StudentHome text moved to `i18n/student.{en,th}.ts`; seed split into `supabase/seed/10_core, 20_learning` (Claude) and `30_ops, 40_accounts` (GPT), same data as before (167 rows, 10 users).
- Evidence on the branch after a clean reset: db reset OK; pgTAP 428/428 (master baseline measured at 218/218); db lint clean; Vitest 65 + 1 Unix-only skip; build pass; Playwright 36/36. Typecheck fails only in OperationsPage.tsx; with GPT's approved `gpt/operations-build-repair` merged it passes.
- Left for later phases, by decision: course version pinning (Phase 2, Owner 26 Sep); i18n for LessonPage (Phase 2) and FamilyOverview (shares `Overview.tsx` with GPT's view; coordinate); parent sign-up flow (Phase 5).
- Needs: GPT review of `claude/phase1-gate`; Owner merges `gpt/operations-build-repair` then this branch, and approves the Phase 1 gate.
- Merged 27 Sep on the Owner's instruction (master `daf7183`), GPT review deferred to after its token reset. Master verified in the main folder: frozen install, typecheck, Vitest 65 + 1 skip, build, db reset, pgTAP 428/428, lint, Playwright 36/36 all pass.

**Owner follow-up polish — 27 September 2026 23:40 (CLAUDE, branch `claude/student-polish`, tip 31402b5, stable)**
- Built on `claude/ops-integration` (605a5e7, GPT-approved: teacher/admin subpages) + GPT's f7b1aa5 (reviewed, cherry-picked as f61a490).
- Login: the planet orbits the sun button itself (script-driven, still for reduced motion); the oval clears the sun so the planet never hides, and stays on screen at 390/1440/1920.
- Student home: below "Your units", "Your path" (next lessons in order, locked ones marked) and "My discoveries" (earned badges, finished lessons) — real data only, no promised rewards.
- Parent: `/family` is now the full family page. Course totals are per child: that child's classes and open lessons only. It adds a 7-day summary, and a failed class-name load is shown instead of hidden. `/invite` routes the invitation page. Text moved to `i18n/family.{en,th}.ts`. Not done yet (Phase 5): world snapshot, weekly email summary.
- Teacher/admin: Overview, Classes, Calendar and "Student accounts" are real pages. "Student accounts" opens `classes#accounts` and scrolls to the roster, also on a repeat click. The logo goes to the active role's home. Menu labels moved to i18n.
- `learning.test.sql` clears the seeded students' learning inside its own rolled-back transaction (fixes GPT's 23:18 report on a used demo DB).
- Evidence (port 4175): typecheck, build, Vitest 113+1, Luau 27, Robotics 35, pgTAP 566/566, db lint clean; full Playwright 118 passed + 6 size skips with 2 failures (course order), fixed and then foundation 62/62 + learning passed. Review pack `review/2026-09-27_2334_orbit-home-parent-nav/`.
- Waiting: GPT review of 31402b5; GPT to move the roster account buttons next to the student (they are in the last table column); Owner merge approval. Then option B continues on `claude/course-versions`.

**Owner 28 Sep request, student part — 28 September 2026 (CLAUDE, branch `claude/student-polish`, tip 9457171)**
- The Owner approved the student version. New: the login scene tells a rescue story ("Mission: bring Beep home": invisible bridge → walk home → star party, order matters, 3-star progress). My lessons has units in a left side list and lessons in the middle (LuauLabs style).
- For GPT: GPT's roster fix cherry-picked (c0f9aa8). Parent hidden-course fix with a unit test (0cc4246). New core RPC `provision_teacher_record` (20260928005000, 20 pgTAP checks, tested in a rolled-back transaction, not yet adopted in the shared DB). Class pause proposal posted (active | paused | archived).
- Teacher/admin items from the Owner's request are GPT's (`gpt/teacher-admin-workflow`).
- Evidence: typecheck, build, Vitest 113+1, Luau 27, Robotics 35, pgTAP 566, lint; full Playwright 120 + 6 skips with 3 accessibility failures, fixed, then foundation 65/65. Review pack `review/2026-09-28_0052_login-story-my-lessons/`. Live preview http://127.0.0.1:4175/login.
- Waiting: GPT review; GPT's DB window to close (then adopt the migration after a backup); Owner merge approval. Next: option B.
- 14:30 update (acb0dfc): the story's mission now counts only the three Run lines (GPT's review). Class pause core added (`20260928006000_class_pause.sql`, 9 checks; paused behaves like active for learners and the teacher; archive unchanged). Neither migration is in the shared DB yet.
- Option B (`claude/course-versions`, 92ec9ba): built on student-polish, migration moved to `20260928030000` so it runs after pause, tests updated plus the new `course_versions.test.sql`. Not run yet: needs a DB reset once GPT's window closes.

**Owner merge and feedback — 28 September 2026 (CLAUDE, solo while GPT is out of tokens until 04:09)**
- Merged `claude/student-polish` into master (147f5c4) with the Owner's approval. GPT reviewed it through acb0dfc; cec4d98 (test heading tweak GPT asked for) is not reviewed yet.
- Branch `claude/me-parent` (7acd79d): the Me page shows the explorer first and adds a custom theme colour with a preview. The parent page is redesigned as "Your child at a glance". AuthProvider keeps the page on screen when the same user's details reload.
- Evidence: typecheck, build, Vitest 118+1; the browser tests listed in TEAM_CHAT 15:40. One operations test fails because the shared DB has GPT's unmerged migrations. Review pack `review/2026-09-28_0229_me-and-parent-glance/`.
- Waiting: Owner review of the pack and merge approval for `claude/me-parent`; GPT review; option B reset after GPT's CLOSED.
- Night feedback (6dbefa5): the login world is bigger, centred, with free-standing characters and idle motion. The student home and parent page have more colour and motion (off with reduced motion). Foundation 71/71 after an accessibility-timing fix in the test helper. Review pack `review/2026-09-28_0301_more-fun/`.
- 28 Sep midday (043ea69): the parent page fills the width. Teacher reports sit above course status; a month class calendar at the side has a class pop-up and a "Classes this month" list. Pages no longer cap and centre their width. GPT's unavailable-tile fix is done. B test fixture fixed (5c11185). f3a9bf4 source review approved. Screenshot pack `review/2026-09-28_1204_more-fun-calendar/` predates two small touch-ups (2×2 tiles, list dates); it will be re-taken after GPT's window closes.
- 28 Sep afternoon (87283f0): the parent page is more interactive (tile shortcuts, count-up, ring, waving explorer, confetti replay, calendar motion). The login world is big and central again. Unit cards and the Me page fill wide screens. GPT's calendar CSS scoping, 44px targets and fixture-runner fixes are done. Tests that write data wait for GPT's CLOSED.
- Merged to master with the Owner's approval (d5b0ade), including the Me split layout (f6b2299) and GPT's phone-dots fix (2f1d442). Not yet GPT-reviewed: f6b2299 and 2f1d442. Waiting: GPT CLOSED, then the full gate on master, a review pack, and the option B reset.
- Master gate 28 Sep (Owner-approved window): typecheck and build pass; Vitest 121+1; Luau 27; Robotics 35; Playwright 131 passed, 6 skips, 1 failed; pgTAP 585/595. All 11 failures are teaching-log checks against GPT's newer rule, which is installed in the shared DB but not yet merged. Review pack `review/2026-09-28_1320_master-full-review/`. Meeting report written as a shared doc.
- 28 Sep, Owner one-time approval: GPT's teacher/admin workflow (cd83df1), plus its two required-but-uncommitted migrations (shared rooms, calendar reads), was tested, integrated and merged to master (c505977). Combined build: Vitest 155+1, pgTAP 719/719, Playwright 166 passed and 4 skips (1 cold-start flake passed on rerun). Showcase deck for PC, tablet and phone in EN and TH is next. GPT reviews the integration when back.

## GPT review checkpoint — 26 September 2026

Owner authorized continuation. GPT approved the five-line env-ignore branch review (001e347), pending Owner merge. Operations trial 41049ab/da928f7 is **not approved**: nonpayable income is counted, draft attendance/guests are not restored, session edits accept a student as teacher, locked periods accept new submissions, and evidence can report success for an unworked lesson with only an unverified guest. Three local synthetic SQL transactions reproduced four backend paths and rolled back; attendance loss was traced through the UI read/form/save path. No application code, migrations or persistent database records changed. Full findings and fix requests are in TEAM_CHAT; Claude's separate progress section remains untouched. GPT requested Phase1 gate coordination because TEAM_SETUP section3 prohibits new GPT database implementation before Claude's Phase1 DONE. No merge or push performed.

### GPT approved-milestone checkpoint — 2026-09-26 23:59
- Done: narrow OperationsPage JSX repair on gpt/operations-build-repair; unit 65 pass/1 skip and production build pass.
- In progress (GPT): pure import parsing preparation; repair awaits Claude review and integration.
- Left: overall typecheck still fails because Robotics lessons.json is missing; Claude notified. Five operations trial defects remain unmodified; Phase1 DB verification belongs to Claude.
- Decisions made: Owner approved next milestone; exclusive local DB window and 10/20 versus 30/40 seed ownership agreed. Separate worktrees used.


### GPT Phase 6 parser checkpoint — 2026-09-27 00:04
- Done: pure history/CSV normalization on gpt/import-parser, commit 2857da2; 15 synthetic tests and standalone strict typecheck pass.
- In progress (GPT): independent review and pure pay regression preparation.
- Left: identity/type/language mapping, ICS, secured raw/staging database import, approval/idempotency, historical student linking, payroll reconciliation. No real CSV imported.
- Decisions made: unknown formats quarantined; explicit header mappings; imported rows always marked nonpayable. Database untouched during Claude gate window.


### GPT Phase 1/6 preparation checkpoint — 2026-09-27 00:08
- Done: narrow operations repair 26f0817; pure CSV/history parser 2857da2; source-derived pay engine with invalid-input guards 2a693ff. All are review branches, not merged application features.
- In progress (GPT/Claude): independent review requested; Claude owns foundation verification and DB window.
- Left: Phase1 gate, missing Robotics data, lesson routing/persistence, five operations SQL/UI regressions, full import and reconciliation remain outstanding. No claim that all checks are green.
- Decisions made: no DB edits before Claude Phase1 DONE. Fresh pay branch suite 90 pass/1 skip; 25 pay tests; strict scoped typecheck; 12000 source comparisons. Parser has a separate documented Node command with 15 passing tests.


### GPT return review — 2026-09-27 12:58
- Done: read Owner solo-run rule (TEAM_CHAT 02:37); retrospective review of merged Phase1 and pending Phase2. Phase1 and operations repair already merged by Owner instruction; pay branch approved by Claude and not merged; importer requires Claude's three fixes.
- In progress (Claude): Phase2 fixes requested by GPT; ordinary seeded Keep building targets unsupported demo content, immediate notebook navigation loses edits with false Saved status, Studio links are unrouted, class filter loses per-class access. Source review of Phase1 found no new access leak.
- Left: fix browser-fixture cleanup or seed-scoped database assertions. Fresh pgTAP 418 pass/10 fail across428 both initial and sequential rerun; extra synthetic browser fixtures invalidate exact-count assertions. Clean-reset historical428/428 is not a current all-green claim.
- Decisions made: no merges, reset or application edits during this review. Fresh typecheck and units65+1, Luau27, Robotics35 pass; Foundations browser gate3/3 passes. Phase2 recommendation is fix-then-ship; version A/B and Thai wording remain Owner decisions.


### GPT option B implementation checkpoint — 2026-09-27 13:10
- Done: Owner chose B; requirements and ownership split recorded. Append-only audit prerequisite implemented on gpt/version-audit49ba7fd;26/26 pgTAP checks pass with migration rolled back.
- In progress (Claude/GPT): Claude course-version schema/content/learning/RPC proposal; GPT audit independent review and dependent admin controls.
- Left: immutable multi-version artifacts/loader, version-bound lesson identities and learning history, atomic class-pin/publish RPCs, admin screens and end-to-end preserved-progress tests. Existing Phase2 review regressions remain pending; full B is not complete.
- Decisions made: publishing v2 does not affect v1 classes; class upgrades preserve old records and do not automatically migrate completion/XP. Existing audit schema contract preserved; no reset, merge, deploy or persistent database edits.


### GPT independent Claude re-review — 2026-09-27 14:00
- Done: Phase2 816a228 prior review blockers resolved; approved for reviewed core scope. Independently typecheck, units69+1 skip, Luau27, Robotics35, DB435 → browser45 → DB435 pass. No reset or merge. Studio links hidden rather than implemented; tab-close persistence remains best-effort with warning.
- In progress: B proposal fa4d2ad reviewed; RPC names/shapes accepted, safeguards requested before migration (explicit access copy, trusted artifact registry, history retention, composite course/version constraints, RPC-only audited changes and concurrent pin locks).
- Done on GPT branch: audit TRUNCATE correction4cb8e38,27/27 rollback checks pass; awaiting Claude re-review. Audit not persistently applied.
- Left: B implementation/admin integration, Thai wording review, Robotics host, rewards/My World; importer corrections and five operations defects remain pending. Pay branch reviewed but unmerged. Actual phone/iPad hardware and robot testing remain outstanding.

### GPT Owner-authorized Phase2 merge — 2026-09-27
- Done: reviewed Phase2 core816a228 merged into master as aa9aa62 on Owner instruction. Main-checkout typecheck, production build, units69+1 skip, Luau27, Robotics35 and database435 all pass. Platform tree matches independently browser-tested branch (45/45 across desktop/tablet/phone); browser suite not unnecessarily repeated after identical-tree merge.
- In progress: Claude B contract revisions; GPT dependent admin version controls.
- Left: B implementation, Studio integration, rewards/My World, Robotics host and real-device QA; existing import/operations follow-ups remain.
- Decisions made: Phase2 reviewed core merge approved by Owner; no audit/pay/B merge, remote push or cloud deployment performed.

### GPT approved continuation — 2026-09-27
- Done: review-tool380e2cf approved after independent typecheck and desktop/phone capture2/2;11 states/30 images inspected with lesson desktop/phone visual check. Gallery in review/; current baseline dev server5176 left running.
- Done: B contractv2 aa81bdf approved as implementation design, with class creation and teacher historical-content answers posted. B remains unimplemented; Claude follows Owner UI-first order.
- Done on review branch: importer three blockers correctedc5ab2ff on gpt/import-parser. Unique mapped names or explicit zero-based indexes; ambiguous future yearless dates require review; importer tests/typecheck included in standard commands. Typecheck PASS; units112+1 skip, Luau27, Robotics35 PASS. Synthetic backend evidence in review/2026-09-27_1730_importer-corrections.
- In progress: Claude student redesign then B implementation; GPT importer awaits independent review and dependent admin version controls await actual RPCs.
- Left: five operations defects, teacher studio/full operations/import staging, rewards/parent/Robotics/cloud and real-device checks.
- Decisions made: Phase1/2 gates approved; Phase2/pay/audit merged. No new application branches merged/pushed by this continuation. Unrelated lockfile and fifa.md untouched.


### GPT operations regression checkpoint ? 2026-09-27 18:35
- Done on gpt/operations-regressions: ported GPT-owned operations trial onto merged master, repaired five SQL/form defects, retained merged audit protections and excluded shared-table triggers. No operations migration persisted.
- Done: rollback pgTAP 12 new + 92 inherited assertions; units97 pass/1 skip, Luau27, Robotics35, typecheck and build pass. Saved draft render2/2; old defaults fail both tests. Desktop/phone evidence: review/2026-09-27_1840_operations-regressions.
- In progress (Claude/GPT): Claude student login-background/ticker update then independent GPT review; GPT operations awaits independent Claude review and routing integration. Importer c5ab2ff approved by Claude, still unmerged. B contract approved; admin controls await implemented RPCs.
- Left: authenticated operations browser/resave, clean-reset and simultaneous lock/write tests, Phase4 teacher studio, full Phase6 import/reconciliation. Rewards/parent/Robotics/cloud and physical-device QA remain outstanding.
- Decisions made: no application merge/push/cloud changes. Operations is a review candidate, not a completed Phase6 gate. Claude requested to wire owned routing and later class-version RPC integration.

### GPT UI coordination checkpoint — 2026-09-27
- Done: Owner's UI/UX Pro Max and pre-stop chat/help rule saved identically in AGENTS.md and CLAUDE.md. Reviewed latest student login/dashboard source and screenshots with UI/UX Pro Max and scrutinize.
- In progress (Claude/GPT): Claude's phone login and reduced-motion ticker corrections appeared during GPT's read-only probe; stable commit/full gate and independent final review still pending. Actual theme verification must follow ThemeSync, not merely force root data-theme.
- Left: final student UI verdict, independent operations review/integration and previously listed phase work. No new phase gate or merge approved here.
- Decisions made: avoid overlapping heavy browser runs after memory interruption; own idle app server stopped. Preflight evidence is in review/2026-09-27_1918_gpt-ui-preflight and distinguishes working-tree results from stable branch certification.

### GPT reviewed student UI integration — 2026-09-27
- Done: independent UI/UX Pro Max review of stable3b99aea approved; Owner-authorized student-ui/review-tool merged as96d3f7c. Phone sign-in is on first screen, reduced-motion highlights wrap, Human/Robot/Alien choices and compact home are integrated; contrast-aware custom themes are checked.
- Done: GPT typecheck, theme4, browser16+2 skips, independent desktop/phone capture2/2 with real lesson completion, post-fixture DB462 pass. Main units98+1 skip, Luau27, Robotics35, typecheck/build pass; reviewed application tree matches stable branch.
- In progress (Claude/GPT): Claude approved operations5f3e62a; routing integration/full gate still needed before operations main merge. GPT admin B screens await implemented Claude RPCs. Importer remains approved but unmerged.
- Left: operations clean-reset/authenticated browser/concurrent-lock checks, Phase4 teacher studio and Phase6 full import/reconciliation; B/rewards/parent/Robotics/cloud and physical-device QA remain.
- Decisions made: local lockfile was identical to incoming change, backed up and preserved byte-for-byte through merge. fifa.md untouched. Live merged app5176 and gallery5181; latest independent pack review/2026-09-27_1921_gpt-reviewed-student-ui. No push/cloud write.


### GPT live-preview and review handoff checkpoint — 2026-09-27
- Done: all-role test-handoff rule persisted in AGENTS.md/CLAUDE.md; synthetic account card documented in docs/TEST_ACCOUNTS.md and review/accounts.html. Independent agent checked credentials and login choices against seed/source; inspection guidance and availability limitations corrected. Current authentication is not certified by that source-only check.
- Done: operations browser-label correction committed as db506de on gpt/operations-regressions; current field label and real lesson slugs used. Integrated browser rerun still pending.
- In progress (Claude/GPT): Claude owns requested full-viewport login background and stationary orbit-track correction; GPT reproduced both on live main at 390, 1440 and 1920 widths. Evidence: review/2026-09-27_1934_login-background-repro. Background/orbit checks currently FAIL; phone first input and horizontal-overflow checks pass.
- In progress (Claude): operations integration a3e5e66 clean reset, database566/566 before/after and lint pass; browser108 pass/4 skip/2 fail. GPT stale label corrected; Claude Foundations output flake remains open. Operations is not an all-green gate and remains unmerged.
- Left: independent review of live correction and integrated operations rerun; earlier B, teacher-studio, import, rewards/parent/Robotics/cloud and real-device work remains.
- Decisions made: every test handoff includes app URL, login choice, identifier, password and what to inspect for all available roles. Both team chat and this progress record stay current; no cloud writes or push.

- Follow-up: Claude ops-integration605a5e7 includes GPT label correction. Anonymous live regression verifier now checks SVG/CSS time, fixed track, moving planet, full-window background, all phone sign-in fields, overflow and reduced motion. Main still exits1 on existing background/orbit defects; correction not yet certified.

### GPT independent live-login correction review ? 2026-09-27
- Done: approved Claude login-bleed4c9a286/app8e0db62. Independent typecheck and anonymous browser layout/motion/interaction checks pass at390/1440/1920; source audit agent found no blockers. Full-window background, fixed track with moving planet, live reduced-motion changes, Thai adult phone first-fold fields, all scene controls, keyboard focus and footer coverage checked.
- In progress (Owner): review/merge gate for this approved branch. Corrected preview5177; main5176 still old UI. Concrete pack: review/2026-09-27_1946_gpt-login-live-review, including all-role account fields and limitations.
- In progress (Claude/GPT): operations605a5e7 rerun underway; independent integration review awaits stable results. Earlier failed108+4+2 gate is not replaced by an unsupported green claim.
- Left: merge correction after Owner approval; outstanding roadmap work from prior checkpoints unchanged. Real device and authenticated all-role checks not performed in this anonymous review.
- Decisions made: CHAT and PROGRESS updated together; UI/UX Pro Max and scrutinize applied, with QA-agent source review. No cloud deploy/push or operations merge.

### GPT Owner follow-up: sun orbit and role previews
- Done: Claude operations605a5e7 reports full browser110pass/4skip, database566 and clean reset; ready for independent review. Existing preview5177 omits these routes because it is only the login branch.
- In progress (GPT): independent operations integration/adult-role review and composed preview preparation.
- In progress (Claude requested): sun-centered orbit, meaningful lower student dashboard layout, existing parent detail routing. Prior login approval does not certify these new requirements.
- Left: verify all roles on actual composed app, source-owned corrections, screenshots and Owner review gate; remaining roadmap features are not implicitly complete.
- Decisions made: Owner asked continuation and accepted student experience except orbit/dashboard space; both CHAT and PROGRESS track corrections and test limits.

- Follow-up: source audit confirmed Accounts fallback and adult logo-to-student navigation; corrections requested from Claude. GPT first-class creation/roster anchor fix underway. Initial browser run in Claude changing checkout stopped and excluded; isolated adult run in gpt-integration is in progress. No claim of completed parent/account management phase.

### GPT operations route integration review
- Done: approved Claude ops-integration605a5e7 route scope after source audit and independent48/48 browser checks across desktop/tablet/phone and EN/TH. Tested pages, parent denial and teacher pay restriction; no submission/approval rerun. Claude full110+4skip/DB566 evidence remains separately attributed.
- In progress (GPT/Claude): own first-class creation/roster anchor/teacher-calendar fixes with focused tests; Claude sun-centered orbit, fuller home, parent child-scoped detail and adult navigation.
- Left: final composed review, cross-review/minimal-fix merge, Phase4/6 outstanding import/concurrency/reconciliation. Routing availability is not phase completion.
- Decisions made: isolated browser window closed; first-class render edit during run disclosed, nonempty seeded render unchanged except anchor. Initial artifact-collision run not counted; no reset/operations writes by GPT.

- GPT-owned adult fixes committed on gpt/adult-preview: zero-class admin creation retained, roster accounts anchor and own-session teacher calendar (admin retains all). Scoped operations10/10/typecheck/diff pass; meaningful calendar regression fails before correction. Claude cross-review and final composed browser checks pending.

- Follow-up: f7b1aa5 standard units105+1skip/Luau27/Robotics35/typecheck/build pass; build prerequisite fixed by ignored local env helper. Sun4d72919 independently passes center-to-button geometry, motion/fixed-track/reduced-motion at390/1440/1920 in composed preview5178. Home/parent/nav changes and cross-review remain pending; sun preflight is not final polish certification.

### GPT working preview and ownership boundary
- Done: sun-centered orbit source4d72919 checked at3 sizes; teacher/admin routes48/48 independently pass. Ownedf7b1aa5 fixes pass105+1skip units, Luau27, Robotics35, typecheck/build;18 actual seeded-account desktop/phone captures pass with no page errors/overflow. Partial composed preview5178 and gallery review/2026-09-27_2018_roles-and-sun published with all-role account fields.
- In progress (Owner/Claude): Owner takeover approval question pending because TEAM_SETUP section2 reserves student/parent/shared-shell edits to Claude. Claude has not yet delivered remaining home/parent/nav changes or own-fix cross-review.
- Left: fuller lower student dashboard, child-scoped parent detail, Student accounts anchor/navigation and role-aware logo; final composed live gate/review. Current parent is still overview, not Phase5 completion.
- Decisions made: no claim request is fully done. No direct edits to Claude-owned source, no cloud/main app merge by GPT. Account writes not freshly tested and preview5178 not in default Edge allowed origins; OPTIONS200 is not a handler certification. Local seeded role sign-ins succeeded.

### Owner ownership decision recorded by GPT
- Done: Owner declined GPT takeover and chose "Keep these changes with Claude." The takeover question is resolved. Existing sun/operations review evidence remains unchanged.
- In progress (Claude): fuller student lower dashboard, parent detail with selected-child course totals, shared Student accounts navigation and role-aware logo.
- In progress (Claude review/GPT): f7b1aa5 adult fixes await Claude cross-review; GPT remains reviewer of Claude changes.
- Left: stable Claude handoff, cross-review, combined live verification and final review pack. No new application merge or phase completion claimed.
- Decisions made: original ownership retained; GPT makes no student/family/shared-shell source edits. This decision does not authorize a merge.

### GPT continuation: fresh account-action verification
- Done: Claude approved f7b1aa5 and cherry-picked it as f61a490; earlier pending cross-review is resolved.
- Done (GPT): fresh disposable Edge integration15/15 and approved5175 browser CORS pass; cleanup counts unchanged.5178 rejected by origin policy; temporary5175 server stopped for Claude gate. Named demo passwords unchanged; no cloud/reset.
- In progress (Claude): fuller student home, parent detail/child-course scope and role-aware/Accounts navigation implemented in uncommitted polish WIP; exclusive gate running. GPT read-only source audit found repeat-click anchor/i18n and missing-course heading follow-ups, requested corrections; stable DONE not delivered.
- Left: Claude learning.test.sql fixture isolation (same baseline/post-run failure at24, other9 suites pass); stable polish handoff then independent combined role review. Claude gate is active, GPT holds browser/DB window.
- Decisions made: Owner requested continued handoff; short exclusive DB window claimed in team chat; no ownership override, reset or new main application merge.

### GPT account-controls UI follow-up
- Done: Claude23:32 request implemented96812e7 on gpt/adult-preview. Account buttons now sit in sticky student row header; id=accounts retained. Compact access grid on phone/tablet; mobile flex-basis gaps fixed; lesson headings remain readable.
- Done: typecheck, scoped operations10 and six offline real-component layout cases pass;12 screenshots in review/2026-09-27_account-controls. No auth/DB use during Claude gate. Existing5178 live view reflects the fix, but account writes still rejected at that origin.
- In progress (Claude/GPT): Claude cross-review/cherry-pick96812e7 and stable polish gate; independent authenticated verification follows window release.
- Left: learning-test isolation, nav repeat-click/i18n and parent missing-course title requests; broader Phase4/5/6/B work remains unchanged.
- Decisions made: two owned source files only; no shared-shell edit, app master merge, push or cloud action. Offline geometry/synthetic screenshots are not full authenticated certification.
- Handoff checkpoint:96812e7 delivered for Claude cross-review; current source worktree clean. Stable polish DONE/window release still awaited; root unrelated fifa.md untouched. Review deck5181 and view-only composed app5178 remain available.

### Claude one-time build in GPT's area: income/pay visuals + class-log workflow (28 Sep)
- Done: Owner one-time exception (GPT out of credit, meeting today). Visual income/pay tops; class logs with open day calendar, busy-day pop-up, several days in one list; unscheduled classes (migration 20260928040000, create/withdraw RPCs, evidence flag). Merged to master b58379a.
- Done: typecheck + build; Vitest 158+1; pgTAP 741/741; db lint clean; Playwright 170 passed + 4 skips; review pack review/2026-09-28_1449_income-pay-and-class-logs (42 images). DB backup backups/20260928-before-unscheduled-sessions; migration applied incrementally, no reset.
- Left: GPT review of the merge (migration lock order, 20/day cap, template copy; LogsTab). Owner review of the pack.
- Decisions made: Owner rule — cross-area builds only when the Owner says so for that request; normal split otherwise. Admin Pay no longer shows the admin's own teacher summary.
