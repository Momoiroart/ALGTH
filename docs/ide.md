# Python Code studio

The studio is a real Python editor and runner for the learning platform. Open `/studio` for a free experiment, or use the embedded workspace directly in a Python lesson. **Try code here** focuses it; **Open full studio** opens the same saved project in the separate studio. Each of the nine Python lessons opens its complete worked example. Lesson quizzes and ordered-block exercises keep their existing behavior.

## Learner workflow

1. Predict what the program will do.
2. Edit the example with syntax highlighting, line numbers, completions, undo, and code helper buttons.
3. Set pretend distance, buttons, line sensors, or camera color.
4. Run the Python program and inspect the console, final practice-robot state, and ordered action log.
5. Change one thing and run again. Reset and import ask before replacing the draft; download keeps a `.py` copy.

Drafts are saved per project in `momoiro.code.v1`. Teacher preview never reads or writes these learner drafts. Switching between preview and learner mode remounts the workspace. Each run uses a fresh Python environment. Editing code/inputs, changing projects, or leaving the studio cancels pending execution and clears stale results. Running code does not award lesson stars.

## Runtime and deployment

- CodeMirror 6 provides the Python editor. Tab leaves the editor; helper buttons insert indentation and punctuation. Ctrl/Cmd+Enter runs the program.
- Pinned `pyodide@314.0.7` executes Python in a disposable module worker. The editor loads only when the studio is opened; Python loads only when Run is pressed.
- `npm run dev` and `npm run build` prepare the runtime from `node_modules/pyodide` into ignored `public/python/`. Deployment serves these files from the same origin, alongside the built worker. No third-party CDN or API key is required by the runner.
- Runtime files add roughly 13 MB before transfer compression/cache. The first run includes startup; later runs can reuse the browser's HTTP cache but still start a fresh interpreter.
- Deployment needs an SPA fallback for app routes and direct asset serving for `/assets/`, `/python/`, and PDFs. Serve WebAssembly with `application/wasm`. Preserve the generated files in the production build.
- Package installation and external robot modules are not supplied. Python's standard library is available within Pyodide's browser constraints; stdin is not interactive.

The worker implementation follows the official [Pyodide module-worker guidance](https://pyodide.org/en/stable/usage/webworker.html) and [local bundler asset guidance](https://pyodide.org/en/stable/usage/working-with-bundlers.html). The editor uses [CodeMirror extensions](https://codemirror.net/examples/config/).

## Execution limits and trust boundary

Startup is limited to 30 seconds; execution is limited to five seconds. Stop terminates the worker immediately. Timeouts and stopped runs discard unfinished output/state. Completed or failed runs show bounded output and, when valid, a snapshot of the model. Syntax/runtime errors link back to their program line when available.

The runner retains up to 100 console lines and 16,000 characters, with at most 2,000 characters per line. Code is limited to 50,000 characters. Imports must be `.py` files under 100 KB and within that character limit. The simulation separately caps API calls, event count, and display strings; see `ide-simulation.md`.

Worker control messages use a private MessageChannel; arbitrary `js.postMessage` calls cannot impersonate runner status/results. The execution deadline cannot be renewed. Model snapshots are strictly validated before rendering. A changed or malformed `_sim_` state produces a recoverable error rather than an app crash.

This worker is for responsiveness and cancellation, **not an adversarial security sandbox**. Python can access the browser worker's JavaScript bridge, including permitted networking and worker storage APIs. There is no memory quota. Do not add automatic execution of shared/untrusted programs to this same-origin runner. A public code-sharing or authenticated deployment needs a separate-origin execution boundary and a separate security review. This prototype never automatically executes imported files.

## AlphaPi Buggy hardware research — 25 September 2026

Walnut's [official Robotics download page](https://www.walnutedutech.com/download-robotics-app) identifies **Walnut Robotics** as its Windows/Mac desktop app. Walnut's [SEAMEO presentation](https://www.seameo.org/event/cdm/networking/_Files/pdf/Walnut_Education_CDM2025_r1.pdf) lists **Bluetooth and Type-C** for standard AlphaPi Buggy.

That standard model has a 5×5 dot-matrix display, five line sensors, and two motors. The supplied **Buggy Ultra** API describes different hardware and commands. The studio explicitly models the Ultra lesson manual and does not claim compatibility with the standard model or a physical device.

No public manufacturer SDK, browser editor, USB upload/REPL framing, BLE service UUIDs, or program upload/run protocol was found in the official material reviewed. Connection types alone do not specify the protocol. The app therefore provides the verified official download link and Python file export; it does not offer a nonfunctional Connect button or send guessed device commands. Before adding physical connection, obtain the exact model/firmware's supported protocol or SDK and test upload, run, stop, disconnect, and error recovery on that device.

## Validation

`python tests/simulator_test.py` verifies model semantics and all curriculum Python examples. `node --test tests/simulation-result.test.js` verifies snapshot boundaries. Playwright exercises the actual browser interpreter, recovery, drafts, file handling, theme/accessibility/layout, and the existing learning flows. See `qa-ide.md` for the final results and remaining scope limits.

## Embedded lesson update

All nine Python lessons now include this same editor and runtime. Desktop keeps instructions and code together; smaller layouts offer Lesson and Code & result controls. Drafts persist across steps and both views. Loading the worked example or creation starter is explicit and confirmed. Copy Python / Copy for Walnut gives a manual clipboard handoff; no native bridge or physical connection is implied. See `lesson-studio.md`, `qa-lesson-studio.md`, and `walnut-local-integration.md`.
