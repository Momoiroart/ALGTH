# Revised r2 flat-Garden sprite return ? 13 October 2026

The seven runtime WebP files (six sheets and poster) now come from the **current r2 Tumtum**, not the historical G1 model described below. The unchanged atlas rectangles, 65 frame samples and Director durations preserve the existing flat Garden integration. `manifest.spriteSource` and `r2-verification.json` pin the exact revised source.

`r2_render.py` renders the decoded shipped model and its existing idle/plant/fits/look actions. Dig and plant split the planting action at the same pose; drip uses its neutral tending gesture. The torso bow is softened to 25% for flat readability under the hat, while the arm/tool action stays intact. The revised source identity, geometry, paint and rig are unchanged. Every finite final frame equals the idle poster, and dig end equals plant start byte-for-byte before encoding. No success cue is embedded in the neutral actions.

Reproduce with Blender: decode `apps/web/src/features/auth/journey/assets/characters-r2/tumtum.glb` using `scripts/art/characters-r2/decode_for_inspection.mjs`, then run `r2_render.py --file <decoded.glb> --out <frames> --size 192 --manifest packages/lantern-art/assets/tumtum/manifest.json`. Pack with `python scripts/art/tumtum/r2_pack.py --frames <frames> --assets packages/lantern-art/assets/tumtum --source apps/web/src/features/auth/journey/assets/characters-r2/tumtum.glb`.

Builder checks cover frame containment, the five exact pose joins, source hash and the existing 600 KB sprite budget. These offline renders are not the Relief application gate. Historical `tumtum.glb`, `.blend`, turnarounds and their metadata below remain until Claude's A8 cleanup; the new sheets do not use them. Lite/reduced motion uses the revised still supplied by Claude A5.

---

## Historical G1 source record (superseded for sprite runtime)

# Tumtum G1 — model and matched sprite assets

Builder: GPT. This is the one-character spike assigned by Relief on 10 October 2026 at 23:13. **Identity acceptance and renderer choice remain Owner gates.** The approved flat `FriendArt` SVG master is unchanged. No Garden, Director, course evaluator, lesson data or authentication code changes are included.

## Source and spending

One private Meshy T2 smart-topology / 2K / GLB attempt used our approved isolated master. Task `01a126b7-aa7a-7613-9512-23d3a73523cb` consumed **15 credits**; confirmed balance **839 → 824**, leaving **285 of the shared overnight 300** at this handoff. No retry, paid remesh, auto-rig or animation job ran. See `provenance.json`.

The starter preserved the front identity but produced a flattened face/profile and a raised hat seam; cleanup introduced broken shading. Per the approved fallback, the final geometry is **original local Blender primitives**, hand-authored from the approved SVG palette/silhouette. No generated geometry, third-party art, private school data or external texture enters the final asset. The rejected starter and its inspection/cleanup milestones remain under `D:/prototype1/tmp/tumtum-g1/`, outside the runtime/repo payload.

`tumtum.blend` is the editable source. `platform/scripts/art/tumtum/model.py` rebuilds its geometry; `build.py` authors the hand rig, clips, exports and renders. Both GLB and sprites come from that same model, rig and fixed orthographic camera. P2 49 adds three original straw crown strokes and the darker brim edge to the same mesh; `toon.py` bakes the master #715348 Freestyle outline into sprites only. The GLB has no outline shell, leaving that renderer choice to the narrowed B spike. The approved e7643cea milestone remains unchanged. The flat palette materials are in `model.py`. GLB contains no lights/camera, textures, Draco, Meshopt or other decoder requirement.

## Contract for CLAUDE

- GLB: metres, Y up, +Z forward, feet/root at zero; one armature; `ToolAttachment` bone attachment. The root does not travel. Director and existing `.garden-tumtum > .garden-dig > .garden-dent` wrappers keep movement, lean, squish, triggers, sound and interruption.
- `manifest.json`: atlas rectangles, exact sample times, durations, file hashes and byte counts. Atlas cells are **192 × 192** with fixed framing; all 65 frames retain margins. No frame is tightly cropped. Sprite camera: Blender azimuth −80°, elevation 10°, orthographic scale 1.32, target `(0,0,0.5)`.
- `idle` = 4 s loop / 24 samples (6 fps), uneven breath + one visible blink. `dig` = 260 ms / 8 samples; `plant` = 220 ms / 7; `drip` = 360 ms / 10; `fits` and `look` = 240 ms / 8 each. Finite clips include their settled last pose. GLB clips interpolate continuously.
- Step and outer: `dig` then `plant`, exactly 480 ms. Work: `drip`, 360 ms. Highlight 120 ms; react 240 ms. Total 840/720 ms. Dig's last sprite and plant's first sprite match pixel-for-pixel; finite final poses match the resting poster.
- **Neutral act is independent of every value/verdict.** Only checked fits chooses `fits`; look chooses `look`; saved/pattern choose `poster.webp` during react. No success frame, number, seed, plant growth, verdict logic or sound is hidden in these assets.
- Full-mode idle may loop between beats. Hidden/offscreen/unmount cancels; resume at rest, never replay old beats. **Lite/reduced motion keep the approved flat SVG and request neither GLB nor animated sheets.** The integrating renderer owns these network/playback gates.
- To draw a sprite at width `w`, scale each rectangle and atlas dimension by `w / 192`. Select the last sample whose `timeMs <= elapsed`. For idle, use elapsed modulo 4000; for finite clips, clamp at the duration. Import only the selected URL with Vite's `new URL('./dig.webp', import.meta.url)` pattern; do not preload every sheet in Lite.

