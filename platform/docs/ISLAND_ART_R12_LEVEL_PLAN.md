# R12 — Authored island worlds and level plan

Status: implementation blueprint, 12 October 2026. Baseline: R11 checkpoint `f7c129ea`; working branch `gpt/island-story-r12`. This document does not claim that new models or scenes have shipped.

The Owner wants detailed, cute, stylized environments throughout the product, with deliberate level design and **no procedural scenery**. Use original artwork and editable, authored Blender models; Meshy may support bounded, approved tasks, but Blender is the approved fallback when credits run out. Existing allowances do not authorize an unlimited new generation budget. Aniimo is a mood reference, not a source of characters, scenery, or copied designs.

## 1. Priorities and ownership

1. Make one convincing **Tumtum garden pilot** using its actual camera and planting contact points. Resolve shape, material, lighting, and action readability before multiplying the style.
2. Build the six guest islands as related but distinct places; carry the same assets into the compact lobby. The R12 module gallery uses separate purpose-made 2D illustrations, not live 3D miniatures.
3. Adapt the authored parts to the actual POSN Meadow, Garden, and Train layouts. These are separate renderers, not automatically fixed by replacing login islands.
4. Rework the Luau walkable world without changing the objects, collision rules, or properties that students program.
5. Capture the final integrated scenes and animation phases using the existing numbered bilingual/device review deck. Course/module illustrations are purpose-made compositions owned by the presentation/art task, not screenshots recycled from these world previews.

GPT owns integration. This bounded helper owns the level/asset plan only. Character remodeling, evolved forms, progression authority, course illustrations, and UI placement have separate owners. No new source meshes, runtime changes, paid calls, or deployment are part of this document change.

## 2. Complete 3D consumer inventory

Paths below are relative to `platform/`.

| Consumer | Active sources/assets | Concrete art gap and required treatment |
| --- | --- | --- |
| Six-stop guest login | `apps/web/src/features/auth/journey/scene.ts`, `stationLife.ts`, `models.ts`; `assets/props-r3/{dock,meadow,garden,train,fog,beacon}.glb` | Angular islands, flat water, five-sided distant mountain cones, and repeated bare channel posts. Replace with authored land, coherent shoreline dressing, distant silhouettes, and a few meaningful harbor markers. Preserve travel and stop anchors. |
| Compact student lobby | `features/student/dock/scene.ts`, `DockHero.tsx` | Dock, boat, friend, and secondary island are a small supporting vignette. Reuse the new identities at this scale; retain the familiar compact page rather than expanding it into a giant world. |
| Module gallery (2D, not a live 3D consumer) | `features/student/chart/IslandChart.tsx`, `storyArt.ts` | Purpose-made module illustrations with all labels outside the artwork. The historical `chart/scene.ts` currently has test imports only; do not wire new 3D assets into this inactive renderer. |
| POSN Meadow | `courses/posn/src/components/scenes/meadow3d.ts`, `SlimeScene.tsx`, `meadowStory.ts` | Coded terrain and scattered decorations surround Wun and variable slimes. Replace scenery while preserving the deliberately separated slime lanes and central face clearance. |
| POSN Garden | `garden3d.ts`, `gardenWorld.ts`, `gardenLayout.ts`, `GardenScene.tsx`, `mok3d.ts` | Long coded island, path, plots, plants, and fog are independent of login garden. Author a long garden/path set around fixed dynamic plot anchors; Mok retains a readable mist-side role. Never reveal the answer through prefilled planting. |
| POSN Train | `train3d.ts`, `trainStation.ts`, `TrainScene.tsx`; `island-assets/{train-engine,train-cart,tao,station-library,station-library-low}.glb` | Current authored vehicles and library parts coexist with coded terrain/platform/fence/sleepers. Replace remaining scenery; keep the detector and ticket/cargo lane visible under all roof angles. |
| Luau lesson renderer | `courses/luau/src/LessonPlayground.tsx`, `components/World.tsx`, `lib/world.ts`; `components/assets/explorer.glb` | Two islands, programmable bridge/gate, upgrades, and several fallback objects remain box-like. Author the workshop, shores, bridge dress, pond, garden, and lookout without changing gameplay meshes or collision/property semantics. The renderer supports free roam, but its current production caller does not enable it. |
| My World and profile avatar (2D, not live 3D consumers) | `apps/web/src/features/student/StudentHome.tsx`, `WorldPlaces.tsx`, `Avatar.tsx` | The current My World page uses SVG avatar artwork and 2D place cards. It does not mount the Luau renderer; no GLB propagation is required here. |

