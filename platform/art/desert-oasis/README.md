# C0 desert and oasis: integration contract

This is the art for the C0 desert stage: the flat Scratch map with the scenery around it, the oasis goal and the trail marks.
Everything here is CC0 or a project original (see `CREDITS.md` and `provenance.json`). No Meshy or generated sources are used.

## Files

| File | Use | Triangles | Draws | Atlas |
|---|---|---|---|---|
| `desert.glb` | full desert: map, dunes, far ring, camp, boulders, sockets | 15134 | 1 | 2048 WebP |
| `desert-low.glb` | **Low (default)** | 8486 | 1 | 1024 WebP |
| `oasis.glb` | full oasis goal | 2216 | 6 | 512 WebP (swatches only) |
| `oasis-low.glb` | **Low (default)** | 1604 | 6 | 256 WebP (swatches only) |
| `trail.glb` | one footprint pair plus a dust puff, to be instanced | 52 | 2 | 128 WebP (swatches only) |

All files are packed with gltfpack 0.25 `-cc -kn -ke -tw -noq`. You need the Meshopt decoder
(`EXT_meshopt_compression`) and WebP (`EXT_texture_webp`). `-noq` keeps the positions as floats, so the map stays exactly at y=0.
Each file has one material: unlit-friendly, roughness 0.9, with the palette baked into the atlas. The extra swatch
`signal` #d65a3a is used only for the stake's pennant and finial.

Budget (Low): environment 8486 + 1604 + 52 = 10142 triangles, with 9 environment draws.
With Nana Low and Pong Low ×2 (25812), the total is **35954 of the ~41k target** (60k cap).
`delivery-manifest.json` holds the sha256 of each file and the decoded checks.

## Axes and scale

- glTF is Y-up. Blender (x, y, z) becomes glTF (x, z, -y).
- **1 m = 50 Scratch units.** Scratch (sx, sy) is glTF (sx/50, 0, -sy/50), so Scratch +y is glTF -Z.
- The map is 9.6 × 7.2 m (Scratch 480 × 360), centred on the origin, flat at exactly y = 0
  (|x| ≤ 4.8, |z| ≤ 3.6). Nothing stands inside the map plus a 0.2 m margin. Dunes, the camp and the boulders all sit outside it.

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

| Node | Pivot | Notes |
|---|---|---|
| `oasis-water` | origin | pond plus earth rim, radius 0.192 m, top 0.018 m (under 0.2 m and under 2 cm) |
| `oasis-stake` | origin | thin ink stake, 0.316 m tall with its finial; white band, `signal` pennant pointing +X |
| `oasis-grass` | origin | tufts around the rim |
| `palm-1` | its base (-0.26, 0, -0.42) | each palm pivots at its base, ready for a sway or reveal clip |
| `palm-2` | its base (0.06, 0, -0.58) | |
| `palm-3` | its base (0.34, 0, -0.40) | |

**The far side is glTF -Z (Blender +Y, Scratch +y).** All three palms stand there, so from the stage camera (looking toward -Z)
they sit behind the pond and never cover the stake. The ground 0.4 m from the origin is dry sand. In the inspection renders, the blue markers sit at glTF (+0.4, 0, 0) and (0, 0, +0.4), on the near side.
There is no reveal clip yet. To show the oasis, scale the palm nodes from 0 to 1 about their bases, then the grass, then the water.

## Trail (`trail.glb`)

`trail-footprints` (two hex pads) and `trail-dust` (a flat puff), both pivoting at the origin on y = 0.
The direction of travel is the local **+Z** (Blender -Y). Rotate it about Y so +Z points along the path, and instance it along the route.

## Actors at runtime scale

The inspection renders use `safari-delivery/pong-low.glb` and `nana-low.glb`, measured from their decoded bounding boxes:
Pong's native height is 2.483 m, scaled to 0.7 m (×0.282); Nana's native height is 3.927 m, scaled to 1.2 m (×0.3056).
These are the bounding-box heights of every mesh, including outline shells.

## Inspection renders (`inspection/`)

The stage camera is placed at azimuth -Y (Blender), looking toward the far side. The goal sample is Scratch (150, 50), glTF (3, 0, -1).

- `stage-34-1920x1080*.jpg`, `stage-34-1366x768*.jpg`: the 3/4 stage camera (50° elevation).
  `stage-top-*`: the top ortho camera. Each also has a `-goal-crop` image showing the same pixels around the oasis.
- `top-grid*`: top view with the 1 m grid (the grid is in the render only).
- `oasis-close*`, `oasis-top*`: close-ups of the oasis. The blue squares sit on dry sand 0.4 m from the goal (the markers are in the render only).
- `hero*`, `camp*`: the low hero view and the camp with Pong and Nana at runtime scale.
- A `-low` suffix means the Low tier.

## Rebuild

```
blender --background --factory-startup --python platform/scripts/art/safari/author_desert.py -- --asset desert|oasis|trail --lod full|low --build
python -I platform/scripts/art/safari/pack_desert.py --gltfpack <gltfpack.exe> --unpack platform/scripts/art/journey/unpack.mjs
blender --background --factory-startup --python platform/scripts/art/safari/render_desert.py -- --tier full|low
```

The authoring step runs blender-asset-qa (game profile) and writes `<asset><tier>-qa.json`, with 0 errors on all five files.
The packing step decodes each file again and checks it: the node names, one material, the flat map at y = 0, the socket positions,
the pond size, the stake centred on the origin and the palms at -Z. It also checks the budget.
