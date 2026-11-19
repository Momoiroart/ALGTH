# Impeccable critique: HKICO full test, scored mode (Claude self-review)

**Synthetic, not live.** It is based on the 60 pictures in `capture/scored/` (see `scored-score-sheet.md`) and on the code at
d0939ecb. Mode: Operate (a child doing a timed-feeling task); design file `design.md` "Lantern Isles".

## What works
- **The lock is said in three places at once.** The card shows the mark (cross or tick), the dock chip says it in words
  ("Not right. This answer is locked." / "ไม่ถูก คำตอบข้อนี้ล็อกแล้ว") and Pong's line moves on ("That one is locked. On
  to the next one!"). A wrong answer never names the right choice, and Pong never invites a retry.
- **The child is told before they click.** The dock hint "Check or Next locks your answer." /
  "พอกดตรวจหรือไปข้อถัดไป คำตอบจะล็อกทันที" sits beside the buttons on every open question, and the stage note says how
  marking works. No surprise lock.
- **The last page leads with the score.** "6/20 questions right" in a large figure, the best round under it, then one mark per
  question (right / wrong / blank) that opens that question read-only. This replaces Pong alone in the middle of the
  page (the Owner's ask, "Show the score not just Pong standing the middle").
- **Try it** sits under the reference picture with a plain line ("Try out this topic with blocks. Nothing you build here is
  marked or saved.") and a secondary button, so it never competes with the answer.
- **Same workspace as every lesson:** stepper, Code | Task | Pong zones, card corners, tokens. Thai reads naturally.

## Problems, by priority
1. **P2, phone EN open dock is 3 rows (147 px, 17-18%).** The hint takes its own row, then Check, then Next. It still
   fits and nothing hides, but it eats reading room. Option: drop the hint under 400 px once the child has seen it, or
   put the hint in the task card on phones. Left for Relief's call.
2. **P3, 1366 EN right-answer chip wraps** to 2 lines (dock 80 px). Controls stay on one row.
3. **P3, 768 done page:** the stage under the score card has no side gutter.
4. **P3, wider than 1600 px on a normal lesson's done page** may show the same stage-over-card overlap I fixed for the
   test page. Not checked.

## Anti-patterns checked
- No colour-only meaning: every mark has an icon and words.
- No raw hex in the new CSS (tokens only); no new font; no new motion.
- No hidden key: the client never knows the right choice (the server marks it), and nothing in the bundle names one.

## Score
Lowest view 90, most views 92-93 (rows in `scored-score-sheet.md`). Code checks: tsc 0, focused vitest 107/107, build 0.

## Round 2 (Relief REVIEW 19 Nov 06:54 fixes 1-8; pictures `capture/shots-r2/`)

### What works
- **"Not marked" is said in words and an icon everywhere**, never colour alone: the score page chip "Question 8 / Not marked"
  (ข้อที่ 8 / ไม่ตรวจ) with a slashed circle and an ink edge, the dock "Locked. This question is not marked, so it does not
  count." and Pong's plain locked line with no right/wrong card. The total counts marked questions only (4/18 in the
  synthetic 20-question set; Set 7 = 14).
- **A closed test says so plainly** in the dock and on Pong's card ("This test is closed now, so no more answers can be
  marked. Go back to your class."), with a lock icon; nothing stays stuck on "press once more".
- **The score page now reads as one calm board:** desert stage on the same row as the card, no stray sky band or grass line,
  four chips a row from 1024 to 1599, and the main button in the first screen at 1366x768 and on phones.

### Problems, by priority
1. **P3, closed line is long in English:** 3 lines in the dock at 1366 and 1440 (104 px). It fits on one control row. A
   shorter EN line ("This test is closed. Go back to your class.") would save a line; the copy came from the fix list, so I
   leave it for Relief's call.
2. **P3, 1920 score page:** much empty paper under both columns (short content on a tall screen). No content to add without
   inventing.
3. **P3, phone sticky bar** covers half a chip row while scrolling; it clears at the end. Standard bottom-bar behaviour.
4. **Not checked:** a normal lesson's done page at 1600+ (needs the demo DB).

### Anti-patterns checked
- Tokens only (layout test "uses tokens only for colour" passes); no new font, motion or hover-only action.
- Sticky bar has a solid surface and a border, so chips never show through text.

### Score
Lowest view 90 (EN closed dock at 1366/1440), most 92-94 (`scored-score-sheet.md`, round 2). Code checks: tsc 0, build 0,
focused vitest 7 files 173/174 with 1 load timeout, rerun alone 70/70; after the last CSS change 3 files 61/61.
