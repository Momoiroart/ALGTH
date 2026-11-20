# Ops style fix: UI/UX Pro Max checklist (GPT self-check, 20 Nov)

Branch gpt/t1-ops-where-1120. Scope: operations.css page element defaults (every admin and teacher page) and the class
wizard footer. Rows are the skill's Quick Reference rules that this change can affect. "not checked" means not checked.

| # | Rule (skill id) | Result | Measured by |
|---|---|---|---|
| 1 | consistent components (one look per piece) | PASS: kit pieces now show the kit's own look on every ops page; no local copy of kit values left (wizard host reset removed, guard test) | style-diff.cjs, opsKitDefaults.test.ts |
| 2 | no regressions outside the target | PASS: 696 old/new page pairs, 0 non-wizard pixels changed | sweep.cjs, recheck.cjs |
| 3 | color-contrast 4.5:1 | PASS: wizard min text contrast 5.29 (240 views) | capture.cjs minContrast |
| 4 | non-text contrast 3:1 | PASS: wizard box edge min 3.37 | capture.cjs boxEdgeMin |
| 5 | touch-target-size 44 | PASS: 0 targets under 44 px in 240 wizard views | capture.cjs small[] |
| 6 | horizontal-scroll | PASS: 0 in 240 wizard views and 0 in the 348 TH page pairs (EN pages pixel-identical to old) | capture.cjs, sweep.cjs |
| 7 | fixed-element-offset / focus-not-obscured | PASS: wizard footer heights equal to the approved r9 in 240/240 views; after Next the problem box + words stay above the footer (14/14 step 1, 32/32 step 2) | capture.cjs foot, probe-problem, probe-step2problem |
| 8 | truncation / Thai word breaks | PASS: 0 cut text (probe-clip); Thai confirm status keeps the button name whole | probe-clip, pictures |
| 9 | line-height (Thai >= 1.5) | PASS: 0 Thai low line-height views | capture.cjs thaiLowBody |
| 10 | focus-states | PASS: title ring keyboard-only 16/16; kit focus rings unchanged | probe-titlering |
| 11 | loading-buttons | PASS: done buttons never disabled | probe-done |
| 12 | dark mode | not checked (admin v2 has no dark switch in this build) | - |
| 13 | keyboard walk of every ops page | not checked (no focus or tab-order code changed) | - |
