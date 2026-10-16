# Native earned details: Tumtum, Tao and Mok

These original accessory packages preserve the approved base characters, costumes, textures and animations. They add small pastel enamel details instead of replacing a body or painting a second costume. There is no new reward logic and no paid generation.

| Character | Detail | Bytes | Triangles | Draws / textures |
| --- | --- | ---: | ---: | --- |
| Tumtum | Hat moonflowers/leaves, apron blossom, seed satchel | 16,144 | 1,472 | 1 / 0 |
| Tao | Moon/star cap badge, piping/buttons, pearly shell accents | 13,492 | 924 | 1 / 0 |
| Mok | Curled mist tuft and star details | 4,228 | 356 | 1 / 0 |

Each directory contains an editable native Blender file, a packed runtime candidate and an exact hash/budget manifest. The Blender file contains only the authored detail mesh and its supporting rig, never the base body or textures. The recipe imports a supplied decoded approved base to fit details against its real surface. Base hashes in manifest.json identify the exact qualification inputs.

## Binding

Tumtum uses Head, Spine01 and Hips. Tao uses Head, Spine02 and Spine. Their copied hierarchy, mesh bind transform and inverse-bind matrices match the approved base exactly. Runtime must use the existing strict named-joint binding helper; retain the base on any mismatch. Do not normalize the accessory independently.

Mok is unskinned. Call MokReaction.attach(accessory) while the base is still in world rest space, before scaling/positioning the character. This preserves the authored world placement while following the reaction root. Do not bake a second -0.85 offset. The accessory does not change Mok's existing expressions.

## Reproduce

From platform, supply absolute paths to base and output:

1. Decode the shipped base using scripts/art/characters-r2/decode_for_inspection.mjs.
2. Run Blender background: `blender -b -t 2 --python scripts/art/native-companion-r12/author_accessories.py -- --name tumtum --base <decoded-base.glb> --out <absolute-output>`.
3. For Tumtum/Tao: `node scripts/art/native-companion-r12/pack_accessories.mjs <raw.glb> <shipped-base.glb> <decoded-base.glb> <bound.glb>`.
4. Pack the bound GLB with gltfpack v0.25 `-cc -kn -vpf`. For Mok pack raw directly. Default integer position quantization changes the mesh bind matrix and must not be substituted. The graft also transforms normals with the inverse transpose and tangent directions when the source bind space differs.
5. `node scripts/art/native-companion-r12/check_accessories.mjs tumtum <shipped-base.glb> <packed.glb> <manifest.json>`.
6. Decode the packed candidate, then run render_accessories.py with `--name`, `--base`, `--accessory`, `--out` for rest angles and existing animation sample renders.

CPU qualification checks the hard byte/triangle/draw/texture budgets and exact mesh/bone/inverse bind matrices, then samples every base clip at five phases plus three idle transition blends. Tumtum: 45 samples; Tao: 69. Mok has one static geometry check; its animated parent behavior belongs to runtime integration tests. Finite bounds do not prove animation contact or visual acceptance.

Offline packed render evidence: review/2026-10-13_earned-accessories-a2. Browser/device/completion wiring/scene total budgets remain Relief gates. No preview merge or deploy has happened in this branch.

Current baseline only: http://127.0.0.1:5231/login?look=cel (excludes these candidates). Synthetic password all roles: LocalDemo!2026. Student choice: demo.student.ready. Adult choice: demo.parent.a@example.test, demo.teacher.a@example.test, demo.admin.a@example.test. Auth and role flows unverified in this asset-only handoff. After integration inspect earned completion gating, paused/reduced motion, character fit throughout action transitions, and baseline fallback on accessory failure.
