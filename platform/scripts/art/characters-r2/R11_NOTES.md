# Character surfaces and planting motion — R11

Feature branch: `gpt/scene-quality-r11`. No service calls, uploads or credits.

## Surface diagnosis

The delivered ETC1S texture produced extra coloured scratches and blotches on otherwise identical character meshes. The fixed-camera test uses the actual shipped GLB and application loader, with no login or account API calls: `tests/review/character-surface-r11.mjs`.

Double-sided rendering did not improve the paint. Preserving more geometry and recomputing normals did not resolve the defect. UASTC reduced it but exceeded the 500 KiB model cap. A 1024 WebP atlas reduces the additional texture defects while retaining the same UVs, geometry, skeleton and named clips. Original low-poly facets, apron seams and sculpted straw remain; this is not a new sculpt or a claim that every surface is smooth.

Final settings are Tao q9 (361160 bytes), Tumtum q8 (464144 bytes), and Mok q9 (137092 bytes). The repaired Wun R9 model is untouched. `manifest.json` records per-asset pack flags, source hashes and texture dimensions. Garden/island copies are byte-identical to the login models. The original sources remain private local review artifacts.

Reproduce from the preserved corrected sources:

```powershell
python scripts/art/characters-r2/refine_surfaces.py --review D:/prototype1/review --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
```

Guest surface captures use the local dev server at `http://127.0.0.1:5232/login`:

```powershell
$env:ART_REVIEW_DIR='D:/prototype1/review/2026-10-12_quality-r11/final-surfaces'
$env:CHARACTERS='tumtum,tao,mok'
node tests/review/character-surface-r11.mjs
```

Optional `CANDIDATE_MODELS` points to a candidate GLB directory without changing production files. Before/after evidence lives in `review/2026-10-12_quality-r11/material-differential`, `atlas-webp8-pictures`, and `mok-before`/`mok-after`. Fixed lights, camera and mesh isolate codec changes. These are surface diagnostics, not an authenticated browser flow or device performance gate.

## Planting mechanism

The approved R4 plant clip is 7.633 s long. Login compressed it into a 1.75 s bed step; the lesson sliced an older rig's 0.3–1.5 s interval, before this rig's hand reaches the soil around 2 s. Abrupt action resets and a cut from crouch into celebration broke pose continuity.

`@algorithmics/stage3d/character-motion` samples the real rig into a 2.4 s phrase: 1.1 s eased reach, 0.2 s soil contact, 1.1 s recovery. One 1.7 s celebration settles to its starting pose. Quaternion samples are normalized. Interruptible action weights blend from the current pose; repeated gestures use alternate action instances. Login uses a separate 0.8 s travel phase and celebrates once after the last bed.

The lesson's scoring timing is unchanged. Its visible reaction queues until the neutral planting phrase has recovered. Both commit and replay call sites preserve the 2.4 s phrase; the local `play` wrapper does not expose duration overrides. Active gestures request full-rate rendering while idle retains the existing cap. Replay stop clears queued reactions and returns to idle.

CPU regression tests decode the actual shipped rig and verify contact depth, contact hold, recovered pose, quaternion continuity and final clip duration. Runtime duration and replay are checked by `tests/review/scene-quality-r11-garden.review.ts`; a screenshot alone cannot prove smooth timing.

## Validation boundaries

Focused CPU run after the texture change: 49 passed; the sole failure was the intentionally strict portrait source hash pending rebake. All geometry/clip identity tests, Wun contour, 500 KiB/model delivery cap, full download cap, and conservative 24 MiB visible texture cap passed. The GPU accounting reads both KTX2 and WebP dimensions and counts uncompressed RGBA plus mipmaps for both.

Parent integration owns final portrait/sign-in rebakes, combined typecheck/build, actual scene timing videos and bilingual responsive browser review. No shared database or hosted deployment was part of this repair.
