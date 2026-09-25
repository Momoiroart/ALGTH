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
events: [{ type, message }]
eventsDropped: integer
```

Event types are display, screen, sound, light, move, turn, motor, input, and camera. There are no hardware-connected, uploaded, received, or physical-success fields. A result describes modeled state only.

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

These caps are not a sandbox for arbitrary Python or a bound on learner allocations before an API call. A loop with no robot call, a large allocation, or custom object representation requires the worker's independent timeout/termination and console caps. Learner code runs in the worker's Python environment and can alter its own globals; this model is for education, not adversarial isolation or grading security.

## Validation and provenance

`python tests/simulator_test.py` passes 13 semantic tests. Tests execute every current Python worked program and accepted puzzle under default and alternate inputs; they also verify welcome ordering, idealized turns, zero-speed/continuous behavior, distance boundaries, None/blue camera branches, list snapshots, independent outputs, the counter-reset misconception, argument errors, setup validation, resource limits, and console separation. No physical robot is used.

The reference project's runtime client was inspected read-only for worker-lifetime, error, and timeout patterns. The simulator is original Python and does not reuse or invent a Luau API. Hardware connectivity remains a separate future integration requiring the exact model, app/runtime, and documented transport protocol.
