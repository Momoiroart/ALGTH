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
| 7 | Copy | Lesson stage note, Pong's wrong line ("No problem. Let's look at it again together."), "Not yet", "Look again". | Scored stage note, Pong's locked line, "Not right", short Check button; TH wrong mark "ไม่ถูก คำตอบข้อนี้ล็อกแล้ว". | `<view>-locked.png` |
