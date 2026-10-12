# Login visual blockers: reproduction and review ledger

R12 loading/budget update: [JOURNEY_STAGING_R12.md](JOURNEY_STAGING_R12.md) supersedes the historical all-model loading, retained decoded-cache and 3.5 MiB transfer claims below. The authored garden pilot uses staged per-stop loading with explicit 2.5 MiB initial / 5 MiB complete-tour checks; GPU and triangle caps remain unchanged. Browser acceptance is pending.

Owner rejected the release candidate's login on 12 October. Relief withdrew approval at 08:53. This branch starts at traveller `649baf92`, which includes release fixes `7d372612`. No release or visual acceptance is claimed by builder checks.

## Reproduction and mechanism

Relief's actual Edge/GPU screenshot `review/2026-10-12_login-blockers/longan-fhd.png` shows empty character shadows, a huge yellow ball above the boat, and a dark band across the sky, despite successful GLB requests.

1. **Missing friends:** the actual compressed GLBs passed isolated decode/pose tests, but those tests did not clone and assemble them as the scene does. A new test loads all shipped assets, calls `dressStations`, animates them and measures their world-space geometry. Before the fix, Wun's cloned bounds measured only **0.000147 m** tall; `fitHeight` used its minimum 0.001 divisor and set scale to **2050**. Once the skeleton updated, Wun measured over **3258 m** tall. Camera/texture/network tweaks cannot fix this. Refreshing world matrices alone did not fix the cached box. Updating the complete cloned hierarchy, then recomputing skinned bounding boxes and spheres before fitting, restores the intended height. The regression also checks the three slimes, traveller, all four friends and Low/Medium triangle budgets. This shared helper also serves the lobby and chart.
2. **Yellow sphere:** `scene.ts` created the lantern glow at scale 0.09, then overwrote it each frame with 1 (or 1.8 while held). The multiplier now preserves the 0.09 base. The rigged Meshy explorer from `649baf92` remains the actual traveller.
3. **Dark band / scene finish:** the oversized skinned geometry can surround the camera; eliminating that must be checked against the original screenshot. The scene additionally has a camera-centred dusk gradient with sparse static stars instead of a flat clear colour. It has no image download and one draw call, respects still mode and has no animated background. The fog and horizon share a colour. Relief must confirm the band is gone in the real renderer at all stops and in transit.
4. **404:** local HTTP inspection confirmed `/favicon.ico` returns 404 and the HTML declares no icon. A local SVG app icon is now declared. Relief must confirm the observed browser 404 is eliminated and report any other failing URL.

## Evidence and checks

- `tmp/login-visual-repro.log`: real scene-assembly regression fails on the old sizing path.
- `tmp/login-visual-disproof.log`: world-matrix refresh alone leaves the incorrect cached bounds; explicit bound recomputation recovers 1.54998 m before fitting.
- `tmp/login-visual-fit.log`: fixed assembly test passes alongside existing journey checks.
- `tmp/login-visual-unit.log`, `login-visual-type.log`, `login-visual-build.log`: current builder validation.
- Existing revised Meshy assets are reused without paid tasks or uploads. Low tier omits the duplicate outline pass, preserving all characters while respecting 60k triangles. Medium retains outlines within 120k. Texture/transfer caps unchanged.

## Required application evidence

Relief owns real-browser captures and the accepted numbered deck: each of six stops in TH/EN on PC, tablet and phone, plus a mid-transition image. Inspect actual pictures for character faces/silhouettes, three slimes, traveller/lantern separation, sky coverage, scene composition, readable overlays and Run-driven actions. Include pause, reduced motion, Lite, load/context recovery, all-role sign-in, console/network failures and measured Low/Medium budgets. Do not treat a loaded asset, source assertion, offline Blender render or successful login as visual acceptance.

The current comparison URL `http://127.0.0.1:5230/login` still serves the rejected candidate until Relief explicitly rebuilds it. The current feature preview is http://127.0.0.1:5231/login; the later dated evidence below supersedes this initial handoff. All local synthetic passwords: `LocalDemo!2026`.

