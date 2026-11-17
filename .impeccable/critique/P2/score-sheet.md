# P2 · "Logbook first" game in the lesson stage · builder self-score, round 3 (Claude, 2026-11-14 21:30)

Rule 11 / rule 25 gate 1, after Relief's 14 Nov 20:13 REVIEW of round 2 (0429bcb9), fixes 1-9. The scorer (Claude) opened
BOTH pictures of every row in this session, after the last CSS change (narrow-canvas coin at the yard top) and a full
retake of all 12 views with `capture/play.mjs`. Pass mark: the Owner-approved P2 picture
`capture/shots/p2-target-1440x900-{en,th}.png`; for tablet and phone, `docs/plan/pictures/mock/t1-lesson.png` /
`t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), step 1 Guess, account `demo.qa.c05` (Student login). Every database
write in every run was blocked and logged (2 × `save_lesson_draft` per run, held, 204).

Measured on every picture (play.mjs `fit`, all 60 pictures, 12 views × 5 moments):
- Game canvas 340 px, content 340 px (no inner scroll) at all 12 views.
- Covers, all 0 at every view: line/next, line/pong, line/result, result/pong, result/next, pick/title, coin/card,
  coin/pong, coin/next, coin/result, coin/line (fix 1, fix 2, self-score).
- resultLines 1 (fix 4), valLines 1 (fix 6), titleLines 1, chipsCut 0, scroll 0.
- pickGap ("Your pick" tag to the title) 5-6 px at every view (fix 2).
- 375 TH now matches EN: cards 108/104 (ask, right) and 136/132 (wrong); yard 317 × 94 (right), 317 × 66 (wrong).

Zoomed (4×) on the retake: the Thai ghost row "ไม่มี" at 1366, 768 and 375 TH wrong: tone marks clear of the top dash,
about 12-14 px from the end dash (fix 5). The 1920 TH crop was checked the same way before the last change (same CSS).

Live pictures: `capture/shots/game-<moment>-<w>x<h>-<lang>.png`, moments 1-ask, 2-walk, 3-right, 4-wrong, 5-round3. The row
names the picture scored.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-5-round3-1920x1080-en.png` | Pong (78 px tall) reads small on a 577 px wide stage next to the target's Pong (Owner candidate). Locked round 3: dashed cards, blank bars, lock line on 2 lines, Play again clear. Empty paper under the trace zone (P1 layout). Round 3 open (the target's state) not capturable. | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1920x1080-th.png` | Pong small, as EN. "ที่เลือก" tag in its own room above the title; result chip and Pong's line one line each; +5 coin right of Pong, clear of the card. Empty paper under the trace. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1440x900-en.png` | Pong small. Next reads "Next" (short label, canvas ≤ 420), the round chip says the round. +5 coin now on Pong's left, below the card edge (was over card 1's corner before the last fix). "More below" sits under the brief (P1 minor 1, accepted). | 91 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1440x900-th.png` | Wrong: dashed red card, ghost row "wheels ไม่มี", board row lit, trail on to the board, Pong stands in the gap. Pong's line on 2 lines. Pong small. | 91 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-4-wrong-1366x768-en.png` | The brief shows only a sliver above "More below" (P1 minor 1). Ghost row "not here" on one line. Pong small. Stage, trek card and Check fit above the fold. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1366x768-th.png` | Brief sliver as EN. Pong's line on 2 lines; coin left of Pong, clear. Pong small. | 90 |
| P2 lesson stage | 1280×700 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1280x700-en.png` | The task zone's "More below" covers the question head; the trek card is cut under its own "More below"; "Saved" shows as an icon only. Title chip hidden (narrow canvas, on purpose). Result chip one line now (fix 4). Pong small. | 90 |
| P2 lesson stage | 1280×700 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1280x700-th.png` | Same top bar / "More below" items as EN. Ghost row "ไม่มี" whole, dashes clear. Pong's line on 2 lines. Pong small. | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-4-wrong-768x1024-en.png` | Stage under the task (as the mock), so the game is below the fold at first load. Wide stage (702 px): much sand between the cards; Pong looks smallest here. "Next round" long label (canvas > 420). | 90 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-3-right-768x1024-th.png` | Same fold and wide sand as EN. Right: green card, tag above the title, coin right of Pong, result chip and line one line each. | 90 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-5-round3-375x812-en.png` | Fix 1: Pong, "Again" and the lock line all clear, no sticky line. The sticky foot bar cuts the trek card; "Pick an answer first" wraps in the foot bar (P1). Title chip hidden on purpose. | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-3-right-375x812-th.png` | Board title "กระดานของ Yacht" on one line now; chips whole; +5 coin left of Pong, clear of card and Next; "ต่อไป" short Next clear. Pong's line on 2 lines. Foot bar cuts the trek card. | 90 |

Lowest view: 90 (no averaging; was EN 375 = 55 at Relief's round 2 gate). Code checks: critique.md (tsc clean; ui 205/205;
posn pysteps + PyStepsPlayer 2383/2383).

## Not checked (named plainly)
- **Fix 3 / 7 / 8 live** (Pong's Check reaction, the round line under the Check line, Show answer neutral, reopened step
  plays nothing): a capture may not press Check or Show answer. Unit tests only (game.test, stageReact.test, stageSay.test).
- **Fix 9 by a person** (a real double tap after Next / Play again): unit test + source check only.
- Round and coins across a code step: every code step is locked until answers are given (`away: -1` in all 12 runs).
- Round 3 **open** (the target's exact state): by probe only (`probe-r3.mjs`, numbers in critique.md).
- Screen reader, keyboard-only run; motion (walk, cheer, look-again, coin pop, step aside): stills only.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
