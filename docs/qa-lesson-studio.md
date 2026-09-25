# Embedded lesson studio QA - 25 September 2026

No unresolved application failure was found in this audited scope. There are 97 development Chromium checks covered successfully across the broad run and targeted reruns, plus one separate production check. This is not a claim that a single 97-test run was performed.

## Run accounting

- Initial embedded/standalone target: 22 passed (1.3 minutes).
- Broad development run: 94 passed, 2 failed (3.6 minutes). Both failures were obsolete expectations: the first lesson previously said code could not run, and the old mobile layout placed the step navigation after the reader. Tests now assert the new truthful simulation guidance and the agreed navigation-before-reader layout with Lesson mode selected.
- Seven-test follow-up: 6 passed, 1 failed (48.1 seconds). Both updated regression checks and all four embedded responsive-theme audits passed. The new real-clipboard check failed only because Windows returned CRLF rather than LF.
- Clipboard follow-up: 1 passed (19.9 seconds), comparing exact draft contents after newline normalization, checking the acknowledgement and unchanged learner progress.
- Root agent separately reports production lesson check: 1 passed (37.7 seconds including setup). The built lesson executed real Python math as 120, updated the simulated display, retained its /lesson URL, and made no CDN request. Root production build also passed.

## Coverage and evidence

The embedded tests execute real Pyodide, keep lesson instructions visible on desktop, retain the lesson route and step, preserve editor contents and results through step changes, and verify shared drafts across reload and the full studio round trip. Same-ID history navigation between preview and learner modes cannot expose or overwrite learner drafts. Worked-example and challenge replacements require confirmation. Three plan-only lessons retain their reader without a Python editor. Copy Python transfers the current draft without awarding progress.

Space, Ocean, Sunshine and Berry pass axe WCAG A/AA checks in tested desktop and 375px workspace states. Mobile controls expose their selected state, show the intended pane, have no horizontal overflow, and let keyboard Tab leave the editor. Screenshots were generated at 1440px and 375px; independent visual review inspected representative desktop and mobile themes, including refreshed Space and Berry mobile images. Instructions and editor are side by side on desktop, while mobile keeps readable single-column controls. Screenshot-only keyboard-focus artifacts were removed by blurring and returning to scroll origin before capture.

Evidence images: test-results/lesson-studio-{space,ocean,sunshine,berry}-{desktop,mobile}.png. These are generated artifacts, not committed design assets.

The broad run retains standalone runtime/error/timeout/recovery, malformed-result protection, worker-message spoofing, bounded console output, import/download, draft isolation, all 12 lesson flows, guided practice, teacher administration, source PDFs, themes and progress/notes regressions.

## Scope limits

Chromium automation and targeted visual/keyboard review only. No physical robot, USB/Bluetooth transfer, Walnut native app execution, other browser engines, screen-reader session, learner study or educational effectiveness test was performed. Clipboard denial is not separately exercised. The runtime is a learning simulator; passing these checks does not certify hardware behavior or a hostile-code sandbox.

## Reproduce

```sh
npx playwright test --workers=3
npm run test:production
```
