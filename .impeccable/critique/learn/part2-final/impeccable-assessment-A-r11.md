# Impeccable critique, Assessment A (Design Review), Part 2 r11

- Worktree: C:\prototype1\.worktrees\relief-tester, code HEAD d9b1bc11
- Surfaces: /learn lobby, /learn/courses sea map
- Design system: design.md "Lantern Isles"
- Map target: docs\plan\pictures\built\s-courses-sea-old.png
- Method: the reviewer opened every picture listed below personally. The detector was not run. No measurement tools were run, so all contrast notes are estimates from the pictures ("not measured").

## Pictures opened (31)

Target: `docs\plan\pictures\built\s-courses-sea-old.png`

Map (`.scratch\part2-capture-r11\`), 15 pictures:
courses-2560x1440-en-light, courses-2560x1440-th-dark, courses-1920x1080-en-light, courses-1440x900-th-light, courses-1366x768-en-light, courses-1366x768-th-dark, courses-768x1024-en-light, courses-768x1024-th-dark, courses-390x844-th-light, courses-375x812-en-light, courses-375x812-th-dark, courses-1440x900-en-light-lite, courses-1440x900-th-dark-lite, courses-390x844-en-light-lite, courses-390x844-th-dark-lite

Lobby, 15 pictures:
lobby-2560x1440-en-dark, lobby-2560x1440-th-light, lobby-1920x1080-th-light, lobby-1440x900-en-dark, lobby-1366x768-en-light, lobby-1366x768-th-dark, lobby-768x1024-en-light, lobby-768x1024-th-dark, lobby-390x844-th-light, lobby-375x812-en-light, lobby-375x812-th-dark, lobby-1440x900-en-light-lite, lobby-1440x900-th-dark-lite, lobby-390x844-en-light-lite, lobby-390x844-th-dark-lite

Together these cover every size, EN and TH, light and dark, and Lite on both pages.

## Design-specificity verdict

The map clearly belongs to this product. It is a gridded sea chart with A-F and 1-4 chips, a compass rose, a dotted route from the learner's pet to the Knight island, a plaque-style label and the Lantern Isles cream and amethyst colours. It keeps the target's idea (grid, compass, plaques, route) and is not a list. It does **not yet look richer than the target** on desktop, for two reasons:
1. The full desktop 3D render looks washed-out, like unpainted clay: a beige island with a faint green patch, heavy brown outlines and sepia blobs. The phone and Lite renders of the same island are clearly better (a warm gold base, green moss, wave strokes and a parchment frame). The product ships two different art looks for one map, and the weaker one is on the biggest screens.
2. The decorative blobs at C1, D1, B2, E2-E4 and F2 look like islands with no labels. The chain of green islets at E2-E4 in particular looks like a second course. The target used its sea space for labelled plaques and routes. Here the extra objects add noise rather than story.

The lobby is specific to the product and warm: the glowing lantern hero, the pet speech bubble, the Next lesson plaque and the 5-step lesson path. Its weak spots are vertical rhythm and empty space, not identity.

## Nielsen heuristics (0-4)

| # | Heuristic | Map | Lobby | Note |
|---|---|---|---|---|
| 1 | Visibility of system status | 3 | 3 | "0 of 12 done", the lesson path and XP are clear. Today (S) is ringed but has no "today" label. |
| 2 | Match with the real world | 3 | 3 | Plain words ("Choose a course", "Lesson 1", "Play next lesson"). Nothing says "Set sail", "Stage" or "Island N". "Move / Turn" is camera jargon for a child. |
| 3 | User control and freedom | 3 | 3 | Pause, reset view and the bottom nav are there. |
| 4 | Consistency and standards | 2 | 3 | Two map art looks (full vs phone/Lite). The primary button text is white on lilac on the map in dark mode but dark on lilac in the lobby. |
| 5 | Error prevention | 2 | 3 | Unlabelled decor islets invite taps that do nothing. The lobby week squares look like checkboxes. |
| 6 | Recognition over recall | 3 | 3 | The selected-course bar repeats the choice with art. |
| 7 | Flexibility and efficiency | 3 | 3 | Play next lesson skips the course page. |
| 8 | Aesthetic and minimalist design | 2 | 3 | Map: an empty sea plus decor noise, and the toolbar covers row 4. Lobby: the lesson-path card wastes about 140 px. |
| 9 | Error recovery | n/a | n/a | No error states were captured. |
| 10 | Help | 3 | 3 | Help "?" in the header and the "Drag the map to look around" hint. |

## Cognitive load

- **Map:** one course, one tooltip and one bar with two buttons, so the decision is low-load. The extra load comes from the Move/Turn mode toggle, four arrow buttons and a reset button (7 controls before the child has done anything). The unlabelled islets add 6-8 objects that look tappable.
- **Lobby:** it shows 6 blocks above the main action (greeting, Side quests, level, week, world, lesson path) before the Next lesson card on desktop. On phones the Next lesson card is still in view, which is good. On desktop the Knight course art ("My courses") is below the fold at 1366, 1440 and 1920.

## Strengths

- At every size the Coding Knight island, its label, the selected-course bar and Open course are all in view on open, including 1366x768 and 375x812. This meets the plan's "map in view" rule.
- Every screen says where you are and what to do next: "Choose a course · Tap a course on the map, then press Open course." and "Next lesson · Lesson 1 · Light the camp · Continue".
- Thai reads naturally (บทเรียนของฉัน, เลือกคอร์ส, ทำแล้ว 0 จาก 12, เล่นบทเรียนถัดไป). Thai line height looks comfortable, and the phone tabs show short words (ตาราง, โลก) without clipping.
- The compass, grid chips and pet avatar with a dotted route give a real sense of a journey.
- Lite strips the heavy effects well. The Lite map is actually the best-looking map variant.
- Light and dark are both readable on body text. The cream map stays in its paper tone in dark mode, which reads as a printed chart.

## Priority issues

### P1
1. **Two map art looks; desktop is the weaker one.** In courses-1920x1080-en-light, courses-2560x1440-en-light and courses-1366x768-en-light the island is a pale beige blob with heavy outlines, and there is no parchment frame and no wave strokes. courses-375x812-en-light and courses-1440x900-en-light-lite show the richer gold and moss island in a parchment frame. Fix: use the phone/Lite look (frame, waves, saturated island) on desktop, or bring the desktop shader up to it.
2. **Unlabelled decor islets look like courses.** See courses-1920x1080-en-light (E2-E4 chain, F2 and C1 blobs) and courses-768x1024-en-light (cut off at the right edge). Fix: tone them down into clearly background sandbars or cloud shapes at lower opacity and without full outlines, or give them a "coming soon" plaque the way the target used dashed plaques.
3. **The primary button in dark mode uses white text on light lilac.** See "เปิดคอร์ส" in courses-1366x768-th-dark, courses-375x812-th-dark and courses-1440x900-th-dark-lite. The contrast estimate is under 3:1 (not measured). The lobby's dark Continue button uses dark text on the same lilac (lobby-1366x768-th-dark). Fix: use the lobby treatment, or a deeper amethyst fill with white text.

### P2
4. **The map toolbar covers the chart.** In courses-1366x768-en-light and courses-1920x1080-en-light the Move/Turn/arrows/reset bar sits over row 4 and next to the "4" chip, hiding about a quarter of the bottom-left sea. Fix: dock it below the map beside "Drag the map to look around", or shrink it to a single compact reset plus Move/Turn pill.
5. **The map looks emptier than the target.** The target had five plaques and two routes. With one course, most of the 1920 and 2560 chart is open water (courses-2560x1440-th-dark, courses-1440x900-en-light-lite). Fix: frame the camera tighter on the island, or put the Knight course's 3 units as small labelled stops on the route ("Lesson 1-4 ...") so the chart carries information.
6. **Lobby name truncation.** "Hello, CK Learn..." in lobby-768x1024-en-light, "Hello, CK ..." in lobby-375x812-en-light and "สวัสดี CK Lea..." in lobby-390x844-th-light. Fix: let the greeting wrap to two lines, or move Side quests under the greeting on narrow widths.
7. **Bad Thai line breaks on phones.** "อีก 200 XP ถึงเลเวล / 2" leaves the 2 on its own line, and "อีก 100 XP เปิดเกาะ / สวน" splits the word เกาะสวน (lobby-375x812-th-dark, lobby-390x844-th-light, lobby-390x844-th-dark-lite). Fix: keep "เลเวล 2" and "เกาะสวน" together with a no-break span or word-break rules.
8. **The lobby lesson-path card wastes height.** In lobby-1366x768-en-light the card is about 140 px tall for one row of five dots plus a caption, which pushes the hero below the fold and hides the Knight course art. Fix: make it a slim strip (about 72 px) with the caption inline, or merge it into the Next lesson card.
9. **The lobby "My courses" section is underfilled on wide screens.** In lobby-2560x1440-en-dark and lobby-2560x1440-th-light a single 210 px card sits in a full-width panel with about 1500 px of empty space. Fix: show the Knight card wider (art left, progress right) when there is only one course, or add a "View all courses on the map" link tile.

### P3
10. The week squares look like checkboxes, and Saturday is ringed with no "today" label (lobby-1440x900-en-dark).
11. The "Test Garden" chip and the pet bubble float at the top-left of the hero, cut off from the lantern (lobby-1920x1080-th-light). On phones the chip peeks under the bottom nav (lobby-375x812-en-light).
12. The EN phone subtitle leaves "course." on its own line (courses-375x812-en-light).
13. On phones the Side quests count badge sits over the button corner (lobby-375x812-en-light).

## Minor observations

- The tooltip's purple border looks dim on the dark page around it (courses-2560x1440-th-dark). The label text is fine.
- The Lite lobby hero in light mode becomes a flat, heavy navy slab (lobby-1440x900-en-light-lite). A softer Lite fill (dark ink at about 92% plus a single radial highlight in CSS, no blur) would sit better.
- The lantern and island images still show in Lite. This is acceptable if they are key art. It was not checked whether this is deliberate.
- 768 map: the arrow buttons are dropped and only Move/Turn stay. This is a sensible reduction.

## Scores (against the target and plan; pass = 90; no averaging)

| Group | Score | Below 90? |
|---|---|---|
| Map desktop (2560/1920/1440/1366) | 83 | Yes |
| Map tablet (768) | 85 | Yes |
| Map phone (390/375) | 88 | Yes |
| Map Lite (1440/390) | 87 | Yes |
| Lobby desktop | 85 | Yes |
| Lobby tablet | 85 | Yes |
| Lobby phone | 84 | Yes |
| Lobby Lite | 85 | Yes |

## Changes that would bring each group to 90

- **Map desktop (83):** (a) use the phone/Lite island art, parchment frame and wave strokes on the full render (P1-1); (b) quiet or label the decor islets (P1-2); (c) dark-mode primary button contrast (P1-3); (d) move the toolbar off the chart (P2-4); (e) tighten the camera or add lesson stops so the sea carries information (P2-5).
- **Map tablet (85):** P1-1, P1-2 (no half-cut islets at the right edge), P1-3, and centre the island in the frame.
- **Map phone (88):** P1-3 (dark Open course), plus 2-3 labelled route stops or the course's unit markers around the island so the chart is richer than a single object. Fix the EN subtitle orphan (P3-12).
- **Map Lite (87):** P1-3, and frame the island larger and closer to centre (it sits low-right in an empty sea at 1440), plus a labelled route stop or two.
- **Lobby desktop (85):** slim the lesson-path card (P2-8) so the hero and Knight course art come up; widen the single-course card (P2-9); group the chip and bubble with the lantern (P3-11); label "today" and make the week marks not look like checkboxes (P3-10).
- **Lobby tablet (85):** greeting wraps instead of truncating (P2-6); slim the lesson-path card (P2-8); keep the Test Garden chip with its hero (P3-11).
- **Lobby phone (84):** no name truncation (P2-6); Thai no-break fixes for "เลเวล 2" and "เกาะสวน" (P2-7); move the Side quests badge inside the button (P3-13); slim the lesson-path card so the hero top shows above the bottom nav.
- **Lobby Lite (85):** all lobby phone and desktop items above, plus a softer Lite hero fill in light mode (minor note).
