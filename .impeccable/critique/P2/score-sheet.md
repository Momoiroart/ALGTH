# P2 · "Logbook first" game in the lesson stage · builder self-score, round 2 (Claude, 2026-11-14 19:58)

Rule 11 / rule 25 gate 1, after Relief's fix list 1-14 (`docs/design-library/notes/gate-P2-1dc6d87f.md`). The scorer (Claude)
opened BOTH pictures of every row in this session, after the last CSS change (game.css row padding 8 / 6 px) and a full
retake of all 12 views with `capture/play.mjs` (1280×700 added, Relief #12). Pass mark: the Owner-approved P2 picture
`capture/shots/p2-target-1440x900-{en,th}.png`; for tablet and phone, `docs/plan/pictures/mock/t1-lesson.png` /
`t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), step 1 Guess, account `demo.qa.c05` (Student login). The game shows on
the steps without code. Every database write in every run was blocked and logged (2 × `save_lesson_draft` per run, held, 204).

Measured on every picture (play.mjs `fit`, all 60 pictures):
- Game canvas 340 px, content 340 px (no inner scroll) at all 12 views, all 5 moments.
- Every card box = its content + 4 px border (no row cut): 1920 and 768 104/100 → 132/128 on wrong; 1440, 1366, 1280
  100/96 → 128/124; 375 EN 100/96 → 146/142; 375 TH 121/117 → 149/145.
- Pong 75 px in every picture (one box, Relief #13; was 74-132 px in round 1).
- Row clearance (value to the row's inner edge, new in play.mjs): 4 px at 375 TH and 1366 TH, every moment.

Live pictures: `capture/shots/game-<moment>-<w>x<h>-<lang>.png`, moments 1-ask, 2-walk, 3-right, 4-wrong, 5-round3. The row
names the picture scored; other moments of the same view were opened as noted in the critique.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-5-round3-1920x1080-en.png` | Pong 75 px on a 577 px wide stage reads small next to the target's Pong. Lock line (fix 9) on 2 lines, dashed, clear. Empty paper under the trace zone (P1 layout). Round 3 open (the target's state) not capturable. | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-3-right-1920x1080-th.png` | Pong small, as EN. "ที่เลือก" tag sits above the title (fix 14), green on right. Result chip and Pong's line on one line each. Empty paper under the trace. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-4-wrong-1440x900-en.png` | Pong 75 px, smaller than the target's. "More below" covers the brief's last line (P1 minor 1, accepted at 1faf3a1e). Wrong state: dashed red card, ghost row "not here", board row lit, trail to the board. No leak: board shows wheels 3 / sail 'white' (fix 1). | 92 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-1-ask-1440x900-th.png` | The Guess head carries a dark focus ring after the step change (focus moved on purpose; heavy in a still). Ask line wraps, "ถูกเลย" on line 2. Pong small. | 90 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-4-wrong-1366x768-en.png` | The brief shows only a sliver above "More below" (P1 minor 1). Found row "wheels 3": the 3 now clears the lit edge (row padding fix). Pong small. Stage, trek card and Check fit above the fold. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-4-wrong-1366x768-th.png` | Brief sliver as EN. Ghost row "ไม่มี" whole but tight to the dashed edge (4 px measured). Pong's line on 2 lines. Pong small. | 90 |
| P2 lesson stage | 1280×700 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/game-3-right-1280x700-en.png` | New size (Relief #12): the stage keeps 340 px, every card fits. "Saved" text is hidden in the top bar (icon only). The task zone shows "More below" over the question head; the trek card is cut under its own "More below". The result chip breaks after the arrow ("kite.sail →" / "'red'"). Pong small. | 90 |
| P2 lesson stage | 1280×700 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/game-5-round3-1280x700-th.png` | Lock line on 3 lines, whole, dashed. The "เปิดสมุดก่อน" title chip is hidden (narrow canvas, on purpose). Same top bar / "More below" items as EN. Pong small. | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-4-wrong-768x1024-en.png` | The stage sits under the task (as the mock), so the game is below the fold at first load. Wide stage (702 px): much sand between the cards; Pong 75 px looks smallest here. Trail crosses near Pong. | 90 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/game-3-right-768x1024-th.png` | Same fold and wide sand as EN. Right state: green card, "ที่เลือก" above the title, +5 coin, result chip one line. | 90 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-3-right-375x812-en.png` | The result chip breaks after the arrow ("kite.sail →" / "'red'"): the game's boat is now `kite` (fix 1), longer than round 1's `a`. Title chip hidden on purpose. The sticky foot bar cuts the trek card. Everything in the game fits. | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/game-4-wrong-375x812-th.png` | Board title wraps "กระดานของ / Yacht" (readable). Ghost row "ไม่มี" whole, tight to the edge (zoomed: about 1 px of ink gap, 4 px measured to the advance). Result chip breaks after the arrow. Pong's line on 2 lines. Foot bar cuts the trek card. | 90 |

Lowest view: 90 (no averaging). Code checks: critique.md (tsc clean; ui 196/196; posn pysteps 2377/2377; stageSay 4/4;
PyStepsPlayer 187/187).

## Not checked (named plainly)
- **Fix 2 live** (Pong in the game cheering / looking again on the lesson's Check, green line edge): a capture may not press
  Check. Unit tests only (game.test, stageSay.test).
- **Fix 6 live** (round and coins kept across a code step): play.mjs tries the step-away round trip, but every code step is
  locked until answers are given (`away: -1` in all 12 runs), so the chips "before" and "after" only prove the game survived
  a non-move. Unit tests only.
- Fixes 3, 4, 5 by a person: screen reader, keyboard-only run, a real double tap. Code read + unit tests only.
- Round 3 **open** (the target's exact state): opens only after the Challenge is right or shown. Unit tests only.
- Motion (walk, cheer, look-again, coin pop): stills only.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
