# P2 · "Logbook first" game in the lesson stage · builder self-score, round 6 (Claude, 2026-11-15)

Rule 11 / rule 25 gate 1, after Relief's 15 Nov REVIEW of round 5 (1c779f52, `docs/design-library/notes/gate-P2-1c779f52.md`),
fixes 1-2 (Relief 01:49: batch with the shell fixes, then hand off both). The scorer (Claude) opened BOTH pictures of every
row in this session: the 4 pass-mark pictures, then the 12 live sheets named below, all taken after the last code change.
Pass mark: the Owner-approved P2 picture `capture/shots/p2-target-1440x900-{en,th}.png`; for tablet and phone,
`docs/plan/pictures/mock/t1-lesson.png` / `t1-lesson-phone.png` (stage under the task on narrow screens).

Lesson: HKICO Py5 L3 (class and instance attributes), lesson `f1500000-…0503`, account `demo.qa.c05` (Student login).
`capture/check.mjs` presses Check in the live lesson; `rpc/check_lesson_step` is faked in the browser (wrong, wrong, right;
it never reaches the server); every other write is held and logged (`save_lesson_draft`, 204). No data left behind.
Raw results per view: `capture/run-r6.log`.

## The two fixes
1. **The line keeps one height through the round's own phases too** (ask -> walk -> right/wrong -> locked), not only
   through a Check. Round 5 held only the reaction lines, so the line grew or shrank when the round line changed (Relief
   measured Pong -28 px from ask to walk at 1440 / 1366 / 1280 and th-375, +28 px at en-1920). Now the hidden holds are every
   line the round can show (`round.ask`, `copy.looking`, `round.right`, `round.wrong`, `round.lockLine`) plus every Check line.
   (`game.tsx`, "Relief P2 round 5 #1".)
2. **The negative-margin test covers every margin form** (`margin`, `margin-top/right/bottom/left`, `-block`, `-inline`,
   `-start/-end`, and `calc(-…)`), so a negative margin cannot come back in another spelling. Sanity: the pattern matches 4
   negative samples and does not match 2 `var(--…)` samples.

## Measured (12 views × 9 states)
States: r1-ask, r1-check-look, r1-after-hold, **r1-walk** (new), **r1-done** (new), r3-ask (locked), r3-check-look,
r3-after-hold, r3-check-right.
- Chips, yard top, yard bottom (where Pong stands), cards, line top, line height and Pong's top move **0 px** against the
  round's ask state in every state at every view.
- The line box is also the same height in round 1 and round 3 (locked) at every view: 62 px at 1920 EN, 1440, 1366, 1280 and
  375 (EN + TH); 35 px (one line) at 1920 TH and 768 (EN + TH).
- `chipsHidden` [] at every view; play scroll 0; line 6 px inside the stage (`maxLineBelow` -6); canvas 340.
- Writes: 4 × `save_lesson_draft` held (204) and 3 faked Checks per view; nothing reached the database.

Live pictures: `capture/shots/sheet-check-<w>x<h>-<lang>.png` = the whole page at r1-check-look plus 7 game crops (r1-ask,
r1-check-look, r1-walk, r1-done, r3-ask, r3-check-look, r3-check-right).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P2 lesson stage | 1920×1080 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1920x1080-en.png` | Line box is now 2 rows (62 px) because the round-1 right line wraps; one-line lines sit with room under them (Look change 2). Pong small next to the target's Pong. Empty paper under the trace (P1 layout). Round 3 locked vs the target's open round. Confetti crosses the line for a moment. | 91 |
| P2 lesson stage | 1920×1080 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1920x1080-th.png` | Every Thai line fits one row, so the box stays one row (35 px). Pong small, empty paper under the trace, round 3 locked, confetti for a moment. | 91 |
| P2 lesson stage | 1440×900 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1440x900-en.png` | 2-row box; "Logbook first…" (walk) and the Check lines sit with a free row under them. Pong small. "More below" under the brief (P1 minor 1). Round 3 locked. | 91 |
| P2 lesson stage | 1440×900 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1440x900-th.png` | As EN. Confetti over "เล่นอีกรอบ" for a moment on r3-check-right. Thai right line on 2 rows, inside. | 91 |
| P2 lesson stage | 1366×768 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1366x768-en.png` | Brief only a sliver above "More below" (P1 minor 1). Short "Next" / "Again" (canvas ≤ 420). Pong small. Round 3 locked. | 90 |
| P2 lesson stage | 1366×768 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1366x768-th.png` | As EN: brief sliver, short "ต่อไป" / "อีกรอบ", Pong small, round 3 locked. | 90 |
| P2 lesson stage | 1280×700 | EN | `capture/shots/p2-target-1440x900-en.png` | `capture/shots/sheet-check-1280x700-en.png` | Stage zone scrolled at the Check (zone heading off-screen); "Saving" icon only; "More below" over the brief (P1 layout). Pong small. | 90 |
| P2 lesson stage | 1280×700 | TH | `capture/shots/p2-target-1440x900-th.png` | `capture/shots/sheet-check-1280x700-th.png` | Same P1 items as EN. Thai lines on 1-2 rows inside the 2-row box. Pong small. | 90 |
| P2 lesson stage | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/sheet-check-768x1024-en.png` | Stage under the task (as the mock), so the game is below the fold at first load. Wide stage: much sand between the cards; Pong looks smallest here. Box one row (35 px), every line fits. | 90 |
| P2 lesson stage | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `capture/shots/sheet-check-768x1024-th.png` | Same fold and wide sand as EN. Thai lines one row each. | 90 |
| P2 lesson stage | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/sheet-check-375x812-en.png` | Sticky foot bar cuts the task prompt ("What does this code prin…") (P1). Title chip hidden on phone on purpose (game.css:21). Pong small. | 90 |
| P2 lesson stage | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `capture/shots/sheet-check-375x812-th.png` | Foot bar cuts the task prompt (P1). Title chip hidden on purpose. Chips whole; Thai lines inside the 2-row box. | 90 |

Lowest view: 90 (no averaging). Code checks (round 6): ui vitest 6 files 215/215; `tsc --noEmit` (platform) exit 0.

## Look change (for the Old | New switch)
1. No chip fold during a Check (round 5, kept).
2. Reaction first, one fixed line box (round 5), now sized to **every** line of the round in all phases: at 1920 EN the box
   is 2 rows (was 1 row in round 5) because the round-1 right line wraps there. At 1920 TH and 768 it stays 1 row.

## Not checked (named plainly)
- Round 3 **open** (the target's exact state): kit page only (`kit-7-round3-open-*`); not measured live.
- Rounds 1 -> 2 -> 3 as a moving sequence: round 1 and round 3 measured (same box); round 2 played through, not measured.
- Back-to-step at 375, a held Enter / Space by a person: unit tests only.
- Screen reader, keyboard-only run; motion (walk, cheer, look-again, coin pop, confetti): stills only.
- Dark theme; 110% zoom; the admin laptop sizes (not an admin screen).
