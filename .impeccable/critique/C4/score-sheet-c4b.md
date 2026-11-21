# C4b Coding Knight Level 3 "The crab cave": Claude self-score (rule 11 / 25)

Branch: claude/c4-ck-module1 @ (.worktrees/claude-ck-template)
Target: coding-knight-mechanics.md Module 1 Lesson 3 (The crab cave, 11 stages, cave crabs, pits, torch action, lantern cave maze finale).
Art: 2 128px WebP tiles from Blender MCP `knight-props.blend` (crab, dark pit with rocky rim); torch button icon (Flame) with `--color-look` styling; Kit board hero sprite & reactions; Pong sidekick.

## What is wrong (written before the scores)

1. The backdrop is still the shared desert scene; cave interior theme (dark cave rocks, stalactites) belongs to the Module 1 living art pass.
2. In phone portrait (390/375), Pong's speech card sits below the board.
3. The 11 progress ticks wrap 9 + 2.

Fixed in C4b:
- 11 new original stages in tasks-cave.ts, all proven mechanically solvable via BFS (`fewestTaps`) in tasks-cave.test.ts, with automated proofs that the torch is strictly required on every single stage, and the lantern is strictly required on the finale stages 8-11.
- Cave mechanics in rules.ts: cave crab (X) blocks until scared; standing adjacent (Manhattan distance 1) and tapping Torch scares it away; dark pit (O) resets Kit to the start.
- MoveDock torch button with Flame icon, warm copper token background (`--color-look`), 48px touch target, clean centered label.
- Complete TH + EN copy in copy-cave.ts, word joiners escaped, zero hidden characters.
- Full typecheck 0, vitest 100% green across 15 test files / 133 tests.

## Measured (report.json, 8 views: 1440x900, 1366x768, 390x844, 375x812 in EN and TH)

- `hasZone: true`, `hasTorchKey: true`, `hasCrabTile: true`, `stopsCount: 11`, `gridInsideSlot: true` on all 8 views.
- `pageOverflowX: 0` on all 8 views (zero horizontal scroll).
- MoveDock torch button height: 56px, touch target >= 48px.
- Board fits inside board slot at every resolution.

## Score per view (looks / code checks)

| View | Target | Live capture | Wrong | Looks | Code |
|---|---|---|---|---|---|
| Level 3 EN 1440x900 | coding-knight-mechanics.md L3 | ck3-en-1440x900.png | 1, 3 | 90 | 100 |
| Level 3 TH 1440x900 | coding-knight-mechanics.md L3 | ck3-th-1440x900.png | 1, 3 | 90 | 100 |
| Level 3 EN 1366x768 | coding-knight-mechanics.md L3 | ck3-en-1366x768.png | 1, 3 | 90 | 100 |
| Level 3 TH 1366x768 | coding-knight-mechanics.md L3 | ck3-th-1366x768.png | 1, 3 | 90 | 100 |
| Level 3 EN 390x844 | coding-knight-mechanics.md L3 | ck3-en-390x844.png | 1, 2 | 89 | 100 |
| Level 3 TH 390x844 | coding-knight-mechanics.md L3 | ck3-th-390x844.png | 1, 2 | 89 | 100 |
| Level 3 EN 375x812 | coding-knight-mechanics.md L3 | ck3-en-375x812.png | 1, 2 | 89 | 100 |
| Level 3 TH 375x812 | coding-knight-mechanics.md L3 | ck3-th-375x812.png | 1, 2 | 89 | 100 |

Lowest 89. Images opened and inspected by me: all 8 live captures + 2 WebP tile assets.
