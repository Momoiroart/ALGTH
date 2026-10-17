// Runs a child's Python in a NEW self-hosted Pyodide worker per run, terminated when the run ends (POSN Python B1).
import type { PyRunnerStep } from '../../pysteps/types.ts';
import { TRACE_MAX_STEPS, type CasesRequest, type RunRequest } from './execute.ts';
import { OUTPUT_MAX_CHARS, PYODIDE_VERSION } from './sandbox.ts';

export const TIME_LIMIT_MS = 2000;
export const START_LIMIT_MS = 30000;
/** Python's error message as the child sees it (only the child's frames, up to 200 lines: execute.ts childError). */
export const ERROR_MAX_CHARS = 16000;

/** ok | error (Python raised; see error/line) | stepCap (a traced Run passed 1000 lines; error/line as for error)
 * | timeout (ran past the time limit) | unavailable (Python did not start) | notRun (a Check stopped at an earlier case's
 * time limit). */
export type RunKind = 'ok' | 'error' | 'stepCap' | 'timeout' | 'unavailable' | 'notRun';

export interface RunResult {
  kind: RunKind;
  out: string;
  error: string | null;
  line: number | null;
  timedOut: boolean;
  truncated: boolean;
  /** A traced Run (D1): each line of the child's program, out = what was on the screen before that line. */
  steps?: PyRunnerStep[];
  /** The trace passed its size cap: the steps stop early. */
  traceCut?: boolean;
}

export type WorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

export interface RunOptions {
  timeLimitMs?: number;
  startLimitMs?: number;
  runtimeBase?: string;
  createWorker?: () => WorkerLike;
  /** runPython only: step through the child's program (D1). */
  trace?: boolean;
}

/** The worker's steps, checked: line a whole number (0 = the end), up to 200 boxes of text up to 60 characters each, out a
 * position in the output, turned into the output so far, frame and depth (when there) whole numbers from 1. Anything else
 * drops the replay (the Run itself still shows). name (the call's code name) is kept only when it looks like one; any other
 * name is dropped (the run log then reads the name from the code). */
export function readSteps(raw: unknown, out: string): PyRunnerStep[] | undefined {
  if (!Array.isArray(raw) || raw.length > TRACE_MAX_STEPS) return undefined;
  const steps: PyRunnerStep[] = [];
  for (const step of raw) {
    const { line, vars, out: at, frame, depth, name } = (step && typeof step === 'object' ? step : {}) as Record<string, unknown>;
    if (!Number.isSafeInteger(line) || (line as number) < 0 || !Number.isSafeInteger(at) || (at as number) < 0) return undefined;
    if (!vars || typeof vars !== 'object' || Array.isArray(vars)) return undefined;
    const call = frame === undefined && depth === undefined ? null : [frame, depth];
    if (call && !call.every(n => Number.isSafeInteger(n) && (n as number) > 0)) return undefined;
    const boxes = Object.entries(vars);
    if (boxes.length > 200 || boxes.some(([, value]) => typeof value !== 'string' || value.length > 60)) return undefined;
    steps.push({ line: line as number, vars: Object.fromEntries(boxes) as Record<string, string>, out: out.slice(0, at as number), ...(call ? { frame: frame as number, depth: depth as number } : {}), ...(call && typeof name === 'string' && CODE_NAME.test(name) ? { name } : {}) });
  }
  return steps;
}

/** A function or class name, or Python's own <genexpr>/<lambda>/<module>. */
const CODE_NAME = /^[A-Za-z_]\w{0,40}$|^<[a-z]+>$/;

const browserWorker = (): WorkerLike => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

