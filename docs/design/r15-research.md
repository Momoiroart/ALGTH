# R15: quest board and inhabited islands

Research/art-direction brief, 13 October 2026. Original product work, not a clone. No browser, GPU, paid generation, implementation or performance acceptance in this research task.

## Evidence and limits

| Source | Observation | Transfer to our design (inference) |
| --- | --- | --- |
| [Sea of Thieves Season Five](https://www.seaofthieves.com/release-notes/2.4.0) | Official search result describes claiming treasure maps from a Quest Board. Full page fetch failed; no detailed visual measurements claimed. | A course can be a tangible invitation with a clear destination and purpose; borrow the interaction metaphor, not artwork. |
| [Animal Crossing island activities](https://animalcrossing.nintendo.com/new-horizons/explore/) | Official search result describes gardening, fishing, fruit and residents. Full page fetch failed. | Repeated purposeful chores make an island feel inhabited. Each learning character needs an activity with a visible result, not generic bobbing. |
| [Three.js color management](https://threejs.org/manual/pages/color-management.html) | Colour textures use sRGB, non-colour maps do not. Incorrect conversions can alter the entire image; changing light intensity does not solve this. | Diagnose the exported asset and colour pipeline before adding brightness. |
| [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) | Physically based metallic/roughness material; documentation recommends an environment map for best results. | Give materials a coherent reflection/illumination environment, then tune directional key and fill. |
| [Public player thread](https://www.seaofthieves.com/community/forums/topic/151430/how-do-quest-board-and-voyages-work/5) | Five-post thread. Original author asks what the board contains and how persistence works; another player says “it's often better to know what you're going to get”. | State course identity, learning purpose, progress and destination plainly on each paper. Mystery must not hide what a click does. |

Entrepreneur evidence is deliberately thin: one public thread, not a representative review survey. No market demand or popularity claim. The direct Owner feedback is the stronger product requirement. No third-party images, models, source, private APIs or copy are transferred.

## Recon: the slice we are building

| ID | Surface | Job | Critical states |
| --- | --- | --- | --- |
| S01 | Course quest board | Pick a known learning adventure | Available, continuing, completed, no courses, keyboard focus |
| S02 | Module archipelago | Explore living islands and choose a destination | Overview, dragging, focused destination, loading, unavailable WebGL, reduced motion |
| S03 | Close island introduction | Meet the relevant guide and understand the mission | Arrival, active chore, paused, continue lesson, return to overview |
| S04 | Existing lesson journey | Choose the next lesson | Completed/current/open/locked, long Thai labels |

F01: course paper → module dock/sign → close island with mission → existing lesson route. F02: close island → overview retaining selected destination and orientation. F03: direct URL/refresh enters its existing selected module without a forced cinematic. Course, module, lesson and progress remain the canonical existing entities; scene selection and camera pose are presentation state only.

## Art direction: a little harbour of purposeful work

**Course papers.** An authored noticeboard frame, warm paper with a folded corner, a restrained wax seal and a course-specific emblem. Keep readable upright type even if the paper has slight rotation. Show course title, one concrete mission, module/lesson count and honest progress. Hover/focus lifts the paper a few pixels; activation opens its archipelago. Avoid another pair of enormous polished illustration tiles. Paper grain remains subtle behind text. Use existing brand tokens and verified contrast, not a new parallel palette.

**Module world.** Make the sea/archipelago the primary viewport. Compose islands on a gentle depth arc, with silhouettes and landmarks distinct even at overview scale. The destination button belongs near an authored dock, lantern sign or arrival stone. It should be a real accessible DOM control projected into the scene, rather than tiny mesh-only text. Reserve safe margins so labels do not cover characters, roofs or the island centre. Keep a compact accessible destination strip as an equivalent route, not a second dashboard of details.

**Navigation.** Pointer drag orbits a bounded, useful range with damping; drag threshold suppresses accidental destination clicks. Do not let the camera go below sea level or behind empty sets. Wheel behaviour must not trap page scrolling; offer explicit zoom controls and reset-view. Touch can select every destination without learning gestures. Selection moves towards that actual island rather than cross-fading to an unrelated static image. Interrupted navigation starts from the current camera position. Reduced motion snaps directly. Functional arrival should settle around 450 ms, with no mandatory wait to continue.

**Selected module.** Use the live close island as the introduction's dominant visual, showing the actual lesson guide at readable size and work happening around them. A narrow mission panel alongside or below it names the task and next lesson. Retain the current polished journey below. Do not put a full-width opaque illustration over the 3D scene or invent extra access gates.

## Authored island action beats

| Island/guide | Environmental story | Action with consequence |
| --- | --- | --- |
| Meadow / Wun | Fruit tree, sorting work spot, partly filled baskets, worn connecting path | Look at fruit → reach → place one in the basket → inspect the count → breathe. Space props so hands and basket are visible. |
| Garden / Tumtum | Prepared rows, seed tray, watering spot, seedlings at different stages | Turn towards next cell → plant → settle the soil → inspect sprout → small satisfied reaction → rest. Celebrate only after a complete meaningful unit. |
| Train / Tao | Arrival track, checkpoint, timetable desk, outgoing direction | Train approaches → stops at check point → Tao checks a car → signal changes → train departs forward. No unexplained disappearance in front of the viewer. |
| Fog / Mok | Lantern workbench, clear stepping stones, mist surrounding the task area | Attend lantern → light strengthens → nearby route becomes visible → observe → rest. Keep the Thai name หมอก. |

These are authored beat specifications, not a claim the available clips contain all these actions. Use genuine existing clips where they fit. Never fake tool contact by merely sliding a whole character. Only ship newly authored animation when joints, prop contact and the loop have been inspected. Ambient movement should be phase-offset and slower than the primary action; pause freezes all scene activity.

## Rendering: why a browser can look worse than Blender

The browser is capable of detailed stylized rendering. Blender's view may include environment illumination, colour transforms, ambient occlusion and shadows which are not automatically part of a GLB export. This is a pipeline comparison problem, not proof that the web cannot render the art.

Investigate in this order:

1. Compare the exact exported GLB, same camera, neutral material inspection. Look for broken normals, coincident surfaces, UV seams and baked marks. A scratch that remains under neutral illumination is likely asset-side; this is a hypothesis until reproduced.
2. Verify base-colour/emissive colour space, roughness/normal/AO data maps, renderer output conversion and any postprocessing conversion. Avoid duplicate conversion and global material replacement that discards authored maps.
3. Match a shared art-directed environment, key direction and exposure. Preserve shadow shape rather than filling everything equally. Give wood, metal, foliage, cloth and skin distinct restrained roughness responses; not every surface should shine.
4. Ground props and feet with authored/baked contact or a bounded shadow solution. Inspect roof joins and geometry before hiding defects with bloom. Keep distant background lower contrast than active island.
5. Add sparse authored secondary detail where the camera actually visits: shaped path edges, deliberate plant clusters, joinery, handles, baskets, lantern fixtures. Detail should explain use, not random scatter or runtime procedural generation.
6. Check pixel ratio, texture filtering/mips, compression and image resolution at intended camera distance. More polygons alone will not fix pale colour or missing material information.

Existing transfer, triangle and quality-tier budgets remain constraints until explicitly changed. Allocate the closest island the most detail; preserve an accessible still/list fallback. No new paid generation is implied.

## Proportional Replica stages and acceptance matrix

Recon, limited entrepreneur sample and original design above are complete. Architecture: retain React/Three.js, shared authored assets and existing route/progress contracts; no new schema, engine or service. Build belongs to the implementation owners. Diff below compares requested behaviours rather than copyrighted pixel parity. Tests are a handoff plan, **not run**.

| Must-have | Baseline from Owner evidence | Acceptance check |
| --- | --- | --- |
| Quest-paper course choice | Large illustration cards do not meet direction | Clearly reads as a board of selectable invitations; course identity/progress readable in EN/TH and keyboard use |
| Lived-in archipelago | Empty/static presentation rejected | Each visible guide performs a recognizable lore action; its result is visible without text explanation |
| Mouse exploration | Requested | Drag is smooth and bounded; no accidental click after drag; reset/keyboard/touch equivalents work |
| In-world destinations | Requested | Dock/sign anchors remain readable, reachable and do not cover island subjects at all supported sizes |
| Live selected introduction | Static hero shown in feedback | Selected island and correct guide visible, story adjacent, next lesson preserved |
| Material/light improvement | Pale/scratched appearance rejected | Same-camera asset/browser comparison identifies and fixes causes; no blown faces, crushed guide silhouette or visible open joins |
| Safe navigation | Existing learning contracts | Back/refresh/direct route, locked lessons, rapid switching and unavailable WebGL remain usable |

Capture overview, mid-action and selected-island views on desktop/tablet/phone in Thai/English. Verify motion separately from screenshots: chore contact, idle transition, interruption, pause and reduced motion. Reuse the canonical numbered review deck; no claim of independent QA, performance or physical-device acceptance from this research brief.
