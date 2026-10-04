# Operations workflow polish

Builder: GPT. Branch: `gpt/ops-workflow-polish`, based on `67c1469`.
Scope: Relief's 5 October 00:43 P3 observations from the synthetic morning candidate.

## Changes to inspect

- Irregular booking labels the current round, visibly distinguishes disabled timing fields, and presents results in a focused callout. The existing focus/retry behavior is preserved.
- Manage-class teacher eligibility refusals appear at the teacher selector and focus it after saving finishes. Duplicate-code refusals still focus the code field.
- Operations tabs wrap on narrow layouts. The published-course picker displays the complete selected name below its native selector.
- Round meetings use one localized Bangkok date/time range, retaining both dates across midnight. Booking legends can wrap inside their border.
- Course rate displays use the baht symbol in both languages; no calculation or rate changes. Scoped Thai operations copy consistently uses class/course terminology; notes use natural Thai wrapping.

## Evidence and limits

Builder checks: operations unit suite **845/845 across 55 files**, TypeScript and production build passed. Build uses only a synthetic local URL/key. Existing Luau browser externalization and large-chunk warnings remain. No database or browser checks were run by GPT; device layout, visual focus visibility and full booking flows await Relief.

The teacher feedback regression was reproduced in isolated React DOM: teacher rejection left focus on Save while the duplicate-code control case passed. The form routed only duplicate errors to fields and placed other messages under the code/actions area. The fix adds teacher-specific error placement, description and focus; both cases now pass. Initial fixture selectors were corrected to use the real Manage form before interpreting the reproduction. The broad run also found an obsolete Thai expectation and locale-dependent hour padding; assertions now reflect the intended translation and actual Thai range formatting. Date coverage includes same-day compaction, Bangkok midnight and the Thai year.

`ops.classSearch` is retained because Relief's `tests/class-browser.spec.ts` and `tests/review/class-browser.review.ts` still read it. Relief can migrate those readers to the current class-browser copy before the obsolete key is removed. Native date/time locale differences remain; this patch does not introduce a date picker.

This branch does not contain W5. Integrating both changes may touch `ClassesTab.tsx`; preserve W5's bulk section and this branch's teacher field behavior. New W3 P3 requests from Relief at 00:55 are a separate follow-up.

## Review handoff

Live baseline: http://127.0.0.1:5175/login. Relief owns the served candidate; this build has not been installed by GPT. Prior four-role checks do not verify these changes. Hosted preview is unchanged.

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing lesson entry; no operations controls |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing family view; no operations controls |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Class/course/round readability and unchanged reporting |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Teacher rejection focus, complete tablet tabs/course name, booking result callout and disabled fields |

All accounts are synthetic local fixtures. Relief should capture the accepted numbered TH/EN PC/tablet/phone review deck and confirm the actual source/build served. Database, physical device and hosted behavior remain unverified by this builder handoff. No merge, deployment or rule change is included.
