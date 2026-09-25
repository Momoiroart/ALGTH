# Guided lessons QA - 25 September 2026

## Result

Final full regression: **50 passed (36.9 seconds)** via `npx playwright test --workers=4`. No open findings remain in the audited prototype scope.

## Scope

Audit of the 12 rewritten lessons and the guided LessonPlayer, following the approved child-friendly UI. Intent: short explanations, a place to predict or try, optional hints, and a useful recap, without claiming automatic grading of written work. The smaller implementation uses local written responses and native disclosures; it does not simulate Python execution.

## Verified behavior

- All 12 lessons include source references, valid quiz answers, quiz hints, and three-part recaps. All 48 teaching steps include hints; 45 include optional activities.
- Every teaching step, available code snippet, and final quiz was opened at 375px for all 12 lessons without JavaScript exceptions or document overflow.
- Responses survive reload. Opening hints and comparison answers does not complete lessons or change their progress.
- Recaps appear after correct quiz answers and remain available on reload. Optional remix disclosures open correctly.
- Teacher preview cannot change learner responses or notes. Written preview responses remain local to the preview.
- Expanded activities pass automated axe WCAG 2 A/AA and 2.1 AA checks in Space, Ocean, Sunshine, and Berry. Expanded recap and mobile code also pass.
- The reading task precedes the step sidebar on mobile. Initial activity, code example, correct-answer recap, and all four expanded theme variants were visually inspected.
- Existing theme persistence, learner progression, note storage, class management, teacher preview, account changes, source PDF links, and keyboard regressions remain covered.

## Finding fixed

A long Python example scrolled horizontally on mobile but its preformatted region was not keyboard-focusable. The code region now has tabIndex=0, a named region role, and a visible focus outline. A mobile axe regression test covers this case.

## Evidence and limits

Screenshots are generated under test-results: lesson-activity-desktop/mobile, lesson-code-desktop/mobile, lesson-recap, and activity-{theme}-desktop. These are ignored runtime artifacts.

This is a Chromium browser and targeted visual audit, not a child usability study or complete accessibility certification. Hardware execution, educational effectiveness, reading-age validation, multi-user persistence, and other browser engines are not verified here. Source/API review is documented separately by the lesson-content agent. Root reports production build and production dependency audit checks separately.
