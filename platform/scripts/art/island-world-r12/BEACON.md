# Home Beacon authored refinement

Editable source: `art/island-world-r12/beacon-authored.blend`, named scene `Home Beacon R12 Authoring`. Refines our existing native keeper cottage/lighthouse: separated roof tiles, closed gables, deliberately shaped rounded shoreline, branching arrival path and smooth closed foliage. No runtime terrain generation or random scattering. Lighthouse origin and the four runtime reunion lights remain unchanged; no progression states are baked into the asset.

Run Blender 5.2 in a fresh background process on the saved source with `export_beacon.py`, then `python scripts/art/island-world-r12/pack_beacon.py --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe`, then `node scripts/art/island-world-r12/check_beacon.mjs`. Fresh process avoids Blender suffixing delivery object names from an earlier export. `render_beacon.py -- --out <review-folder>` renders the decoded exact packed geometry from four angles with the existing art-review lighting.

Packed SHA256: e2fd2b951311cddca3140b54c3c6ffa1ff20ca6cc0d480b963ee2ea82f39ab64. 62,512 bytes, 8,551 triangles, 3 draws, zero textures. 196 sampled rays around the reunion-light footprints pass within .005 units of the existing .27 ground height. These are sampled geometry checks, not continuous collision or browser acceptance.

Four-angle inspection caught missing cottage gable faces; the corrected final images are preserved under `review/2026-10-13_beacon-r12/closed-gables`. Earlier `native` images remain diagnostic. The matching loading picture is encoded directly from the final packed render, with model/image hashes recorded alongside it. Browser framing and real interaction qualification remain separate.
