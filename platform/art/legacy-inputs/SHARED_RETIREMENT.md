# A3-dependent old delivery retirement

This branch starts directly from A3 `d3f23290`; it does not merge the other A4 cleanup branches. Runtime already selects shared engine, cart and explorer and excludes train-r2/traveller from its eager glob.

Old `train-r2/engine.glb`, `cart.glb`, train manifest, and the complete old traveller folder (GLB, manifest, provenance) are retained byte-identically under `art/legacy-inputs/journey/`. Current shared assets, boat and every geometry/transfer cap are unchanged. The historical traveller test now explicitly checks the archived original, while dock clearance reads the current shared explorer. Train's old recipe writes to the archive. The generic traveller recipe takes `--out`; use the archive or scratch for historical reproduction, never active delivery.

Future portrait bakes use shared/engine, shared/cart and shared/explorer and resolve them to the package for response hashes. The encoder understands these shared logical names. Prior signin manifest capturedAssets paths remain original historical evidence; old referenced bytes are available at the archive location. No portrait bake/browser operation was executed.

Integration with `gpt/a4-source-retirement`: keep both independent archive directories and the historical scene_budget.py changes (archived meadow/train and archived traveller). In characters-r2/assets.test.mjs preserve A4's retired station test plus this archived traveller resolver and A3 shared resolver. Keep the narrow runtime/boat glob from bounded A4 alongside A3 shared routing.

Claude A8 station fallback and old shared Tumtum remain untouched. No merge or deployment.
