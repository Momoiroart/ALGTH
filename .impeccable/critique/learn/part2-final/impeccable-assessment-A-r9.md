# Impeccable critique, Assessment A (Design Review), r9

Scope: /learn lobby and /learn/courses (sea map). Code HEAD 1dc38f19, worktree relief-tester.
Design system: design.md "Lantern Isles". Target for the map: docs/plan/pictures/built/s-courses-sea-old.png.
Reviewer opened every picture listed below personally. No detector run, no other reviewer file read.

## Pictures opened (27)

Target: `docs/plan/pictures/built/s-courses-sea-old.png`

Map (15), in `.scratch/part2-capture-r9/`:
courses-2560x1440-th-light, courses-2560x1440-en-dark, courses-1920x1080-en-dark,
courses-1440x900-en-light, courses-1366x768-en-light, courses-1366x768-th-dark,
courses-768x1024-th-light, courses-768x1024-en-dark,
courses-390x844-th-light, courses-390x844-en-dark, courses-375x812-en-light, courses-375x812-th-dark,
courses-1440x900-en-light-lite, courses-1440x900-th-dark-lite, courses-390x844-en-dark-lite

Lobby (11):
lobby-2560x1440-en-dark, lobby-1920x1080-th-dark, lobby-1440x900-en-light, lobby-1366x768-th-light,
lobby-1366x768-en-dark, lobby-768x1024-en-light, lobby-768x1024-th-dark,
lobby-390x844-en-dark, lobby-375x812-th-light, lobby-1440x900-th-light-lite, lobby-390x844-th-dark-lite

Not opened: the remaining same-size language/theme twins (e.g. courses-1920x1080-th-*, lobby-375x812-en-*). Every size, both pages, EN/TH, light/dark and Lite are covered at least once.

## Design-specificity verdict

Lobby: specific. The glowing lantern, sprout companion, amber "Next lesson" tab and module stepper read as this product, not a template. Map: half specific. The chart grid with A-F / 1-4 labels, compass rose, avatar pin with dotted route and the course plaque keep the target's idea, and the Knight island is real course art. But the "parchment chart" has become a flat teal rectangle with untextured green discs as filler islands, so it reads as a 3D scene with a grid drawn over it more than an old sea chart. It is richer than the target only in the hero island; it is poorer in paper texture, routes and plaques around the sea.

## Nielsen heuristics (0-4)

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "0 of 12 done", "Lesson 1 of 5", XP bar, today ring all clear. Map plaque shows progress. |
| 2 | Match with real world / child words | 3 | Plain words ("Choose a course", "Open course", "Play next lesson", "Lesson 1"). "Module" (EN) is a school word, not a child word; Thai "ชุดที่" is better. |
| 3 | User control and freedom | 3 | Pause motion, Move/Turn, arrow pad, reset. Arrow pad and Move/Turn sit below the fold at 1366-1920. |
| 4 | Consistency and standards | 2 | One place has three names: nav "Learn", header button "My learning", page title "My lessons" (TH: บทเรียน / การเรียนรู้ / บทเรียนของฉัน). Island art differs between full mode (sketchy outlined toon) and phone/Lite (bright smooth render). |
| 5 | Error prevention | 3 | Phone sign-out is an unlabeled icon right beside help and language. |
| 6 | Recognition over recall | 3 | Phone Side quests is an icon with a badge only. |
| 7 | Flexibility and efficiency | 3 | "Play next lesson" shortcut on the map strip is good. |
| 8 | Aesthetic and minimalist design | 2 | Lobby repeats "Light the camp" three times in one view. Map filler discs look unfinished; large empty sea on desktop and Lite. |
| 9 | Error recovery | n/a | Not shown in these captures. |
| 10 | Help | 3 | "?" in header; map hint line present, but it names "Turn" which is not in view at most desktop sizes. |

Total (9 scored): 25 / 36.

## Cognitive load

Lobby: low. One obvious primary action (Continue / ไปต่อ) visible on first paint at every size checked, including 1366x768 and 375x812. Some noise from the repeated title strings and three summary tiles competing above it.
Map: low for one course. "Tap a course on the map, then press Open course" plus the strip with "Open course" gives a clear next step in view at 1366x768 and 375x812. The hint "Press Turn to spin it" points at a control the child cannot see without scrolling (1366x768, 1440x900, 768x1024), which adds a small search cost.

## Strengths

- Next step always in view: Continue on the lobby and Open course on the map are on screen at 1366x768, 768x1024, 390x844 and 375x812.
- Lobby hero art (lantern, sprout) is warm and on-brand; the amber "Next lesson" tab is a strong anchor.
- Map keeps the target's chart grammar: grid with column letters and row numbers, compass rose, numbered plaque, dotted route from "you are here".
- Knight course art appears on the map, in the course strip thumbnail and on the lobby course card (lobby-2560x1440-en-dark).
- Dark mode is readable on both pages; the map keeps its light sea so the chart still reads as paper.
- Thai line height and size hold up; no clipped Thai glyphs seen.

## Priority issues

**P1-1 Map phone is a bare grid, not a richer chart.** courses-375x812-en-light, courses-390x844-th-light, courses-375x812-th-dark, courses-390x844-en-dark. Full mode on phone is nearly identical to Lite (courses-390x844-en-dark-lite): one small island, no filler islands, clouds, birds, routes or paper texture. The target and the plan ("keep it and make it richer") are not met at phone size. Fix: bring a cropped set of decor islands, a parchment edge texture and at least one dashed route into the phone view.

