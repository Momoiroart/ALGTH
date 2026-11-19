# Look change list (Old | New): HKICO full test, scored mode

For Relief's gate deck: one Old | New switch per part, keep new / keep old / change. "Old" is the full test before this
branch (gate c516f3ad). New pictures are in `capture/scored/`.

| # | Part | Old | New | New picture |
|---|---|---|---|---|
| 1 | Lock and mark | No marking in the test: the pick could change at any time and the withheld note said it is marked later. | Check or Next locks the answer; the card shows a cross or tick, the dock chip says "Not right / Right! This answer is locked." | `<view>-locked.png`, `<view>-q2-right.png` |
| 2 | Lock hint | None. | "Check or Next locks your answer." beside the buttons; short Check label so the dock stays on one row (desktop, tablet). | `<view>-q3-open.png` |
| 3 | Last page (ตรวจข้อสอบทั้งชุด) | Pong alone in the middle with the old map header. | New stepper header; score card first ("6/20 questions right", best round), a mark per question that opens it read-only, "Start a new round"; two columns at 1600 px and wider. | `<view>-done.png` |
| 4 | Try it | None. | Try-it box under the reference picture: one line and a secondary button that opens the free block playground (nothing marked or saved). | `<view>-try.png` |
| 5 | Question pictures | Some tall pictures cut off. | Pictures re-cut and shown whole (final cut into export v4 is Relief's run; box list pending on Relief QUESTION 00:04). | `<view>-locked.png` (synthetic boxes) |
| 6 | Withheld note | The withheld (marked later) note under the choices. | Removed in scored mode (the answer is marked at once). | `<view>-q3-open.png` |
| 8 | Unmarked question (round 2) | Did not exist. | Set 7 Q8/Q9-style questions: lock like the others, chip "Question 8 / Not marked" (icon + ink edge), dock "Locked. This question is not marked, so it does not count.", Pong's locked line, total = marked only. | `shots-r2/*-q8-unmarked.png`, `*-done-unmarked*.png` |
| 9 | Closed test (round 2) | Next/Mark could stay on "press once more". | Lock icon + "This test is closed now..." in the dock and on Pong's card. | `shots-r2/*-q3-closed.png` |
| 10 | Buttons (round 2) | "Next", "Mark my whole test". | "Next question", "Mark my test"; new EN mark note. | `shots-r2/*-q2-right.png` |
| 11 | Chips (round 2) | 3 chips a row wrapped at 1366 EN; phone chips wide. | Chips at least 10.5 rem; tighter phone chips; right chip on one line. | `shots-r2/1366x768-*-q2-right.png` |
| 12 | Score page layout (round 2) | Card met the screen edge at 1440/1920 and 768; stage 16 px lower than the card; blue band and green line around the desert; 4:3 letterbox; button below the fold at 1366x768 and on phones. | 16 px gutters below 1024, 32 px from 1024; stage on the card's row, desert only, fills the frame; card 3/5 wide below 1600 (4 chips a row); phone action row sticks to the lower edge. | `shots-r2/*-done-unmarked*.png` |
| 7 | Copy | Lesson stage note, Pong's wrong line ("No problem. Let's look at it again together."), "Not yet", "Look again". | Scored stage note, Pong's locked line, "Not right", short Check button; TH wrong mark "ไม่ถูก คำตอบข้อนี้ล็อกแล้ว". | `<view>-locked.png` |