| Role | Login choice | Username/email | Inspect |
|---|---|---|---|
| Student | Student → Sign in now | demo.student.ready | Login journey, Run demos, learner landing |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Login and family/schedule |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Login and studio/calendar |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Login and operations/classes/calendar |

Owner visual approval, merge and Netlify upload remain pending. Builder source fixes are not a release declaration.


## Second picture return: 12 October, 09:05

Relief's actual Edge GPU pictures on combined b30b2091, `review/2026-10-12_login-blockers/r2`, confirm the P1 repairs: no dark band at any stop or mid-transition, all four Meshy friends and the traveller present, no oversized lantern, no 4xx/page errors. This is application evidence, unlike the offline asset checks. PC High calls/triangles were 15/12k, 28/69k, 38/45k, 38/63k, 22/31k, 13/24k; phone Low calls 6,15,20,31,18,7.

Returned P2 fixes:
- Tumtum was continually playing the deep `plant` animation, hiding her face under the hat. Arrival now uses `idle`, at a fixed greeting spot; planting and its puff follow the actual Run demo. Pause still freezes the pose. The thin ground focus ring surrounds her feet rather than crossing the body.
- Portrait now uses a wider, lower arrival camera and an off-axis projection that places friends above the caption. The projected greeting/hold control anchors below the friend, rather than across their face. A production-scene math regression checks the available phone viewport and control clearance; Relief must confirm real rendered silhouettes and TH/EN captions.
- Tao moves forward out of the near canopy post. Channel posts smoothly sink out of the camera near field, removing the intrusive foreground poles without adding a transparent pass.

Mok's optional P3 expression is corrected in the existing Meshy sculpt: a smooth local brow warp raises the inner tips and lowers the outer tips. Painted UVs follow the sculpt, and imported normals are recomputed. The original raw download and earlier derivative are preserved. No new generation or credit spend has been made. Visual acceptance remains pending the second confirmation return, including mobile sheet interactions and the Run actions. No deployment or master merge.


### Reproduce the local Mok expression correction

Use the pinned `review/2026-10-12_character-quality-r2/raw/mok.glb` as the immutable input. Run Blender with `scripts/art/characters-r2/simple.py -- --name mok --raw <raw> --out <derived>`, then `pack.py --derived <derived> --out apps/web/src/features/auth/journey/assets/characters-r2 --gltfpack <gltfpack-0.25.exe> --only mok`. The normal full `build.py` also includes this correction. `--only` retains the other three pinned asset rows and binaries.

Record provenance with `provenance.py --review <original-review-folder> --mok-derived <derived>`. Decode the shipped result using `decode_for_inspection.mjs`, then render it with `journey/inspect_asset.py`. This return's actual compressed output is 162812 bytes, 9174 triangles, one primitive, one 1024 atlas; no new draw call or runtime shader. Five offline angles are in `review/2026-10-12_mok-expression/inspect/`. They prove the local asset expression, not application QA. Relief must confirm the expression in the real fog scene.


## R3 confirmation and last optional post repair

Relief approved combined `2222b0d1` (through `8b220f8c`) at 09:21 after PC1920 EN / phone390 TH / tablet820 EN pictures of six stops and transitions, with no page errors/4xx. GPT inspected `r3/pc-stop3.png`, `phone-stop2.png` and `phone-stop5.png`: Tumtum's face and the phone friend/caption clearance are now confirmed. The picture still showed a channel post in front of Mok: distance from the camera alone did not protect the wider portrait sightline. Decorative posts now also leave a seven-metre clear apron around island friend targets, with a two-metre smooth falloff. Distant channel posts remain. PC/tablet/phone camera projections test the formerly obstructed column. This final optional post change and Mok expression await Relief's confirmation on the newest head; the r3 approval is not evidence for those later changes.

