# Visual robot playground

The lesson workspace and full Code Studio now show an interactive robot playground in Web simulator mode. Run Python, then choose **Watch run** to replay its recorded robot actions. **Load moving demo** offers a short route with turns, lights, a heart and a sound request; replacing an existing draft still requires confirmation. Loading it does not execute code.

## Views and controls

- **Play mat** shows the buggy, heading, route and a distance grid that fits the retained route. Movement and signed finite turns interpolate between actual post-action snapshots. The robot footprint remains inside the mat on long routes.
- **Robot board** shows a schematic screen, four lights, camera indicator, controller, wheels, A/B buttons and seven line sensors. It is a learning illustration, not a wiring diagram or physical board specification.
- Watch/pause, previous/next action, reset, an integer scrubber and three playback speeds share one replay position. Enlarge opens a native modal dialog with the same state and keyboard controls. Closing pauses and returns focus to Enlarge.
- Reduced-motion preference uses discrete recorded states. Switching to the hidden Lesson pane on a narrow screen, hiding the browser tab, or closing the enlarged view pauses playback. Returning to the lesson code pane preserves its paused position.
- Final result stays separate from Replay state. Editing code, changing simulated inputs or starting another run invalidates the previous replay. Switching to Real robot removes the web playground.

## What the demonstration means

The Python model records a detached snapshot after every robot API action. The initial frame has a blank screen, lights off, stopped motors and pose `(0, 0, 0)`. Signed turn metadata preserves full revolutions and clockwise/counterclockwise direction. Playback does not parse English action-log messages to calculate movement.

Only the first 200 actions are retained. A visible notice reports omitted actions; playback never jumps to an unrecorded final position. Python errors can leave a partial trace, with an explicit notice alongside the actual error. Programs containing only console output have no robot replay actions.

The replay pace is for learning, not physical timing. Continuous motor requests show intent without inventing distance or duration. Sensor readings stay at the learner's configured values; the mat does not detect obstacles or lines. Animated display requests retain their existing cleared ending state and explanatory caption. Sound requests appear as actions without audio playback. Screen artwork abbreviates long text; Replay state retains the normalized text.

No physical robot is connected or uploaded to. Real hardware testing remains deferred while the owner works remotely. The current browser model cannot establish motor accuracy, collision behavior, timing, camera recognition or upload success.

## Verification

See the validation record below for browser, mobile-profile, production and runtime checks. Mobile profiles exercise WebKit/Chromium touch behavior on Windows; physical phone/tablet keyboards, memory limits and robot transport still require device testing.

### Validation record, 2026-09-25

- 35 distinct development browser checks passed across IDE, embedded lessons, run destinations and the eight new playground cases. The combined run passed 34/35; one existing check hit its five-second content assertion while the lazy editor modules were still loading. A separate unchanged rerun reproduced that startup failure. Traces showed pending module requests, not Python execution or malformed replay. An explicit 30-second editor-ready assertion was added, retaining the original content and runtime assertions; the affected check then passed (53.9 seconds total).
- Five production touch-profile checks passed: iPhone portrait/landscape and iPad portrait/landscape in WebKit, plus Pixel 7 in Chromium. Each runs real Python, steps the recorded screen output, opens the board and enlarged dialog, switches destinations and verifies saved drafts. This is the targeted flow, not a rerun of all 15 existing mobile tests.
- The production check passed, verifying local Python asset responses, actual factorial output, a recorded screen action, embedded lesson routing and no external runtime requests.
- 18 CPython simulator semantic checks and 12 Node boundary checks passed. Coverage includes detached post-action snapshots, full signed rotations, the first-200-action cap, errors after partial execution and rejecting malformed frames.
- Production build passed. Independent source review found no remaining blockers after the hidden mobile workspace pause fix. Desktop mat/board and phone layouts were visually inspected; themed dialog checks include axe accessibility and overflow checks.

The phone element screenshot briefly included an offscreen skip link. A repeat with DOM bounds and a viewport screenshot showed it remained above the viewport at `top: -80px`, with focus correctly restored to Enlarge. No application change was needed for that capture artifact. Disabled replay controls were subsequently given explicit muted styling.

The 71 distinct checks above are targeted coverage for this revision, not a claim that every historic suite or a physical device/robot was retested.

After the final disabled-control styling adjustment, both themed enlarged-dialog accessibility checks passed again, and the rebuilt production flow passed again (18.4 seconds). These reruns do not add to the distinct-check count.

A verified complete-history backup of the previous commit, `cde14c1`, is saved locally at `backups/20260925-before-robot-playground/before-robot-playground.bundle`. The backup is ignored by Git.
