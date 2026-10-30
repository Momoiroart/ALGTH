# C0 desert and oasis: integration contract

This is the art for the C0 desert stage: the flat Scratch map with the scenery around it, the oasis goal and the trail marks.
Everything here is CC0 or a project original (see `CREDITS.md` and `provenance.json`). No Meshy or generated sources are used.

## Files

Triangles and draws are counted from the Meshopt-decoded files (`delivery-manifest.json`).

| File | Use | Triangles (mesh + outline shell) | Draws | Atlas |
|---|---|---|---|---|
| `desert.glb` | full desert: map, dunes, far ring, camp, boulders, sockets | 19260 (15134 + 4126) | 2 | 2048 WebP |
| `desert-low.glb` | **Low (default)** | 11776 (8482 + 3294) | 2 | 1024 WebP |
| `oasis.glb` | full oasis goal, skinned | 4302 (2562 + 1740) | 2 | 512 WebP (swatches only) |
| `oasis-low.glb` | **Low (default)** | 3130 (1874 + 1256) | 2 | 256 WebP (swatches only) |
| `trail.glb` | one footprint pair plus a dust puff, to be instanced | 52 | 2 | 128 WebP (swatches only) |

All files are packed with gltfpack 0.25 `-cc -kn -ke -tw -noq`. You need the Meshopt decoder
(`EXT_meshopt_compression`) and WebP (`EXT_texture_webp`). `-noq` keeps the positions as floats, so the map stays exactly at y=0.
Each file has one material, roughness 0.9, with the palette baked into the atlas as flat swatches (the cel look: light it with
the toon ramp, no texture detail). The extra swatches are `signal` #d65a3a (the stake's pennant, cap and target ring only)
and `outline` #3a2622 (the outline shells).

Budget (Low): environment 11776 + 3130 + 52 = 14958 triangles, with 6 environment draws.
With Nana Low and Pong Low counted ×2 as before (25812), the total is **40770 of the ~41k target** (60k cap),
and the stage is **8 draws** (6 + one per actor). cast3d.ts draws no actor outline on Low, so the real Low figure is 12906 lower.

## Cel outline (baked)

The palms, the stake, the tent, the camp crates and the boulders carry a baked inverted-hull outline: a copy pushed out along the
vertex normals (palms 7 mm, stake 5 mm, tent 12 mm, crates 10 mm, boulders 12 mm), faces reversed, on the `outline` swatch.
They are the `desert-outline` and `oasis-outline` nodes.

- The material is **single-sided** (`doubleSided` false). Keep three.js `FrontSide`; back-face culling is what makes the hull a line.
- Do **not** run look.ts `outline()` on the environment; it is already outlined. To turn the line off, hide the `*-outline` nodes.
- The tent and crates have no back-to-back faces left; hidden faces (sunk rod ends, disc bottoms in the water) are removed.

## Axes and scale

- glTF is Y-up. Blender (x, y, z) becomes glTF (x, z, -y).
- **1 m = 50 Scratch units.** Scratch (sx, sy) is glTF (sx/50, 0, -sy/50), so Scratch +y is glTF -Z.
- The map is 9.6 × 7.2 m (Scratch 480 × 360), centred on the origin, flat at exactly y = 0
  (|x| ≤ 4.8, |z| ≤ 3.6). Nothing stands inside the map plus a 0.2 m margin. Dunes, the camp and the boulders all sit outside it.
- No dune goes below y = 0: every dune vertex is lifted 1.5 mm (the dune foot sits on the sand, not in it). Only the boulder,
  tent and crate bases sit a little into the ground (lowest −0.048 m, all outside the map; checked on the decoded file).

## Sockets (empty nodes in `desert*.glb`)

Facing follows the glTF convention: a character's forward is its local +Z.

| Node | glTF translation | Rotation | Scratch | Meaning |
|---|---|---|---|---|
| `map-origin` | (0, 0, 0) | none | (0, 0) | the map centre |
| `camp` | (-4, 0, 0) | yaw +90° about Y, faces +X (into the map) | (-200, 0) | Pong's spawn |
| `actor-nana` | (-5.9, 0, 1.5) | yaw +70° about Y, faces about +X | outside the map | Nana stands by the tent |

