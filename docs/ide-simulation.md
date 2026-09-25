# Python IDE simulation contract

`src/runtime/buggy_simulator.py` is an original educational model used as a prelude to real Python execution. Python assignment, conditions, loops, lists, and errors are executed by Python; the robot functions update a simulated state. It is not a robot firmware implementation or a hardware transport.

## Integration

Load the prelude into the same Python globals as the learner program. Call `__sim_setup(inputs_json_string)` before execution. Then execute the learner program and read `__sim_result_json()` afterward, including after a learner exception when possible. The worker must preserve and return the actual exception rather than turn it into a successful run.

Use a fresh worker/environment for each run. `__sim_setup` resets model state but is not intended to erase every variable a learner created. The worker owns stdout/stderr capture, interruption, timeouts, and console output limits. Standard Python `print()` is separate from the robot's `print_data()` screen.

Inputs are a JSON object encoded as a string, with defaults:

```json
{
  "distanceMm": 3001,
  "buttonA": false,
  "buttonB": false,
  "lineSensors": [0, 0, 0, 0, 0, 0, 0],
  "cameraColor": null,
  "remoteKey": "none"
}
```

Distance is an integer from 50 through 3000, or sentinel 3001. Buttons must be Boolean. The line array has exactly seven integers, each 0 or 1. Camera color is null or an onboard supported color: red, green, blue, yellow, black, white. Optional remoteKey uses the documented onboard remote strings and defaults to none. Inputs remain fixed throughout a run; changing a control should affect the next run rather than claim live hardware input.

## Result

`__sim_result_json()` returns a JSON string representing:

```text
screen: { text, pattern: string|null, size, fontColor, bgColor }
lights: {
  FL: { on, color, rgb: [r,g,b], luminance },
  FR: { on, color, rgb: [r,g,b], luminance },
  RL: { on, color, rgb: [r,g,b], luminance },
  RR: { on, color, rgb: [r,g,b], luminance }
}
cameraOn: boolean
pose: { x, y, heading }
motors: { mode: "stopped"|"continuous", direction: string|null, speed }
events: [{ type, message, turnDegrees, motion, sound, state: { screen, lights, cameraOn, pose, motors } }]
eventsDropped: integer
```

Event types are display, screen, sound, light, move, turn, motor, input, and camera. There are no hardware-connected, uploaded, received, or physical-success fields. A result describes modeled state only.

Each retained event contains a detached **post-action** core-state snapshot. The snapshot has the same screen, lights, camera, pose, and motor schema as the final result, and never contains another event list. A UI can replay intermediate outputs and positions directly from these snapshots without parsing human-readable messages. Later commands do not change earlier snapshots, including nested RGB arrays.

`turnDegrees` is a signed finite number from -360 through 360. It is zero for all non-turn events. A finite turn carries its commanded signed angle only when speed is nonzero; a zero-speed turn carries zero. Full +360 and -360 values are retained even though both can finish at the starting wrapped heading. Playback should use this delta to preserve rotation direction rather than infer a shortest path from heading. Continuous turns still carry zero: no elapsed-time rotation is invented.

Every event also has required `motion` and `sound` fields. Their values are typed command metadata, not measurements inferred from English captions:

| Event/action | `motion` | `sound` |
| --- | --- | --- |
| Finite `move` | `{ direction, speed, distanceCm, angleDegrees: null }` | null |
| Finite `turn` | `{ direction: "clockwise" or "counterclockwise", speed, distanceCm: null, angleDegrees }` | null |
| Continuous `run`, `turn_left`, `turn_right` (`motor` event) | `{ direction, speed, distanceCm: null, angleDegrees: null }` | null |
| `stop_moving` (`motor` event) | null; post-action motor state is stopped | null |
| `play_sound` | null | Documented preset name |
| All other events | null | null |

Speed is an integer from 0 to 100; finite distance is an integer from 0 to 100 cm; finite turn angle is the requested signed integer from -360 to 360. Nonnegative turn angles use clockwise direction and negative angles use counterclockwise. A zero-speed turn retains its requested angle in `motion.angleDegrees`, but its effective `turnDegrees` is zero. Consumers must suppress wheel animation for speed zero, finite distance zero, or finite angle zero. Continuous commands supply intent only; they do not add an invented travel distance or rotation duration.

Sound names match the supplied manual's presets: happy, angry, yawn, correct, error, current, du, alarm, crash, drop, pass, massage, startup, and shutdown. These names identify calls; they are not bundled recordings. Any browser-generated educational sound must be labeled as an approximation rather than authentic Buggy audio. No measured wheel geometry, wheel speed conversion, or physical kinematic calibration is implied by the motion metadata.

Snapshots are captured after each API action. A distance read does not alter pose or outputs; color detection does auto-enable the simulated camera as documented. Sound events retain the unchanged core state. Animated display patterns still finish cleared, with the request described in the event caption rather than fabricated intermediate animation frames.

The result normalizer requires a valid core state in every event and validates the final core with the same helper. Missing frames or metadata, malformed RGB, invalid pose numbers, unknown event types, invalid turn deltas, and incompatible motion/sound values reject the entire simulation snapshot. Typed finite turns must agree with their effective turn delta; continuous motor metadata must agree with its post-action motor state. There is no legacy event fallback because runtime results are not persisted. All normalized state is detached and allowlisted; text remains bounded. This validates display shape and local consistency, not authenticity against deliberately edited Python globals.

