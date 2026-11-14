# P1·B · lesson loading states · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14)

Design file: `design.md` "Lantern Isles" (hook on in this worktree, reads Lantern Isles). Mode: Operate (a learner waiting for a task), with the stage as the Experience part.
Target: PLAN_NOW P1·B on the P1 mock (`docs/plan/pictures/mock/t1-lesson.png`, `t1-lesson-phone.png`). Lesson: HKICO Py1 L1 (Blockly), student `demo.student.ready`.
Capture: `capture/capture.mjs` (rings, frame, stage × 5 sizes × TH/EN; slow 1440; calm 1440; kit page). Each wait is held by delaying requests in the browser (the lesson REST read, the player chunk, the desert `.glb` models); no data changes. Nothing is pressed except Esc for the tour. `capture/probe-editor.mjs` measured the editor skeleton's space.

## What the target asks
While a lesson loads, the student sees where they are and that it is coming: the lesson's own frame (top bar, three zones in the mock's order), the stage showing the island scene with the orbital loader (1400 ms, 220 ms stagger) and a timer, shimmer bars (1500 ms) where words will be, nothing jumping when it lands (CLS < 0.1), a calm version with no motion, and a "still loading" line when slow.

## Critique
1. **Three waits, one look.** The old SandBoatLoader (a one-off spinner) is gone. The kit has `OrbitalLoader`, `Skeleton` / `LessonSkeleton`, `StageLoading` and `SandBoatScene`; the lesson uses them for (a) the lesson row (rings), (b) the player chunk (the full frame with skeleton bars and the stage card) and (c) the 3D models (the stage card over the live lesson).
2. **Nothing jumps.** The frame is the real `LessonWorkspace`; only the bars shimmer. The editor skeleton holds the editor's own height (at 375 the jump was 0.124 before; now the whole settle is 0.049-0.052). Stage waits: CLS 0.
3. **The card never covers the boat.** The card sits at the top of the sky at every size; the scene is a one-track grid so the ground is never cropped; on wide, middle-height stages (768 tablet) the rings, words and timer share one line; under 300 px the rings shrink and the toy hides; under 220 px only the words.
4. **Calm.** Still ring at 60%, no shimmer, no boat crossing, the tip joined to the card. With calm on, the stage does not wait for 3D: the flat trail shows at once.
5. **The tour waits.** The page tour no longer starts over a loader: it waits while `[aria-busy=true]` is on the page (test), and starts after the lesson lands (landed pictures).
6. **Still off (scored in the sheet).**
   - The rings state wears the app header, not the lesson top bar (the lesson row is not read yet).
   - The frame columns differ from the landed lesson's (wide trace is chosen by the lesson).
   - Empty paper under the skeleton bars at 1920 and 1440.
   - The sun sits partly behind the card at 1440 and 1366; at 1920 the mast tip touches the card.
   - The 375 frame's top bar has only the back chevron until the lesson lands.
   - The stage wait has no "still loading" line, on purpose (the lesson is usable underneath; the trail takes over at 20 s).

## UI/UX Pro Max checklist (priority 1-8)
- **Accessibility: PASS (measured).** `aria-busy=true` on the frame and stage waits; the loader words are a `role=status` line; the timer is aria-hidden (a screen reader hears the words, not every second); the sand-boat SVG is aria-hidden. The tour waits for the lesson.
- **Touch: PASS (measured).** Targets under 44/48 px: 0 in all 38 views.
- **Performance: PASS (measured).** CLS 0.047-0.052 on frame → lesson, 0 on stage → lesson. No new raster assets (the scene is an SVG of tokens; Pong is the existing trail picture). Loader shows only after 200 ms, so fast loads never flash it.
- **Style: PASS.** Tokens only (`--island-desert*`, `--island-train`, `--color-primary`, `--color-surface`, `--radius-card`, `--radius-stage`). Grain 4%. No nested cards: calm joins the tip and the rings into one card.
- **Layout: PASS (measured).** Sideways scroll 0 in every view. Container queries fit the card to the canvas (≤ 220, ≤ 300, 301-400 × ≥ 480).
- **Type and colour: PASS (measured).** Words 16 px; Thai loader line 1.65, Thai zone titles 1.5 (heading floor 1.35); timer in JetBrains Mono with tabular numbers.
- **Motion: PASS (code + test).** Orbital 1400 ms with 220 ms stagger, shimmer 1500 ms sweep + 400 ms rest, boat bob 1600 ms; all stop under reduced motion and `data-motion=calm`. Not filmed (see Not checked).
- **Feedback: PASS.** Each wait says what is loading and how long; the frame says "Still loading…" past 15 s.
- **Not checked:** a motion clip; the dark theme; a live 3D failure hand-over at 20 s (unit test only).

## Craft tool output
No new raster, 3D or sound asset. The sand-boat scene is a hand-drawn token SVG in the kit (`SandBoatScene`), recorded in `packages/ui/provenance.json` as our own work.

## Kit pieces used
P1·B-a `LessonSkeleton` / `Skeleton`, P1·B-b `StageLoading`, P1·B-c `SandBoatScene`, S3 `OrbitalLoader`, P1-a `LessonTopBar` / `ZonePanel` / `LessonWorkspace`.
