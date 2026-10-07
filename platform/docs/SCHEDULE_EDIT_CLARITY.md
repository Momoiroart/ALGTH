# Meeting editing and booking clarity

The admin meeting dialog now exposes **Reschedule or edit this meeting** directly. Its class, original Bangkok time and single-meeting scope appear before the fields; the class setup link handles class defaults/course changes separately.

1. Make changes. Moving the start retains the current duration by default, including moves across dates. Uncheck the duration option to move only the start, or edit the end explicitly. Reset restores the persisted meeting values locally.
2. Review changes. The existing server conflict preview freezes the draft. A before/after table lists date/time, teacher, room, selected sharing and mixed-pay choice. Changed values have a text label and border. Overlap options are optional disclosure; any selected sharing/mixing keeps them open. Travel warnings still require acknowledgment.
3. Save meeting. Only the checked server path saves. Retry after a lost response retains its request ID and choices; stale previews require checking again.

New booking explicitly says it adds meetings. Numbered setup, dates and review guidance explains that newly selected dates inherit the usual settings; already-selected drafts change only when bulk Apply is used. Individual overrides remain.

Accessibility: native labelled inputs, invalid-field semantics linked to announced feedback, keyboard focus indicators, semantic comparison table, non-colour change labels and 44px controls. Thai/English copy is provided. Actual screen-reader, browser and responsive acceptance remains Relief-owned; unit DOM checks alone do not certify it.

Builder checks: SessionEdit, IrregularBooking and calendar regression units; platform TypeScript; production Vite build. No database mutation/migration is needed.

Relief should check EN/TH desktop/tablet/phone: move across midnight, preserve duration, manually shorten/extend, reset, change only teacher/room, keyboard traversal and review focus, invalid dates, conflicts/mixing/sharing/travel, stale preview and uncertain-save retry. Ensure adjacent type/cancellation controls remain protected and non-admin permissions are unchanged.

Local preview: http://localhost:5181/login on the development PC. Student choice `demo.student.ready`; adult choice parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`. Every synthetic password is `LocalDemo!2026`. Admin authentication was verified during the preceding backend recovery; UI journeys and other role sign-ins are unverified for this source. Admin inspects the new editing flow; other roles are permission/regression checks.