Full suite before the final post-only repair: 250 files, 5681 passed, one skipped. After that repair: 17 affected scene/actual-asset tests pass, typecheck and production build pass. Earlier full-suite and latest focused evidence are distinguished deliberately.

## 12 October quality return (items 1?4)

- Wun: local correction of the preserved Meshy sculpt removes the lower-front protrusion; UVs, face/sprout, basket, rig and identity actions retained. Rebuild `simple.py --name wun`, then `pack.py --only wun`.
- Tumtum: sheet-open movement no longer bypassed. Local walk clip, eased movement between actual soil coordinates, 220ms clip blends, 2.6s seed cycle (850ms travel then planting), second-row travel and eased return. Seeds land at soil terrace heights. Pause freezes the action. Captions/meet buttons hide while the friend sheet is open so they cannot cover the field.
- Mok: fourteen soft instanced mist cards surround the island. Holding the lantern expands and clears them; releasing restores them. Reduced motion changes the state immediately; pause freezes it. One draw, no extra textures.
- Train: latest overnight engine and open cart, engine geometry unchanged and a locally simplified cart LOD so five copies fit Low, repacked from preserved original atlases to 512px KTX2 for the smaller login objects. `scripts/art/characters-r2/train_pack.py` and `assets/train-r2/manifest.json` pin the original pack blobs and each derivative. Not the old blockout.
- Resource bounds: full download remains under3.5MiB with Basis and800KiB JS reserve. Stop changes now evict hidden GPU textures (retain their CPU source for return visits) rather than accumulating all six stops. Conservative RGBA+mipmap residency is tested under24MiB per visible stop. Character1024 textures retained.

Actual browser pack: `review/2026-10-12_login-quality-r4/browser-r3/`, 54 guest viewport pictures, Thai/English PC/tablet/phone. Account APIs aborted, no DB window. It predates GPU-eviction addition; final return-trip capture required. Offline Wun inspection is separate and not application acceptance.

Current runtime blobs (not release/merge approval):

| Login scene | GLB | Git blob |
|---|---|---|
|Meadow|`characters-r2/wun.glb`|`75184ccb3257984727b85450a4893b2a34b89b66`|
|Garden|`characters-r2/tumtum.glb`|`171e6b56d2d1ee56cf06257195fe7817b144acfd`|
|Train friend|`characters-r2/tao.glb`|`b02fdb951f726ad07f14f10d16fe5aac85afa462`|
|Fog|`characters-r2/mok.glb`|`c3cdcfe095b82ec7d5abe81cb1eecba0d0ca06dd`|
|Train engine|`train-r2/engine.glb`|`ef836a442d1832a1b2415afdce663bdb18fbcf06`|
|Train cart|`train-r2/cart.glb`|`538995ab4010c7580737f5b782dafbe8a0558e49`|

At this earlier milestone, slime, matching stills, revised station, lesson propagation and combined candidate gates were still open; see the later art return below. This milestone does not claim those complete. No paid generation, source merge, DB changes or deployment.

Milestone checks: full251files/5687pass/1skip before final cart LOD and focused-island culling; final64affected tests including five-cart Low/Medium bounds, typecheck and build pass. Guest final capture also exercises return-trip texture re-upload. No role verification claimed.

### Matching runtime friend pictures (item 7)

StudentHome, DockHero, IslandChart, login Lite plates and FriendDemo use transparent WebP stills rendered from the exact Wun, Tumtum, Tao, Mok and young runtime GLBs. Decorative images remain silent; descriptive labels are image alternatives. Aspect ratio is preserved. The historical art sheet retains original drawings.

Reproduction: decode each actual characters-r2 GLB (young uses slime-r2) with `scripts/art/characters-r2/decode_for_inspection.mjs`, render via Blender `stills.py -- --decoded <folder> --out <absolute ignored render folder>`, then run `stills_pack.py --renders <folder>`. The camera fits each idle-pose silhouette; the manifest pins both WebP and model SHA256. Five pictures total 45,816 bytes. Updated model/picture mismatch checks prevent a stale derivative.

