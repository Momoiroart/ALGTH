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


## 40/40/20 placement revision — 26 September 2026

The user refined the layout to equal code and playground columns with a wider lesson column. Desktop now uses 2fr / 2fr / 1fr after gaps and fills the page width. Keyboard helpers and Run share the bar below the editor; Code tools remain in its header. Playback controls are above the playground. Output and Final result occupy aligned lower sections. The right column shows Mission, Hints (including Full lesson guide), then Practice.

A dedicated production suite (`npx playwright test --config playwright.minimal.config.js`) passed 20 checks across Chromium and WebKit. It measures the proportions and occupied width at 1366 and 1920 pixels, checks the requested control/result placement, all four preset themes including active Tools contrast, actual Python results and saved drafts, inline keyboard tools, phase progression, and phone guide focus. The former hidden-editor helper concern is removed by returning keyboard tools to the visible editor.

The independent source review found no material regressions in inline selection/history, run/pause handlers, or the final-result display. Final results read the completed simulation, separately from the replay frame.


Final balanced-layout validation: 102 unique targeted browser checks were covered green across final runs: 20 production placement checks across Chromium/WebKit, 66 legacy workspace/lesson checks (64 initial plus two corrected focus-fixture reruns), 15 production mobile checks across five profiles, and 1 production local-Python/assets check. All twelve lessons' steps and quizzes were exercised by the legacy coverage. The mobile runs covered real execution, saved drafts, replay, pairing, undo/redo, indentation, and guide navigation. These results replace the earlier experimental two-pane and fixed-width-column acceptance targets. No physical-device or robot-upload claim is implied.


## Persistent guides and shared studio layout - 26 September 2026

The full current-step lesson guide is now the default right-hand pane, with an independent scroll area and the saved note below it. The same 40/40/20 workspace placement is used by standalone Code studio, which has a concise experiment guide and project notes. File controls are beneath the editor; run destination is above the playground; final results and simulated inputs are below it. The experiment selector is compact and grouped with the studio title at the top right.

Independent review traced draft and response persistence, preview isolation, destination cancellation, step/quiz progression and keyboard focus. It identified one newly introduced dialog edge case: hiding robot details inside the enlarged view also hid Close and made Escape return focus to the document body. A deterministic browser comparison confirmed that keeping details open restored Enlarge, while hiding details lost focus. Close now stays outside those details; dismissal focuses Enlarge when visible, or Inspect robot otherwise. Both branches were rechecked, including phone dialog overflow.

Visual checks inspected the actual desktop and phone renders, not only element presence. The small-screen studio shortcut was moved clear of the application header; narrow guide exercises were changed to one column regardless of the overall monitor width. Advanced replay controls remain available in Inspect robot.

Final validation: 152 unique targeted browser checks passed across final runs: 36 production layout/flow/guard checks across Chromium and WebKit, 88 broader content/runtime/workspace regression checks, 15 mobile checks across five device profiles, 12 production robot checks, and 1 production local-Python/assets check. This was not one uninterrupted 152-test run. The regression suite first passed 87/88; one obsolete geometry fixture was replaced with assertions for the newly requested destination row and passed on rerun. The new guard batch initially passed 3/4; its hidden phone-guide query was corrected to use the intended desktop viewport, after which all four passed. No unresolved application defect remained.

Checks include default guide visibility and independent scrolling, notes pinned below it, 40/40/20 desktop geometry at 1366/1440/1920 widths, inline tool positions, actual Python/sensor execution, all 12 lesson activities/quizzes, teacher preview isolation, draft/note/theme continuity through the full-studio round trip, the compact top-right project picker, locked-project return restrictions, advanced replay, and dialog keyboard focus. Four theme palettes passed accessibility checks. The final production checks include the 12px file-tool labels; a direct phone geometry check also confirmed all four buttons fit without horizontal overflow.

Builds and patch whitespace checks passed. The source archive at backups/20260926-before-persistent-guide/source.zip was CRC-verified. These are browser-emulated device checks; no physical-device keyboard/audio or robot-upload certification is claimed.
