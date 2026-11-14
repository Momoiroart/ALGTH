# P2 · "Logbook first" game in the lesson stage · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-15, round 6)

## Round 6 (Relief's 15 Nov REVIEW of round 5, 1c779f52, `docs/design-library/notes/gate-P2-1c779f52.md`; Relief 01:49)
| # | Fix | Where | Checked by |
|---|---|---|---|
| 1 | The line keeps one height through the round's own phases (ask -> walk -> right / wrong -> locked), not only through a Check: the hidden holds are now every line the round can show (`round.ask`, `copy.looking`, `round.right`, `round.wrong`, `round.lockLine`) plus every Check line | `game.tsx` ("Relief P2 round 5 #1") | `capture/check.mjs` live at 12 views × 9 states (new r1-walk, r1-done): chips / yard top / yard bottom / cards / line top / line height / Pong top move 0 px vs the round's ask; line box the same in round 1 and round 3 at every view. game.test "round 6" |
| 2 | The negative-margin test covers every margin form (`margin`, sides, `-block`, `-inline`, `-start/-end`, `calc(-…)`) | `game.test.ts` | the pattern matches 4 negative samples, not 2 `var(--…)` samples |

Round 6 still off (written first): at 1920 EN the box is now 2 rows (62 px; the round-1 right line wraps there), so short
lines sit with a free row under them (Look change); Pong small; live round 3 locked (target shows it open); confetti crosses
the line for a moment; the P1 items listed under round 5 are unchanged.

Round 6 code checks: `npx tsc --noEmit` (platform) 0; `packages/ui` vitest 215/215; Impeccable detector on game.tsx /
game.css: 0 anti-patterns (3 advisory notes on game.css, unchanged lines: one overshoot curve, two 8 px radii).
`courses/posn` not rerun (no change there this round). Craft tool output: `capture/check.mjs` + `capture/sheet.mjs` (7 crops)
→ `capture/shots/sheet-check-*.png`, raw numbers in `capture/run-r6.log`.
Not checked: round 3 open live, round 2 measured, screen reader, keyboard-only run, motion clip, dark theme, 110%.

---

## Round 5 (Relief's 14 Nov 23:54 REVIEW of round 4, 75782a46, `docs/design-library/notes/gate-P2-75782a46.md`)
| # | Fix | Where | Checked by |
|---|---|---|---|
| 1 MED | Rows stay still on a Check: the chip fold is gone; the chips stay visible (and read). Pong's line box is one grid cell that holds every line it may show (round line, right / wrong / shown lines) as hidden holds, so its height is fixed before any Check. The reaction takes the round line's place (reaction first) | `game.css`, `game.tsx` (`reactLines`), `PyStepsPlayer.tsx`, `kitPage.tsx` | `capture/check.mjs` live in the lesson at 12 views × 7 states: chips / yard / cards / line move 0 px vs ask; `chipsHidden` []; scroll 0; line 6 px inside. game.test round 5 |
| 2 LOW | The negative margin is gone with the fold (nothing to give back) | `game.css` | game.test round 5 (no fold rule) |
| 3 LOW | GameDemo stores the mood and reads the line from the current language (EN→TH within 5 s shows Thai) | `kitPage.tsx` | game.test round 5 |

Round 5 still off (written first): Pong small (78 px vs ~110 px target, Owner candidate); live round 3 is locked while the
target shows it open (kit page only); the confetti on a right Check crosses the line for a moment; at 1440 / 1366 / 1280 /
375 the fixed two-line box leaves room under a one-line line; P1 items (brief sliver under "More below" at 1366 / 1280,
stage zone scrolled and "Saving" icon-only at 1280, foot bar over the task prompt at 375, game below the fold at 768).

Round 5 code checks: `npx tsc --noEmit` (platform) 0; `packages/ui` vitest 214/214; `courses/posn` vitest 128 files,
5987/5987 run alone (a run under load the same night: 3 timeouts in different tests, then 5987/5987 on the rerun);
Impeccable detector on game.css / game.tsx / kitPage.tsx / PyStepsPlayer.tsx: 0 anti-patterns.
Round 5 Craft tool output: Playwright `capture/check.mjs` (new, live Check, faked check RPC, writes held) and
`capture/sheet.mjs` (contact sheets, pictures inlined) → `capture/shots/sheet-check-*.png`, `capture/check-results.txt`.
Not checked: round 3 open live, screen reader, keyboard-only run, motion clip, dark theme, 110%.

---

