/** One signal that aborts when the caller's does or after the time limit. Built by hand: AbortSignal.any (Chrome 116,
 * Safari 17.4) and AbortSignal.timeout (Chrome 103, Safari 16) are missing on older school browsers, where calling them
 * threw (Relief 19 Nov 09:53 item 2, 11:05). `done` clears the timer and the listener. */
export function timedSignal(signal: AbortSignal | undefined, timeoutMs: number): { signal: AbortSignal; done(): void } {
 const controller = new AbortController();
 let timer: ReturnType<typeof setTimeout> | undefined;
 const abort = () => { clearTimeout(timer); controller.abort(); };
 timer = setTimeout(abort, timeoutMs);
 if (signal?.aborted) abort();
 else signal?.addEventListener('abort', abort, { once: true });
 return { signal: controller.signal, done: () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); } };
}
