# Wun earned accessory — A2

Original, hand-placed longan blossoms, golden fruit and fitted leaf cape. Rose,
lilac and cream blossoms distinguish the earned form without repainting Wun or
changing the approved cel lighting. No textures, random particles or duplicate
base geometry. Runtime delivery: `apps/web/src/features/auth/journey/assets/earned-r12/wun.glb`.

The source library retains the original reference and rig for reproducible fit.
The delivery library contains only the accessory and compatible rest skeleton.
Neither source library is loaded by the website. `wun-manifest.json` identifies
the actual base and accessory hashes; `pack-report.json` records draw/triangle
counts. Runtime must graft onto the original named bones before scaling the base.

From `platform`, using Blender 5.2 and gltfpack 0.25:

```text
blender -b art/native-companion-r12/wun/wun-source.blend --python scripts/art/native-companion-r12/author_wun.py --python scripts/art/native-companion-r12/export_wun.py
node scripts/art/characters-r2/decode_for_inspection.mjs apps/web/src/features/auth/journey/assets/characters-r2/wun.glb /tmp/wun-base.glb
node scripts/art/native-companion-r12/pack_accessories.mjs art/native-companion-r12/wun/wun-raw.glb apps/web/src/features/auth/journey/assets/characters-r2/wun.glb /tmp/wun-base.glb art/native-companion-r12/wun/wun-bound-raw.glb
gltfpack -i art/native-companion-r12/wun/wun-bound-raw.glb -o art/native-companion-r12/wun/wun-packed.glb -cc -kn -vpf -r art/native-companion-r12/wun/pack-report.json
node scripts/art/native-companion-r12/check_wun.mjs
```

The bind packer preserves original mesh space, joint names and inverse matrices;
it transforms positions, normals and tangents consistently. Float position packing
keeps the strict original bind contract. The checker tests 61 rest/action/blend samples, original rest joint compatibility,
finite animated geometry and eye clearance, including the stronger A1 reactions.
Raw/decoded GLBs and pose JSON are ignored intermediates. Offline packed front,
side, back and top inspection: `review/2026-10-13_wun-earned-a2` (not an app QA gate).

Completion is determined by the existing canonical module-completion contract.
This art does not grant XP, write progress, or infer completion from percentages.
