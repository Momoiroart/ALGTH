# Authored journey route contract — 13 October 2026

Status: qualified native source cc01c4db is wired into the CPU-tested runtime candidate; production build and browser composition review remain pending. Props owns the native source; GPT owns integration. This replaces the distant solid cones and bare channel posts. It does not accept the complete world or alter the rail, lessons, camera, pause or reduced-motion behavior.

## Current scene inventory

Source: `apps/web/src/features/auth/journey/scene.ts`.

| Piece | Current geometry/placement | Treatment |
| --- | --- | --- |
| Sea | Two-triangle 400×500 plane, centre `(0,-.12,-80)`, horizontal; standard material `#6a91b5`, metalness .2, roughness .5 | Keep this quiet surface and its ripple intersection plane. No new water shader, waves or postprocessing. |
| Distant coast | Ten instanced five-sided cones, 100 triangles/one call. For `i=0..9`, centre `((i%2?-1:1)*(38+i%3*5),5,-i*19)`; scale `(12+i%3*4,13+i%4*4,12)` | Replace with ten hand-shaped, fixed coastal silhouettes, baked into one mesh. No runtime cone creation or stretch-to-fit. |
| Channel posts | 64 boxes, 768 triangles/one call; sample `path.getPoint(i/63)`, offset X ±3.4. Height 1.2–1.6, width .13 | Replace with one authored buoy template, instanced 32 times along the same rail. Count/density is a cosmetic change, not a new navigation path. |
| Moon | 168-triangle emissive sphere at `(-21,29,-145)`, radius5; small final-stop pulse | Retain existing celestial effect and pause gating. Not part of this coast/post replacement. |
| Seven navigation hoops | Radius4.6 torus with three asymmetric tabs, 316 triangles each/one call each. Progress `.51+i*.016`, height3.6, tangent-facing | Retain existing route feedback, visibility `.45<p<.76`, sheet hiding and ≤75°/s spin clamp. No art change to hoop clearance. |
| Other route/effects | 528-triangle sky, lantern sphere, stop contact circles, three possible48-triangle pointer ripples, beacon ring/met lights, local Mok mist | Retain and count in the existing combined route reserve. |

The path remains the existing Catmull–Rom points `(0,0,8),(0,0,-8),(-6,0,-25),(5,0,-43),(0,0,-61),(0,0,-81),(-5,0,-103),(4,0,-123),(0,0,-143)`, tension .5. Island placement, stop progress and camera targets remain code-owned.

## Smallest native delivery

Deliver editable `route-authored.blend`, preserved delivery source, `route-packed.glb`, pack report, bounds/count/hash manifest and packed-view images under the established art/review folders. Runtime destination, after qualification: `journey/assets/island-world-r12/route.glb`.

GLB coordinates are Three.js Y-up, metres, identity scene/root transforms. Exactly two named mesh branches, each with one primitive and one opaque standard material; bake child transforms into vertices:

* `route-coast`: one mesh containing ten separate, closed, asymmetric coastal profiles near the existing distant-cone centres. Shape each silhouette individually: broken ridge/shoulder, broad base, varied height; avoid ten identical pyramids. Keep geometry outside the navigable/portrait foreground and within the current distant lateral bands. Maximum540 triangles total. Use vertex colour for restrained slate/teal value variation, no texture or hidden backside overdraw. All ten must remain present at Low.
* `route-buoy`: one closed, hand-shaped22-triangle maximum marker, origin at water contact, bounds X/Z within±.18, Y0.. .8. A broad floating base and tapered top should read as a buoy rather than an upright stick. Use face/vertex colours for body, warm cap and waterline; no separate lantern, emissive light source, rope, pole, animation, skin, atlas or transparency. One reusable mesh;32 instances maximum. World height .4125–.6, maximum diameter .36.

Buoy instances use `path.getPoint(i/31)` and alternating X±3.4. Preserve the island-apron amount `smooth((nearestTargetXZDistance-7)/2)` and camera-near amount `smooth((distanceToCamera-2.5)/3)`. Multiply the complete buoy scale by their product, place its pivot at waterY−.12, and hide the instanced mesh during a sheet. No bobbing or separate clock. These controls remain in the existing frame update; the asset contains geometry only. The wider buoy needs a full projected-bound clearance test, not the current post-centre-only assumption.

## Hard budgets and residency

