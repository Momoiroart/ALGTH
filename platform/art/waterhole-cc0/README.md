# Waterhole CC0 rocks (30 October 2026, early C-art)

The delivered Waterhole (`../waterhole-final`) with its six Sketchfab CC BY sandstone
meshes replaced by CC0 Poly Haven Namaqualand boulders 03, 04 and 05. Nothing else
in the scene changed; this is not the refined Waterhole bake and adds no scenery.

- `swap_cc0_rocks.py -- --download <folder>` keeps each old rock's yaw, world bounds
  and grounding (sunk 6% into the slope), welds and reduces the scan to 78-88
  triangles, keeps one shell, and paints it with the project rock palette cell.
  `rock-swap.json` records each placement, triangle count and download hash.
- `deliver_waterhole.py -- --folder waterhole-cc0` rebakes the 2K atlas and exports;
  `pack_milestone.py` packs full and Low with the earlier flags.
- Full 36,676 triangles (+102), Low 20,171. QA: no errors; warnings identical to
  `../waterhole-final`.

Views: `hero/side/opposite/top.png` and `rocks-cliff/rocks-shore.png` (source),
`delivered[-low].png` and `cast[-low].png` (decoded exports with Nana and the hop Pong).
Credits and licences: `CREDITS.md`; full provenance in `../safari-delivery/provenance.json`.
