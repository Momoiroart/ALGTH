# P1 · HKICO lesson (3-zone workspace) · builder self-score sheet (Claude, 2026-11-14 18:15, rule 11 + rule 25 gate 1)

Round: fixes for Relief's re-gate `docs/design-library/notes/gate-P1-9083bcfa.md` (TEAM_CHAT 17:01, fixes 1-6), on `claude/t1-p1-fix`, head 1ddc5990 (the sheet commit sits on top).
The 17:00 sheet (gate 6c7a4f4e round) is replaced by this one; its pictures are in git history at 523bf25f for before / after.

Mock (opened again this round): `docs/plan/pictures/mock/t1-lesson.png` (PC rows) and `docs/plan/pictures/mock/t1-lesson-phone.png` (768 and 375 rows; 768 uses the phone mock's stacking).
Live pictures, all in `capture/shots/final/`, taken by `capture/final.mjs` at 1ddc5990 on http://127.0.0.1:5175 (demo.student.ready):
- `<size>-<lang>.png`: the Write step (step 5 of 6, "Question 7 of 8"), where the demo student is.
- `<size>-<lang>-guess.png`: step 1 (Guess) looked back at from its dot (at 375 the dot is hidden; the script clicks it the same way).
Scorer: Claude. I opened every one of the 20 pictures and both mocks myself this round (18:10-18:15).
Captures press nothing but sign-in, Esc (tour) and a step dot. They never press Run, Check, Save, Next or an answer, so they leave no data behind. The language is set in the browser only (localStorage).

## Measures (`capture/shots/final/measure.json`, all 20 views)
- sideways scroll 0 (scrollWidth = screen width) in all 20;
- learner targets under 48 px: 0; visible text under 16 px: 0 (`small: []`, `tiny: 0`; Blockly's own SVG field text is the editor, a note only);
- WebGL canvas present in all 20;
- counter "Step 5 of 6 · Write" / "Step 1 of 6 · Guess" and the Thai "ขั้นที่ 5 จาก 6 · เขียน" / "ขั้นที่ 1 จาก 6 · ทาย".

| Size | Stage picture, Write | Stage picture, Guess | Dock Write TH / EN | Dock Guess TH / EN | Goal strip |
|---|---|---|---|---|---|
| 1920x1080 | 488 × 340 | 577 × 340 | 164 / 163 | 73 / 72 (cards in the task foot, fix 2) | 73 |
| 1440x900 | 359 × 340 TH, 359 × 313 EN | 425 × 305 TH, 425 × 296 EN | 164 / 163 | 108 / 107 | 73 |
| 1366x768 | 339 × 270 TH, 339 × 252 EN | 401 × 244 TH, 401 × 240 EN | 164 / 163 | 108 / 107 | 73 |
| 768x1024 | 702 × 323 | 702 × 323 | 100 / 99 | 65 / 64 | 73 |
| 375x812 | 341 × 240 | 341 × 240 | 113 / 118 | 113 / 118 | 104 |

Every stage picture is inside the 240-340 band (PLAN_NOW :119/:134).

## Code checks
- tsc 0 at 1ddc5990 (from `platform/`).
- posn: PyStepsPlayer 187/187 and lessonLayout 14/14 at 1ddc5990 (the only files 1ddc5990 touches).
- ui vitest 181/181 at 754e9111; web shell + student 585/585 at 754e9111.
- posn full run 5970/5972 at 754e9111: PyStepsPlayer "Welcome back" (5 s) and order.test CPython (60 s) timed out under load, plus one worker crash in interpret-same; all three pass alone.

## Looks shared by every view (written once, counted in each row)
- 6 step dots against the mock's 4 (the lesson has 6 steps).
- The task card is the kit TaskBrief (What to do + a 2 × 2 grid + "Show the steps"), not the mock's five chip rows.
- The trace zone shows Blockly blocks for this Blockly lesson, not the mock's Python lines; the Boxes do the variable job.
- Full width with 16 px gutters (Owner 11:24), not the kit's 1680 cap. See "1680 clash".
- Write and Guess use different column widths (1920: Write code 790 / task 545 / stage 490; Guess trace 578 / task 665 / stage 578), so the zones move when the step changes.
- Blockly's toolbox names (Text, Math, Logic, Loops, Variables) stay English in TH (Blockly's own; code words stay English, rule 18).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P1 Write | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-en.png | Shared looks. The welcome note wraps "Go to Fix" to a second row, so "Pong's camp board" text sits under "More below". The hint panel shows "Hint 1: the idea" and its first line, the rest under "More below". About 270 px of paper under the stage card. Zoom buttons now one row left of the bin (fix 3). | 90 |
| P1 Write | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-th.png | Shared looks. Everything shows (camp board, hint 1 line, dock); no "More below". About 300 px of paper under the stage card. | 91 |
| P1 Write | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-en.png | Shared looks. The task card ends at the "You have / Done when" first lines, the rest under "More below". The hint text and the Pong card's last line and trail are cut under "More below". Blocks scaled to fit (field text about 12 px, the editor's own). | 90 |
| P1 Write | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-th.png | Shared looks. As EN, but the Pong card shows whole with its trail. The welcome text wraps "เขียน / โปรแกรม" beside its button, "ไปที่ขั้นแก้บั๊ก" on a second row. The stage camera caught Pong small at the left edge (the walk; not a fault, but the seal is tiny in this frame). | 90 |
| P1 Write | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-en.png | Shared looks. Back is an icon-only chevron (named for screen readers). The task shows the whole "What to do" line and "Show the steps"; the grid is under "More below". The hint body is fully under "More below" (only the tab row shows). The Pong card is cut after 2 lines. | 90 |
| P1 Write | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-th.png | Shared looks. As EN; the task line "พิมพ์ n เพิ่ม n อีก 5 แล้วพิมพ์ n อีกครั้ง" shows whole. The Pong card's third line is half-cut under "เลื่อนลงดูต่อ". | 90 |
| P1 Write | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-en.png | Shared looks. One kit bar (ticks, "5 Write" named); the "6★" dot and the saved tick sit close together. The editor ends at "More below" (the zoom row sits under it); the task card starts at y 750 and the stage is below the fold (phone order: trace, task, stage). The dock shows "Next question is open" (status wins over the task line on a revisit). | 90 |
| P1 Write | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-th.png | Shared looks. As EN ("5 เขียน"); the saved tick has more room. | 90 |
| P1 Write | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-en.png | Shared looks. Counter "Step 5 of 6 · Write" in the bar; saved is an icon-only tick (named). The welcome buttons stack on 2 rows, so the editor starts at y 480 and runs under the dock; its "More below" is below the dock (page scroll). Goal strip 104 px. The long block passes the edge: arrow chip shows (fix 9). Dock 118 px. | 90 |
| P1 Write | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-th.png | Shared looks. As EN but the welcome buttons fit one row; the editor ends at "เลื่อนลงดูต่อ" right above the dock. Dock 113 px. | 90 |
| P1 Guess | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-en-guess.png | Shared looks. All five answer cards and the main button now show, pinned in the task foot (fix 2; was C and D cut). The task card's grid sits under "More below". About 380 px of paper under the trace zone. The "Looking back" bar is from the revisit (a first visit has none; not captured). | 91 |
| P1 Guess | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-th-guess.png | Shared looks. As EN. | 91 |
| P1 Guess | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-en-guess.png | Shared looks. The whole task card sits under "More below" (only its top edge shows, an empty-looking sliver); the dock repeats "What to do: What is the expected output? Have a guess." over the buttons (1ddc5990), so the task is still in view. All 5 cards show, 2-up. The Pong card's last line is cut under the stage's "More below". | 90 |
| P1 Guess | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-th-guess.png | Shared looks. As EN ("ต้องทำอะไร ผลลัพธ์ที่ได้คืออะไร ลองทายดู" in the dock); the "ต้องทำอะไร" label of the card peeks above "เลื่อนลงดูต่อ". The reason wraps to 2 lines (Thai line height 1.6). | 90 |
| P1 Guess | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-en-guess.png | Shared looks. "1 Guess" named in the bar. The story fills the top of the task zone and the "Looking back" bar and task card are under "More below"; the dock repeats the task line. All 5 cards show. The Pong card is under the stage's "More below" (only its faded name shows). | 90 |
| P1 Guess | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-th-guess.png | Shared looks. As EN ("1 ทาย"); the top edge of the "Looking back" bar peeks above "เลื่อนลงดูต่อ". | 90 |
| P1 Guess | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-en-guess.png | Shared looks. "1 Guess" named, ticks for done steps. See it run sits under the blocks; the story, "Looking back" bar and the whole task card follow; the answer cards are below the fold (page scroll, expected). Dock 64 px. | 90 |
| P1 Guess | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-th-guess.png | Shared looks. As EN ("1 ทาย"). | 90 |
| P1 Guess | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-en-guess.png | Shared looks. "Step 1 of 6 · Guess". The dock repeats "What is the expected output? Have a guess." beside "Answer again" while the task card is below. The "Back to where I was" button is cut by the dock until scrolled. | 90 |
| P1 Guess | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-th-guess.png | Shared looks. As EN; the dock line fits one row; "กลับไปข้อที่ทำอยู่" shows whole above the dock. | 90 |

