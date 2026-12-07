# HKICO E4 road-stage harness (synthetic, not shipped)

Purpose: let a Heavy Slot exercise the **real, still-detached** `ScholarsRoadStage` + `roadStage.ts` without mounting it on
the learner route. This harness is the only caller; the app never imports it.

## What it mounts
`apps/web/src/features/student/scholarsRoad/ScholarsRoadStage.tsx` with the Scratch gate list
(`d1-hall`, `d2-academy`, `d3-port-gate`, `d4-cliff-hall`, `d6-qilin`), loading the approved GLBs from
`apps/web/public/course-wallpaper/` through the same meshopt decoder the app uses.

## Commands (Heavy Slot only)
```powershell
# 1. build the harness (Vite; heavy)
node platform/.scratch/hkico-e4-road/build-harness.mjs

# 2. run one mode (Playwright; heavy)
node platform/.scratch/hkico-e4-road/check.mjs C:/ALGTH-Work/active/ALGTH-Exam-Engineer/hkico-e4-evidence/th-full full
$env:HKICO_LOCALE='en'; node platform/.scratch/hkico-e4-road/check.mjs <outDir> full
node platform/.scratch/hkico-e4-road/check.mjs <outDir> lite
node platform/.scratch/hkico-e4-road/check.mjs <outDir> reduced
node platform/.scratch/hkico-e4-road/check.mjs <outDir> nowebgl
# real GPU FPS (not SwiftShader):
$env:HKICO_GPU='1'; node platform/.scratch/hkico-e4-road/check.mjs <outDir> full
```

## Expected evidence per mode
| Mode | Expected `data-mode` | Expected `__status` | Files |
|---|---|---|---|
| full TH/EN | `3d` | `ready` | `full-<locale>-gate-0..4.png`, `cutscene-arrive.png`, `cutscene-qilin.png`, `full-<locale>-fps.json` (idle FPS ≥ 30) |
| lite | `still` | `still` (Stage25D, no canvas) | `lite-<locale>-stage.png`, `lite-<locale>-result.json` |
| reduced | `still` | `still` | `reduced-<locale>-stage.png` |
| nowebgl | `still` after the scene fails | `still` | `nowebgl-<locale>-stage.png` |
| every mode | — | `unmounted`, `stage: true` (null), `canvases: 0`, `errors: []` | `<mode>-<locale>-result.json` |

## Where to verify the behaviours
- **Gate focus:** `__roadStage.focusGate(0..4)` then screenshot; each shot must show a different gate (camera on it).
- **Cutscene + skip:** `__roadStage.playCutscene()`, screenshot at ~2.6 s and ~5.4 s; the caller can dismiss
  (`__unmount`) at any time — no uncaught error after dismissal proves skip safety.
- **Disposal:** `__unmount()` then `result.json` must show `stage: true` (handle null), `__status=unmounted`, `canvases: 0`.
- **TH/EN:** `HKICO_LOCALE=th|en`; the gate title in the still fallback and the page lang change with it.
- **Errors:** `result.json.errors` must be empty in every mode.

## Boundaries
Synthetic page only; no exam content, no DB, no Preview/Tester. Delete `dist/` and evidence folders after the slot if not
needed. The app route is not changed by this harness.
