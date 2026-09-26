import type { RunResult, SceneState } from '../types';

export function runCode(code: string, initial: SceneState) {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  let stop = () => {};
  const promise = new Promise<RunResult>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout>;
    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const fail = (error: string) => finish({ ok: false, scene: structuredClone(initial), changes: [], output: [], error, concepts: { variable: false, function: false } });
    stop = () => fail('Stopped. Your scene has been reset.');
    timer = setTimeout(() => fail('The code runner could not start. Refresh and try again.'), 15000);
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') worker.postMessage({ code, initial });
      if (data.type === 'started') {
        clearTimeout(timer);
        timer = setTimeout(() => fail('Your code ran for too long. Check for a loop that never ends.'), 3000);
      }
      if (data.type === 'result') finish(data.result);
    };
    worker.onerror = () => fail('The code runner could not start. Refresh and try again.');
  });
  return { promise, stop: () => stop() };
}