## Relief 17:01 fix list (gate 9083bcfa), before / after (before = Relief's pictures for that gate; after = `capture/shots/final/`)
1. Tests fold CRLF: 13c0c53f.
2. Guess cards pinned in the task zone foot over the main button from 1280x700, 2-up from 192 px: b4ee884d. Measured: every card and the main button in view at 1366x768 / 1440x900 / 1920x1080 EN+TH.
3. Zoom buttons in one bottom row left of the bin: ffdf95c9 (1920 / 1440 / 1366 Write pictures).
4. The button named as on screen, no brackets: 76193eb3.
5. The wait shows a single kit bar plus More at every width: 944a1dfb (probe at 375 and 768 EN+TH: one bar 60 / 57 px, the same height from the first wait frame to the lesson).
6. Shimmer one 1500 ms cycle: 5fa6c4df.
Also: 754e9111 (the editor fade ends on --color-surface; themeColors.test), cea9c3bf (keepsRoom), 1ddc5990 (this self-score: the dock repeats the task while its words sit under "More below", 1440 Guess).

## 1680 clash (flag for Relief and the Owner, unchanged)
PLAN_NOW :111, design.md :209 and the first gate's fix 4 say the top bar stops at 1680. The Owner's 11:24 word asks the lesson to fill the screen; Relief's 13:35 gate counted that met. PLAN_NOW and design.md still need the Owner's word to change.

## Not checked
- 2000 and 2560 wide this round;
- a first-visit Guess (no "Looking back" bar), the stepper motion clip, the dark theme;
- the finished-lesson tray and the final oasis walk, a wrong Check (both write data);
- the admin-only sizes (P1 is a learner screen).

Lowest row: 90. Nothing below 90. What keeps rows at 90: content behind "More below" at 1440 and 1366 (the task card at 1440/1366 Guess now carried by the dock line), short zones leaving paper below them at 1920, the stage below the fold at 768, the stacked welcome buttons at 375 EN.
