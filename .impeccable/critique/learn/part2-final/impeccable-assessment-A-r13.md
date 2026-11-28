# Impeccable critique, Assessment A (Design Review), r13

- Code HEAD: 2fbc5d8f (worktree relief-tester). Captures: `.scratch/part2-capture-r13/`.
- Surfaces: `/learn` lobby, `/learn/courses` sea map. Design system: design.md "Lantern Isles".
- Target for the map: `docs/plan/pictures/built/s-courses-sea-old.png` (parchment sea chart: grid, compass, plaques, routes).
- Detector not run (as instructed). No other reviewer's file read.

## Pictures opened (27, each looked at personally)

Target: `docs/plan/pictures/built/s-courses-sea-old.png`

Map (`courses-*`, 13): 2560x1440-th-light, 1920x1080-en-dark, 1440x900-en-light, 1440x900-en-dark-lite, 1440x900-th-light-lite, 1366x768-th-light, 1366x768-en-dark, 768x1024-en-light, 768x1024-th-dark, 390x844-th-light-lite, 390x844-en-dark-lite, 375x812-en-light, 375x812-th-dark.

Lobby (`lobby-*`, 13): 2560x1440-en-dark, 1920x1080-th-light, 1440x900-en-light, 1440x900-en-light-lite, 1440x900-th-dark-lite, 1366x768-en-light, 1366x768-th-dark, 768x1024-th-light, 768x1024-en-dark, 390x844-en-dark, 390x844-th-light-lite, 375x812-th-light, 375x812-en-dark.

Every size, EN and TH, light and dark, and Lite at 1440 and 390 is covered on both pages.

## Design-specificity verdict

This is a specific design, not a generic one. The map is a parchment sea chart with a ruled A-F / 1-4 grid, a compass rose, a tan frame, ink wave strokes, and the Coding Knight 3D island with its lantern tower and flag. The lobby uses the Lantern Isles tokens (Sunlit Paper, Amethyst, ink navy), a glowing lantern hero and a lesson stepper. The fonts are Nunito and Sarabun. Nobody would mistake it for a stock template.

Compared with the target, though, the map is **plainer than the original chart**. The target had several plaques, dashed routes between islands, a sandbar, ink-line islands and named plaques with progress. Now one large 3D island sits in mostly empty water, with flat cut-out clouds that have heavy outlines. The one-course data explains why there is a single plaque. It does not explain the missing chart richness. Rule 12 says "smaller, plainer or different = NEEDS WORK".

## Nielsen heuristics (0-4)

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of status | 3 | "0 of 12 done", "Lesson 1 of 5" and XP are clear. The avatar pin on the map has no "You are here" label. |
| 2 | Match with the real world | 3 | The words are plain ("Lesson 1", "Open course", "Choose a course"). But the lobby says "Module 1" while the course card says "3 units", so the same thing has two names. |
| 3 | User control | 3 | Pause, Move/Turn, arrows and reset are all present. Lite drops Pause. |
| 4 | Consistency | 2 | The map's "Play next lesson" and the lobby's "Continue" do the same thing. The header "Learn" pill looks active (lavender) while the sidebar marks Home active. |
| 5 | Error prevention | 3 | Not much can go wrong here. |
| 6 | Recognition over recall | 3 | The course bar repeats the selected course. The grid letters add nothing a child needs. |
| 7 | Flexibility | 3 | Keyboard arrows and a Lite mode exist. |
| 8 | Aesthetic and minimalist | 2 | Map: big clouds crowd column E and get cut off at the frame top. Lite lobby: a hard square art panel. |
| 9 | Error recovery | n/a | No errors shown. |
| 10 | Help | 3 | There is a "?" in the header, and the map has a helper line ("Tap a course on the map, then press Open course"). |

## Cognitive load

- Map: low. There is one course, one plaque and one primary button, so the next step is obvious. The grid labels A-F/1-4 and the Move/Turn/arrow cluster are extra controls a Grade 5 child does not need to pick a course. That is fine at desktop size, but it is chrome.
- Lobby: medium. The greeting, three stat cards, a stepper, a hero with a chip and a speech bubble, the next-lesson card, then My courses. The primary action ("Continue") is clear and above the fold at every size, which is good. The "Test Garden" chip and the "Your first discovery is waiting!" bubble are not linked to anything in the hero, so they read as two loose labels.

## Strengths

- The map is fully in view on open at 1366x768 (it ends at about y=598, and the course bar with Open course is at y=750) and at 375x812 (the map, course card and both buttons sit above the tabs). This plan requirement passes.
- The Knight course art is shown: the 3D island on the map, a thumbnail in the course bar, and the lobby course card art (2560).
- Copy is plain and child-level in both languages. "Lesson N" / "บทที่ N" is used. No "Set sail", "Stage" or "Island N".
- Dark mode contrast is good: light plaques on the teal sea, lavender buttons with dark text, readable muted text.
- Thai keeps loose line height, and the phone tabs fit one short Thai word each (as decided).
- The lobby's next-lesson card is the clear hero action at every size and sits above the fold on phone.

## Priority issues

