# R15 authored material response and working nooks

This is a bounded improvement to three shared islands, not completion of the full environmental art request. Original silhouettes, character locations and activity clearings remain. Meadow gains a small sorting bench/tray beside its existing picking crate. Train gains a timetable sign and two wrapped parcels beside the building. Garden geometry is unchanged.

## Measured delivery

| Island | Prior bytes | Final bytes | Triangles | Draws | Textures | Full Low geometry |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Meadow | 98,976 | 97,812 | 20,163 | 2 | 1 | 58,829 / 60,000 |
| Garden | 354,632 | 355,876 | 26,908 | 21 | 2 | Existing allocation unchanged |
| Train | 71,208 | 71,912 | 6,458 | 2 | 1 | 59,977 / 60,000 |

Each new response atlas is 24 x 4 pixels, 277 encoded bytes and conservatively 512 RGBA bytes including mips. It carries authored roughness/metalness classes for earth, timber, foliage, fruit, metal and glazed paint. It is **not** a detailed base-colour or normal texture. Meadow/Train previously flattened their entire material response to roughness .86; they retain vertex-colour paint and now have distinct surface response. Garden's existing 1024-square paint is pixel-identical (RGBA SHA256 `d1936433799aae18a224437c5e9ffbba246f73ef232a1345945d6b3d5edbfb84`). Existing base-colour data and imported normals are not deliberately edited.

Meadow's former local 20,000-triangle target becomes the measured 20,163 for this candidate; the 60,000 full Low cap does not change. Train adds 440 triangles and native import omits 31 degenerate input triangles, resulting in 6,458. Its old local 6,480 ceiling and full Low cap both still hold. Draw calls remain unchanged.

`verification.json` pins final packed/source hashes and contact results. 181 Meadow and 49 Tao foot/clearing rays pass; maximum errors .000251m and .002481m. Garden has no new geometry or contact claim. Dynamic train/actor animation and browser projection remain the parent integration gate.

## Editable sources and reproduction

- `*-materials.blend`: native imported accepted geometry plus editable response atlas/material nodes.
- `meadow-detailed.blend`, `train-detailed.blend`: individually editable, explicitly placed original bench-cage parts. The source scenes loaded from existing authored libraries are retained for provenance.
- `*-packed.glb`: exact runtime copies.
- `*-surfaces.json`, `*-detail.json`, `*-pack.json`: assigned classes, authored work and pack counts.
- Scripts live in `platform/scripts/art/island-world-r12/`.

To reproduce from the baseline, extract each `platform/apps/web/src/features/auth/journey/assets/island-world-r12/{meadow,garden,train}.glb` from revision `f41489ce` into a temporary packed file using a binary-safe Git API/subprocess. Decode with `scripts/art/journey/unpack.mjs` into this folder's `{name}-input.glb`. Then run Blender background `refine_materials_r15.py -- --island <name>`. For Meadow and Train run `detail_nooks_r15.py -- --island <name>`. Pack `*-raw.glb` with pinned gltfpack 0.25 `-cc -kn -r <name>-pack.json`; no simplification is applied in this step. Run `check_materials_r15.mjs` from the platform working directory.

For native inspection decode each packed GLB to `*-inspect.glb` and run `render_materials_r15.py -- --island <name>`. This produces four angles of the exact packed result. The native studio light is an inspection rig, not a claim of browser lighting parity.

## Inspection and known limits

All twelve final views were inspected: reference, side, opposite and top for each island, under `review/2026-10-13_materials-r15/`. Meadow sorting nook is grounded beside the crate, with its tray partially hidden by the tree from top view. Garden retains its repaired seams, rows, arch and clear work space. Train's first parcel placement incorrectly landed on the roof; corrected using an explicit low landing assertion and moved clear of the rail corridor. Final parcels sit beside the building. This was caught during native inspection before runtime delivery.

The world still uses restrained, sparse scenery. Richer terrain detail, character surface improvement and full action choreography are not claimed here. No new paid generation, downloaded asset, random/procedural scatter, lesson access or progress change. Parent owns browser/device integration and the canonical numbered review deck.
