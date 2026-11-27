# Impeccable critique, Assessment A (Design Review), round 8

Surfaces: `/learn` lobby and `/learn/courses` all-courses sea map. Code head 30a33c30 (worktree relief-tester).
Design system: `design.md` "Lantern Isles". Target for the map: `docs/plan/pictures/built/s-courses-sea-old.png`.
Method: each picture opened and looked at personally. No detector run. No other reviewer file read. Contrast values are visual judgments only: PIL was not installed, so **pixel contrast was not measured**.

## Pictures opened (1 target + 22 captures)

Target: `docs/plan/pictures/built/s-courses-sea-old.png`

All under `.scratch/part2-capture-r8/`:

| # | Capture | # | Capture |
|---|---|---|---|
| 1 | courses-1366x768-en-light.png | 12 | lobby-1366x768-th-dark.png |
| 2 | courses-1366x768-th-dark.png | 13 | lobby-1920x1080-th-light.png |
| 3 | courses-375x812-en-light.png | 14 | lobby-2560x1440-en-dark.png |
| 4 | courses-375x812-th-dark.png | 15 | lobby-2560x1440-th-light.png |
| 5 | courses-768x1024-en-light.png | 16 | lobby-375x812-en-light.png |
| 6 | courses-768x1024-th-dark.png | 17 | lobby-375x812-th-dark.png |
| 7 | courses-2560x1440-th-light.png | 18 | lobby-768x1024-th-light.png |
| 8 | courses-1920x1080-en-dark.png | 19 | lobby-768x1024-en-dark.png |
| 9 | courses-1440x900-th-dark.png | 20 | lobby-1440x900-en-dark-lite.png |
| 10 | courses-1440x900-en-light-lite.png | 21 | lobby-390x844-th-light-lite.png |
| 11 | courses-1440x900-th-dark-lite.png | 22 | lobby-1366x768-en-light.png |
| 23 | courses-390x844-th-dark-lite.png | 24 | courses-390x844-en-light-lite.png |

(Captures 23 and 24 are the phone Lite map views.) Not opened: the remaining TH/EN and light/dark twins of the sizes above, plus `classic-courses-1440x900-en.png`.

## Design-specificity verdict

**Partly specific.** The full map has the language the target set up: a sea chart with an A–F / 1–4 grid, a compass rose, a parchment plaque with a pointer, a dotted route from the learner's avatar, and a hand-inked cel island with the Knight tower and flag. It is clearly Lantern Isles and clearly not a generic SaaS card grid. Its tone is darker, though: heavy grey-teal vignette corners and murky sea tones in light mode. The target was a light parchment chart.

The lobby is more generic. Its top half (greeting, XP card, week dots, "My world" card, a 5-dot stepper) is a standard dashboard row. Its hero (the glowing lantern on a purple nebula) is striking, but it does not relate to the Knight course it advertises.

Against the target, "richer" was asked for. The full map adds a 3D island and decorative islets, but it lost the target's density: several labelled plaques, a "Workshop/Oasis" sub-line with progress, and multiple routes. That is partly data (this account has one course). Still, with a single course, about 80% of the chart is unlabelled decoration, and nothing tells the child what the other islands are.

## Nielsen heuristics (0-4)

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "0 of 12 done", the avatar on the map and "Lesson 1 of 5" are all present. But "Lesson 1 of 5" (lobby) and "0 of 12" (map) disagree on what counts. |
| 2 | Match with the real world | 2 | "Level 1" means both the XP level ("Level 1 · 0/200 XP") and the first lesson ("Level 1 · Light the camp", "Coding Knight · Level 1"). In Thai it reads "ด่านที่ 1" next to "เลเวล 1". The map hint "Press Turn to spin it" names a button that is off-screen at 1366/1440/1920 and hidden on the phone. |
| 3 | User control and freedom | 3 | Pause, drag, arrow pad and reset exist. The pad and the Move/Turn toggle sit below the fold on most desktop sizes. |
| 4 | Consistency and standards | 2 | "All courses" is a filled teal pill that reads as a selected tab, a button and a badge at once, on the page that already *is* all courses. The CTA style shifts between light and dark (filled amethyst vs pale lavender). |
| 5 | Error prevention | 3 | Nothing risky on these screens. |
| 6 | Recognition over recall | 3 | The selected-course bar repeats the island art plus name and progress. Good. |
| 7 | Flexibility and efficiency | 3 | "Play next lesson" next to "Open course" gives a fast path. |
| 8 | Aesthetic and minimalist design | 2 | Map: big empty sea, unlabelled islets, and a cramped bottom strip at desktop. Lobby: two stacked progress widgets (week + stepper) above the hero, and at 2560 a huge empty hero. Lite map: a flat teal grid with no texture. |
| 9 | Help users recover from errors | n/a | Nothing to recover from on these screens (not scored). |
| 10 | Help and documentation | 3 | A "?" is always present, and there is an instruction line under "Choose a course" (hidden on the phone). |

