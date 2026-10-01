// Verify the actual measurement config on a fictional, network-free failing page.
// The expected failure is intentional; no app, Auth, database or real row is involved.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, readdir, lstat, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const root = join(platform, 'test-results');
const samePath = (a, b) => process.platform === 'win32'
  ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b);
async function ordinaryDirectory(path) {
  const chain = [];
  for (let current = resolve(path);; current = dirname(current)) {
    chain.push(current); if (dirname(current) === current) break;
  }
  for (const current of chain.reverse()) {
    const stat = await lstat(current);
    if (!stat.isDirectory() || stat.isSymbolicLink() || !samePath(await realpath(current), current))
      throw new Error('Privacy probe directory is not ordinary');
  }
}
await ordinaryDirectory(platform);
try { await lstat(root); } catch (error) { if (error.code !== 'ENOENT') throw error; await mkdir(root); }
await ordinaryDirectory(root);
const directory = await mkdtemp(join(root, 'measurement-privacy-'));
await ordinaryDirectory(directory);
if (!samePath(dirname(directory), root)) throw new Error('Privacy probe outside ordinary output root');
const output = join(directory, 'output');
const marker = 'FICTIONAL-DOM-CANARY-DO-NOT-PERSIST-1937';
const failure = 'Expected fixed public measurement privacy probe failure';
const configPath = join(directory, 'probe.config.ts');
const configImport = join(platform, 'playwright.measure.config.ts').replaceAll('\\', '/');
await writeFile(configPath, `import config from ${JSON.stringify(configImport)};
export default { ...config, testDir: ${JSON.stringify(directory)}, testMatch: 'probe.spec.ts',
  outputDir: ${JSON.stringify(output)}, timeout: 30_000, reporter: 'line' };
`, { flag: 'wx' });
await writeFile(join(directory, 'probe.spec.ts'), `import { test } from '@playwright/test';
test('intentional fixed public privacy failure', async ({ page }) => {
  await page.route('**/*', route => route.abort());
  const marker = String.fromCharCode(${[...marker].map(c => c.charCodeAt(0)).join(',')});
  await page.setContent('<main><h1>' + marker + '</h1></main>');
  throw new Error(${JSON.stringify(failure)});
});
`, { flag: 'wx' });
const require = createRequire(import.meta.url);
const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', '--config', configPath, '--workers=1'],
  { cwd: platform, encoding: 'utf8', timeout: 90_000, maxBuffer: 2_000_000,
    env: { ...process.env, PLAYWRIGHT_NO_COPY_PROMPT: '' } });
// A blank incoming flag ensures the imported measurement config itself enables the protection.
if (result.error || result.status !== 1 || !(result.stdout + result.stderr).includes(failure))
  throw new Error('Privacy probe did not reach the intentional fixed failure');
let files = 0, bytes = 0, contexts = 0;
const entries = [];
async function inspect(path) {
  const stat = await lstat(path);
  if (stat.isSymbolicLink()) throw new Error('Privacy probe artifact is not ordinary');
  if (stat.isDirectory()) {
    await ordinaryDirectory(path);
    for (const name of await readdir(path)) await inspect(join(path, name)); return;
  }
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Privacy probe artifact is not ordinary');
  const data = await readFile(path); files++; bytes += data.length;
  const text = data.toString('utf8');
  if (text.includes(marker) || /^# Page snapshot\s*$/m.test(text) || /\.(zip|png|webm|jpeg)$/.test(path))
    throw new Error('Privacy probe retained a forbidden page artifact');
  if (path.endsWith('error-context.md')) {
    if (!text.includes(failure)) throw new Error('Privacy probe context missing fixed failure');
    contexts++;
  }
  entries.push({ file: path.slice(directory.length + 1).replaceAll('\\', '/'), bytes: data.length });
}
await inspect(output);
if (!contexts || (result.stdout + result.stderr).includes(marker)) throw new Error('Privacy probe incomplete or leaked reporter data');
const proof = { schema: 1, intentionalFailures: 1, unexpectedFailures: 0,
  files, bytes, fixedErrorContexts: contexts, domCanaryMatches: 0, pageSnapshots: 0,
  tracesVideosScreenshots: 0, appAuthDatabaseRequests: 0, entries };
await writeFile(join(directory, 'verification.json'), JSON.stringify(proof, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...proof, entries: undefined }));
