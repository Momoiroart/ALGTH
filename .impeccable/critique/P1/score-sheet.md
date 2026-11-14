# P1 · HKICO lesson (3-zone workspace) · builder self-score sheet (Claude, 2026-11-14 12:45, rule 11 + rule 25 gate 1)

Round: fixes for Relief's gate `docs/design-library/notes/gate-P1-b1319dcd.md` (1-11 + minors) and the Owner's two items (Relief REQUEST 11:24: full width at 1920+, the win reveals the oasis).

Mock (opened): `docs/plan/pictures/mock/t1-lesson.png` (PC rows; stage look from `docs/plan/pictures/built/s-lesson-new.png`) and `docs/plan/pictures/mock/t1-lesson-phone.png` (375 rows; the 768 rows use the phone mock's stacking and the PC mock's top bar).
Live pictures, all in `capture/shots/`:
- `<size>-<lang>.png`: the Write step (step 5 of 6, "Question 7 of 8"), the step the demo student is on.
- `<size>-<lang>-guess.png`: step 1 (Guess) looked back at from the lesson bar.
- Taken on this tree: the Write pictures 11:52-11:54, the Guess pictures 12:20-12:21, and the 1366 Write pictures re-taken 12:21-12:22 after the short-screen fix.
Scorer: Claude. I opened every one of the 20 pictures and both mocks myself.
Captures press nothing but sign-in, Esc (tour) and a step dot (to look back). They never press Run, Check, Next or an answer, so they leave no data behind. The language is set in the browser only (localStorage), not saved to the profile.

Measures (`capture/shots/measure.json`, `capture/shots/measure-guess.json`, probes in `capture/*.mjs`). In every view:
- sideways scroll 0;
- learner targets under 48 px: 0;
- visible text under 16 px: 0 (`capture/smalltext.mjs`; Blockly's own SVG field text is the editor, a note only per the gate);
- WebGL canvas present;
- document height = screen height at 1920, 1440 and 1366 (no page scroll).

Canvas (stage band 240-340, PLAN_NOW :119/:134). Corrected 14 Nov after Relief's P1 #2: the first sheet gave the canvas box,
but Pong's line sat inside it, so the picture at 1366 Guess was only 186 EN / 194 TH (my "401 × 254" was the box, not the
picture: wrong). Fix 2 moves the line to the top of the stage foot, so the canvas box is now all picture. Measured from the
rendered 3D figure (`capture/stagetree.mjs`, `figure.stage3d` height = canvas height) and `capture/shots/fix2/measure.json`:

| Size | Write (picture) | Guess (picture, opened from its dot) |
|---|---|---|
| 1920 | 488 × 340 | 577 × 340 |
| 1440 | 359 × 340 TH / 313 EN | 425 × 305 TH / 296 EN |
| 1366 | 339 × 270 TH / 252 EN | 401 × 244 TH / 240 EN |
| 768 | 702 × 323 | not re-measured (Guess dot) |
| 375 | 341 × 240 | not re-measured (the dots are hidden at 375; fix 8) |

Dock height: 1366 EN 163 px (was 219), TH 164; 768 99 / 100; 375 147 EN / 113 TH.

Code checks: `capture/checks-1314.log`: ui 172/172; posn 5962/5965 in the full run, the 3 failures time-outs under load that pass alone (stage + order 71/71, PyStepsPlayer 69/69); web 3462/3464, both failures fixed and rerun (62/62); tsc 0; vite build 0 (12:41).

