# Shared train and explorer, A3

`@algorithmics/lantern-art/models` is the single URL inventory for the login, island previews and lesson renderers. `SHARED_MODEL_URLS.engine`, `.carriage`, `.traveller` point at the three files beside this document. Courses no longer carry duplicate train or explorer GLBs.

The train keeps the authored overnight identity, now with 1024px WebP rather than the login's 512px ETC1S atlas. The cart keeps the qualified login LOD for repeated instances. Engine: 7,917 triangles; cart: 3,138. WebP quality6 fits the complete optional-tour budget; quality8 candidates are retained in ignored `review/2026-10-13_a3-shared` for Relief's texture comparison. This is a delivery candidate, not visual approval.

Explorer keeps the exact revised A1 geometry, paint, normal repair, skin, happy/puzzled morphs and reaction clips. Walk/run are transferred from the original Luau model only after matching24joint names, hierarchy, local bind transforms and inverse bind matrices. A compact animation-only donor avoids copying unrelated clips. Across31samples per clip and24joints the maximum position error is0 and quaternion error is5.97e-8radians. Final348,960bytes stays below350KiB. The complete existing binary remains an unchanged prefix.

## Reproduce

Use gltfpack0.25. Manifest records original atlas hashes, flags and the explorer source SHA. Recover the old Luau source by Git blob381c7373859e0d796cd15a8dd226fde02392c443 (write binary through a binary-safe Git API, not PowerShell text redirection).

1. Encode engine/cart from the pinned `review/2026-10-12_overnight-art/derived/*-atlas.glb` using each manifest flag array.
2. `node scripts/art/journey/prepare-locomotion.mjs ORIGINAL.glb locomotion-only.glb`
3. `gltfpack -i locomotion-only.glb -o locomotion-packed.glb -cc -kn -af 30`
4. `node scripts/art/journey/share-locomotion.mjs A1-TRAVELLER.glb ORIGINAL.glb explorer.glb locomotion-packed.glb`

The transfer command refuses skeleton mismatch or altered locomotion. It never overwrites an existing walk/run clip. `scripts/art/journey/shared-models.test.mjs` checks fingerprints, WebP, finite animated bounds, moving feet, loop closure and the size cap. Existing scene tests still enforce actual Low triangle budgets, per-stop GPU memory, total tour transfer and abort/disposal behavior.

## Integration

Preserve both `./models` and Claude A5 `./revised` exports when integrating package.json. The root A1 asset test has a one-function resolver update for `shared/` paths; keep its newer reaction assertions. The package contains the revised A1 explorer candidate, so A1 reaction review still applies. Legacy app-local train-r2/engine/cart and traveller files are now unused and are left for the coordinated A4 source cleanup; they are excluded from the eager runtime glob.

Builder verification:52tests in7affected files passed; TypeScript passed using a temporary exact-subpath alias because this isolated worktree reuses master node_modules links. No browser, DB, physical device or hosted acceptance was performed. Relief must compare the shared train texture at lesson size and explorer walk/run plus all reactions before the Owner gate.

Local baseline (does not yet contain this branch): http://127.0.0.1:5231/login?look=cel . Synthetic password for all roles: LocalDemo!2026. Student sign-in: demo.student.ready. Parent/teacher/admin sign-in choice: demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test. All role flows unverified for this candidate. Inspect same engine/cart and explorer identity across login and lessons after Relief builds it.
