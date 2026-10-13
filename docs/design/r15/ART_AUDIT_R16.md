# R16 art audit and response

Owner approved the R15 world and quest-board layout, requested original course-related 16-bit indie art, and opened lobby refinement on 13 October.

## Course notices

Previous illustrations read as polished storybook promotion rather than a playable coding adventure. The new Luau composition centres bridge assembly, an event switch/gate connection and score gems. POSN shows three distinct learning motifs: sequential fruit baskets, a three-by-three planting grid and indexed train wagons with differing counts. Relevant original companion identities remain recognizable. No third-party game assets were copied.

Both new built-in ImageGen outputs were visually inspected before integration. They have intentional pixel-art shapes, distinct course subjects and readable foreground actions. They are illustrations, not screenshots or promises that every painted prop exists in the runtime. Residual limit: their dense backgrounds may lose detail at phone size; actual card captures must confirm the main actions still read.

Originals, exact prompts, hashes and delivery sidecars: `platform/apps/web/src/features/student/chart/assets/quest-r16`. Reproduce WebP compression with `python scripts/art/encode-quest-r16.py`. No crop, resize or repaint; generated dimensions1586x992 retain approximately8:5. Existing card layout and route data are unchanged. Only the course art mapping changes; module/lesson art is preserved.

## Lobby world

The compact lobby renderer differed from the approved module renderer: excessive hemisphere fill, fog over nearby models, no material environment or contact shadows, and fixed idle-only animation. The bounded correction introduces matching tone mapping/material reflections, warm key/cool fill, character-only shadows, medium antialiasing and smooth existing greeting/idle transitions. Native island assets remain shared. This is a rendering/composition improvement, not a new detailed environmental modelling milestone.

## Gate

Owner approved the preceding world and board. R16 art/lobby presentation needs its own local bilingual/device preview. Do not describe character choreography, all-world art or evolved forms as finished. No new paid Meshy generation, database or hosted action is included.