Looks shared by every view (written once, counted in each row):
- Next lesson sits in the top bar as a locked button until the lesson is done, and in the verdict tray after success.
- 6 step dots against the mock's 4 (the lesson has 6 steps).
- The task card is the kit TaskBrief (What to do + a 2 × 2 grid + "Show the steps"), not the mock's five chip rows.
- The trace zone shows Blockly blocks for this Blockly lesson, not the mock's Python lines; the Boxes do the variable job.
- Full width: the zones and the bar run edge to edge with 16 px gutters (Owner 11:24), not the kit's 1680 cap. See "1680 clash" below.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P1 Write | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-en.png | Shared looks. Pong is big and side-on; the trail line reads "Finish 1 more step and Pong reaches the oasis." The stage band stops at 340, so the stage foot has about 280 px of empty paper. The hint panel ends at "More below". | 91 |
| P1 Write | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-th.png | Shared looks. About 130 px of paper between the camp-board text and the dock in the middle zone. The welcome buttons sit on one row. Stage foot as EN. | 90 |
| P1 Write | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en.png | Shared looks. Blocks are scaled to 0.75 (about 12 px field text; the + button restores) so the whole "with message" line shows. The task card is cut, with "More below". | 90 |
| P1 Write | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-th.png | Shared looks. As EN. The heading wraps "เขียน / โปรแกรม". | 90 |
| P1 Write | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-en.png | Shared looks. Back is an icon-only chevron (its name kept for screen readers). The welcome note's two buttons share one row. The task card shows "What to do" and the whole line "Print n, add 5 to it, then print n again."; the rest is under "More below". The verdict "Your screen matches…" and the hint tabs are cut under "More below". Blocks scaled. | 90 |
| P1 Write | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-th.png | Shared looks. As EN; the task line "พิมพ์ n เพิ่ม n อีก 5 แล้วพิมพ์ n อีกครั้ง" shows whole. | 90 |
| P1 Write | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-en.png | Shared looks. The app header shows above the lesson bar (the mock has only the lesson bar). Dots are numbers only. Blockly ends at "More below". The welcome row passes under the fixed dock when scrolled. | 90 |
| P1 Write | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-th.png | Shared looks. As EN. | 90 |
| P1 Write | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-en.png | Shared looks. App header above the lesson bar. "Got 8/13" wraps. The "prompt for" block runs past the workspace's right edge (a phone keeps full block size and the workspace scrolls; 0.75 would still be 310 px over). The dock is 147 px. | 90 |
| P1 Write | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-th.png | Shared looks. As EN; the dock is 113 px. | 90 |
| P1 Guess | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-en-guess.png | Shared looks. About 200 px of paper above and below the waiting panel in the trace zone. Answer card B is cut under "More below". Stage foot empty (about 250 px). The oasis glimpse shows its palms. | 90 |
| P1 Guess | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-th-guess.png | Shared looks. As EN. | 90 |
| P1 Guess | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en-guess.png | Shared looks. The verdict reason sits on one line. The task card is cut under "More below". | 91 |
| P1 Guess | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-th-guess.png | Shared looks. The reason wraps to 2 lines (Thai line height 1.6). Task card cut as EN. | 90 |
| P1 Guess | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-en-guess.png | Shared looks. The current dot shows "1" without its name. The reason is cut behind the stage's "More below". "Show the steps" fades under "More below". | 90 |
| P1 Guess | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-th-guess.png | Shared looks. Current dot "1" without "ทาย". The steps show with the "Have / Done when" headings. Reason cut as EN. | 90 |
| P1 Guess | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-en-guess.png | Shared looks. App header above the lesson bar. See it run sits just above the task. The dock holds Answer again + Go to the next step. | 90 |
| P1 Guess | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/768x1024-th-guess.png | Shared looks. As EN. | 90 |
| P1 Guess | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-en-guess.png | Shared looks. "Step 1 of 6 · Guess". The dock line repeats the question. The "Looking back" panel sits under the dock until scrolled. | 90 |
| P1 Guess | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-th-guess.png | Shared looks. "ขั้นที่ 1 จาก 6 · ทาย". As EN. | 90 |

## Owner items (Relief REQUEST 11:24), before / after
1. **Fill the screen at 1920 and wider.** Before (d9b5832b, bar and zones capped): `capture/shots/before/1920x1080-en.png`, `-th.png`, `-en-guess.png`. After: `capture/shots/after-width/1920x1080-en.png` / `-th.png`, `2000x1100-en/th.png`, `2560x1440-en/th.png` (plus 1440 EN and 375 TH to show nothing else moved). Measured: zones 1888 / 1968 / 2528 wide at 1920 / 2000 / 2560 (16 px each side); sideways scroll 0.
2. **The win reveals the oasis.** The oasis sits at the trail's end, so a win on a step before the last only moved Pong along and showed nothing of it. Now:
   - (a) each finished step grows more of the oasis in, before Pong gets there: the palms one by one, then the grass (the glimpse = share of the trail walked);
   - (b) after each win the camera looks ahead to it, holds, and comes back to Pong (`capture/shots/peek/1920x1080-en-00.png` shows the palms, `-06.png` is back on Pong; frames 00-19 + `-full.png`, TH too);
   - (c) the trail card says which step does it: "2 more steps to the oasis. Each one you finish shows more of it." / "Finish 1 more step and Pong reaches the oasis." (TH: "ทำอีก 1 ข้อ ป๋องก็ถึงโอเอซิสแล้ว");
   - (d) the lesson's last win walks Pong in and the water fills (the existing found-oasis reveal; not captured, a real finish writes data). Calm and instant trails show the trail at once with no glimpse, cheer or look-again (desert3d.ts, test).
The effects the Owner liked are unchanged.

## 1680 clash (flag for Relief and the Owner)
PLAN_NOW :111, design.md :209 and gate fix 4 say the top bar stops at 1680. The Owner's 11:24 word asks the lesson to fill the screen. I followed the Owner: the bar and zones run full width with 16 px gutters (at 1920 the kit top bar's content is 1693 EN / 1728 TH). PLAN_NOW and design.md need the Owner's word to change; until then this is an open clash, not a silent change. The 240-340 stage band is kept.

## Not checked
- the stepper motion clip;
- the dark theme;
- the finished-lesson tray and the final oasis walk (a real finish writes data);
- a wrong Check (writes data);
- the admin-only sizes 1366×657, 1280×609, 1536×753 and 110% (P1 is a learner screen).

Lowest row: 90 (most rows). Nothing below 90. What keeps rows at 90: empty stage foot under the 340 band at 1920, content behind "More below" at 1366 and 1440, the app header at 768 and 375, and the nameless current dot at 1366 Guess.
