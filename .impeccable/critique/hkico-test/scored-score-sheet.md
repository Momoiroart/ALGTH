# HKICO full test, scored mode (Set 6/7): Claude self-score

**Synthetic, not live.** Every picture comes from Claude's capture-only harness (`synthetic-hkico-test.html`, not
committed). It renders the real `PyStepsPlayer` and `LessonTopBar` with 20 invented questions and a fake marking
that stands in for the server RPCs. It has no login, backend, save, answer key or exam text. Relief's re-capture on
5176 (class "HKICO Set6", fresh login) is the live check.

- **Work:** OWNER APPROVAL 18 Nov 23:12 (scored Set 6/7 full tests), Relief ANSWER 19 Nov 00:02 fixes.
- **Branch:** `claude/set67-scored-1119`. Product fix found during this self-score: d0939ecb (scored dock on one row,
  finished test keeps the new stepper and score styles, 1600+ two columns on the score page).
- **Mock (pass mark):** `docs/plan/pictures/mock/t1-lesson.png` (desktop, tablet) and
  `docs/plan/pictures/mock/t1-lesson-phone.png` (phone). The score page has no mock of its own; it is held to the
  same Code | Task | Pong workspace, stepper and card style.
- **Live (synthetic) pictures, all in `capture/scored/`,** 5 states x 12 views = 60:
  - `<view>-locked.png`: Q1 checked with a wrong pick, locked.
  - `<view>-q2-right.png`: Q2 checked with the right pick, locked.
  - `<view>-q3-open.png`: Q3 open, nothing checked yet (the lock hint in the dock).
  - `<view>-done.png`: the last page after Mark my whole test (6 right, 6 wrong, 8 blank).
  - `<view>-try.png`: Q1 with the Try-it box under the reference picture scrolled into view.
- **Numbers:** `capture/scored/measure-<state>.json` (capture.mjs, `scored` block: mark, locked, score, score box,
  marks, Try box; plus side scroll, top-bar overlaps, phrase spill, dock height and rows).
- **How I opened them:** every picture in a contact sheet per state (desk = 1920/1440/1366, small = 768/375/390,
  TH and EN side by side), all 10 sheets opened. Full-size opens earlier in this round: 1440 TH, 390 EN, 1366 EN,
  1920 TH and EN, 768 TH done. Desktop text in the sheets is small; the measures cover what the eye cannot read there.
- **Same in every view (measured):** scrollWidth = viewport (no side scroll), 0 top-bar overlaps, 0 phrase spill.
  The "small: 5" controls in every view are the native 13 px radio dots inside the choice cards; the card (48 px
  or more) is the touch target. Same as round 3, not a defect.

**Result: every view 90 or more, none below. Lowest: 90 (phone EN open dock, 768 done gutter).**

Minor items left open (none blocks; listed for Relief):
1. Phone EN, question open: the dock stacks hint, Check and Next on 3 rows (147 px, 17-18% of the screen). TH is 2 rows.
2. 1366 EN, right answer: the "Right! This answer is locked." chip wraps to 2 lines (dock 80 px, still one row of controls).
3. 768 done page: the stage sits under the score card with no side gutter.
4. Normal (not test) lesson done pages at 1600 px and wider may have the same stage-over-card overlap I fixed on the
   test page (d0939ecb fixes the test page only). Not checked on a normal lesson.
<!-- rows generated from measure-*.json; notes and scores are mine after opening the pictures -->

### Q1 checked wrong, locked (`*-locked.png`, `measure-locked.json`)

