# C4a Coding Knight Level 2 "Bring the oasis back": Claude self-score (rule 11 / 25)

Branch: claude/c4-ck-module1 @ (.worktrees/claude-ck-template)
Target: coding-knight-mechanics.md Module 1 Lesson 2 (Bring the oasis back, 12 stages, seed beds, plant action, palms, flowers, central well).
Art: 4 128px WebP tiles rendered from Blender MCP `knight-props.blend` (seed mound, palm, flower, well) with Principled BSDF materials; Kit the Knight board hero sprite & reactions; Pong sidekick.

## What is wrong (written before the scores)

1. Landscape art is still the shared 2D desert backdrop (SVG dunes/sun/clouds); living parallax plates and animated background motion are part of the C4 art pass.
2. In phone portrait (390/375), Pong's speech card and Kit's portrait sit stacked below the board. The board sprite itself carries the mood and actions.
3. The 12 progress ticks in Pong's card wrap 9 + 3.

Fixed in C4a:
- 12 new original stages in tasks-oasis.ts, all proven mechanically solvable via BFS (`fewestTaps`) in tasks-oasis.test.ts.
- New planting mechanic in rules.ts: palm beds (S), flower beds (Y), well (W, requires all other beds planted first).
- Flag requires all beds planted before winning.
- MoveDock plant button with Sprout icon, green token background (`--color-fits`), 48px touch target, clean centered label.
- Complete TH + EN copy in copy-oasis.ts, no literal hidden characters, word joiners escaped.
- Full typecheck 0, vitest 100% green across all 7 knight test files.

## Measured (report.json, 8 views: 1440x900, 1366x768, 390x844, 375x812 in EN and TH)

- `hasZone: true`, `hasPlantKey: true`, `hasBedTile: true`, `stopsCount: 12`, `gridInsideSlot: true` on all 8 views.
- `pageOverflowX: 0` on all 8 views (zero horizontal scroll).
- MoveDock plant button height: 56px, min-width: 64px, touch target >= 48px.
- Board fits inside board slot at every resolution.

## Score per view (looks / code checks)

| View | Target | Live capture | Wrong | Looks | Code |
|---|---|---|---|---|---|
| Level 2 EN 1440x900 | coding-knight-mechanics.md L2 | ck2-en-1440x900.png | 1, 3 | 90 | 100 |
| Level 2 TH 1440x900 | coding-knight-mechanics.md L2 | ck2-th-1440x900.png | 1, 3 | 90 | 100 |
| Level 2 EN 1366x768 | coding-knight-mechanics.md L2 | ck2-en-1366x768.png | 1, 3 | 90 | 100 |
| Level 2 TH 1366x768 | coding-knight-mechanics.md L2 | ck2-th-1366x768.png | 1, 3 | 90 | 100 |
| Level 2 EN 390x844 | coding-knight-mechanics.md L2 | ck2-en-390x844.png | 1, 2 | 89 | 100 |
| Level 2 TH 390x844 | coding-knight-mechanics.md L2 | ck2-th-390x844.png | 1, 2 | 89 | 100 |
| Level 2 EN 375x812 | coding-knight-mechanics.md L2 | ck2-en-375x812.png | 1, 2 | 89 | 100 |
| Level 2 TH 375x812 | coding-knight-mechanics.md L2 | ck2-th-375x812.png | 1, 2 | 89 | 100 |

Lowest 89 (phone portrait: stacked layout, plain background).
Images opened and inspected by me: all 8 live captures + 4 WebP tile assets.
