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
