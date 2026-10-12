# Authored compact guest station

This is a distinct compact layout for the guest Train and shared lobby station. It reuses the project's editable repaired station building and canopy from the POSN Train native source. Their separate measured placements preserve the guest's existing track and Captain Tao clearance. The original guest rail, sleepers, rail chairs and one approach lantern remain. A deliberate sixteen-handle shore fits the compact platform; no random scenery or new textures are added.

The native source is `platform/art/island-world-r12/guest-train-authored.blend`, scene `Guest Train R12 Authoring`. Hidden original pavilion, foliage and spare props remain editable but are excluded from export. The architectural source objects are baked at identity transforms after fitting: house uses T(-1.7,2,.31) × S(.78) × T(-2.9,-3.7,0); canopy uses T(1.7,1.7,.31) × S(.82) × T(-7.3,-1.75,0), in Blender Z-up coordinates. Explicit triangular front/rear cream wall panels close an inherited gable opening found in the first packed camera views. The canopy remains intentionally open.

`guest-train-delivery.blend` holds two palette batches under the identity root `guest-train-environment`: `guest-train-ground` and `guest-train-decoration`. Source vertex colors are preserved, including the repaired roof palette. The final packed model is 71,208 bytes,6,049 triangles,2 draws and zero textures. Existing guest five-car cast/boat/traveller plus the4,500 route reserve is53,519 triangles, giving59,568 total under the unchanged60,000 Low cap. This is not the different POSN four-car allocation. Local environment limits are6,480tri/100KiB/3draw; no cap is increased.

Three.js actor anchors stay unchanged: Tao(-.45,.27,2.7), radius.6 protected contact disc; moving train group(-2.7,.48,.45), scale.65, existing clippingX±4.6. The exact packed check raycasts49 Tao foot-disc samples against all scenery. This checks ground and overhead obstruction, not the dynamic train or browser projection.

Reproduce from the worktree with the local Blender5.2 executable:

```powershell
blender -b platform/art/island-world-r12/guest-train-authored.blend --python platform/scripts/art/island-world-r12/export_guest_train.py
blender -b platform/art/island-world-r12/guest-train-delivery.blend --python-expr "import bpy; bpy.context.window.scene=bpy.data.scenes['Guest-Train-Delivery']; bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)"
python platform/scripts/art/island-world-r12/pack_guest_train.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
node platform/scripts/art/island-world-r12/check_guest_train.mjs
blender -b --python platform/scripts/art/island-world-r12/render_guest_train.py -- --out D:/prototype1/review/2026-10-12_island-world-r12/guest-train-qualified
python platform/scripts/art/island-world-r12/verify_guest_train.py --review D:/prototype1/review/2026-10-12_island-world-r12/guest-train-qualified
```

The offline renderer imports the decoded exact packed artifact, using only the established Meadow review lights/camera/world. Four catalog views and original settled guest arrival/demo PC/phone cameras expose the architecture. Phone arrival deliberately crops the island edges under the unchanged camera. Actors, dynamic train, captions and runtime fog are absent; actual guest/lobby composition remains a separate browser gate. The original first-look images and two native layout milestones remain preserved locally. Commit final authoring/delivery, packed artifact, manifest/provenance and reproducible scripts only; raw/decoded exports and layout milestones stay ignored.
