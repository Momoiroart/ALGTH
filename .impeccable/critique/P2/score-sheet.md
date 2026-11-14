# P2 · "Logbook first" game in the lesson stage · builder self-score, round 4 (Claude, 2026-11-14 22:55)

Rule 11 / rule 25 gate 1, after Relief's 14 Nov 21:53 REVIEW of round 3 (7fa96015,
`docs/design-library/notes/gate-P2-7fa96015.md`), fixes 1-6. The scorer (Claude) opened BOTH pictures of every row in this
session: the 4 pass-mark pictures, then the 12 live pictures named below, all from the final retake after the last CSS
change (the `.kit-game-play` wrapper). Pass mark: the Owner-approved P2 picture
`capture/shots/p2-target-1440x900-{en,th}.png`; for tablet and phone, `docs/plan/pictures/mock/t1-lesson.png` /
`t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), step 1 Guess, account `demo.qa.c05` (Student login). Every database
write in every run was blocked and logged: 24 in all, 2 × `POST /rest/v1/rpc/save_lesson_draft` per run, held (204).

Measured on every picture (play.mjs `fit` + `cover`, all 60 pictures, 12 views × 5 moments; log `capture/run-r4.log`, not
committed, numbers copied here):
- Game canvas 340 px, play box content 340 px, scroll 0 at all 12 views (the scroll is now read on the play box, where it
  happens; round 3 read it on the section).
- Covers, all 0 at every view and moment: line/next, line/pong, line/result, result/pong, result/next, pick/title,
  coin/card, coin/pong, coin/next, coin/result, coin/line; chipsCut 0; titleLines 1; valLines ≤ 1.
- Cards 108/104 (ask, walk, right) and 136/132 (wrong, with the ghost row) at every view, EN and TH; Pong 78 px tall.
- Smallest value-to-row-edge clearance (`clear`): 2 px at 1366 EN, 1280 EN and 375 EN wrong ("not here"); 4-6 px
  everywhere else. Nothing touches or is cut (< 2 would be).
- Kit page (`capture/kit-react.mjs`, stage 340 / phone 375 / small 360 game widths, 7 states incl. a Check played on Pong
  and round 3 open): 42 measures, scroll 0 in all; miss row `over` ≤ 0 (inside its card) in all; smallest yard 64 px.

Live pictures: `capture/shots/game-<moment>-<w>x<h>-<lang>.png`, moments 1-ask, 2-walk, 3-right, 4-wrong, 5-round3. The row
names the picture scored.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-5-round3-1920x1080-en.png` | Pong (78 px) reads small on a 577 px stage next to the target's Pong (Owner candidate). Locked round 3: dashed cards, blank bars, lock line on 2 lines, "Play again" clear of Pong. Empty paper under the trace zone (P1 layout). Round 3 open (the target's state) is in no live picture (kit page only). | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1920x1080-th.png` | Pong small, as EN. "ที่เลือก" tab above the title; result chip and Pong's line one line each; +5 coin under the board card, clear. Empty paper under the trace. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1440x900-en.png` | Look change: canvas 425 > 420 now takes the wide layout, so Next reads "Next round" in full and +5 sits under the board card. Pong's line on 2 lines. Pong small. "More below" under the brief (P1 minor 1, accepted). | 91 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1440x900-th.png` | Wrong: dashed red card, ghost row "wheels ไม่มี" inside the card, board row lit, trail on to the board, "รอบต่อไป" in full. Pong's line on 2 lines. Pong small. A focus ring shows on the task heading box (P1, focus after load). | 91 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-4-wrong-1366x768-en.png` | Brief only a sliver above "More below" (P1 minor 1). Ghost row "not here" one line, 2 px from the row end (tightest EN). Short "Next" (canvas ≤ 420). Pong small. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1366x768-th.png` | Brief sliver as EN. Short "ต่อไป"; +5 left of Pong under card 1, clear. Pong's line on 2 lines. Pong small. | 90 |
| P2 lesson stage | 1280×700 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1280x700-en.png` | The task zone's "More below" covers the question head; the stage zone's "More below" covers the trek card; "Saved" icon only (P1 layout). Title chip "Logbook first" now shows (was hidden in round 3). Pong small. | 90 |
| P2 lesson stage | 1280×700 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1280x700-th.png` | Same top bar / "More below" items as EN. Ghost row "ไม่มี" whole, inside the dashes. Pong's line on 2 lines. Pong small. | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-4-wrong-768x1024-en.png` | Stage under the task (as the mock), so the game is below the fold at first load. Wide stage (702 px): much sand between the cards; Pong looks smallest here. | 90 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-3-right-768x1024-th.png` | Same fold and wide sand as EN. Right: green card, tab above the title, +5 under the board, result chip and line one line each. | 90 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-4-wrong-375x812-en.png` | Fix 1: ghost row "wheels not here" stays inside its card (2 px end room, tight). Chips "Round 2 of 3" + coins (title chip hidden on purpose). Pong's line on 2 lines. The sticky foot bar cuts the trek card; "Pick an answer first" wraps in it (P1). | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-3-right-375x812-th.png` | Board title "กระดานของ Yacht" one line; chips whole; +5 under card 1, clear of Next; "ต่อไป" clear. Pong's line on 2 lines. Foot bar cuts the trek card (P1). | 90 |

Lowest view: 90 (no averaging). Code checks: critique.md (tsc clean; ui 211/211; posn 5987/5987 on the rerun; one earlier run exited 1, cause not seen).

## Not checked (named plainly)
- **A live Check reaction in the lesson** (fix 3: the chip strip folds while Pong plays a Check; fix 6: the round line
  hidden from a screen reader; fix 2: reopening a step replays nothing): a capture may not press Check. Kit page (its
  Check buttons send what the lesson's Check sends) + unit tests only.
- **A held Enter / Space by a person** (fix 5): unit test + source check only.
- Round and coins across a code step: every code step is locked until answers are given (`away: -1` in all 12 runs).
- Round 3 **open** (the target's exact state): kit page only (`kit-7-round3-open-*`).
- Screen reader, keyboard-only run; motion (walk, cheer, look-again, coin pop, step aside): stills only.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
- The other 48 live pictures (12 views × 4 other moments) were measured by play.mjs, not opened.
