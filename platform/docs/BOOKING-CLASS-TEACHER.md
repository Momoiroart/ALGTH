# Class teacher while booking — Relief handoff

Owner scope: Relief's 5 October 08:10 approval/request, before W7. An admin booking a class without a class teacher can assign one in both weekly booking and Choose meeting dates. It remains an offer, not a new compulsory assignment policy.

## What changed

- A shared Thai/English panel warns that meeting assignment does not grant class management. Choose an active teacher and press **Save class teacher**, or keep it unassigned.
- A selected but unsaved choice, pending write or unknown result holds booking. Dates, time, room, pay and every meeting teacher stay in place. Saving the class teacher does not book meetings. A subsequent booking failure does not undo that class assignment.
- The writer updates only `classes.teacher_id` through the signed-in client's existing RLS, role/state/course-eligibility triggers. It filters org/class and `teacher_id IS NULL`; it cannot overwrite another admin's new assignment. No migration or new privileged writer.
- Known DB refusals use existing friendly copy at the field. Lost/malformed replies and zero affected rows recover by reading `id,teacher_id`; unknown recovery holds booking and exposes a read-only retry. No retry writes. A concurrent assignment is reported as already assigned, never as our successful save.
- Ref guards stop duplicate clicks and booking in the same event turn; keyed component lifetime prevents stale results appearing for another class/user/org. No booking payload is changed by this panel.

## Builder verification

Affected four-file suite: 54 passed. Typecheck passed. Build passed with invented build-only `sb_publishable_synthetic_builder_only` and loopback URL; this bundle is not a usable runtime candidate. Expected existing large-chunk / Luau module warnings remain.

First run: 52 passed / one timeout in network-recovery test. The pinned client retries GET network failures with backoff by default; writes were not retried. These recovery reads now explicitly disable automatic retry, matching the visible Check again action. Final canary checks prove one PATCH then one GET, even when both fail. Typecheck also caught two nullable guard reads, corrected before final verification.

No DB, HTTP integration, Playwright, physical-device or visual acceptance by GPT. Relief owns those gates and the standard numbered review deck. No merge, rollout or environment change.

## Relief scenarios

1. Admin → Calendar → weekly booking → synthetic unassigned class: visible warning, class-teacher selector/save, original required meeting-teacher selector still separate. Save Teacher A as class teacher while keeping Teacher B on the meeting; book and inspect both records.
2. Repeat in Choose meeting dates after selecting multiple dates across months with different teachers. The assignment must not alter any date, teacher, room, duration or pay choice. Verify Check and Book cannot run while saving/unknown/unsaved.
3. Keep unassigned; booking remains possible with an explicit meeting teacher. Assigned classes show no warning. No-active-teacher copy remains actionable.
4. Course-ineligible teacher (`22023`), schedule busy (`55P03`) and lost authorization (`42501`): friendly field message, focus there, no raw error text. Correct or clear the choice; inputs remain.
5. Lose a successful write response; recovery confirms once. Lose the recovery too; Check again performs only GET. Concurrent admin assignment must survive; no overwrite. Repeat-click and immediate-book attempts remain single-write.
6. Calendar/class/auth navigation during a pending response must not show it for a different class or identity. Keyboard focus, 44px targets, long Thai, light/dark, PC/tablet/phone, no page overflow. Refresh failure after a confirmed assignment must not erase the booking draft.
7. Existing weekly and irregular booking, conflicts/pay locks, own-teacher management and unassigned-class discovery still work. Teacher/student/parent have no new class-assignment control.

## Local baseline and accounts

Baseline URL: http://127.0.0.1:5175/login — Relief restored W1–W6 at 08:04; this change is not installed there. Relief's current 08:11 browser window uses its own test port. Do not replace the served app during that window.

| Role | Login choice | Username/email | Password | Inspect after Relief installs candidate |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Existing learning access; no assignment controls |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Existing family view; no assignment controls |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Class access after admin assignment; meeting assignments unchanged |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Both booking flows and recovery scenarios above |

All accounts are synthetic. Existing deck `D:/prototype1/review/2026-10-05_0150_ops-workflow/index.html` covers W1–W6, not this branch. Relief must supply the new pack-specific URL/accounts and independent evidence before the Owner merge question. Hosted preview is unchanged.

Review correction (Relief 5 October 12:07, item 8): this direct class-teacher assignment does NOT write an audit event. The earlier handoff overstated that behavior. This correction changes documentation only; adding a new audit path remains separate scope.
