import simulator from './buggy_simulator.py?raw';

let started = false;
self.onmessage = async ({ data, ports }) => {
  if (started) return;
  started = true;
  const port = ports[0];
  if (!port) return;
  const output = [];
  let outputLength = 0;
  let outputTruncated = false;
  let readSimulation;
  let executing = false;
  const capture = text => {
    const value = String(text);
    if (output.length >= 100 || outputLength >= 16000) { outputTruncated = true; return; }
    const clipped = value.slice(0, Math.min(2000, 16000 - outputLength));
    output.push(clipped);
    outputLength += clipped.length;
    if (clipped.length < value.length) outputTruncated = true;
  };
  try {
    const { loadPyodide } = await import(/* @vite-ignore */ `${data.runtimeBase}pyodide.mjs`);
    const py = await loadPyodide({ indexURL: data.runtimeBase, stdout: capture, stderr: capture, stdin: () => null });
    py.runPython(simulator);
    const setup = py.globals.get('__sim_setup');
    setup(JSON.stringify(data.inputs));
    setup.destroy();
    readSimulation = py.globals.get('__sim_result_json');
    executing = true;
    port.postMessage({ type: 'running' });
    await py.runPythonAsync(data.code, { filename: 'my_program.py' });
    const simulation = JSON.parse(readSimulation());
    port.postMessage({ type: 'result', result: { status: 'success', output, outputTruncated, simulation } });
  } catch (error) {
    const raw = String(error.message || error);
    const lineMatches = [...raw.matchAll(/File "my_program.py", line (\d+)/g)];
    const line = lineMatches.length ? Number(lineMatches.at(-1)[1]) : null;
    const message = executing ? raw.split('\n').slice(-8).join('\n').trim() : 'Python could not start. Your draft is safe. Try Run code again.';
    let simulation = null;
    try { if (readSimulation) simulation = JSON.parse(readSimulation()); } catch { /* Failed code can replace its own globals. */ }
    port.postMessage({ type: 'result', result: { status: 'error', error: message, line, output, outputTruncated, simulation } });
  } finally { readSimulation?.destroy(); }
};
