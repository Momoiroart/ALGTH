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