### Slime and station art return (items 6 and 8)

The Owner approved one private original young-master.png upload and 30 credits. Meshy task `01a12e32-8074-70dd-9854-c3ffd89a42b3` consumed exactly 30. Its generated body was a flat outline (depth 0.03 vs width 1.59); it was rejected and preserved in the ignored review folder. No second generation or paid rig was requested. `slime.py` retains the painted sprout and authors a solid scalloped body, raised face and rooted stem locally, with idle/hop/wave clips. `slime_pack.py` pins the raw input, local derivative and delivered GLB. Tests decode the delivered mesh, verify full volume, and check the hop leaves and returns to the ground.

The login station uses the latest overnight building and canopy, not the earlier flat-roof station. Directly collapsing the original UVs produced jagged painted triangles in real-browser pictures; those intermediate outputs are rejected. `station.py` now bakes the original painted surface onto a simplified mesh with fresh UVs. `station_pack.py` records both overnight source blobs and the exact delivery result. The Lite station image is rendered from that same result. The train sheet uses a wider camera; a projected greeting hides when it would cover the caption.

Historical guest review on 6d1ca4c9: desktop and phone passed in `review/2026-10-12_login-quality-r4/final`; initial tablet switched to Lite and failed the 3D-only harness, preserved. Isolated tablet passed in `final-tablet` with the same index SHA. These earlier pictures do not verify the newer art. The current committed-head pack is recorded in the final handoff. Guest checks block all account APIs: signed-in roles, hosted behavior and DB integration remain unverified.

The temporary Owner handover at TEAM_CHAT 09:39 authorizes GPT to carry QA until 15 October 22:00. It still requires the Owner's word before each merge, DB window and upload. No source merge, shared DB action or deployment has occurred in this return.

### Final active asset inventory

| Scene / use | Active file | Git blob |
|---|---|---|
|Meadow Wun|`characters-r2/wun.glb`|`75184ccb3257984727b85450a4893b2a34b89b66`|
|Meadow slimes|`slime-r2/young.glb`|`6ced370ff1f6e4142589694f8a78e0af13d975bd`|
|Garden Tumtum|`characters-r2/tumtum.glb`|`171e6b56d2d1ee56cf06257195fe7817b144acfd`|
|Train Tao|`characters-r2/tao.glb`|`b02fdb951f726ad07f14f10d16fe5aac85afa462`|
|Fog Mok|`characters-r2/mok.glb`|`c3cdcfe095b82ec7d5abe81cb1eecba0d0ca06dd`|
|Train engine|`train-r2/engine.glb`|`ef836a442d1832a1b2415afdce663bdb18fbcf06`|
|Train open cart|`train-r2/cart.glb`|`538995ab4010c7580737f5b782dafbe8a0558e49`|
|Train station|`train-r2/station.glb`|`61321fb2558f22e8e8825532e7538c314e633494`|
|dock island (latest available R2)|`runtime/dock.glb`|`2324db5711e237ef5c00affe20d07e973d3528c9`|
|meadow island (latest available R2)|`runtime/meadow.glb`|`8503811a806b9dbf151ace9d57f9b0a8d13a9502`|
|garden island (latest available R2)|`runtime/garden.glb`|`a06aa62a189d09c018f331accce1485c09041288`|
|fog island (latest available R2)|`runtime/fog.glb`|`e2e3d2cf71158aa4730eacdabd5a4b94ae11fb99`|
|beacon island (latest available R2)|`runtime/beacon.glb`|`27f348c6b55e75774b5c0be6c45c3fad07a8e0d0`|

The five other island environments have no newer replacement in the overnight pack; their R2 delivery assets remain active. All five friend stills pin the corresponding GLB SHA256. The lesson uses the full overnight station library and vehicles; this login uses locally packed delivery derivatives of the same art. Geometry and texture delivery sizes can differ; identity/source provenance must agree.

