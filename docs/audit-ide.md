# IDE implementation audit — 25 September 2026

Independent source review covered the editor, worker lifecycle, model boundaries, route integration, and physical-hardware claims. The root agent resolved findings and completed runtime verification. This record summarizes the agent reviews and the observed fixes; final browser counts are in `qa-ide.md`.

## Intent and scope

A runnable Python workspace gives students a useful next step beyond ordered blocks. It opens complete worked programs, supports experiments with fixed sensor inputs, and keeps attempts separate from quiz progress. CodeMirror plus a disposable Pyodide worker avoids inventing a partial Python interpreter. The simulated Ultra model is intentionally separate from physical AlphaPi compatibility.

## Findings and disposition

| Finding | Why it mattered | Resolution |
| --- | --- | --- |
| Mutable Python state reached React without shape checks | `_sim_state = {}` crashed the page when the action log read `events.length` | Strict detached snapshot normalization; malformed success becomes an error and subsequent runs recover |
| Every `running` message reset the execution deadline | A program could post control-shaped messages through the JavaScript bridge | Private MessageChannel and a single permitted running transition; ordinary worker postMessage cannot control the runner |
| Autocomplete offered `go_straight` | The simulator/manual did not provide that function | Replaced it with documented `run` |
| Generic Buggy wording suggested model interchangeability | Standard AlphaPi differs from the supplied Ultra API | Visible Ultra simulation label, explicit model guidance, official desktop-app link, no unsupported Connect control |
| Help/resources still said Python could not run | The new studio contradicted the old reader-only description | Updated current UI and README; historical revision reports remain historical |
| A long mobile lesson heading overflowed with the new studio button | At 375px, the button extended the document to 378px | Responsive lesson-heading wrapping and column layout; reproduced and verified through the original mobile regression |

Lifecycle trace confirms that stop, unmount, project changes, input edits, and code edits terminate or invalidate pending work. Each run starts a new interpreter. Teacher/learner mode is part of the component key; preview drafts cannot become learner drafts through browser history.

The normalizer's allowed values match the simulator's screen, lights, pose, motors, and event schema. Missing fields and invalid values are rejected rather than repaired into invented results. A valid snapshot is display data, not proof of hardware execution or grading integrity.

## Debug evidence

1. A valid Python program rendered the expected screen. An initial three-second wait did not reach the malformed program's result and was insufficient evidence.
2. Waiting for the actual result with `_sim_state = {}` reliably reproduced `Cannot read properties of undefined (reading 'length')` and removed the rendered main element.
3. After normalization, the same program produced a visible recoverable error; a following `print(sum(range(6)))` returned `15`.
4. Browser QA verified that malformed state and repeated forged `running` messages do not bypass cancellation or the deadline, and a new run still works.
5. Mobile geometry isolated the sole overflow to the new lesson button at right edge `378.48px`; the heading-layout fix passed the same 375px lesson test.

## Hardware provenance and remaining boundary

- [Walnut Robotics download page](https://www.walnutedutech.com/download-robotics-app): official Windows/Mac app; read through HTTPS when the browser search tool could not fetch it.
- [Walnut presentation hosted by SEAMEO](https://www.seameo.org/event/cdm/networking/_Files/pdf/Walnut_Education_CDM2025_r1.pdf): standard AlphaPi Buggy Bluetooth/Type-C and hardware description.
- Supplied Ultra API: source of the modeled Python commands. Its hardware and APIs must not be assumed compatible with the standard model.

No documented public upload protocol or integration SDK was found in the material reviewed. This is a research limitation, not proof that Walnut has no private SDK. No physical robot was connected, uploaded to, or tested.

The worker is not an adversarial sandbox: Pyodide's JavaScript bridge remains available. Private messaging prevents control spoofing through the ordinary worker channel, but does not remove networking/storage access or impose a memory quota. Shared untrusted programs and authenticated deployment require a separate-origin runner and security review. See `ide.md`.