`courses/posn/src/stage/scene.ts` is the semantic lesson model, not an additional 3D renderer. Preserve its data contracts. Old asset folders, portraits, and historical turntables are not proof of an active runtime consumer; trace imports before propagating a replacement.

## 3. Common art and level rules

**Shape language:** soft asymmetry and intentional curves, substantial rounded edges, layered rock shelves, gently bowed timber, broad readable leaves, grouped flowers, and distinct roof silhouettes. Avoid both low-sided cones and indiscriminate subdivision. Detail belongs where the camera can see it: bevels, joinery, vegetation clusters, soil edges, and controlled painted variation.

**Composition:** three layers per place—quiet foreground landing, clear middle activity, and a higher background landmark. Warm cream/sand and honey wood support sea teal; each island adds one restrained accent. The shoreline and path guide the eye to the character's action, not to decorative hoops. Bare posts become only intentionally placed mooring posts or buoys with a visible purpose. Do not add visual gates that imply learning restrictions the product does not have.

**Render quality:** smooth normals where forms are soft; intentional hard edges at joinery; non-overlapping roof geometry; consistent texel density; calm roughness with no accidental scratches; contact shadows that ground actors. Soft warm key light and cool fill must retain face and hand detail. A richer sky/sea is useful only if it preserves silhouettes. Measure shadows on the actual phone tier before expanding them. No noisy reflections or fog that erase the lesson.

**Motion staging:** establish the task, anticipate, perform one legible action, show the result, recover, then celebrate at the real completion event. Keep tools and contact surfaces aligned. Decoration must not cover the hands, planted object, inspected car, or variable tag. A paused or reduced-motion scene still communicates the same state.

**Authored workflow:** build and save editable `.blend` milestones with named parts and authored placement. Existing runtime geometry is the measured blockout; do not generate another landscape/scatter system. Export/packing/verification scripts are acceptable automation of an authored scene. Script-generated hills, trees, islands, or random prop placement are not this rework.

## 4. Garden pilot: exact layout and production brief

This first pilot is the guest Tumtum garden, with a separate adaptation for the long POSN garden. Coordinates below are local **Three.js Y-up** coordinates, not Blender's Z-up coordinates.

### Fixed activity contract

- Tumtum's current home is approximately `(-0.7, 0.27, 1.7)`.
- Seed contacts are `x = count === 1 ? 0 : -1.2 + (index % count) * 2.4 / (count - 1)`, `y = 0.45 + row * 0.09`, `z = 0.95 - row * 1.2`, where `row = floor(index / count)`.
- The actor stands at the contact plus `(0.25, *, -0.65)`, with actor Y `0.27`. Keep the approach and arm sweep clear for every supported count, not just the first seed.
- Current three beds are about `3.94` wide and `0.75` deep; outside rails about `4.14` wide. Preserve the soil contact heights unless runtime contacts and all affected animation checks are changed together.
- Preserve R11's full `2.4 s` planting stroke and recovery/celebration sequence. Longer planting is not sufficient if hands float above the soil.

### Authored plan

Create a rounded crescent shoreline around the three beds, with a low foreground landing and a gently raised back grove. The garden reads as a cared-for little place, not a rectangle resting on a disc.

```text
                    BACK / farther from opening camera
          rounded grove     low compost nook     rounded grove
                [ rear bed — dynamic planting only ]
   potting      [ middle bed — dynamic planting only ]   water/tool
   bench        [ front bed — dynamic planting only ]    station
                       clear Tumtum approach
               curved pale stepping-stone arrival
          low flowers / shoreline rocks / small landing
                    FRONT / opening camera
```

The left bench stays outside the work corridor near `x=-2.8`; the right watering station near `x=2.8`. Taller trees sit behind the beds, not between the camera and Tumtum. Keep foreground props lower than the actor's knees from the opening camera. Flowers frame the edges in a few hand-composed clusters. No static sprouts occupy dynamic seed positions or imply the correct loop count. Use empty soil furrows and tools to tell the story.

