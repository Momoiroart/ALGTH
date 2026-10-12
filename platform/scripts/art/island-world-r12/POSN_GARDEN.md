# Authored lesson garden environment

This is a separate elongated level, not a scaled copy of the guest island. It preserves the existing lesson's activity coordinates. It does not finish the dynamic learning-prop kit or the other islands.

`posn-garden-authored.blend` contains native ground/bank control cages, individually arranged original tree/flower/workbench parts, eight lantern assemblies, an end arbor, and a variable-width side path. The quiet central field is intentional: only the learner's actual opened rows may create plots. Detailed painted meadow stays in the perimeter banks. Original artwork and editable parts are retained; no random scatter or procedural scenery generator is used.

`posn-garden-delivery.blend` has three material-batched groups and eight independently addressable glow meshes under `garden-environment`. The eight glow node origins are their real light centers, ordered near-to-far. The posts are outside the glow nodes so celebration does not scale posts. The ground is separate from the sea.

Low hides only `garden-rich`: three extra trees, small flower/herb pockets, the workbench, and distant arbor leaf fringes. The working surface, shoreline, three main trees, paths, rocks, all eight lamps, twin arbor frame and five flowers remain. Ground subdivision was reduced where flat polygons added no visible detail. No global budget was raised.

## Reproduction and contract

```powershell
& $blenderExe --background platform/art/island-world-r12/posn-garden-authored.blend --python platform/scripts/art/island-world-r12/export_posn_garden.py
python platform/scripts/art/island-world-r12/pack_posn_garden.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
node platform/scripts/art/island-world-r12/check_posn_garden.mjs
& $blenderExe --background platform/art/island-world-r12/posn-garden-authored.blend --python platform/scripts/art/island-world-r12/render_posn_garden.py -- --out D:/prototype1/review/2026-10-12_island-world-r12/posn-packed
```

The delivery source is written as an isolated Blender library containing its scene, so reopening for GUI editing may require selecting `POSN-Garden-Delivery`. The checked-in delivery file has been normalized to open that scene directly. The artist source opens `POSN Garden Authored` directly. Exporter scripts only evaluate and batch saved authored geometry; they do not create scenery.

The actual packed asset passes 165 downward ray samples across X[-4.7,4.7], Z[-27.2,5.1], with maximum working-surface error under0.000251m. All eleven required names are unique, lantern materials are emissive, and eight glow origins are finite and ordered correctly. Full results and exact SHA are in `posn-garden-contract.json` and `posn-garden-manifest.json`.

The candidate is 495,976 bytes, Low16,247 / Medium31,880 environment triangles, and two1024px WebP textures (10.67MiB conservative RGBA+mip). Current Tumtum+Mok geometry adds23,949 triangles: Low40,196 before dynamic plots/FX, leaving19,804 triangles under60k; Medium with both full character outlines is79,778 before plots/FX. This is an inventory, not proof of maximum-state runtime cost. Full-state browser counters, texture residency, the authored activity kit and real lesson composition still need verification.

Five exact packed geometry/pixel views are preserved at `review/2026-10-12_island-world-r12/posn-packed/`. They show overview, side, opposite, top and the current38° activity-camera corridor without actors or fake answers. Offline Cycles shadows differ from runtime; no baked AO is claimed. Earlier first-look images are preserved and superseded. The large blank center in the isolated asset should be assessed only after the actual authorized plots/actors are present.
