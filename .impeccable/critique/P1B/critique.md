# P1·B · lesson loading · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14 12:40, gate-fix round)

Design file: `design.md` "Lantern Isles" (hook on in this worktree, reads Lantern Isles). Mode: Operate (a learner waiting for a task), with the stage as the Experience part.
Target: PLAN_NOW P1·B on the P1 mock (`docs/plan/pictures/mock/t1-lesson.png`, `t1-lesson-phone.png`). Lesson: HKICO Bl1 L1 (Blockly), student `demo.student.ready`.
Capture: `../P1/capture/loading.mjs`, a cold open of the lesson URL with every layout shift logged and pictures at 150-10000 ms; 5 sizes × TH/EN plus calm 1440 TH/EN. Presses nothing but sign-in. The older held-wait pictures in `capture/` (rings / frame / stage, 05:20) stay as history of the first round.

## What the target asks
While a lesson loads, the student sees where they are and that it is coming: the lesson's own frame (top bar, three zones in the mock's order), the stage showing the island scene with the orbital loader and a clock, shimmer bars where words will be, nothing jumping when it lands (CLS < 0.1), a calm version with no motion, and a "still loading" line when slow (Relief fix 5).

## Critique
1. **The route paints the frame.** The lesson route shows the kit frame (`LessonSkeleton` on `LessonWorkspace` / `ZonePanel`, `Skeleton` bars, `StageLoading` over `SandBoatScene`) while the lesson row is read, so the page that lands has the same bar, zones and stage box. CLS 0.0024-0.0626 (was up to 0.193).
2. **Boot rings before the app.** `index.html` draws the orbital rings in plain HTML and CSS before the script runs, so the paper is blank only for the first ~400-900 ms.
3. **One clock.** `loadClock.ts`: the frame and the stage wait hand over without the clock jumping back to 0:00; a new load after a quiet spell starts again. "Still loading" after 15 s (test).
4. **Calm.** One still ring, no shimmer, the boat solid and still, the tip in the card.
5. **Still off:** 0-400 ms of plain paper; the sun disc sits behind the stage card at 1440-1920; at 375 the stage card is wider than the stage's inner edge; at 768 and 375 the app header shows above an empty lesson bar (same open item as P1); the zone-1 title is a bar, not a name.

## UI/UX Pro Max checklist (priority 1-8)
- **Accessibility: PASS.** Frame and stage waits carry `aria-busy=true`; the wait words are a `role=status` line; Exit and Language work during the wait.
- **Touch: PASS (measured in P1).** Exit, Language 48 px in learner frames.
- **Performance: PASS (measured).** CLS 0.0024-0.0626 in all 12 views; skeleton, not a spinner, for the >1 s wait; no new assets.
- **Style: PASS.** Tokens only; kit OrbitalLoader and Skeleton; shimmer 1500 ms, orbital 1400 ms / 220 ms stagger (kit tokens).
- **Layout: PASS (seen).** The frame matches the landed lesson's zones at every size; full width at 1920 like P1.
- **Type and colour: PASS.** Wait words 16 px; Thai body line height from `--leading-body`.
- **Motion: PASS.** Shimmer and rings only; calm drops both. Not filmed as a clip this round.
- **Feedback: PASS.** What is loading ("Getting Pong's desert ready…"), how long (clock), what to do meanwhile (calm tip), and "Still loading" when slow.
- **Not checked:** the "Still loading" line in a picture, the motion clip, the dark theme.

## Craft tool output
None this round (no new picture, 3D or sound asset).

## Kit pieces used
OrbitalLoader, Skeleton, LessonSkeleton, StageLoading, SandBoatScene, LessonWorkspace, ZonePanel, LessonTopBar.