**Focal point:** Tumtum and the current seed. **Golden path:** landing → tools/empty beds → current planting → return to the friendly resting spot. **Pacing:** calm arrival → one understandable action → visible planted result → short happy recovery. This is a demonstration, not a new puzzle or forced login step.

### Required pilot views

1. Opening three-quarter: whole garden identity, face, first bed, and landing; no roof/tree/label occlusion.
2. Actual action camera: first, middle, and rear contact; hands, seed, and soil readable through the full stroke.
3. Completion: planted result and face both visible, enough headroom for celebration.
4. Packed GLB front/side/opposite/top inspection plus the actual low runtime angle. Check shoreline thickness, hidden intersections, UV quality, normals, and cast shadows.

Pilot acceptance is a visible improvement at the actual delivered size, not a beautiful Blender-only render. Preserve the old source and before images. Final UI/browser evidence follows integration; do not bake final sign-in plates while models or lighting are still changing.

## 5. Six island layouts and shots

| Island | Distinct place, route, and activity | Layout / camera intent |
| --- | --- | --- |
| Arrival dock | Sheltered rope-and-timber harbor. Boat arrival → small landing → welcoming path. A place to orient, not a gate. | Open water foreground, low dock middle, curved trees/rocks behind. Three-quarter establishing view keeps mooring ropes out of the boat route. Login action remains immediately available. |
| Wun's meadow | Longan orchard clearing. Wun helps organize/count the learner's visible items. Arrival stones lead toward the central clearing; fruit/tool details establish purpose without inventing a new task. | Split foliage at left/right; clear central Wun silhouette and horizontal slime lanes. Activity shot reads every variable tag; no oversized fruit between Wun and the camera. |
| Tumtum's garden | Cozy terraced growing place. Empty soil, seeds, and a practical potting bench make the planting action understandable. | Pilot above. Background height frames the actor; three beds remain legible and dynamic. |
| Captain Tao's station | Rounded roof, crafted platform, sign/signal, and inspection forecourt. Approach → check each car → signal → forward departure. | Set building and canopy behind the check line; camera sees Tao, the current ticket/car, and signal together. Train exits along the existing direction without disappearing into scenery. |
| Mok's mist cove | A softly enclosed cove with rounded rocks, damp foliage, and a small lantern route. Near marker → emerging task → clear result; uncertainty belongs in the distance, not over the active object. | Keep a clean opening for Mok (Thai name `หมอก`). Foreground contrasts gently with distant fog layers. No glowing ring through the character; no revealed destination that gives away a lesson answer. |
| Home beacon | A welcoming lookout and landing, with a distinctive small beacon silhouette. Shore → warm path → home light. Arrival feels settled rather than like another test. | Broad clear landing, off-center beacon, low seating/flowers. Closing shot can hold quietly. Do not imply login, course access, or rewards require finishing the tour. |

Guest stop fractions remain `[.07, .23, .44, .69, .82, .97]` on the existing rail. Island roots remain at each rail point plus alternating X `±7.5`, Z `-1`. Author around those roots first; do not silently move camera/boat mechanics to rescue poorly framed art.

## 6. Ten coherent environment asset briefs

These are **design packages**, not ten guaranteed Meshy generations. A package may contain several named Blender objects or exports. Existing original art, corrected R11 roofs, vehicles, and source provenance remain available for reuse. Character meshes/evolved forms are outside this environment inventory.

