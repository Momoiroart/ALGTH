# Explorer clothing data mask

A7 earned clothing adapter; runtime wiring belongs to Claude. No GLB or shader changes.

## Sampling contract

`platform/packages/lantern-art/assets/models/explorer-clothing-mask.png` is native-atlas 1024 RGB: R shirt, G navy trousers/footwear, B zero. White star, skin, hair and all other original paint remain unselected. Black speckles in the lower garment are retained source paint, not a promise of a texture repaint. Default/no earned dye must leave the original material unchanged.

Use `NoColorSpace`, `flipY=false`, **NearestFilter for min/mag**, `generateMipmaps=false`. Apply the base map UV transform exactly once: offset [0.00000799999998,0.00000101327896], scale [16.0032635,16.0035343]. Sampling an already transformed base-map UV needs no second transform. Dye only the selected channel, preserving shading; colour arithmetic belongs in linear space. Do not multiply all of Material_0. Do not use linear mask filtering: it produces small fringe weights across the white-star/dark-paint atlas boundaries. Base colour texture filtering is unchanged.

PNG transfer 22,310 bytes; conservatively 4 MiB RGBA GPU allocation without mipmaps for the one active character. The rejected 512 version produced visible seams; 1024 preserves atlas precision. No geometry/draw-call increase.

## Reproduce (CPU only)

Requires Python NumPy/Pillow, installed web dependencies, and the tracked `platform/scripts/art/journey/unpack.mjs` helper (present on this branch). From the platform root, these commands reproduce the artifact and offline projections:

```powershell
New-Item -ItemType Directory -Force ../../review/explorer-mask-rebuild | Out-Null
node scripts/art/journey/unpack.mjs packages/lantern-art/assets/models/explorer.glb ../../review/explorer-mask-rebuild/explorer-decoded.glb
python scripts/art/explorer-clothing/build.py --decoded ../../review/explorer-mask-rebuild/explorer-decoded.glb --out ../../review/explorer-mask-rebuild
python scripts/art/explorer-clothing/verify.py ../../review/explorer-mask-rebuild packages/lantern-art/assets/models/explorer.glb
python scripts/art/explorer-clothing/project.py ../../review/explorer-mask-rebuild
```

The builder selects painted clothing using seven interior samples per face and the largest welded connected surface, then intersects atlas coverage with original purple/navy paint. It does not classify body parts by height. Two protected dark atlas texels are excluded explicitly. The source is pinned in verify.py; changing artwork requires a fresh surface inspection rather than blindly reusing these palette rules. Mesh topology, rig, morphs and all nine clips are unchanged because explorer.glb is byte-identical.

Verification: 708,526 nearest surface UV samples have zero protected-paint overlap; atlas-level protected-paint check also passes. Six offline structural/artifact checks pass. CPU projections compare original/mask/contrasting dye in front/back/side; they are not browser or Relief acceptance evidence. Dated final sheets: review/2026-10-14_explorer-clothing/reproduced/*-pixel-*.png. Relief must inspect the integrated earned-colour flow before acceptance.
