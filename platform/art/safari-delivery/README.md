# Safari first-look delivery

Updated 30 October 2026 (early C-art): the CC BY Sketchfab rocks are replaced by
CC0 Poly Haven boulders (`waterhole-cc0`), Pong gains a looping in-place `hop` clip
(`pong-hop`), and `provenance.json` records every source. Nana is byte-identical.
Later on 30 October Pong also gains a looping in-place `walk` (`pong-walk`); the other
four Pong clips, Nana and the Waterhole are unchanged.
On 14 November Pong gains two one-shot answer reactions (`pong-cheer`): `cheer` for a right
answer and `look-again` for a wrong one; the five earlier clips, Nana and the Waterhole are unchanged.
This remains an asset candidate, awaiting the app-cel gate and the Owner's first look.

This is an asset candidate for Relief's in-app art gate and the Owner's first-look
decision. It does **not** claim that the Safari course is wired, approved or live.

## Files and integration contract

- `nana.glb`, `nana-low.glb`: accepted Nana, byte-identical copies. Clips `idle`, `wave`, `write-log`.
- `pong.glb`, `pong-low.glb`: selected compact scout B, reduced eye patches, fitted chest surface and corrected rig axes. Clips `idle`, `wave`, `pop-point`, `hop` and `walk` (each a 1 s loop, 25 frames at 24fps, in place), plus the one-shots `cheer` (1.5 s) and `look-again` (2 s), also in place.
- `waterhole.glb`, `waterhole-low.glb`: curved, uneven landform, sloping cliff, organic wet bank, clustered vegetation and ranger supplies; six CC0 boulders in the earlier rock places. No animation clips.
- `manifest.json`: exact bytes, hashes, triangles, materials and clips.
- `provenance.json`: per GLB, its hash and every source (origin, author, licence, download URLs and hashes).
- `CREDITS.md`: CC0 sources, kept for provenance; carry into app credits.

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
`walk` is the ordinary travel loop and `hop` the playful one: loop either while the runtime
moves Pong's root, and blend back to idle on arrival.

**Walk speed contract.** Move Pong's root forward (Pong's facing: Blender -Y, glTF +Z) at
**0.34 m/s x Pong's scale x the clip time scale** (17 Scratch units/s at native scale, 1 m = 50 units).
Two steps per loop, 0.17 m each. At that speed the standing foot stays planted; any other
speed makes the feet slide. To cover a distance in a set time, change the clip time scale
together with the speed. The values are also in `manifest.json` under `pong_walk`.
Both feet are on the ground at the first and last frame of both loops.

**Answer reactions.** Play `cheer` once on a right answer and `look-again` once on a wrong
one, then let them return to idle. Both start and end on the rest pose; neither moves the root.
`cheer` leaves the ground (hips up to 0.17 m) and is skipped under reduced motion; `look-again`
keeps the feet planted and has no shake. The values are in `manifest.json` under `pong_gestures`.

## Builder checks and limits

- Pong full/Low: game-profile mesh checks pass, no z-fighting or detached parts;
  seven clips, normalized weights and loop endpoints checked after Meshopt decode.
  `cheer` is checked like `hop` (rise at most 0.17 m) and `look-again` like the gestures (feet still).
  Every frame checked for foot drift; for `hop` the hips never slide or sink,
  rise at most 0.19 m and are grounded at both loop ends. For `walk` the standing
  foot moves straight back exactly 0.01417 m per frame (0.34 m/s) and nothing else,
  the swing foot lifts at most 0.045 m, and no skin goes below the ground. Offline pose and
  sampled-motion renders.
- Waterhole: game-profile mesh check passes with no errors (same accepted warnings
  as before the swap). Source and packed full/Low renders inspected separately.
  One 2K colour atlas (Low 1K). No CC BY names remain in the shipped GLBs.
- Low stage including two actor outline passes: **45,983 triangles / estimated
  five mesh draws**, leaving 14,017 triangles before the 60k limit. Rover, herd,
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
3. `swap_cc0_rocks.py -- --download <folder>` (isolated Blender) replaces the CC BY
   rocks with the Poly Haven boulders into `waterhole-cc0`; downloads stay outside the repo.
4. `pong_hop_clip.py` (isolated Blender) adds `hop` into `pong-hop`; `pong_walk_clip.py` then adds
   `walk` into `pong-walk`; `pong_cheer_clips.py` (Blender MCP, needs a window) then adds `cheer`
   and `look-again` into `pong-cheer`. Each exports full/Low.
5. `deliver_waterhole.py -- --folder waterhole-cc0` evaluates meshes, unwraps/bakes colour, checks and exports.
6. `pack_milestone.py` packs with gltfpack `-cc -kn -ke -tw`; Waterhole Low adds `-si 0.55 -ts 0.5`.
7. Decode with existing `journey/unpack.mjs` in an installed checkout.
8. `verify_decoded.py --folder platform/art/pong-cheer --names pong pong-low --min-palette-regions 7`.
9. `check_pong_delivery.py -- --folder pong-cheer`, `render_delivered.py -- --waterhole waterhole-cc0 --pong pong-cheer`,
   `motion_previews.py --folder pong-cheer`, then `package_first_look.py`.

Editable sources: `../pong-cheer/pong-authored.blend` and
`../waterhole-cc0/waterhole-authored.blend`. Earlier versions are preserved; the
earlier `../waterhole-final` and older studies still hold the CC BY rocks and their credit.
Offline exported views: `../waterhole-cc0/cast-low.png` and `delivered-low.png`.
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
| Student | Sign in now | `demo.student.ready` | Safari M2 scene, rocks and all seven Pong clips |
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

## Hop motion evidence (30 October)

`../pong-hop/hop-motion.gif` and `hop-sequence.jpg` show the decoded Low export at
every frame (24fps). Beats: settle, crouch (f5), push off (f9), top of the hop
(f13, hips +0.19 m, legs tucked), land soft (f20), settle (f25 = f1).
`../pong-hop/motion-checks.json` and `-low.json` hold the foot results.

## Walk motion evidence (30 October)

`../pong-walk/walk-motion.gif` and `walk-sequence.jpg` show the decoded Low export at
every frame (24fps), played in place. Beats: left foot plants in front (f1), passing with the
body high (f7), right foot plants (f13), passing (f19), back to f1 at f25. The body rolls over
the standing foot, arms swing against the legs, the toes tip up in the swing and the tail trails.
`../pong-walk/motion-checks.json` and `-low.json` hold the foot results.

## Cheer and look-again evidence (14 November)

`../pong-cheer/cheer-motion.gif` and `cheer-sequence.jpg` show the decoded Low export at
every frame: crouch (f5), jump with fists up (f9-f16, hips +0.17 m), soft landing (f19), two
fist pumps (f23, f31), rest (f37 = f1). `look-again-motion.gif` and `look-again-sequence.jpg`
(every second frame): paw to chin and a slow look at the trail (f10-f27), one small nod to the
child (f35-f41), rest (f49 = f1). `../pong-cheer/motion-checks.json` and `-low.json` hold the foot results.