| # | Package / new authored work | Reuse and required consumers |
| --- | --- | --- |
| 1 | **Arrival harbor:** curved shore, rounded rock ledges, crafted dock/rope/mooring set, little arrival path. | Retain boat identity and route. Guest dock and compact lobby; module illustrations remain independent. |
| 2 | **Longan orchard:** unique rounded island, sculpted orchard clusters, low fruit baskets and path edging, empty central clearing. | Retain Wun and separated slime layout. Guest meadow and POSN Meadow parts; module illustrations remain independent. |
| 3 | **Moon garden:** pilot land, three authored soil beds with softened joinery, bench/tool/watering vignette, low flower edges. | Preserve seed anchors and current Tumtum identity. Guest garden and lobby; components adapted to POSN's longer layout, not stretched. |
| 4 | **Rail harbor:** detailed station facade/canopy, coherent platform/track/fence modules, detector/signal and waiting garden. | Retain repaired roof logic, existing engine/cart and Tao. Guest train and dimensioned POSN station; named parts `station-building`, `canopy`, `detector`, `plants`, `signal` remain compatible. |
| 5 | **Mist cove:** gently sculpted cove/rocks, layered low vegetation, lantern markers and mist-side resting place. | Retain Mok identity and atmospheric story. Guest fog; compatible side vignette in POSN Garden without crowding plots. |
| 6 | **Home beacon:** original rounded lighthouse/lookout, warm-window details, curved shore path and restful arrival nook. | Reuse recognizable beacon identity where appropriate. Guest finale, relevant overview miniature. |
| 7 | **Coastal detail kit:** a small authored set of rounded trees, leaves, stones, flower tufts, sea grass, rope posts and useful buoys. | Hand-place sparingly across six islands and lesson environments. Shared materials/atlases keep detail affordable; no random scattering. |
| 8 | **Distant archipelago:** layered rounded mountain/islet silhouettes, subtle cloud forms and shore/water treatment. | Replace cone mountains and bare-post horizon. Guest journey first; adapt only where lobby/lesson camera needs a horizon. Never copy a whole background into every course. |
| 9 | **Lesson activity kit:** readable empty plot, learner-triggered seed/sprout, crate, tag support, lantern and inspection accents. | Reuse existing interaction pivots and labels. POSN Garden/Meadow/Train; contact origins documented. Dynamic instances reflect learner data, not authored answer counts. |
| 10 | **Luau bridge workshop:** authored left/right islands, safe workyard, bridge/gate dress, optional garden, pond, and lookout. | Preserve programmable objects/collision bounds and existing explorer. Components accommodate the current upgrades, without adding shortcuts across missing platforms. |

Each package needs an editable source, named export collection, coordinate/pivot sheet, material map, packed GLB, measured bounds/triangles/draws/texture memory, and provenance. If paid generation produces one fused object that cannot respect activity clearance, repair/retopologize in Blender or author the missing parts locally; do not deform gameplay to fit it.

## 7. Adapting the worlds without changing the lessons

### POSN Meadow

Wun stays near `z=-1.6`. Slime lanes use `x=lane*1.6`, with a central gap, and two existing depth offsets (`0.85` / `1.45` from that Z). Maintain this clear strip across pose changes. Fruit clusters and trees belong behind/alongside it. Tags continue to show the learner's variable data; decorative text is not a substitute. Current data/count limits and the existing flat-scene fallback remain intact.

### POSN Garden

This is an elongated authored environment around a **fixed sixteen-step path**, not a stretched miniature garden. `plotSpot(k)` uses `x=1.6*sin(k*.62)`, `z=-k*1.7`; preserve its heading and dynamic row grouping. The current base spans approximately 20 by 38 world units around `(0,-.3,-9)`. Treat these as measured layout constraints, not permission to generate the terrain procedurally.

Create a hand-shaped winding garden with authored perimeter banks and quiet rest pockets. Keep the central activity field half-width `3.1` clear, using the exact runtime plot anchors as Blender guides. Only written/committed/next rows are exposed; never dress the scene with the correct number of future plots. Stakes remain readable with their current minimum hit size and focus dwell. Camera aim stays near `(spot.x*.6,0,spot.z-1.4)` with the shared offset `(0,2.9,6.3)`. Place higher foliage outside this moving camera corridor. Mok's side location and fog must not block a reachable plot or reveal the hidden future.

**Authored lesson integration, under review:** `GardenModelUrls.environment` in `garden3d.ts` accepts a renderer-aware GLB URL. `GardenScene.tsx` now references the separate `garden-assets/environment-r12.glb` delivery; actual lesson/device review is required before acceptance. With no URL, the current world remains active. A configured missing or incompatible asset fails into the existing flat-scene fallback; it is not silently substituted with the old scenery.

Export a static Y-up scene in world coordinates with these unique nodes:

- `garden-environment`: the authored environment root. Preserve exported transforms; the adapter never normalizes, recentres or stretches the asset.
- `garden-ground`: the land mesh/group, excluding distant water/sky. Runtime checks a finite nonempty bounding box covering at least X `[-4.7,4.7]`, Z `[-27.2,5.1]`; the intended overall land is approximately X `[-10,10]`, Z `[-28,10]`, with its planted working surface near Y `0`. Bounds are an early wrong-asset check, not a substitute for examining actual surface coverage and camera clearance.
- `garden-lantern-00` through `garden-lantern-07`: eight lamp-light mesh/groups, ordered near to far. Put their origins at the glow centres so the existing finale can pulse each light without scaling a whole post. Preserve each lamp's rest scale; emissive materials brighten during the staggered finale. Keep these outside optional detail.
- `garden-rich` (optional): nonessential distant/extra decoration hidden on initial Low or a later downgrade. Do not put ground, the path, required lamps or activity contacts inside it.
- `garden-idle` (optional animation clip): authored ambient motion advanced only by the shared stage's idle callback. Do not animate the ground, required lamp scale or lesson actors in this clip.

