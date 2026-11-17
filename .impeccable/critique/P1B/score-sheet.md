# P1·B · lesson loading · builder self-score sheet (Claude, 2026-11-14 12:40, rule 11 + rule 25 gate 1, gate-fix round)

Round: Relief gate `docs/design-library/notes/gate-P1-b1319dcd.md` fix 5 ("loading is text only, no skeleton, CLS 0.193 / 0.168 / 0.098 / 0.051") and the minor "one clock per load".
Mock (opened): `docs/plan/pictures/mock/t1-lesson.png` (PC rows) and `docs/plan/pictures/mock/t1-lesson-phone.png` (375 rows; 768 rows use the phone mock's stacking and the PC mock's top bar). The mock shows the landed lesson. A loading view passes when it keeps the mock's frame (top bar, the three zones in the mock's order, the stage where the stage will be) so nothing jumps when the lesson lands, and when it says what is happening and how long it has waited.
Live pictures: `../P1/capture/shots/loading/<lang>-<size>[-calm]-load-<ms>ms.png`, a cold open of the lesson URL (signed in), pictures at 150, 400, 900, 1600, 3000, 6000 and 10000 ms after the open (`../P1/capture/loading.mjs`, env SIZE, LANGX, CALM). Nothing is pressed but sign-in; the language is set in the browser only.
Scorer: Claude. Per view I opened the pictures named in the row myself (frame picture, plus the rings or landed picture where named) and both mocks. The other frames of each strip were not opened; they are kept for Relief's motion check and are not scored.

What happens on a cold open (seen in the pictures):
- 0-400 ms: plain Sunlit Paper (the HTML has not parsed yet).
- about 900-1600 ms: the boot rings from `index.html` (OrbitalLoader look, centred, no words).
- about 1600-3000 ms: the route's frame: the lesson top bar (Exit, a shimmer pill where the island badge will be, Language) and the three zones with their real titles ("Your task" / "โจทย์ของเรา", "Pong's stage" / "เวทีของป๋อง"), shimmer bars in zones 1 and 2, and the stage wait card ("Getting Pong's desert ready…", clock) over the dunes with the sand boat.
- about 6 s: the lesson has landed; the stage may still show its wait card over the live lesson (1366: "0:06").
- One clock (`loadClock.ts`): the frame and the stage wait share it (no restart at 0:00); it counts from the first lesson loader, so it reads 0:00 at 1.6-3 s (the boot rings are plain HTML and do not count). "Still loading" shows after 15 s (`LOADING_SLOW`, test).

CLS from the open until 10 s (layout-shift entries, no input):

| View | CLS | | View | CLS |
|---|---|---|---|---|
| 1920 EN | 0.0080 | | 1920 TH | 0.0068 |
| 1440 EN | 0.0024 | | 1440 TH | 0.0042 |
| 1440 calm EN | 0.0142 | | 1440 calm TH | 0.0151 |
| 1366 EN | 0.0158 | | 1366 TH | 0.0164 |
| 768 EN | 0.0249 | | 768 TH | 0.0202 |
| 375 EN | 0.0249 | | 375 TH | 0.0626 |

Before (Relief, b1319dcd): 0.193 / 0.168 / 0.098 / 0.051. All 12 views are now under 0.1.

Code checks: the P1 run (`../P1/capture/checks-1314.log`, tsc 0); `loadClock` and the stage wait are covered by `TrailStage.wait.test` and the loader tests in packages/ui.

