# CP-M1 • Mars CP5 capture

Use the lane worktree root. The CP-M1-FIX lane changes both the Mars player and verification.
Use the candidate containing the fix, never 40e93710 or a prior dist. Check the exact team SHA
and the slot grant with Lead. Replace TEAM_SHA with that Git revision in both commands. Keep the output root outside the repository.

## Dry check

```powershell
node platform/scripts/verify/mars-cp5/one-shot.mjs --plan TEAM_SHA C:/ALGTH-Work/active/ALGTH-Visual-Coding/cp-m1-frames
```

This compares the listed Mars inputs, checks 20 starters and answers with the actual interpreter,
and prints the frame plan. It starts no browser or build. The app bundle and the harness are distinct.
For a different candidate repeat the dry check against its SHA before receiving the slot.

## Granted slot only

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object @{n='FreeGB';e={[math]::Round($_.FreePhysicalMemory/1MB,2)}}
Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 1
git -C . rev-parse HEAD; git -C . status --porcelain --untracked-files=no      # clean, and the SHA the slot was granted for
```
Proceed only with CPU < 90% and Free RAM >= 8 GiB twice, a granted Heavy Slot for THIS SHA, and no Docker/pgTAP here.

```powershell
node platform/scripts/verify/mars-cp5/one-shot.mjs --slot TEAM_SHA C:/ALGTH-Work/active/ALGTH-Visual-Coding/cp-m1-frames
```

One isolated harness build, then one headless Edge process (native GPU selection) with requests intercepted on 127.0.0.1.
The builder takes MARS_CP5_OUT as the dist path. Capture takes its parent. The runner sets both.
A pre-existing output directory is rejected. Expect revision.json, 220 PNGs, verify-*.log (JSONL)
and SHA256SUMS.txt under the team and lane SHA pair. Inspect failures even if frames exist.

## Review

- Check the stage records for renderer (software where exposed), triangle counts, and fallback reason.
  A 2D or empty stage fails Full even if the program passes. Keep the shared device guards.
  Full auto-advances to the drag coach. Only Lite requires Next. Never retry a failed cell here.
- Check all 16 Lite and 16 Full lesson cases independently. L3 checks each guided route before play
  and the first one at 320 on mobile. Its plan must stay above the stage with both lines visible at ≥4.5:1.
  L2–L4 use a decoded Basecamp image behind the route in Lite. Verify legibility with real frames.
- 32 cells covering 1440×900 and 390×844, EN and TH, Full and Lite with lantern.css and calm motion.
- L1 phone starts on the drag intro. Check the closed drawer, the translated cue, a touch drag of forward
  onto the free canvas, drawer closing, and the new workspace block. This tests creation, not snapping.
- Starter miss, replace programs with known fixtures, earn each of five passes via Run and Next.
  Verify the first win and reset, the completion after mission five, reset, reload and replay.
  The single completion callback uses session storage. Confirm real XP separately in the app.
- Inspect Full and Lite images against CP2 and Mars Basecamp r5. Check L1 dock labels and light, L2
  lap count and reset, L3 plan/ghost markers, L4 signal and pressed state. Inspect clipping, overlaps
  and Thai line breaks at 390. The palette uses a drawer at .78 scale there.
- In a separate authorized app check, use a fresh synthetic learner per matrix cell. From the Mars map,
  show each new feature intro, make an error, fix by editing blocks, win all five, reset, reload and replay.
  Check a single lesson award in xp_ledger and no change on replay. Include a snapped L1 touch drag.
  Never treat fixture answers, the isolated harness, or emulated touch as physical-device or server proof.
- On exit verify own browser and node processes closed, return slot with paths, hashes, counts, failures,
  and the remaining app/QA checks. No Preview or production writes.
