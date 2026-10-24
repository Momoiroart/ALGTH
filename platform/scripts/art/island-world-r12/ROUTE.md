# Authored distant coast and waterline markers

The native source contains ten individually shaped shoreline/ridge control cages, each with selected corner bevels, plus one separate buoy. This replaces the runtime cone silhouettes and bare posts. The source is editable; scripts only batch/export, pack and verify that source. No runtime landscape generator, random placement, paid upload or new texture is involved.

Open `platform/art/island-world-r12/route-authored.blend`, scene `Authored Route Coast`. Final export scene is `Route Delivery` in `route-delivery.blend`. Preserved pilot/ridge/buoy milestones and raw inspection GLBs are ignored locally, never deleted or committed.

The exported mesh nodes themselves are identity-transformed `route-coast` and `route-buoy`, one primitive each. Ten closed coastline components remain outside absolute X20; no route or actor position changes. The buoy is centered at its water contact, .36 wide, .312 deep and .60 high. Teal lower body and honey crown use vertex colors, not a texture. The optional cosmetic instances retain the existing route positions and runtime visibility rules.

The allocation was redistributed after inspecting the first sea-level views: coast300 was too angular. Selected native corner refinement raises it to540; the actual buoy uses22 instead of24. Therefore coast540 + 32×22 + retained3238 =4482, below the unchanged4500 reserve. Asset transfer is10,468 bytes. No global cap changed.

From `platform`'s parent worktree, run in this order (Blender executable shown as `blender`; gltfpack path is supplied explicitly):

```powershell
blender -b platform/art/island-world-r12/route-authored.blend --python platform/scripts/art/island-world-r12/export_route.py
blender -b platform/art/island-world-r12/route-delivery.blend --python-expr "import bpy; bpy.context.window.scene=bpy.data.scenes['Route Delivery']; bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)"
python platform/scripts/art/island-world-r12/pack_route.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
node platform/scripts/art/island-world-r12/check_route.mjs
blender -b platform/art/island-world-r12/route-authored.blend --python platform/scripts/art/island-world-r12/render_route.py -- --out D:/prototype1/review/2026-10-12_island-world-r12/route-qualified
python platform/scripts/art/island-world-r12/verify_route.py --review D:/prototype1/review/2026-10-12_island-world-r12/route-qualified
```

Packing retains topology and float positions so the tiny buoy and large coastline both keep identity roots without quantized wrapper transforms. Checker verifies the actual compressed GLB, manifold edge valence, ten+one connected components, identity names, clearance, payload and total route allocation. Original model provenance and each of fifteen offline PNGs are SHA256 pinned. First-look pictures remain in `route-first`, superseded by `route-qualified`.

Offline views include four catalog angles, six desktop stops, Meadow/Fog phone views, forward/reverse route diagnostics and the marker close view. The surrounding review water is not exported. Foreground islands/actors and runtime fog are absent, so these prove shape and placement only. Actual browser tour/return/retry behavior and foreground projection remain separate integration checks; this is not an Owner review deck or completion of the remaining authored worlds.