Looks shared by every view (written once, counted in each row):
- The mock has no loading state; rows judge the frame match and the loader against design.md (orbital 1400 ms / 220 ms stagger, shimmer 1500 ms).
- 0-400 ms of plain paper before the rings.
- The zone-1 title is a shimmer bar (the trace zone's name depends on the step, not known before the lesson row arrives).
- Frame columns are equal-ish; the landed lesson's columns differ (the wide-trace choice is not known before load), but the swap measured inside the CLS above.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P1·B load | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | ../P1/capture/shots/loading/en-1920x1080-load-1600ms.png, -3000ms.png | Shared looks. At 1600 ms only the rings (no words) on empty paper. At 3000 the full frame: bar, three full-width zones, stage card one line with clock. The rings' outer circle touches the card's left edge; the sun disc sits behind the clock. Large empty paper under the bars in zones 1 and 2. | 90 |
| P1·B load | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | …/th-1920x1080-load-1600ms.png, -6000ms.png | Shared looks. Frame already at 1600. The sun disc sits behind the card's right edge. At 6000 the lesson has landed and the stage card still says "กำลังเตรียมทะเลทรายของป๋อง… 0:04" over the dunes, with the boat below it. | 90 |
| P1·B load | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | …/en-1440x900-load-1600ms.png | Shared looks. Frame at 1600. The boat is drawn faded (the wait look) and its sail meets the dune line; the sun disc sits behind the card. | 90 |
| P1·B load | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | …/th-1440x900-load-1600ms.png, -3000ms.png | Shared looks. Rings only at 1600; frame at 3000 with the shimmer sweep visible. The card's title "กำลังเตรียมทะเลทรายของป๋อง…" fills the card edge to edge. Sun behind the card. | 90 |
| P1·B load calm | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | …/en-1440x900-calm-load-1600ms.png | Shared looks. One still ring, no shimmer, the boat solid; the tip "Read the task first: what should the program show?" sits in the card. The card is taller and covers the top of the sky down to the dunes. | 91 |
| P1·B load calm | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | …/th-1440x900-calm-load-1600ms.png | Shared looks. As EN; the tip "อ่านโจทย์ก่อนนะ โปรแกรมควรแสดงอะไรออกมา" wraps to two lines with "ออกมา" alone on the second. | 90 |
| P1·B load | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | …/en-1366x768-load-3000ms.png, -6000ms.png | Shared looks. No frame yet at 1600 (slower open); frame at 3000. At 6000 the lesson has landed and the stage card reads "0:06". Sun behind the card's right edge. | 90 |
| P1·B load | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | …/th-1366x768-load-1600ms.png | Shared looks. Frame at 1600. As 1366 EN. | 90 |
| P1·B load | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | …/en-768x1024-load-1600ms.png | Shared looks. The app header (brand, Language, Sign out) sits above the lesson bar, which is empty except the Back chevron. The zones stack in the mock's order; the stage card is one line (rings, words, clock); the boat sits at the fold. | 90 |
| P1·B load | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | …/th-768x1024-load-1600ms.png | Shared looks. As EN; the card's title ends in "…" before the clock. | 90 |
| P1·B load | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | …/en-375x812-load-1600ms.png, -6000ms.png | Shared looks. App header above the lesson bar (as the landed P1 phone view). The stage starts at the fold; its card overlaps the stage's side edges. At 6000 the lesson has landed at the Write step with the dock in place. | 90 |
| P1·B load | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | …/th-375x812-load-1600ms.png | Shared looks. As EN; the card's title "กำลังเตรียมทะเลทรายของป๋อง…" and clock show at the fold, the card wider than the stage's inner edge. CLS 0.063, the highest view, still under 0.1. | 90 |

## Fix 5, answered
Before: the lesson said "Opening your lesson…" in words only, no frame, and the page jumped when it landed (CLS up to 0.193). Now: boot rings in `index.html` → the route's own 3-zone frame (kit `LessonWorkspace` with shimmer bars and the stage wait in place) → the lesson, with one shared clock and "Still loading" after 15 s. CLS 0.0024-0.0626 in all 12 views.

## Not checked
- the "Still loading" line in a picture (it needs a 15 s hold; covered by the test);
- the motion of the rings and shimmer as a clip (strip frames only, not opened);
- the dark theme;
- the admin-only sizes (P1·B is a learner screen).

Lowest row: 90. Nothing below 90. What keeps rows at 90: the plain paper before the rings, the sun disc behind the stage card, the app header at 768 and 375, and the stage card overlapping the stage edges at 375.