Final builder validation: 96 of 97 affected checks passed before the last station-size correction; the one failed mobile geometry bound was then corrected and all 11 asset checks passed. Typecheck and final production build pass. Limits remain 60k/120k triangles, 24MiB conservative visible textures and 3.5MiB delivery including loader/JS reserve. Final station: 5,668 triangles and 158,332 bytes. Final slime: 3,308 triangles and 77,900 bytes.

Guest picture follow-up: 5b215c55 passed all three TH/EN desktop/tablet/phone runs in complete-art. Manual inspection caught the desktop map covering the engine during Run and the tablet caption shifted sideways after focus restoration. The map now hides during the focused friend activity; fixed-scene overflow clips instead of scrolls and focus return uses preventScroll. The harness asserts the caption stays within the viewport after each stop. 56 affected journey tests, typecheck and build pass. Final follow-up pictures use the next committed head.

Final picture review found the bottom-sheet train framing on tablet was wrong despite passing interaction checks. The scene now matches the CSS 900px bottom-panel breakpoint, projects the activity into the upper stage, and fits the full train width to the available horizontal field of view. Two real scene-math regressions cover 834x1036 and390x778; all12 scene tests, typecheck and build pass. The previous final-delivery pack is superseded by final-camera. This is a concrete picture correction, not a change to the asset pack.


## Owner scene-flow follow-up, 12 October

Removed redundant world focus rings and garden moon gate. Friend introductions use a compact translucent control card with native expandable code; controls keep keyboard focus and pause/reduced-motion behavior. Tao checks connected carriages in 2.8-second arrival/check/depart steps, then releases the train off-stage. Camera frames the inspection point rather than shrinking the full queue. Thai introduction uses the Owner-corrected name. Models and resource caps unchanged. Repro: login-scene-flow-r5.review.ts, guest-only/API-blocked, plus stationLife pause/alignment/replay regression. Older login-quality-r4 pictures do not prove this follow-up.


## Sign-in island clarity — 12 October 2026 R6

The sign-in panel previously enlarged a 640×400 environment plate and set `showFriend=false`. It now chooses one of four current-model island plates when sign-in opens, retaining that choice through typing, locale changes and role switches. Desktop shows the island beside the form; tablet/phone show a compact greeting. Back returns to the prior journey stop. The form still mounts immediately and sign-in itself does not run WebGL; Lite and reduced motion use the same images.

The plates are actual runtime views at 1800×1600, WebP quality92, 64,448–146,942 bytes each; only the chosen URL is requested. `scripts/art/bake-login-portraits.mjs` captures the locally built guest scene with account APIs blocked; `encode-login-portraits.py` encodes it. `assets/signin-islands/manifest.json` pins the generated files. Runtime model blobs remain Wun75184ccb, Tumtum171e6b56, Tao b02fdb95, Mok c3cdcfe0, slime6ced370f, station61321fb2, cart538995ab and engineef836a44. No model regeneration/spend.

Rendering explanation: the login scene had hard-disabled antialiasing; it now uses stage3d's existing `antialiasFor` policy (first/high on, a known lower tier off on mount). Live DPR caps remain Low1, Medium1.25, High1.5. Character textures are1024px; packed station/train textures512px. These limits and the simplified mesh topology constrain close-up detail. Sharper plates/edge smoothing do not repair the station's rough structural geometry, and this return is not a claim that all environment art has reached final quality.

Reproducible guest review: `login-signin-r6.review.ts`, all four choices (randomness pinned only in the harness), Thai/English PC/tablet/phone, typed-form stability, role switch, focus return and Lite/reduced motion. API-blocked; signed-in roles, shared DB, physical devices and hosted deployment are not verified by it. Prior R5 scene/action evidence stays separately dated.


## Island world R7 — 12 October 2026

