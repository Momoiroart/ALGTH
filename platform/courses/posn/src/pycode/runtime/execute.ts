// One run inside a fresh worker: load Pyodide, close the sandbox, feed stdin, run, report (POSN Python B1).
import { BLOCK_PYTHON_IMPORTS, FILENAME, capOutput, cutFunctionConstructors, inputLines, networkLeft, scrubNetwork } from './sandbox.ts';

/** diagnose (test-only, tests/review/pyodide-sandbox.mjs): the result also lists the network globals still defined.
 * trace (D1): the result also carries the steps of the child's own program (see TRACE_FACTORY). */
export interface RunRequest { code: string; input: string; runtimeBase: string; diagnose?: boolean; trace?: true }

/** One traced line: the line about to run, the child's boxes before it (name: repr) and how much output was there then.
 * frame: which call of the child's code runs it (1 = the program itself, each new call the next number); depth: how many of
 * the child's calls are open (1 = the program); name: the code's own name (f_code.co_name: the function, '<genexpr>', a class).
 * The run log (E3) tells a call from a return with them. A generator that resumes keeps its frame number. */
export interface TraceStep { line: number; vars: Record<string, string>; out: number; frame?: number; depth?: number; name?: string }
export const TRACE_MAX_STEPS = 1000;
export const TRACE_MAX_BYTES = 256 * 1024;

export type WorkerMessage =
  | { type: 'running' }
  | { type: 'result'; out: string; truncated: boolean; error: string | null; line: number | null; network?: string[]; steps?: TraceStep[]; traceCut?: boolean; stepCap?: true }
  | { type: 'failed' };

export interface PyodideLike {
  setStdin(options: { stdin: () => string | null }): void;
  setStdout(options: { write: (buffer: Uint8Array) => number }): void;
  runPython(code: string): unknown;
  runPythonAsync(code: string, options?: { filename?: string; globals?: unknown }): Promise<unknown>;
  /** The namespace runPythonAsync runs in (pyodide.globals). */
  globals?: unknown;
}

const CHILD_FRAME = `File "${FILENAME}"`;
const ERROR_MAX_LINES = 200;

/**
 * A Python error as the child sees it: the Traceback header, only the frames in my_program.py (with their code, caret and
 * '...' lines), then the error line itself. Pyodide's own frames (/lib/python3xx.zip/_pyodide/...) are dropped. A
 * SyntaxError's my_program.py block (line, code, caret) is kept the same way. `line` is the last my_program.py frame's.
 */
