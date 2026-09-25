# Curriculum QA - 25 September 2026

## Result

Final full Chromium regression: **74 passed (53.8 seconds)** using `npx playwright test --workers=4`. No open browser findings in the audited scope.

## Intent and simpler approach

The revision teaches a sequence of predicting, tracing a worked example, building a requested sequence, and creating an independent variation. An ordered-block exercise with explicit limits is appropriate for this prototype; adding a simulated Python runtime would introduce behavior that the hardware API cannot reliably reproduce here. Tests verify sequence matching, not Python execution or learner mastery.

## New coverage

- All 12 lessons have mission context, annotated worked lines, a three-hint practice puzzle, and a creation challenge with three criteria.
- Each of the 12 practices rejects an unfinished attempt, accepts its defined sequence, and does not award lesson completion or write teacher-preview progress.
- Editing an accepted order invalidates the result. Attempts, hints, revealed-solution status, and drafts survive reload. Reset clears the arrangement and checked state while retaining help history.
- Revealing the worked solution does not immediately mark a sequence checked. Checking afterward labels the result assisted.
- Unknown block IDs and stale definition keys do not restore a successful checked state.
- Teacher preview leaves learner practice intact, including a same-lesson SPA history transition back to learner mode.
- Old written responses remain in the v1 archive and appear only through the learner's read-only Earlier saved response disclosure. Revised responses save independently to v2. Preview exposes neither legacy responses nor saved learner responses, and cannot overwrite them.
- Worked-example next/previous controls show the expected line explanation. Practice blocks can be reordered and removed using keyboard buttons.
- Expanded practice in all four themes passes automated axe WCAG 2 A/AA and 2.1 AA checks at 375px and has no document overflow.

The original 52 regression cases remain: all-lesson mobile steps and quizzes, coding-first entry, saved legacy progress/notes, theme persistence, accessibility, class administration, resource PDFs, and keyboard navigation. The worked-example code assertion was adapted from a preformatted block to the exact annotated line list; code coverage was retained.

## Visual inspection

Inspected the expanded builder at desktop and in all four mobile themes. The block bank, selected order, move/remove controls, help history, assisted-result feedback, and next-step controls remain readable without clipping. Generated captures: `test-results/practice-{theme}-{desktop,mobile}.png`. Screenshot artifacts are ignored by Git.

## Limits

This audit is a Chromium automated and targeted visual/keyboard review. It is not a child usability study, an educational-effectiveness measurement, a complete accessibility certification, or a physical robot test. Source accuracy, Python syntax, and expected trace review are documented separately by the content/audit agents. No result here claims that ordering blocks executes Python, establishes mastery, or evaluates free-form creations.