The Owner approved local integration of lesson108f68d2 into the40104b8e preview. Merge cbd1a3f is **not Relief-gated**. This feature candidate replaces the earlier R2 environment inventory above: all six login islands, the lobby and module map now load the locally authored props-r3 family. Six islands total388,032bytes, two primitives each, no textures. The Train lesson loads the same original station design through its five named parts; palette attributes survive geometry flattening and the toon material. Engine/cart and the revised Wun, Tumtum, Tao, Mok and slime identities remain the latest authored versions. No new paid generation.

The map shows every module at stable geographic coordinates, zooms to selection, retains class context and illustrates each lesson. The lobby keeps its existing composition. Wun has a short optional story and an operation caption derived from the actual recipe; a neutral message tag moves to the committed variable before the existing verdict. Narrow screens retain the flat accessible scene. A normal data update no longer interrupts the camera tween, and the map guide remains stable across course selection.

All six transparent map plates are actual renders of the shipped GLBs,768px. The four sign-in plates were rebaked at1800x1600 from the production guest scene with account APIs blocked. Model, image and source hashes are in props-r3, maps and signin-islands manifests. Reproduce with scripts/art/props-r3/README.md, encode-island-maps.py and bake-login-portraits.mjs / encode-login-portraits.py.

Actual first browser evidence found a focused-phone neighbor image covering Explore and tablet overview labels colliding. The bounded correction hides nonselected image overrides and provides enough responsive anchor separation. Harness corrections narrowed an ambiguous two-image selector, mocked the public platform_health shape and waited for Wun's 3D readiness before freezing the action clock. This exposed a genuine cold-load failure: the slime preload omitted the renderer required for its new KTX2 texture. A CDP caught-exception trace and a one-argument disproof experiment confirmed it; the source now passes stage.renderer, as the character loader already did. Failed/intermediate packs are preserved; only the later verification records establish the checked snapshot.

Builder checks: final combined161affected unit tests and typecheck pass after the responsive and cold-load corrections; production build passes. Final browser and source identity are recorded in review/2026-10-12_island-world-r7 and the canonical handoff. The isolated review mocks ALL account/data calls and cannot establish real sign-in, RLS, saved progress, native-device or hosted acceptance. No DB window, master merge or upload is included.

### R7 active model blobs

| Use | File (platform-relative) | Git blob |
|---|---|---|
|Login / map / lobby dock|`apps\web\src\features\auth\journey\assets\props-r3\dock.glb`|`038c8763a128a6f0b2ac899e1924873efe8e3bea`|
|Login / map / lobby meadow|`apps\web\src\features\auth\journey\assets\props-r3\meadow.glb`|`58b39b43c51f81ede93279722b3a8c47dff10953`|
|Login / map / lobby garden|`apps\web\src\features\auth\journey\assets\props-r3\garden.glb`|`e89ade52c28970bca007e221224de91de3d8b89b`|
|Login / map / lobby train|`apps\web\src\features\auth\journey\assets\props-r3\train.glb`|`e84cb857e8e27ae58e4235feaf95699061ec9e93`|
|Login / map / lobby fog|`apps\web\src\features\auth\journey\assets\props-r3\fog.glb`|`4b6bf655e195cd0a43f688e8903433bcf359badb`|
|Login / map / lobby beacon|`apps\web\src\features\auth\journey\assets\props-r3\beacon.glb`|`8ac25be72a272ece7909e8b9e1e7e0717e5b623d`|
|Lesson wun|`courses\posn\src\components\scenes\island-assets\wun.glb`|`75184ccb3257984727b85450a4893b2a34b89b66`|
|Lesson young|`courses\posn\src\components\scenes\island-assets\young.glb`|`6ced370ff1f6e4142589694f8a78e0af13d975bd`|
|Lesson tao|`courses\posn\src\components\scenes\island-assets\tao.glb`|`b02fdb951f726ad07f14f10d16fe5aac85afa462`|
|Lesson train-engine|`courses\posn\src\components\scenes\island-assets\train-engine.glb`|`10f19e6b3dbf5085f0d995052d9f1b29bde8c86d`|
|Lesson train-cart|`courses\posn\src\components\scenes\island-assets\train-cart.glb`|`df5bdecddda04a5b16444d900f4afbc241c79ee9`|
|Lesson station-library|`courses\posn\src\components\scenes\island-assets\station-library.glb`|`3ed55b5f698a9b870aa3dbfba32ac764c486c6ec`|
|Lesson station-library-low|`courses\posn\src\components\scenes\island-assets\station-library-low.glb`|`3ed55b5f698a9b870aa3dbfba32ac764c486c6ec`|
|Lesson tumtum|`courses\posn\src\components\scenes\garden-assets\tumtum.glb`|`171e6b56d2d1ee56cf06257195fe7817b144acfd`|
|Lesson mok|`courses\posn\src\components\scenes\garden-assets\mok.glb`|`c3cdcfe095b82ec7d5abe81cb1eecba0d0ca06dd`|

