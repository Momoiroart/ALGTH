// Post-build check (apps/web postbuild): the self-hosted Pyodide that prebuild copied into public/python/<version>/
// shipped in dist, under the installed pyodide version the clients load (PYODIDE_VERSION).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const pyodide = dirname(createRequire(new URL('../courses/robotics/package.json', import.meta.url)).resolve('pyodide'));
const { version } = JSON.parse(readFileSync(join(pyodide, 'package.json'), 'utf8'));
const dist = new URL(`../apps/web/dist/python/${version}/`, import.meta.url);
const missing = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].filter((name) => !existsSync(new URL(name, dist)) || !statSync(new URL(name, dist)).size);
if (missing.length) {
  console.error(`dist/python/${version} is missing ${missing.join(', ')}: the Python lessons cannot run. Did prebuild run?`);
  process.exit(1);
}
console.log(`dist/python/${version} has the Python runtime.`);
