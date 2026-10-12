# Lantern Isles props R3

Original local Blender art, authored for the 12 October 2026 Owner request for more detailed, stylized, cute island props. No external models, images, fonts, paid generation, uploads or textures. This pack retains the established teal, honey wood, cream, leafy green and lantern-gold palette.

## Delivered contracts

`apps/web/src/features/auth/journey/assets/props-r3/` contains six complete islands and one reusable lesson library. All GLBs are Y-up, metres, static, meshopt compressed, with original world origins. Each island has one vertex-colour PBR mesh and one emissive lantern-core mesh. There are no texture allocations. Do not replace the current revised train engine, cart or characters.

| File | Purpose and authored details | Triangles | Bytes |
| --- | --- | ---: | ---: |
| dock.glb | Pier boards, crossbeams, piles, rope wraps/sags/coil, cleat, supported life ring, stepping path, lantern posts and slatted delivery crate | 10,786 | 69,628 |
| meadow.glb | Layered fruit trees, tiled market roof, scalloped valance, fruit sign, woven baskets, stacked longan, shelf and crate | 9,832 | 75,392 |
| garden.glb | Three edged soil beds, corner caps, furrows, peripheral seedlings, potted herbs, potting bench, watering can and garden fork | 9,402 | 68,332 |
| train.glb | Open tiled pavilion, column sockets/braces, double clock, benches and luggage, paved platform, sleepers, rails and rail chairs | 5,954 | 56,812 |
| fog.glb | Quiet stream, moss stepping stones/boulders, mushrooms, ferns and lantern wayfinding stones; visible mist remains runtime controlled | 6,986 | 41,544 |
| beacon.glb | Striped tapered lighthouse, framed windows, balcony rail, lamp cage, seamed copper roof, weather vane and clapboard keeper cottage | 10,407 | 76,324 |
| station-library.glb | Five named reusable meshes: station-building, canopy, detector, plants, signal; one shared vertex-colour material | 9,848 | 99,416 |

Six-island download: **388,032 bytes**. Library: 99,416 bytes. Counts and SHA-256 pins are generated in `assets/props-r3/manifest.json`; treat that as the authoritative binary ledger.

Island footprint is approximately x −5.13…5.18, z −4.25…4.41. Grass is y .237; stone shelf bottom is y −.43 (dock piles reach −.50). Highest points: dock 3.074, meadow 2.956, garden 2.365, train 3.310, fog 2.956, beacon 4.850 metres. The footprint fits inside the old water disk. The centre remains free for friends.

Garden soil centres are `(x, y, z) = (x, .445 + .09 × row, .95 − 1.2 × row)` for rows 0…2; the check script raycasts the actual exported mesh at x 1.2. The runtime seed and walking logic can keep those existing coordinates. Peripheral seedlings leave the working seed positions clear.

Train track is centred at z .45, with rail tops y .5475 and x −4.475…4.475; the pavilion is behind the moving train, centred at z −1.55. Keep the current engine/cart fitting and clip planes. Tao's established foreground position stays clear. The library parts each remain centred in authoring space; `trainStation.ts` fits each named part by width. Its geometry copy must retain `color`, and the final lesson material must enable `vertexColors`.

## Reproduce

Run from the task worktree's `platform/` directory. Use the installed Blender executable and pinned local gltfpack 0.25. Substitute a fresh ignored dated review directory. The generator writes raw GLBs and separately saves editable object-level `.blend` files before runtime merging.

```powershell
$blenderExe = 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe'
$packExe = 'D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe'
$artReview = 'D:/prototype1/review/2026-10-12_props-r3'
& $blenderExe -b -t 4 --factory-startup --python-exit-code 3 --python scripts/art/props-r3/build_props.py -- --out "$artReview/raw" --review "$artReview/authored"
python scripts/art/props-r3/pack.py --raw "$artReview/raw" --out apps/web/src/features/auth/journey/assets/props-r3 --gltfpack $packExe
node scripts/art/props-r3/check.mjs
New-Item -ItemType Directory -Force "$artReview/decoded" | Out-Null
Get-ChildItem apps/web/src/features/auth/journey/assets/props-r3/*.glb | ForEach-Object { node scripts/art/journey/unpack.mjs $_.FullName (Join-Path "$artReview/decoded" $_.Name) }
& $blenderExe -b -t 4 --factory-startup --python-exit-code 3 --python scripts/art/props-r3/inspect_props.py -- --assets "$artReview/decoded" --out "$artReview/final"
python scripts/art/props-r3/contact_sheet.py "$artReview/final"
```

`pack.py` uses error-bounded meshopt simplification only for the denser meadow/train. It preserves clean roof/prop silhouettes and named nodes, never aggressive ratio-only decimation. Original editable milestones retain every detail. Material colours are baked to vertex attributes, while the lantern cores keep their emission.

`check.mjs` loads the actual compressed files with Three.js/MeshoptDecoder. It verifies hashes/lengths, triangle and draw counts, empty image/texture arrays, finite world-space footprints, vertex colours, the five named single-mesh library parts and garden surface coordinates. It is a fast asset contract, not a substitute for assembled runtime budgets or application screenshots.

## Offline evidence and limits

`D:/prototype1/review/2026-10-12_props-r3/final/<island>/` holds transparent 768px reference (−45° azimuth / 55° elevation), side (0° / 12°), opposite (225° / 35°), top (−90° / 88°), plus a 1024px map image (−55° / 38°). These render the actual shipped GLB after decoding meshopt, not a higher-detail source. `inspection.json` identifies the decoded geometry and bounds. The library is spread apart only for its inspection pictures; GLB transforms remain unchanged.

Earlier overlit and intermediate material/geometry renders, raw GLBs and milestones are preserved under the same dated review root. `authored-final/` contains editable milestones; `buoy-revision/dock/` supersedes the initial dock milestone by adding its life-ring support; `moss-revision/fog/` conforms the moss to the boulder surface. `dock-before-support/` and `fog-before-moss/` preserve the earlier pictures. Final transparent references are also suitable for map/Lite illustrations.

These are offline art checks only. Parent GPT owns runtime wiring, full assembled budgets, current build/version checks and the accepted Thai/English PC/tablet/phone review deck. No signed-in, hosted, physical-device, access-control or lesson behavior acceptance is claimed by this pack.
