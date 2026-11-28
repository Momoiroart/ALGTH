# Impeccable Assessment A, round r14: /learn lobby + /learn/courses (Coding Knight learner)

Method: Assessment A only (independent design review from captures; no detector, no live browser). Code head a290d643, branch relief/tester-1120. Skills applied: impeccable critique (reference/critique.md), ui-ux-pro-max quick reference (accessibility, touch, layout, type, navigation). Design system: design.md "Lantern Isles". Token names and raw radii in code were NOT checked (picture-only review).

## Pictures opened (every one looked at personally)

Target: `C:/prototype1/docs/plan/pictures/built/s-courses-sea-old.png`

All 18 sheets in `.scratch/part2-capture-r14/sheets/`:
courses-2560x1440, courses-1920x1080, courses-1440x900, courses-1366x768, courses-768x1024, courses-390x844, courses-375x812, courses-1440x900-lite, courses-390x844-lite, lobby-2560x1440, lobby-1920x1080, lobby-1440x900, lobby-1366x768, lobby-768x1024, lobby-390x844, lobby-375x812, lobby-1440x900-lite, lobby-390x844-lite.

Full-size captures in `.impeccable/critique/learn/part2-final/captures-r14/`:
courses-1440x900-en-light, courses-375x812-th-light, courses-375x812-en-light (crop, top-left labels), courses-390x844-en-light (crop, right frame edge), courses-768x1024-en-light (crop, Pong pin), lobby-1440x900-en-dark-lite, lobby-1440x900-th-light-lite, lobby-390x844-th-light (crop, Today ring), classic-courses-1440x900-en.

Run note: `classic-courses-1440x900-en.png` shows the Thai UI although its name says `en`. Capture naming problem, not a product defect.

## r13 open list: status

| # | r13 item | Status | Picture |
|---|---|---|---|
| 1 | Lite lobby lantern = hard navy square | CLOSED in Lite light (now a rounded tile with a sand frame). STILL OPEN in Lite dark: hard-edged navy band, flush with the hero top and bottom, a different navy from the panel | lobby-1440x900-th-light-lite (closed); lobby-1440x900-en-dark-lite (open) |
| 2 | Map plainer than target | MOSTLY CLOSED: dashed sea routes, rhumb lines from the compass, dashed shoals, wave marks are now there. STILL OPEN: frame is a flat tan stroke, no aged-paper edge | courses-1440x900-en-light |
| 3 | Plaque covers lantern tower (1366/1440/768) | CLOSED at 1366/1440 (plaque sits right of the tower). At 768 the plaque tail touches the lantern cap but does not cover the tower | courses-1366x768 sheet, courses-1440x900-en-light, courses-768x1024 sheet |
| 4 | Paper clouds cut at frame, crowding column letters | CLOSED: clouds are small and inside the frame; none crowd A-F | courses-390x844-en-light (crop), courses-1440x900-en-light |
| 5 | Pong pin has no "You are here" | CLOSED: label on every size, TH "อยู่ตรงนี้". New problem at 768, see F1 | all courses sheets |
| 6 | Mixed names Module/units; Play next lesson/Continue | CLOSED: "Module" / "ชุด" and "Continue" / "ไปต่อ" are used on both pages | lobby-1440x900 sheet, courses-1440x900 sheet |
| 7 | Header "Learn" pill looks active on Home | CLOSED: plain outline button, same weight as Sign out (but it duplicates the rail, see F10) | lobby-1440x900-th-light-lite |
| 8 | Old tokens / raw radii; Thai "วันนี้" touching ring; 375 labels crowded | Tokens: NOT CHECKED (no code read). "วันนี้": STILL OPEN (tone mark touches the ring outline). 375 labels: MOSTLY CLOSED (readable, about 6 px gaps), but the plaque now sits on the lantern cap (F7) | lobby-390x844-th-light (crop), courses-375x812-en-light (crop) |

## Frozen defect list (complete)

| ID | Tag | Sev | Finding | Where visible |
|---|---|---|---|---|
| F1 | REGRESSION | P2 | At 768 the new "You are here" label sits on top of the row "3" grid badge; the badge covers the label's left corner. | courses-768x1024-en-light/-dark/-th-light/-th-dark (sheet courses-768x1024) |
| F2 | MOCK-MISMATCH | P2 | Lite dark lobby: the lantern art is a hard-edged rectangle running the full hero height, no radius at top and bottom, a different navy from the panel. Breaks Friendly Silhouette (no corner under 12 px) and looks like a broken image. | lobby-1440x900-en-dark-lite, lobby-1440x900-th-dark-lite |
| F3 | MOCK-MISMATCH | P2 | The lobby hero shows a "Test Garden" chip and a garden sprout saying "Your first discovery is waiting!" on a Coding Knight lantern scene. The word "Test" is a fixture name shown to a child, and the garden theme does not match the CK camp story. | all lobby captures (e.g. lobby-1366x768 sheet, lobby-390x844 sheet bottom) |
| F4 | MOCK-MISMATCH | P2 | The sea reads empty. The target is an archipelago: several islands, numbered plaques, and routes that join islands. Live has one island; the dashed routes end at nothing. PRODUCT.md asks for "the original sea of islands, redesigned richer". Show the other courses as locked/misty islands, or at least route ends at shore features. | courses-2560x1440, courses-1920x1080, courses-1440x900-en-light |
| F5 | MOCK-MISMATCH | P3 | Thai "วันนี้" under the Today ring: the upper tone mark touches the ring outline (no clearance). Add 4-6 px gap. | lobby-390x844-th-light (crop), lobby-768x1024 sheet TH, lobby-375x812 sheet TH, lobby-1440x900-th-light-lite |
| F6 | MOCK-MISMATCH | P3 | Map frame is a flat tan stroke; no aged-paper edge or warm vignette like the target. | all courses captures |
| F7 | MOCK-MISMATCH | P3 | Phone map: plaque sits on the lantern cap and hides a shoal; row "1" and column "A" badges are tight in the top-left corner. | courses-375x812-en-light (crop), courses-375x812-th-light, courses-390x844 sheet |
| F8 | TASTE | P3 | Phone/tablet lobby: the Side quests count badge breaks out of the pill corner, and "Hello, CK Learner" wraps to two lines because the pill takes the row. Put the pill below the greeting on narrow widths. | lobby-390x844, lobby-375x812, lobby-768x1024 sheets |
| F9 | TASTE | P3 | 2560 lobby: one small course card floats in a wide empty "My courses" panel; hero contents are small inside a very wide band. | lobby-2560x1440 sheet |
| F10 | TASTE | P3 | Header "Learn" button repeats the rail "Learn" link on desktop; two nav homes for one place. | lobby-1440x900, courses-1440x900 sheets |
| F11 | TASTE | P3 | Map course strip has two buttons ("Continue" outline + "Open course" primary) plus the plaque itself; three routes for one choice. Fine, but "Continue" is what a returning child wants and it is the weaker button. | courses-1440x900-en-light, courses-390x844 sheet |

