# Authored Lantern Station lesson environment

The editable scene is `platform/art/island-world-r12/posn-train-final-authored.blend`, scene `POSN Train R12 Corrected Authoring`. It contains the deliberately placed station, open canopy, detector, curved shore control cages, paved apron, fitted foam edge, timber trestles, bench/luggage and fixed rear fence sections. Architectural arrays remain editable for the manufactured sleeper gauge and paving courses. No random scatter or runtime scenery generator is used by this asset.

The original R11 roof-repaired station library is reused, not the older R3 coplanar tiles. Earlier native files, first-look pictures and failed simplification candidates remain locally preserved and ignored. Only the final authoring/delivery sources, packed GLB, manifest/provenance and scripts belong in the source checkpoint.

The lesson moves all four cars past the fixed inspector. Scenery therefore keeps the gate centered at `(0,0,-.62)`, width2.1m, Tao at `(1.6,0,-.95)`, rail centers at Z±.32 and the existing departure lane along X. Separate identity roots `train-cargo` and `train-detector-lamp` are dynamic templates, never mounted as fixed scenery. Cargo has neutral vertex colors, UVs and no baked values; runtime supplies only the learner's own text. The environment is named `train-environment`, with `train-ground` and `train-detector` children.

The first shared simplification pass incorrectly reduced the tiny cargo's extent because the station spans44m. The packer now simplifies only the environment result: it restores both templates from the raw authored source, then performs final quantization/compression without further simplification. The intermediate stage uses float positions to avoid mixing quantized coordinate scales. The final checker enforces template dimensions, identity roots, UV presence, static14k/four-car60k budgets and Tao's contact area. Bounds were not loosened to accept the defect.

From the task worktree, using the installed Blender5.2 and pinned gltfpack0.25:

```powershell
$blenderExe = 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe'
$packExe = 'D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe'
& $blenderExe -b platform/art/island-world-r12/posn-train-final-authored.blend -t 4 --python-exit-code 3 --python platform/scripts/art/island-world-r12/export_posn_train.py
python platform/scripts/art/island-world-r12/pack_posn_train.py --gltfpack $packExe
node platform/scripts/art/island-world-r12/check_posn_train.mjs
& $blenderExe -b platform/art/island-world-r12/posn-train-final-authored.blend -t 4 --python-exit-code 3 --python platform/scripts/art/island-world-r12/render_posn_train.py -- --out D:/prototype1/review/2026-10-12_island-world-r12/posn-train-qualified
```

The exact lesson inspection camera is Three.js eye`(.4,3.038,4.736)`, target`(.4,1.35,.2)`, verticalFOV38. The renderer checks360×168,744×168 and600×300 in addition to four whole-asset views. Blender maps this to eye`(.4,-4.736,3.038)`, target`(.4,-.2,1.35)`.

This is offline model proof. Runtime activation, rendered actor/cargo interaction, bilingual device pictures, persistence and hosted acceptance are separate. Parent GPT owns runtime wiring and the existing numbered review deck; no database, merge, deployment or paid generation is performed by these scripts.

## R14 station gable repair

The lesson station's two tiled slopes had no front/rear gable wall. The guest station had already gained separate closures, but these were absent from the lesson native source. Geometry rays through the upper front wall returned no hit even with both material sides enabled: this was missing geometry, not renderer transparency or lighting. Existing camera, budget and contact tests did not test roof enclosure.

`repair_posn_train_gables.py` reuses the original guest panel material and closes both lesson ends with solid panels fitted to the measured shallow eave/ridge profile. Run it once on `posn-train-final-authored.blend` before the export/pack commands above. The finished native file already contains the repair. It does not change actors, camera, roof tile placement, cargo or lesson behavior.

Reproduction ledger: original packed closure test failed at x2.65/height2.5/front; a first triangular insert closed the center but left shoulder openings; fitted panels and expanded 30-ray coverage close both ends. The 27 affected Train unit tests, workspace typecheck, 49 Tao contact samples and packed budgets pass. Seven exact-packed native views were generated; front lesson and rear views were author-inspected. Root owns the subsequent browser confirmation.

Final packed asset: 209,568 bytes; environment 12,894 triangles/3 draws, four-car Low total 58,209/60,000; no textures. SHA256 `c45aa7fa8e15ac7d3e33618b4207b2760364fa7d7e2abaa73f946dd41cac99a8`. Native evidence: `review/2026-10-13_train-roof-r14/native-final/`. The new test `closes both station roof gables with solid authored panels` exercises actual delivered geometry at both ends across five horizontal positions and three heights.