## Round 4 (kept as history)

Round 4 = Relief's 14 Nov 21:53 REVIEW of round 3 (7fa96015, `docs/design-library/notes/gate-P2-7fa96015.md`), fixes 1-6.
Design file: `design.md` "Lantern Isles" (Impeccable hook on in this worktree). Mode: Operate (the task) with the stage as
the Experience part. Targets: `docs/plan/pictures/mock/t1-lesson.png` (PC), `t1-lesson-phone.png` (768 and 375), and the
Owner-approved P2 picture `capture/shots/p2-target-1440x900-{en,th}.png`. Score sheet: `score-sheet.md` (12 views; the 4
pass-mark pictures and the 12 scored live pictures opened in this session; the other 48 live pictures measured only).

## Fixes 1-6 (how each was checked)
| # | Fix | Where | Checked by |
|---|---|---|---|
| 1 | EN 375 ghost row inside its card: on a canvas ≤ 420 px the miss row has 4 px side padding, a 4 px gap and may wrap "not here" only when it must (TH end room 10 px); on ≤ 330 px the card's side padding is 4 px. The phone side padding (8 px) now really applies (see self-check) | `game.css` | play.mjs `clear` ≥ 2 px and `valLines` 1 at every view (375 EN wrong: 2 px, one line); kit-react.mjs miss `over` ≤ 0 at 340 / 375 / 360 widths, EN and TH; game.test round 4 #1 |
| 2 | Reopening a step never replays Pong: opening any step marks the last Check as heard (`heardCheck`: verdict cleared, count kept), so the stashed verdict that `show()` puts back no longer matches | `pysteps/stageReact.ts`, `PyStepsPlayer.tsx` (`openStep`) | stageReact.test (new case: Check → open another step → come back = no reaction; a new Check still reacts). Live: not checked (a capture may not press Check) |
| 3 | The Check line fits the 340 px canvas: while Pong plays a Check the chip strip folds away (height 0, hidden); on a canvas ≤ 360 px tall the play grid's gap is 4 px and its padding 4 / 6 px; grid rows `max-content 1fr max-content`. A locked round keeps two row slots (it shows two blank bars), not three | `game.css`, `game.tsx` | kit-react.mjs: 3-check-wrong, 5-round3-check (locked round + Check, the case Relief found), 6-round3-shown at 340 / 375 / 360 widths, EN and TH: scroll 0, line inside the canvas (`lineBelow` ≤ 0); game.test round 4 #2, #3 |
| 4 | Pong always has room at the round end: a Pong-wide room (`.kit-game-room`, width from the sprite's aspect) sits between the result chip and Next, the chip may wrap only in a narrow yard (`min-width: 0`, `overflow-wrap`); `lookupStand` falls back to just past the chip, inside the yard, when the gap is too narrow; the stand is measured again when the result or Next resizes and when the web fonts land | `game.tsx`, `game.css` | play.mjs result/pong, result/next 0 at all 12 views; kit-react.mjs result/pong 0 and `pongX` inside the game at 360 px (round 3 open, the longest chip); game.test round 4 #4 (fallback numbers) |
| 5 | A held Enter / Space never repeats into the next round: a repeat keydown is ignored on the whole game | `game.tsx` (`held`) | game.test round 4 #5 (source check). By a person: not checked |
| 6 | The round line under a Check line is `aria-hidden` (it was read once already), so the live region reads only the Check line | `game.tsx` | game.test round 3 #3 (updated) |

## Self-check fixes (found while checking fix 3, before this handoff)
| What I saw | Fix | Checked by |
|---|---|---|
| The canvas-size rules never reached the grid: `.kit-game` is the size container and a container cannot query itself, so the ≤ 420 / ≤ 360 rules on `.kit-game` (gap, padding, phone side padding 8) did nothing; the kit probe showed the chips row squeezed to 0 with the pick tab over the chips while the scroll still read 0 | New inner `.kit-game-play` holds the grid; every container rule targets it and its children. The section keeps no padding, so the container width = the canvas width | kit-react.mjs `tracks` / `gap` / `pad` (chips row 30 px, gap 4, pad 4/6 at 340 px tall); game.test #3 (no `.kit-game {` rule inside @container) |
| play.mjs measured the scroll on the section (now never scrolls) | fit and `scroll` read the play box | run-r4: scroll 0 at all 60 pictures, read on the box that can scroll |

Look change from the self-check: at 1440×900 the canvas is 425 px wide (> 420), so it now takes the wide layout: "Next
round" / "รอบต่อไป" in full and the +5 coin under the board card (round 3 showed "Next" and the coin by Pong, because the
section's 24 px padding made the content 401 px). At 1280 the title chip "Logbook first" now shows.

## Critique (what is still off; written first)
1. Pong is small next to the target: 78 px tall (56 wide) on a 340 px canvas at every size; the target's Pong is about 110
   px. The stage height is fixed (340) and the cards, line and yard take the rest. Owner candidate.
2. 1280×700 and 1366×768: the task zone's "More below" sits over the question head (P1 layout, P1 minor 1 accepted at
   1faf3a1e); at 1280 the stage zone's "More below" covers the trek card and the top bar shows "Saved" as an icon only.
