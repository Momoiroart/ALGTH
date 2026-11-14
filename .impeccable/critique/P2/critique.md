# P2 · "Logbook first" game in the lesson stage · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14 18:56)

Design file: `design.md` "Lantern Isles" (Impeccable hook on in this worktree). Mode: Operate (the task) with the stage as the
Experience part. Target: the Owner-approved P2 picture `capture/shots/p2-target-1440x900-{en,th}.png` (FigCraft source
`figcraft/p2-target-{en,th}.figcraft`). Score sheet: `score-sheet.md` (10 views, all opened, lowest 90).

## What was built
- **Kit piece `LookupGame`** (`packages/ui/src/game.tsx` + `game.css`): the stage canvas holds the round chips (title, round
  n of 3, coins), the object's logbook (1) and the class board (2) as tap cards, the yard where Pong walks (dashed trail,
  sprite strip), the result chip, Next / Play again, and Pong's line pinned at the foot. Right: Pong cheers, +5 game coins
  (the game's own; XP stays with `complete_lesson`). Wrong: Pong looks again, the walk to the board stays drawn, the miss row
  says "not here". Calm and reduced motion: no walk, no clip, no pop; the end state shows at once.
- **Lesson game `logbookFirst.ts`** (HKICO Py5 L3): rounds 1-2 use the trace code on screen (`a = Boat('Kite')`, the board
  after Kite and Swan: `built 2`, plus the game's own `sail`); round 3 is HKICO Heat Round 2021-2022 Q15 and stays locked
  (blank bars, dashed cards) until the Challenge is answered or shown, so the game never gives the answer away.
- **PyStepsPlayer**: the game stands in the stage on the steps with no code; the stage's foot line is hidden while the game
  shows with no verdict (the game has its own line).

## Fixes from the self-score (each re-checked on the final pictures)
1. Names matched to the trace code: `a` / `'Kite'` (was a name not in the code).
2. Stage foot line hidden under the game (two lines said two things).
3. Result chip on one line at every size, phone included (`max-width: calc(50% - 8px)` in the ≤420 px canvas).
4. Pong's Thai name kept whole: `keepName` (nowrap span) in the trek card, word joiners `ป๋⁠อ⁠ง` in the game lines.
5. Thai ghost row "ไม่มี": 10 px end padding, the upper vowel no longer touches the dashed edge (1366 TH, 375 TH).
6. Capture waits 800 ms for Pong's line to fade in (a picture had caught it empty).

## Critique (what is still off; written first)
1. Pong is small: 74-132 px tall on a 340 px canvas (the target's Pong is about a card's height). He is a sprite strip
   (Blender render), so bigger costs sharpness; a 2× strip is the fix.
2. The dashed trail lines cross Pong's body when he stands in the middle (4-wrong, all sizes).
3. The Thai ask line wraps to 2 lines at 1440 and 1366 (one word alone on line 2).
4. At 1920 and 1440 about 500 px of empty paper sits under the trace zone (P1 layout).
5. At 1366 the task brief shows as a sliver above "More below" (P1 minor 1, accepted at 1faf3a1e).
6. At 375 the sticky foot bar cuts the trek card under the stage; at 768 the game is below the fold at first load.
7. The live pictures show rounds 1-2 at step 1; the target shows round 3 open at step 6 (not capturable without pressing
   Check; covered by unit tests).
8. **Follow-up (lesson text, not P2 code):** Thai loanwords split mid-word in the task card (ออบเจ|กต์ at 1366 TH, from
   `islands-hkico.ts`). 124 uses of ออบเจกต์ / แอตทริบิวต์ across 9 files in `courses/posn/src`. Fix as its own pass:
   word joiners in the course text, or a nowrap helper in the task card.

## UI/UX Pro Max checklist (built screen)
- **Accessibility:** cards are `<button>`s with names ("a's logbook, look for sail"; Thai "สมุดของ a หา sail"), the look
  order is in the name ("looked at first / second"); the trail and Pong are aria-hidden; Pong's line is the live line.
  Focus ring on cards and Next (`--focus-width`, `--color-focus`). A locked round has no buttons (test).
- **Touch:** whole card is the target, ≥ 48 px (`min-height: 48px`); Next 48 px. `touch-action: manipulation`.
- **Colour not alone:** right = solid green edge + ring, wrong = dashed red edge, miss = dashed ghost row with words,
  locked = dashed cards + blank bars + dashed line.
- **Style:** tokens only (`--island-desert*`, `--color-*`, `--edge-*`, `--radius-*`, `--e1/--e2`, `--duration-*`,
  `--ease-*`). No raw hex in game.css.
- **Layout:** canvas 340/340 at all 10 views, every card box = content + 4 (measured, `play-log.txt`); no sideways scroll.
- **Type:** Thai body lines 1.5-1.6, card heads 1.35-1.4; code in JetBrains Mono (`--font-code`).
- **Motion:** walk 600 ms per leg, row light and fades `--duration-quick` / `--duration-enter`, coin pop
  `--duration-celebrate`; reduced motion and calm: all off, end frames shown.
- **Not checked:** motion clip, dark theme, round 3 open in a picture.

## Craft tool output
- Blender MCP: Pong sprite strips rendered by `platform/scripts/art/pong_sprites.py` → `pong-idle.webp`,
  `pong-walk.webp`, `pong-cheer.webp`, `pong-look-again.webp` + `pong-sprites.json` (frames, clip times), rows in
  `provenance.json` (our own model `pong.glb`).
- FigCraft CLI: `figcraft/p2-target-{en,th}.figcraft` + renders (the target).
- Playwright capture: `capture/play.mjs` (plays the game, blocks every write) → `capture/shots/game-*.png`, `play-log.txt`.

## Kit pieces used
New: `LookupGame` (`game.tsx`, `game.css`). From P1: `LessonTopBar` / stepper, `ZonePanel`, `LessonWorkspace`, `StageCard`,
`CodeTrace`, `ChoiceCard`, trek card and meter (`TrailCard`).
