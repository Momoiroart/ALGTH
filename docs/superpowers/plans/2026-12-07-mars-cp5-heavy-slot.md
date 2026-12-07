# Mars CP5 (M1L4 Events) — heavy-slot recipe (start unchanged when the slot is granted)

Branch: `visual-coding/mars-cp5-stack` (linear: `9bbe7edd` → `5d08cea1` is the CP0 line; `b31d15de` → `857a1c83` → this branch is the CP3/CP4/CP5 line).
Base tip when written: `20e545eb` (rebased CP5) plus this note's commit. Do not rebuild what light prep already proved:
`tsc --noEmit` clean, focused Vitest 50 + 67 tests pass, `git diff --check` clean, `mars_*.sql` dollar-quote grep 0.

## 0. Gates before anything (two readings each)
- CPU < 90% and Free RAM >= 8 GiB, read twice, ~60 s apart (Get-Counter or `Get-CimInstance Win32_OperatingSystem` FreePhysicalMemory / 1MB).
- Heavy Slot # granted by ALGTH-Director for THIS branch and SHA. Max 3 heavy jobs on the machine.
- `git -C <repo> status --porcelain` empty; `git rev-parse HEAD` = the granted SHA.
- No Docker, no `supabase db reset`, no pgTAP here (QA owns the DB gates), no push/deploy.

## 1. Environment + build (existing harness, adapted)
Worktree: `C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/repo`
```
cd C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/repo/platform
$env:CI='true'; pnpm install --offline --ignore-scripts
pnpm typecheck
```
Verify harness copy (already proven on CP2/CP3): copy `evidence/cp2/build-verify.mjs` and `evidence/cp2/slot2-play.mjs`
from `C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-m1-verify/` into a fresh
`C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/evidence/cp5/`, then edit only:
- repo/worktree path → `.../mars-cp5-stack/repo`
- branch used for the harness build (do NOT rebuild the product branch in place; the harness copies it)
- slugs: keep `mars-m1l1`, `mars-m1l2`, `mars-m1l3`, add `mars-m1l4`
- expected asset hashes: `mars-tile.glb` SHA-256 e29a4fa5078a8c02855dfb7631e39becbb412da97c225d0e7435af2ceda82c0e,
  `mars-dock-v1.gltf` hash 34ae5468… (same files as CP2; CP5 adds no assets)
```
node evidence/cp5/build-verify.mjs        # synthetic harness dist; log -> evidence/cp5/build-<sha8>.log
```
Re-read CPU/RAM. If Free RAM < 8 GiB now, stop, close everything, return the slot with what completed.

## 2. Capture (Playwright/Edge, loopback server only)
Modes and viewports (every capture below, both locales TH and EN where a locale is listed):
- desktop 1440×900, `Full` (motion on)
- mobile 390×844, `Full`
- calm/reduced-motion pass for each lesson: desktop 1440×900 TH (Lite-equivalent 2D board) — checks the SVG board, plan dots and beacon dots
States per lesson:
- `idle` — start of mission 1
- `run` — mid-playback shot (`mars-m1l4` mission 1: the touch event fires on the dock beacon)
- `celebrate` — after the pass (“The base lights up”)
- `reset` — after Reset (original materials, start tile relit)

File names (one directory, no spaces):
```
cp5-<sha8>-desktop-en-idle.png        cp5-<sha8>-mobile-th-idle.png
cp5-<sha8>-desktop-en-run.png         cp5-<sha8>-mobile-th-run.png
cp5-<sha8>-desktop-en-celebrate.png   cp5-<sha8>-mobile-th-celebrate.png
cp5-<sha8>-desktop-en-reset.png       cp5-<sha8>-mobile-th-reset.png
cp5-<sha8>-desktop-th-m1l4-signal.png   (signal button pressed: beacons pulse)
cp5-<sha8>-desktop-th-m1l3-plan.png     (plan card + ghost rings)
cp5-<sha8>-mobile-th-m1l4-lapbadge.png  (lap badge visible with a repeat program; optional if time)
cp5-<sha8>-calm-desktop-th-board.png    (Lite/2D board: plan dots + beacon dots)
```
Log: `verify-<sha8>.log` in the same folder (pass/fail per check, process ids, timings).

## 3. Checks that must be 0 errors
1. `mars-m1l1`: Rover travels start→dock, 3 TileTop + EdgeLight light, Dock v1 celebrates, reset restores materials and relights the start tile.
2. `mars-m1l2`: lap badge shows `lap k of n` during a repeat run and clears on reset; repeat folds 5 moves into one block.
3. `mars-m1l3`: plan card shows `N tiles · M turns`; ghost rings on the plan tiles in 3D and dashed dots on the 2D board; the route matches the run.
4. `mars-m1l4`: `signal-drop` — the Rover reaches the dock beacon, the touch event fires and the battery drops (events >= 1); `signal-twice` shows 2 events; `signal-turn` turns at the beacon and completes; `signal-fix` starter fails with the no-event message (`missLine`), the fixed program passes; the `.mars-signal` click target is visible only on event missions and pulses the beacon markers.
5. No console errors; `0` failed checks in the log; mobile 390 HUD does not overlap the 3D stage or the signal button.

## 4. Close and return
- Close Chromium and any loopback server (`Get-Process msedge, node` → confirm none left from this run).
- Open every new PNG and give an honest per-image verdict (no older captures).
- Append HANDOFF to `C:/Prototype1/docs/TEAM_CHAT.md`: SHA, harness log path, image paths, pass/fail, socket/room notes.
- Reply to ALGTH-Director with Status/Result/Evidence and formally return the Heavy Slot.

## 5. Out of scope for this run
- Player writes, DB/pgTAP (QA), stills regeneration (M1L1 stills are unchanged by CP5; regenerate only if Director asks),
- Lobby banner, Art A5 solar panels (Art-Director owns the queue), merges/push/deploy.
