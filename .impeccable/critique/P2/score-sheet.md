# P2 · "Logbook first" game in the lesson stage · builder self-score (Claude, 2026-11-14 18:55)

Rule 11 / rule 25 gate 1. The scorer (Claude) opened BOTH pictures of every row in this session, after the last CSS fix
(game.css miss-row end pad + phone result chip) and the full retake with `capture/play.mjs` (10 runs, log in
`capture/shots/play-log.txt`). The pass mark is the approved P2 target: `capture/shots/p2-target-1440x900-{en,th}.png`
(the Owner-approved P2 picture, START 06:08) and, for the phone and tablet layout, `docs/plan/pictures/mock/t1-lesson.png` /
`t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), step 1 Guess, account `demo.qa.c05`. The game shows on the steps with no
code (`PyStepsPlayer`). Every database write in the capture was blocked and logged (2 × `save_lesson_draft` per run, held, 204).

Measured on every picture (play.mjs `fit`): the game canvas is 340 px high and its content is 340 px (no inner scroll);
every card's box = its content + 4 px border (no row cut). Canvas width: 1920 577 · 1440 425 · 1366 401 · 768 702 · 375 341.
Pong's height: 1920 82-124 · 1440 74-129 · 1366 74-129 · 768 94-132 · 375 EN 74-129 · 375 TH 74-108 px.

Live pictures: `capture/shots/game-<moment>-<w>x<h>-<lang>.png`, moments 1-ask, 2-walk, 3-right, 4-wrong, 5-round3. The
row names the picture opened for the score; the other moments of the same view were also opened during the self-score.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-4-wrong-1920x1080-en.png` | Pong is small for a 577 px stage (82-124 px; the target's Pong is about the card's height). The dashed trail lines cross Pong's body in 4-wrong. About 500 px of empty paper under the trace zone (P1 layout item). The live picture is round 2 at step 1; the target is round 3 at step 6 (round 3 opens only after the Challenge, so it is not captured: see "Not checked"). | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1920x1080-th.png` | Same as 1920 EN (small Pong, empty paper under the trace). Thai lines whole; ป๋อง whole in the trek card. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1440x900-en.png` | Pong 74-129 px, smaller than the target's. The task brief takes the fold, "More below" covers the start of "What to do" (P1 minor 1, accepted at 1faf3a1e). Empty paper under the trace. Matches the target's stage: chips, 1/2 marks, trail, coin, result chip, Next, Pong's line. | 92 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-1-ask-1440x900-th.png` | The ask line wraps to 2 lines (the last word "เลย" alone on line 2). The Guess head has a focus ring after the step change (keyboard focus moved there on purpose; reads heavy in a still). Pong small. | 90 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1366x768-en.png` | The brief shows only a sliver above "More below" (P1 minor 1). Pong 74-129 px. The stage, the trek card and Check all fit above the fold. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1366x768-th.png` | Brief sliver as 1366 EN. Pong's line wraps to 2 lines. "ไม่มี" now clears the ghost row's dashed edge (fix checked here). Trail crosses Pong. In the task card's heading line, ออบเจ|กต์ splits (lesson text, see the follow-up in critique.md). | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-4-wrong-768x1024-en.png` | The stage sits under the task (as the mock), so the game is below the fold at first load; the foot bar (Check) is fixed at the bottom. Wide stage (702 px): a lot of sand between the two cards, Pong 94-132 px. Trail crosses Pong. | 91 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-5-round3-768x1024-th.png` | Round 3 closed: blank bars, dashed cards, dashed line, "เล่นอีกรอบ" (Play again). Reads clearly as locked. Same fold and empty sand as 768 EN. | 91 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-3-right-375x812-en.png` | "a.sail → 'red'" now on one line (fix checked here). The "Logbook first" title chip is hidden on purpose (canvas ≤ 360). The sticky foot bar (Check) cuts the trek card under the stage. Everything in the game fits the 341 px canvas. | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-4-wrong-375x812-th.png` | "ไม่มี" clears the dashed edge (fix checked). The board title wraps "กระดานของ / Boat" (2 lines, readable). Pong 74-108 px, the smallest of all views. Foot bar cuts the trek card. | 90 |

Lowest view: 90 (no averaging). Code checks: see critique.md (tsc, unit tests).

## Not checked (named plainly)
- Round 3 **open** (the target's exact state: obj's logbook, Add's board, "obj.dis() prints 0"): it opens only after the
  Challenge (step 6) is answered or shown, and a capture may not press Check. Covered by unit tests only
  (`courses/posn/src/pysteps/games/games.test.ts`: round 3 is locked until `examOpen`, open after; `packages/ui/src/game.test.ts`:
  a locked round shows no rows, values or buttons), not by a picture.
- Motion (Pong's walk, cheer and look-again clips, the coin pop): stills only; no clip recorded.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