Counts: REGRESSION 1 · MOCK-MISMATCH 6 · TASTE 4 (11 total). P0 0 · P1 0 · P2 4 · P3 7.

## Scores (0-100, pass 90, no averaging)

| Group | Score | Pass? | What costs the points |
|---|---|---|---|
| Map desktop (2560/1920/1440/1366) | 91 | PASS | F4 -4, F6 -2, F11 -2, F10 -1 |
| Map tablet (768) | 86 | FAIL | F1 -5, F4 -3, F6 -2, F11 -2, plaque tail on lantern cap (F7 at 768) -2. Fix F1 + F7 tail to reach 93. |
| Map phone (390/375) | 89 | FAIL | F7 -4, F4 -3, F6 -2, F11 -2. Fix F7 to reach 93. |
| Map Lite (1440/390 lite) | 90 | PASS (at the mark) | F4 -4, F6 -2, F7 -2, F11 -2 |
| Lobby desktop (2560/1920/1440/1366) | 90 | PASS (at the mark) | F3 -5, F5 -2, F9 -2, F10 -1 |
| Lobby tablet (768) | 88 | FAIL | F3 -5, F5 -3, F8 -2, lantern hero pushed below the first screen -2. Fix F3 to reach 93. |
| Lobby phone (390/375) | 87 | FAIL | F3 -4, F5 -3, F8 -4, hero art below fold -2. Fix F3 + F8 to reach 95; F3 + F5 reaches 94. |
| Lobby Lite (1440/390 lite) | 85 | FAIL | F2 -7, F3 -4, F5 -2, F10 -1, F8 -1. Fix F2 to reach 92. |

## Nielsen heuristics (0-4)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 4 | Level/XP, week ring, lesson stepper "Lesson 1 of 5 · Module 1", plaque "0 of 12 done", "You are here". |
| 2 | Match with the real world | 3 | Sea chart, compass, lantern fit the story; "Test Garden" breaks it (F3). |
| 3 | User control and freedom | 3 | Pause motion, Move/Turn, arrows, reset view; rail and bottom nav always there. |
| 4 | Consistency and standards | 3 | Module/Continue words now match; header Learn duplicates rail (F10); classic view still says "โมดูล". |
| 5 | Error prevention | 3 | Locked nodes shown; one clear primary per card. |
| 6 | Recognition rather than recall | 4 | Labels on every icon, plaque names course and progress. |
| 7 | Flexibility and efficiency | 3 | Continue from lobby and map, keyboard arrow buttons on map. |
| 8 | Aesthetic and minimalist design | 3 | Calm and on-brand; empty sea (F4), wide empty 2560 panel (F9). |
| 9 | Error recovery | n/a | No error states in these captures. |
| 10 | Help and documentation | 3 | "?" in header, "Tap a course on the map, then press Open course", "Drag the map to look around". |
| **Total** | | **29/36** | **Good (81%)** |

## Cognitive load

- Checklist failures: 1 (minimal choices on desktop map toolbar: Move, Turn, 4 arrows, reset = 7 controls; fine because they are secondary and hidden on phone). Load is low.
- Lobby top block has 3 stat cards + Side quests pill + stepper + hero: five things above the main button at 1366. The Continue button is still the strongest object, so the first move is clear within 5 seconds.
- Map: one decision (which course) with one course; label "Tap a course on the map, then press Open course" tells the order.

## Strengths

1. The map now has the chart language of the target: dashed routes, rhumb lines radiating from the compass, dashed shoals, grid letters A-F and rows 1-4, and a clear numbered plaque with progress.
2. One main action per screen, in the same place: the purple Continue / ไปต่อ in the hero card; it holds in TH, EN, light, dark and all sizes.
3. Thai reads naturally ("ไปต่อ", "อยู่ตรงนี้", "ทำแล้ว 0 จาก 12") and Thai line heights are open; nothing clips except the Today ring (F5).

## Top 5 fixes

1. F3: remove the "Test Garden" chip and garden sprout line from the CK hero; use the CK camp name and Pong/Kit line.
2. F2: Lite dark lantern tile: give it the same rounded sand-framed tile as Lite light (radius 20, inset from the panel).
3. F1: at 768 move "You are here" off the row badges (place the label right of the pin, or nudge the pin one column right).
4. F7 + F5: phone map plaque above the lantern with a gap, keep the shoal visible; 4-6 px gap between the Today ring and "วันนี้".
5. F4: add locked/misty neighbour islands (or shore ends) so the routes lead somewhere and the sea reads as an archipelago.