The tent is at about glTF (-6.35, 0, -0.75); the crates are at about (-5.6, 0, 0.75) to (-5.85, 0, 1.08).

## Oasis (`oasis*.glb`)

**The file's origin is the goal point.** Place the root at the goal's Scratch position converted to glTF.
Everything sits inside Relief's mock envelope, measured from the decoded vertices of each joint (mesh and outline shell):

| Part | Limit | Decoded | Scratch units |
|---|---|---|---|
| water + teal rim | ≤ 0.11 m | 0.110 m | 5.5 |
| grass ring | ≤ 0.172 m | 0.172 m | 8.6 |
| palm trunk bases (y < 0.03) | ≤ 0.18 m, far side | 0.169 m (Low 0.170) | 8.5 |
| anything on the ground (y < 0.05) | ≤ 0.18 m | 0.172 m | 8.6 |

The oasis is **one skinned mesh** `oasis` plus its outline shell `oasis-outline`, both on the skin of the armature `oasis-rig`.
The old per-part node names are now its joints, with the same pivots for the grow-in. Every vertex is on exactly one joint
(weight 1), and each joint rests with no rotation and scale 1.

| Joint | Pivot (glTF) | Notes |
|---|---|---|
| `oasis-water` | origin | water disc r 0.098, teal lip to 0.110, a small white ripple; top 0.0135 m |
| `oasis-stake` | origin | ink stake 0.42 m tall, white-ringed ink foot, white band, `signal` pennant along **+X** (tip x 0.165), `signal` cap r 0.03, and a `signal` target ring on the water (r 0.046 to 0.066) so the goal reads from the top camera |
| `oasis-grass` | origin | grass ring 0.106 to 0.172 and seven tufts |
| `palm-1` | (0.045, 0, -0.125) | 0.80 m palm; each palm pivots at its trunk base |
| `palm-2` | (-0.062, 0, -0.118) | 0.64 m |
| `palm-3` | (0.112, 0, -0.078) | 0.50 m |

**The far side is glTF -Z (Blender +Y, Scratch +y).** All three palms stand there, so from the stage camera (looking toward -Z)
they sit behind the pond and never cover the stake. The ground 0.4 m from the origin is dry sand. In the inspection renders, the blue markers sit at glTF (+0.4, 0, 0) and (0, 0, +0.4), on the near side.

Each trunk leans back so its crown sits further toward -Z (palm-1 by (-0.045, -0.29), palm-2 (0.04, -0.20), palm-3 (-0.07, -0.15)
in glTF x, z), and each crown is a fan of fronds aimed at -Z (spread 84° / 80° / 80°) plus one short back frond, so no frond
reaches over the sides.

### Wrong-stop spots clear

Pong stops on a wrong cell at glTF (±0.40, 0, 0). Every palm vertex above y = 0.04 m (mesh and outline shell) stays at least
0.25 m from both spots in the ground plane, and the canopy stays within |x| ≤ 0.2 m:

| Check | Full: min distance / max \|x\| | Low: min distance / max \|x\| |
|---|---|---|
| rest pose | 0.270 m / 0.157 m | 0.276 m / 0.157 m |
| last frame of `oasis-reveal` | 0.270 m / 0.157 m | 0.276 m / 0.157 m |
| worst frame of `oasis-reveal` (palm overshoot 1.08) | 0.268 m (frame 25.6) / 0.172 m (frame 17.6) | 0.275 m (frame 25.6) / 0.172 m (frame 17.6) |

No vertex is within 0.25 m (or 0.15 m) of a spot in any of them. The authoring step records this in `oasis<tier>-qa.json` under
`wrong_stops` (Blender depsgraph, rest pose and every frame 0 to 30). The packing step repeats it on the decoded file under
`wrong_stops_decoded` (file sha256, rest pose, all 39 resampled clip samples and the last one at frame 30.4), and fails the
build if either check fails.

