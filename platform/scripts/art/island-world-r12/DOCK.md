# Authored harbor landing

The shared guest/lobby Dock preserves the crafted native pier, ropes, mooring caps, cleat, crate and lanterns from the original project Dock. Its revised editable coastline has a deliberate eastern boat inlet; a continuous stone ribbon connects the tapered landing stair. Rounded leaf volumes reuse the project Meadow's native leaf control cages, composed over the preserved coastal trunks. The lifebuoy now has a timber stand and hanging peg. No random scenery, new paid generation or textures are used.

Source: `platform/art/island-world-r12/dock-authored.blend`, scene `Harbor Dock R12 Authoring`. Original source remains untouched in `review/2026-10-12_props-r3/authored-final/dock/dock-authored.blend`. Hidden old leaves/scattered filler are preserved in the editable scene, excluded from export. The source's sixteen explicit coastal handles are recorded on each shore mesh. `dock-delivery.blend` contains the final two palette batches under identity `dock-environment`, including `dock-ground`.

The compact lobby is the limiting composition: Garden26908 + Tumtum14775 + boat1772 + water2 =43457 triangles before Dock. The final Dock adds13368 for56825 Low, under60000. It is78860 bytes,2 draws and0 textures (limits14000/120KiB/3draw). Shared cameras and actor transforms remain unchanged. The guest target is local(0,1.35,1.2); lobby camera(8,6,13), orZ17 on narrow aspect, targets(0,1,-1), FOV40. The lobby friend stays(-1.2,.27,.9), height2.1; boat stays(3.7,.05,1.1), scale.8/yaw−.4. The separate companion island stays(-2,−.15,−8.5), scale.85.

Native corrections were driven by actual geometry: old landing steps and the left lantern intruded on the fixed friend disc, so the steps taper toward the path and the lantern moves .6m west. Two eastern shore handles and their small flower/reed pocket were set back to clear the real packed boat. Checks cover49 friend-disc rays and2659 low-hull vertex samples across five full idle bob/roll poses. They do not claim a continuous collision solver or actual browser acceptance.

Run from the worktree (`blender` is the local Blender5.2 executable):

```powershell
blender -b platform/art/island-world-r12/dock-authored.blend --python platform/scripts/art/island-world-r12/export_dock.py
blender -b platform/art/island-world-r12/dock-delivery.blend --python-expr "import bpy; bpy.context.window.scene=bpy.data.scenes['Dock-Delivery']; bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)"
python platform/scripts/art/island-world-r12/pack_dock.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
node platform/scripts/art/island-world-r12/check_dock.mjs
node platform/scripts/art/island-world-r12/check_dock_berth.mjs
blender -b platform/art/island-world-r12/dock-authored.blend --python platform/scripts/art/island-world-r12/render_dock.py -- --out D:/prototype1/review/2026-10-12_island-world-r12/dock-berth-qualified
python platform/scripts/art/island-world-r12/verify_dock.py --review D:/prototype1/review/2026-10-12_island-world-r12/dock-berth-qualified
```

The renderer reuses only the accepted Meadow review lights/camera/world, imports the decoded exact packed Dock, and captures four catalog angles plus original guest/lobby desktop/phone cameras. Companion characters, boat, secondary island and runtime fog are absent; runtime composition remains a separate browser gate. The phone guest camera deliberately shows a closer, partially cropped landing. First-look and pre-berth pictures remain locally preserved/superseded. Final native/delivery files, packed artifact, manifests and reproducible scripts are committed; layout milestones and raw/decoded intermediates stay ignored.
