# Retained authoring inputs

`journey/characters`, `journey/environment` and the retired `journey/runtime` pack are original authoring/history inputs moved byte-for-byte out of the web application's assets. They are not imported by the web bundle. Do not treat them as current delivery artwork.

The historical runtime boat and manifest are snapshots, intentionally copied here before the active boat revision. Current boat delivery remains `apps/web/src/features/auth/journey/assets/runtime/boat.glb`; its active manifest belongs to the boat author. Never regenerate it from this old pack by accident.

Historical source fingerprints remain in the original journey verification report; `scripts/art/journey/assets.test.mjs` resolves archived character/environment paths explicitly. `runtime.test.mjs` exercises this complete historical source/derivative pack without changing its assertions. Overnight Mok's pack path and generation/reference scripts now point here. The original provenance report retains its original historical locations as evidence, not as an executable locator.

## Reproduction

The generic journey generators already accept an explicit `--assets` / `--out` directory. Use a scratch output directory, never the active app assets. For the historical full catalog/verification/preview pipeline, stage these archived `characters` and `environment` directories together with the unchanged `sources`, `lite`, `turntables`, `.gitignore` and `verification.json` from the original journey assets into that scratch directory. `runtime.py --assets art/legacy-inputs/journey --scratch <scratch> --gltfpack <pinned-tool>` reproduces the archived runtime pack; it now finds all source inputs at their retained relative paths. This is an intentional offline historical operation, not a production build step.

The revised Wun generator `scripts/art/characters-r2/simple.py` directly references the relocated Wun input. Old native `.blend` files and source provenance JSON remain with their GLBs. No source model or artwork was erased.

## Remaining shared dependency

`props-r3/maps` is live through chart learning art. Its original model-source hash relationships remain checked, so props-r3 models stay until map provenance is separated and Claude A8 removes the live POSN station-library fallback plus `props-r3/check.mjs` cross-pack checks. No station fallback source was changed in this task. A3 separately owns replacement train/explorer package references. The old shared Tumtum depends on Claude integrating revised sprite sheets.
