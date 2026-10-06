# Operations workflow polish

Builder: GPT. Current branch: `gpt/ops-polish-round2`, based on `ef19c74` (includes `af53426`).
Scope: Relief's 5 October 00:43 polish, 00:55 unassigned-class follow-up, 01:54 round-2 findings 1–11 and 02:28 review return items 1–4. This branch stays outside the morning candidate until Relief completes its gate after the Owner's test.

## Changes to inspect

- Irregular booking labels the current round, visibly distinguishes disabled timing fields, and presents results in a focused callout. Errors/conflicts have a danger border/tint and explicit messages; all feedback keeps the primary focus ring. Conflict items retain native list semantics inside the existing live region; success retains its status text and primary tint.
- Manage-class eligibility and frozen-teacher refusals appear at the teacher selector and focus it after saving finishes. Duplicate-code refusals still focus the code field. Missing profile details are distinct from an unassigned teacher, and the saved teacher ID remains selected.
- Operations tabs wrap only at tablet widths (640–1023 px); phones retain the horizontal strip and active-tab reveal. The operational-course picker echoes the full selected option, including its archived marker, only below 1024 px and only when assigned.
- Round meetings use a short Bangkok date with padded times. Both dates remain across midnight and both years across a year boundary. Full date text, visually hidden but available to assistive technology, and tooltips include the year; the compact visual span is hidden from assistive technology to avoid reading both versions. The time element has no aria-label. Booking legends can wrap inside their border.
- All four pay surfaces share the same baht-symbol formatter; no calculation or rate changes. The Thai pay-course family, including quoted button names, consistently uses หลักสูตร. Algonova notes use a word joiner inside ราย\u2060ชื่อ to prevent Thai segmentation splitting that word. Default CSS wrapping values alone did not solve it.
- Teacher-removal guidance sits across the form grid, below its fields, and states that pupils stay in the class and existing meetings retain their teachers.

## Evidence and limits

Round 1 builder checks: operations unit suite **845/845 across 55 files**, TypeScript and production build passed. Round 2: **859/859 across 55 files**, TypeScript and production build passed after the final copy/date changes. Build uses only a synthetic local URL/key. Existing Luau browser externalization and large-chunk warnings remain. No database or browser checks were run by GPT; device layout, visual focus visibility and full booking flows await Relief.

The teacher feedback regression was reproduced in isolated React DOM: teacher rejection left focus on Save while the duplicate-code control case passed. The form routed only duplicate errors to fields and placed other messages under the code/actions area. Round 1 handled eligibility only; round 2 adds the frozen-teacher refusal. Initial fixture selectors were corrected to use the real Manage form before interpreting the reproduction. The earlier relaxed Thai hour assertion was incorrect: round 2 restores explicit padded clocks and tests that behavior rather than accepting the range formatter's output.

Round 2 reproduction ledger: the six affected test files fail in 20 cases before the fix, with 57 passing (frozen teacher, missing/unassigned facts and select labels, archived echo, compact range, feedback states, English currency). Eligibility and duplicate-code controls pass, and Thai currency cases pass: the defects are localized routing/formatting, not pay arithmetic. Separate date and clock formatting preserves leading zeroes without changing meeting instants. First and final operations runs both pass 859/859; the latter includes the final Thai text, accessible year and payroll-symbol assertions. A wrong relative path and then PowerShell-to-Python encoding prevented the copy substitutions initially; native UTF-8 file APIs completed them before that final run.

The previous checks covered eligibility but not frozen teachers, and treated absent profile details like an empty assignment. They also accepted each surface's own formatter instead of consistent user-visible output. New regressions cover these distinctions and retain the duplicate-code and nonempty-assignment controls. The layout observations still need Relief's 390 px/tablet/PC verification; passing DOM/formatter tests does not establish visual fit.

Reproduce from this branch's `platform/`: `pnpm exec vitest run apps/web/src/features/operations --maxWorkers=1 --reporter=dot`, then `pnpm typecheck` and `pnpm build` with the documented synthetic build configuration. Relief should also update its three deck observations listed in the 01:54 REVIEW and the remaining stale class-search reader.

`ops.classSearch` is retained for Relief's last reader, `tests/review/class-browser.review.ts:54`. The regular `tests/class-browser.spec.ts` already migrated in `c017ef5`. Removing the key waits for that review-reader update. Native input locale differences remain; this patch does not introduce a date picker.

This branch does not contain W5 or the account gate. Integrating W5 may touch `ClassesTab.tsx`; preserve its bulk section and this branch's teacher-field behavior. The 00:55 W3 items 3–6 are included through `ef19c74`.

## Review handoff

### 02:28 return: cause and reproduction

The error-state outline override introduced a non-primary ring; removing that override restores the existing primary rule while keeping the danger border/tint. The finder treated a missing profile as no assignment, unlike Manage; it now checks teacher_id first. Quick creation shares the same no-teacher label. The conflict list's alert role replaced its native list semantics, so it now relies on its existing focused/live parent. Full date text replaces the unsupported name on time without lengthening the visible date.

Reproduction: unchanged themeColors.test.ts failed 1/15 with exactly the danger-outline exception. The expanded TH/EN workspace tests reproduced the finder/quick-create differences (12 cases); the date-render test reproduced aria-label on time. The initial conflict assertion was inserted into the uncertain-save test by mistake; moving it to the preview-conflict path reproduced 2 failures/13 passes with role=alert, while the retry control stayed green. Source tracing isolated independent CSS, fallback and markup defects; no runtime flags or database state were involved.

Why the earlier check missed these: only operations tests were run, excluding the shared theme guard; teacher assertions covered Manage but not finder/quick-create; formatter output did not validate time semantics. The return runs the existing theme guard unchanged, extends the actual TH/EN workspace and meeting renders, and checks native conflict-list markup. Focused checks passed 81/81; the expanded TH/EN date file passed 9/9. A fake-DOM parent type then failed typecheck; the assertion now locates the typed feedback node and checks parent identity as well as its live attribute. Its final booking file passed 15/15, then typecheck and synthetic build passed. Existing bundle/externalization warnings remain; browser/assistive-technology behavior remains Relief's gate.

Return command from platform/: `pnpm exec vitest run apps/web/src/features/operations/ClassesTab.test.ts apps/web/src/features/operations/QuickClassCreate.test.ts apps/web/src/features/operations/IrregularBooking.test.ts apps/web/src/features/operations/ClassRoundDisclosure.test.ts apps/web/src/features/operations/domain.test.ts apps/web/src/features/shell/themeColors.test.ts --maxWorkers=1`, then typecheck/build. Relief retains its operations.spec and deck wording/selector updates from the 02:28 review.

Live baseline: http://127.0.0.1:5175/login, Relief's `relief/w-candidate` at `fb97aa5f`, with W1–W6. The current numbered deck is `D:/prototype1/review/2026-10-05_0150_ops-workflow/index.html` (18 steps / 164 images); it does **not** evidence this polish. Relief owns the served candidate; this branch has not been installed by GPT. Prior four-role checks do not verify these changes. Hosted preview is unchanged.

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing lesson entry; no operations controls |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing family view; no operations controls |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Class/course/round readability and unchanged reporting |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Teacher rejection focus, complete tablet tabs/course name, booking result callout and disabled fields |

All accounts are synthetic local fixtures. Relief should capture the accepted numbered TH/EN PC/tablet/phone review deck and confirm the actual source/build served. Database, physical device and hosted behavior remain unverified by this builder handoff. No merge, deployment or rule change is included.
