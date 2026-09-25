# Kids UI QA - 25 September 2026

## Verdict

UI revision passes the current prototype audit. `npx playwright test --workers=4`: **33 passed (29.2 seconds)** in Chromium. No open UI findings remain in this scope. Lesson-content revision can proceed; this result predates that subsequent content work.

## Intent and approach

The request is a friendlier learning interface for ages 8-12, with selectable themes and softer shapes, while preserving learning behavior. Shared palette tokens and one preferences dialog are a smaller, more consistent solution than separate themed pages. The audit used the scrutinize and UI/UX Pro Max guidance.

## Verified

- Space, Ocean, Sunshine, and Berry selections update the page and survive reload.
- All four themes pass automated axe WCAG 2 A/AA and 2.1 AA rules on the classroom, first lesson, and open preferences dialog.
- Theme changes preserve learner progress and notes exactly.
- Preferences announce the selected choice, support keyboard navigation, close with Escape, and restore trigger focus. Native dialog focus may enter browser chrome; background app controls do not receive focus.
- Classroom and lesson pages fit a 375px viewport in every theme.
- Existing learner/admin regression checks pass: completion, wrong-answer retry, unlocking, notes, filters, preview isolation, class creation, account changes, PDF resources, keyboard navigation, and stored-state recovery.
- Visually inspected all four themes at 1440px desktop and 375px mobile. Rounded surfaces, readable typography, illustrative robots, visible primary actions, and stacked mobile layouts are consistent. No observed overlap or clipping.

Screenshots: `test-results/theme-{space,ocean,sunshine,berry}-{desktop,mobile}.png` (generated, ignored artifacts).

## Findings fixed and verified

- Lesson step dots had an aria-label on a generic div. The indicator now has an image role and passes axe.
- Berry selected chapter labels measured 4.46:1 contrast. Selected label colors were darkened and now pass.
- Several apostrophes had become literal question marks during source editing. The visible labels are corrected.
- Small captions and card text were increased during design review.

## Limits

This is a Chromium automated/visual audit, not testing with children or a complete accessibility certification. The audit does not establish educational effectiveness, reading age, Safari/Firefox compatibility, physical robot behavior, or backend/multi-user behavior. The independent lesson-content review follows this UI milestone.
