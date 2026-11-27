# Impeccable critique - Assessment A: Design Review (r10)

Surfaces: /learn lobby and /learn/courses (sea map). Code HEAD 6b85e07a, worktree relief-tester.
Design system: design.md "Lantern Isles". Target for the map: docs/plan/pictures/built/s-courses-sea-old.png.
Detector not run (as instructed). No other reviewer file read.

## Pictures opened (24 + target)

Target: docs/plan/pictures/built/s-courses-sea-old.png

Map (courses), from .scratch/part2-capture-r10/:
1. courses-1366x768-en-light.png
2. courses-1366x768-th-dark.png
3. courses-1920x1080-en-dark.png
4. courses-2560x1440-th-light.png
5. courses-1440x900-en-light.png
6. courses-768x1024-th-light.png
7. courses-768x1024-en-dark.png
8. courses-375x812-en-light.png
9. courses-375x812-th-dark.png
10. courses-390x844-en-light-lite.png
11. courses-390x844-th-dark-lite.png
12. courses-1440x900-th-dark-lite.png
13. courses-1440x900-en-light-lite.png

Lobby:
14. lobby-1366x768-en-light.png
15. lobby-1366x768-th-dark.png
16. lobby-1920x1080-th-dark.png
17. lobby-2560x1440-en-light.png
18. lobby-1440x900-th-light.png
19. lobby-768x1024-en-light.png
20. lobby-768x1024-th-dark.png
21. lobby-375x812-th-light.png
22. lobby-375x812-en-dark.png
23. lobby-390x844-en-dark.png
24. lobby-390x844-th-light-lite.png
25. lobby-1440x900-en-dark-lite.png

Not opened: 1920 TH-light / EN-light courses, 2560 EN courses, 390 non-lite TH courses, 1440 EN-light lobby, 1920 EN lobby, 2560 TH lobby, other lite variants (EN-light-lite lobby 1440, TH-dark-lite lobby 390 etc.). Scores for those views are inferred from siblings, not looked at.

## Design-specificity verdict

Specific, not generic. The map is clearly this product: lettered/numbered chart grid with paper chips, compass rose, a 3D Knight tower island with a flag, the learner's avatar with a dotted route to it, and a plaque label "1 Coding Knight / 0 of 12 done". The lobby uses the Lantern Isles palette (Sunlit Paper, Amethyst, ink), a real lantern illustration and a companion sprite. It does not read as a template dashboard.
Against the target, though, the full-mode map has lost the *old parchment chart* feel: the target is warm paper + ink lines + a sandy coast + plaques on routes; the live map is a flat teal sea under a grey vignette with grey grid lines and no paper frame. Oddly, the Lite map (tan frame, ink wave marks) is closer to the target than the full one.

## Nielsen heuristics (0-4)

| Heuristic | Map | Lobby | Note |
|---|---|---|---|
| Visibility of system status | 4 | 3 | "0 of 12 done" on plaque and bar; lobby stepper "Lesson 1 of 5 · Module 1" clear, but today's ring on the week row is unlabeled |
| Match with real world | 3 | 3 | Child words OK ("Choose a course", "Open course", "Play next lesson", "Continue"). "Rotate" mode is not a child concept |
| User control and freedom | 3 | 4 | Pause, arrows, reset exist, but below the fold at 1366-1920 |
| Consistency and standards | 3 | 3 | Map style differs a lot between full and Lite/phone; week days drawn as empty checkboxes |
| Error prevention | 4 | 4 | One clear primary per screen |
| Recognition over recall | 3 | 3 | Phone map drops the "Tap a course, then press Open course" line; phone Side quests becomes an icon + badge only |
| Flexibility and efficiency | 4 | 4 | "Play next lesson" shortcut beside "Open course" is good |
| Aesthetic and minimalist | 3 | 2 | Lobby hero at 1920/2560 is a huge empty purple field with the task card pushed into the bottom-right corner |
| Help users recover | 3 | 3 | Not exercised in captures |
| Help and documentation | 3 | 3 | "?" button present; "Drag the map to look around." hint |

## Cognitive load

Map: low. One course, one plaque, one action bar with two buttons. The extra Move/Rotate toggle and arrow pad add load without benefit for a Grade 5 learner.
Lobby: medium. Above the fold competes: greeting, Side quests (4), Level/XP, week row, My world, lesson stepper, "Test Garden" chip, discovery bubble, Next lesson card. The one action that matters (Continue) is visible at every size checked, which saves it, but on desktop the eye travels from the top-left greeting to a card in the bottom-right corner.

## Strengths

- Map in view on open at 1366x768 and 375x812 with the action bar ("Play next lesson" / "Open course") also in view (courses-1366x768-en-light, courses-375x812-en-light).
- Knight course art shown: tower island on the map, thumbnail in the action bar; Knight course card on the lobby at 2560 (lobby-2560x1440-en-light).
- "Lesson 1 · Light the camp" uses the Owner's "Lesson N" wording; no "Set sail"/"Stage"/"Island N" seen.
- Dark mode text contrast reads well everywhere I looked; light-text on lavender primary in dark is readable (dark text on lavender).
- Thai fits: no clipped Thai in headings, comfortable line height, tabs keep one height when Thai wraps (lobby-375x812-th-light).
- Phone layout is tight and purposeful: map, plaque, two buttons, nav.

