# P4 + P4·B class setup wizard — UI/UX Pro Max checklist (GPT self-check, 19 Nov)

Branch gpt/t1-p4-finish-1119. Skill: ui-ux-pro-max (Quick Reference §1-§9 + focused searches
"focus not obscured sticky footer", "error summary validation", "multi-step wizard progress", all --domain ux).
Measurements come from capture.cjs (report.json, 234 views = 12 sizes x TH/EN x states), probe-problem.cjs,
probe-clip.cjs and probe-done.cjs. "not checked" means not checked.

| # | Rule (skill id) | Result | Measured by |
|---|---|---|---|
| 1 | color-contrast 4.5:1 | PASS: min text contrast 5.29 across 234 views | capture.cjs minContrast |
| 2 | non-text contrast 3:1 (box edges) | PASS: min box edge 3.37 (was 1.9 before the host reset) | capture.cjs boxEdgeMin |
| 3 | focus-states | PASS: kit 3 px primary outline on chips, cards, boxes, buttons, rail cells | wizard.css; keyboard walk at 1440 (tabWalk) |
| 4 | focus-not-obscured (WCAG 2.2 AA) | PASS: scroll-margin = measured footer height + 16 px; after Next on a problem, focus AND the problem words sit above the footer 14/14 (7 sizes x TH/EN) | probe-problem.cjs (fixed f28e07c3) |
| 5 | keyboard-nav / visual order | PASS on step 1 at 1440 EN + TH: from the step heading, Tab goes campus -> course -> name -> code -> where pupils learn -> Save -> Next, then wraps to the page top; every stop has a visible ring (17/17). On step 1 the rail has no stops (steps ahead cannot be opened yet). Keyboard walk of steps 2-4 and other sizes: not checked | capture.cjs tabWalk |
| 6 | color-not-only | PASS: problems have words + warning picture (group lines got the picture at f28e07c3); ticks on chosen cards/chips; rail states have words for screen readers (done / now / not yet) | pictures + i18n stepState |
| 7 | aria-live-errors / status | PASS: footer status is role=status ("2 things to fix before you go on" / "All set"); a clash that appears after a pick is role=alert | kit WizardNav, ClashWarning |
| 8 | focus-management after failed Next | PASS: no summary box; focus goes to the first invalid choice, the footer line counts the problems (skill: "without a summary, focus the first invalid field") | probe-problem.cjs |
| 9 | touch-target-size 44 (staff) | PASS: no target under 44 px in any view; phone main button 48 px; rail cells 48 on phones | capture.cjs small[] |
| 10 | touch-spacing 8 px | PASS: chip gap 8-12, card gap 12-16 | CSS |
| 11 | loading-buttons / submit-feedback | PASS: Create shows the kit orbital loader, then the Confirmation; done buttons never disabled after Create (probe at every frame) | probe-done.cjs |
| 12 | horizontal-scroll | PASS: overflowX false in 234/234 views (375 to 3840tv) | capture.cjs overflowX |
| 13 | readable-font-size 16 | PASS: reading text >= 16 px in every view | capture.cjs minReadingFont |
| 14 | line-height (Thai body >= 1.5, headings >= 1.35) | PASS: thaiLowBody empty in every TH view; side headings set to 1.5 | capture.cjs thaiLowBody |
| 15 | truncation-strategy (no cut text) | PASS: date boxes and slot Length boxes cut "23 Nov 2026" (110%, 1280x609, TH 110%) and "90 minutes (usual)" (flexible 1440, 375) before 99d9415c; 99d9415c's container query then made the day-off box 0 px high after Add (regression, fixed cf62d358 with a plain wrap). Now 0 cut in 6 sizes x TH/EN x 4 modes, and the day-off box keeps its size after Add 8/8 | probe-clip.cjs, probe-dayoff.cjs |
| 16 | multi-step-progress | PASS: "Step x of 4" + 4 named rail cells, always visible (railVisible true in every view) | capture.cjs railVisible |
| 17 | escape-routes / back-behavior | PASS: Back on steps 2-4, All classes link, Save for later keeps the draft (draft restore tested in unit tests) | unit tests + pictures |
| 18 | form-autosave | PASS: Save for later button with its words on every size (phones too); draft restored on return | capture.cjs saveWords |
| 19 | input-labels / helper text | PASS: every box has a visible label; help lines under date, count, name, code ("Filled in: ... because ...") | pictures |
| 20 | primary-action (one main button) | PASS: one primary "Next: <step>" / "Create class" per step; Save and Back are outline | pictures |
| 21 | progressive-disclosure | PASS: only the chosen mode's fields show; Break chips only when meetings a day > 1 | pictures |
| 22 | reduced-motion | PASS (code): kit motion prefersCalm() (prefers-reduced-motion or data-motion=calm) skips the stepper; kit CSS has a reduce block. Live check with the media feature on: not checked | motion.ts, wizard.css |
| 23 | no-emoji-icons / icon-style-consistent | PASS: lucide-react only, stroke 1.75 (staff), aria-hidden beside words | code |
| 24 | color-semantic tokens | PASS: no raw hex in class-wizard.css / ClassWizard.tsx (Impeccable detect 0) | impeccable detect |
| 25 | container-width | PASS: wizard capped at 1480 px (2560 and 3840tv no longer sparse) | pictures |
| 26 | dark mode contrast | not checked (admin v2 has no dark theme switch in this build) | - |
| 27 | dynamic text size / 200% zoom | partly: 110% zoom laptop checked; 3840tv = Windows 200% (1920 CSS at DPR 2) checked; browser text-only zoom not checked | capture.cjs |
| 28 | native date picker | not checked by picture (opens the OS picker; value comes back in page words: unit tests) | unit tests |

| 29 | error-prevention / inline-validation (a plan that makes no meetings) | PASS after 08302597: 22:00 with 2 a day shows the reason in red, the marked time box and "1 thing to fix" at once, before Next (was silent until Next) | unit test + late pictures |
| 30 | fixed-element-offset / content-priority (short laptops) | PASS after bd6bdf54: the schedule footer names count + first day on laptops ("All set: 4 meetings from Mon 23 Nov"), so 1366x657 at 110% shows the plan while the boxes sit below; the footer is never taller than step 3 (16/16 views, TH+EN, 375 to 1536x753); phones keep the plain ready words | probe-foot.cjs |

| 31 | consistent kit controls | PASS after da6f2d5e: no home-made boxes left; time/day/length selects, counts and the meeting list are kit P4-j pieces (KIT_GATE PASS 01:06); counts have 44 px - / + named for their box | code + r8 pictures |

| 32 | focus-not-obscured on step 2 (phones) + error summary link | PASS after 40bcc7e0: late / pasttime after Next and after the footer count button: box + words above the footer and focused, 32/32 (375, 390, 110%, 1440; TH+EN) | probe-step2problem.cjs |

Open items for Relief: rows 5 (full keyboard walk), 22 (live reduced-motion), 26, 27 (text-only zoom), 28.