## Supported robot functions

The exposed subset covers current lesson programs, accepted guided solutions, and their taught extensions:

- Screen/audio: `display`, `clear`, `print_data`, `play_sound`.
- Lights: `light_on`, `light_off`, `light_color`.
- Movement: `move`, `turn`, `run`, `stop_moving`, `turn_left`, `turn_right`.
- Inputs: `is_pressed`, `get_remote_key`, `get_US_distance`, `read_LTS`, `is_on_line`.
- Onboard camera: `camera_on`, `camera_off`, `detect_color`.

Unknown bare functions produce ordinary Python NameError. External modules are not supplied. No guessed import alias, camera1 replacement, firmware call, serial transport, microphone recognition, or unsupported vision recognition is installed. Supported Python imports are determined by the host Python environment, not fabricated as robot APIs.

## Modeling choices and limits

The supplied five-page Ultra manual defines names, documented argument sets, and return types. The implementation is conservative where its tables disagree: move defaults to the signature's 15, lesson examples pass explicit speed, distance is restricted to 0-100, and turn is restricted to the common -360..360 interval. Values outside bounds raise ValueError instead of using contradictory clamping descriptions. Boolean is not accepted as an integer argument. Ambiguous turn_around modes and direct wheel clamping behavior are not modeled.

The coordinate system starts at x=0, y=0, heading=0. Positive x is right, positive y is forward on the page, and positive heading is clockwise. A finite move uses the current heading and advances the idealized pose by its distance in centimeters; diagonal distances are normalized to path length. A finite turn updates heading modulo 360. Both finish with stopped motor state. Zero-speed finite commands do not change pose. These are declared model choices, not claims about real zero-speed command completion or physical precision.

Continuous run/turn commands update motor intent without integrating elapsed time or changing pose. There is no invented duration. Sound, finite moves, and turns occur in logical program order without physical waits. The simulator does not reproduce motor drift, acceleration, collision, stopping latency, 10-degree hardware precision, obstacle avoidance, or actual audio playback.

Static display patterns stay until another modeled screen command. Animated expressions are recorded as a play-once event and leave a clear screen at the end. Screen print and display replace the model's prior screen content; the model does not recreate a physical framebuffer or scrolling. A light change does not alter the screen. RGB values for named colors are visualization choices; the manual specifies names rather than calibrated RGB triples. Direct RGB uses model luminance 100; that is a display convention, not a measured brightness claim.

Button none means neither button and any means either. The model defines is_on_line("all") as all seven sensors detecting black; the manual does not detail this aggregate truth rule, so it must not be presented as verified firmware behavior. List reads return copies. detect_color returns the configured value and turns the simulated onboard camera on, matching the documented automatic-open behavior. It performs no image recognition and inputs do not change with the modeled pose.

## Resource controls

The model retains the first 200 events and counts dropped events. Each event message is bounded. Screen text is capped at 1000 characters; collections and other values use bounded reprlib formatting. Setup JSON is limited to 10000 characters. After 5000 API events, calls raise RuntimeError to stop accidental API-heavy loops.

An event slot is reserved after argument validation and the budget check, before state mutation; its snapshot is captured after the action. Once the trace is full, later actions still update final state but do not overwrite the last retained frame. Consequently the final result can be later than the end of the retained playback: `eventsDropped` must remain visible to consumers. Budget exhaustion occurs before the denied action mutates the model. If learner code fails after earlier completed actions, those actions and their post-action snapshots remain available as a partial trace; the actual Python error must still be reported.

These caps are not a sandbox for arbitrary Python or a bound on learner allocations before an API call. A loop with no robot call, a large allocation, or custom object representation requires the worker's independent timeout/termination and console caps. Learner code runs in the worker's Python environment and can alter its own globals; this model is for education, not adversarial isolation or grading security.

## Validation and provenance

`python tests/simulator_test.py` passes 21 semantic tests. Tests execute every current Python worked program and accepted puzzle under default and alternate inputs; they also verify welcome ordering, idealized turns, zero-speed/continuous behavior, distance boundaries, None/blue camera branches, list snapshots, independent outputs, the counter-reset misconception, argument errors, setup validation, resource limits, and console separation. Playback cases cover intermediate positions/screens/lights, detached nested state, signed full rotations, unchanged input frames, trace-cap preservation, partial errors, and budget checks before mutation. Typed metadata tests cover finite/continuous/stop commands, explicit zero movement, and every documented sound preset. No physical robot is used.

`node --test tests/simulation-result.test.js` passes 16 tests. It generates a real snapshot with CPython, checks strict final/frame validation, rejects malformed learner-mutated states, preserves signed full turns, bounds text, detaches nested state, and verifies intermediate program snapshots. Typed metadata checks reject unknown sound names, missing metadata, contradictory turn intent, invalid bounds, and motion on non-motion events while retaining explicit zero commands for playback suppression.

The reference project's runtime client was inspected read-only for worker-lifetime, error, and timeout patterns. The simulator is original Python and does not reuse or invent a Luau API. Hardware connectivity remains a separate future integration requiring the exact model, app/runtime, and documented transport protocol.
