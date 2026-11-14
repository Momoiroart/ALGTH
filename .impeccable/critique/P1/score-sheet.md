# P1 · HKICO lesson (3-zone workspace) · builder self-score sheet (Claude, 2026-11-14 03:45, rule 11 + rule 25 gate 1)

Mock (opened): `docs/plan/pictures/mock/t1-lesson.png` (PC rows) and `docs/plan/pictures/mock/t1-lesson-phone.png` (375 rows; the 768 rows are scored against the phone mock's stacking and the PC mock's top bar).
Live pictures: `capture/shots/<size>-<lang>.png` (Fix step, step 4 of 6, captured 03:27-03:28) and `capture/shots/<size>-<lang>-guess.png` (Guess step looked back at, step 1 of 6, captured 03:34-03:35, after the last fix). Scorer: Claude. I opened every one of the 20 pictures and both mocks myself.
Measures: `capture/shots/measure.json` and `capture/shots/measure-guess.json`. In every view:
- sideways scroll 0;
- targets under 48 px 0;
- WebGL canvas present;
- at 1920, 1440 and 1366 the document height equals the screen height (no page scroll).

Code checks (03:37-03:39, worktree head 5c4f74ab + this round's changes, committed with this sheet):
- ui vitest 166/166;
- posn vitest 5953/5953 (123 files);
- web vitest 3460/3460 (301 files);
- tsc 0 errors;
- vite build OK (only the usual chunk-size note).

Looks shared by every view (written once, counted in each row):
- Next lesson sits in the verdict sidebar, not the top bar (Owner 28 Oct).
- 6 step dots against the mock's 4 (the lesson has 6 steps).
- The task card is the kit TaskBrief (What to do + a 2 × 2 grid + "Show the steps"), not the mock's five chip rows.
- The trace zone shows Blockly blocks for this HKICO Blockly lesson, not the mock's Python lines with a variable inspector. The Boxes do that job in the stage foot.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P1 Fix | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-en.png | Shared looks. The canvas is 486 × 513, shorter than the mock's stage share. The heading shows the ink focus ring (the capture's Escape makes it a keyboard focus; a mouse user sees none). | 91 |
| P1 Fix | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-th.png | Shared looks. As EN; Thai heading "แก้" matches its dot. The middle zone has about 150 px of paper above the dock. | 91 |
| P1 Fix | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en.png | Shared looks. The canvas is 359 × 306 (mock about 440 × 450). Blockly cuts "prompt for number with message" at the zone edge (the workspace scrolls). The hint tabs are cut at the trace zone's scroll edge. | 90 |
| P1 Fix | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-th.png | Shared looks. Same canvas and Blockly cut as EN. The result, the replay and the run line show whole. | 90 |
| P1 Fix | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-en.png | Shared looks. Smallest canvas (339 × 200, the 200 px floor). Blockly cut as at 1440. The stage foot fits (output box ends inside the zone). | 90 |
| P1 Fix | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-th.png | Shared looks. As EN. The lesson bar shows the current dot without its name (Thai names are wider). | 90 |
| P1 Fix | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-en.png | Shared looks. Dots are numbers only from 768 to 1023 (Relief P1-a, as planned). The step name uses the h2 token, smaller than on PC. The dock is pinned at the bottom (72 px). | 91 |
| P1 Fix | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-th.png | Shared looks. As EN. | 91 |
| P1 Fix | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-en.png | Shared looks. The counter reads "Step 4 of 6 · Fix". The 2-row dock takes 118 px of the screen. The stage is far down the page, as in the phone mock. | 91 |
| P1 Fix | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-th.png | Shared looks. "ขั้นที่ 4 จาก 6 · แก้"; the dock takes 119 px. | 91 |
| P1 Guess | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-en-guess.png | Shared looks. The new waiting panel fills the top of the trace column, but about 500 px of paper stays under it. The answer cards run under the dock (the zone scrolls). | 90 |
| P1 Guess | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-th-guess.png | Shared looks. As EN; the Thai panel text wraps to 2 lines, centred. | 90 |
| P1 Guess | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en-guess.png | Shared looks. Paper under the waiting panel (about 300 px). The verdict reason leaves "8." alone on its last line. A looked-back step offers "Answer again" / "Go to the next step". | 90 |
| P1 Guess | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-th-guess.png | Shared looks. As EN; the Thai verdict reason wraps "8" to its own line. | 90 |
| P1 Guess | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-en-guess.png | Shared looks. "8." alone on its line. The canvas is 401 × 258. The task card is cut at the dock (the zone scrolls). | 90 |
| P1 Guess | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-th-guess.png | Shared looks. The current dot shows "1" without "ทาย". The verdict reason wraps to 2 lines. | 90 |
| P1 Guess | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-en-guess.png | Shared looks. The waiting panel is hidden (stacked); See it run sits right above the task. Dots are numbers only. | 91 |
| P1 Guess | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-th-guess.png | Shared looks. As EN. "บันทึกแล้ว" sits tight against dot 6. | 90 |
| P1 Guess | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-en-guess.png | Shared looks. "Step 1 of 6 · Guess". The 2-row dock (112 px) covers the "Looking back" line until scrolled. | 90 |
| P1 Guess | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-th-guess.png | Shared looks. "ขั้นที่ 1 จาก 6 · ทาย". The dock is one row (57 px). | 91 |

Not checked:
- the stepper motion clip;
- the dark theme;
- the finished-lesson tray with Next lesson (it needs a real finish, which writes data);
- a wrong Check (it writes data);
- the 1366×657 / 1280×609 / 1536×753 / 110% sizes (admin-only per rule 11; not captured for P1).

Lowest row: 90 (Fix 1440 and 1366, both languages; Guess 1920, 1440, 1366, 768 TH and 375 EN). Nothing below 90. The shared looks and the trace column's leftover paper keep those rows from scoring higher.
