# Safari first-look delivery

Resumed on 19 October 2026. Full/Low exported stills, mesh checks and the complete Low-export motion samples are ready for Relief. This remains an asset candidate, awaiting the app-cel gate and the Owner's first look.

This is an asset candidate for Relief's in-app art gate and the Owner's first-look
decision. It does **not** claim that the Safari course is wired, approved or live.

## Files and integration contract

- `nana.glb`, `nana-low.glb`: accepted Nana, byte-identical copies. Clips `idle`, `wave`, `write-log`.
- `pong.glb`, `pong-low.glb`: selected compact scout B, reduced eye patches, fitted chest surface and corrected rig axes. Clips `idle`, `wave`, `pop-point`.
- `waterhole.glb`, `waterhole-low.glb`: curved, uneven landform, sloping cliff, organic wet bank, clustered vegetation and ranger supplies. No animation clips.
- `manifest.json`: exact bytes, hashes, triangles, materials and clips.
- `CREDITS.md`: required rock attribution and texture provenance; carry into app credits.

All files are Meshopt compressed with embedded WebP. Use the existing loader and
decoder; keep `.glb` as files. No KTX2, remote texture requests or model data URLs.
Each asset has one material/primitive. The baked Waterhole base colour preserves
the restrained soil treatment; no Blender-only material nodes are required.

Waterhole has named empty sockets `spawn-rover`, `actor-nana`, `actor-pong`,
`decision-origin`, `route-dry`, `route-water`. Read their world positions after
loading; do not reuse the former flat-stage heights. GLB is Y-up; editable sources
are Blender Z-up. Actors face Blender -Y and have no root travel in their clips.
Pong's feet have a 0.015 m source offset: seat the visible feet against the socket
ground in the runtime, rather than adding a second arbitrary height offset.

Use the existing `packages/stage3d/src/look.ts` cel treatment, actor outlines and
accepted lighting direction. Blend idle to an action and back; trigger one-shots
once, letting recovery finish. Do not loop wave/point during ordinary idle.

## Builder checks and limits

- Pong full/Low: game-profile mesh checks pass, no z-fighting or detached parts;
  three clips, normalized weights and loop endpoints checked after Meshopt decode.
  Every frame checked for foot drift. Offline pose and sampled-motion renders.
- Waterhole: game-profile mesh check passes with no errors. Source and packed
  full/Low renders inspected separately. One 2K colour atlas (Low 1K).
- Low stage including two actor outline passes: **45,927 triangles / estimated
  five mesh draws**, leaving 14,073 triangles before the 60k limit. Rover, herd,
  particles, shadow passes and actual renderer counts are not included.
- Accepted warnings: deliberate palette UV stacking on actors; separate vertices
  at coloured/surface boundaries; ten hidden touching face pairs and four enclosed
  structural parts in Waterhole; island underside below origin. None is a visible
  floating surface or z-fighting error. This is not a watertight print mesh.
- No UI or course source changed; no DB tests, browser tests or deployment run.

## Reproduction and source

Scripts are in `platform/scripts/art/safari`:

1. `refine_pong_b.py` (isolated Blender) reads the saved B selection.
2. `finish_waterhole.py` reads the preserved dressed scene; its landform comes from
   explicit contours in `sculpt_waterhole_land.py`. No noise terrain or random scatter.
3. `deliver_waterhole.py` evaluates meshes, unwraps/bakes colour, checks and exports.
4. Pack with gltfpack `-cc -kn -ke -tw`; Waterhole Low adds `-si 0.55 -ts 0.5`.
5. Decode with existing `journey/unpack.mjs` in an installed checkout.
6. `verify_decoded.py --folder platform/art/pong-b-refined --names pong pong-low --min-palette-regions 7`.
7. `check_pong_delivery.py`, `render_delivered.py`, then `package_first_look.py`.

Editable sources: `../pong-b-refined/pong-authored.blend` and
`../waterhole-final/waterhole-authored.blend`. Earlier versions are preserved.
Offline exported views: `../waterhole-final/cast-low.png` and `delivered-low.png`.
These use Blender inspection lighting and are **not** the final app-cel deck.

## Relief handoff

Please gate the actual app cel look, screen-size readability, full/Low materials,
actor ground contact, animation blending/recovery, reduced motion, loading under
the strict hosted CSP and measured stage performance. Use the established numbered
TH/EN PC/tablet/phone deck. Claude owns course/story wiring.

Candidate live URL: **unavailable until the review/integration harness is prepared**.
Existing baseline: https://algth-preview.netlify.app/login (does not contain these assets).
Local synthetic accounts only, password `LocalDemo!2026` for all:

| Role | Login choice | Identifier | Inspect once candidate is served |
|---|---|---|---|
| Student | Sign in now | `demo.student.ready` | Safari M2 scene and all three clips |
| Parent | Parent or teacher? | `demo.parent.a@example.test` | Unaffected family navigation |
| Teacher | Parent or teacher? | `demo.teacher.a@example.test` | Unaffected studio |
| Admin | Parent or teacher? | `demo.admin.a@example.test` | Unaffected class/course access |

These are not hosted credentials. All candidate role flows are unverified.
Remaining herd, landmark and six later locations follow the agreed first-look
decision; this package does not include them. No merge or deploy is requested yet.

## Completed motion evidence (19 October)

`../pong-b-refined/{idle,wave,pop-point}-motion.gif` and matching
`-sequence.jpg` sheets show the actual decoded Low export. `motion/timing.json`
records the expected complete samples. GIF durations alternate at centisecond
precision to preserve the 12fps sampling speed. Render resume skips existing
frames only when using this same saved delivery; use a fresh folder after asset changes.

Offline inspection: feet stay planted in the sampled poses; wave and point return
to rest without detached arms. Idle is restrained. Browser clip blending, cel
materials and final character appeal still need Relief/Owner review.
All six GLB hashes remain identical to the manifest; accepted Nana is unchanged.
