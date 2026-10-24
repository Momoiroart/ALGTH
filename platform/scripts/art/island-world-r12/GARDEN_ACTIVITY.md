# Authored Garden activity kit

Nine small native Blender templates replace dynamic runtime primitive geometry. They do not create rows, answers or scenery. The worksheet remains authoritative. Original identities, scoring, progress and transitions belong to the existing runtime adapter.

The native source uses deliberately shaped closed soil rims, fitted wooden signs, a bowed stem with closed dimensional leaves, a golden seed, a cream bud, stepping stone and framed honey lantern. The question mark is the existing neutral Look-again cue. The separate bed stake stays blank for the learner's real DOM label. No paid asset generation or external uploads were used.

## Delivery

`garden-activity-authored.blend` retains editable control cages, Bezier curves, materials and soft subdivision/bevel settings. `garden-activity-delivery.blend` contains evaluated, fitted delivery meshes. `garden-activity-packed.glb` has nine unique `activity-*` templates, each an identity root with one vertex-colored primitive; there are no textures. All coordinates use metres/Y-up, no normalization. The lantern root is its centre; the sprout root is soil contact. Exact per-template bounds and triangle counts are in `garden-activity-manifest.json`.

The delivery LOD keeps silhouettes and authored palette while avoiding unnecessary subdivisions on tiny repeated forms. Material colors are baked into COLOR_0, not a texture atlas. Detailed editable artist forms remain preserved.

## Reproduction

From this worktree, open the authored file in Blender, then execute `export_garden_activity.py`. It evaluates existing forms; it never reconstructs the artwork from primitives. The export writes a Blender delivery library and the ignored raw GLB. Select `Garden-Activity-Delivery` and save that file as the active scene for a normal editable delivery file.

Run `python platform/scripts/art/island-world-r12/pack_garden_activity.py --gltfpack <gltfpack-v0.25 executable>`. This pins compression flags, decodes the packed result for Blender inspection and checks identity, names, bounds, palette, primitive counts and conservative repeated-instance costs using the actual packed GLB.

Run Blender in background with `--python platform/scripts/art/island-world-r12/render_garden_activity.py -- --out <ignored review folder>`. All four pictures are of the decoded packed asset, arranged only for inspection; no example plot count or answer is baked into the runtime asset.

## Budget and evidence limits

16 is the approved visible rendering window, not a learner-data limit. The parser's largest audited worksheet is 89 learner rows plus its next marker; later rows stay reachable. A 100-copy estimate is only an artificial stress comparison. At 16 visible rows, conservative simultaneous kit cost is 16,728 triangles; Low environment + Tumtum + Mok + kit is 56,924, leaving 3,076 triangles for remaining effects below 60k. Medium including both character outlines is 96,506, below 120k. Runtime counters must confirm actual states; isolated asset inspection does not prove browser performance, authentication or gameplay correctness.

Commit only final authored/delivery Blender files, packed GLB, manifest, pack report, provenance and these reproducible scripts/docs. Ignored `activity-layout-*.blend`, raw GLB and decoded inspection GLB remain preserved locally, never staged as delivery sources.