**P1-2 Filler islands look unfinished; chart lacks parchment.** courses-1440x900-en-light, courses-1920x1080-en-dark, courses-2560x1440-th-light. The decor islands are flat green discs with a beige rim (read as lily pads or plates), with jagged outline edges. The sea is flat teal with muddy grey vignettes in the corners (1440 light, top-left). Compared to the target's sandy landmass, plaques and dashed shipping lines, the chart is plainer. Fix: give decor islands the same terrain detail as the Knight island or replace them with real props; add paper grain/edge and a few dashed sea lanes.

**P2-1 Plaque text wraps badly on phone.** courses-375x812-en-light ("Coding / Knight / 0 of 12 / done", 4 lines), courses-390x844-th-light ("ทำแล้ว 0 จาก / 12"), courses-375x812-th-dark ("ทำแล้ว 0 / จาก 12"). Number split from its phrase. Fix: wider plaque max-width on phone or keep "0 of 12 done" / "ทำแล้ว 0 จาก 12" as one unbreakable unit.

**P2-2 Desktop composition: empty left third, cropped top.** courses-1366x768-en-light, courses-1440x900-en-light: columns A-B are almost empty while row 1 islands at C-D are cut by the top edge. courses-768x1024-en-dark: a partial island is sliced at the left edge. Fix: re-frame the camera so the cluster is centred and nothing important is cut.

**P2-3 Hint points at an off-screen control.** courses-1366x768-en-light, courses-1440x900-en-light, courses-768x1024-th-light: "Press Turn to spin it" while Move/Turn and the arrow pad are below the fold (only visible at 2560, courses-2560x1440-th-light). Fix: move Move/Turn beside Pause in the card header, or drop the Turn sentence where it is not visible.

**P2-4 Three names for one place.** All lobby and map captures: sidebar "Learn", header pill "My learning", page title "My lessons", card title "Choose a course". Fix: one name per place, matching nav and title.

**P2-5 Lobby repeats the lesson name.** lobby-1440x900-en-light, lobby-1366x768-th-light: stepper caption "Lesson 1 of 5 · Module 1 · Light the camp", card title "Lesson 1 · Light the camp", card subtitle "Coding Knight · Module 1 · Light the camp". Fix: subtitle shows only "Coding Knight · Module 1"; the stepper caption can drop the title.

**P2-6 Phone icon-only actions.** lobby-375x812-th-light, lobby-390x844-en-dark: Side quests becomes a sparkle icon with a badge; sign out becomes an arrow icon next to "?". Children cannot tell what either does. Fix: short label under/beside the icons, or move sign-out into Me.

**P3-1 Large-screen hero leaves the next-lesson card in the far corner.** lobby-2560x1440-en-dark, lobby-1920x1080-th-dark: the card sits at the bottom-right of a very large purple panel, far from the greeting; at 1920 it touches the fold and "My courses" is hidden. Fix: cap hero height or bring the card closer to centre.

**P3-2 Island art style differs by mode.** courses-1440x900-en-light (sketch toon) vs courses-1440x900-en-light-lite and all phone captures (smooth bright render). Consistent if deliberate for Lite, but the phone full mode uses the Lite look too.

**P3-3 Map Lite is 5/6 empty sea.** courses-1440x900-en-light-lite, courses-1440x900-th-dark-lite. Acceptable for Lite (images dropped by design), but a few cheap vector islands or dashed lanes would keep the chart from looking blank.

## Minor observations

- lobby-768x1024-en-light: "Hello, CK / Learner" breaks onto two lines because the Side quests pill takes the row.
- lobby-375x812-th-light: "อีก 200 XP ถึงเลเวล / 2" leaves the number alone on a line.
- Dark lobby (lobby-1366x768-en-dark): Continue uses light lavender with dark text; readable, but looks less "primary" than the light-mode button.
- Dark lobby empty day boxes (lobby-1920x1080-th-dark) are low contrast against the card.
- Stepper caption has a dotted underline that looks like a link.
- Map grid lines are faint at 2560 (courses-2560x1440-en-dark); labels stay readable.
- Thai bottom nav breaks "ตาราง/เรียน" and "โลก/ของฉัน" at 375 (deliberate rule; tabs keep one height). Noted only.
- "Test Garden" and "CK Learner" are synthetic account data, not judged as copy.

## Scores (against the target and the plan)

| View group | Pictures | Score | Below 90? |
|---|---|---|---|
| Map desktop (1366-2560) | 1366 en-light, 1366 th-dark, 1440 en-light, 1920 en-dark, 2560 th-light, 2560 en-dark | 83 | Yes |
| Map tablet (768) | 768 th-light, 768 en-dark | 82 | Yes |
| Map phone (390, 375) | 390 th-light, 390 en-dark, 375 en-light, 375 th-dark | 76 | Yes |
| Map Lite | 1440 en-light-lite, 1440 th-dark-lite, 390 en-dark-lite | 82 | Yes |
| Lobby desktop | 1366 th-light, 1366 en-dark, 1440 en-light, 1920 th-dark, 2560 en-dark | 87 | Yes |
| Lobby tablet | 768 en-light, 768 th-dark | 87 | Yes |
| Lobby phone | 390 en-dark, 375 th-light | 84 | Yes |
| Lobby Lite | 1440 th-light-lite, 390 th-dark-lite | 86 | Yes |

All eight groups are below 90. Map phone is the furthest from the target (P1-1). Lobby groups are close; P2-4, P2-5 and P2-6 are the main gaps.
