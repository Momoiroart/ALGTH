# Visual robot playground

The lesson workspace and full Code Studio now show an interactive robot playground in Web simulator mode. Run Python, then choose **Watch run** to replay its recorded robot actions. **Load moving demo** offers a short route with turns, lights, a heart and a sound request; replacing an existing draft still requires confirmation. Loading it does not execute code.

## Views and controls

- **Play mat** shows the buggy, heading, route and a distance grid that fits the retained route. Movement and signed finite turns interpolate between actual post-action snapshots. The robot footprint remains inside the mat on long routes.
- **Robot board** shows an original perspective reconstruction of the Ultra reference: silver chassis, orange beams, upright screen/camera, front ultrasonic eyes and four Mecanum wheels. A/B and line-sensor indicators sit beside it. It remains an illustrative model, not measured CAD or a wiring diagram. See [visual and sound references](robot-references.md).
- Watch/pause, previous/next action, reset, an integer scrubber and three playback speeds share one replay position. Enlarge opens a native modal dialog with the same state and keyboard controls. Closing pauses and returns focus to Enlarge.
- Reduced-motion preference uses discrete recorded states. Switching to the hidden Lesson pane on a narrow screen, hiding the browser tab, or closing the enlarged view pauses playback. Returning to the lesson code pane preserves its paused position.
- Final result stays separate from Replay state. Editing code, changing simulated inputs or starting another run invalidates the previous replay. Switching to Real robot removes the web playground.

## What the demonstration means

The Python model records a detached snapshot after every robot API action. The initial frame has a blank screen, lights off, stopped motors and pose `(0, 0, 0)`. Signed turn metadata preserves full revolutions and clockwise/counterclockwise direction. Playback does not parse English action-log messages to calculate movement.

Only the first 200 actions are retained. A visible notice reports omitted actions; playback never jumps to an unrecorded final position. Python errors can leave a partial trace, with an explicit notice alongside the actual error. Programs containing only console output have no robot replay actions.

The replay pace is for learning, not physical timing. Continuous motor requests show intent without inventing distance or duration. Sensor readings stay at the learner's configured values; the mat does not detect obstacles or lines. Animated display requests retain their existing cleared ending state and explanatory caption. Sound requests can play original synthesized previews after sound is enabled; these are not verified recordings of the built-in robot sounds. Screen artwork abbreviates long text; Replay state retains the normalized text.

No physical robot is connected or uploaded to. Real hardware testing remains deferred while the owner works remotely. The current browser model cannot establish motor accuracy, collision behavior, timing, camera recognition or upload success.

## Verification

See the validation record below for browser, mobile-profile, production and runtime checks. Mobile profiles exercise WebKit/Chromium touch behavior on Windows; physical phone/tablet keyboards, memory limits and robot transport still require device testing.

### Initial playground validation, 2026-09-25 (commit 437c244)

- 35 distinct development browser checks passed across IDE, embedded lessons, run destinations and the eight new playground cases. The combined run passed 34/35; one existing check hit its five-second content assertion while the lazy editor modules were still loading. A separate unchanged rerun reproduced that startup failure. Traces showed pending module requests, not Python execution or malformed replay. An explicit 30-second editor-ready assertion was added, retaining the original content and runtime assertions; the affected check then passed (53.9 seconds total).
- Five production touch-profile checks passed: iPhone portrait/landscape and iPad portrait/landscape in WebKit, plus Pixel 7 in Chromium. Each runs real Python, steps the recorded screen output, opens the board and enlarged dialog, switches destinations and verifies saved drafts. This is the targeted flow, not a rerun of all 15 existing mobile tests.
- The production check passed, verifying local Python asset responses, actual factorial output, a recorded screen action, embedded lesson routing and no external runtime requests.
- 18 CPython simulator semantic checks and 12 Node boundary checks passed. Coverage includes detached post-action snapshots, full signed rotations, the first-200-action cap, errors after partial execution and rejecting malformed frames.
- Production build passed. Independent source review found no remaining blockers after the hidden mobile workspace pause fix. Desktop mat/board and phone layouts were visually inspected; themed dialog checks include axe accessibility and overflow checks.

