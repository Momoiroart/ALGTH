# Class keyboard follow-up

Claude's 29 September 02:34 review identified one lost-focus path and a weak outline assertion. This bounded correction changes only `LogsTab.tsx` and the existing `calendar-cancel.spec.ts` scenario.

After keyboard activation removes the class-filter link, the surviving review heading receives focus. A previous-value ref limits this to the selected-to-cleared transition; initial mount and unrelated renders do not autofocus. The heading uses `tabIndex={-1}`, so it does not add a Tab stop.

The cancellation reason already had the correct focused appearance. Its regression now checks the solid 3px outline and 2px offset as well as the red 2px error border.

Verification:

- Baseline: one English desktop case failed exactly at the new review-heading focus assertion; the reason-outline checks passed. Its visible heading remained inactive after Enter removed the link. The log also records slow teardown under host memory pressure.
- Fixed, frozen source: **6/6** existing cases passed, English/Thai at 1440x900, 834x1112 and 390x844. Typecheck passed. No broad suite or SQL gate was repeated.
- All operational requests were intercepted with synthetic data; ordinary local Auth sign-in was used. No shared fixture writes, SQL, Edge, pay calculation or global CSS changes.
- Thai phone screenshots were visually inspected: the heading has a visible focus indicator; the error border and offset focus outline are both visible.

Review: http://127.0.0.1:5181/2026-09-29_class-keyboard-followup/index.html (14 before/after images, evidence logs, source diff and SHA-256 manifest). Live: http://127.0.0.1:5175/login. Inspect Admin Calendar -> submitted report -> keyboard “Show all submitted reports”; then an empty cancellation reason. Live seeded data may not contain these synthetic scenarios.

Every local synthetic account uses password `LocalDemo!2026`:

| Login choice | Username or email |
| --- | --- |
| Student | `demo.student.ready` |
| Parent, teacher or admin | `demo.parent.a@example.test` |
| Parent, teacher or admin | `demo.teacher.a@example.test` |
| Parent, teacher or admin | `demo.admin.a@example.test` |

The browser evidence is headless Microsoft Edge viewport emulation, not physical-device certification. Other roles are listed for navigation; this correction tests the admin path. Prior review decks remain unchanged.
