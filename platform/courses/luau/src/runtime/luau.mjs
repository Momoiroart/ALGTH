// luau-web 1.4.0 selects JSPI when these globals exist. Its current JSPI build
// leaks WebAssembly.Exception for ordinary Luau errors in Chromium. Select the
// bundled Asyncify build instead so students receive the real error message.
// This module only loads inside a disposable worker (including in node tests).
// Restore the feature descriptor immediately after the package selects a build.
const descriptor = Object.getOwnPropertyDescriptor(WebAssembly, 'Suspending');
if (descriptor?.configurable) Reflect.deleteProperty(WebAssembly, 'Suspending');
let runtime;
try {
  runtime = await import('luau-web');
} finally {
  if (descriptor?.configurable) Object.defineProperty(WebAssembly, 'Suspending', descriptor);
}
export const LuauState = runtime.LuauState;
