# Authored island worlds R12 — garden pilot

This is an editable Blender art pilot, **not** delivery of the full six-island / POSN / Luau request. It is not wired into runtime. Original R3 island assets remain untouched.

The artist source is `platform/art/island-world-r12/garden-authored-refined.blend`. It preserves the measured garden blockout, hidden earlier parts, original Meshy tree, individually selected foliage, native Bezier arbor, shaped cupped petal control cages, folded leaves, soil surfaces and fitted bench components. The work used deliberate fixed placement and native mesh refinement, not a random scatter or replacement world generator.

`garden-delivery-refined.blend` additionally contains a separate `R12-Garden-Delivery` scene. Its sole `GardenAuthored` mesh batches static parts by material. The editable source scene is preserved in the same file. Export **only** the delivery scene; exporting all scenes duplicates the preserved source objects.

## Changes and measured contacts

- Curved shore layers replace the angular shelf profile while retaining the garden footprint.
- Detailed original Meshy bark/branch geometry is reused in two coastal trees. The paper-like foliage was removed through native face selection; disconnected scraps were removed and small bark openings closed. Eighty-one explicitly positioned broad cupped leaf surfaces form their crowns, the arbor foliage and four ground banks. No ball canopies or random scatter are used. All earlier original foliage remains hidden in saved milestones.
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

Four rounded-foliage packed-asset views are in the ignored review folder `review/2026-10-12_island-world-r12/rounded-final/garden-packed-{reference,side,opposite,top}.png`. Reference is 1024px / 32 samples; other views 640px / 16 samples. These views preceded the material-only soil UV correction; `soil-final/garden-packed-reference.png` confirms the corrected packed soil with identical geometry. Cycles/AgX lighting is an offline art check, not browser renderer acceptance.

## Current cost and limitations

The candidate is 25,622 triangles, 19 material draws, 493,524 bytes, two 1024px WebP textures. The current guest garden stop plus Tumtum, traveller, boat and the existing 5k world-geometry reserve totals 54,955 triangles on Low; with outlines and the two current neighboring islands, Medium totals 93,806. Unique texture content totals 22,372,350 conservative decoded RGBA+mip bytes. This is below the current 60k/120k/24MiB global limits, but does not establish future all-island costs. Browser draw calls, skeleton textures and texture residency still need integrated verification. No global limit was changed. Reproduce this inventory with `python platform/scripts/art/island-world-r12/scene_budget.py`.

Remaining quality limits: the tree canopies are comparatively spare, the pots and some utility props remain simple, and the new soil detail is subtle at whole-island distance. Offline soft shadows differ from current runtime lighting. This pilot does not replace the runtime sea, distant hills, channel posts, any other island, learner-generated plants or the elongated POSN Garden. The latter requires its separate named-node and fixed-coordinate contract in `ISLAND_ART_R12_LEVEL_PLAN.md`.

Milestones 01–11 and the older high/delivery/GLB candidates are intentionally preserved. Only the `garden-packed.glb` named in the current manifest is the inspected candidate; `garden-pilot.glb` is an older unaccepted intermediate.
