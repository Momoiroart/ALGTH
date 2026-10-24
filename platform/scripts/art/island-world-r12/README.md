# Authored island worlds R12

Current coverage (13 October 2026): login, lobby and module charts load the six authored dock/meadow/garden/train/fog/beacon GLBs plus route from island-world-r12. POSN uses its dedicated elongated Meadow/Garden/Train environments, preserving lesson coordinates. Luau loads world-r12 and its authored hardhat. Native files and per-surface manifests live under platform/art/island-world-r12; the individual contract documents are authoritative, not the historical pilot numbers below.

The POSN Garden already uses the nine-template authored activity-r12 kit via GardenScene and createGardenActivity. At the 16-row visible window its conservative recorded estimate is 56,924 Low and 96,506 Medium before remaining effects; these are not application renderer measurements. The login demo now reuses the exact authored sprout in a small extracted payload, loaded only for Garden. See LOGIN_SPROUT.md.

All runtime visual/device gates and Claude A6 material consistency remain separate. No claim is made that every authored surface has final Owner acceptance. The text below records the original Garden pilot's source and historical limitations, not today's integration state.

## Original Garden authoring history

The artist source is `platform/art/island-world-r12/garden-authored-refined.blend`. It preserves the measured garden blockout, hidden earlier parts, original Meshy tree, individually selected foliage, native Bezier arbor, shaped cupped petal control cages, folded leaves, soil surfaces and fitted bench components. The work used deliberate fixed placement and native mesh refinement, not a random scatter or replacement world generator.

`garden-delivery-refined.blend` contains `R12-Garden-Delivery`: one `GardenAuthored` mesh batches static parts by material, plus an offline camera/light rig excluded from export. The editable control cages are preserved separately in `garden-authored-refined.blend`. Export **only** the delivery scene.

## Changes and measured contacts

- Curved shore layers replace the angular shelf profile while retaining the garden footprint.
- Detailed original Meshy bark/branch geometry is reused in two coastal trees. The first rounded surface-leaf candidate looked like thin saucers in the actual browser. The revised crowns use closed, domed native leaf-volume cages in eighteen deliberately placed lower/middle/upper layers per tree. Arbor and ground foliage retain their cupped surfaces. No ball canopies or random scatter are used; earlier foliage remains preserved in native milestones and the prior source commit.
- A native double Bezier arbor frames five flowers. Each petal is an editable 15-vertex, eight-quad cupped surface with a folded center, subdivision and thin solidification. It is no longer an ellipsoid.
- Three soil skins have softened irregular outside edges, but their central working rows preserve world heights `.445`, `.535`, `.625` in Blender Z-up space. Their centers remain Blender Y `-.95`, `.25`, `1.45`. No correct lesson answer is preplanted.
- The front paver route, side workbench, watering can and rake leave the actor corridor clear. Bench planks and fitted cross rails replace the single slab impression. Decorative end leaves are shaped surfaces.
- A new original soil color texture was generated with the built-in image tool. It is a material swatch, not licensed external imagery. Original PNG and prompt/provenance are preserved.
- Soil explicitly reads its `SoilUV` channel. The first joined export accidentally read the empty `UVMap` channel and lost its texture variation; the source binding is corrected and the packer rejects a collapsed zero-scale soil texture lookup.

## Delivery reproduction

From the feature worktree root:

```powershell
& $blenderExe --background platform/art/island-world-r12/garden-delivery-refined.blend --python platform/scripts/art/island-world-r12/export_garden.py
python platform/scripts/art/island-world-r12/pack_garden.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
```

The packer encodes WebP textures and meshopt geometry. It also decodes that exact packed geometry and texture pixels for Blender inspection, because Blender cannot directly consume these delivery extensions. Inspection is not a render of higher-quality source geometry. `garden-manifest.json` pins all artifacts.

Historical pilot packed views are in `review/2026-10-12_island-world-r12/volume-final/garden-packed-{reference,side,opposite,top}.png`. Reference is 1024px / 32 samples; other views 640px / 16 samples. Earlier `rounded-final` and `soil-final` packs remain preserved and are superseded for the canopy. Cycles/AgX lighting is an offline art check, not browser renderer acceptance.

## Historical pilot cost and limitations

The original pilot candidate was 26,744 triangles, 19 material draws, 498,348 bytes, two 1024px WebP textures. The current guest garden stop plus Tumtum, traveller, boat and the existing 5k world-geometry reserve totals 56,077 triangles on Low; with outlines and the two current neighboring islands, Medium totals 94,928. Unique texture content totals 22,372,350 conservative decoded RGBA+mip bytes. This is below the current 60k/120k/24MiB global limits, but does not establish future all-island costs. Browser draw calls, skeleton textures and texture residency still need integrated verification. No global limit was changed. Reproduce this inventory with `python platform/scripts/art/island-world-r12/scene_budget.py`.

Remaining quality limits: the pots and some utility props remain simple, bark roots retain the original stylized irregular silhouette, and soil detail is subtle at whole-island distance. Offline soft shadows differ from current runtime lighting; no baked AO is claimed. This pilot does not replace the runtime sea, distant hills, channel posts, any other island, learner-generated plants or the elongated POSN Garden. The latter requires its separate named-node and fixed-coordinate contract in `ISLAND_ART_R12_LEVEL_PLAN.md`.

Milestones 01â€“11 and the older high/delivery/GLB candidates are intentionally preserved. Only the `garden-packed.glb` named in the current manifest is the inspected candidate; `garden-pilot.glb` is an older unaccepted intermediate.
