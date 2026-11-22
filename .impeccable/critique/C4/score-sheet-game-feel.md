# Coding Knight L1-L3 follow-up self-score, after Relief review 12:24

Branch: `claude/c4-ck-module1`. Current source commit before this score-sheet update: `da255961`.
Scope: only what I personally opened and what tests actually cover. This is not a gate pass.

## Current verified implementation

- Contact timing tests: plant board/feedback stay pending until 8/24 at 12 fps (667ms); torch board/feedback stay pending until 10/24 (833ms). Both action strips last 24/12fps = 2,000ms. Calm commits immediately. A follow-up input cancels pending action timers.
- Pit rules reset immediately for responsive gameplay; the visual board shows the pit tile for 450ms, then returns to the start. This is a visual stumble/return, not a skeletal fall animation.
- L2 uses seed -> green sprout visual beat -> final plant/well. Whole-scene bloom requires every bed planted and a well bed planted. Unit tests cover condition; I have not captured a four-bed finished finale.
- L3 uses `X` crabs and `O` pits. `X` avoids collision with L1 lantern `C`. Torch scares adjacent crab. Crab scuttle CSS is 620ms. Cave backdrop is dark with stalactite/stalagmite silhouette and tokenized palette.
- Effects are target-tile CSS glow/ring cues attached to the grid cell (data-effect-x/y), not emitted particle bodies. Torch cue is a CSS radial flame flash on its target tile, not an animated torch prop.
- Task meters and Pong response use shown state for delayed plant/torch contact. Note: unplanted stage heading remains the goal; after a planting contact it changes to progress/next instruction, covered by DOM test.

## Tests run at `da255961` plus current unstaged evidence/test work

- `pnpm typecheck`: PASS (0).
- Focused Vitest: 20 files / 187 tests PASS.
- Vite production build: exit 0; existing `INEFFECTIVE_DYNAMIC_IMPORT` warning from shared GSAP imports remains.
- New direct checks: plant timing and line/meter sync, torch timing and line/crab sync, pit location then reset, calm-mode immediate planting, effect target tile, GameZone bloom marker, oasis growth predicate, cave-token check, bed spring, and 620ms crab timing.

## Visual evidence I personally opened

- Original baseline captures: all 8 `ck3-{en,th}-{1440x900,1366x768,390x844,375x812}.png` under `shots/c4b/`, at the initial stage state. They are NOT action timelines.
- Existing action views opened: `feel-l2-sprout-en-1440x900.png`, `feel-l2-grown-en-1440x900.png`, `feel-l3-torch-en-1440x900.png`, `feel-l3-torch-th-375x812.png`.
- These show the oasis sprout/grown snapshots and the cave theme/torch stage, but not a full tap/contact/end sequence. The capture helper attempted stage-2 torch, but stage locking prevented that run completing; do not treat the stage-2 contact capture as verified.
- Calm mode has a DOM player test but no personally opened calm screenshot.
- Missing requested timeline coverage: plant/torch/pit × normal/calm × 1440/375 × TH/EN. Pit has no 1440/375 timeline sheets. Full cave/oasis victory capture not done.

## Self-score (not a gate)

| Check | Status | Evidence / limitation |
|---|---|---|
| Plant contact and full clip | PASS unit/player | `actionFeel.dom.test.ts`; contact measured from sprite sheet, not continuous recording |
| Torch contact and crab scuttle | PASS unit/player, partial visual | player test; baseline captured; full sequence view not verified |
| Pit landing/reset | PASS test | fake DOM verifies shown cell/reset timing; no screenshot timeline |
| Calm immediate behavior | PASS test | fake DOM test only, no opened calm-mode screenshot |
| Target-tile effect placement | PASS test | GridBoard data coordinates; CSS effect is glow/ring, not particle sprites |
| Oasis sprout -> final prop | PASS test, partial visual | EN desktop snapshots opened; TH/mobile sprout snapshots not opened after final capture |
| Whole-oasis bloom | PASS predicate/marker | no four-bed finale runtime screenshot |
| Cave atmosphere | PARTIAL | some desktop/mobile snapshots opened; rocky silhouettes simple, not custom cave geometry |
| 8-size baseline layout | PARTIAL | initial-state captures were opened earlier; not recaptured after latest changes |
| Overall | NOT GREEN / NOT GATED | Await Relief review; timeline matrix incomplete |

### Honest score

- Looks: 91/100 for currently opened L2 sprout/grown and L3 torch samples only; not a full matrix score.
- Code checks: 100/100 on the focused tests/build listed above; not equivalent to a product gate.
- Remaining before a defensible handoff: fix capture script's stage unlock sequence; capture/open plant, torch, pit at tap/contact/end and calm states for 1440 + 375 TH + EN (or explicitly enumerate missing states); add screenshots showing feedback/ARIA meters at each timestamp; reconcile score sheet after images are opened. Continue C4c only on the bounded approved flow while Relief gates, but no all-green claim until Relief says so.
