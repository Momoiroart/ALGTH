# P2 · "Logbook first" game in the lesson stage · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14, round 2)

Round 2 = Relief's 14 Nov 19:19 fix list 1-14 (`docs/design-library/notes/gate-P2-1dc6d87f.md`). Design file: `design.md`
"Lantern Isles" (Impeccable hook on in this worktree). Mode: Operate (the task) with the stage as the Experience part.
Targets: `docs/plan/pictures/mock/t1-lesson.png` (PC), `t1-lesson-phone.png` (768 and 375), and the Owner-approved P2 picture
`capture/shots/p2-target-1440x900-{en,th}.png`. Score sheet: `score-sheet.md` (12 views incl. 1280×700, all opened).

## Fixes 1-14 (how each was checked)
| # | Fix | Where | Checked by |
|---|---|---|---|
| 1 | No answer leak: the game's boat is `kite` (a Yacht) with `wheels 3`; `Boat.built` is never on the board, no result chip says 2 | `logbookFirst.ts` | games.test (no "built", no "2" in rounds 1-2); every picture opened (board shows wheels 3 / sail 'white') |
| 2 | Pong in the game plays the lesson Check: `react = {key: verdict, mood, line}`; right → cheer + green line edge, wrong → look-again; the line is the stage's say line | `game.tsx`, `PyStepsPlayer.tsx` | game.test (cheer / look-again / line), stageSay.test (react prop). **Live: not checked** (a capture may not press Check) |
| 3 | Cards named by `aria-labelledby` (title + look order), rows by `aria-describedby`; rows carry ": " / "; " for the reader | `game.tsx` | game.test (no aria-label, ids resolve, separators). Screen reader run: not checked |
| 4 | Focus goes to the first card (or Next) after Next round / Play again | `game.tsx` focus effect | play.mjs taps Next by mouse; focus target by code read. Keyboard run: not checked |
| 5 | Double tap after round 2: Play again has its own key and ignores taps within 400 ms of the swap | `game.tsx` (`again`, `swapAt`) | Code read + game.test markup. Live double tap: not checked |
| 6 | Game stays mounted (`hidden`) on code steps, so round and coins wait | `PyStepsPlayer.tsx`, `game.css` | stageSay.test + game.test (hidden). **Live: not checked** (code steps open only after answers) |
| 7 | `.gitattributes` `pong-sprites.json eol=lf`; provenance sha256 = LF blob a184d775… | games folder | games.test (hash) passes |
| 8 | Sprite sources committed: `platform/art/pong-cheer/sprite-src/` (57 PNG) + `scripts/art/pong_sprite_frames.py`; `pong_sprites.py` names them | art + scripts | files in the commit |
| 9 | Lock line: "opens once you get the Challenge right or see its answer" (EN + TH) | `logbookFirst.ts` | picture 5-round3 (all sizes) |
| 10 | Thai looking line "เปิดสมุดก่อนนะ…" (no "boat") | `logbookFirst.ts` | games.test |
| 11 | `.kit-game-pick` line height 1.5 | `game.css` | game.css read; TH pictures |
| 12 | 1280×700: the stage game keeps 340 px (never gives way on desktop); card rows reserve room for the ghost row (`--slots`) | `stage.css`, `game.css` | play.mjs fit: canvas 340/340; every card box ≥ content in every state, 1280×700 EN + TH |
| 13 | Pong has one runner box per view (`height: var(--pong)`, no max-height) | `game.css` | play.mjs: Pong 75 px in all 5 states at every size |
| 14 | "Your pick" tag above the card (top −16 px), not on the title | `game.css` | pictures 3-right / 4-wrong, 375 TH |

## Critique (what is still off; written first)
1. Pong is small: 75 px on a 340 px canvas at every size (one size now, fix 13). The stage height is fixed (340) and the
   cards, line and chips take the rest; a bigger Pong needs a taller stage or a smaller line. Candidate for the Owner.
2. 1280×700 and 1366×768: the task zone shows "More below" over the question head (P1 layout, P1 minor 1 accepted at
   1faf3a1e); at 1280 the top bar hides "Saved".
3. The game's `kite` shares the name 'Kite' with `a = Boat('Kite')` in the trace; it is a Yacht in the game. Clear in the
   card titles, but a child may mix them. Kept: a fresh name everywhere would cut the link to the code on screen.
4. At 768 the game is under the task (as the mock), below the fold at first load; at 375 the sticky foot bar cuts the trek
   card under the stage.
5. Round 3 open (the target's state) is not in any picture: it opens only after a right Challenge or the shown answer.
6. Motion (walk, cheer, look-again, coin pop): stills only this round; Relief's clip covers the walk.
7. At 375 and 1280 the result chip breaks after the arrow ("kite.sail →" / "'red'"): `kite` (fix 1) is longer than round
   1's `a`, and the chip may not grow over Pong. Readable, breaks at a clean point; a shorter name would cost the code link.
8. The Thai ghost row "ไม่มี" is whole but tight to its dashed edge at 1366 and 375 (4 px to the advance, play.mjs `clear`).

## UI/UX Pro Max checklist (built screen)
- **Accessibility:** cards are `<button>`s named by their title + look order, described by their rows; trail and Pong are
  aria-hidden; Pong's line is the live status line; focus moves to the new round; a locked round has no buttons.
- **Touch:** whole card is the target (≥ 48 px), Next / Play again 48 px; a double tap cannot restart the game.
- **Colour not alone:** right = solid green edge + ring + words, wrong = dashed edge, miss = dashed ghost row with "not
  here", locked = dashed cards + blank bars + dashed line, Check right = solid green line edge.
- **Style:** tokens only (game.test: no hex, no rgba).
- **Layout:** canvas 340/340 at all 12 views; every card box ≥ its content in all 5 states (play.mjs `fit`); no sideways scroll.
- **Type:** game text ≥ 16 px; Thai body 1.5-1.6, card heads 1.35-1.4, pick tag 1.5; code in JetBrains Mono.
- **Motion:** walk 600 ms a leg; calm / reduced motion shows end states at once.
- **Not checked:** screen reader, keyboard-only run, live Check reaction, live code-step round trip, dark theme, motion clip.

## Code checks
- `npx tsc --noEmit` (platform): clean.
- `packages/ui` vitest: 196/196. `courses/posn` src/pysteps: 2377/2377; stageSay 4/4; PyStepsPlayer tests 187/187.

## Craft tool output
- Blender MCP: Pong sprite strips (`scripts/art/pong_sprites.py`, frames from `pong_sprite_frames.py`, sources in
  `art/pong-cheer/sprite-src/`), sheet `pong-sprites.json`, rows in `provenance.json`.
- FigCraft CLI: `figcraft/p2-target-{en,th}.figcraft` (the target).
- Playwright capture: `capture/play.mjs` (plays rounds 1-3, blocks every write) → `capture/shots/game-*.png`.

## Kit pieces used
`LookupGame` (+ `LookupReact`), `StageFrame`; from P1: `LessonTopBar` / stepper, `ZonePanel`, `LessonWorkspace`, `TaskCard`, `CodeLines`.
