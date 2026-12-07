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

# 2. render the five painted stills for the Lite / reduced / no-WebGL path (review first; --write copies to public)
node platform/.scratch/hkico-e4-road/render-stills.mjs C:/ALGTH-Work/active/ALGTH-Exam-Engineer/hkico-e4-stills
node platform/.scratch/hkico-e4-road/render-stills.mjs C:/ALGTH-Work/active/ALGTH-Exam-Engineer/hkico-e4-stills --write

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
`check.mjs` asserts these and exits non-zero on any failure; `*-result.json` records `passed`, `states`, `final`, `errors`.

| Mode | Expected `data-mode` | Expected `__status` | Assertions | Files |
|---|---|---|---|---|
| full TH/EN | `3d` | `ready` | exactly one canvas, no Stage25D; idle FPS ≥ 30 **only graded with `HKICO_GPU=1`** (SwiftShader number is recorded and marked `manual`) | `full-<locale>-gate-0..4.png`, `cutscene-arrive.png`, `cutscene-qilin.png`, `full-<locale>-result.json` |
| lite | `still` | `still` (Stage25D, no canvas) | Stage25D present, zero canvases | `lite-<locale>-stage.png`, `lite-<locale>-result.json` |
| reduced | `still` | `still` | Stage25D present, zero canvases | `reduced-<locale>-stage.png` |
| nowebgl | `still` after the scene fails | `still` | Stage25D present, zero canvases | `nowebgl-<locale>-stage.png` |
| every mode | — | `unmounted`, handle null, zero canvases, `errors: []` | asserted in `result.json.passed` | `<mode>-<locale>-result.json` |

## Where to verify the behaviours
- **Gate focus:** `__roadStage.focusGate(0..4)` then screenshot; each shot must show a different gate (camera on it).
- **Cutscene:** `__roadStage.playCutscene()`, screenshots at ~2.6 s and ~5.4 s. This check dismisses it through
  `__unmount()` (harness cleanup), which proves cleanup is safe mid-cutscene.
- **Learner Skip (not covered here):** the real Skip control on the map route can only be verified after the stage is
  mounted; record that as a separate manual step with the mount ticket.
- **Disposal:** `__unmount()` then `result.json.final` must show `status: unmounted`, `handleNull: true`, `canvases: 0`.
- **TH/EN:** `HKICO_LOCALE=th|en`; the gate title in the still fallback and the page lang change with it.
- **Errors:** `result.json.errors` must be empty in every mode.

## Known visual gaps (harness review 2026-12-07)
- The still path now loads `course-wallpaper/hkico-road-still-<gate>.webp` as its painted layer; the five files are
  produced by `render-stills.mjs` on a heavy slot (not rendered yet). Until then the still shows the gradient, title
  and particles only.
- The harness page now gives the stage the full viewport (`#stage .scholars-road-stage { height:100%; max-height:none }`),
  so tall gate props are no longer cropped by the app's 46vh panel at capture time; the learner route composes its own
  panel height separately.
- Still mode reports `__status=still` (onStage(null)); "booting" at capture time was the harness chrome, not a stuck app.

## Boundaries
Synthetic page only; no exam content, no DB, no Preview/Tester. Delete `dist/` and evidence folders after the slot if not
needed. The app route is not changed by this harness.
