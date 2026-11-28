# Impeccable critique, Assessment A (Design Review), Part 2 r12

- Code HEAD: cb7703df (worktree relief-tester)
- Surfaces: `/learn` lobby and `/learn/courses` all-courses sea map
- Design system: design.md "Lantern Isles"
- Target for the map: `docs/plan/pictures/built/s-courses-sea-old.png`
- Reviewer: Assessment A (design director eye). Read only; no detector run; no other reviewer file read.
- Data notes applied: one course (Coding Knight) is expected; "Test Garden" and "CK Learner" are the synthetic account's own data; Lite drops images, shadows and blur by design; Thai phone tabs short words by design; phone lesson path keeps two 48 px rows by design.

## Pictures opened (29: target + 28 captures)

Target: `docs/plan/pictures/built/s-courses-sea-old.png`

All in `.scratch/part2-capture-r12/`:

Map (courses), 14:
1. courses-2560x1440-en-dark.png
2. courses-1920x1080-th-light.png
3. courses-1440x900-en-light.png
4. courses-1366x768-en-dark.png
5. courses-1366x768-th-light.png
6. courses-768x1024-th-light.png
7. courses-768x1024-en-dark.png
8. courses-390x844-en-dark.png
9. courses-375x812-th-light.png
10. courses-375x812-en-light.png
11. courses-1440x900-th-light-lite.png
12. courses-1440x900-en-dark-lite.png
13. courses-390x844-en-dark-lite.png
14. courses-390x844-th-light-lite.png

Lobby, 14:
15. lobby-2560x1440-th-light.png
16. lobby-1920x1080-en-dark.png
17. lobby-1440x900-en-light.png
18. lobby-1366x768-en-light.png
19. lobby-1366x768-th-dark.png
20. lobby-768x1024-en-light.png
21. lobby-768x1024-th-dark.png
22. lobby-390x844-en-dark.png
23. lobby-375x812-th-light.png
24. lobby-375x812-en-dark.png
25. lobby-1440x900-th-light-lite.png
26. lobby-1440x900-en-dark-lite.png
27. lobby-390x844-th-light-lite.png
28. lobby-390x844-en-dark-lite.png

Coverage: both pages, EN and TH, light and dark, every size (2560, 1920, 1440, 1366, 768, 390, 375) and Lite at 1440 and 390.

## Design-specificity verdict

Specific, not generic. The map keeps the target's chart grammar (A-F column letters, 1-4 row numbers, compass rose, a numbered plaque with progress, a dotted route from the learner's token to the island) and adds a real 3D Coding Knight island (tower lantern, purple flag). The lobby has a clear Lantern Isles identity: amethyst, cream plaques, gold "Next lesson" tab, lantern art on an indigo stage. Nothing reads as template SaaS.

Where it slips: the full-mode desktop/tablet map is plainer than the target. The target's parchment feel came from the sand frame, wave strokes, scattered islets and the sandy shoal; full mode drops the frame and waves (Lite and phone keep them), has no islets, and the large beige cloud masses on the right (column E) read as a torn stain or a cut-off landmass, not as clouds. The result is "one big island on a flat teal grid" rather than "a rich sea chart". Lite at desktop looks more like the target than full mode does.

## Nielsen heuristics (0-4)

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 4 | "0 of 12 done", level/XP, week ring with Today, lesson path "Lesson 1 of 5 · Module 1". |
| 2 | Match with the real world | 3 | Child words mostly plain ("Choose a course", "Play next lesson"). Thai mixes บทที่ / บทเรียนที่ / ชุดที่ for the same thing; course card says "เรียนต่อ: ชุดที่ 1 · จุดไฟให้แคมป์" (module label on a lesson). |
| 3 | User control and freedom | 3 | Pause, Move/Turn, arrows, reset on desktop. No visible Pause on the phone map (not checked whether it animates there). |
| 4 | Consistency and standards | 3 | Frame/waves present in Lite and phone but not full desktop/tablet; lesson naming differs between hero, path and course card. |
| 5 | Error prevention | 3 | Single clear primary per screen; camera reset available. |
| 6 | Recognition over recall | 4 | Plaque on the island, course bar repeats the selection with both actions. |
| 7 | Flexibility and efficiency | 3 | "Play next lesson" shortcut beside "Open course"; arrow buttons for keyboard. |
| 8 | Aesthetic and minimalist design | 3 | Lobby strong; map desktop sparse and the right-hand cloud mass is visual noise. |
| 9 | Help users recover | 3 | Not exercised (no error state captured): not checked. |
| 10 | Help and documentation | 3 | "?" in the top bar, one-line instruction under each title, "Drag the map to look around." |

