# Mars CP5 (M1L4 Events) — heavy-slot recipe (start unchanged when the slot is granted)

Branch: `visual-coding/mars-cp5-stack` (linear: `9bbe7edd` → `5d08cea1` is the CP0 line; `b31d15de` → `857a1c83` → this branch is the CP3/CP4/CP5 line).
Base tip when written: `20e545eb` (rebased CP5) plus this note's commit. Do not rebuild what light prep already proved:
`tsc --noEmit` clean, focused Vitest 50 + 67 tests pass, `git diff --check` clean, `mars_*.sql` dollar-quote grep 0.

## 0. Gates before anything (two readings each)
- CPU < 90% and Free RAM >= 8 GiB, read twice, ~60 s apart (Get-Counter or `Get-CimInstance Win32_OperatingSystem` FreePhysicalMemory / 1MB).
- Heavy Slot # granted by ALGTH-Director for THIS branch and SHA. Max 3 heavy jobs on the machine.
- `git -C <repo> status --porcelain` empty; `git rev-parse HEAD` = the granted SHA.
- No Docker, no `supabase db reset`, no pgTAP here (QA owns the DB gates), no push/deploy.

## 1. Environment + build (the harness is committed on this branch)
Worktree: `C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/repo`
```
cd C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-cp5-stack/repo/platform
$env:CI='true'; pnpm install --offline --ignore-scripts
pnpm typecheck
cd ..
node platform/scripts/verify/mars-cp5/build-harness.mjs
```
The builder compiles `platform/scripts/verify/mars-cp5/harness` (real player + stage, stub callbacks) against this
worktree's own sources and public dir; output `evidence/cp5/harness-dist` (override `MARS_CP5_OUT`).
`node platform/scripts/verify/mars-cp5/capture.mjs --plan` prints the capture list without launching a browser.
Re-read CPU/RAM. If Free RAM < 8 GiB now, stop, close everything, return the slot with what completed.

## 2. Capture (Playwright/Edge, loopback only)
```
node platform/scripts/verify/mars-cp5/capture.mjs
```
It walks 8 passes (desktop 1440x900 + mobile 390x844, TH + EN, Full and calm) x 4 lessons, writes the images and
`verify-<sha8>.log` into `evidence/cp5`, asserts the checks below and exits 1 on any failure.

File names (one directory, no spaces):
```
cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-idle.png
cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-celebrate.png
cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-reset.png
cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-signal.png      (M1L4: after pressing the beacon click-target)
cp5-<sha8>-<viewport>-<locale>-<mode>-<lesson>-board.png       (calm pass: the 2D board with plan/beacon dots)
```
Viewports/locales: desktop 1440x900 and mobile 390x844, TH and EN; Full for the 3D captures and calm for the board.
Log: `verify-<sha8>.log` (JSONL: one ok/fail row per pass and lesson).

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