The GLB must include its visible shoreline/horizon dressing; the authored branch does not invoke `buildDusk` or generate terrain. It retains the current fog/background and three dusk lights in code, preserves authored materials, and clones material/animation state while the model cache owns geometry/textures. Garden lifecycle remains `idle`, `lower`, `celebrate`, `dispose`. Dynamic learner plots, seeds, sprouts, signs and grouping still use the existing lesson renderer and need their own authored prop replacement before claiming the full no-procedural-art request complete.

### POSN Train

The inspection is the level's center. Keep the detector at `(0,-.62)` in X/Z, width `2.1`; protect the current clearance volume X `[-1,1.85]`, Z `[-2.45,-.7]`, Y `[.08,1.75]`. Building reference: X/Z `(2.9,-3.7)`, width `4.2`; canopy `(7.3,-1.75)`, width `3.9`; signal `(-7.4,-1)`, width `.55`. Car spacing remains `1.46` (`1.2` car + `.26` gap) along track Z `0`.

Place authored platform details behind the working lane. Use a wide establishing shot, current-car/Tao check shot, then a departure hold that makes movement clear. Preserve learner-entered cargo, ticket/check order and verdict colors; art does not choose success. Guest Train remains a separately staged compact scene using the same crafted parts, not a distorted full lesson island.

### Luau: a real walkable level

Keep islands centered at X `±9`, current walking bounds `abs(x±9)<=2.8` and `abs(z)<=3`, with the bridge corridor `abs(x)<=6.4`, `abs(z)<=1.2`. `Platform` and `Platform2` stay centered at X `±2.7`, dimensions `(5.1,.65,3.25)`; Gate remains at `(6.8,1.15,0)` with dimensions `(.5,3.2,4.6)`. Preserve object IDs and programmed properties including visibility and `CanCollide`. Art can dress these objects but cannot create an invisible second bridge when a student removes one.

Golden path: safe workyard → inspect/change the named platforms → cross the repaired route → gate → home. Tools point toward the learning objects without covering them. Place larger trees behind the workyard. Retain the authored explorer and readable movement clearance.

Existing upgrades remain garden `100 XP`, pond `200 XP`, lookout `400 XP`. Garden is around `(0,-.15,-8)`, its access corridor remains behind the lesson bridge; pond near `(-10.4,.25,-1.5)`; lookout near X/Z `(10.5,-2)`. No new path may bypass a missing lesson platform. Preserve home/reset, camera orbit limits, and walking bounds. Measure geometry from home camera `(19,20,26)` and avatar eye/action angles before dressing the edges.

## 8. Budgets, quality tiers, and evidence

Use current contracts as starting constraints: low scene `60k` triangles / `60` draws, medium `120k` / `90`; total model + decoder reserve `3.5 MiB`; GPU texture budget `24 MiB`. Existing six R11 island deliveries total about `397,084 B`, under the `450,000 B` prop target. Existing per-island targets are Train under `7k` triangles, others under `11k`, with two primitives; station library has five named parts. Detailed authored models may justify a measured redistribution, but do not silently raise global limits. Report the actual bottleneck, proposed cost, and visual benefit before changing a budget.

Reduce small secondary details on lower tiers, not a character's identity or the objects necessary to understand the action. Use packed atlases, shared materials and intentional LOD exports. Keep model/source/portrait/sign-in hashes aligned. Replace final stills only after all accepted models, materials and lighting are stable. An authored fallback image is preferable to presenting unrelated placeholder geometry as the final artwork.

Verification sequence:

