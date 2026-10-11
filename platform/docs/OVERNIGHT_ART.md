# Overnight art candidates — 12 October 2026

GPT delivered art and the login Mok replacement on `gpt/login-model-return`,
based on the frozen Me/chart/lobby/login stack at `3074f888`. Claude's lesson
source is unchanged. All new art waits for Relief's morning gate and the
Owner's morning look. Nothing is merged, deployed or installed on a live preview.

The source library is `platform/art/overnight/`. `pack.json` pins the exact
GLBs, geometry/size limits, packing flags and hashes. `provenance.json` records
the original reference → private concept → private model chain, raw hashes,
rig/animation task IDs and credits. Raw masters stay in the ignored dated
`review/2026-10-12_overnight-art/` folder. No Community publication occurred.

| Asset | Bytes | Triangles | Wiring |
| --- | ---: | ---: | --- |
| Station building | 447,088 | 10,802 | Replace Claude's house at HX2.7/HZ−3.3, width5.2; bottom origin, front+Z. Blank plaque; localized station name stays in DOM. |
| Canopy | 361,256 | 7,536 | Width7.2, bottom origin, front+Z. Replace the old shelter; do not add a second roof. Keep the track and stopping position unchanged. |
| Engine | 380,044 | 7,917 | Length alongX, nose−X, width2.2. Translate the train group from the real lesson state. Wheels are currently baked into this single primitive. |
| Open cart | 320,160 | 5,081 | Length alongX, couplers±X, width2.2. Empty bin, no roof/top bar. Instance this mesh; place real letter cargo separately. |
| Detector | 313,392 | 5,528 | Width4.8, front+Z, real clear passage. Keep the code-controlled sensor/lamp separate; neutral unlit recess is decorative. |
| Plants | 354,064 | 7,800 | Width3.0, bottom origin. Branching tree/bush/flowers are one cluster; instance or merge placed copies. Avoid blocking track sightlines. |
| Signal | 324,536 | 5,746 | Width1.2, front+Z, bottom origin. Neutral lamp; add existing code-controlled light. Semaphore arm is currently static. |
| Static explorer | 209,028 | 7,799 | Original default human in A-pose; width1.6. Prefer the animated version for the player. |
| Animated explorer | 279,504 | 7,786 | 24bones, one material, clips `idle`, `walk`, `run`, `wave`; about1.7m high. Scene controls horizontal movement; clips are in place. |
| Login Mok | 30,412 | 6,454 | Runtime KTX2 cloud with raised face and true depth; loaded/disposed with the other friends, fog stop only. |

Every individual model has one primitive/material. The model files use meshopt;
lesson textures use WebP, Mok uses KTX2. Use the existing MeshoptDecoder, and
the existing KTX2Loader for Mok. Do not load both static and animated explorers.

## Static scenery batching for Claude

`low-static-library.glb` is538,024bytes/23,997triangles;
`static-library.glb` is742,972bytes/37,412triangles. Each contains five named
groups: `station-building`, `canopy`, `detector`, `plants`, `signal`. Each group
contains one mesh, and all five share one1024px atlas/material. Objects overlap
at the origin because this is a placement library, not a composed scene.

Choose the matching library for Low/Medium. Apply each final placement to the
geometry, merge static geometry with `mergeGeometries`, then render it with the
shared material. A unit check proves the five parts merge without geometry
groups. Loading the library without merging still costs five draws. Place any
separate gameplay lights outside the merged mesh. Replace the old props; do not
stack these on top of the old merged blockout. Repeated plants must also be
merged or instanced. The original high-resolution individual models remain
available for art inspection and a future deliberately budgeted higher tier.

Both library + engine + cart + animated-player sets fit3.5MiB including an800KiB
renderer/decoder reserve and24MiB conservative RGBA/mipmap texture storage.
These file/geometry checks do not certify runtime Low≤60/Medium≤90 draws,
frame time, leaks or native GPU behavior. Relief must measure the actual scene.

## Animation and identity

