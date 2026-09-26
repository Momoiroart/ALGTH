import { copyFile, mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = dirname(fileURLToPath(import.meta.resolve('pyodide')));
const target = process.argv[2];
if (!target) throw new Error('Provide the host public/python output directory');
await mkdir(target, { recursive: true });
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  await copyFile(join(source, file), join(target, file));
}
const pkg = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));
await writeFile(join(target, 'version.json'), JSON.stringify({ version: pkg.version, license: pkg.license, source: pkg.homepage }) + '\n');
console.log(`Prepared local Python runtime ${pkg.version}.`);
