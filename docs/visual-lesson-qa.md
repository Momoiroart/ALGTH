# Visual lesson redesign QA

## Goal and scope

Make the coding lesson understandable for ages 8-12: a visible current task, readable code, immediate robot feedback, and one-click visual help. Preserve the existing Python worker, saved drafts, lesson progression, puzzles, quizzes, and custom palettes.

## Changes reviewed

- Desktop: code/output, robot, and mission in three panes. At 1366x768, the main controls fit without page scrolling.
- Phones: Code / Robot / Mission focus views keep the editor mounted. A successful robot program opens the Robot view and replays automatically; errors remain available in Code.
- Predict, Explore, Build, Create and Quiz show phase-specific tasks. Build opens the real block puzzle; creation goals come directly from the lesson. Predictions do not grade edited programs.
- One click opens all visual hints for the task. The full guide remains available for detailed explanations, notes and quizzes.
- Motor audio uses a local, normalized real recording with documented CC0 provenance. Named sound effects remain synthesized; recording failure is labeled. This is not a verified AlphaPi recording.

## Independent agent reviews

The content agent compared all 12 lesson summaries and 36 creation criteria with source data. All nine coding lessons were measured at 1366x768; their default mission panels were 399-464 pixels high and their Next buttons ended between 584 and 648 pixels. The three plan-only lessons were excluded from coding-workbench geometry claims.

The audio agent verified actual WAV decoding and BufferSource playback in Chromium, motor waveform onset, pause/resume, mute, disposal, and failed-recording fallback. First 900 ms RMS was 0.1486 after removing the original quiet onset. No human listening assessment or real-robot comparison was performed.

The independent source reviewer traced pane switching, progression, preview isolation, autoplay visibility and audio cleanup. The final source verdict was ship subject to passing browser regressions.

## Issues found and fixed

1. Reused example cues contradicted the creation task: each lesson phase now uses its own task and hints.
2. Short movements began with near-silent audio: the recording now uses a normalized steady excerpt with edge fades.
3. An open robot inspector covered replay controls on long traces: it is now physically contained inside the scene.
4. Phone Prepare for robot targeted a hidden guide: it selects Robot before focusing the guide.
5. Try code here could focus a hidden editor: it now waits for the visible Code render before focusing.
6. Visual Next step targeted the hidden guide heading: it now focuses the visible mission heading.

Physical-device software keyboards and actual robot upload remain outside this remote validation. The previous revision is preserved in backups/20260925-before-visual-missions.

A production phone-landscape check also caught navigation scrolling out of reach. The responsive workspace navigation is now sticky; the short-phone editor keeps enough height for its terminal rather than clipping it.

## Final validation result

77 unique browser checks were covered green across final runs (not one uninterrupted run): 49 targeted development, 15 production mobile across five profiles, 1 production Python/assets, and 12 robot checks across Chromium/WebKit. The three reproduced application regressions were fixed and their focused tests passed. Test fixtures were updated for explicit mobile panes, automatic replay, board defaults, and lazy component readiness; those updates retained intermediate-state, draft, and runtime assertions. All 12 audio unit tests also passed.

Desktop geometry checks covered 1366x768 and 1440x900; theme accessibility covered Space, Ocean, Sunshine and Berry including tablet and phone layouts. Browser motor integration separately confirmed decoded recorded audio, immediate nonzero samples, mute/pause/resume, disposal and failed-download fallback. Build and git diff whitespace checks passed. Final QA verdict: ready for user review, with physical-device and hardware testing scope stated above.
