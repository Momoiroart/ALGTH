// Module worker for one Python run; the client terminates it afterwards (POSN Python B1).
import { execute, executeCases, type CasesPyodide, type CasesRequest, type RunRequest } from './execute.ts';

let started = false;
self.onmessage = ({ data }: MessageEvent<RunRequest | CasesRequest>) => {
  if (started) return;
  started = true;
  // A failed python_stdlib.zip download (a dropped connection) makes Pyodide log 'Error occurred while installing the
  // standard library' and 'Fatal Python error: Failed to import encodings module', then reject: one fresh load in this
  // worker downloads it again (checked in Chromium with the download cut once). A terminate() during boot logs nothing.
  const load = async (indexURL: string): Promise<CasesPyodide> => {
    const { loadPyodide } = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
    return loadPyodide({ indexURL }).catch(() => loadPyodide({ indexURL }));
  };
  // A Check (B3) sends every case's input at once; a Run sends one input.
  if ('inputs' in data) void executeCases(data, load, self, (message) => self.postMessage(message));
  else void execute(data, load, self, (message) => self.postMessage(message));
};
