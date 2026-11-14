# P1 · HKICO lesson (3-zone workspace) · Impeccable critique + UI/UX Pro Max checklist

## Round 3 (Claude, 2026-11-14 18:20): Relief re-gate 9083bcfa fixes 1-6, head 1ddc5990 on claude/t1-p1-fix
Pictures: `capture/shots/final/` (20 views retaken at 1ddc5990), measures `capture/shots/final/measure.json`. Score sheet: `score-sheet.md` (rewritten for this round; lowest row 90).

| # | Relief 17:01 item | Now (commit) |
|---|---|---|
| 1 | Tests break on CRLF checkouts | Tests fold CRLF before matching (13c0c53f). |
| 2 | Guess cards below the fold / behind "More below" on PC | Cards pinned in the task zone foot over the main button from 1280x700, 2-up from 192 px (b4ee884d). All 5 cards + main button in view at 1366 / 1440 / 1920 EN+TH. |
| 3 | Zoom buttons stacked over the blocks | One bottom row left of the bin (ffdf95c9). |
| 4 | Lines name the button with brackets | The button named as on screen, no brackets (76193eb3). |
| 5 | Two bars while the lesson loads at 768/375 | A single kit bar plus More at every width, same height from the first wait frame to the lesson (944a1dfb). |
| 6 | Shimmer loops past one cycle | One 1500 ms cycle (5fa6c4df). |
| self | 1440 Guess: the task sat under "More below" and the dock had no task line | The check measures the task words, not the card, clipped by "More below"; the dock repeats "What to do ..." (1ddc5990). |

What is still off (round 3): (a) at 1440/1366 Guess the task card itself waits under "More below" (the dock carries its line; a sliver of the card top shows); (b) at 1440/1366 Write the task grid, hints and the Pong card's last line wait behind "More below"; (c) 1920 short zones leave 270-380 px of paper below; (d) at 768 the stage is below the fold (phone order) and a revisit's dock shows the status, not the task line; (e) 375 EN Write welcome buttons stack on 2 rows; (f) Write and Guess use different column widths; (g) Relief's minors (calm tour popup, sun disc behind the wait card, raw px values, throttle markMore) not changed.
Round 2 points now closed: the 1920 Guess look-back card cut (fix 2), Blockly's recenter button over the long block at 1366 (zoom row, fix 3).

UI/UX Pro Max checklist (round 3, measured in all 20 views): Accessibility PASS (every control named; the dock task line is text, not a live region). Touch PASS (0 learner targets under 48). Performance PASS (WebGL present; the task check is throttled to one per frame (requestAnimationFrame) on passive scroll, resize, ResizeObserver and a MutationObserver on `data-more`). Style PASS (tokens only; one main button per dock). Layout PASS (sideways scroll 0; stage 240-340 in every view). Type PASS (no visible text under 16). Motion: shimmer one 1500 ms cycle (code), not filmed. Feedback PASS (verdicts with a reason). Not checked: first-visit Guess, dark theme, 2000/2560, the finished tray and a wrong Check (write data).
Craft tool output: none (no new picture, 3D or sound asset). Kit pieces used: LessonWorkspace, ZonePanel, ZoneScroll, LessonTopBar, LessonStepper, StepHeading, TaskBrief, StageFrame, ActionDock / DockButton, SideTray, SaveState, IslandBadge, ChoiceCard, OrbitalLoader, LessonSkeleton, StageLoading (P1·B).

## Round 2 (Claude, 2026-11-14 17:00): Relief gate 6c7a4f4e fixes 1-9, head 523bf25f on claude/t1-p1-fix
Hook on in this worktree, reads `design.md` "Lantern Isles"; no findings on any edit this round. Pictures: `capture/shots/final/` (20 views, `capture/final.mjs`), measures `capture/shots/final/measure.json`. Score sheet: `score-sheet.md` (rewritten for this round).

| # | Relief 13:35 item | Now (commit) |
|---|---|---|
| 1 | Lines say press "Check", no Check button | Every line names the dock's own button ("Check my code" / "ตรวจโค้ด"); [Check] / [Run] show as button chips; a passed step says it is done (4dcb5230). |
| 2 | 1366 Guess picture 186 / 194 | Pong's line moved out of the canvas into the stage foot; picture 240 EN / 244 TH (92cf37b1). |
| 3 | 375 TH Sign out 46 px | 48 × 48 on a learner's bar (8f9e9f75). |
| 4 | 375 brand 14 px | 16 px on a learner's frame (8f9e9f75). |
| 5 | Empty space in the zones | From 1280 each zone is as tall as its content; the wait panel no longer stretches (a834450b). Paper now shows below a short zone instead. |
| 6 | Content behind "More below" while space is empty | Answer cards in pairs, trail card below the verdict, short-PC task line 20 px (a834450b). Open: 1920 Guess look-back cuts card C/D; 1440/1366 still scroll the task grid and hints. |
| 7 | 1366 current dot has no name | Named at 1024-1366; Saved folds to its tick there (35f2cf74). |
| 8 | 768/375 header, number dots, welcome under dock, lock with no word | Kit bar alone; ticks + named dot; welcome note on top; Next lesson leaves the bar below 1024 (the tray carries it); foot gap 9-17 px (b3f6c9ed). |
| 9 | 375 EN Got wraps, block past the edge, dock 147 | Goal strip name-over-box 104 px; dock 118 px with the status beside the main button; edge fade + arrow chip when blocks pass the edge (edfdd95a). 375 Guess: the status keeps both lines beside "Answer again" (523bf25f). |

What is still off (round 2): (a) the Guess look-back at 1920 cuts the right answer card under "More below" while the trace zone ends 380 px early; (b) at 1366 Blockly's own recenter button sits over the long block's end; (c) at 1440/1366 the task grid, hints and the Pong card's last line wait behind "More below"; (d) at 768 the stage is below the fold (phone order); (e) Relief's three minors (calm tour popup, sun disc behind the wait card, en-2000 peek return) not changed.
Round 1 points now closed: the app header at 768/375 (fix 8), the nameless dot at 1366 (fix 7), phone Blockly running off the edge with no sign (fix 9's fade + chip).

UI/UX Pro Max checklist (round 2, measured in all 20 views): Accessibility PASS (every control named; the arrow chip is decorative, aria-hidden, takes no tap). Touch PASS (0 learner targets under 48). Performance PASS (WebGL present; no new asset). Style PASS (tokens only, lucide 2.25, one main button per dock). Layout PASS (sideways scroll 0; stage 240-340 in every view). Type PASS (no visible text under 16; Thai body `--leading-body`). Motion not filmed. Feedback PASS (verdicts with a reason; the dock status says what is open). Not checked: first-visit Guess, dark theme, 2000/2560 this round, the finished tray and a wrong Check (write data).
Craft tool output: none (no new picture, 3D or sound asset). Kit pieces used: LessonWorkspace, ZonePanel, ZoneScroll, LessonTopBar, LessonStepper, StepHeading, TaskBrief, StageFrame, ActionDock / DockButton, SideTray, SaveState, IslandBadge, ChoiceCard, OrbitalLoader (P1·B).

## Round 1 (Claude, 2026-11-14 12:45, gate-fix round for b1319dcd)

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