## Course-first navigation and Wun contour — 12 October R9

The course page now requires a course choice before its module map appears. Only a selected module renders its lesson path. Class scope, locks, valid legacy unit links and browser Back remain supported; changing courses clears the prior unit and resets that course's guide. See STUDENT_ISLAND_CHART.md and the courseSelection/scope tests.

Wun's earlier fixed-depth front warp left a shelf below the mouth. The same band appeared in an untextured clay render, ruling out lighting or paint as the cause. The correction derives the lower front from the model's undamaged curved back and fades out below the face. The face, sprout, back, basket, UVs and four identity clips are retained. Reproduction remains `simple.py --name wun` then `pack.py --only wun`; no new generation or credit spend.

Current Wun login and lesson copies are byte-identical: Git blob `f99b418ce41e3fb3e4e8212b9ec4e5d076981d7e`, SHA256 `d67fe2d0b8f17494aff112db38535fa26a6afe5a2ba8649d32114f6a647b6a77`, 196228 bytes / 14684 triangles. The revised portrait and Wun-only 1800px sign-in plate were regenerated from this model; other friends are unchanged. This supersedes Wun75184ccb in the historical inventories above.

Evidence: ignored `review/2026-10-12_wun-contour-r9/` contains matching front/side/clay views and runtime-derived artwork. Application capture source: `tests/review/island-world-r7.review.ts` with `REVIEW_TOPIC=course-first-wun-r9`. It checks course choices, per-course modules, switching/Back, locked/open lessons, Wun login/still/lesson, and reduced motion in EN/TH PC/tablet/phone. Auth and data are mocked; real accounts, permissions, persistence and hosted/physical-device behavior are not established by this pack. Final results and exact source/build are in the dated pack and canonical handoff.


## Render, motion and learning presentation R11 ? 12 October 2026

Three independent defects explained the reported roof/scratch/stiff-motion symptoms:

- Roof tiles exceeded their spacing while sharing a plane. The procedural roof now uses separated rounded tiles, including shorter Train roof courses. The meadow, Train, beacon and lesson station library were repacked, with matching higher-resolution map plates. The same station library is copied to both lesson quality tiers. Multi-angle inspections and source/asset hashes are preserved in `review/2026-10-12_props-r11/`.
- The character outline expanded toward the camera through thin surfaces. Login and garden outlines now expand only in view XY and offset behind the painted surface. Separately, controlled texture-codec comparisons found additional colour scratches introduced by ETC1S compression. Cleaner exports preserve the approved source geometry, rigs, UVs and clip names; exact final codec/bytes are in each character manifest row. The source mesh facets and sculpted straw remain present; this is not a claim that the original sculpture has been rebuilt.
- Login compressed a 7.63-second planting action into 1.75 seconds and cut directly to travel. The lesson excerpt ended before soil contact, and its old duration override also compressed the repaired clip below one second. Shared pose retiming now provides a complete 2.4-second dip/contact/recovery with normalized quaternion interpolation and interruption-safe crossfades. A queued response follows recovery; scoring remains immediate. Login adds one celebration before walking home. The scene stays framed and animating through that finish.

