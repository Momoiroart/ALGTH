# Code studio QA — 25 September 2026

All checks in the implemented scope pass after the fixes below. Independent agents supplied simulator tests, browser tests, and source review; the root agent completed integration, additional recovery/production tests, final execution, and visual inspection.

| Check | Result |
| --- | --- |
| Development Chromium checks | 87 passing across the final broad run and targeted rerun |
| Production Chromium runtime test | 1 passed |
| Python model semantics and curriculum examples | 13 passed |
| Node result-boundary tests | 8 passed |
| Production build | Passed; editor split into a lazy chunk |
| Staged whitespace check | Passed |

## Coverage

- Real Pyodide execution: lesson starter, loops, branches, sensor changes, math standard-library import, screen state and console output.
- Syntax errors with line focus, unsupported modules, startup download failure, error recovery, stop, infinite-loop timeout, fresh interpreters, and project-change cancellation.
- Malformed Python-owned state does not crash React. Forged ordinary worker messages do not renew the timeout. Console output is bounded.
- Separate lesson drafts survive reload; preview cannot read/overwrite learner code, including same-route browser-history changes. Runs do not change lesson progress.
- Reset/import replacement confirmation, invalid file type handling, and downloaded file contents.
- Four themes at desktop and 375px mobile: no axe WCAG A/AA findings in the tested studio states, no horizontal overflow, keyboard Tab exit from the editor, and screenshots.
- All original 74 learning/admin/theme checks remain covered, including every step and quiz of all 12 lessons.
- Production `/python/` assets return real files; the built application executes `math.factorial(5)` as `120` and writes to the simulated display. No external network request was observed during that test.

## Findings resolved and run accounting

The first broad run had 83/85 passes. It found a real 3px mobile overflow caused by the new lesson-launch button and a test still expecting the former Back-button label. The responsive heading was fixed and the test aligned with the final label. A targeted four-test run passed, including both fixes and additional output/startup recovery checks.

The final 87-test broad run had 83 successes and four **test artifact cleanup** errors. Development and production Playwright processes initially shared `test-results`, causing missing trace files (`ENOENT`) during context cleanup; these were not application assertion failures. The configurations now use separate `test-results/development` and `test-results/production` folders. All four affected development checks passed on targeted rerun (13.9 seconds); the production check passed separately (43.4 seconds including setup). There are no unresolved failures in this audited scope. The whole 87-test suite was not repeated after that output-folder-only correction.

Source/runtime findings and their reproduction evidence are recorded in `audit-ide.md`. Final mobile/desktop screenshots were visually inspected. Earlier desktop screenshots included an executed program; final captures also verified the empty/ready workspace and lesson starter.

## Reproduce

```sh
npm test -- --workers=4
npm run test:production
npm run test:simulation
npm run test:boundaries
npm run build
```

For production QA, stop any stale preview at port 4175 or rebuild before reusing it. CI starts a fresh server/build. Generated runtime files are prepared automatically.

## Limits

This is Chromium automation and targeted visual/keyboard review, not testing with children, assistive-technology sessions, other browser engines, or a complete accessibility certification. No physical robot, Bluetooth transport, USB upload, firmware compatibility, or educational effectiveness was tested. The local worker is not an adversarial sandbox; see `ide.md`. The modeled Ultra hardware must not be treated as standard AlphaPi Buggy compatibility.

The previous version (`c30a413`) is preserved in the verified complete-history bundle `backups/20260925-before-code-studio/before-code-studio.bundle`. Browser-local drafts and progress are outside Git backups. No remote push was performed.