| View | Mock | Live (synthetic) | What is wrong (first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| 1920x1080-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 73 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1920x1080-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 72 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1440x900-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 73 px, 1 row(s), 8% | contact sheet (desk) | 93 |
| 1440x900-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 72 px, 1 row(s), 8% | contact sheet (desk) | 93 |
| 1366x768-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 73 px, 1 row(s), 10% | contact sheet (desk) | 93 |
| 1366x768-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 72 px, 1 row(s), 9% | contact sheet (desk) | 93 |
| 768x1024-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 65 px, 1 row(s), 6%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 93 |
| 768x1024-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 64 px, 1 row(s), 6%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 93 |
| 375x812-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 99 px, 2 row(s), 12%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 375x812-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 98 px, 2 row(s), 12%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 390x844-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-th-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 99 px, 2 row(s), 12%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 390x844-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-en-locked.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark wrong; locked true; dock 98 px, 2 row(s), 12%; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |

### Q2 checked right, locked (`*-q2-right.png`, `measure-q2-right.json`)

| View | Mock | Live (synthetic) | What is wrong (first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| 1920x1080-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 73 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1920x1080-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-en-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 72 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1440x900-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 73 px, 1 row(s), 8% | contact sheet (desk) | 93 |
| 1440x900-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-en-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 72 px, 1 row(s), 8% | contact sheet (desk) | 93 |
| 1366x768-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 73 px, 1 row(s), 10% | contact sheet (desk) | 93 |
| 1366x768-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-en-q2-right.png` | The "Right! This answer is locked." chip wraps to 2 lines, dock 80 px. Minor. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 80 px, 1 row(s), 10% | contact sheet (desk) | 91 |
| 768x1024-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 65 px, 1 row(s), 6% | contact sheet (small) | 93 |
| 768x1024-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-en-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 64 px, 1 row(s), 6% | contact sheet (small) | 93 |
| 375x812-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 99 px, 2 row(s), 12% | contact sheet (small) | 92 |
| 375x812-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-en-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 98 px, 2 row(s), 12% | contact sheet (small) | 92 |
| 390x844-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-th-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 99 px, 2 row(s), 12% | contact sheet (small) | 92 |
| 390x844-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-en-q2-right.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark right; locked true; dock 98 px, 2 row(s), 12% | contact sheet (small) | 92 |

### Q3 open, not checked (`*-q3-open.png`, `measure-q3-open.json`)

| View | Mock | Live (synthetic) | What is wrong (first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| 1920x1080-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 73 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1920x1080-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-en-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 72 px, 1 row(s), 7% | contact sheet (desk) | 93 |
| 1440x900-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 9% | contact sheet (desk) | 93 |
| 1440x900-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-en-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 9% | contact sheet (desk) | 93 |
| 1366x768-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 10% | contact sheet (desk) | 93 |
| 1366x768-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-en-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 10% | contact sheet (desk) | 93 |
| 768x1024-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 70 px, 1 row(s), 7% | contact sheet (small) | 93 |
| 768x1024-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-en-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 70 px, 1 row(s), 7% | contact sheet (small) | 93 |
| 375x812-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 92 px, 2 row(s), 11% | contact sheet (small) | 92 |
| 375x812-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-en-q3-open.png` | Dock is 3 rows (147 px, 18% of the screen): hint, Check, Next stack. Minor. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 147 px, 3 row(s), 18% | contact sheet (small) | 90 |
| 390x844-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-th-q3-open.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 92 px, 2 row(s), 11% | contact sheet (small) | 92 |
| 390x844-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-en-q3-open.png` | Dock is 3 rows (147 px, 17% of the screen): hint, Check, Next stack. Minor. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 147 px, 3 row(s), 17% | contact sheet (small) | 90 |

### Last page: score + marks (`*-done.png`, `measure-done.json`)

| View | Mock | Live (synthetic) | What is wrong (first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| 1920x1080-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-th-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 894 wide; dock none | contact sheet (desk) | 93 |
| 1920x1080-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-en-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 894 wide; dock none | contact sheet (desk) | 93 |
| 1440x900-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-th-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 658 wide; dock none | contact sheet (desk) | 93 |
| 1440x900-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-en-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 658 wide; dock none | contact sheet (desk) | 93 |
| 1366x768-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-th-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 621 wide; dock none | contact sheet (desk) | 93 |
| 1366x768-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-en-done.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 621 wide; dock none | contact sheet (desk) | 93 |
| 768x1024-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-th-done.png` | Stage sits under the score card with no side gutter (edge to edge). Minor. | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 718 wide; dock none | contact sheet (small) | 90 |
| 768x1024-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-en-done.png` | Stage sits under the score card with no side gutter (edge to edge). Minor. | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 718 wide; dock none | contact sheet (small) | 90 |
| 375x812-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-th-done.png` | Mark grid is 2 columns; long list scrolls (expected on a phone). | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 341 wide; dock none | contact sheet (small) | 92 |
| 375x812-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-en-done.png` | Mark grid is 2 columns; long list scrolls (expected on a phone). | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 341 wide; dock none | contact sheet (small) | 92 |
| 390x844-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-th-done.png` | Mark grid is 2 columns; long list scrolls (expected on a phone). | no side scroll; bar overlaps 0; spill 0; score "6/20 ข้อที่ตอบถูก"; 20 marks (6 right, 6 wrong, 8 blank); score box 356 wide; dock none | contact sheet (small) | 92 |
| 390x844-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-en-done.png` | Mark grid is 2 columns; long list scrolls (expected on a phone). | no side scroll; bar overlaps 0; spill 0; score "6/20 questions right"; 20 marks (6 right, 6 wrong, 8 blank); score box 356 wide; dock none | contact sheet (small) | 92 |

### Q1, Try it scrolled into view (`*-try.png`, `measure-try.json`)

| View | Mock | Live (synthetic) | What is wrong (first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| 1920x1080-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-th-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 73 px, 1 row(s), 7%; Try box 471 wide | contact sheet (desk) | 93 |
| 1920x1080-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1920x1080-en-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 72 px, 1 row(s), 7%; Try box 471 wide | contact sheet (desk) | 93 |
| 1440x900-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-th-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 73 px, 1 row(s), 8%; Try box 338 wide | contact sheet (desk) | 93 |
| 1440x900-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1440x900-en-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 72 px, 1 row(s), 8%; Try box 338 wide | contact sheet (desk) | 93 |
| 1366x768-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-th-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 10%; Try box 318 wide | contact sheet (desk) | 93 |
| 1366x768-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/1366x768-en-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 78 px, 1 row(s), 10%; Try box 318 wide | contact sheet (desk) | 93 |
| 768x1024-th | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-th-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 65 px, 1 row(s), 6%; Try box 670 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 93 |
| 768x1024-en | `docs/plan/pictures/mock/t1-lesson.png` | `capture/scored/768x1024-en-try.png` | Nothing found. | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 64 px, 1 row(s), 6%; Try box 670 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 93 |
| 375x812-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-th-try.png` | "More below" fades over the Try-it text (by design, the zone scrolls). | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 92 px, 2 row(s), 11%; Try box 317 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 375x812-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/375x812-en-try.png` | "More below" fades over the Try-it text (by design, the zone scrolls). | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 91 px, 2 row(s), 11%; Try box 317 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 390x844-th | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-th-try.png` | "More below" fades over the Try-it text (by design, the zone scrolls). | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 92 px, 2 row(s), 11%; Try box 332 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |
| 390x844-en | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/scored/390x844-en-try.png` | "More below" fades over the Try-it text (by design, the zone scrolls). | no side scroll; bar overlaps 0; spill 0; mark none; locked false; dock 91 px, 2 row(s), 11%; Try box 332 wide; reference picture first, choices below (stacked layout, expected) | contact sheet (small) | 92 |


## Round 2: Relief REVIEW 19 Nov 06:54, fixes 1-8 (self-score 19 Nov 08:45-09:10)

- **Code:** branch `claude/set67-scored-1119`, WIP 8bd75b5a (fixes 1-8) plus the self-score fix commit on top (score page
  stage and main button, below). Base 1ebe53cd.
- **Live (synthetic) pictures:** `capture/shots-r2/`, only the views that changed in this round: done page with Set 7-style
  unmarked questions 8 and 9 (`*-done-unmarked.png` desktop/tablet, `*-done-unmarked-phone.png` phones), Q2 right at 1366
  (chip on one line), Q3 open on phones (dock rows), Q3 in a closed test, Q8 locked and not marked. Numbers in
  `capture/shots-r2/measure-*.json`. The synthetic test has 20 questions with 8 and 9 unmarked, so its total is 18; the real
  Set 7 is 16 questions, total 14 (Owner 06:41).
- **How I opened them:** every picture below opened by me in this session. Desktop and tablet pictures through 60% copies
  (the full-size file does not render in my viewer); phones at full size.
- **Mock (pass mark):** `docs/plan/pictures/mock/t1-lesson.png` (desktop, tablet), `docs/plan/pictures/mock/t1-lesson-phone.png`
  (phone). The score page has no mock of its own; it is held to the same workspace, stepper and card style.

**Found and fixed during this self-score (not in Relief's list, all on the score page):**
1. A 34 px blue band above the desert and a green line under it: the finished test drew the desert trek inside the meadow
   scene frame (trace.css sky padding and grass shadow). Now the stage is the desert only, corners `--radius-stage`.
2. The stage started 16 px lower than the score card (grid row 3 vs 2). Now both start at y 73 (measured 1920/1440/1366).
3. The 3D picture was letterboxed in a 4:3 box (21 px paper bands at 1440x900). Now it fills the stage, as the lesson stage does.
4. **Main button out of the first screen at 1366x768:** "Start a new round" ended at 774 (EN) / 780 (TH) px. Below 1600 the
   score card now takes 3/5 of the width, four chips a row: the button ends at 676 / 689 px; page height 768 = no scroll.
5. **Main button out of the first screen on phones:** it sat ~400 px below the fold. Now the action row sticks to the lower
   edge: button 752-800 px at 375x812, 784-832 px at 390x844 (inside the lower 120 px), resting in the card at the end.

**Result round 2: every view 90 or more, none below. Lowest: 90 (1366 and 1440 EN closed test: the closed line takes 3 lines
in the dock, 104 px).**

| View | Mock | Live | What is wrong (written first) | Measured | Opened | Score |
|---|---|---|---|---|---|---|
| done 1920x1080-th | `mock/t1-lesson.png` | `capture/shots-r2/1920x1080-th-done-unmarked.png` | Large empty paper under both columns (the page is short; nothing to fill it). | side 0; page 1080/1080; overlaps 0; spill 0; small 0; card and stage top 73; button bottom 689 | 60% copy | 92 |
| done 1920x1080-en | `mock/t1-lesson.png` | `capture/shots-r2/1920x1080-en-done-unmarked.png` | Same empty paper under the columns. | side 0; page 1080/1080; overlaps 0; small 0; stage top = card top | 60% copy | 92 |
| done 1440x900-th | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-th-done-unmarked.png` | Nothing found. Stage narrower (2/5) than before; Pong whole. | side 0; page 900/900; small 0; 4 chips a row; button 689 | 60% copy | 94 |
| done 1440x900-en | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-en-done-unmarked.png` | Nothing found. | side 0; page 900/900; small 0; 4 chips a row | 60% copy | 94 |
| done 1366x768-th | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-th-done-unmarked.png` | Button close to the lower edge (79 px clear). | side 0; page 768/768; small 0; button bottom 689 | 60% copy | 93 |
| done 1366x768-en | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-en-done-unmarked.png` | Nothing found. | side 0; page 768/768; button bottom 676 | 60% copy | 94 |
| done 768x1024-th | `mock/t1-lesson.png` | `capture/shots-r2/768x1024-th-done-unmarked.png` | Stage under the card is cut by the screen edge (it is below the card by design; page 1108). | side 0; 16 px gutters; button in first screen | 60% copy | 92 |
| done 768x1024-en | `mock/t1-lesson.png` | `capture/shots-r2/768x1024-en-done-unmarked.png` | Same as TH. | side 0; page 1102/1024 | 60% copy | 92 |
| done 375x812-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/375x812-th-done-unmarked-phone.png` | The sticky bar covers half a chip row while scrolling (by design; the row scrolls clear). | side 0; button 752-800 of 812; small 0 | full size | 92 |
| done 375x812-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/375x812-en-done-unmarked-phone.png` | Same as TH. | side 0; button 752-800 of 812 | full size | 92 |
| done 390x844-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-th-done-unmarked-phone.png` | Same as 375. | side 0; button 784-832 of 844 | full size | 92 |
| done 390x844-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-en-done-unmarked-phone.png` | Same as 375. | side 0; button 784-832 of 844 | full size | 92 |
| Q2 right 1366x768-th | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-th-q2-right.png` | Nothing found; the right chip is one line (was 2 in EN round 1). | side 0; dock 73 px, 1 row; small 5 = radio dots inside 48 px cards | 60% copy | 93 |
| Q2 right 1366x768-en | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-en-q2-right.png` | Nothing found; "Right! This answer is locked." on one line. | dock 72 px, 1 row | 60% copy | 93 |
| Q8 unmarked 1440x900-th | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-th-q8-unmarked.png` | Choice C (the locked pick) is cut by "More below" until scrolled. | mark unmarked; locked; dock 73 px, 1 row; Pong: locked line, no right/wrong card | 60% copy | 92 |
| Q8 unmarked 1440x900-en | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-en-q8-unmarked.png` | Same; chip 2 lines. | dock 80 px, 1 row | 60% copy | 92 |
| Q8 unmarked 390x844-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-th-q8-unmarked.png` | Nothing found. | dock 99 px, 2 rows; icon + words | full size | 92 |
| Q8 unmarked 390x844-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-en-q8-unmarked.png` | Status takes 2 lines (dock 120 px, 14%). | dock 120 px, 2 rows | full size | 91 |
| Q3 closed 1440x900-th | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-th-q3-closed.png` | Closed line 2 lines in the dock. | mark closed; dock 80 px, 1 row; Pong closed line | 60% copy | 92 |
| Q3 closed 1440x900-en | `mock/t1-lesson.png` | `capture/shots-r2/1440x900-en-q3-closed.png` | Closed line 3 lines in the dock (104 px). | dock 104 px, 1 row | 60% copy | 90 |
| Q3 closed 1366x768-th | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-th-q3-closed.png` | Closed line 3 lines; Pong shown as the flat desert (3D not painted at 2.5 s, capture timing). | dock 104 px, 1 row | 60% copy | 90 |
| Q3 closed 1366x768-en | `mock/t1-lesson.png` | `capture/shots-r2/1366x768-en-q3-closed.png` | Closed line 3 lines (104 px, 13.5%). | dock 104 px, 1 row | 60% copy | 90 |
| Q3 closed 390x844-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-th-q3-closed.png` | Nothing found. | dock 121 px, 2 rows; lock icon + words | full size | 92 |
| Q3 closed 390x844-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-en-q3-closed.png` | Nothing found. | dock 120 px, 2 rows | full size | 92 |
| Q3 open 375x812-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/375x812-th-q3-open.png` | Nothing found. | dock 92 px, 2 rows (was 3 in EN round 1) | full size | 93 |
| Q3 open 375x812-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/375x812-en-q3-open.png` | Nothing found; hint, then Check / Back / Next on one row. | dock 91 px, 2 rows | full size | 93 |
| Q3 open 390x844-th | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-th-q3-open.png` | Nothing found. | dock 92 px, 2 rows | full size | 93 |
| Q3 open 390x844-en | `mock/t1-lesson-phone.png` | `capture/shots-r2/390x844-en-q3-open.png` | Nothing found. | dock 91 px, 2 rows | full size | 93 |

**Round 1 open notes, now closed:** 1 phone EN dock 3 rows -> 2 rows (91 px); 2 1366 EN chip wrap -> one line; 3 768 done
gutter -> 16 px; 4 normal lesson done page at 1600+ -> **not checked**: the synthetic harness has no normal lesson, and a
real done page needs a finished lesson on the shared demo DB (Relief's window). Asked in the HANDOFF.

**Not run by me:** e2e, pgTAP, full vitest, db reset, key load, live 5176 walk. Superseded pictures kept, not used for
scores: `capture/shots-r2/375x812-*-done-unmarked.png` and `390x844-*-done-unmarked.png` (before the phone bar).

## Round 3: Relief REVIEW 19 Nov 09:53, fixes 1-2 (19 Nov 10:00)

1. **Thai not-ready card at 390x844 ran to 446 px.** One Thai phrase of 50 code units (401 px) cannot break. The TH text now
   reads "ระบบยังเตรียมตรวจคำตอบไม่เสร็จ เลยยังเปิดแบบทดสอบนี้ไม่ได้นะ รอสักครู่แล้วลองใหม่ หรือกลับไปที่ห้องเรียนก่อน"
   (same meaning, phrases of 30/29/20/26 units). Width probe on the 5188 harness with the app fonts (the card markup
   injected into the closed card, because the harness has no not-ready state): widest Thai phrase 237 px; text box 270 px
   at 360, 285 at 375, 300 at 390; scrollWidth = viewport at 360, 375 and 390, TH and EN. A unit test now keeps every Thai
   phrase on the restricted cards at 30 code units or fewer.
   **Not scored:** the real not-ready card picture. The probe pictures are injected markup for measuring, not the live card.
   Relief's walk (no key = not-ready) is the visual check; I claim no look score for it.
2. **AbortSignal.any fallback:** the RPC transport no longer calls AbortSignal.any or AbortSignal.timeout; `timedSignal`
   combines the caller's signal and a timer by hand and clears both when the call ends. Unit tests: works with both
   missing (data, time limit, caller abort), an already-aborted caller stops at once, no timer left behind.

Not touched in this round: any other view. Not run by me: e2e, pgTAP, full vitest, the live walk.
Note (not changed, outside this fix): `platform/apps/web/src/lib/backend.ts:12` also uses AbortSignal.any (since 26 Sep).
