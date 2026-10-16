// Test-only: the browser worker's job in a Node worker thread, so runtime.test.ts can prove the real time limit.
import { parentPort } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { execute } from './execute.ts';

parentPort.once('message', (request) => {
  const load = async (indexURL) => (await import(pathToFileURL(`${indexURL}pyodide.mjs`).href)).loadPyodide({ indexURL });
  void execute(request, load, globalThis, (message) => parentPort.postMessage(message));
});
