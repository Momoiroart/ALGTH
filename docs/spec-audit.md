# Independent specification audit

## Intent and simpler alternative

The app turns the two source PDFs into a usable learner workflow and provides the six teacher views from the prioritized design specifications, under Momoiro's teaching visual system. A local React application with structured lesson data and local persistence is sufficient for this first release; real school services or an AI backend would enlarge the scope without improving the requested prototype.

## Traces performed

- Learner navigation → lesson lookup → prior-lesson unlock check → progress mutation → localStorage → course summary/card render.
- Lesson step navigation → knowledge check → feedback → completion → next lesson.
- Teacher catalog → lesson preview → next/back behavior and learner progress side effects.
- Teacher class creation → validation → local persistence → class filtering and learner class options.
- Account row selection → batch open/close → persistence → status tracker aggregation.
- Course/tab selection → URL query state → filtered records and pagination.
- Brand rules → CSS tokens, fonts, mobile rules, source visibility, contrast-sensitive pairings.

## Findings resolved and rechecked

1. **Teacher preview changed learner progress and could not continue.** Resolved in `src/App.jsx:51`: `openLesson` now takes an explicit preview flag and mutates progress only when preview is false. `src/App.jsx:68` preserves preview for Next and returns to the teacher catalog on Back. `LessonPlayer` gates step/completion updates with `!preview`. The next preview therefore bypasses learner locks without changing learner completion.
2. **Class selection did not change the curriculum.** Resolved in `src/App.jsx:41-43` and `src/App.jsx:71`: assigned `Unit N` constrains available units, selecting a class changes the active unit/reset filters, and an effect enforces that assignment on history changes. Course cards and summary counts derive from the active unit. Personal progress remains shared across classes as explicitly stated by the demo.
3. **Brand captions were below the 11px floor.** Resolved in `src/styles.css`: labels and captions have been raised to at least 11px, and body text to 18px. Rechecked all explicit admin font sizes: the smallest is 13px. Teaching headings remain Pixelify Sans 700 and the palette remains rose/violet without gradients.
4. **Mobile source attribution was hidden.** Resolved by the final `.lesson-source` display rules in `src/styles.css:10-11`; source filenames and page references now remain present below 1000px.
5. **Invalid unit links and stored lesson steps could create inconsistent views.** `src/App.jsx:8` validates unit IDs; `src/App.jsx:83` clamps stored step to an integer within the lesson range.

## Admin corrections applied

- Added an accessible name to the learner-completion progress element.
- Made overflow tables keyboard-focusable labeled regions after the accessibility test exposed the Account Status Tracker failure.
- Corrected class/student dashboard counts to include classes assigned to all courses when a unit is selected.
- Reset class and unit filters when a course changes, and constrain class choices by grade/course.
- Keyed expandable assignment sections by category so open/closed state does not leak between categories.
- Normalized trailing-slash admin routes, corrected button shadows to 4px, and made account checkboxes 44px targets.
- Verified Admin JSX compilation with esbuild after edits.

## Scope adaptations

- Actual three-unit robotics curriculum replaces the unrelated observed Scratch/Python/C++ catalog and fixed seven-level inventory.
- Class analytics and assignment evaluation use honest empty states because the prototype has no submitted class assignments or timing telemetry. Account tracker rows are clearly labeled sample data.
- No original mascot asset was supplied; the product uses a typographic brand and original robotics motifs rather than claiming a replacement is the official face mark.
- Passwords, live student data, real account access, external messaging, and production auth are outside the local demo.

## Verdict

Ship the local prototype once the accompanying browser QA is green. All actionable findings from this independent source audit are resolved in code; no remaining blocker was found in the traced paths. Automated pass counts and screenshot verification belong in `docs/qa-report.md`; this source review does not substitute for runtime evidence.
