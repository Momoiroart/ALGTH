# First launch proposal — 1 October 2026

**For Owner approval or adjustment before execution.** Recommend an operations-first launch on **Wednesday 14 October**, conditional on both go/no-go gates. The date, session windows, capacity targets and payroll schedule below are proposals. This document does not amend PLAN, MIGRATION_PLAN or DATA_RULES, authorize a deployment, or certify hosted readiness.

## Current position

The approved source merges are complete: class browser `4eb5604`, payroll export `19a4b14`, and TEST preflight `16ff984`. This proposal is based on `16ff984`; root's verification of the merged build is a separate task. Before a hosted session, the Owner names the final reviewed full commit, including any subsequently approved fixes, and freezes the checkout used by the deployment scripts.

| Area | Established on 1 October | Still required |
| --- | --- | --- |
| Local foundation and operations | W4 installed 38 migrations without resetting the retained demo; backup readback, isolated SQL 2093/2093 and local operations/auth/browser gates completed | Current migration parity and no-login guards on the private rehearsal stack; hosted settings and execution |
| Finding classes | Branch totals, searchable class metadata, filters, 25-row pages and Open/Back are approved and merged | Owner/admin walkthrough with the real class volume; hosted timings |
| R18 payroll export | Selected half-month/Bangkok teaching dates, duration/kind/level, stored approval snapshots, payable-only total, nonpayable/unpriced visibility and guarded CSV are built, tested and merged | Owner/payroll-person handover rehearsal and acceptance; agreed cutover/report deadlines |
| R19 reconciliation | A separate September 2569 Classbook comparison is planned | Owner/admin supplies private totals and confirms rates; counts-only comparison and acceptance. Pay stays shadow until accepted |
| Manual and review evidence | Illustrated manual is merged; class-browser/payroll decks and four local role sign-ins are verified | Updated illustrated handoff is being prepared separately; hosted and physical-device walkthroughs |
| Cloud and migration | Projects/Netlify account exist; reviewed cloud, private-stack, migration and TEST-preflight tools/runbooks exist | Current TEST setup/deploy/R17, RD0/RD1/RD2, production setup/load, device checks and both gates |
| Wider learning platform | Local student/parent/course/simulator work exists | Remaining product phase gates, consent/account rollout, physical devices and robot upload are not launch-certified |

The earlier [class-browser proposal](2026-10-01-class-browser-and-launch.md) describes a then-unfinished generic-export gap. R18 implementation now closes that gap; its payroll acceptance requirement remains. A screenshot of a CSV button is not payroll acceptance, and a local demo is not a hosted rehearsal.

## Recommended first-launch scope

Use the platform for **admin and teacher operations across all confirmed running classes**: Samyan, Pinklao, Ekkamai and Online. The current migration estimate is about 210 running classes, 50 teachers, 300 pupils/370 memberships and 700–800 sessions over the first four weeks; these are planning counts, not a certified import total.

- Branch class browser, weekly schedules, explicit shared rooms, moves/cancellations, teaching reports, attendance, approvals, account cards/password changes and admin audit/health checks.
- Algonova classes with minimal roster-only pupils: no pupil username/login, parent invitation or lesson access. Allow room overlap only when an admin marks the room shared; a teacher cannot occupy overlapping classes.
- Four weeks of future sessions first, excluding confirmed closure days. Extend weeks 5–8 only after the first weeks and assignments are checked.
- Shadow pay and selected-period exports. Existing payroll remains authoritative while R19/rates and handover acceptance are unresolved; imports and pay-period locks stay off.

