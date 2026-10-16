// Runs a child's Python in a NEW self-hosted Pyodide worker per run, terminated when the run ends (POSN Python B1).
import type { RunRequest } from './execute.ts';
import { OUTPUT_MAX_CHARS, PYODIDE_VERSION } from './sandbox.ts';

export const TIME_LIMIT_MS = 2000;
export const START_LIMIT_MS = 30000;

/** ok | error (Python raised; see error/line) | timeout (ran past the time limit) | unavailable (Python did not start). */
export type RunKind = 'ok' | 'error' | 'timeout' | 'unavailable';

export interface RunResult {
  kind: RunKind;
  out: string;
  error: string | null;
  line: number | null;
  timedOut: boolean;
  truncated: boolean;
}

export type WorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

export interface RunOptions {
  timeLimitMs?: number;
  startLimitMs?: number;
  runtimeBase?: string;
  createWorker?: () => WorkerLike;
}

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
          const error = typeof message.error === 'string' ? message.error.slice(0, 4000) : null;
          const line = Number.isSafeInteger(message.line) && (message.line as number) > 0 ? (message.line as number) : null;
          const out = typeof message.out === 'string' ? message.out : '';
          finish({ kind: error ? 'error' : 'ok', out: out.slice(0, OUTPUT_MAX_CHARS), truncated: message.truncated === true || out.length > OUTPUT_MAX_CHARS, error, line });
        } else if (message.type === 'failed') {
          finish({ kind: 'unavailable', error: 'Python could not start.' });
        }
      };
      worker.onerror = () => finish({ kind: 'unavailable', error: 'Python could not load.' });
      const runtimeBase = options.runtimeBase ?? new URL(`${import.meta.env.BASE_URL}python/${PYODIDE_VERSION}/`, location.href).href;
      const request: RunRequest = { code, input, runtimeBase };
      worker.postMessage(request);
    } catch (caught) {
      finish({ kind: 'unavailable', error: `Python is unavailable in this browser: ${(caught as Error).message}` });
    }
  });
}