**P1-1 Lite lobby hero shows a hard-edged square art panel.** In `lobby-1440x900-en-light-lite.png` a dark navy 400x400 square sits inside a lavender slab, with sharp corners and no blend. It looks like a broken or failed image. `lobby-1440x900-th-dark-lite.png` shows the same thing as a purple square, and `lobby-390x844-th-light-lite.png` shows a navy band behind the chip. Lite may drop blur and shadows, but it should not show a raw box.

**P1-2 Map is plainer than the target chart.** Seen in `courses-1440x900-en-light.png` and `courses-1920x1080-en-dark.png` against `s-courses-sea-old.png`. There are no routes (only the short avatar path), no sandbar or shoal shapes, no rhumb lines from the compass, and no aged-paper edge or ink detail. The sea is about 80% empty teal. The target asked to "keep it and make it richer".

**P1-3 Course plaque collides with the island at desktop and tablet.** The plaque's tail lands on the lantern tower top and covers part of it in `courses-1366x768-th-light.png`, `courses-1440x900-en-light.png` and `courses-768x1024-en-light.png`. At these sizes the island is so large that it fills columns C-D across rows 1-4.

**P2-1 Clouds are cut off and clash with the 3D style.** Clouds are sliced by the top frame at column C-D (`courses-1366x768-en-dark.png`, `courses-1920x1080-en-dark.png`) and by the right edge (`courses-768x1024-th-dark.png`). The clouds sit right next to the "C" and "D" column tags. Their thick dark outlines fight the soft-shaded island.

**P2-2 Where-you-are on the map is incomplete.** The avatar pin is unlabelled in every map capture. A child does not know the face means "you".

**P2-3 Two names for the same action and the same unit.** "Play next lesson" (map) vs "Continue" (lobby). "Module 1" (stepper and next-lesson card) vs "3 units" (course card, `lobby-2560x1440-en-dark.png`). Thai has the same split (ชุดที่).

**P2-4 Header "Learn" pill reads as active on Home.** In `lobby-1440x900-en-light.png` and `lobby-1366x768-th-dark.png` the lavender-tinted pill competes with the sidebar's active Home row.

**P3-1 Hero chip and bubble float apart from the art.** "Test Garden" and the speech bubble sit top-left, away from the lantern (`lobby-1920x1080-th-light.png`). At 2560 (`lobby-2560x1440-en-dark.png`) the hero is very wide with empty flanks, and My courses has one card in a full-width panel.

**P3-2 Thai Side-quests pill is tight on phone.** In `lobby-375x812-th-light.png` the badge "4" overlaps the pill's corner, and the label nearly touches the border.

## Minor observations

- At 2560 (`courses-2560x1440-th-light.png`) the map frame leaves about 120 px of empty paper below the course bar. That is acceptable.
- The phone map subtitle wraps to two lines in EN (`courses-375x812-en-light.png`). That is fine.
- The Lite map keeps the island art and drops the clouds. That reads cleaner and could be a hint for the full map.
- The greeting wraps to two lines on tablet and phone, as decided.

## Scores per view group (against target and plan)

| Group | Score | Below 90? |
|---|---|---|
| Map desktop (2560/1920/1440/1366) | 84 | Yes |
| Map tablet (768) | 85 | Yes |
| Map phone (390/375) | 88 | Yes |
| Map Lite (1440/390) | 86 | Yes |
| Lobby desktop | 87 | Yes |
| Lobby tablet | 87 | Yes |
| Lobby phone | 88 | Yes |
| Lobby Lite | 76 | Yes |

## Changes to reach 90

**Map desktop (84 to 90):**
1. Scale the island down about 30% at 1366 and wider so the plaque sits in open water above the tower, with no overlap.
2. Add chart richness from the target: a dashed route from the avatar to the island plus faint routes off-map, rhumb lines from the compass, one or two sandbar/shoal shapes, and an aged-paper inner edge or vignette.
3. Keep clouds inside the frame and clear of the column and row tags. Use a softer outline, or match the island's shading.
4. Label the avatar pin "You are here" / "คุณอยู่ที่นี่".

**Map tablet (85 to 90):** items 1-4 above, and no cloud cut off at the right edge.

**Map phone (88 to 90):** the "You are here" label, plus the route and paper-edge richness (item 2) at phone density.

**Map Lite (86 to 90):** items 1, 2 and 4 in flat form. Draw the routes and edge as plain strokes, with no blur.

**Lobby desktop (87 to 90):**
1. Use one name for the unit everywhere: "Module" or "Unit" ("ชุด" or "หน่วย").
2. Use one verb for the next lesson on both pages.
3. Make the header "Learn" pill neutral on Home.
4. Anchor the chip and bubble to the lantern art.

**Lobby tablet (87 to 90):** items 1-3 above.

**Lobby phone (88 to 90):** items 1-2 above, and give the Thai Side-quests pill padding so the badge does not overlap it.

**Lobby Lite (76 to 90):** give the art panel the hero's own fill, or round its corners (20) and centre it with padding, so no hard square shows in light or dark. Then apply the lobby items 1-3.