**Total: 24/36 on the 9 scored heuristics** (about 27/40 if scaled).

## Cognitive load

- Lobby: before the child reaches "Continue" there are 6 status objects: XP level, week grid, "My world" XP goal, side quests, the 5-dot stepper, and the "Test Garden" tag with its speech bubble. Three of them are progress meters with different units (XP, days, lessons). That is too much for Grade 5. On the phone, "Continue" is the 5th block and only just above the nav at 375x812.
- Map: one obvious action (the plaque leads to the bar, then "Open course"). The load is low. But the hint line plus the controls the hint refers to (Move/Turn) live under the fold, so the instruction points at nothing the child can see.

## Emotional journey

- Arriving at the lobby: a warm greeting plus the glowing lantern is a real "wow" moment in dark mode. In light mode the dark nebula block is a heavy slab under cream cards, which is less magical.
- Entering the map: the Knight island with tower and flag and the avatar on a dotted route reads as "your adventure starts here". It is good, but lonely: one island in a big sea with grey vignette corners feels dim and slightly gloomy in light mode, where the target felt sunny.
- Lite: a correct, calm, but flat teal grid. It feels like a placeholder, not a calmer version of the chart (no paper, no islets).

## Strengths

1. The map stays a map, never a list, at every size including 375. The grid, compass and plaque match the target's vocabulary.
2. The Knight course art appears everywhere it should: the map island, the selected-course bar thumbnail, and the lobby's "My courses" card.
3. Plain child wording landed: "Choose a course", "Tap a course on the map, then press Open course", "0 of 12 done", "Play next lesson". No "Set sail", "Stage" or "Island N" seen on any opened capture.
4. Thai copy reads naturally ("แตะคอร์สบนแผนที่ แล้วกด เปิดคอร์ส", "ทำแล้ว 0 จาก 12"). Thai line height looks loose, not clipped, on desktop.
5. Dark mode is coherent. The plaque keeps its parchment fill and stays readable on the dark chart.
6. "Where am I, what next" holds on the map: the sidebar shows Learn, the header says "My lessons / Choose a course", and the next step is the bar's primary button.

## Priority issues

**P1-1: The map's helper controls are below the fold, and the hint text refers to them.**
At 1366x768, 1440x900, 1920x1080 and 768x1024 the Move/Turn toggle and the arrow pad are cut at the bottom edge (only their tops show). On the phone they do not show at all. Yet the line "Drag the map to look around. Press Turn to spin it." is visible.
Captures: courses-1366x768-en-light, courses-1440x900-th-dark, courses-1920x1080-en-dark, courses-768x1024-en-light/th-dark, courses-375x812-*.
Fix: put Turn/Move and the pad as an overlay inside the map frame (beside the compass), or drop "Press Turn" from the hint where Turn is not on screen.

**P1-2: Light-mode map is murky compared with the target.**
Heavy dark-teal vignette corners and grey-green sea make the light theme look dusky. The target was a light parchment-paper chart with crisp ink.
Captures: courses-1366x768-en-light, courses-768x1024-en-light, courses-2560x1440-th-light.
Fix: lighten the vignette in light theme, and add a paper tint and grain so it reads as a chart, not deep water.

**P1-3: The map is sparse relative to the target ("keep it and make it richer").**
There is one labelled plaque. The other 8-10 islets are unlabelled and could look tappable. There is no route network or second plaque, and no "you could go here next" hint. Partly data (one course on this account), but the plan asked for richer.
Captures: courses-1920x1080-en-dark, courses-2560x1440-th-light.
Fix: give decorative islets "Coming soon" or locked plaques or a non-interactive look, and draw the route continuing past the Knight island.

**P1-4: "Level" means two things.**
The XP badge says "Level 1 · 0/200 XP", while the next lesson is titled "Level 1 · Light the camp" with the sub-line "Coding Knight · Level 1". The stepper adds "Lesson 1 of 5 · Level 1", and the map says "0 of 12 done". A Grade 5 child cannot tell levels, lessons and units apart.
Captures: lobby-1366x768-en-light, lobby-375x812-en-light, lobby-1366x768-th-dark (เลเวล 1 vs ด่านที่ 1).
The lesson titles are **content/data**, but the lobby chrome ("Level 1" sub-line, "Lesson 1 of 5") is UI.
Fix: rename the XP badge or the lesson unit, and make the stepper count match the course count.

**P1-5: The Lite map is a placeholder-looking flat grid.**
It has no paper, no islets and no vignette, just a flat teal fill with grid lines.
Captures: courses-1440x900-en-light-lite, courses-1440x900-th-dark-lite, courses-390x844-*-lite.
Fix: keep the static paper texture and 2D islet silhouettes in Lite. Lite should cut motion and GPU work, not the chart's identity.

**P2-1: Dark-mode primary CTA may be low contrast (not measured).**
On the phone, "เปิดคอร์ส" (Open course) shows as light text on pale lavender. On desktop dark it appears as navy text. Visually it looks under 4.5:1 on the phone.
Captures: courses-375x812-th-dark, courses-390x844-th-dark-lite. Compare lobby-375x812-th-dark "ไปต่อ" (Continue), which looks dark-on-lavender.
Measure before the gate.

