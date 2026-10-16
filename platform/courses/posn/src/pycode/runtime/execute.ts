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
  runPythonAsync(code: string, options?: { filename?: string }): Promise<unknown>;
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
    const raw = String((caught as Error)?.message ?? caught).trim();
    const frames = [...raw.matchAll(/File "my_program\.py", line (\d+)/g)];
    line = frames.length ? Number(frames.at(-1)![1]) : null;
    error = raw.split('\n').slice(-8).join('\n');
  }
  try { py.runPython('import sys\nsys.stdout.flush()'); } catch { /* the program may have replaced sys.stdout */ }
  post({ type: 'result', out: output.text(), truncated: output.truncated(), error, line, ...(request.diagnose === true ? { network: networkLeft(scope) } : {}) });
}
