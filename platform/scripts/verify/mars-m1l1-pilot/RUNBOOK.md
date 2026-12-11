# Mars M1L1 pilot: gate runbook (patch rev 2)

For: Lead -> Relief S1 (existing worktree, no new checkout). Lane: ALGTH-Visual-Coding. Base: Tester `0ded0367b6836c021217e23f0d01b0afb30f5087`.
Owner target: `C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-m1-verify/evidence/cp2/verify-9bbe7edd/9bbe7edd-desktop-en-celebrate.png`
(pixel-identical to the Owner's image `Shared/Transfers/d89317b2-.../image.png`, 1440x900, all 1,296,000 pixels, checked 11 Dec).
Not QA evidence for a new build: QA scores only the Relief SHA.

## Files
- Product patch: `mars-m1l1-on-0ded0367.patch` (rev 2, 5 files).
- Gate patch: `mars-m1l1-gate-on-0ded0367.patch` (new files only, no product file):
  - `courses/posn/src/mars/RoverWorkspace.drawer.test.tsx` (6 tests, Blockly stand-in)
  - `apps/web/src/features/student/players/mars/MarsPlayer.pilot.dom.test.ts` (9 tests)
  - `scripts/verify/mars-m1l1-pilot/{harness/index.html, harness/main.tsx, build-harness.mjs, gate.mjs, RUNBOOK.md}`

## Step 0 · light (any time, no slot)
```
git apply --check mars-m1l1-on-0ded0367.patch
git apply --check mars-m1l1-gate-on-0ded0367.patch
node platform/scripts/verify/mars-m1l1-pilot/gate.mjs --plan
```

## Step 1 · light tests after applying both patches (single worker)
```
cd platform
pnpm exec tsc --noEmit
pnpm exec vitest run --pool=forks --maxWorkers=1 \
  courses/posn/src/mars/RoverWorkspace.drawer.test.tsx \
  apps/web/src/features/student/players/mars/MarsPlayer.pilot.dom.test.ts \
  apps/web/src/features/student/players/mars/MarsPlayer.dom.test.ts courses/posn/src/mars/m1l1.test.ts
```
Note: `platform/vitest.config.ts` includes `courses/**/*.test.tsx` and `apps/**/*.test.ts`, so both new files are in the normal suite.
Expect 6 + 9 new tests pass. With the gate patch alone on 0ded0367 (no product patch): drawer 6 fail, player 6 of 9 fail.

## Step 2 · heavy, Lead slot only (Vite build + Chromium)
Check twice ~60 s apart: CPU < 90 %, free RAM >= 8 GiB, heavy jobs <= 3.
```
# before: worktree at 0ded0367 + gate patch only
MARS_PILOT_OUT=<ev>/before MARS_PILOT_LABEL=before node platform/scripts/verify/mars-m1l1-pilot/build-harness.mjs
MARS_PILOT_OUT=<ev>/before MARS_PILOT_LABEL=before node platform/scripts/verify/mars-m1l1-pilot/gate.mjs --baseline
# after: + product patch rev 2 (same worktree)
MARS_PILOT_OUT=<ev>/after MARS_PILOT_LABEL=after node platform/scripts/verify/mars-m1l1-pilot/build-harness.mjs
MARS_PILOT_OUT=<ev>/after MARS_PILOT_LABEL=after MARS_PILOT_BEFORE=<ev>/before node platform/scripts/verify/mars-m1l1-pilot/gate.mjs
```
Then close every Chromium/Edge/Vite process from the run and return the slot.

## Pinned frames (same names before and after; 32 per run + 8 compare sheets)
| Group | Viewports | Lang | Mode | States |
| --- | --- | --- | --- | --- |
| Mission 1 start and end (CP2 states) | 1440x900, 390x844 | EN, TH | Full, Lite | idle, celebrate |
| Phone blocks | 390x844, 320x568 | EN, TH | Full | drawer-closed, drawer-open |
| Phone first-time tutorial | 390x844, 320x568 | EN, TH | Lite | tutorial-closed, tutorial-open |
Sheets: `compare-<vp>-<lang>-<mode>-celebrate.png` = CP2 9bbe7edd (Owner frame for d1440-en-full) | before | after.

## Checks (gate.mjs, one JSONL row each; exit 1 on a fail in the after run)
A Cadet img loaded in Lite (52/38px) · B end line + Next + 3D present · B2 Lite lit dock, Rover box +-1px · C1 drawer closed, labels hit their blocks inside the panel · C2 open, flyout edge <= panel edge, no overflow · C3 Escape from toggle/X/block -> closed + focus on toggle · C4 canvas tap closes without focus move; drag from drawer adds a block and closes · C5 rotate 390<->844 keeps blocks, aria-expanded false after · D tutorial ring on toggle then flyout with the right TH/EN line · E XP once, reload keeps 5 done and saves nothing new · F desktop geometry recorded · G no page/console errors.

## Expected "before" (0ded0367) results
A fail (no img) · B2 fail (no data-lit) · C1-C5 fail (no toggle, flyout always open) · D closed fail (ring on hidden flyout) · B, E, F, G expected pass.

## Not covered here
- Real XP on the server (Supabase) and a real account: needs the Lead's synthetic account on loopback (Rule 37), not this harness.
- Visual score >= 90/100 vs the Owner frame: QA on the Relief SHA.
- 3D "dock lights" in Full is the existing 3D scene (unchanged by this patch); covered by `MarsPlayer.dom.test.ts`.