Total 32/40.

## Cognitive load

- Map: low. One instruction, one selected course, two buttons. The camera toolbar (7 controls) is the heaviest element and sits on top of the chart at desktop; for Grade 5 learners it competes with the plaque. Phone and tablet trim it well.
- Lobby: moderate. Above the fold at 1366x768 a learner sees 4 cards (greeting, level, week, world) + Side quests + lesson path + hero + next-lesson card. The next step ("Continue") is still the single filled button and is above the fold at every size checked including 375x812, so the "what to do next" rule holds.
- "Where you are": map pages have the "My lessons" title and active Learn nav; the lobby has no page title (greeting replaces it) but the active Home nav/tab marks the place. Acceptable.

## Strengths

1. Map fully in view on open at 1366x768 (grid rows 1-4, compass, plaque, course bar and both buttons all visible) and at 375x812 (map + course bar + both buttons above the bottom bar).
2. Knight art shown on the map (3D island) and on the course card thumbnails (course bar, lobby "My courses" card at 2560).
3. Plaque and course bar stay cream with dark ink in dark mode: readable in both themes; dark-mode primary button switches to lilac fill with dark text, still clear.
4. Phone map is the closest match to the target: sand frame, wave strokes, grid, compass, plaque, route, token.
5. Lobby hero: one clear next action, gold "Next lesson" tab, lantern art with glow; the lesson path stepper shows progress at a glance.
6. Thai typography has room (no clipped tone marks seen in titles, plaques, tabs or buttons).

## Priority issues

**P1 - Desktop/tablet map is plainer than the target (rule 12: plainer = NEEDS WORK).** courses-1440x900-en-light, courses-1366x768-th-light, courses-1920x1080-th-light, courses-2560x1440-en-dark, courses-768x1024-th-light. Missing versus target: the sand/parchment frame, the wave strokes, scattered islets, the shoal. Lite (courses-1440x900-th-light-lite) and phone (courses-375x812-en-light) already have frame + waves, so full mode is the odd one out.

**P1 - Right-hand cloud masses read as a torn beige stain.** courses-1440x900-en-light (column E, rows 2-4), courses-1920x1080-th-light, courses-2560x1440-en-dark, courses-768x1024-en-dark (cut off by the right edge). Large flat beige shapes with heavy brown outline, no transparency, sitting on the grid; they look like land or a paper tear and draw the eye away from the course island.

**P2 - Plaque collides with the island tower.** courses-1366x768-en-dark and courses-1440x900-en-light: the plaque's pointer sits on the lantern top; at 768x1024 the plaque overlaps the grid column labels area. Lift the plaque or anchor it beside the tower.

**P2 - Camera toolbar covers the chart.** courses-1440x900-en-light, courses-1366x768-th-light: the Move/Turn/arrows/reset pill sits over row 4 and columns A-C, hiding row label 4's lane. Dock it in the strip below the map (next to "Drag the map to look around.") or shrink to icon-only.

**P2 - Thai lesson naming not consistent.** lobby-1366x768-th-dark (hero "บทที่ 1", path "บทเรียนที่ 1 จาก 5 · ชุดที่ 1"), lobby-2560x1440-th-light course card "เรียนต่อ: ชุดที่ 1 · จุดไฟให้แคมป์" (labels a lesson with the module number). Owner decision is "Lesson N": use one Thai form (บทเรียนที่ N) everywhere and "ชุด" only for modules.

**P2 - Lite lobby light: dark navy radial blob on lavender.** lobby-1440x900-th-light-lite. The lantern's dark circular vignette stays while the stage turns lavender; it reads as a hole in the card. Use a lavender-tint (or no) vignette in Lite light.

