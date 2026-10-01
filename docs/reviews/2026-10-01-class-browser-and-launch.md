# Class browser review and proposed launch roadmap — 1 October 2026

This is a review proposal, not an amendment to the Owner's PLAN or MIGRATION_PLAN.

## What changed

Admin → Classes now starts with a visual branch browser rather than a class dropdown. Samyan, Pinklao, Ekkamai and Online show their class totals; unassigned classes have a No branch choice. Search accepts code, class name, branch and teacher, with status, teacher and learning-platform filters.

Each row shows code/name, branch, teacher, weekly time, pupil count and status before opening. Pages contain at most 25 rows. Open focuses the selected class heading; Back returns to the same filters/page/row. The class ID is the only browser state in the URL. A selected detail survives confirmation or edits that move it out of its previous filter.

Existing roster, account-card, class approval/decline and teacher tools remain. Teacher class selection is unchanged. A phone overlap discovered during visual QA was corrected and pinned with a geometry assertion.

## How to review

- Candidate: http://127.0.0.1:5177/login → Admin → Classes.
- Screenshot gallery: http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html — 24 images: four screens × Thai/English × PC/tablet/phone.
- Candidate account card: http://127.0.0.1:5181/2026-10-01_0217_class-browser/accounts.html . All four role logins were separately verified on the actual built 5177 candidate.
- Approved baseline: http://127.0.0.1:5175/login. The earlier manual branch is merged as `fedf150`.

All accounts are synthetic local demo accounts, password **LocalDemo!2026**:

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student | demo.student.ready | Home/course map; shared POSN progress stays as it is |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Linked-child home/calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Assigned-class picker, roster and reports |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Branch totals, search/filter/page, Open/Back, class tools |

The live candidate uses the retained small demo dataset. The screenshots and scale tests use 120 temporary classes at each of the three school branches, plus an unassigned class. Those fixtures are removed after each case; they are not real records.

Look at 01 for branch totals/filters, 02 for scannable rows and paging, 03 for a single long-name search result and 04 for details/Back. On phone, teacher/time must sit below status without overlap. Open/Back should retain your place and keyboard focus.

## Validation and limits