- **Hide the stake** (Pong standing on the goal): scale the `oasis-stake` joint to 0. That hides the stake, its shell and the target ring.
- **Grow-in:** scale the joints from 0 to 1 about their pivots, or play the clip **`oasis-reveal`** (24 fps, 30 frames, 1.25 s):
  water 0→8 overshoot 1.04, settles at 11; grass 5→13 (1.06), 16; palm-1 9→17 (1.08), 21; palm-2 13→21, 25; palm-3 17→25, 30.
  The clip keys scale only. It starts with every joint at 0, so do not leave it at frame 0 when the oasis should be visible.

## Trail (`trail.glb`)

`trail-footprints` (two hex pads) and `trail-dust` (a flat puff), both pivoting at the origin on y = 0.
The direction of travel is the local **+Z** (Blender -Y). Rotate it about Y so +Z points along the path, and instance it along the route.

## Actors at runtime scale

The inspection renders use `safari-delivery/pong-low.glb` and `nana-low.glb`, measured from their decoded **mesh** vertices only
(the earlier 2.483 / 3.927 m included the importer's bone-shape Icosphere, and there are no outline shells in those files):

| Actor | Native mesh z | Height | ×0.477 |
|---|---|---|---|
| Pong Low | 0.015 to 1.483 m | 1.468 m | 0.70 m |
| Nana Low | 0 to 2.927 m | 2.927 m | 1.40 m |

Both take **one uniform factor, 0.7 / 1.468 = 0.477**, so Pong is 0.70 m and Nana keeps the same proportion to Pong.
(If the runtime measures to the top of the head from y = 0 instead of the box, the factor is 0.7 / 1.483 = 0.472.)

## Inspection renders (`inspection/`)

Every view is rendered at 1920×1080 and 1366×768 (`<view>-<w>x<h>[-low].jpg`), from the decoded files, in EEVEE with the mock's
cel look: a 3-step constant ramp on the sun, times the atlas swatch, sun from the mock's (-7, 13, 6), background #f7d9a0.
The stage camera is placed at azimuth -Y (Blender), looking toward the far side. The goal sample is Scratch (150, 50), glTF (3, 0, -1).

- `stage-34-*`: the 3/4 stage camera (50° elevation). `stage-top-*`: the top ortho camera (13.6 m wide).
  Each also has a `-goal-crop` image showing the same pixels around the oasis (320 px at 1920, 240 px at 1366).
- `top-grid-*`: top view with the 1 m grid (the grid is in the render only).
- `oasis-close-*`, `oasis-top-*`: close-ups of the oasis. The blue squares sit on dry sand 0.4 m from the goal (the markers are in the render only).
- `hero-*`, `camp-*`: the low hero view and the camp with Pong and Nana at runtime scale.
- A `-low` suffix means the Low tier.

## Rebuild

```
blender --background --factory-startup --python platform/scripts/art/safari/author_desert.py -- --asset desert|oasis|trail --lod full|low
python -I platform/scripts/art/safari/pack_desert.py --gltfpack <gltfpack.exe> --unpack platform/scripts/art/journey/unpack.mjs
blender --background --factory-startup --python platform/scripts/art/safari/render_desert.py -- --tier full|low
```

The authoring step runs blender-asset-qa (game profile) on the solids and writes `<asset><tier>-qa.json`, with 0 errors on all
five files (no z-fighting, no back-to-back faces). The oasis json also records the envelope from the joint groups.
The packing step decodes each file again and checks it: the node names, one single-sided material, the flat map at y = 0,
nothing inside the map, nothing below y = 0 outside the boulder/tent/crate seats, the socket positions, the oasis skin and joints
(rest pose, one joint per vertex, palms at -Z), the envelope by joint, the stake centred on the origin with its pennant along +X,
the `oasis-reveal` clip, the wrong-stop spots clear, the ≤ 41k triangle budget and the ≤ 12 Low stage draws.
