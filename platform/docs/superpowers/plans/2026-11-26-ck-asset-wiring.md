# Coding Knight Asset Wiring Plan

**Goal:** Finish the current Coding Knight asset wiring without admin work or a master merge.

**Already wired:** rebuilt board tiles, module/lobby images, L10 scenes, star plates, and redesigned Tumtum (`tumtum-redesign.glb`) with its retargeted walk.

**Still open:**

1. **Mok redesign wiring**
   - The new Mok is already the approved cloud-cat look.
   - It stays a floating character, not a humanoid rig.
   - Wire `mok-redesign.glb` in place of `characters-r2/mok.glb`.
   - Preserve the existing whole-group float motion and run the journey asset tests.

2. **Verification**
   - Rerun the workspace typecheck that did not return from the previous pass.
   - Browser-check Tumtum and Mok animations.
   - Recheck the rebuilt Coding Knight art at phone width.
   - Update `manifest.json` and provenance only after those checks pass.

3. **Repository cleanup**
   - Commit the `gltfpack` dependency and lockfile if the tool is retained.
   - Recalculate the devlog progress rings.

**Out of scope:** teacher/admin lane, student preview, production deploy, and master merge.