**P2-2: Thai bottom nav is cramped.**
At 375 the labels wrap to two lines ("ตาราง/เรียน", "โลก/ของฉัน"). At 390 Lite they fit with no gap between "ตารางเรียน" and "โลกของฉัน".
Captures: courses-375x812-th-dark, lobby-375x812-th-dark, courses-390x844-th-dark-lite, lobby-390x844-th-light-lite.

**P2-3: Phone map drops the instruction line.**
The phone header shows only "Choose a course" (no "Tap a course…" line). The decorative islets and the Pause control also disappear, so the phone map has no "what to do" text other than the button.
Captures: courses-375x812-en-light, courses-375x812-th-dark.

**P2-4: Lobby hero balance at large sizes.**
At 1920 and 2560 the "Next lesson" card is pushed to the far bottom-right corner, and the hero becomes a huge empty nebula. At 2560 the "My courses" row holds one small card in a full-width panel.
Captures: lobby-1920x1080-th-light, lobby-2560x1440-en-dark, lobby-2560x1440-th-light.

**P2-5: Lobby hero art does not relate to the course.**
A generic purple rune lantern represents "Light the camp" for Coding Knight, while the Knight course art (tower island) is not in the hero. The story connection is weak.
Captures: lobby-1366x768-en-light, lobby-2560x1440-en-dark.

**P2-6: "All courses" chip is ambiguous.**
On the all-courses page, a filled teal pill labelled "All courses" reads as a selected filter with no siblings.
Captures: courses-1366x768-en-light, courses-768x1024-en-light.

**P3-1: Developer footer visible at 2560.**
"เชื่อมต่อ Supabase แล้ว" with a "ตรวจสอบอีกครั้ง" button shows bottom-right. This is debug chrome on a child screen.
Capture: courses-2560x1440-th-light.

**P3-2: Data, not UI.**
"Test Garden" (the synthetic account's world name) and "CK Learner" are English inside Thai screens. This is a data issue only.

**P3-3: Lobby phone hides the hero.**
"Test Garden" and the speech bubble start under the bottom nav at 375 and 390 (clipped). This is acceptable scroll, but the pill is visibly cut.
Captures: lobby-375x812-en-light, lobby-390x844-th-light-lite.

**P3-4: Mixed lobby XP display.**
The 768 EN dark greeting wraps as "Hello, CK / Learner" beside the side-quests pill, which is awkward.
Capture: lobby-768x1024-en-dark.

## Persona red flags

- **Thai Grade 5 first-timer:** "เลเวล 1" vs "ด่านที่ 1" vs "บทเรียนที่ 1 จาก 5" vs "ทำแล้ว 0 จาก 12". Four counters, and they do not add up.
- **Child who taps everything:** unlabelled islets look like more courses, and tapping them presumably does nothing (not checked).
- **School ThinkPad at 1366x768:** the map is in view, but the controls it tells you to press are off-screen.
- **Low-vision or dark-mode phone user:** the pale-lavender CTA in dark mode (P2-1).

## Minor observations

- The compass is a nice touch. The plaque pointer correctly sits over the island.
- The avatar's dotted route ends just short of the island at all sizes. It reads well.
- The selected-course bar uses a forest-green outline (staff-style Pine), which is slightly off-palette for a learner screen. Check the token.
- The header "My learning" pill and the sidebar "Learn" duplicate the same location cue.

## Scores against the target and plan (looks, per view group)

| View group | Captures used | Score | Below 90? |
|---|---|---|---|
| Map desktop (1366-2560) | 1, 2, 7, 8, 9 | 80 | **Yes, below 90** (P1-1, P1-2, P1-3, P3-1) |
| Map tablet (768) | 5, 6 | 80 | **Yes, below 90** (P1-1, P1-2) |
| Map phone (375) | 3, 4 | 78 | **Yes, below 90** (P2-1, P2-2, P2-3, sparse) |
| Map Lite (1440, 390) | 10, 11, 23, 24 | 70 | **Yes, below 90** (P1-5) |
| Lobby desktop | 12, 13, 14, 15, 22 | 82 | **Yes, below 90** (P1-4, P2-4, P2-5) |
| Lobby tablet | 18, 19 | 83 | **Yes, below 90** (P1-4, P3-4) |
| Lobby phone | 16, 17 | 80 | **Yes, below 90** (P1-4, P2-2, P3-3) |
| Lobby Lite | 20, 21 | 81 | **Yes, below 90** (P1-4, P2-2) |

**Verdict: NEEDS WORK.** No view group reaches 90. The map now keeps the target's chart vocabulary and is in view on open at 1366x768 and 375x812 (that plan point is met). Before any group can pass, these must be fixed: the off-screen controls the hint names, the murky light theme, the flat Lite chart, and the double meaning of "Level".
