// Sandbox pieces shared by the browser worker and the Node tests (POSN Python B1).

export const OUTPUT_MAX_LINES = 100;
export const OUTPUT_MAX_CHARS = 16000;
export const FILENAME = 'my_program.py';

/** Everything in a worker scope that can reach the network, directly or by starting something that can. */
export const NETWORK_GLOBALS = [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts',
  'caches', 'Worker', 'SharedWorker', 'FontFace', 'fonts', 'RTCPeerConnection', 'webkitRTCPeerConnection',
] as const;

/**
 * Removes the network globals from the scope and everything on its prototype chain (browsers keep some of them on
 * WorkerGlobalScope.prototype). Returns the names still reachable; the caller must refuse to run if any are.
 */
export function scrubNetwork(scope: object): string[] {
  for (const name of NETWORK_GLOBALS) {
    for (let target: object | null = scope; target; target = Object.getPrototypeOf(target)) {
      if (!Object.prototype.hasOwnProperty.call(target, name)) continue;
      if (!Reflect.deleteProperty(target, name)) {
        try { Reflect.set(target, name, undefined); } catch { /* reported below */ }
      }
    }
  }
  return NETWORK_GLOBALS.filter((name) => (scope as Record<string, unknown>)[name] !== undefined);
}

/** Run once after loadPyodide: the JS bridges and pyfetch cannot be imported (ModuleNotFoundError). */
export const BLOCK_PYTHON_IMPORTS = `
def _block():
    import sys
    sys.meta_path[:] = [f for f in sys.meta_path if type(f).__name__ != 'JsFinder']
    for name in ('js', 'pyodide_js', 'pyodide.http'):
        sys.modules[name] = None
_block()
del _block
`;

/** The lines input() returns, in order; a final newline does not make an extra empty line. */
export function inputLines(input: string): string[] {
  if (!input) return [];
  const lines = input.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

/** Collects program output up to OUTPUT_MAX_LINES lines and OUTPUT_MAX_CHARS characters. */
export function capOutput() {
  let text = '';
  let lines = 0;
  let truncated = false;
  return {
    write(chunk: string) {
      if (!chunk || truncated) return;
      if (lines >= OUTPUT_MAX_LINES || text.length >= OUTPUT_MAX_CHARS) { truncated = true; return; }
      let end = Math.min(chunk.length, OUTPUT_MAX_CHARS - text.length);
      for (let i = 0; i < end; i++) {
        if (chunk[i] === '\n' && ++lines === OUTPUT_MAX_LINES) { end = i + 1; break; }
      }
      if (end < chunk.length) truncated = true;
      text += chunk.slice(0, end);
    },
    text: () => text,
    truncated: () => truncated,
  };
}
