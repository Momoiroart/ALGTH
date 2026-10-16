// Module worker for one Python run; the client terminates it afterwards (POSN Python B1).
import { execute, type PyodideLike, type RunRequest } from './execute.ts';

let started = false;
self.onmessage = ({ data }: MessageEvent<RunRequest>) => {
  if (started) return;
  started = true;
  const load = async (indexURL: string): Promise<PyodideLike> =>
    (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)).loadPyodide({ indexURL });
  void execute(data, load, self, (message) => self.postMessage(message));
};
