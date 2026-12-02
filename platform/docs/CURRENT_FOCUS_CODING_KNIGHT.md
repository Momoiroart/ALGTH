# Current Focus: Eight Living Coding Knight Worlds

**Status:** Planning and reference reconciliation. Do not begin implementation or asset generation without the Owner's go on this corrected plan.
**Recorded:** 2 December 2026.
**Owner direction:** Use `C:/Prototype1/exams/CodingKnight/Reference_Worlds_1-8/` as the Coding Knight reference from the start. Do not skip any part of this plan. Current Module 3 is rejected and is not the replacement baseline.
**Scope:** Eight reference-aligned knight environments, cohesive course artwork, live 3D lobby/map/world previews, interactive story-related lesson selection, and playable stages.

This is the current-focus working document. Read it when resuming this work. It does not silently amend protected project instructions, PLAN_NOW, release gates, spending rules, or learner-data contracts. If those documents conflict with this Owner direction, record the conflict for the Owner rather than quietly building the older direction.

## Goal

Return to the Owner's supplied eight-world reference and deliver a coherent, living 3D learning experience. A rendered picture is not live 3D; floating a poster is not a replacement for animated geometry and meaningful interaction. Tests and axe results do not establish art-direction or reference compliance.

## Architecture

Use one authored scene family for live 3D views, consistently rendered small covers/loading posters, and interactive journey destinations. Share model/material/animation assets and explicit world identity through the asset registry. Preserve existing lesson progress and completion contracts while replacing rejected presentation and any mechanics that fail reference comparison.

**Tech stack:** Blender MCP; Three.js 0.186.0 + React Three Fiber/drei for new React 3D; GSAP 3.13.0; existing shared UI kit; Nunito/Sarabun/JetBrains Mono; Lucide; existing sound/cue system. Verify installed versions before implementation.
**Primary reference:** `C:/Prototype1/exams/CodingKnight/Reference_Worlds_1-8/`.

## Owner decisions recorded — 2 December 2026 (second review)

| Item | Decision |
|---|---|
| World 1 (circuit/computer) | **ACCEPTED** as the current implementation baseline |
| World 2 (meadow/pond) | **ACCEPTED** as the current implementation baseline |
| World 3 | **WRONG IMPLEMENTATION — FULL REWORK.** World 3 is the **third reference world, `world_3_spider_cave`**: dark cave, torch, spiders, traps/pits and revealed routes. The current ScratchJr theatre / worksheet implementation is not World 3 and must not be reused as its baseline. |
| Worlds 4–8 | Not accepted; remain planned per their reference worlds. |

This decision overrides every earlier mapping of Module 3 to a ScratchJr theatre. Old Module 3 progress data is preserved but must not be treated as World 3 completion.

## Non-negotiable corrections

- Current Module 3 theater is REJECTED. Do not keep polishing it and call it the requested replacement.
- Do not confuse eight knight environments/lessons with eight curriculum modules.
- Do not reduce eight environments to three generic island identities.
- Do not substitute ScratchJr worksheets or theater for cave, forest, volcano, snow, castle, or dragon worlds.
- Existing build is reusable engineering, not the visual or pedagogical authority.
- All supplied assets and UI/motion references are approved working material per the Owner. Inspect their actual technical suitability; do not blanket-label the collection invalid or unknown. If a specific asset has a concrete conflicting restriction, identify that exact conflict.
- No paid generation is implied by tool configuration. Quote tool/model/cost and obtain required approval before spending.
- Nothing may be marked complete solely because a placeholder image exists or tests pass.

## 1. Reference hierarchy and required inspection

1. Primary: `C:/Prototype1/exams/CodingKnight/Reference_Worlds_1-8/` maps, stage captures, stage progression and mechanics.
2. Supporting: `C:/Prototype1/exams/CodingKnight/Lesson Capture REF/` playthroughs and frames for actual timing, transitions and success/failure behavior.
3. Owner-supplied models, characters, props, materials, illustrations and animation collections.
4. Owner-supplied external UI/motion references, adapted concretely through our shared kit.
5. Lantern Isles product identity, tokens, typography and accessibility requirements.

Read `Reference_Worlds_1-8/README.md` and `Lesson Capture REF/README_NOTE.md` directly. The former corrects the misleading original folder names. Inspect exams read-only, by explicit folder/file: no indexing, graphify or recursive search. Do not edit originals or copy external brand/art into the product without the applicable rights.

### Eight actual knight environments

