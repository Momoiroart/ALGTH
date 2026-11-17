# P2 · "Logbook first" game in the lesson stage · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14, round 3)

Round 3 = Relief's 14 Nov 20:13 REVIEW of round 2 (0429bcb9), fixes 1-9. Design file: `design.md` "Lantern Isles"
(Impeccable hook on in this worktree). Mode: Operate (the task) with the stage as the Experience part. Targets:
`docs/plan/pictures/mock/t1-lesson.png` (PC), `t1-lesson-phone.png` (768 and 375), and the Owner-approved P2 picture
`capture/shots/p2-target-1440x900-{en,th}.png`. Score sheet: `score-sheet.md` (12 views, all opened in this session).

## Fixes 1-9 (how each was checked)
| # | Fix | Where | Checked by |
|---|---|---|---|
| 1 | Yard + Next always clear at EN 375: the sticky line is gone (grid rows `auto 1fr auto`); on a canvas ≤ 420 px Next shows a short label ("Next" / "ต่อไป", "Again" / "อีกรอบ"; the long one stays as the button's name); at the end of a round Pong steps into the measured gap between the result chip and Next (`lookupStand`, `--stand`) | `game.tsx`, `game.css`, `logbookFirst.ts` | play.mjs `cover` on all 60 pictures: line/next, line/pong, line/result, result/pong, result/next all 0; scroll 0. game.test (lookupStand, nextLabel, CSS) |
| 2 | "Your pick" tag in the card's own top room (top −12 px, card top padding 18 px kept whether picked or not), so it never sits on the title and picking never moves rows | `game.css` | play.mjs `pick/title` 0 and `pickGap` 5-6 px on every walk / right / wrong picture |
| 3 | While Pong plays a Check, the round's own line (ask or lock line) stays under the Check line, quieter | `game.tsx`, `game.css` | game.test (#3: ask and lockLine kept; nothing extra without a Check). **Live: not checked** (a capture may not press Check) |
| 4 | Result chip on one line (`white-space: nowrap`) | `game.css` | play.mjs `resultLines` 1 on every right / wrong picture (12 views); round 3's chip "obj.dis() prints 0" / "obj.dis() พิมพ์ 0" by probe (below) |
| 5 | Thai ghost row "ไม่มี": end room 14 px, and (self-score, 1920 TH) the dashes moved outside the row with the text 1 px lower, so the tone marks no longer touch the top dash; row height unchanged | `game.css` | game.test (#5); zoomed crops of the TH wrong pictures (score sheet) |
| 6 | EN 375 ghost row "not here" on one line (key / value `nowrap`) | `game.css` | play.mjs `valLines` ≤ 1 on every picture |
| 7 | Show answer is neutral: `mood: 'shown'` → Pong idles, no cheer, no look-again | `game.tsx`, `pysteps/stageReact.ts`, `PyStepsPlayer.tsx` | game.test (#7), stageReact.test. Live: not checked |
| 8 | The reaction key is the Check count (`LastCheck.n`), and a verdict put back by reopening a step plays nothing | `pysteps/stageReact.ts`, `PyStepsPlayer.tsx` (`judge`) | stageReact.test (4), stageSay.test (judge is the only Check path). Live: not checked |
| 9 | Swap guard in `play()` too: a tap within 400 ms of Next round / Play again is held | `game.tsx` (`lookupTapHeld`) | game.test (#9 + source check of play / again). Real double tap: not checked |

Round 3 (opens only after the Challenge) by probe (`probe-r3.mjs`, not committed: plays to a round end, puts the round-3
chip and "Play again" in the yard, measures, writes held): 375 EN chip 185 px one line, Next 69, Pong 53, clear of chip 5 px
and of Next 5 px; 375 TH chip 161 px one line, clear 16 / 16 px; 1280 EN clear 24 / 24 px. The first probe (Next padding
14 px) gave 3 / 3 px at 375 EN, so the short Next's padding went to 12 px.

## Self-score fixes (found on the retake of all 12 views, before this handoff)
| What I saw | Fix | Checked by |
|---|---|---|
| 1920 TH wrong (zoomed): the tone marks of "ไม่มี" touched the ghost row's top dash | dashes outside the row (`outline-offset: 0`), text 1 px lower, row height kept | zoom crop; game.test #5 |
| 375 EN round 3 (probe): "Play again" short label only 3 px clear of Pong | short Next padding 12 px (was 14) | probe-r3: 5 / 5 px |
| 375 TH right (zoomed): the +5 coin sat under Next | on a canvas ≤ 420 px the coin pops on Pong's other side, at the top of the yard | play.mjs `coin/next`, `coin/result`, `coin/line` |
| 1440 / 375 right: the coin, at the lane top, covered card 1's bottom edge | on a canvas ≤ 420 px the coin sits at the yard top (`top: var(--tuck)`), below the cards | play.mjs `coin/card`, `coin/pong` (new) 0 at all 12 views |
| 375 TH wrong (zoomed): the round chips' tops were cut (a tall card row squeezed the chip row) | chip row `min-height: min-content` | play.mjs `chipsCut` |
| 375 TH: board title wrapped "กระดานของ / Yacht", making the cards tall | title loses its 14 px end room (the look-order mark sits above it, in the card's top padding) | play.mjs `titleLines` |

## Critique (what is still off; written first)
1. Pong is small next to the target: 78 px tall (53 wide) on a 340 px canvas at every size; the target's Pong is about 110
   px. The stage height is fixed (340) and the cards, line and yard take the rest. Owner candidate (Relief's note "Pong small
   at 1920").
2. 1280×700 and 1366×768: the task zone shows "More below" over the question head (P1 layout, P1 minor 1 accepted at
   1faf3a1e); at 1280 the top bar hides "Saved".
3. On a phone and at 1440 / 1366 / 1280 (canvas ≤ 420 px) Next reads "Next" / "Again", not "Next round" / "Play again":
   short, but the round chip ("Round 2 of 3") sits right above it.
4. At 768 the game is under the task (as the mock), below the fold at first load; at 375 the sticky foot bar cuts the trek
   card under the stage.
5. Round 3 open (the target's state) is in no picture: it opens only after a right Challenge or the shown answer (probe
   numbers above).
6. Motion (walk, cheer, look-again, coin pop, Pong's step aside at the end of a round): stills only.
7. The result chip is plain text ("obj.dis() prints 0"), not the target's chip with the boxed 0. Same words; the box is a
   look item for later.

## UI/UX Pro Max checklist (built screen)
- **Accessibility:** cards are `<button>`s named by title + look order, described by their rows; trail and Pong are
  aria-hidden; Pong's line is the live status line, the round line under it stays readable; Next keeps its long name for a
  screen reader (the short label is aria-hidden); focus moves to the new round; a locked round has no buttons.
- **Touch:** whole card is the target (≥ 48 px), Next / Play again 48 px high and 64-75 px wide on a phone; taps within
  400 ms of a round swap are held (both Next → card and Play again).
- **Colour not alone:** right = solid green edge + words, wrong = dashed edge, miss = dashed ghost row with "not here",
  locked = dashed cards + blank bars + dashed line, Check right = solid green line edge, shown = idle Pong.
- **Style:** tokens only (game.test: no hex, no rgba).
- **Layout:** canvas 340/340 at all 12 views, no inner scroll, no cover overlap in any of the 60 pictures (play.mjs).
- **Type:** game text ≥ 16 px; Thai body 1.5-1.6, card heads 1.4, pick tag 1.5; code in JetBrains Mono.
- **Motion:** walk 600 ms a leg, Pong's step aside uses the same 600 ms; calm / reduced motion shows end states at once.
- **Not checked:** screen reader, keyboard-only run, live Check reaction, live code-step round trip (`away -1`), dark
  theme, motion clip.

## Code checks
- `npx tsc --noEmit` (platform): clean.
- `packages/ui` vitest: 205/205. `courses/posn` src/pysteps + PyStepsPlayer: 2383/2383 (incl. stageReact 4/4, stageSay).

## Craft tool output
- Blender MCP: Pong sprite strips (unchanged this round; `scripts/art/pong_sprites.py`, sheet `pong-sprites.json`).
- FigCraft CLI: `figcraft/p2-target-{en,th}.figcraft` (the target).
- Playwright capture: `capture/play.mjs` (rounds 1-3, every write blocked, `cover` / `pickGap` / `resultLines` / `valLines`
  / yard / widths, and new this round `coin/card`, `coin/pong`, `coin/next`, `coin/result`, `coin/line`, `chipsCut`, `titleLines`) →
  `capture/shots/game-*.png`; the run's printed output was kept in the session's task log (not committed; numbers copied
  into the score sheet).

## Kit pieces used
`LookupGame` (+ `LookupReact`, `lookupStand`, `lookupTapHeld`, `lookupHold`, `nextLabel`), `StageFrame`; from P1:
`LessonTopBar` / stepper, `ZonePanel`, `LessonWorkspace`, `TaskCard`, `CodeLines`.
