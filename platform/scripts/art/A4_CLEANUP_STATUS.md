# Bounded A4 implementation

This first pass removes `apps/web/src/features/auth/journey/assets/train-r2/station.glb`, which is not selected by MODEL_FILES. Its still, source manifests and `characters-r2/station_pack.py` recipe remain: original source hashes and derived image assertions are preserved. The obsolete assertion requiring the unused packed GLB has been retired.

The eager URL glob now excludes props-r3, all runtime models except the live boat, and train-r2 models except the currently loaded engine/cart. This prevents retained authoring/history payloads from being included merely because they share a folder. All selected model URLs still resolve through the existing loader unit tests.

Validation: affected loader and characters-r2 unit checks passed. No build, browser or database QA was run for this change.

## Integration with A3

A3 d3f23290 replaces the train/explorer URLs with shared package exports. Keep that behavior. When resolving the models.ts overlap, retain A3's shared URL routing and remove the obsolete props-r3 glob; the remaining runtime pattern must be `./assets/runtime/boat.glb`, not `runtime/*.glb`. A3's new shared models do not require the old train-r2 glob.

## Residual dependencies, intentionally retained

- props-r3 map images remain live through learningArt.ts; maps and metadata stay.
- environment/boat and other old source files remain inputs of journey/runtime.py. The boat helper is independently authoring a replacement; no input was touched.
- characters/wun.glb remains a characters-r2/simple.py input. Native `.blend` files and provenance stay until relocated with updated authoring paths.
- Other runtime models remain pinned by runtime.test.mjs and historical generation/transfer manifests. Excluding them from the app glob is safe; deleting source evidence without reconciling that pipeline is not part of this bounded pass.
- The POSN station-library fallback is still live in train3d.ts (fallback world construction, mergeStationArt, model URLs and trainWorld tests). Claude A8 must remove the full fallback and use the existing flat-track handoff when authored environment loading fails, together with props-r3/check.mjs's library checks. No partial fallback deletion was made here.
- Old shared Tumtum deletion remains Claude A8 after new sprite integration.

No source relocation, bulk deletion, merge or deployment occurred.