The rig includes walking/running; no paid walk/run calls were made. Idle and
wave use official catalog actions0 and28. Only identical named bones with
matching rest transforms are merged. Horizontal Hips motion is removed so
the rendered user cannot drift away from the actual lesson position. Keep
clips paused in Lite/reduced-motion/pause states; use a still pose there.
Wave is a greeting, not a correctness or reward signal. Actions must follow
the real code execution result; no decorative fake progress, XP or completion.

This model represents the original default human explorer. It does not
represent every saved hair/skin/outfit or robot/alien choice. Preserve each
learner's existing Avatar selection and accessible label; do not overwrite
avatar records or silently present this default as their customized identity.
Variant/recolor wiring remains a builder decision within the approved design.

The paid Mok30 result was a thin extrusion and failed art inspection. It is
archived as rejected, with no paid retry. The runtime candidate is an original
local full-volume sculpture derived from our FriendArt identity. It is not
misrepresented as the paid model. The Owner still decides on its morning look.

## Skills applied and evidence

UI/UX Pro Max and Impeccable: preserve sign-in, focus and static recovery; remove
the independent PNG request/disposal path; batch static geometry; keep labels
localized outside model textures. Game-design: a clear cart bin and neutral
detector preserve the link between code, objects and feedback. Level-design:
open gate, readable station/shelter and track sightlines. Game-feel: bounded Mok
float under the existing pause controls, in-place locomotion and a real wave.
Game UI/UX: preserve saved avatar identity and accessible DOM controls.
Gamification-loops: no decorative reward or invented progress writes.

Offline images: `art-overview.jpg`, `five-angle-sheet.jpg`, `low-atlas-sheet.jpg`,
`explorer-clips.jpg`;82input PNGs pinned in `offline-images.json`, all under the
dated review folder. These are Blender art inspections. Relief produces the
required numbered Thai/English PC/tablet/phone application review deck.

Builder validation:53affected unit tests, typecheck, build, lesson chunk
isolation and Impeccable static detection pass. Tests decode actual compressed
geometry, verify embedded texture formats/dimensions, hashes and budgets,
probe the gate opening, check the24-bone/four-clip rig and horizontal stability,
and exercise Mok visibility/disposal through the existing login scene tests.
No database reset, pgTAP, browser e2e, native-device or role acceptance by GPT.

## Rebuild

Use existing Blender5.2.2LTS, Python/Pillow and pinned gltfpack0.25
(`9593e472e36de697ed8666f73ba85ff9f02446ff431a9f5c5471f44ce0b77b20`).
The scripts in `platform/scripts/art/overnight/` are offline-only; none creates
paid tasks or reads API credentials. `references.tsx` renders synthetic default
Avatar SVGs, `sculpt_mok.py` builds Mok, `build.py` normalizes/inspects models,
`merge_clips.py` combines compatible private clips, `static_atlas.py` makes the
shared libraries, `pack.py` packages/pins outputs, `provenance.py` records hashes,
and `sheets.py` makes the offline art sheets. Pass explicit root/tool paths.
Raw masters are immutable; generation/downloads were separately quoted in chat.

## Credit closeout and morning handoff

Owner directly approved300additional private-art credits. Spent284: seven
concept9/model30 pairs273 + rig5 + idle3 + wave3.16unspent. Mok30 was separately
approved; Claude's reused station39 was separate. Shared649→296 verified.
No additional task is queued, no Community upload, merge or deployment.

Existing live comparison URLs are **http://127.0.0.1:5230/login** (reviewed login)
and **http://127.0.0.1:5229/login** (older Train candidate with old login).
Neither serves these new art changes. Relief must compose and identify the
new feature review candidate before asking the Owner to test it.

All local synthetic passwords: **LocalDemo!2026**.

| Role | Login choice | Username/email | Inspect at morning combined gate |
| --- | --- | --- | --- |
| Student | Student → Sign in now | demo.student.ready | Login friends/Mok; Train actions/cargo/gate/player; saved avatar choices; lobby/chart/Me. |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Form access, login/role route and family schedule. |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Login/role route, studio and calendar. |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Login/role route, operations/class/calendar flow. |

Relief previously verified all four logins on5230. New combined role flows,
physical devices and hosted Netlify remain unverified. Claude owns morning
lesson wiring; Relief owns combined role/browser/performance gates and the
standard deck; Owner owns the new-art look, merges and cloud actions.