| # | Reference | Folder | Mechanics | Group |
|---|---|---|---|---|
| 1 | Traveling around a tablet: circuit/computer | world_1_circuit_computer | Arrows, lightning reveals hidden routes/tiles | Reference Module 1 |
| 2 | Coloring the world: meadow/pond | world_2_meadow_pond | Marked-tile actions: flowers, trees, mountains | Reference Module 1 |
| 3 | Cave and spiders | world_3_spider_cave | Torch, spiders, traps/pits, revealed routes, following a shown program | Reference Module 1 |
| 4 | Adventures in the forest | world_4_autumn_forest | Build a program, Play, push blocks into gaps | Reference Module 1 |
| 5 | Battle with stone monsters | world_5_volcano_lava | Programmed movement and Sword actions | Reference Module 1 |
| 6 | Snowy Mountains | world_6_frost_peaks | Repeat-N, Sword breaks ice | Reference Module 2 |
| 7 | Castle | world_7_gothic_castle | Loops, keys, locks, multiple loops | Reference Module 2 |
| 8 | Defeat the Dragon | world_8_final_tower | Fire/actions, repeated/nested patterns, dragon finale | Reference Module 2 |

Documented stages: 12 + 12 + 11 + 12 + 12 + 12 + 12 + 12 = 95. Known capture gaps: meadow has 10/12 captures and its first board is blank/loading; `world_1` is an earlier duplicate of `world_1_circuit_computer`. Reconcile gaps against videos; never invent a source observation.

Files documented per world: `00_map.png`, `dots.json`, `dot_XX_board.png`. All 95 stages have NOT yet been personally audited.

### Supporting videos

- `Lesson Capture REF/Module1_Lesson1_capture/Module1_Lesson1_playthrough.mp4`
- `Lesson Capture REF/Module1/Module1_Lessons1-5_playthrough.mp4`
- `Lesson Capture REF/Module2/Module2_Lessons6-8_playthrough.mp4`

The separate source curriculum's Modules 3–8 / lessons 9–32 contain ScratchJr activities, not the eight knight-board environments. Do not confuse those structures. Their future design needs its own reference audit, not continued use of the rejected current theater.

## 2. Art direction

**Recommended direction:** stylized tactile 3D adventure dioramas in Lantern Isles. Consistent character proportions, rounded silhouettes, materials, lighting, camera language and detail level. Every environment has a distinct readable landmark, palette and story activity while belonging to the same game.

Alternatives considered: animated illustrations everywhere fail the live-3D requirement; independent live canvases in every tiny card are unnecessarily expensive. Recommended hybrid: shared 3D source, live principal views, matching rendered covers and honest fallbacks.

For each environment deliver:
- [ ] Authored live world/island scene.
- [ ] Matching cover composition.
- [ ] Stage-map composition and destinations.
- [ ] Interactive wide banner composition.
- [ ] Playable stage environment, obstacles and action props.
- [ ] Matching loading/Lite/failure poster.
- [ ] Ambient and interaction animation set, sound mapping, provenance and export QA.

No mixed pixel-art/basic low-poly/rendered-diorama placeholders. No unrelated repeated tent covers.

## 3. Screen requirements — none may be skipped

### Lobby
- [ ] Full relevant island/scene framed at real banner aspect ratios; no zoomed blurry tent corner.
- [ ] Real geometry with visible environmental/character activity and meaningful optional interaction.
- [ ] Selecting a course updates/reloads the correct scene cleanly.
- [ ] Matching poster transitions into ready 3D; failure is explicit, not permanently disguised as loading.
- [ ] Continue stays clear and reachable; pause only controls actual running motion.

### Course cards
- [ ] Rework all eight current course covers into one direction with distinct intentional compositions.
- [ ] Small covers may be renders from shared scenes; no need for eight simultaneous WebGL canvases.
- [ ] Restrained focus/selection feedback; no duplicated unrelated covers.

### Coding Knight map
- [ ] Eight genuine, distinct world destinations, dimensional lighting and readable depth.
- [ ] Companion travel, selection/arrival response, meaningful progress changes.
- [ ] Desktop/tablet principal map remains live 3D on capable devices.
- [ ] Phones use a readable vertical journey with matching art and focused live preview where practical, never overlapping pins.
- [ ] Mobile accessibility must not silently flatten desktop 3D.

### World/module banner
- [ ] World-specific live scene or interactive island preview with deliberate wide composition.
- [ ] Story-related ambient motion and character/prop beat; clear next-stage action.
- [ ] No square still floating between mismatched sidebars.

