# A4 pre-deletion audit

Audit only, 13 October 2026. Based on application tree 373d9083 plus B2 tests; A3 package moves and Claude A8 are still pending. **No files deleted.** Exact paths, byte sizes and SHA256 are in `A4_ASSET_INVENTORY.json`; paths there are relative to `apps/web/src/features/auth/journey/assets/`.

## Runtime, source and test map

| Inventory paths | Runtime status | Authoring/provenance and required test changes |
| --- | --- | --- |
| `characters/*.glb` | Not in current model manifest or import glob | `scripts/art/journey/assets.test.mjs` directly loads every old friend; `verification.json` pins them. `characters-r2/simple.py` imports `characters/wun.glb`: preserve/repoint this authoring input before removing it. |
| `characters/*.blend`, `characters/*provenance.json` | Not runtime | Authored source and origin evidence, not disposable copies. Archive outside shipped app assets with stable paths and hashes; update catalog/preview/verify scripts. Do not delete provenance. |
| `environment/*.glb` | Not current runtime | `journey/runtime.py` consumes these, including the source of the still-live runtime boat. `journey/assets.test.mjs` loads all scenery; verification pins it. Preserve boat source chain. |
| `environment/*.blend` | Not runtime | Preserve authoring source outside shipped tree before cleanup. `journey/catalog.py`, `preview.py`, `verify.py`, `runtime.py` refer to these old pack directories. |
| `props-r3/*.glb` | Eager glob in `journey/models.ts` includes them, but MODEL_FILES selects island-world-r12 instead | `chart/budget.test.ts` still reads these outdated geometry budgets and links map-image source hashes; replace geometry budget with current world assets, preserve source-map lineage. `scripts/art/props-r3/check.mjs` also pins sibling POSN station-library models. Remove old station checks only with Claude's fallback removal. |
| `props-r3/maps/*.webp` | **LIVE**: `student/chart/learningArt.ts` imports meadow, garden and train; preserve entire pack for now | Map manifest pins rendered source hashes; encode-island-maps.py and chart budget test verify it. New art replacement is a separate change. |
| `props-r3/manifest.json`, `props-r3/maps/manifest.json` | Provenance plus tests | Preserve or archive metadata when removing model payloads; do not claim old rendered maps came from current r12 geometry. encode-login-portraits.py also reads props manifest. |
| `runtime/boat.glb` | **LIVE**: MODEL_FILES boat; dockCamera/scene tests | Keep. `island-world-r12/check_dock_berth.mjs` reads it. Preserve its environment source and manifest row. |
| Other `runtime/*.glb` | Included by eager glob but unselected in MODEL_FILES | `journey/runtime.py` generates pack; `overnight/assets.test.mjs` reads every runtime manifest row for old transfer budget. Remove only obsolete rows and replace budget with live manifest accounting. |
| `runtime/mok.png`, `runtime/mok.svg` | Not found in current runtime imports | Original artwork input to paid/local modeling. `overnight/provenance.py` records PNG; runtime.py hashes both. Preserve as sources, not runtime payloads. |
| `runtime/manifest.json` | Offline tests/source evidence | Keep boat entry and source lineage; archive retired rows if moving old files. |
| `train-r2/station.glb` | Eager glob includes it, MODEL_FILES does not select it | `characters-r2/assets.test.mjs` loads station manifest and still manifest; `station_pack.py` builds GLB and derived station.webp. Keep station.webp and provenance until its consumers checked; removal must adjust obsolete model check without losing rendered-image origin. |

`train-r2/engine.glb` and `cart.glb` are LIVE until A3 switches consumers to shared package URLs. They are deliberately excluded from this deletion candidate audit. The audit does not authorize deleting the old shared Tumtum: its sprite replacement is a separate pending helper/A8 dependency.

## Safe execution plan (not executed)

1. Integrate approved A3 import changes and Claude A8 station fallback removal through the required gate. Re-run reference inventory against that exact combined tree.
2. Move authoring inputs/provenance into an agreed retained source location; fix generators that read them. Do not leave live boat regeneration or revised Wun generation broken.
3. Narrow the eager model glob to the actual selected pack folders/files. Remove old runtime model rows, replace obsolete geometry/transfer tests with current inventory tests, retain live map-image assertions and archive origin hashes.
4. Prepare an explicit `approved-removals.txt` containing only reviewed relative payload paths from the JSON inventory. Never use recursive folder deletion: maps, sources and live boat coexist with candidates.
5. Dry run the snippet below; only execute after the combined source/test/provenance changes are reviewable and authorized.

```powershell
# Proposal only. -WhatIf deliberately prevents mutation.
$assetRoot = (Resolve-Path 'platform/apps/web/src/features/auth/journey/assets').Path
Get-Content 'approved-removals.txt' | ForEach-Object {
  $candidate = [IO.Path]::GetFullPath((Join-Path $assetRoot $_))
  if (-not $candidate.StartsWith($assetRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Outside asset root' }
  if ([IO.Path]::GetExtension($candidate) -ne '.glb') { throw 'Only reviewed GLB payloads allowed' }
  if ($candidate -eq (Join-Path $assetRoot 'runtime/boat.glb')) { throw 'Boat is live' }
  Remove-Item -LiteralPath $candidate -WhatIf
}
```

No browser/build/deletion check was run for this read-only audit. B2's passing builds do not validate a future cleanup. Current branch changes are documents only; pending imports mean the final unused-file set must be recalculated.
