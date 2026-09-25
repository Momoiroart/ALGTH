# QA report - 25 September 2026

Independent audit used the scrutinize and UI/UX Pro Max skills. Goal: verify a source-based learning prototype with useful learner and teacher workflows. The smallest suitable implementation is a local browser prototype; authentication, shared classrooms, and robot execution are outside this delivery.

## Automated result

`npx playwright test --workers=4`: **27 passed (22.7 seconds)** in Chromium.

Coverage:
- Nine learner/admin routes render without JavaScript exceptions and pass automated axe WCAG 2 A/AA and 2.1 AA rules.
- Lesson reader and help dialog pass the same axe audit.
- First lesson requires sequential steps, rejects a wrong answer, accepts the correct answer, unlocks the next lesson, and retains progress after reload.
- Lesson notes persist and appear in My notebook; completed filtering returns the completed lesson.
- Unit filtering survives URL reload, locked lesson deep links stay locked, and assigned classes show their scoped unit.
- Teacher preview advances without changing learner progress.
- Class creation, search, reload, duplicate validation, cancellation, account batch changes, tracker counts, assignment empty states, and browser history work.
- Both source links return actual PDF bytes.
- Keyboard skip link, modal Escape/focus return, and closed mobile navigation focus behavior work.
- Main pages have no document horizontal overflow at 375, 768, and 1440 CSS pixels.
- Invalid unit URLs and a negative saved lesson step recover without crashing.

## Findings fixed and retested

- Scrollable admin account table was inaccessible by keyboard; its region is now focusable and named.
- Teacher preview wrote learner progress and could not continue; preview is now isolated and advances.
- Scoped class selection displayed a unit-2 selector while rendering unit-1 lessons; selector and content now agree.
- Closed mobile sidebar links remained keyboard focusable; hidden navigation is now removed from focus flow.
- Invalid URL units and negative stored steps are normalized.

## Visual inspection

Inspected full-page classroom screenshots at desktop and 375px mobile. Confirmed brand paper/wine/blush palette, hard borders, offset shadows, pixel artwork, clear lesson hierarchy, and a single-column mobile layout. Screenshots are generated under `test-results/classroom-desktop.png` and `test-results/classroom-mobile.png` (ignored artifacts). The mobile hero caption overlap was fixed with normal-flow layout and visually rechecked. The targeted lesson/help accessibility and screenshot test passed again after that CSS change (1 passed, 6.8 seconds). No open findings remain within this audited prototype scope.

## Limits

This is an automated Chromium audit with targeted visual/keyboard inspection, not a full accessibility certification. Safari/Firefox, assistive-technology sessions, physical robot execution, backend authentication, and multi-user synchronization were not tested. Source accuracy is covered separately by the content audit. The root implementation agent reports the final production build passed and npm audit --omit=dev returned 0 vulnerabilities.
