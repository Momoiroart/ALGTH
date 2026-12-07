# CP5 slot checklist and exact commands

Branch `visual-coding/mars-cp5-stack`. All commands run from the worktree root
(`C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/repo`) unless noted. Nothing here was executed in the light
pass: `build-harness.mjs` and `capture.mjs` are committed, syntax-checked (`node --check`) and `capture.mjs --plan`
prints the full capture list without launching a browser.

## 0. Before starting (both readings, ~60 s apart)
```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object @{n='FreeGB';e={[math]::Round($_.FreePhysicalMemory/1MB,2)}}
Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 1
git -C . rev-parse HEAD; git -C . status --porcelain      # clean, and the SHA the slot was granted for
```
Proceed only with CPU < 90% and Free RAM >= 8 GiB twice, a granted Heavy Slot for THIS SHA, and no Docker/pgTAP here.

## 1. Build the harness (the only build step)
```powershell
cd platform
$env:CI='true'; pnpm install --offline --ignore-scripts
pnpm typecheck
cd ..
node platform/scripts/verify/mars-cp5/build-harness.mjs
```
Output: `evidence/cp5/harness-dist` (override with `MARS_CP5_OUT`). Re-check CPU/RAM; if RAM < 8 GiB, stop and return
the slot.

## 2. Capture
```powershell
node platform/scripts/verify/mars-cp5/capture.mjs
```
Runs 8 capture passes (desktop 1440x900 + mobile 390x844, TH + EN, Full and calm) x 4 lessons; images and
`verify-<sha8>.log` land in `evidence/cp5`. Naming: `cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-<state>.png`
(`mode` = full | calm; `state` = idle | celebrate | reset | signal | board). The script exits 1 on any failed check.

**390×844 workspace and signal fixes (prep d92c2e63 → this branch):** the earlier capture showed two defects. (1) The
M1L4 signal button sat over the coach banner; it now lives in its own `.mars-signal-row` under the stage (48px tall), so
no banner, plan card or play area can overlap it. (2) Placed blocks started at x=24 under the always-open palette
flyout; on narrow screens the workspace now opens at 0.85 scale and centres the first block (`centerOnBlock`), so the
whole block and label start clear of the flyout, with panning for longer chains. The next capture must confirm both at
390×844 in TH and EN, and record any remaining label clipping (`.mars-code` still clips the panel edge).

## 3. 0-error checklist (the script asserts 1-4 and page errors; open the images for 5)
1. **M1L1** — Rover start->dock; three `TileTop` surfaces + `EdgeLight` lit; Dock v1 beam/ring celebrate; reset restores
   original materials with the start tile relit.
2. **M1L2** — a repeat folds its moves; the lap badge reads `lap k of n` / `รอบ k/n` after the run and is hidden again
   after reset.
3. **M1L3** — plan card shows `N tiles · M turns` / `N ช่อง · M จุดเลี้ยว`; ghost rings on the plan tiles in 3D and
   dashed dots on the 2D board.
4. **M1L4** — the touch event fires on the beacon (events >= 1, `signal-drop`), `signal-twice` shows 2 events, the event
   turn completes `signal-turn`, the `signal-fix` starter fails with the no-event message; the signal click-target is
   present only on event missions and marks itself pressed.
5. **Every image** — TH/EN copy correct, no clipping/overlap at 390x844 (HUD, plan card, signal button), the 3D scene is
   the branch's own Mars scene (no placeholder).

## 4. Close and return
```powershell
Get-Process msedge, node -ErrorAction SilentlyContinue | Select-Object Id, ProcessName
```
Close Chromium and any loopback server, append the HANDOFF (SHA, log path, image paths, pass/fail per checklist item),
reply to ALGTH-Director and formally return the Heavy Slot.

## 5. Out of scope for this run
DB/pgTAP (QA), stills regeneration (M1L1 stills unchanged), Lobby banner, Art A5, merges/push/deploy, Preview/real data.
