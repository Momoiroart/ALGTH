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
| 13 | Try it on wide screens (round 4, item 1) | "Try it freely" button opening a full-screen workspace at every size. | From 1600x1000 the workspace opens in place under the question picture; below that, the button as before. | `shots-r5/2560x1440-*-q3-q.png`, `1920x1080-*-q3-q.png` |
| 14 | Overview chips in Pong's panel (round 4, item 1) | Pong's panel had Pong and his line, then empty paper. | From 1600x1000, "Your test so far" with one chip per question (right / wrong / not marked / open) under Pong. | `shots-r5/1920x1080-*-q2-right.png` |
| 15 | Thai line breaks (round 4, item 2) | Pong's line broke inside "ถัดไป" at 1920 TH. | Pong's line and the stage note wrap between phrases only. | `shots-r5/1920x1080-th-q3-q.png` |
| 16 | Radio dots (round 4, item 3) | Browser blue dot on a picked choice. | Lantern Amethyst dot. | `shots-r5/1440x900-*-open.png` |
| 17 | Chip rows (round 4, item 4) | "Not marked" chips taller than the rest, so rows uneven. | Every chip as tall as the 2-line chip; rows even. | `shots-r5/*-score.png` |
| 18 | Lesson done page from 1600 (round 4, item 5) | Stage drawn over the recap cards. | Two columns: cards left, stage right on the cards' row. | `shots-r6/1600x900-*-done.png`, `1920x1080-*-done.png` |
| 19 | Top bar pills (round 4, item 7) | Fixed rule showed every name from 1366; at 1440 TH the last pill ran under "Saved". | Names when they fit (measured), counts when not; phones scroll the row inside the bar. | `shots-r6/1440x900-th-done.png`, `375x812-*-done.png` |
| 20 | Remember picture cast (self-score) | Last slime cut at 1366. | Cast sizes to the picture. | `shots-r6/1366x768-*-done.png` |
| 21 | Free workspace head on phones (self-score) | Title, lead and buttons squeezed in one row. | Title and lead a line each; Start empty and Close side by side. | `shots/390x844-*-tryopen.png` |
| 22 | Question stepper (round 4) | All 20 dots, then windowed only when cramped. | Windowed form (1-5 … 20, current with neighbours) whenever there are more than 9. | `shots-r5/*-q8-unmarked.png` |
| 23 | Overview chips (round 5, D1) | Thai "ข้อ 10".."16" wrapped to 2 lines at 1600; last row hidden under the fade. | One line per chip, every row in view. | `shots-r8/1600x1000-th-q.png` |
| 24 | "More below" (round 5, D2) | Pill and a 60 px fade over the zone's last lines (it covered Run at 1600). | Pill in its own band under the zone, with a hairline; it never covers a control. | `shots-r8/1600x1000-*-q.png`, `2560x1440-*-q.png` |
| 25 | Score page from 1600x1000 (round 5, D4) | Card and stage used the top part of the screen; chips 62-68 px; small score words. | Card and stage run to the screen's foot, Start again at the card's foot; chip rows 10% of the screen's height, larger words. | `shots-r8/1920x1080-*-score.png`, `2560x1440-*-score.png` |
| 26 | Lesson done page (round 5, D6) | Half and half from 1600; three thin review cards (205 px at 1440). | From 1440: cards 3/5, stage 2/5, review cards at least 19rem (two a row to 1734, a lone last card full width); from 1600x1000 both panels run to the screen's foot. | `shots-r8/1440x900-*-done.png`, `1920x1080-*-done.png` |
| 27 | 2560 at 100% (round 5, D3) | 16 px type; centre column half empty under the task. | Test and done page type a quarter larger; choices 10% of the screen's height. 1366-1920 and the TV unchanged. | `shots-r8/2560x1440-*-q.png` |
| 28 | Phone top bar (round 5, D5) | Scrolled away after Check and on the score page. | Stays at the top (sticky) under 1024. | `shots-r8/390x844-*-score.png` (bar at top; measured scrolled in d5) |
| 7 | Copy | Lesson stage note, Pong's wrong line ("No problem. Let's look at it again together."), "Not yet", "Look again". | Scored stage note, Pong's locked line, "Not right", short Check button; TH wrong mark "ไม่ถูก คำตอบข้อนี้ล็อกแล้ว". | `<view>-locked.png` |