The phone element screenshot briefly included an offscreen skip link. A repeat with DOM bounds and a viewport screenshot showed it remained above the viewport at `top: -80px`, with focus correctly restored to Enlarge. No application change was needed for that capture artifact. Disabled replay controls were subsequently given explicit muted styling.

The 71 distinct checks above are targeted coverage for this revision, not a claim that every historic suite or a physical device/robot was retested.

After the final disabled-control styling adjustment, both themed enlarged-dialog accessibility checks passed again, and the rebuilt production flow passed again (18.4 seconds). These reruns do not add to the distinct-check count.

A verified complete-history backup of the previous commit, `cde14c1`, is saved locally at `backups/20260925-before-robot-playground/before-robot-playground.bundle`. The backup is ignored by Git.

## Replica, wheel and compact-workspace revision

The main workbench now keeps the editor and simulator adjacent on wide screens. Smaller screens use a focused Code & result view; the Lesson switch returns to the reading material. Opening the code workspace scrolls only after its lazy editor mounts so the first-frame short fallback cannot swallow the scroll. Editor text and 44px touch controls stay usable. Secondary file tools, editing help, final results and sensors use disclosures. Full Replay state and sound selection live in **Inspect robot**. The main surface keeps the route/model, position, action, wheel activity and playback controls visible.

Each robot API event now carries validated `motion` and `sound` metadata. Wheel animation uses command direction/speed and replay position, not English captions. Its four signed phases remain fixed when paused or scrubbed; reduced motion steps them between frames. Zero speed, zero distance and zero angle produce no wheel motion. Sideways and diagonal commands use an illustrative Mecanum pattern. Continuous intent can turn the wheel drawing during replay without inventing chassis distance. This is not calibrated RPM or electrical polarity.

Sound starts muted. Enable the speaker switch during replay, or choose a named preset and **Hear** inside Inspect robot. All 14 documented names have distinct original short tone patterns; motion adds a quiet synthesized motor hum. A visible caption identifies synthesized sound previews. Volume, mute, pause, scrubbing, code/input changes, new runs, hidden panes/tabs, dialog close, robot-mode switch and unmount stop or invalidate pending sound as appropriate. Manual Hear pauses replay and runs after replay-effect cleanup, so it is not immediately canceled. No vendor artwork, recording or executable is shipped.

