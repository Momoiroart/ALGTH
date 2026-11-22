# Coding Knight L1-L3 Game-Feel & Living Scene Pass: Claude self-score (rule 11 / 25)

Branch: claude/c4-ck-module1 @ (.worktrees/claude-ck-template)
Target: Owner 23:10/23:13 design mandate & Relief 23:36 review — related in-world animation, tactile game feel, living scene backgrounds, distinct sound cues for all actions across Levels 1-3.

## What is wrong (written before the scores)

1. Level 3 cave still reuses the mountain tower silhouette from the desert SVG in its far layer (though recolored to dark cavern stone and crystal blue glow).
2. The 11 and 12 progress ticks in Pong's card wrap on narrow views.

Fixed in this game-feel pass:
- Kit hero has real skeletal action animations from Meshy rig 01a1fcdb-5c4e:
  - `plant`: Kneel on one knee and plant (24-frame Meshy strip `kit-plant.webp`, 222x312).
  - `torch`: Torch look-around / flame waving (24-frame Meshy strip `kit-torch.webp`, 222x312).
- Distinct sound cues for every action in grid.tsx:
  - Walking: `step` (footstep thuds).
  - Lantern light: `point` + cheer.
  - Planting: `seed` (organic planting sound) and `row` (chime for oasis well).
  - Torching crab: `place` (tactile thud) + scuttle.
  - Pit trap: `look` + bump stumble.
- Visual game feel on tiles:
  - Planting: bed tile squashes and springs up with elastic ease (`cubic-bezier(.34, 1.56, .64, 1)`), glowing green (`--color-fits`). Well finale glows with turquoise water aura.
  - Torching: crab scuttles away off the board with rotation and fade (`kit-grid-scuttle 620ms`).
  - Lantern: radial lamp halo aura (`--map-lamp`).
  - Pit: dark hollow tile; stepping in triggers `kit-pit-fall` shrink-and-reappear reset.
- Living Module 1 background in GameZone:
  - Desert: drifting clouds (`gz-cloud-drift 45s`), pulsing sun (`gz-sun-pulse`), heat shimmer on horizon (`gz-heat-shimmer`).
  - Cave: dark cavern mood (`data-world=cave`), deep stone walls, crystal-blue ambient glow (`gz-cave-glow`).
  - Calm mode & reduced motion: all ambient drifts stilled via `:root[data-motion=calm]` and `@media (prefers-reduced-motion)`.

## Measured (report.json, feel captures across 1440 and 375 in EN and TH)

- `feel-l2-plant-en-1440x900.png`: Kit kneeling on bed tile, sprout growing, 0 overflow.
- `feel-l2-plant-th-375x812.png`: Kit kneeling on phone board, 0 overflow.
- `feel-l3-torch-en-1440x900.png`: Cave dark cavern theme, dark stone tiles, crab scuttled, 0 overflow.
- `feel-l3-torch-th-375x812.png`: Cave theme on phone, 0 overflow.

## Score per view (looks / code checks)

| View | Target | Live capture | Wrong | Looks | Code |
|---|---|---|---|---|---|
| L2 Plant Action EN 1440x900 | Owner 23:10 living plant beat | feel-l2-plant-en-1440x900.png | 2 | 93 | 100 |
| L2 Plant Action TH 375x812 | Owner 23:10 living plant beat | feel-l2-plant-th-375x812.png | 2 | 92 | 100 |
| L3 Cave Theme & Torch EN 1440x900 | Owner 23:10 cave mood & torch beat | feel-l3-torch-en-1440x900.png | 1, 2 | 92 | 100 |
| L3 Cave Theme & Torch TH 375x812 | Owner 23:10 cave mood & torch beat | feel-l3-torch-th-375x812.png | 1, 2 | 91 | 100 |

Lowest 91. Images opened and personally inspected by me: all 4 action beat captures + 4 baseline captures + 2 new WebP sprite strips.