## Builder verification and limits

`verification.json` records binary ranges, exact durations, stationary root, normalized skin weights, finite geometry, hashes, byte gates, unclipped sprites, continuity/resting poses and visible blink. `gltf-check.mjs` additionally loads and samples all six clips through the real Three 0.186 GLTFLoader/AnimationMixer without a browser/WebGL. Mesh uses 7,094 triangles, 14 material primitives; exact GLB and runtime byte counts are recorded in `verification.json`, leaving the rest of the shared 2 MB Garden budget for scene assets. Editable source and technical art-sheet/turnaround images are not runtime assets.

No app source changed, so no unrelated app unit/build rerun was necessary. Blender build exits 0. Asset/Python and Three loader checks pass. **Not verified:** Owner identity acceptance; Relief's Director integration, native frame timing, sound, Lite/RM network gates, keyboard, bilingual PC/tablet/phone containment; real school PC/phone; any authentication/role flow. Relief owns browser/DB/e2e and the standard numbered Owner deck.

Technical preview (separate from the Owner deck): `/scripts/art/tumtum/preview.html` when serving the worktree's `platform/` on localhost. It needs no login. It displays sprite clips, four views, palette/small samples and links to the source/manifest/GLB. Reduced motion stays static; hidden/offscreen playback stops. Inspect recognisable hat, band, muzzle, apron, trowel at 64/96/200 px and the neutral-versus-react sequence. The preview does not represent any app-role acceptance.

## Reproduce locally

Requires Blender 5.2.2 LTS, Python 3 + Pillow and existing Three 0.186 (already available in this workspace). Run from this feature worktree, with output frames in a workspace-owned ignored scratch folder:

```powershell
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' --background --factory-startup --python platform/scripts/art/tumtum/build.py -- --out platform/packages/lantern-art/assets/tumtum --frames D:/prototype1/tmp/tumtum-g1/rebuilt
python platform/scripts/art/tumtum/pack.py --frames D:/prototype1/tmp/tumtum-g1/rebuilt --out platform/packages/lantern-art/assets/tumtum
python platform/scripts/art/tumtum/verify.py --assets platform/packages/lantern-art/assets/tumtum --frames D:/prototype1/tmp/tumtum-g1/rebuilt --report D:/prototype1/tmp/tumtum-g1/verification-rebuilt.json
node platform/scripts/art/tumtum/gltf-check.mjs platform/packages/lantern-art/assets/tumtum/tumtum.glb D:/prototype1/platform/node_modules/.pnpm/three@0.186.0/node_modules/three
```

To re-export/render the committed editable source, substitute `--reuse platform/packages/lantern-art/assets/tumtum/tumtum.blend` in the first command. `compact_glb.py` converts only skin weights to normalized UNSIGNED_BYTE (glTF core); it changes no positions, normals, clip poses or timing. Scripts never call paid APIs, upload assets or read credentials. Preserve milestones before changes; do not purge Blender orphans.

## P2 49 style-return verification ledger

- Before: e7643cea has smooth shading with no silhouette line or straw strokes. This reproduces the mismatch next to the outlined SVG cast.
- First outline trial: the four inspection angles showed the right silhouette and crown strokes, but the line rendered too pale. Freestyle takes linear colour: storing raw sRGB was disproved by the render; converting #715348 to linear restores the master's dark line.
- First full render: binary/animation/hash/budget checks passed; top inspection exposed an outline on the original dome's zero-area pole seam. Welding coincident vertices and dissolving only zero-length edges removes that artifact without changing its silhouette or clip poses.
- Final: repeat all seven views and six clips, pixel joins, small samples, dark-outline pixel check, real Three loader and byte gates. These are builder asset checks, not Relief browser or Owner style acceptance.