AudioContext is created/resumed only from a user action, following [MDN's Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). If the API is unavailable, the UI reports this and keeps the editor/simulator usable. The Windows WebKit build used here exposes no AudioContext; its checks verify that fallback. Chromium tests instrument actual Web Audio sources and an analyser, verifying nonzero generated samples, named preset frequencies and lifecycle cleanup. This is browser output validation, not listening on physical iPhones or iPads.

### Repeatable checks

```sh
npm run test:simulation
npm run test:boundaries
npm run test:playback
npm run test:robot
```

The robot browser suite checks motion/pause/zero speed, real audio where available, no-audio fallback, pending-audio cancellation during edits, and simultaneous editor/Run/Watch visibility at 390x844, 810x1080 and 1440x900 in both Chromium and WebKit. The dedicated config builds and serves the production app. As with the other suites, passing browser profiles does not certify real devices or hardware behavior.

### Revision validation, 2026-09-25

152 distinct checks passed across the revision runs:

| Scope | Checks | Result |
| --- | ---: | --- |
| IDE, embedded workspace, destination and prior playground | 35 | 29 first pass + 6 targeted rerun |
| Lessons, curriculum and coding-first progression | 41 | All passed together, 53.3s |
| Production mobile runtime/navigation across five profiles | 10 | 9 first pass + 1 targeted rerun |
| Existing production local-runtime flow | 1 | Passed, 8.2s |
| New production robot experience, Chromium and WebKit | 12 | All passed together, 49.3s including build/startup |
| CPython simulation semantics | 21 | Passed |
| JavaScript result boundary | 16 | Passed |
| Wheel replay and audio lifecycle | 16 | Passed |

The first development failures exposed a pale current-step label inheriting white text and an ambiguous Final result test selector after introducing a disclosure. The label contrast was fixed and selectors now target the summary explicitly. All affected checks passed on rerun. One Pixel test filled CodeMirror before the scheduled focus/selection settled; it now waits for editor focus and asserts the exact draft before running, and the rerun passed.

The new experience checks caught a real narrow-Chromium entry issue: scrolling during the lazy editor fallback was clamped while the page was short. Scrolling now also occurs after CodeStudio mounts/focuses; Run, editor and Watch fit inside the tested viewport without extra scrolling. The WebKit audio instrumentation initially assumed AudioContext existed; native inspection established it is absent from this Windows build. Tests now assert its honest unavailable-audio behavior, while Chromium verifies generated audio samples. Neither is a physical-device sound test.

Audio helper tests caught inherited preset names and source creation after disposal; both were fixed. Independent source review caught manual-preview/replay cleanup races and missing cancellation for edits before a first result. An explicit manual-preview request and code/input/run invalidation fixed them; browser checks confirm cancellation and audible samples after Hear during replay. A completed continuous-motion trace keeps its wheels frozen and says Motion requested, so replay completion does not imply a physical stop command.

Final build, patch whitespace checks, themed accessibility and source reviews passed. This coverage does not include the unrelated admin suite or a real robot. A verified complete-history backup of pre-revision commit 437c244 is at `backups/20260925-before-ultra-replica/before-ultra-replica.bundle` (ignored by Git).

## Split workbench and personal colors (25 September 2026)

Coding lessons now open directly into a two-pane workspace: Python and its output on the left, a larger robot simulation on the right. The global navigation folds into its menu to give these panes more room. Lesson, Hints, Tools, Inputs and Results open as a single nonmodal side panel; the same tab or Close dismisses it, and Escape returns keyboard focus. Opening panels preserves the draft, output and current lesson step. Phones stack the two large work areas; tablets keep them alongside each other when space permits.

The Theme chooser retains Space, Ocean, Sunshine and Berry. My colors adds a preview, main color and background tint; Apply saves on this browser/device. Text and action colors are adjusted for readability, and backgrounds are softened. Switching to a preset clears custom CSS overrides without deleting the saved palette.

Rollback: `backups/20260925-before-split-workbench/RESTORE.md` describes the verified Git bundle, source archive and production archive of commit `0d22b2b`. Browser-local drafts and progress are separate from this backup. Hardware behavior still requires a real robot; this revision changes the workspace and colors, not the upload protocol or simulation physics.

Validation for this revision: 136 unique browser checks passed across the final runs: 104 development checks, 4 custom-theme checks, 15 production mobile checks (five device profiles), 1 production Python check, and 12 robot checks across Chromium/WebKit. Outdated drawer-navigation and phone compact-layout expectations were updated; three unchanged development cases passed on isolated rerun after initial failures (including ERR_NO_BUFFER_SPACE), with no reproducible app fault established. Screenshots inspected at 1440x900 and 390x844; theme controls inspected at 360x740. Production build and patch whitespace checks passed. These are browser emulations, not physical-device keyboard/audio or robot-upload certification.

## Visual lessons and recorded motor audio (25 September 2026)

The lesson bench now follows the supplied three-pane reference: code and output, robot, and a visible mission. Desktop panes use the available viewport height; the main run/replay/hint/next actions stay visible at 1366x768. Phone Code / Robot / Mission buttons switch mounted views without replacing drafts. Successful runs animate automatically; phones show the robot automatically when a run has robot actions. Screen/light lessons initially show the robot board; movement lessons show the route mat. Prepare for robot reveals its guide on phones.

The mission changes with Predict, Explore, Build, Create and Quiz. Icon maps describe the worked example; the build summary and creation criteria come from the current task. One click reveals visual hints, with no nested hint disclosures. The original full guide, block puzzles, walkthroughs, notes, quizzes and saved progress remain available. The visual prediction checks understanding of the example, not the learner's edited program.

Motor playback now uses a local CC0 recording excerpt, with speed-dependent playback rate and existing mute/pause/reset cleanup. It is a generic electric motor, not a verified AlphaPi recording or calibrated RPM model. Named sound effects remain synthesized. The inspector explains this distinction; a failed recording load is labeled as a synthetic fallback. See motor-audio-source.md for source, license, transformations and hash.

Rollback sources and a verified full-history Git bundle of e38c1ae are in backups/20260925-before-visual-missions. Browser-local progress is separate.

Final validation: 77 unique browser checks green across final runs (49 development, 15 mobile, 1 production Python/assets, 12 cross-engine robot), plus 12 audio unit tests. See visual-lesson-qa.md for findings, fixes and scope.

## Balanced reference placement (26 September 2026)

The final requested desktop split is 40% code, 40% playground, and 20% mission/hints/practice (after gaps). The outer main width cap is removed for coding lessons, leaving roughly 11px edge gutters even at 1920px. Output has a dedicated lower section beneath the editor, aligned with a visible Final result section beneath the playground. The final result uses the completed simulation state, independently of the replay frame.

Code tools stay in the editor header. Compact keyboard helpers and Run share the bar below the editor. Playground view/replay/sound controls sit above the scene. Mission, Hints, and Practice appear in that order in the right column; Full lesson guide opens directly from Hints. File actions, robot destination and sensor inputs remain in Tools. Phone views are Code, Robot and Hints.

This supersedes the earlier toolbar placement and fixed-width hint column. The two-pane-only experiment was superseded by the user's clarified reference before release.

Validation: 102 targeted browser checks green across final runs (20 cross-engine placement, 66 legacy lessons/workspace, 15 mobile, 1 local-Python production). Build and patch checks passed. See visual-lesson-qa.md for scope.

## Persistent full guide placement (26 September 2026)

This revision supersedes the placement above. Coding lessons retain the 40/40/20 desktop columns. The right column now contains the actual full current-step guide by default, with its own scroll area and gated step selector. Walkthroughs, hints, practice, creation tasks and quizzes use their original interactive components. The note field is anchored below the guide scroll area. Hints precede practice.

Keyboard helpers and Run remain below the code editor, followed by visible Reset, Import, Copy and Download tools, then Output. Reset restores the worked example through the existing confirmation dialog; Create adds its challenge starter action. The playground has the Web simulator / Real robot choice above it. Final result and editable practice-world readings sit below it; longer sensor controls scroll independently. Open full studio is visible at the top right and carries the saved lesson draft into the full studio.

Phones retain Code / Robot / Hints views without unmounting the editor; Hints directly shows the full guide. Tablet layouts use two working columns with the full guide below. A source archive of the preceding commit 96d786d is in backups/20260926-before-persistent-guide. Browser-local notes and progress are stored separately.

The standalone Code studio now uses this same workspace placement for both lesson projects and My own experiment. Its compact project selector sits beside the title at the top right. The right Studio guide explains free experiments; selecting a lesson project provides Return to lesson for its full guided activities. Project notes share the lesson notebook entry when applicable, and free experiments keep a separate saved note. Teacher previews cannot alter learner notes. The existing global theme carries across both screens.

Advanced replay tools (step backward/forward, restart, scrub, speed, enlarge, and moving demo) are available in Inspect robot in both workspaces. The inspector stays open across the enlarged view so closing it restores focus to a visible control. The action log is available beneath the practice-world readings.
