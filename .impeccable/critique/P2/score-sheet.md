# P2 · "Logbook first" game in the lesson stage · builder self-score, round 5 (Claude, 2026-11-15)

Rule 11 / rule 25 gate 1, after Relief's 14 Nov 23:54 REVIEW of round 4 (75782a46,
`docs/design-library/notes/gate-P2-75782a46.md`), fixes 1-3. The scorer (Claude) opened BOTH pictures of every row in this
session: the 4 pass-mark pictures, then the 12 live sheets named below, all taken after the last code change. Pass mark: the
Owner-approved P2 picture `capture/shots/p2-target-1440x900-{en,th}.png`; for tablet and phone,
`docs/plan/pictures/mock/t1-lesson.png` / `t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), lesson `f1500000-…0503`, account `demo.qa.c05` (Student login).
New this round: `capture/check.mjs` presses Check in the live lesson. `rpc/check_lesson_step` is faked in the browser (wrong,
wrong, right; it never reaches the server); every other write is held and logged (`save_lesson_draft`, 204). No data left
behind. Results per view: `capture/check-results.txt` (1366 TH = the "(rerun)" entry; the first try met a cold dev server).

Measured at all 12 views, 7 states each (r1-ask, r1-check-look, r1-after-hold, r3-ask, r3-check-look, r3-after-hold,
r3-check-right):
- **Fix 1 (rows still):** chips, yard, cards and Pong's line box move **0 px** against the ask state in every state at every
  view. `chipsHidden` [] (round and coin chips stay visible and read in every state). Play scroll 0; the line sits 6 px
  inside the stage (`maxLineBelow` -6); canvas 340.
- Line box height is fixed per view, sized from every line it may show (round line + right / wrong / shown lines, kept as
  hidden holds): 35 px at 1920 and 768 (one line), 62 px at the others (two lines).
- **Fix 2:** the chip fold and its negative margin are gone, so there is no gap to give back (game.test round 5).
- **Fix 3:** GameDemo stores the mood, not the text: EN→TH within 5 s shows the Thai line (game.test round 5; kit page).

Live pictures: `capture/shots/sheet-check-<w>x<h>-<lang>.png` = the whole page at r1-check-look plus 5 game crops (r1-ask,
r1-check-look, r3-ask, r3-check-look, r3-check-right).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1920x1080-en.png` | Pong (78 px) reads small next to the target's Pong (Owner candidate). Empty paper under the trace (P1 layout). Live round 3 is locked (dashed cards, blank bars); the target shows it open (kit page only). Confetti on r3-check-right briefly crosses the line. | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1920x1080-th.png` | As EN: Pong small, empty paper under the trace, round 3 locked, confetti over the line for a moment. Thai line one line, no clipping. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1440x900-en.png` | Line box holds 2 lines (62 px), so a one-line line sits with room under it. Pong small. "More below" under the brief (P1 minor 1, accepted). Round 3 locked vs the target's open round. | 91 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1440x900-th.png` | As EN: reserved second line, Pong small, round 3 locked. Thai look-again line on 2 lines, inside the stage. | 91 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1366x768-en.png` | Brief only a sliver above "More below" (P1 minor 1). Short "Next" (canvas ≤ 420). Pong small. Round 3 locked. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1366x768-th.png` | As EN: brief sliver, short "ต่อไป", Pong small, round 3 locked. | 90 |
| P2 lesson stage | 1280×700 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1280x700-en.png` | Stage zone is scrolled at the Check (the zone heading is off-screen); "Saving" shows as an icon only; task zone's "More below" over the brief (P1 layout). Pong small. | 90 |
| P2 lesson stage | 1280×700 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1280x700-th.png` | Same P1 items as EN. Thai line 2 lines inside the reserved box. Pong small. | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/sheet-check-768x1024-en.png` | Stage under the task (as the mock), so the game is below the fold at first load. Wide stage: much sand between the cards; Pong looks smallest here. | 90 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/sheet-check-768x1024-th.png` | Same fold and wide sand as EN. Thai lines one line each. | 90 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/sheet-check-375x812-en.png` | The sticky foot bar cuts the task prompt ("What does this code prin…") (P1). Title chip hidden on phone on purpose (game.css:21). Pong small. | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/sheet-check-375x812-th.png` | Foot bar cuts the task prompt (P1). Title chip hidden on purpose. Chips whole; Thai line 2 lines, inside. | 90 |

Lowest view: 90 (no averaging). Code checks: critique.md (tsc 0; ui 214/214; posn 5987/5987 alone; detector 0).

## Look change (for the Old | New switch)
1. No chip fold: during a Check the round and coin chips stay in place (round 4 folded them away for 5 s and moved the
   field 30 px).
2. Reaction first: while Pong plays a Check, his line shows the reaction in place of the round line (round 4 stacked both).
   The line box keeps one fixed height per view (the tallest line it may show), so at 1440 / 1366 / 1280 / 375 a
   one-line message sits in a two-line box.

## Not checked (named plainly)
- Round 3 **open** (the target's exact state): kit page only (`kit-7-round3-open-*`). Opening round 3 may change the line
  box height (a round change, not a Check); not measured live.
- Back-to-step at 375 (Relief's note), a held Enter / Space by a person: unit tests only.
- Screen reader, keyboard-only run; motion (walk, cheer, look-again, coin pop, confetti): stills only.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
