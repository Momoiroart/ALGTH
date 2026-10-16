// Module worker for one Python run; the client terminates it afterwards (POSN Python B1).
import { execute, executeCases, type CasesPyodide, type CasesRequest, type RunRequest } from './execute.ts';

let started = false;
self.onmessage = ({ data }: MessageEvent<RunRequest | CasesRequest>) => {
  if (started) return;
  started = true;
  const load = async (indexURL: string): Promise<CasesPyodide> =>
    (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)).loadPyodide({ indexURL });
  // A Check (B3) sends every case's input at once; a Run sends one input.
  if ('inputs' in data) void executeCases(data, load, self, (message) => self.postMessage(message));
  else void execute(data, load, self, (message) => self.postMessage(message));
};
