# Impeccable critique, Assessment A (Design Review), round 6

- Worktree: C:\prototype1\.worktrees\relief-tester (HEAD ae717859)
- Surfaces: /learn lobby (StudentLobby) and /learn/courses all-courses sea map (CourseChart, SeaMapOverlay)
- Target: docs\plan\pictures\built\s-courses-sea-old.png (parchment sea chart: grid, compass, plaques, routes)
- Method: pictures opened one by one by this reviewer. Source code was not read and the detector was not run. Contrast values are judged by eye ("not measured").

## Pictures opened (18 = target + 17 captures)

Target: `docs/plan/pictures/built/s-courses-sea-old.png`

All-courses map (10): courses-1366x768-en-light, courses-1366x768-th-dark, courses-375x812-en-light, courses-375x812-th-dark, courses-1920x1080-en-light, courses-768x1024-th-light, courses-1440x900-en-light-lite, courses-390x844-th-dark-lite, courses-2560x1440-th-dark, courses-390x844-en-light

Lobby (7): lobby-1366x768-en-light, lobby-1366x768-th-dark, lobby-375x812-en-light, lobby-375x812-th-dark, lobby-768x1024-en-dark, lobby-1440x900-th-light-lite, lobby-390x844-en-dark-lite, lobby-1920x1080-th-light

(All of them are under `.scratch/part2-capture-r6/`.)

## Is the design specific to this product?
**Partly.** The map is clearly a sea chart and fits "Lantern Isles": A-F / 1-4 grid, a compass rose, ink-outlined islands, a plaque callout and a sepia-toon Knight island with a tower and a flag. The lobby's glowing rune lantern and its warm parchment cards fit the brand. Two things still look generic or unfinished:
- The decorative islands on desktop are plain discs with heavy outlines and look like coins. At 1366, 1920 and 2560 they sit on top of the column letters C and D.
- The desktop chart is sparse compared with the target. There is one island, no route line, no "you are here" learner token (the phone has one) and no shoreline or sandbank. The target is richer than the live chart. That makes it "plainer than the plan", so rule 12 gives NEEDS WORK.

## Nielsen's 10 heuristics (0-4)
| # | Heuristic | Map | Lobby | Note |
|---|---|---|---|---|
| 1 | Visibility of status | 3 | 3 | "0 of 12 done" sits on the plaque and on the card. The lobby has XP, a week strip and "Lesson 1 of 5". |
| 2 | Match with the real world | 2 | 2 | "Pause the island motion", "Switch to Rotate to turn the view", "Hard step: 1" and "Test Garden" are not child words. "Level" means two things (see P1). |
| 3 | User control | 3 | 3 | There is a pause for motion. On desktop, the Drag/Rotate switch is below the fold. |
| 4 | Consistency | 2 | 3 | Desktop draws a sepia ink island with no learner token. Lite and phone draw a coloured island with a token and a route. These are two different maps. |
| 5 | Error prevention | 3 | 3 | Not tested (still pictures only). |
| 6 | Recognition over recall | 3 | 3 | The selected course card shows the island art and both actions. |
| 7 | Flexibility | 3 | 3 | Lite mode exists and keeps everything that matters. |
| 8 | Aesthetic, minimal | 2 | 3 | The map shows the course twice: the selection card, then a list row "1 · Coding Knight" right under it. That row is cut off by the bottom nav on phones. |
| 9 | Error recovery | n/a | n/a | No error states were captured. |
| 10 | Help | 3 | 3 | The "?" button sits in the header. The map has a hint line. |

## Cognitive load
- Map (desktop): the actions you can see are All courses, Pause motion, Play next lesson and Open course. Drag and Rotate (2 more) and the list row sit below them. That gives about 7 options, which is over the 4-option flag. It also has two "go" actions: "Play next lesson" and "Open course". A 10-year-old has to choose between two calls to action of almost equal weight. The filled button does help.
- Lobby: the header (help, language, My learning, sign out), side quests, the My world card, a 5-node stepper and Continue add up to about 9 targets in view. The flag is hit, but Continue is clearly the main action.
- The header has a "My learning" pill that repeats the Learn item in the sidebar. It is tiny and low in contrast.

## Emotional journey
Lobby: a warm greeting with an avatar, then progress, then a glowing lantern hero, then a big Continue. This is the best part of the flow, and it feels inviting. Map: the first look is "oh, a treasure map". Then the sparse sea and the coin-like discs make it feel empty and unfinished. With one course only, the map has nowhere to go. In dark mode the map stays a light parchment-teal panel inside a navy page, and it reads fine.