**P2 - Phone map has no Pause control.** courses-390x844-en-dark, courses-375x812-th-light. Desktop and tablet show Pause; phone does not. If the phone map animates (clouds, birds, token), a pause/stop control is needed (WCAG 2.2.2). Not checked whether it animates.

**P3 - Lesson path loses the star node at 768.** lobby-768x1024-en-light / lobby-768x1024-th-dark: path shows 1-4 then the label wraps to two lines ("Lesson 1 of 5 · / Module 1"); the star end node is gone. Put the label under the nodes as on phone.

**P3 - Tablet lobby: hero art pushed below the fold and detached chips.** lobby-768x1024-en-light: "Test Garden" chip and the discovery bubble float between the next-lesson card and the art. Group them inside the stage.

**P3 - Phone Thai wraps mid-phrase.** lobby-375x812-th-light: "อีก 200 XP ถึง / เลเวล 2", "อีก 100 XP เปิด / เกาะสวน". Use a non-breaking group for "เลเวล 2" and "เกาะสวน".

**P3 - Empty space at 2560.** courses-2560x1440-en-dark: map stops ~150 px above the bottom; lobby-2560x1440-th-light: My courses card leaves most of the row empty (expected with one course). Acceptable.

## Minor observations

- At 375x812 row label "1" sits tight under column label "A" (courses-375x812-en-light).
- Greeting wraps "Hello, CK / Learner" at 768 with space available (lobby-768x1024-en-light); the Side quests pill could go below the name.
- Dark-mode "Today" label in lilac on navy is small (lobby-1920x1080-en-dark); contrast looks fine but not measured.
- The 3D island is very large at 768 (fills columns B-E); a smaller zoom would show more sea and the cloud would not be cut.
- Light-mode hero is a dark indigo slab inside a light page; intentional "stage" and it works, but at 1920/2560 its left half is empty.
- Contrast values in this review are visual judgement only: not measured.

## Scores per view group (against target and plan)

| Group | Captures | Score | Below 90? |
|---|---|---|---|
| Map desktop (2560, 1920, 1440, 1366) | 1-5 | 84 | Yes |
| Map tablet (768) | 6-7 | 82 | Yes |
| Map phone (390, 375) | 8-10 | 90 | No (at the line) |
| Map Lite (1440, 390) | 11-14 | 88 | Yes |
| Lobby desktop | 15-19 | 90 | No (at the line) |
| Lobby tablet | 20-21 | 85 | Yes |
| Lobby phone | 22-24 | 89 | Yes |
| Lobby Lite | 25-28 | 86 | Yes |

## Changes to reach 90

**Map desktop (84 -> 90)**
1. Add the sand/parchment frame and wave strokes in full mode (same as Lite and phone).
2. Replace the right-hand beige cloud masses with smaller, softer, semi-transparent clouds, or move them off the grid edge.
3. Add 4-6 small decorative islets/rocks and a sandy shoal so the chart reads rich, not empty.
4. Move the camera toolbar off the chart (into the strip below) and lift the plaque clear of the tower.

**Map tablet (82 -> 90)**
1. Items 1-3 above.
2. Zoom the camera out so the island fills about half the width and no cloud is cut by the right edge.
3. Keep the plaque below the column-label row.

**Map Lite (88 -> 90)**
1. Show a static flat version of the islets/shoal so the chart is not one small island in a large empty sea.
2. Scale the island up modestly at 1440 (it is about 150 px wide in a 1170 px chart).

**Lobby tablet (85 -> 90)**
1. Put the lesson-path label under the nodes and keep the star node.
2. Keep the "Test Garden" chip and discovery bubble inside the stage with the art.
3. Let the greeting use one line (Side quests pill below or smaller).
4. Fix Thai lesson naming (one form, บทเรียนที่ N).

**Lobby phone (89 -> 90)**
1. Fix Thai lesson naming and the course-card "ชุดที่ 1 · <lesson name>" label.
2. Keep "เลเวล 2" and "เกาะสวน" from breaking mid-phrase.

**Lobby Lite (86 -> 90)**
1. Remove or re-tint the dark radial vignette behind the lantern on the lavender Lite-light stage.
2. Same Thai naming and tablet/phone fixes as above.

Groups at 90 (map phone, lobby desktop) pass only at the line; the Thai naming fix and the phone Pause check would give them margin.