## Priority issues

**P1**
1. Map full mode lost the parchment-chart character of the target (courses-1440x900-en-light, courses-1920x1080-en-dark vs s-courses-sea-old.png): no paper frame, grey grid instead of ink lines, heavy grey vignette, no coast/sand, no plaques on routes. Plan says keep it and make it richer.
2. Decorative islets read as green lily pads / ponds with thick outlines, and the top row is cut by the map's top edge with the course plaque overlapping them (courses-1440x900-en-light C1-D1, courses-768x1024-en-dark, courses-2560x1440-th-light). They pull attention from the real course island.
3. Lobby hero at large sizes is mostly empty; Next lesson card sits in the extreme bottom-right, Continue at y~1030 of 1080 (lobby-1920x1080-th-dark, lobby-2560x1440-en-light).

**P2**
4. Island render looks soft/upscaled at 1920 and 2560 (courses-1920x1080-en-dark, courses-2560x1440-th-light): edges and outline blur.
5. Move/Rotate toggle and arrow pad are cut below the fold at 1366, 1440, 1920 and 768 (only fully seen at 2560). Either put compact controls inside the map corner or drop Rotate for learners.
6. Phone map drops the "Tap a course on the map, then press Open course." instruction and the drag hint (courses-375x812-en-light, courses-390x844-th-dark-lite) - phone users get the least guidance.
7. Tablet map crops an island at the left edge and a cloud at the bottom-left (courses-768x1024-th-light, courses-768x1024-en-dark).
8. Phone lobby turns Side quests into an unlabeled sparkle icon + "4" badge (lobby-375x812-th-light, lobby-390x844-en-dark).
9. Lite map is very sparse: one small island in a large empty sea (courses-1440x900-en-light-lite, courses-1440x900-th-dark-lite).
10. "Test Garden" chip and discovery bubble float detached from the Next lesson card; on phone they sit half under the bottom nav (lobby-390x844-en-dark, lobby-390x844-th-light-lite).

**P3**
11. Week row days drawn as empty square checkboxes; today's ring unlabeled (all lobby).
12. Orphan wraps: "อีก 200 XP ถึงเลเวล / 2", "เปิดเกาะ / สวน" (lobby-375x812-th-light); "Hello, CK / Learner" at 768 EN (lobby-768x1024-en-light).
13. Stepper label "Lesson 1 of 5 · Module 1" has a dotted underline that looks like a link.
14. Lobby says "Lesson 1 of 5" (module) while the map says "0 of 12 done" (course): two different counts with no unit cue for a child.

## Minor observations

- Grid chips (A-F, 1-4) are crisp and legible in both themes.
- Compass rose is a good anchor; could carry the chart title cartouche of the target.
- Dark mode map keeps the light sea; fine, but the grey vignette is heavier there.
- "Pause" button wording fine; at 768 TH it shortens to "หยุด", consistent.

## Scores per view group (against target + plan)

| Group | Score | Below 90? |
|---|---|---|
| Map desktop (1366-2560) | 84 | Yes |
| Map tablet (768) | 84 | Yes |
| Map phone (375/390) | 87 | Yes |
| Map Lite (1440/390) | 83 | Yes |
| Lobby desktop (1366-2560) | 85 | Yes |
| Lobby tablet (768) | 88 | Yes |
| Lobby phone (375/390) | 87 | Yes |
| Lobby Lite (1440/390) | 87 | Yes |

## Changes to reach 90

Map desktop: (a) paper chart treatment in full mode: parchment frame like Lite, ink-brown grid lines, lighter vignette, a sandy coast shape and wave marks as in the target; (b) replace the green lily-pad islets with small real islet art, keep them clear of the top edge and the plaque; (c) render the island sharp at device pixel ratio at 1920/2560; (d) add target richness: dotted sea route(s) and a chart title cartouche near the compass; (e) bring pan controls into the map corner (or drop Rotate) so nothing is cut.
Map tablet: (a)-(e) plus fit the scene so no island or cloud is cropped at the left/bottom edge.
Map phone: add the one-line "Tap a course, then press Open course" under the title; a couple of small islets and the dotted route made a little bolder so the chart is not a lone island.
Map Lite: add cheap flat vector islets, sea route dashes and a cartouche so the chart is not empty sea; keep the frame.
Lobby desktop: cap hero height at large sizes and move the Next lesson card to sit beside the lantern (vertically centred), attach the Test Garden chip + bubble to that card; label today on the week row and use dots/day pills rather than checkboxes; remove the link-like underline on the stepper.
Lobby tablet: stop the greeting wrapping (move Side quests below the name or reduce heading size at 768); week row as above.
Lobby phone: give Side quests a text label (or a small label under the icon); fix orphan wraps with non-breaking spaces ("เลเวล 2", "เกาะสวน"); keep the chip/bubble out from under the bottom nav.
Lobby Lite: same as lobby desktop/phone fixes; give the flat hero a soft paper or amethyst pattern so the empty field reads as intentional.