- Independent product/UX review Approved, using UI/UX Pro Max.
- Affected units: 63/63; final typecheck and production build pass.
- New browser gate: 12 distinct passes across desktop/tablet/phone, including exact counts, search, combined filters, paging, Open/Back, deep links and unchanged teacher behavior.
- Affected regressions: 27 distinct passes: approval 6, live decline 3, account navigation 6, search focus 3, staff Retry 3, urgent-report class link 6.
- Phone follow-up pins non-overlap and checks 375px and landscape overflow. TH/EN review capture passes 6/6 across three viewports, with 24 unique images; cleanup leaves zero browser fixture classes/accounts.
- No schema, RLS, pay rule or import change. Previous isolated W4 SQL/Edge gates remain applicable; this turn does not claim a new SQL replay.
- Physical iPhone/iPad/Android, hosted performance and robot upload remain unverified.
- Early failures were test selector assumptions (adjacent numeric text, implicit select labels, C4's read-only POST RPC) and a fake-DOM omission. The real phone overlap was fixed; safety assertions remain.

## Where the launch actually stands

The local operations implementation and W4 installation are complete: 38 migrations, backup readback, synthetic SQL/browser/account gates, CLI/runbooks and illustrated manual. Phase 6's pay reconciliation gate and Phase 8's hosted launch gate remain open.

Still pending: current hosted TEST deployment and R17; Owner/admin class/teacher/slot decisions and private projections; RD1/RD2 load rehearsals; real staff-device walkthrough; production load/spot checks; two weeks of monitored use. Existing cloud project creation is not evidence that deployment, settings or backups are ready.

Week-one scope remains teacher/admin operations, no-login Algonova rosters and shadow pay. Student/parent expansion, historical imports, the full rewards/world editor and physical robotics are later milestones.

## Recommended sequence

Plan against **Wednesday 14 October**. Keep **Tuesday 6 October** only if the 1 October checkpoint and both approved go/no-go gates actually pass. These are proposed planning windows; do not skip evidence to meet a date.

| Suggested window | Milestone | Ready when |
| --- | --- | --- |
| 1–3 Oct | Review/merge the class browser and freeze the candidate; settle Owner facts | UI approved; running classes, duplicate codes, closure dates, teacher/slot matches, card holders and Owner/admin availability confirmed locally |
| 2–7 Oct | Current cloud TEST setup and R17 synthetic rehearsal | Owner runs cloud commands; full-volume load, account restrictions, backup readback, undo/removal and page/save timings pass |
| 4–9 Oct | Private projections and two rehearsals, alongside staff phone walkthrough | Owner/admin review private rows; counts reconcile, teacher clashes are zero, shared rooms are explicit, second load is under two hours; real phones pass key workflows |
| Before the first platform-payroll handover, in parallel with launch preparation | R18 payroll-period/duration export | Implementation and Owner/payroll acceptance complete; retain 9 Oct export/12 Oct handover if launching 6 Oct, or have the Owner confirm revised payroll dates for a 14 Oct start |
| By 10 Oct | Go/no-go 1 and training | Reviewed source merged, hosted settings/security/backups checked, support/rollback plan ready, approved production prerequisites resolved |
| 11–14 Oct | Freeze 11 Oct 18:00; load 12 Oct; buffer 13 Oct; soft start 14 Oct | Delta list controlled; production counts and five classes checked; admin and three teachers sign in on phones and verify their week; go/no-go 2 passes |
| First two weeks live | Daily support and shadow-pay monitoring | Twice-daily health checks; late/returned reports followed up; rollback remains available |
| Following acceptance | Reconciliation, bounded reads, then expansion | R19 September totals reconcile; pay remains shadow until accepted; volume gate passes before history and student/parent rollout |

R18 is not complete merely because a CSV button exists: the current generic export includes all approved reports, without the planned pay-period filtering/duration column. Prepare and test that bounded change separately, then get Owner/payroll acceptance. R19 remains a separate totals reconciliation; do not invent pay rates.

Privacy/legal/purge work stays paused under the Owner's 30 September decision. At the launch gate the Owner resolves the applicable DATA_RULES prerequisite before a real cloud load; a pause does not silently waive it. The resolved PC leave-as-is decision is not reopened.

## Scale plan for 100–1000 daily users

The new list solves finding/managing hundreds of classes and bounds rendered rows. It does not prove concurrent-user capacity: `useOps` still reads 19 operations tables (18 in full; audit limited to 200), plus admin references/settings, and refetches them after saves.

1. Agree expected peak simultaneous staff/users; daily user count alone is not a concurrency target.
2. In R17, measure cold/warm loads, save latency, query count/bytes and errors at realistic synthetic volume, including weak staff devices.
3. Before history or larger rollout, use branch/search/page reads for class summaries, separate selected-class detail reads, calendar date windows and selective cache invalidation. Add indexes only where measurements justify them, with the schema owner reviewing migrations.
4. Load-test the agreed peak and monitor the pilot before expanding accounts/features. Retain the existing React/Supabase architecture unless measured limits require a change.

Recommended next task after UI approval: freeze the reviewed build and prepare the exact Owner-led TEST/R17 session, while the Owner/admin supplies the remaining private decisions. Do not start more student/reward features during that gate.

The class browser remains on its task branch pending Owner approval/merge under TEAM_SETUP section 5.4. The proposed dates above need Owner confirmation; no cloud deploy or real-data load was performed.

Sources: [MIGRATION_PLAN](../MIGRATION_PLAN.md) sections 3–4, 7–10; [DATA_RULES](../DATA_RULES.md) rules 7–9, 21, 24, 33–34; [OWNER_TODO](../OWNER_TODO.md); [R17 runbook](../runbooks/r17-rehearsal.md).
