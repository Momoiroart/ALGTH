# Meeting editing and booking clarity

The admin meeting dialog now exposes **Reschedule or edit this meeting** directly. Its class, original Bangkok time and single-meeting scope appear before the fields; the class setup link handles class defaults/course changes separately.

1. Make changes. Choose a start and duration in minutes; the end is calculated. Moving the start retains the current duration, including moves across dates. Reset restores the persisted meeting values locally.
2. Review changes. The existing server conflict preview freezes the draft. A before/after table lists date/time, teacher, room, selected sharing and mixed-pay choice. Changed values have a text label and border. Overlap options are optional disclosure; any selected sharing/mixing keeps them open. Travel warnings still require acknowledgment.
3. Save meeting. Only the checked server path saves. Retry after a lost response retains its request ID and choices; stale previews require checking again.

New booking explicitly says it adds meetings. Numbered setup, dates and review guidance explains that newly selected dates inherit the usual settings; already-selected drafts change only when bulk Apply is used. Individual overrides remain.

## Owner return: date range means multiple existing meetings

The Owner intentionally entered October 14–28 to make bulk changes. The old editor interpreted it as a continuous single meeting, reaching overlaps in another pay period. **What do you want to change?** now offers **This meeting** and **Meetings in a date range**. Drafts remain mounted when switching scope.

Range editing fetches the exact scheduled occurrences of this class across an inclusive Bangkok date range, independently of the currently displayed calendar month. It refuses more than 60 rows instead of truncating. The admin can deselect dates and explicitly check which teacher, room, sharing and mixing values to copy. All dates, starts and durations stay unchanged. Each occurrence mixes with its own overlapping classes; the range is not one cross-period mixed-pay group.

Migration `20261007113000_session_range_edit.sql` adds a private range planner and two authenticated, admin-guarded preview/save RPCs. Preview simulates the ordered existing checked edits inside a subtransaction and rolls them all back, including audit/receipts. Save checks each expected snapshot in that same order and commits the whole range or rolls back the whole range. The parent and child request receipts support replay after a lost response. Existing grouped meetings are excluded from selection; submitted reports, locks, branch, room and pay protections remain server-enforced.

This migration has **not been applied**. The live range UI therefore reports that the backend update is required; ordinary single edits remain available. SQL and PL/pgSQL parse checks are syntax evidence only. `session_range_edit.test.sql` is reproducible Relief QA source for preview rollback, no receipts/audit from preview, per-occurrence groups across pay periods, exact selection, stale-second-row full rollback, preservation and idempotence. Real database compilation, tests, migration activation and browser/deck acceptance are still required before bulk saves become usable.

Accessibility: native labelled inputs, invalid-field semantics linked to announced feedback, keyboard focus indicators, semantic comparison table, non-colour change labels and 44px controls. Thai/English copy is provided. Actual screen-reader, browser and responsive acceptance remains Relief-owned; unit DOM checks alone do not certify it.

Builder checks: SessionEdit, IrregularBooking and calendar regression units; platform TypeScript; production Vite build. No database mutation/migration is needed.

Relief should check EN/TH desktop/tablet/phone: move across midnight, preserve duration, manually shorten/extend, reset, change only teacher/room, keyboard traversal and review focus, invalid dates, conflicts/mixing/sharing/travel, stale preview and uncertain-save retry. Ensure adjacent type/cancellation controls remain protected and non-admin permissions are unchanged.

Local preview: http://localhost:5181/login on the development PC. Student choice `demo.student.ready`; adult choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`. Every synthetic password is `LocalDemo!2026`. Admin authentication was verified during the preceding backend recovery; UI journeys and other role sign-ins are unverified for this source. Admin inspects the new editing flow; other roles are permission/regression checks.