1. Inspect the pilot's actual packed GLB from four angles and through existing action contacts; compare with the preserved baseline.
2. Check authored model bounds, named nodes, mesh/material counts, textures and provenance against every consumer; run affected unit tests/typecheck/build.
3. Check each gameplay contract above: lanes, planted contacts, no future-row leakage, train clearance, Luau missing-platform and gate behavior. Preserve scoring, unlocks and XP authority.
4. After integration, use the established numbered review deck with EN/TH PC/tablet/phone images and real-time idle → action → recovery → completion/replay video. Include pause, reduced motion and tier fallback. Mark mock fixtures and evidence limitations explicitly.
5. Bake matching sign-in/portrait/supporting miniatures from stable assets; course/module illustrations remain independently composed for their specific content. Recheck the final served build fingerprint before handoff.

This plan has no new runtime/browser acceptance claim. Shared database, release, merge, hosted deployment, and paid-upload approvals remain separate from this local authored-art work.

## Garden integration correction - 13 October

The original 16-step terrain contract is a physical viewing section, not a cap on learner work. A full pipeline check (`parseWorksheet` to `paperRows` to `sceneModel` and actual scene routing) found that POSN 2567 practice Q8 permits 89 learner rows plus the existing next-row marker. The earlier diagnostic claim of 100 learner rows in Q1 was incorrect: it counted computed program iterations; Q1's worksheet is capped at 12 total rows.

The renderer now shows a 16-slot section around the logically focused, committed or replayed row. It preserves every stored row, global row ID, X coordinate, path heading and learner-written bed key, translating Z within the authored terrain. An idle focus still waits the existing 250 ms dwell. Field, camera, characters, fog and DOM projections switch together; replay and commit activate their target section before their action. No answers, progression, scoring or worksheet limits change. The union of sections contains exactly the original open rows, with no authored future plots. Continued groups retain their original label. Finale lanterns represent visible grown plots and share an instance batch.

Native landscape source is committed in `a0eeb7a0`. The new activity library keeps geometry and vertex colors in editable Blender source; it adds no texture memory. Geometry, camera bounds and actual classroom flow must be measured against the combined live scene, not only the isolated Blender render. The one-English-desktop `first-look` deck is diagnostic and still contains old activity props; do not use it as final art evidence.

## Lesson Garden checkpoint, 13 October

`dd3ecdb3` activates the separate long Garden and nine authored activity templates. Editable Blender sources and packed deliveries are retained. The final soil palette is lighter under the actual lesson lighting; the 44px plot hit target has a rounded selection cue. A browser finding was repaired before this checkpoint: earlier worksheet sections now derive their clickable labels, current-row marker and keyboard order from the same projected global row IDs as the renderer, rather than the flat fallback's trailing rows. Rapid replay retains at most two six-particle puff batches and disposes replaced batches.

51 affected unit tests, typecheck and production build pass. The numbered final review passed 12 mocked browser cases in EN/TH on PC, tablet and phone: planting/recovery/response/replay plus rows16/17/32/33/89/back-to1. It contains66 verified viewport pictures and six real-time videos, with all-role synthetic account cards checked at three widths. An independent visual check then found a projected number behind the translucent phone HUD. Source `c1d67fff` excludes projected plot/stake controls from the measured, wrapped HUD area. A regression assertion reproduces the old failure and passes on the fix. The final 12-case recapture and independent inspection of all 66 frames passed. Current source/build fingerprint: `32d01c2f6c6809ab0a9505b7bb6e0c57760651dcc8277f9c72b393727081e89d`.

Evidence in the canonical checkout: `review/2026-10-13_posn-garden-r12/verified/index.html`, `motion.html`, `accounts.html`, `verification.json`. Reproduce with `playwright.garden-r12.config.ts` and `scripts/review/verify-garden-r12.mjs`. Earlier first-look packs and the former `final` pack are preserved and superseded for this lesson environment; the latter retains the documented phone HUD defect. `verified/finish-review.json` records the scoped visual acceptance. The late-row saved worksheet is intentionally incorrect synthetic input, not an answer or an award.

Local preview: `http://127.0.0.1:5231/login`. LOCAL SYNTHETIC password for all roles: `LocalDemo!2026`. Student / Sign in now / `demo.student.ready` inspects the lesson Garden; adult choice / `demo.parent.a@example.test` (family), `demo.teacher.a@example.test` (studio/calendar), `demo.admin.a@example.test` (operations). Actual authentication, other-role flows, persistence, RLS, physical devices and hosted behavior remain unverified. This checkpoint does not finish the other authored worlds or evolved 3D characters.
