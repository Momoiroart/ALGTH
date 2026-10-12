# R12 qualified character normal repair

Wun, Mok and Tao retain their approved geometry, UVs, skins, clips, paint, texture codec and samplers. The body shading defect survives texture-free clay comparisons with the actual runtime material (`flatShading:false`, no normal map or shader override). It therefore cannot be classified as atlas damage alone. Wun mint body, Mok lavender cloud lobes and Tao green cheeks/feet now use a locally reconstructed normal field. Face features, clothes, shell, sprout and basket boundaries are protected. Tumtum was inspected but its marginal candidate is **not adopted**.

`character_normals.py` contains the exact per-character colour/coordinate masks, protects one triangle ring at their boundaries, groups identical positions with identical skin weights, reconstructs area-weighted normals, and performs two bounded 0.4 normal-field smoothing passes across neighbours within 60 degrees. No vertices move. Protected normals are re-encoded from the original values with at most 1/(2*32767) component error; the entire original normal payload is retained too. Normalized Int16 normals use an 8-byte aligned stride. `compress_character_normals.mjs` compresses only that appended buffer using Meshopt ATTRIBUTES version0 and checks exact decoded bytes with the runtime Three decoder. It never repacks the original data.

## Reproduction

Requirements: Python Pillow/numpy, Node and the existing pinned meshoptimizer1.1.1 encoder. The encoder path may be overridden using MESHOPT_ENCODER_URL. No Blender is needed for the repair itself. Baselines are the character files at feature commit `fa3854cb` (before this repair); preserve them as `{wun,mok,tao}-current.glb` in an ignored working directory. Extract with a binary-safe API such as Python `subprocess.check_output(['git','show','fa3854cb:platform/apps/web/src/features/auth/journey/assets/characters-r2/wun.glb'])`; do not use Windows PowerShell text redirection for GLBs.

For each friend, from platform:

```text
node scripts/art/journey/unpack.mjs <work>/<friend>-current.glb <work>/<friend>-decoded.glb
python scripts/art/characters-r2/character_normals.py --name <friend> --source <work>/<friend>-current.glb --decoded <work>/<friend>-decoded.glb --out <work>/<friend>-masked.glb
node scripts/art/characters-r2/compress_character_normals.mjs <work>
```

The last command packs all three. Expected exact delivery hashes, preserved prefix/document hashes, counts and costs are in `apps/web/src/features/auth/journey/assets/characters-r2/normals-r12.json`. Active POSN copies are byte-identical. Retired runtime/characters assets are not consumers and stay preserved.

Validation: controlled lit/clay front/quarter/back pairs and Wun idle/count/hop/wave plus Tao idle/load/timetable/wave pairs at 25% and70% of each clip, using actual runtime loader/materials; no API calls. Evidence: `review/2026-10-13_character-surfaces-r12/{masked-comparison,animation-comparison}`. These sampled pose images establish the scoped normal improvement, not full-world/mobile/motion acceptance. Geometry and every clip byte remain identical, which is also checked independently of visual comparison. Fresh still portraits use the existing decoded-runtime Blender render/encode scripts.

Transfer change: Wun +56,908B, Mok +41,828B, Tao +84,300B = +183,036B before portrait changes. Textures, triangles and draw calls are unchanged. Existing full-tour 5MiB and live24MiB texture budgets remain enforced; they are not raised. This does not claim every source paint mark or sculpted crease is repaired.
