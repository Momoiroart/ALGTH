import { normalizeSimulation } from './simulation-result';

/** The installed pyodide package, served from public/python/<version>/ by prepare-python (POSN's client uses the same). */
export const PYODIDE_VERSION = '314.0.7';

export function runPython(code, inputs, onPhase = () => {}) {
  let worker;
  let channel;
  let running = false;
  let timer;
  let settled = false;
  let complete;
  const promise = new Promise(resolve => { complete = resolve; });
  const finish = result => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    worker?.terminate();
    channel?.port1.close();
    channel?.port2.close();
    complete(result);
  };
  const fail = (status, message) => finish({ status, error: message, output: [], simulation: null });
  try {
    worker = new Worker(new URL('./python-worker.js', import.meta.url), { type: 'module' });
    timer = setTimeout(() => fail('error', 'Python could not start within 30 seconds. Try again.'), 30000);
    channel = new MessageChannel();
    channel.port1.onmessage = ({ data }) => {
      if (settled || !data || typeof data !== 'object') return;
      if (data.type === 'running' && !running) {
        running = true;
        clearTimeout(timer);
        onPhase('running');
        timer = setTimeout(() => fail('timeout', 'Stopped after 5 seconds. Check for a loop that never ends, then try again.'), 5000);
      } else if (data.type === 'result') {
        const result = data.result;
        if (!result || !['success', 'error'].includes(result.status)) { fail('error', 'The runner returned an invalid result. Try again.'); return; }
        const simulation = normalizeSimulation(result.simulation);
        const output = Array.isArray(result.output) ? result.output.slice(0, 100).map(line => String(line).slice(0, 2000)) : [];
        finish({ status: !simulation && result.status === 'success' ? 'error' : result.status, output, simulation, outputTruncated: !!result.outputTruncated, line: Number.isSafeInteger(result.line) && result.line > 0 ? result.line : null, error: result.error ? String(result.error).slice(0, 4000) : !simulation ? 'The practice robot state was changed unexpectedly. Remove changes to _sim_ variables, then run again.' : null });
      }
    };
    worker.onerror = () => fail('error', 'The Python runner could not load. Your code is still here. Try again.');
    channel.port1.onmessageerror = () => fail('error', 'The runner returned an unreadable result. Try again.');
    const runtimeBase = new URL(`${import.meta.env.BASE_URL}python/${PYODIDE_VERSION}/`, location.href).href;
    worker.postMessage({ code, inputs, runtimeBase }, [channel.port2]);
  } catch (error) { fail('error', `Python is unavailable in this browser: ${error.message}`); }
  return { promise, stop: () => fail('stopped', 'Stopped. Edit your code and run again when you are ready.') };
}
