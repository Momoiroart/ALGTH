import { copyFile, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = dirname(fileURLToPath(import.meta.resolve('pyodide')));
const target = process.argv[2];
if (!target || basename(resolve(target)) !== 'python') throw new Error('Provide the host public/python output directory');
const pkg = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));
// A versioned folder, served with an immutable cache header (cloud-build headersFor), so each Run's new worker loads
// Pyodide from the browser cache, offline too; the clients' PYODIDE_VERSION must match. Old versions are removed.
await rm(target, { recursive: true, force: true });
const out = join(target, pkg.version);
await mkdir(out, { recursive: true });
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  await copyFile(join(source, file), join(out, file));
}
await writeFile(join(out, 'version.json'), JSON.stringify({ version: pkg.version, license: pkg.license, source: pkg.homepage }) + '\n');
console.log(`Prepared local Python runtime ${pkg.version}.`);