export function childError(caught: unknown): { error: string; line: number | null } {
  const raw = String((caught as Error)?.message ?? caught).trim();
  const kept: string[] = [];
  let keep = true;
  for (const text of raw.split('\n')) {
    if (/^\s+File "/.test(text)) keep = text.includes(CHILD_FRAME);
    else if (!/^\s/.test(text)) keep = true; // 'Traceback ...', the error line, 'During handling ...'
    if (keep) kept.push(text);
  }
  const frames = [...raw.matchAll(/File "my_program\.py", line (\d+)/g)];
  const lines = kept.length > ERROR_MAX_LINES ? [kept[0]!, ...kept.slice(1 - ERROR_MAX_LINES)] : kept;
  return { error: lines.join('\n'), line: frames.length ? Number(frames.at(-1)![1]) : null };
}

/**
 * D1: the Run's tracer. _trace_factory(push, filename) turns tracing on and returns stop(). Only frames whose code comes
 * from my_program.py are traced (any other frame gets None, so Pyodide's and the library's frames are not); before each
 * line it sends push(line, json of the boxes) and raises RuntimeError('STEP_CAP') when push says the step cap is reached.
 * The steps themselves are kept in JavaScript (push's closure), so the child, who can reach this tracer through
 * sys.gettrace(), can add steps to its own replay but never read or change the recorded ones. Exact type checks (`is`),
 * never isinstance or ==, so no class of the child's runs inside the tracer. The stream is the one captured at setup.
 */
const TRACE_FACTORY = `
def _trace_factory(push, filename):
    import sys, json
    settrace, dumps, stream_flush, none = sys.settrace, json.dumps, sys.stdout.flush, type(None)
    def flush():  # never changes what the program does (a closed or broken stream is the program's own business)
        try:
            stream_flush()
        except Exception:
            pass
    def plain(value):
        kind = type(value)
        return kind is int or kind is float or kind is bool or kind is none or (kind is str and len(value) <= 60)
    def show(value):
        kind = type(value)
        if kind is str and len(value) > 60:
            value = value[:60]
        elif kind is list or kind is tuple:
            if len(value) > 20 or not all(plain(item) for item in value):
                return None
        elif kind is dict:
            if len(value) > 20 or not all(plain(k) and plain(v) for k, v in value.items()):
                return None
        elif not plain(value):
            return None
        try:
            text = repr(value)
        except ValueError:  # an int over the 4300-digit limit
            return None
        return text if len(text) <= 60 else text[:59] + '…'
    def boxes(frame):
        shown = {}
        for name, value in list(frame.f_locals.items()):
            if type(name) is str and not name.startswith('_'):
                text = show(value)
                if text is not None:
                    shown[name] = text
        return dumps(shown)
    calls, line_code = 0, None
    def depth_of(frame):  # how many of the child's calls are open (worked out per line: a resumed generator may sit deeper)
        depth = 0
        while frame is not None:
            if frame.f_code.co_filename == filename:
                depth += 1
            frame = frame.f_back
        return depth
    def call(frame, event, arg):
        nonlocal calls, line_code
        code = frame.f_code
        if code.co_filename != filename:
            return None
        # a generator that resumes is the same call: its frame still holds this call's line tracer, so it keeps its number
        # (no table of frames: nothing the child can reach through the closures holds a container)
        held = frame.f_trace
        if held is not None and type(held) is type(call) and held.__code__ is line_code:
            return held
        calls += 1
        mine, name = calls, code.co_name
        def line(frame, event, arg):
            if event == 'line':
                flush()
                if push(frame.f_lineno, boxes(frame), mine, depth_of(frame), name):
                    raise RuntimeError('STEP_CAP')
            elif event == 'return' and frame.f_code.co_name == '<module>':
                flush()
                push(0, boxes(frame), mine, depth_of(frame))  # the boxes after the last line (dropped by the caller after an error)
            return line
        line_code = line.__code__
        return line
    settrace(call)
    return lambda: settrace(None)
`;
type TraceFactory = (push: (line: number, vars: string, frame?: number, depth?: number, name?: string) => boolean, filename: string) => () => void;
/** pyodide.code.eval_code_async: a traced Run uses it with return_mode 'none', because runPythonAsync rewrites a last
 * expression statement (to return its value) into code located on line 1, which the tracer would step through. */
type EvalAsync = { callKwargs(...args: unknown[]): Promise<unknown> };

export async function execute(
  request: RunRequest,
  load: (indexURL: string) => Promise<PyodideLike>,
  scope: object,
  post: (message: WorkerMessage) => void,
): Promise<void> {
  const output = capOutput();
  let py: PyodideLike;
  let factory: TraceFactory | undefined;
  let evalAsync: EvalAsync | undefined;
  try {
    py = await load(request.runtimeBase);
    // After loading: Pyodide itself fetches its wasm and stdlib.
    if (scrubNetwork(scope).length) throw new Error('network still reachable');
    py.runPython(BLOCK_PYTHON_IMPORTS);
    cutFunctionConstructors();
    const lines = inputLines(String(request.input ?? ''));
    py.setStdin({ stdin: () => lines.shift() ?? null }); // null = EOF, so input() raises EOFError
    const decoder = new TextDecoder();
    py.setStdout({ write: (buffer) => { output.write(decoder.decode(buffer, { stream: true })); return buffer.length; } });
    if (request.trace === true) {
      // after setStdout: the tracer flushes this stream; held only here, deleted from the namespace the program runs in
      py.runPython(TRACE_FACTORY);
      factory = py.runPython('_trace_factory') as TraceFactory;
      py.runPython('del _trace_factory');
      evalAsync = py.runPython("__import__('pyodide.code', fromlist=['eval_code_async']).eval_code_async") as EvalAsync;
    }
  } catch {
    post({ type: 'failed' });
    return;
  }
  const steps: TraceStep[] = [];
  let count = 0, bytes = 0, cut = false, capped = false;
  const push = (at: number, vars: string, frame?: number, depth?: number, name?: unknown) => {
    if (++count > TRACE_MAX_STEPS) { capped = true; return true; }
    if (!cut && (bytes += String(vars).length + 32) > TRACE_MAX_BYTES) cut = true;
    // no frame on a step the child forged through sys.gettrace() (its own replay only): the run log keeps it in the open call
    if (!cut) steps.push({ line: Number(at), vars: JSON.parse(String(vars)) as Record<string, string>, out: output.text().length, ...(frame === undefined ? {} : { frame: Number(frame), depth: Number(depth), ...(typeof name === 'string' ? { name } : {}) }) });
    return false;
  };
  post({ type: 'running' });
  let error: string | null = null;
  let line: number | null = null;
  let stop: (() => void) | undefined;
  try {
    stop = factory?.(push, FILENAME);
    if (evalAsync) await evalAsync.callKwargs(String(request.code ?? ''), py.globals, { return_mode: 'none', filename: FILENAME });
    else await py.runPythonAsync(String(request.code ?? ''), { filename: FILENAME });
  } catch (caught) {
    ({ error, line } = childError(caught));
  } finally {
    try { stop?.(); } catch { /* tracing already off */ }
  }
  try { py.runPython('import sys\nsys.stdout.flush()'); } catch { /* the program may have replaced sys.stdout */ }
  if (error && steps.at(-1)?.line === 0) steps.pop(); // a crash: the replay ends on the line that stopped
  // the program caught the step cap and went on untraced: its last step shows the whole real screen
  if (capped && !error && steps.length) steps.at(-1)!.out = output.text().length;
  post({
    type: 'result', out: output.text(), truncated: output.truncated(), error, line,
    ...(request.diagnose === true ? { network: networkLeft(scope) } : {}),
    ...(factory ? { steps, traceCut: cut || (capped && !error) } : {}),
    ...(capped && error ? { stepCap: true as const } : {}),
  });
}

/** One Check (B3): one worker loads Pyodide once and runs the program on every case's input. */
export interface CasesRequest { code: string; inputs: readonly string[]; runtimeBase: string }
export type CasesMessage =
  | { type: 'running'; index: number }
  | { type: 'result'; index: number; out: string; truncated: boolean; error: string | null; line: number | null }
  | { type: 'failed' };

/**
 * Before each case: sys.stdout/stderr/stdin and sys.__stdout__ etc. back to the streams captured after the sandbox
 * setup, and builtins back to the snapshot taken then (so the import block stays). Held in a closure, not in a namespace
 * the program reads; a case that replaced or deleted sys.__stdout__ does not reach the next case.
 */
const RESET_FACTORY = `
def _reset_factory():
    import builtins, sys
    saved = dict(builtins.__dict__)
    streams = sys.__stdout__, sys.__stderr__, sys.__stdin__
    def reset():
        sys.stdout, sys.stderr, sys.stdin = sys.__stdout__, sys.__stderr__, sys.__stdin__ = streams
        builtins.__dict__.clear()
        builtins.__dict__.update(saved)
    return reset
`;

/** Each case gets a fresh namespace (its own globals dict), its own stdin and output cap; the client times each one. */
// shortcut: sys.modules is shared between cases (a module imported or patched in case 1 is the same object in case 2);
// upgrade to one worker per case if a lesson's cases depend on module state.
export async function executeCases(
  request: CasesRequest,
  load: (indexURL: string) => Promise<CasesPyodide>,
  scope: object,
  post: (message: CasesMessage) => void,
): Promise<void> {
  let py: CasesPyodide;
  let reset: () => void;
  try {
    py = await load(request.runtimeBase);
    if (scrubNetwork(scope).length) throw new Error('network still reachable');
    py.runPython(BLOCK_PYTHON_IMPORTS);
    cutFunctionConstructors();
    py.runPython(RESET_FACTORY);
    reset = py.runPython('_reset_factory()') as () => void;
    py.runPython('del _reset_factory');
  } catch {
    post({ type: 'failed' });
    return;
  }
  const inputs = Array.isArray(request.inputs) ? request.inputs : [];
  for (let index = 0; index < inputs.length; index++) {
    // a case that replaced sys.stdout, builtins.input or print does not reach the next case
    try { reset(); } catch { post({ type: 'failed' }); return; }
    const output = capOutput();
    const lines = inputLines(String(inputs[index] ?? ''));
    py.setStdin({ stdin: () => lines.shift() ?? null });
    const decoder = new TextDecoder();
    py.setStdout({ write: (buffer) => { output.write(decoder.decode(buffer, { stream: true })); return buffer.length; } });
    const globals = py.toPy({});
    globals.set('__name__', '__main__');
    post({ type: 'running', index });
    let error: string | null = null;
    let line: number | null = null;
    try {
      await py.runPythonAsync(String(request.code ?? ''), { filename: FILENAME, globals });
    } catch (caught) {
      ({ error, line } = childError(caught));
    }
    // reset first: this case's buffered output still in sys.__stdout__ lands in its own capture, not the next case's
    try { reset(); py.runPython('import sys\nsys.stdout.flush()'); } catch { /* nothing left to flush */ }
    globals.destroy?.();
    post({ type: 'result', index, out: output.text(), truncated: output.truncated(), error, line });
  }
}
interface PyDict { set(key: string, value: unknown): void; destroy?(): void }
/** Pyodide as a Check uses it: toPy({}) gives each case a new globals dict. */
export type CasesPyodide = PyodideLike & { toPy(value: object): PyDict };