export function runPython(code: string, input = '', options: RunOptions = {}): Promise<RunResult> {
  const { timeLimitMs = TIME_LIMIT_MS, startLimitMs = START_LIMIT_MS } = options;
  return new Promise((resolve) => {
    let worker: WorkerLike | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let settled = false;
    const finish = (result: Partial<RunResult> & { kind: RunKind }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { worker?.terminate(); } catch { /* already gone */ }
      resolve({ out: '', error: null, line: null, truncated: false, ...result, timedOut: result.kind === 'timeout' });
    };
    try {
      worker = (options.createWorker ?? browserWorker)();
      timer = setTimeout(() => finish({ kind: 'unavailable', error: 'Python did not start in time.' }), startLimitMs);
      worker.onmessage = ({ data }: MessageEvent) => {
        if (!data || typeof data !== 'object') return;
        const message = data as Record<string, unknown>;
        if (message.type === 'running' && !running) {
          running = true;
          clearTimeout(timer);
          timer = setTimeout(() => finish({ kind: 'timeout' }), timeLimitMs);
        } else if (message.type === 'result' && running) {
          const error = typeof message.error === 'string' ? message.error.slice(0, ERROR_MAX_CHARS) : null;
          const line = Number.isSafeInteger(message.line) && (message.line as number) > 0 ? (message.line as number) : null;
          const out = (typeof message.out === 'string' ? message.out : '').slice(0, OUTPUT_MAX_CHARS);
          const steps = options.trace ? readSteps(message.steps, out) : undefined;
          finish({
            kind: error ? (message.stepCap === true ? 'stepCap' : 'error') : 'ok', out, truncated: message.truncated === true || (typeof message.out === 'string' && message.out.length > OUTPUT_MAX_CHARS), error, line,
            ...(steps ? { steps, traceCut: message.traceCut === true } : {}),
          });
        } else if (message.type === 'failed') {
          finish({ kind: 'unavailable', error: 'Python could not start.' });
        }
      };
      worker.onerror = () => finish({ kind: 'unavailable', error: 'Python could not load.' });
      const runtimeBase = options.runtimeBase ?? new URL(`${import.meta.env.BASE_URL}python/${PYODIDE_VERSION}/`, location.href).href;
      const request: RunRequest = { code, input, runtimeBase, ...(options.trace ? { trace: true as const } : {}) };
      worker.postMessage(request);
    } catch (caught) {
      finish({ kind: 'unavailable', error: `Python is unavailable in this browser: ${(caught as Error).message}` });
    }
  });
}

/**
 * One Check (B3): ONE fresh worker loads Pyodide once and runs the program on every input, each case in a fresh Python
 * namespace with its own stdin, output cap and time limit. The worker is terminated after the last case, or at the first
 * timeout (that case 'timeout', the rest 'notRun'). If Python does not start, every case is 'unavailable'.
 */
export function runPythonCases(code: string, inputs: readonly string[], options: RunOptions = {}): Promise<RunResult[]> {
  const { timeLimitMs = TIME_LIMIT_MS, startLimitMs = START_LIMIT_MS } = options;
  const base = { out: '', error: null, line: null, truncated: false, timedOut: false };
  return new Promise((resolve) => {
    let worker: WorkerLike | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let settled = false;
    const results: RunResult[] = [];
    const done = (rest?: (index: number) => RunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { worker?.terminate(); } catch { /* already gone */ }
      for (let index = results.length; index < inputs.length; index++) results.push(rest!(index));
      resolve(results);
    };
    const unavailable = (error: string) => done(() => ({ ...base, kind: 'unavailable', error }));
    // The case at `index` ran past its limit: it times out and the rest are not run.
    const timeout = () => { const at = results.length; done((index) => (index === at ? { ...base, kind: 'timeout', timedOut: true } : { ...base, kind: 'notRun' })); };
    if (!inputs.length) { settled = true; resolve([]); return; }
    try {
      worker = (options.createWorker ?? browserWorker)();
      timer = setTimeout(() => unavailable('Python did not start in time.'), startLimitMs);
      let started = false;
      worker.onmessage = ({ data }: MessageEvent) => {
        if (!data || typeof data !== 'object') return;
        const message = data as Record<string, unknown>;
        if (message.type === 'running' && message.index === results.length) {
          started = true;
          clearTimeout(timer);
          timer = setTimeout(timeout, timeLimitMs);
        } else if (message.type === 'result' && started && message.index === results.length) {
          const error = typeof message.error === 'string' ? message.error.slice(0, ERROR_MAX_CHARS) : null;
          const line = Number.isSafeInteger(message.line) && (message.line as number) > 0 ? (message.line as number) : null;
          const out = typeof message.out === 'string' ? message.out : '';
          results.push({ kind: error ? 'error' : 'ok', out: out.slice(0, OUTPUT_MAX_CHARS), truncated: message.truncated === true || out.length > OUTPUT_MAX_CHARS, error, line, timedOut: false });
          clearTimeout(timer);
          if (results.length === inputs.length) done();
          else timer = setTimeout(timeout, timeLimitMs); // until the next case starts
        } else if (message.type === 'failed') {
          unavailable('Python could not start.');
        }
      };
      worker.onerror = () => unavailable('Python could not load.');
      const runtimeBase = options.runtimeBase ?? new URL(`${import.meta.env.BASE_URL}python/${PYODIDE_VERSION}/`, location.href).href;
      const request: CasesRequest = { code, inputs: [...inputs], runtimeBase };
      worker.postMessage(request);
    } catch (caught) {
      unavailable(`Python is unavailable in this browser: ${(caught as Error).message}`);
    }
  });
}
