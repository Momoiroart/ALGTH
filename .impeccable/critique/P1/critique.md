# P1 · HKICO lesson (3-zone workspace) · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14 12:45, gate-fix round)

Design file: `design.md` "Lantern Isles" (hook on in this worktree, reads Lantern Isles; no findings on any edit this round). Mode: Operate (a learner doing a task), with the Stage zone as the Experience part.
Target: PLAN_NOW P1, `docs/plan/pictures/mock/t1-lesson.png` (PC), `docs/plan/pictures/mock/t1-lesson-phone.png` (phone), stage look `docs/plan/pictures/built/s-lesson-new.png`. Lesson: HKICO Bl1 L1 "Variables: set, change and print" (Blockly), student `demo.student.ready`.
Captures: `capture/capture.mjs` (Write step), `capture/capture-guess.mjs` (Guess, looked back at), `capture/peek.mjs` (oasis glimpse frames), `capture/loading.mjs` (P1·B), `capture/smalltext.mjs` (text under 16 px), probes `capture/*.mjs`. They never press Run, Check, Next or an answer.

## What the target asks
Three zones side by side on PC (trace | task | 3D stage), stacked on phone in that order. A top bar with Exit, the island badge, numbered step dots with the current one named, Saved, and Next lesson (locked until done). Do / Have / Done when / Check / Learn on the task. The answer cards and buttons under the task; Back / Step / Reset under the trace. A live 3D stage with Pong big and side-on, inside the 240-340 band. Owner 14 Nov: fill the screen at 1920+, and a win must reveal the oasis.

## Gate fix list (Relief, b1319dcd) and where each is now
| # | Item | Now |
|---|---|---|
| 1 | No Next lesson in the top bar | Locked Next lesson shows in the bar from the start (course map fetched with `unit=` too); in the tray after success. Test. Seen at 1366 (`… Saved ··· 🔒 Next lesson`). |
| 2 | Pong tiny, top-down | Camera brought to Pong side-on, about a third of the stage high (desert3d trailShot); peek ahead to the oasis and back. Pictures at every size. |
| 3 | Canvas outside 240-340 | Capped at 340 from 1280, floor 240 (1366 252-270). Table in the sheet. |
| 4 | Top bar 1880, not 1680 | Overtaken by the Owner's 11:24 "fill the screen": full width, 16 px gutters. Clash flagged (sheet, "1680 clash"). |
| 5 | Loading text-only, no skeleton, CLS 0.19 | P1·B: boot rings in index.html, then the route's 3-zone shimmer frame with the stage wait in place; CLS 0.002-0.063 in all 10 views. See `../P1B/`. |
| 6 | 20 s give-up fires wrongly | Waits only while seen; a slow or off-screen stage never gives up; only a real failure flattens later trails. `TrailStage.wait.test`. |
| 7 | Pong credit bytes | "Erdem Dağdelen" restored (c4 9f) in provenance.json. |
| 8 | Thai line height < 1.5 | Hint tabs and the guess explanation now take `--leading-body`. |
| 9 | Targets < 48 px | Tour 48, language select 48 (learner frames and the opening frame), "Show the steps" 48, welcome buttons 48, app header 48 at 375. Measured 0 under 48. |
| 10 | Trace controls under the stage | Back / Step / Reset sit under the trace in zone 1; the Guess step's empty zone 1 gets the waiting panel. |
| 11 | Content cut, nothing says more is below | "More below" in every zone that scrolls (ZoneScroll / StageFrame `more`); blocks fit to 0.75 at ≥1024; the dock's task line measures what is clipped; short screens (≤820 high) get an icon Back and a one-row welcome note so the task's "What to do" line shows at 1366×768. |

Minors: lucide strokes all 2.25 (Star and CheckMark too); custom chevron on the `<details>` (kit look); StageWait says "Still loading" after 15 s; one shared clock from page loader to stage wait (no 0:00 restart); look-again and cheer skip under calm and instant trails (test); scratchAssets test now asserts durations, rest poses, right → cheer and wrong → look-again; text 16 px ("Language", tour); "See previous round" and the More menu: kept and explained below; the app header at 768/375: open, below.

## Critique (what is still off, scored in the sheet)
1. **Empty stage foot at 1920.** The 340 band leaves about 250-280 px of paper under the stage card. The plan fixes the band; the right fill is the stage foot's own content (Boxes, verdict), which is short on these steps.
2. **"More below" at 1366 and 1440.** The verdict, the hint tabs, the reason and part of the task card wait behind "More below" on short screens. Each zone says so; nothing is unreachable.
3. **The app header at 768 and 375.** It shows above the lesson bar (the mock has only the lesson bar). It carries the language switch and Sign out for these sizes; removing it needs a home for those two in the lesson bar's More menu. Not done this round; it is the app frame, outside the P1 kit pieces.
4. **Nameless current dot at 1366 Guess** (EN and TH): six dots plus the bar's other parts leave no room for the name at 1366. The heading under it names the step.
5. **Phone Blockly.** The long "prompt for … with message" block runs past the editor at 375; the editor scrolls. Fitting it would take blocks to about 0.5 (fields about 8 px), worse for a child's finger.
6. **"See previous round" and the More (…) menu** are not on the button list. See previous round appears only after a finished round (the plan's "look back"); More holds sound and the tour, which the plan needs somewhere on student pages (sound on by default with a toggle, Owner digest). Kept; Relief may rule otherwise.
7. **Loading 0-400 ms** is plain paper before the boot rings (the HTML has not parsed yet).

## UI/UX Pro Max checklist (priority 1-8)
- **Accessibility: PASS (measured).** Every control named; the icon-only Back at short screens keeps its name for screen readers; trace and stage `aria-live` lines; focus rings visible on keyboard.
- **Touch: PASS (measured).** Learner targets under 48 px: 0 in all 20 views.
- **Performance: PASS (measured).** Loading CLS 0.0024-0.0626 (all under 0.1); WebGL canvas present in every view; no new assets.
- **Style: PASS.** Tokens only; lucide at stroke 2.25; one main button per dock.
- **Layout: PASS (measured).** Sideways scroll 0 everywhere; no page scroll at 1920 / 1440 / 1366; zones full width with 16 px gutters at 1920, 2000 and 2560.
- **Type and colour: PASS (measured).** No visible text under 16 px; Thai body line height from `--leading-body` (1.6+); Blockly SVG fields are a note only.
- **Motion: PASS.** Stepper 420 ms elastic (kit); oasis peek eased in and out; calm mode drops the peek, cheer and look-again (test). Not filmed this round.
- **Forms / feedback: PASS.** Right / wrong verdicts with a reason; Pong cheers on right and looks again on wrong; the trail card says how far the oasis is.
- **Not checked:** stepper motion clip, dark theme, the finished-lesson tray and final oasis walk (writes data), a wrong Check (writes data).

## Craft tool output
None this round: no new picture, 3D or sound asset. The stage keeps the gated Pong desert scene and the Blender-made Pong clips (b1319dcd).

## Kit pieces used
LessonWorkspace, ZonePanel, ZoneScroll, LessonTopBar, LessonStepper, StepHeading, TaskBrief, StageFrame, ActionDock / DockButton, SideTray, SaveState, IslandBadge, OrbitalLoader (P1·B).