### Lesson picker
- [ ] Integrated story destinations, not static medallions as the final design.
- [ ] Companion follows route; current/completed/locked states are meaningful and accessible.
- [ ] Story responses: circuitry activates, flowers grow, spiders retreat, mechanisms open, ice glints/fractures, dragon reacts, as appropriate.
- [ ] Keyboard focus/tap receive equivalent feedback; no hover-only action and no animation delaying lesson entry.

### Playable stages
- [ ] Reference-appropriate immediate movement versus queued execution.
- [ ] Correct positioning/action/obstacle rules and reference progression.
- [ ] Repeat mechanics appear at their proper introduction.
- [ ] Active-command highlighting; character reactions to input, success, failure, falling and recovery.
- [ ] Motion and sound explain what happened, not generic decorative effects.

## 4. Concrete UI and motion-reference use

For every adopted pattern record: exact reference file/page/component/clip; observed behavior; Lantern Isles adaptation; shared-kit implementation location; acceptance screenshot/clip/test.

Cover: navigation/world selection, puzzle-block controls, elastic feedback, travel, camera entry, restoration/reward, loading-to-live transitions, focus and touch behavior. Naming a site or installing a tool does not count as using the reference.

## 5. Tools, skills and assets

### Tripo — NEW

Configured by the Owner's command:
`claude mcp add --transport http --scope user --client-id studio-claude-code --callback-port 3000 tripo https://msapi.tripo3d.ai/mcp`

CLI confirmed addition to user config `C:/Users/wee__/.claude.json`. Endpoint: `https://msapi.tripo3d.ai/mcp`; callback port 3000. After restart, use `/mcp`, authenticate if requested, and inspect available Tripo tools. Connection/authentication and exact generation/rigging/animation capabilities are NOT verified yet. Configuration is not generation approval; no credits spent. Use Tripo for scoped asset production only after checking tool capabilities, cost and proposed output, then Blender cleanup/QA/optimization/export.

### Blender

Main production tool: scene inspection, modelling, rigs, animation, lighting, cameras, renders and export through Blender MCP/bpy. Last status: Blender5.3.0 connected, addon protocol16 vs expected17. Update recommended by server: `uvx mcp-for-blender install-addon`, then re-enable/restart addon and Start MCP Server; NOT executed here. Last Blender bridge status had Poly Haven/Sketchfab/Poly Pizza and Tripo/Meshy/Hyper3D/Hunyuan integrations off. New standalone Tripo server is separate from those bridge flags.

Separate `plugin:blender-agent-studio:blender-agent-studio` reconnect failed CONNECTION_CLOSED. Treat as a connection failure, not absent capability. Recheck after restart; do not claim fixed beforehand.

### Other production and validation tools

- Three.js/R3F/drei: live scenes and interaction; GSAP: coordinated motion.
- Existing shared UI kit, Lucide, sound/cue layer, free licensed React Bits where appropriate.
- FigCraft/DesignCraft: composition and direction boards.
- PhotoCraft/VectorCraft/EffectCraft: image/alpha prep, vectors and effects.
- SoundCraft: sound preparation; FilmCraft/LightCraft: specialist motion/lighting support after command verification.
- WordCraft/DeckCraft/PdfCraft: documents/evidence; GridCraft/CADCraft if a concrete task needs them.
- All 13 documented Craft executable paths were found; individual features/export modes were not all tested.
- Impeccable and UI/UX Pro Max: context/critique/audit, not substitutes for looking at renders.
- Playwright, browser/REA, Vitest, TypeScript, Vite: visual/interaction, compatibility and build evidence.

### Relevant skills

- Direction/UI: impeccable, ui-ux-pro-max, design, design-system, brand, ui-styling.
- Game/story: game-design, level-design, game-ui-ux, game-feel, gamification-loops, motion-design.
- Blender: blender-core, scene-setup, hardsurface-modeling, sculpting, geometry-nodes, retopology-uv, pbr-materials, lighting-lookdev, texture-baking, rendering, character-rigging, animation, facial-shapekeys, weather-fx, time-of-day, simulation, game-optimization, export-pipelines, asset-qa, workflow-recipes.
- Evidence: craft-video-editing, slides; planning, debugging, TDD, code-review and verification skills.

Choose skills per deliverable; do not invoke everything without a purpose.

### Confirmed existing model files (source material, inspect quality)

- `chart/assets/desert-map-r1/`: camp, tent, oasis, workshop, yard, rider GLBs.
- `auth/journey/assets/island-world-r12/`: beacon, dock, fog, garden, meadow, route, sprout, train GLBs.
- `chart/assets/sea-map-r1/knight.glb`.
- Existing Kit sprite clips, companion faces, quest-r16/story-r12/sea-map-r1/desert-map-r1 images, frost props and four theater scene illustrations.
- Four theater illustrations already contain Kit: not clean background plates behind a second live actor.
- Existing archive registry candidates: desert, kingdom, kit, dao, chest. Registry currently says pending-license/unverified availability; reconcile with Owner-supplied source records instead of treating this metadata as a blanket ban. Do not access protected archive paths without applicable authorization.