3. 375 EN wrong: "not here" has 2 px to the ghost row's end: inside, but tight.
4. At 768 the game is under the task (as the mock), below the fold at first load; at 375 the sticky foot bar cuts the trek
   card under the stage.
5. Round 3 open (the target's state) is in no live picture: it opens only after a right Challenge or the shown answer
   (kit page `kit-7-round3-open-*` only).
6. While Pong plays a Check (5 s) the chip strip is folded: the round number is out of sight for that time.
7. Motion (walk, cheer, look-again, coin pop, the chip fold, Pong's step aside): stills only.
8. The result chip is plain text ("obj.dis() prints 0"), not the target's chip with the boxed 0. Same words; the box is a
   look item for later.

## UI/UX Pro Max checklist (built screen)
- **Accessibility:** cards are `<button>`s named by title + look order, described by their rows; trail and Pong are
  aria-hidden; Pong's line is the live status line and the round line under a Check line is aria-hidden (no double read);
  Next keeps its long name for a screen reader (the short label is aria-hidden); focus moves to the new round; a locked
  round has no buttons; a held key does not repeat into the next round.
- **Touch:** whole card is the target (≥ 48 px), Next / Play again 48 px high; taps within 400 ms of a round swap are held.
- **Colour not alone:** right = solid green edge + words, wrong = dashed edge, miss = dashed ghost row with "not here",
  locked = dashed cards + blank bars + dashed line, shown = idle Pong.
- **Style:** tokens only (game.test: no hex, no rgba).
- **Layout:** canvas 340/340 at all 12 views, no inner scroll, no cover overlap in any of the 60 pictures (play.mjs); kit
  page 42 measures at 340 / 375 / 360 game widths, scroll 0 in all, smallest yard 64 px.
- **Type:** game text ≥ 16 px; Thai body 1.5-1.6, card heads 1.4, pick tag 1.5; code in JetBrains Mono.
- **Motion:** walk 600 ms a leg, Pong's step aside 600 ms; calm / reduced motion shows end states at once.
- **Not checked:** screen reader, keyboard-only run, live Check reaction in the lesson, live code-step round trip
  (`away -1`), dark theme, motion clip.

## Code checks
- `npx tsc --noEmit -p .` (platform): clean (exit 0, 23:02).
- `packages/ui` vitest: 211/211 (23:02).
- `courses/posn` vitest (full, incl. stageReact): 128 files, 5987/5987, exit 0 (23:07-23:11). An earlier full run at
  23:03 exited 1; I had kept only its last 6 lines (timing), so the failing test is not known. The rerun passed every
  test: a flaky test is possible, not checked.

## Craft tool output
- Blender MCP: Pong sprite strips (unchanged this round; `scripts/art/pong_sprites.py`, sheet `pong-sprites.json`).
- FigCraft CLI: `figcraft/p2-target-{en,th}.figcraft` (the target).
- Playwright capture: `capture/play.mjs` (12 views × 5 moments, every write blocked; fit and scroll now read on the play
  box) → `capture/shots/game-*.png`; `capture/kit-react.mjs` (new: the kit page at the stage's 340 px height and 375 / 360
  game widths, 7 states incl. a Check played on Pong and round 3 open; render only, no account, no database) →
  `capture/shots/kit-*.png`. Run logs not committed; numbers copied into the score sheet.

## Kit pieces used
`LookupGame` (+ `LookupReact`, `lookupStand`, `lookupTapHeld`, `lookupHold`, `nextLabel`), `StageFrame`; from P1:
`LessonTopBar` / stepper, `ZonePanel`, `LessonWorkspace`, `TaskCard`, `CodeLines`. Kit page `#p2a`: three game figures and
Check / Show answer / open round 3 buttons (dev only).