Do not increase `ROUTE_TRIANGLE_RESERVE = 4500`. Existing `scene.test.ts` measures4106 at Train including three possible ripples. Removing cones/posts frees868, leaving3238 for unchanged effects. Qualified delivery is `3238 + 540 + 32*22 = 4482`, leaving18 within the reserve. Coast+buoys retain two calls total. The conservative Train Low total supplied by the integration budget is59977 with the4500 reserve; it must stay below60000/60calls, Medium below120000/90calls. These are ceilings, not permission to consume unverified headroom in other assets.

Route GLB has zero textures, target≤50KiB packed, and no increase to24MiB resident texture /32MiB decoded /2MiB compressed batch caps. CPU transfer accounting at activation: full tour4831044B (411836B spare below5MiB), initial1894806B (726634B spare below2.5MiB), boat+traveller+route core340320B. This includes the existing decoder/JS reserve and delivered fallback/map/sign-in images; it is not an observed network measurement. These numbers will change with other concurrent assets; remeasure exact delivery. No new raster is needed for this distant decoration.

Load route once as a third **core** model through the existing serial decoder, before the first stop becomes ready. It remains resident with boat/traveller across stop changes, is counted in every residency check, and is disposed once on journey unmount. Do not add route to each stop, a new cache, parallel parser, request loop or loader. A failed core route follows the existing scene fallback; the immediate sign-in shell remains usable. A late parsed route is disposed by the current core cancellation path and never mounted after unmount.

The asset manager owns source geometry/materials. Mounted coast objects and the buoy InstancedMesh may share those resources. Scene cleanup detaches them and disposes the instance buffer; `disposeModels` releases source geometry/materials once. Do not also register shared GLB resources in scene.ts's procedural ownership sets. Add no outline to route meshes.

## Exact implementation/test touchpoints after native qualification

1. `models.ts`: add `route` to `MODEL_NAMES` and `MODEL_FILES` (`island-world-r12/route.glb`); existing glob already covers it. `JourneyModels` derives the new key. Selective lobby loads remain unchanged.
2. `assetManager.ts`: extend `CoreModels` to boat/traveller/route and the core read list accordingly. Keep `STOP_MODELS`, cancellation, retry, serial decode and limits unchanged. Common-model budget checks already iterate all values.
3. `scene.ts`: validate unique identity coast/buoy nodes, clone/mount the coast and create32 buoy instances when core resolves; remove cone/box-post construction. Preserve sea, lights, moon, hoops, rail, camera and event lifecycle. Reuse the existing near-camera/apron update; cleanup before asset-manager disposal. No new frame loop or cache abstraction.
4. `assetManager.test.ts`: update explicit core lists and assert route survives stop release, contributes to decoded residency, and disposes on normal/late/rejected core paths. `scene.test.ts` fixtures must supply the named route nodes, not a generic box.
5. `scene.test.ts`: count **actual decoded route geometry** plus all retained procedural effects through all six stops, in transit, with sheets and three ripples; preserve4500 rather than raising its value. Keep pause/reduced-motion tests. Replace post-height assumptions with transformed buoy bounds/rays at desktop/tablet/phone cameras, checking faces and captions remain clear and some distant markers remain visible.
6. `scripts/art/characters-r2/assets.test.mjs`: full-tour inventory automatically includes route; explicitly include it in initial/core transfer and each stop's texture/decoded accounting. Keep the island+4500 budget proof separate to avoid counting route twice. Add exact source/runtime hash parity, node hierarchy, no-texture, mesh/instance cost and bounds checks for the packed route.
7. Native proof: inspect the exact packed silhouettes in both travel directions and six existing stop cameras, especially phone Meadow/Mok faces and Train. Then root runs the established numbered EN/TH PC/tablet/phone browser deck, pause/reduced-motion and final draw/triangle checks. Native screenshots alone do not qualify runtime composition.

No browser or all-world acceptance follows from this contract. Runtime copy is byte-exact with qualified `art/island-world-r12/route-packed.glb`: 10468B, SHA256 `cec4744dab349de80555b321dddf25ce3b171101ebb22de3f9103b4547c867a7`. It contains two identity meshes, two opaque materials, no textures; the buoy is .6m high before the existing uniform .6875/ .84375/1 scaling. Source/native views omit foreground actors and runtime fog; root must inspect the actual combined scene.
