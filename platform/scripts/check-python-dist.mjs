// Post-build check (apps/web postbuild): the self-hosted Pyodide that prebuild copied into public/python shipped in dist.
import { existsSync, statSync } from 'node:fs';

const dist = new URL('../apps/web/dist/python/', import.meta.url);
const missing = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip'].filter((name) => !existsSync(new URL(name, dist)) || !statSync(new URL(name, dist)).size);
if (missing.length) {
  console.error(`dist/python is missing ${missing.join(', ')}: the Python lessons cannot run. Did prebuild run?`);
  process.exit(1);
}
console.log('dist/python has the Python runtime.');
