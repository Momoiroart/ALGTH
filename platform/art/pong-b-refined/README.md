# Pong B refinement checkpoint

Owner-selected compact scout silhouette; not final visual or runtime acceptance.

- Re-keyed idle, wave and pop-point against the fitted rest joints.
- Replaced intersecting closed cream breast with a fitted surface; shared torso/neck weights.
- Preserved accepted Nana and all silhouette alternatives.
- Seven authored palette regions: sand, cream, umber, ink, white, leaf and earth.
- Full: 9,188 triangles, 177,436 bytes. Low: 5,053 triangles, 115,700 bytes.
- One primitive/material, embedded WebP, nine bones, three clips in both exports.
- Decoded checks: loop endpoints, increasing timestamps, normalized weights and all seven palette regions pass.

Reproduce authoring with Blender --background --python platform/scripts/art/safari/refine_pong_b.py.
Pack each raw GLB with gltfpack -cc -kn -ke -tw. Decode using scripts/art/journey/unpack.mjs from an installed platform checkout.
Run verify_decoded.py --folder platform/art/pong-b-refined --names pong pong-low --min-palette-regions 7.

Still required: Relief in-app motion/Low visual inspection, runtime cel/material matching, stage performance and Relief gate. These PNGs are offline Blender views, not evidence of web rendering.
