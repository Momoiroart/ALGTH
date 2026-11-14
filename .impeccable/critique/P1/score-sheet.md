# P1 · HKICO lesson (3-zone workspace) · builder self-score sheet (Claude, 2026-11-14 17:00, rule 11 + rule 25 gate 1)

Round: fixes for Relief's gate `docs/design-library/notes/gate-P1-6c7a4f4e.md` (TEAM_CHAT 13:35, fixes 1-9), on `claude/t1-p1-fix`, head 523bf25f (the sheet commit sits on top).
The 12:45 sheet (round 1, gate b1319dcd) is replaced by this one; its pictures stay in `capture/shots/` for before / after.

Mock (opened again this round): `docs/plan/pictures/mock/t1-lesson.png` (PC rows) and `docs/plan/pictures/mock/t1-lesson-phone.png` (768 and 375 rows; 768 uses the phone mock's stacking).
Live pictures, all in `capture/shots/final/`, taken by `capture/final.mjs` at 523bf25f on http://127.0.0.1:5175 (demo.student.ready):
- `<size>-<lang>.png`: the Write step (step 5 of 6, "Question 7 of 8"), where the demo student is.
- `<size>-<lang>-guess.png`: step 1 (Guess) looked back at from its dot (at 375 the dot is hidden; the script clicks it the same way).
Scorer: Claude. I opened every one of the 20 pictures and both mocks myself this round.
Captures press nothing but sign-in, Esc (tour) and a step dot. They never press Run, Check, Save, Next or an answer, so they leave no data behind. The language is set in the browser only (localStorage).

## Measures (`capture/shots/final/measure.json`, all 20 views)
- sideways scroll 0 (scrollWidth = screen width);
- learner targets under 48 px: 0;
- visible text under 16 px: 0 (Blockly's own SVG field text is the editor, a note only);
- WebGL canvas present;
- Guess counter "Step 1 of 6 · Guess" / "ขั้นที่ 1 จาก 6 · ทาย".

| Size | Stage picture, Write | Stage picture, Guess | Dock height TH / EN | Goal strip | Blocks pass the edge |
|---|---|---|---|---|---|
| 1920x1080 | 488 × 340 | 577 × 340 | 164 / 163 | 73 | no |
| 1440x900 | 359 × 340 TH, 359 × 313 EN | 425 × 305 TH, 425 × 296 EN | 164 / 163 | 73 | no |
| 1366x768 | 339 × 270 TH, 339 × 252 EN | 401 × 244 TH, 401 × 240 EN | 164 / 163 | 73 | no |
| 768x1024 | 702 × 323 | 702 × 323 | 100 / 99 | 73 | no |
| 375x812 | 341 × 240 | 341 × 240 | 113 / 118 | 104 | yes (edge fade + arrow chip) |

Every stage picture is inside the 240-340 band (PLAN_NOW :119/:134).

## Code checks
- tsc 0 (at edfdd95a; 523bf25f changes only lesson-shell.css and its test).
- ui vitest 178/178 at 523bf25f.
- posn vitest 5967/5969 in the full run at edfdd95a; the 2 fails were time-outs under load and both files pass alone (85/85). 523bf25f touches no posn file.
- web vitest 3466/3466 at b3f6c9ed; not rerun since (no web file changed in fix 9 or the dock fix).

## Looks shared by every view (written once, counted in each row)
- 6 step dots against the mock's 4 (the lesson has 6 steps).
- The task card is the kit TaskBrief (What to do + a 2 × 2 grid + "Show the steps"), not the mock's five chip rows.
- The trace zone shows Blockly blocks for this Blockly lesson, not the mock's Python lines; the Boxes do the variable job.
- Full width with 16 px gutters (Owner 11:24), not the kit's 1680 cap. See "1680 clash".
- From 1280 each zone is as tall as its content (fix 5), so a short zone ends early and the paper shows below it, instead of an empty panel inside it.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P1 Write | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-en.png | Shared looks. The welcome note wraps "Go to Fix" to a second row, so "Pong's camp board" text sits under "More below". The hint panel shows "Hint 1: the idea" and its first line, the rest under "More below". About 270 px of paper under the stage card. | 90 |
| P1 Write | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-th.png | Shared looks. Everything shows (camp board, hint 1 line, dock); no "More below". About 300 px of paper under the stage card. | 91 |
| P1 Write | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-en.png | Shared looks. The task card ends at "You have / Done when" first lines, the rest under "More below". The hint panel and the Pong card's last line ("reaches the oasis") are cut under "More below". Blocks scaled to fit (field text about 12 px, the editor's own). | 90 |
| P1 Write | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-th.png | Shared looks. As EN. The welcome text wraps "เขียน / โปรแกรม" beside its button. The Pong card shows its trail dots. | 90 |
| P1 Write | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-en.png | Shared looks. Back is an icon-only chevron (named for screen readers). The task shows the whole "What to do" line and "Show the steps"; the grid is under "More below". Hint text and the Pong card's last line cut under "More below". Blockly's own recenter button sits over the end of the long "with message" block. | 90 |
| P1 Write | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-th.png | Shared looks. As EN; the task line "พิมพ์ n เพิ่ม n อีก 5 แล้วพิมพ์ n อีกครั้ง" shows whole. Blockly's recenter button over the "n?" end of the long block. | 90 |
| P1 Write | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-en.png | Shared looks. The kit bar is the only bar (fix 8): ticks for done steps, "5 Write" named. The welcome note sits on top. The editor ends at "More below"; the task card starts at y 750 and the stage is below the fold (phone order: trace, task, stage). | 90 |
| P1 Write | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-th.png | Shared looks. As EN ("5 เขียน"). | 90 |
| P1 Write | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-en.png | Shared looks. Counter "Step 5 of 6 · Write" in the bar. Goal strip 104 px, name over box, one row. The long block passes the editor's edge: the edge fades and an arrow chip shows (fix 9). Dock 118 px, status beside the main button on 2 lines. | 90 |
| P1 Write | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-th.png | Shared looks. As EN; dock 113 px. The editor ends at "เลื่อนลงดูต่อ" right above the dock. | 90 |
| P1 Guess | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-en-guess.png | Shared looks. The looked-back view adds the "Looking back" bar, so answer cards C and D are cut under "More below" (the right card C shows only its green top) while about 380 px of paper sits under the trace zone. A first visit has no such bar (not captured: the demo student is past it). | 90 |
| P1 Guess | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1920x1080-th-guess.png | Shared looks. As EN. | 90 |
| P1 Guess | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-en-guess.png | Shared looks. The task card's grid ends under "More below" (cards below it). The Pong card's last line is cut under the stage's "More below". About 190 px of paper under the trace zone. | 90 |
| P1 Guess | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1440x900-th-guess.png | Shared looks. As EN; the reason wraps to 2 lines (Thai line height 1.6). The Pong card is cut under the stage's edge. | 90 |
| P1 Guess | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-en-guess.png | Shared looks. "1 Guess" named in the bar (fix 7). The grid is under "More below". The Pong card is under the stage's "More below". About 70 px of paper under the trace zone. | 90 |
| P1 Guess | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/final/1366x768-th-guess.png | Shared looks. As EN ("1 ทาย"); the grid's first row shows. | 90 |
| P1 Guess | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-en-guess.png | Shared looks. "1 Guess" named, ticks for done steps. See it run sits under the blocks; the task, story and "Looking back" bar follow; the grid runs under the dock until scrolled. | 90 |
| P1 Guess | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/768x1024-th-guess.png | Shared looks. As EN ("1 ทาย"). | 90 |
| P1 Guess | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-en-guess.png | Shared looks. "Step 1 of 6 · Guess". The dock status keeps both its lines beside "Answer again" (523bf25f; it was cut to "What is the expected…"). | 90 |
| P1 Guess | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/final/375x812-th-guess.png | Shared looks. "ขั้นที่ 1 จาก 6 · ทาย"; the dock status fits one line. | 90 |

## Relief 13:35 fix list, before / after (before = `review/2026-11-14_p1-regate-6c7a4f4e/`, Relief's; after = `capture/shots/final/` and the fix folders)
1. Check named on screen: 4dcb5230 (TEAM_CHAT 14:25), pictures `capture/shots/fix1/`.
2. 1366 Guess picture 240 EN / 244 TH (was 186 / 194): 92cf37b1 (14:38), table above.
3. + 4. 375 Sign out 48 × 48; brand 16 px: 8f9e9f75 (14:43), `capture/shots/fix3/`.
5. + 6. Zones sized to content, answer cards in pairs, trail card below the verdict, short-PC task line: a834450b (15:31). Still open: the 1920 Guess look-back cut above.
7. Current dot named at 1024-1366: 35f2cf74 (14:54), `capture/shots/fix7/`.
8. Kit bar alone at 768/375, ticks + named dot, welcome note on top, Next lesson out of the bar below 1024, foot gap 9-17 px: b3f6c9ed (16:05), `capture/shots/fix8/`.
9. 375 goal strip 136 → 104, dock 147 → 118, edge fade + arrow chip: edfdd95a (16:29), `capture/shots/fix9/`; plus 523bf25f (375 Guess dock status keeps its 2 lines).
Minors (calm 10 s tour popup over the code zone, sun disc behind the wait card, en-2000 peek return): not changed this round.

## 1680 clash (flag for Relief and the Owner, unchanged)
PLAN_NOW :111, design.md :209 and the first gate's fix 4 say the top bar stops at 1680. The Owner's 11:24 word asks the lesson to fill the screen; Relief's 13:35 gate counted that met. PLAN_NOW and design.md still need the Owner's word to change.

## Not checked
- 2000 and 2560 wide this round (checked in round 1 and by Relief at 6c7a4f4e; fix 5 changed zone heights since);
- a first-visit Guess (no "Looking back" bar), the stepper motion clip, the dark theme;
- the finished-lesson tray and the final oasis walk, a wrong Check (both write data);
- the admin-only sizes (P1 is a learner screen).

Lowest row: 90. Nothing below 90. What keeps rows at 90: content behind "More below" at 1440 and 1366 (and 1920 EN Write, 1920 Guess look-back) while short zones leave paper below them; Blockly's recenter button over the long block at 1366; the stage below the fold at 768.
