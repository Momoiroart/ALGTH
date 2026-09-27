// luau-web 1.4.0 selects JSPI when these globals exist. Its current JSPI build
// leaks WebAssembly.Exception for ordinary Luau errors in Chromium. Select the
// bundled Asyncify build instead so students receive the real error message.
// This module only loads inside a disposable worker (including in node tests).
// Restore the feature descriptor immediately after the package selects a build.
//
// luau-web's Emscripten build is compiled for "web" only and aborts in a worker
// ("worker environment detected but not enabled at build time"). The web code path
// only needs fetch and location, which workers have, so inside a browser worker
// present the worker as the web global for the lifetime of this disposable worker.
if (typeof WorkerGlobalScope !== 'undefined' && typeof window === 'undefined') {
  globalThis.window = globalThis;
  Reflect.deleteProperty(globalThis, 'WorkerGlobalScope');
}
const descriptor = Object.getOwnPropertyDescriptor(WebAssembly, 'Suspending');
if (descriptor?.configurable) Reflect.deleteProperty(WebAssembly, 'Suspending');
let runtime;
try {
  runtime = await import('luau-web');
} finally {
  if (descriptor?.configurable) Object.defineProperty(WebAssembly, 'Suspending', descriptor);
}
export const LuauState = runtime.LuauState;