Defer student/parent rollout, 37,098-report history, archived classes/former staff, the full rewards/world editor, POSN expansion, robotics hardware, email, production upload/catalog tools, Google Calendar imports and official platform payroll/locks. This follows [MIGRATION_PLAN sections 3 and 11](../MIGRATION_PLAN.md#3-dates-and-gates), not a claim that every PLAN phase is complete.

## Critical path and proposed calendar

**First unfinished hosted step:** approve/freeze the combined source and reserve the Owner's outside-repo terminal session. Follow the merged [TEST preflight](2026-10-01-test-preflight.md), then [cloud setup](../runbooks/cloud-setup.md). No agent receives cloud keys, passwords, tokens, private rows or a production browser session.

Keep **6 October** only if today's **1 October 20:00 Bangkok checkpoint** and both existing gates actually pass. Approved source merges alone do not satisfy that checkpoint. Recommend adopting 14 October now for planning; retain the old sheet/form if the evidence is not ready, rather than compress the remaining steps.

All windows below need the Owner and named admin to confirm availability. File-only workbook work may progress separately; DB/browser/heavy-test and cloud-token windows must be exclusive.

| Proposed window, Bangkok | Work and responsible people | Completion evidence / dependency |
| --- | --- | --- |
| 1–2 Oct | Owner approves scope/date/windows; GPT records merged-build evidence and prepares the final source freeze; Claude reviews takeover work when back at 22:00 | One reviewed full SHA; no unreviewed functional change slipped into the build; private admin, payroll person and branch card holders named privately |
| 2–3 Oct, Owner terminal session | Owner configures/deploys current TEST; GPT/Claude prepare/review the exact source and instructions beforehand | Same SHA for CLI/migrations/functions/web; Auth, MFA, paid backups, redirects/CORS/CSP and Security Advisor checked; synthetic-only bootstrap; no demo seeds; unlink/logout and `projects list` refusal before agents resume |
| 3–5 Oct, reserve a 3-hour morning window | Owner executes R17; GPT coordinates only the permitted exclusive local dump window and consumes counts/timings | Full-volume synthetic load, dump/readback/hash, no-login refusal checks, page/save timings and undo/removal. The timed dump/load must be under two hours under the existing gate |
| 3–6 Oct, two workbook passes | Owner + named admin finish RD0 and decisions | Confirm running classes/duplicate codes, missing teacher matches, about 60 time fixes, closures, shared-room flags, course/pay levels and nickname matches. Agents see only permitted aggregate counts/problem codes |
| Tue 6 Oct 20:00–23:00, proposed | Owner + admin with GPT's bounded counts-only support: RD1 on the isolated private stack | Reviewed current migrations/marker/no-login guards before first pupil; empty rebuild, correct projection/load/verify and rehearsed undo. Demo stopped; REAL-DATA WINDOW opened/closed correctly |
| Thu 8 Oct 20:00–23:00, proposed | Same team: RD2 from an empty rebuild | Workbook decisions reconcile; no open teacher clashes; shared rooms explicit; verification/health clean; full run under two hours; backup and undo tested |
| 8–10 Oct | Owner/admin perform O6 devices, training and R18 handover rehearsal; GPT handles only reproduced synthetic defects, Claude peer-reviews | Physical iPhone, Android and iPad/PC checks for intended staff use; admin guide/phone guide/support/rollback message ready; payroll person accepts the CSV contract and confirms first live file/cutoff dates |
| Sat 10 Oct, proposed go/no-go 1 | Owner + boss/admin decide; assistants provide reviewed counts-only evidence | Every existing gate-1 condition below satisfied; applicable cloud-data prerequisites resolved; production base setup verified |
| Sun 11 Oct 18:00; 19:00–21:00, proposed | Owner freezes the old schedule sheet, then runs RD3 fresh exports/delta review | Later changes on one delta list; only changed/new rows reviewed against RD2; fee columns remain separate |
| Mon 12 Oct 09:00–13:00, proposed | Owner performs production dump/load from the approved build | Teachers/rooms/classes/pupils and four weeks of sessions loaded in the reviewed order; cutover explicitly `14 Oct 00:00` if adopted; verify/health clean and approved counts match |
| Mon 12 Oct afternoon; 17:00, proposed gate 2 | Owner/admin: five-class spot check, delta entry, actual admin + three teachers on phones; Owner + boss decide | Teachers change first passwords and see their week; production counts checked; rollback message/dump ready. No public demo accounts in production |
| Tue 13 Oct | Holiday buffer; Owner-controlled fixes only if needed | A reviewed defect fix must be rechecked and deployed by the Owner. The buffer does not waive a failed gate |
| Wed 14 Oct 00:00, proposed start | Teacher/admin operations become the source of truth at T | Form/calendar descriptions and reporting date rule use the adopted T; TA reports stay on the form. Staff cards/notices delivered in the required order |
| 14–27 Oct, proposed hypercare | Named admin + Owner; GPT/Claude handle reviewed synthetic fixes | Morning/evening health checks, late-report follow-up, first busy weekend 17–18 Oct covered, rollback available and shadow pay monitored |

**R17 date dependency:** the current generator fixes `asOf` to **4 October**, and the reviewed runbook is a **6 October go-live scenario**. It is useful historical synthetic evidence, not certification of a 14 October cutover. After date approval, GPT prepares a bounded, peer-reviewed scenario/date-check update and fresh expected counts before the final deployment freeze/R17. A snapshot around the proposed 11 October freeze is a proposal; no CLI snapshot option exists today. Do not copy the old counts into a new scenario or silently change T.

**Windows:** R17's TEST dump requires the running demo DB container. RD1/RD2 require the private stack and the demo stopped. They cannot overlap; only one local stack and one heavy task run at a time. Owner CLI login pauses every agent until unlink/logout and the token-refusal check. Reserve these windows before assigning work; this proposal itself executes none of them.

## Gates, parked prerequisites and rollback

Use the approved [MIGRATION_PLAN go/no-go gates](../MIGRATION_PLAN.md#3-dates-and-gates), with the adopted dates recorded by the Owner. Their evidence is not replaced by this document's suggested schedule.

**Gate 1 requires:** clean RD2 counts/verification with no open teacher clash and under-two-hour load; R17 dump/undo/no-login removal; E1–E4/G1 in every relevant database before no-login users; reviewed/merged source and current affected gates; production base settings with imports off, Security Advisor zero errors and all warnings Owner-reviewed; DATA_RULES rule 34 prerequisites; walkthrough, guides, announcement and staffed support ready. Reuse completed W4 evidence where source/environment still match; rerun only checks affected by a subsequent change, including migration/RLS gates if those change.

**Gate 2 requires:** verified production counts, five classes checked, the admin and three actual teachers signed in on phones seeing the correct week, and rollback ready. Emulated phone/tablet screenshots do not satisfy the physical-device requirement.

**Privacy/legal/purge remains paused** under the Owner's 30 September decision. Agents do not resume that work through this proposal. The pause does not mark [DATA_RULES rule 34](../DATA_RULES.md#gates-and-incidents) complete: before any real staff account or pupil cloud processing, the Owner must explicitly resolve the applicable prerequisite by unpausing or amending the rules. If only pupil processing is uncleared, the Owner may choose present-counts-only scope; uncleared staff processing cannot be bypassed by removing rosters. The resolved PC leave-as-is decision is not reopened.

Before T, a failed gate means stay on the old sheet/form, undo the migration run, complete the no-login-user removal and reconcile the delta list. Rehearse this in private and TEST; do not assume a dump including Auth can simply be restored into hosted Auth.

After T, the existing rollback triggers are: unusable for **more than four hours of class time**, a data leak, or broadly wrong schedules. Owner returns teachers to the old form, unfreezes/reconciles the old sheet, exports platform reports for pay and freezes staff access if a leak requires it. Keep the prepared message and daily backup available. Otherwise fix forward through synthetic reproduction, peer review and Owner deploy. The existing point of no return is **two stable weeks, or the 16–31 October reconciliation**; explicitly confirm its interpretation if dates change.

The old form's current **27 October 23:59 late-report closure** and **16 October payday** are canonical dates, not automatically shifted by this recommendation. Owner/payroll must confirm the reporting cutoff, cutover split and late-form closure for a 14 October start before notices/form text are changed. R18's original 9 October export/12 October handover dates describe the 6 October scenario; a 14 October launch needs its own accepted payroll schedule.

## Capacity plan: 100–1000 daily users

Daily users are not concurrent users. Operations-first initially concerns about 50 staff; future learner/parent traffic is a separate expansion workload. The Owner supplies the expected simultaneous peak, branches/time zones and weakest staff device/network before a load profile is approved.

Actual source today: [useOps](../../platform/apps/web/src/features/operations/useOps.ts) reads **19 operations tables: 18 in full and audit limited to 200**, plus admin references/settings; writes refetch that composite. [readAllRows](../../platform/apps/web/src/features/operations/pagedRead.ts) fetches 500-row batches until all rows are read. The 25-row class browser bounds rendered rows, not backend load. No 1000-daily-user capacity pass is claimed.

1. **Baseline during synthetic R17:** record cold/warm end-to-end admin class-list, teacher calendar, report submit/approval and selected-period export times; authenticated data-request count, response bytes, errors and save/refetch time. Use the actual full synthetic volume and agreed devices/networks. No production recordings or private payloads are sent to agents.
2. **Agree load and thresholds before testing:** use the Owner's peak, a steady interval and a short burst above it, with separate read/write mixes. Report p50/p95, sample counts, errors and correctness; do not infer a peak from daily visits or call a single-user timing a load test.
3. **Conditional bounded-read task:** if initial-volume timings miss the accepted launch targets, GPT scopes class summaries/search/branch paging and calendar date windows; Claude reviews any foundation/RLS/schema change. Otherwise launch the approved small operations scope first. Do not pull the whole historical-import/query rewrite into week one by assumption.
4. **Before history or larger account rollout:** implement bounded summary/detail reads and selective invalidation, test the approved simultaneous peak, and review measured bottlenecks before changing architecture. Keep React/Supabase unless evidence warrants a change.

The following are **proposed acceptance targets for Owner adjustment**, not existing pass thresholds or measured results. The existing numeric R17/RD2 load gate remains under two hours.

| Proposal | Suggested target | Application / decision |
| --- | --- | --- |
| Critical page responsiveness | p95 cold usable screen ≤5 s; warm ≤2 s on the agreed weakest supported staff network/device | Owner chooses whether these become initial-launch gates after baseline; include full UI/network time, not server time alone |
| Report/approval confirmation | p95 click-to-visible-confirmation ≤3 s; zero lost/duplicate writes or unauthorized reads | Correctness is required; the latency number is proposed and unmeasured |
| Scaled class/calendar query budget | Initial summary/calendar ≤4 authenticated operations data requests; at most 25 class summaries or the selected calendar window; no unrelated full learning/history/pay-table downloads | Proposed larger-rollout target, not a claim that the current 18 full reads meet it; metadata/auth requests counted separately and documented |
| Save refresh budget | At most 2 dependent data refreshes; no reread of every operations table | Proposed selective-invalidation target for the bounded-read milestone |
| Payload/peak budget | Choose response-byte caps and sustained/burst concurrency from the recorded baseline and Owner's actual peak | No invented acceptable byte cap or concurrency value; approve before the capacity run |

Every changed query must retain role/branch/class isolation, shared-room rules, approval snapshots and no-login guards. A lower request count that exposes more rows or loses correctness does not pass.

## Team assignments after return

| Person | Bounded next responsibility | Acceptance / boundary |
| --- | --- | --- |
| Owner + named admin | Approve this plan; private facts/workbook; reserve exclusive sessions; type cloud/production commands; device/staff/payroll acceptance; go/no-go and hypercare decisions | Real values stay private. Only approved aggregates/problem codes reach assistants; cloud-token logout verified before agents resume |
| GPT | TEST/R17 scenario/runbook preparation; migration/ops/private-rehearsal counts-only support when authorized; R18 handover contract; R19 counts-only tooling; measured operations query improvement if approved | Work in owned teacher/admin/pay/import areas; one task to completion, independent peer review, affected checks, concrete review deck and full account card |
| Claude, when back at 22:00 | Read/review GPT takeover commits in Claude-owned paths and peer-review GPT work; foundation/Auth/RLS parity and synthetic/physical staff-auth defect fixes in Claude's ownership | No assumption that the return review is already complete. No student/reward expansion before launch gates; foundation schema changes come through ownership requests |
| Relief | **Idle unless Owner activates it under TEAM_SETUP section 8** | Activation must name the actually absent assistant and confirm that session stopped. Relief then replaces only that ownership area, uses a bounded handoff/window, and stands down on Owner instruction; it is not presumed to be an extra parallel editor |

The temporary all-area override ends when the other assistants return at 22:00. Original assistants review takeover commits before new edits. Current GPT helpers have separate documentation/review tasks only; root owns the sole heavy/browser/DB slot. Any proposed later reassignment requires the Owner's activation/ownership decision.

## Decisions requested before execution

| Choice | Recommendation to approve or change |
| --- | --- |
| Launch scope | All confirmed running classes, teacher/admin operations, minimal no-login rosters and shadow pay; no student/parent/history/hardware expansion |
| Date | Adopt 14 Oct, with 11 Oct 18:00 freeze / 12 Oct load / 13 Oct buffer, subject to both gates. Keep 6 Oct only on actual checkpoint/gate evidence |
| Owner/admin windows | Confirm terminal/TEST session, two private workbook passes, RD1/RD2, O6/training and 12 Oct load/spot checks. Named people/card holders/support contacts stay private |
| Data prerequisite at gate | Preserve the current pause now; explicitly decide the applicable DATA_RULES prerequisite before real cloud processing. Launch-plan approval alone does not waive it |
| Capacity | Supply staff/expanded-account simultaneous peak and weakest devices/network; approve or adjust the proposed latency/query budgets and whether latency gates initial launch or larger rollout |
| Payroll and form | Name payroll recipient privately; agree R18 rehearsal/live file/report cutoff, split at T, 16 Oct handling, separate R19 acceptance and late-form closure. No guessed rates or implicit official-pay switch |
| Team/support | Confirm returning-owner reviews and support coverage, especially 17–18 Oct. Relief only if explicit activation conditions are met |

Until the Owner answers, prepare/review this concrete proposal and illustrated handoff only. Do not deploy, log into cloud CLIs, open a real-data window, change launch dates, restart parked legal work or begin the capacity/query implementation.

## Local review access

Current verified feature candidate: [local app](http://127.0.0.1:5178/login). [Payroll/class-browser deck](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html) and [its account card](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/accounts.html). These reuse the prior actual final-built candidate sign-in checks; this proposal did not run a test. Root's new merged/manual handoff will identify its own final asset and updated deck.

| Role | Login choice | Username/email | Password | What to inspect |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Home/map; preserve shared POSN progress |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Linked child/calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Assigned classes, calendar/reports; admin payroll export absent |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Branch totals/search/filter/page/Open/Back; teaching dates, payable/unpriced counts, invalid/empty explanation and CSV |

These are **local synthetic accounts only**. Deck operation rows use read mocks; retained live data is small and a payroll download may correctly be disabled. Hosted TEST URL/accounts, real iPhone/iPad/Android, production and robot upload remain unverified. Owner chooses hosted synthetic credentials privately; never reuse the public demo password in cloud projects.

Sources: [MIGRATION_PLAN](../MIGRATION_PLAN.md) sections 3–4, 5, 7–11; [DATA_RULES](../DATA_RULES.md) rules 4, 7–8, 21–24, 28, 33–35; [OWNER_TODO](../OWNER_TODO.md); current [PROGRESS](../PROGRESS.md); [PLAN roadmap](../PLAN.md#roadmap); [TEAM_SETUP](../TEAM_SETUP.md) sections 2, 5 and 8; merged [TEST preflight](2026-10-01-test-preflight.md), [R17 runbook](../runbooks/r17-rehearsal.md), [cloud setup](../runbooks/cloud-setup.md); [synthetic scenario source](../../platform/scripts/migration/synthetic.ts); [R18 implementation review](2026-10-01-payroll-export.md).