### External sources

Owner's supplied/jiro collection first. Poly Haven, Kenney, ambientCG CC0; Quaternius licence per pack; Freesound licence/credit per sound; Sketchfab specific licence and approval. Meshy/Tripo or other paid jobs require proposed purpose and actual cost approval before generation. Asset availability is distinct from technical readiness, provenance and generation spending.

## 6. Ordered execution plan

### A. Reference and asset reconciliation
- [ ] Personally inspect eight world maps/stage sequences and supporting videos by explicit paths.
- [ ] Map all current lessons/mechanics to intended references.
- [ ] Record mismatches, capture gaps and actual scene/fallback causes.
- [ ] Inventory supplied art and chosen UI/motion patterns with concrete technical adaptation needs.
**Output:** eight-world matrix, asset matrix, current-build mismatch list. No broad indexing of exam originals.

### B. Shared art and interaction specification
- [ ] Common materials, character proportions, lighting/camera and UI language.
- [ ] Eight world compositions plus lobby/map/banner/picker views.
- [ ] Named UI/motion-reference adaptations and performance/accessibility behavior.
**Output:** one direction board and execution specification for Owner review; do not re-open already settled eight-world requirement.

### C. Complete World1 vertical slice
- [ ] Cover -> lobby -> 3D map destination -> banner -> picker -> playable stages -> completion.
- [ ] Prove camera containment, actual motion, course switching and loading/failure behavior.
- [ ] Review the complete chain, not an isolated attractive cover.

### D. Worlds2–5
- [ ] Meadow restoration.
- [ ] Cave/torch/spiders/traps.
- [ ] Forest/programming/push.
- [ ] Volcano/Sword/stone monsters.

### E. Worlds6–8
- [ ] Frost/repeat/ice.
- [ ] Castle/key/lock/multiple loops.
- [ ] Dragon/actions/nested patterns/finale.

### F. Remaining platform course art consistency
- [ ] Apply the accepted family to remaining course covers and lobby/map/banner surfaces without erasing their identities.

### G. Final gate
- [ ] TH/EN, light/dark; normal/Lite/reduced motion.
- [ ] 320,375/390,768,1366,1440,1920,2560 and existing TV/project gate matrix.
- [ ] Real clips prove live geometry, animation and interactions, not poster movement.
- [ ] Measure camera framing, asset readiness, resizing, course switching, frame time and memory; zero unexpected console errors.
- [ ] Touch/keyboard focus, no overlaps, 48px targets, text contrast>=4.5:1 and accessible feedback.
- [ ] Typecheck/unit/build plus browser/axe and progress/XP regression checks.
- [ ] Required Old|New deck; each view scored individually against approved target; unresolved findings explicit.
- [ ] Owner gate before proceeding beyond agreed tranche/release scope. No production/student-preview implied.

## 7. Review focus

- Course switching while models load: old async completion must not install the previous course scene.
- Wide, tall and resized viewports: camera fits actual loaded bounds and overlays without clipping or giant empty hero.
- Saved progress from the rejected theater: preserve data, explicitly plan any mapping; never reinterpret old completion silently as eight-world mastery.
- Low-power, WebGL failure and reduced motion: matching intentional fallback and full usable navigation, never fake-ready 3D.
- Rapid input, touch drift, keyboard and cancel: actions occur once; motion never traps input or hides Next.

## 8. Existing work disposition

Rejected current Module3 is not the replacement design. Preserve learner data and existing branch history; no deletions/reset/deploy authorized by this document. Reuse drag/keyboard/sound/a11y infrastructure only when reference-aligned. Treat generic model/cover fallbacks as temporary, not art acceptance. Previous PASS claims do not approve this corrected reference-aligned design.

## Restart handoff — read first

1. Read this file and applicable project rules/active plan.
2. Do NOT resume the rejected Module3 theater task or follow stale peer Phase3 requests.
3. Check `/mcp` after restart: Tripo added but connection/auth still unverified; Blender Agent Studio previously CONNECTION_CLOSED.
4. Stay planning-only until Owner's go. Next task is bounded reference/asset reconciliation, not generating a new model.
5. Keep every checklist item visible; if blocked, record reason rather than skip or mark done.

**Plan saved only. No implementation, asset generation, credits, push or deployment performed for this corrected plan.**
