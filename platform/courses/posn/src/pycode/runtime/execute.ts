// One run inside a fresh worker: load Pyodide, close the sandbox, feed stdin, run, report (POSN Python B1).
import { BLOCK_PYTHON_IMPORTS, FILENAME, capOutput, cutFunctionConstructors, inputLines, networkLeft, scrubNetwork } from './sandbox.ts';

/** diagnose (test-only, tests/review/pyodide-sandbox.mjs): the result also lists the network globals still defined. */
export interface RunRequest { code: string; input: string; runtimeBase: string; diagnose?: boolean }

export type WorkerMessage =
  | { type: 'running' }
  | { type: 'result'; out: string; truncated: boolean; error: string | null; line: number | null; network?: string[] }
  | { type: 'failed' };

export interface PyodideLike {
  setStdin(options: { stdin: () => string | null }): void;
  setStdout(options: { write: (buffer: Uint8Array) => number }): void;
  runPython(code: string): unknown;
  runPythonAsync(code: string, options?: { filename?: string; globals?: unknown }): Promise<unknown>;
}

const CHILD_FRAME = `File "${FILENAME}"`;
const ERROR_MAX_LINES = 20;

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

export async function execute(
  request: RunRequest,
  load: (indexURL: string) => Promise<PyodideLike>,
  scope: object,
  post: (message: WorkerMessage) => void,
): Promise<void> {
  const output = capOutput();
  let py: PyodideLike;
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
  } catch {
    post({ type: 'failed' });
    return;
  }
  post({ type: 'running' });
  let error: string | null = null;
  let line: number | null = null;
  try {
    await py.runPythonAsync(String(request.code ?? ''), { filename: FILENAME });
  } catch (caught) {
    ({ error, line } = childError(caught));
  }
  try { py.runPython('import sys\nsys.stdout.flush()'); } catch { /* the program may have replaced sys.stdout */ }
  post({ type: 'result', out: output.text(), truncated: output.truncated(), error, line, ...(request.diagnose === true ? { network: networkLeft(scope) } : {}) });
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