## Strengths
1. The map is in view when the page opens at 1366x768 and at 375x812. The selection card with "Open course" sits above the fold at both sizes, so the screen says where you are and what to do next.
2. Knight art is shown: the island thumbnail on the course card, the island on the chart, and the lantern on the lobby's "Light the camp" next-lesson card.
3. Thai typesetting is good. Thai lines have room and do not clip (lobby-1366-th-dark, courses-375-th-dark), and the dark-mode buttons keep readable text.

## Priority issues
- **P1 - The lobby shows an untranslated dev label.** "Test Garden" appears in English on the TH pages too (lobby-1366x768-th-dark, lobby-1920x1080-th-light, lobby-1440x900-th-light-lite). This breaks the i18n rule and reads as test data.
- **P1 - "Level" means two different things.** The XP card says "Level 1 / 200 XP to Level 2", and the lesson card says "Level 1 · Light the camp" and "Lesson 1 of 5 · Level 1". In Thai the lesson is called "ด่านที่ 1", which means "stage", a word the tester asked to remove (lobby-1366x768-en-light, lobby-1366x768-th-dark).
- **P1 - The desktop map is poorer than the target.** It has no route, no learner token and no plaque styling like the target's. The filler discs overlap the C/D column letters (courses-1920x1080-en-light, courses-1366x768-en-light, courses-2560x1440-th-dark). The target asks for "keep it and make it richer". Phone and Lite show the token and route, but full desktop does not.
- **P2 - Full mode and Lite/phone draw different maps.** Desktop has a sepia ink island and no token. Lite and phone have a coloured island, a token and a dotted route (courses-1440x900-en-light-lite compared with courses-1440x900 / 1920).
- **P2 - The course appears twice, and the second row is clipped.** The list row "1 · Coding Knight" sits under the selection card, and the bottom tab bar cuts it off (courses-375x812-en-light, courses-390x844-en-light, courses-375x812-th-dark).
- **P2 - Words that are not plain.** "Pause the island motion" / "หยุดภาพเคลื่อนไหวของเกาะ" is long and wraps the header on tablet (courses-768x1024-th-light). "Switch to Rotate to turn the view" and "Hard step: 1" / "ขั้นที่ยาก: 1" are adult words.
- **P2 - The compass covers row label "4".** Seen on courses-1366x768-en-light, courses-1920x1080-en-light, courses-375x812-en-light and courses-390x844-th-dark-lite.
- **P3 - The header pill "My learning" / "การเรียนรู้" is small and low in contrast,** worst in dark mode (lobby-1366x768-th-dark), and it repeats the sidebar's Learn item.
- **P3 - Uneven use of the 2560 canvas.** At courses-2560x1440-th-dark the header text and buttons look small next to the huge map, so the content does not scale with the screen.

## Persona red flags
- **10-year-old Thai learner:** sees the English "Test Garden" on a Thai screen. Has to choose between "เล่นบทเรียนถัดไป" and "เปิดคอร์ส" without knowing how they differ. Is told about "Rotate" mode but cannot see it.
- **School phone (375 to 390 wide):** the map and both buttons fit, which is good. The clipped list row under the tab bar looks broken. Each bottom-nav Thai label wraps to two lines ("ตาราง / เรียน", "โลก / ของฉัน") at 375 wide, so the bar is tall. On the 390 Lite capture it fits on one line.

## Minor observations
- The weekday chip for today (F / ศ) is only marked by an outline, so it is easy to miss.
- In the lobby, the lantern hero takes the lower half at 1920 while the next-lesson card is pushed into the corner. It is balanced at 1366.
- Dark mode is applied the same way on both pages. The light purple main button keeps its text readable.
- The phone "Choose a course" panel drops the "Tap a course..." hint line, while desktop keeps it.

## Scores per view group (out of 100, against the target / plan)
| Page | View group | Score | 90 or above? |
|---|---|---|---|
| Map | Desktop 1366-2560 (EN/TH, light/dark) | 80 | **No** |
| Map | Tablet 768 | 80 | **No** |
| Map | Phone 375/390 | 86 | **No** |
| Map | Lite 1440 / 390 | 84 | **No** |
| Lobby | Desktop 1366-1920 | 86 | **No** |
| Lobby | Tablet 768 | 85 | **No** |
| Lobby | Phone 375/390 | 87 | **No** |
| Lobby | Lite 1440 / 390 | 86 | **No** |

**Every group is below 90.** Main reasons: the "Test Garden" leak and the clash between the two meanings of "Level" (lobby), and a desktop chart that is sparser than the target and does not match Lite and phone (map).

## Two provocative questions
1. With only one course on the chart, why is the map the first thing a learner sees and not a destination they sail to? Should a single-course learner go straight to that island's lessons and see the full chart only when there are 2 or more courses?
2. If Lite and phone already show the learner token and the route to the island, why does the "richer" full desktop chart show less story than the cheap version?