`packages/stage3d/src/character-motion.test.ts` checks the actual delivered rig's hand reaches soil, holds contact and returns to its starting pose. The real-time garden harness also requires at least 2.2 seconds of planting before the response, catching a timing override that isolated clip tests cannot detect. Login and lesson capture sources are `tests/review/login-scene-flow-r5.review.ts` (topic `scene-quality-r11-login`) and `scene-quality-r11-garden.review.ts`. The latter records normal-time video plus per-frame clip telemetry, including Run/Stop/Run again. Diagnostic texture/outline A/B sources are `render-quality-r11.mjs` and `character-surface-r11.mjs`.

Course and module presentation uses content-derived scene metadata rather than array-index rotation. Luau previews its actual playable bridge world; POSN previews its meadow, garden and Train. Wun introduces loops, Tumtum nested rows and Tao arrays/strings. Luau and unknown content receive no unrelated host. Module pins expose real lesson counts and a first lesson even on touch screens; focus reveals more actual lesson details. See `STUDENT_ISLAND_CHART.md` for mapping and interaction coverage.

Final candidate/build and numbered review results are recorded in the dated R11 verification packs and canonical handoff. All browser evidence uses guest API blocking or fail-closed synthetic mocks. It does not establish real authentication, permissions, saved progress, hosted or physical-device acceptance. No paid generation, source merge, shared DB window or deployment was included.


## R12 authored environments and surface repairs - 13 October

Active sources are listed by `features/auth/journey/models.ts` rather than the historical R7 inventory above. The guest/lobby Dock, Meadow, Garden, Train and Fog now use `assets/island-world-r12/`; the route uses authored coast/buoy templates. Native editable sources, exact packed inventory, contact probes and reproduction scripts live in `art/island-world-r12/` and `scripts/art/island-world-r12/`. Beacon and the Luau runtime are still awaiting their qualified native assets; a prepared adapter is not an active scene.

The traveller's scratch-like seams had two causes: discontinuous normals and mip filtering bleeding adjacent UV islands. Its repaired normal field and traveller-only sampler retain the original skin, clips, UV and texture payload. Wun, Mok and Tao use a separately qualified regional normal repair: the original binary data is preserved and only the active normal accessor changes. See `scripts/art/characters-r2/character_normals.py`, `compress_character_normals.mjs` and the per-character `normals-r12.json`. The face, costume and original positions stay unchanged. Paired lit/clay and animated-pose comparisons are in `review/2026-10-13_character-surfaces-r12`; these are targeted surface improvements, not a claim that every sculpt or texture is finished.

Train now keeps a lesson-scoped playback snapshot through the main/pinned scene handoff; it resumes departure rather than remounting at an empty arrival. Its DOM variable tags and active expression occupy a separate band above the 3D canvas. Review checks require44px targets, tag/canvas clearance, a visible full worksheet input, observed departure, and empty arriving cars. The pinned strip is228px border-box; its canvas content is166px after the border, padding and controls. The production camera/actor geometry is not shrunk to make room for UI.

Sign-in plates are baked from the actual loopback build. The baker asserts exact served model hashes, and the encoder rejects changed inputs. Model evidence collection uses one navigation with an initialized language preference; reloading while GLB response bodies were being collected caused a capture-only race, now removed. Runtime auth behavior is unchanged.

Current work remains a local feature candidate under the temporary Owner handover. Guest captures block account APIs and lesson captures mock them; they do not prove real sign-in, adult flows, persistence/RLS, physical-device or hosted acceptance. Follow canonical TEAM_CHAT/PROGRESS for the latest completed pack, build and remaining work.

Mok stream cove 0c7488fb/2f4da8db preserves its fixed hover transform and uses three palette draws with no textures. A reversed cutter covered the stream in the first export; native outward normals and exposed-water ray checks fix that defect. Matching exact-runtime sign-in and offline loading stills are committed. Nine native views and the live sign-in bake passed inspection; final bilingual tour review follows the separate Dock arrival framing repair.
