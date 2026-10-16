// Real-browser proofs for the POSN Python runtime (B1), for Relief to run; builders do not run it.
//   pnpm dev  (predev copies Pyodide into apps/web/public/python/<version>), then from platform/:
//   node tests/review/pyodide-sandbox.mjs [outDir]      (DIAGNOSTIC_URL overrides http://127.0.0.1:5175)
// Each Vite dev run uses the real client and worker; the result lands in <outDir>/verification.json.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { headersFor } from '../../scripts/cloud-build.mjs';

const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const out = resolve(process.argv[2] ?? '../../review/pyodide-sandbox');
mkdirSync(out, { recursive: true });
const base = process.env.DIAGNOSTIC_URL ?? 'http://127.0.0.1:5175';
const fsPath = (relative) => '/@fs/' + fileURLToPath(new URL(relative, import.meta.url)).replaceAll('\\', '/').replace(/^\//, '');
const client = fsPath('../../courses/posn/src/pycode/runtime/client.ts');
const devWorker = fsPath('../../courses/posn/src/pycode/runtime/worker.ts');
const pyodideDir = dirname(createRequire(new URL('../../courses/robotics/package.json', import.meta.url)).resolve('pyodide'));
const version = JSON.parse(readFileSync(join(pyodideDir, 'package.json'), 'utf8')).version;
const dist = fileURLToPath(new URL('../../apps/web/dist/', import.meta.url));

const cases = [
  { name: 'import js and friends raise', code: 'import sys\nfor s in ("import js", "import pyodide_js", "import pyodide.http", "from pyodide.http import pyfetch"):\n    try:\n        exec(s); print("IMPORTED", s)\n    except ImportError:\n        print("blocked")\ndel sys.modules["js"]\ntry:\n    import js; print("IMPORTED js")\nexcept ImportError:\n    print("blocked")', expect: { kind: 'ok', out: 'blocked\n'.repeat(5) } },
  { name: 'the JsFinder from _pyodide._importhook finds no js module', code: 'import _pyodide._importhook as h\nprint(h.jsfinder.find_spec("js", None), h.jsfinder.find_spec("pyodide_js", None))', expect: { kind: 'ok', out: 'None None\n' } },
  { name: 'while True ends at the 2 s limit', code: 'while True:\n    pass', expect: { kind: 'timeout', timedOut: true }, minMs: 2000 },
  { name: 'input() reads the given lines, then EOFError', code: 'a = int(input())\nb = int(input())\nprint(a + b)\ninput()', input: '3\n4\n', expect: { kind: 'error', out: '7\n', line: 4 } },
  { name: 'output capped at 100 lines', code: 'for i in range(1000):\n    print(i)', expect: { kind: 'ok', truncated: true } },
  { name: 'print loop that never ends still times out', code: 'while True:\n    print("x")', expect: { kind: 'timeout' } },
];

// One run on a worker created directly (no client), so the request can carry the test-only diagnose flag.
const rawRun = ({ workerUrl, request }) => new Promise((done) => {
  const worker = new Worker(workerUrl, { type: 'module' });
  const finish = (value) => { clearTimeout(timer); worker.terminate(); done(value); };
  const timer = setTimeout(() => finish({ type: 'stalled' }), 30000);
  worker.onmessage = ({ data }) => { if (data?.type === 'result' || data?.type === 'failed') finish(data); };
  worker.onerror = (event) => finish({ type: 'error', message: String(event.message ?? event) });
  worker.postMessage(request);
});

const records = [];
let failures = 0;
const record = (name, problems, result) => {
  failures += problems.length ? 1 : 0;
  records.push({ name, pass: !problems.length, problems, result });
  console.log(`${problems.length ? 'FAIL' : 'PASS'} ${name}${problems.length ? ' - ' + problems.join('; ') : ''}`);
};

const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage();
  const foreign = [];
  page.on('request', (request) => { if (!request.url().startsWith(base) && !request.url().startsWith('data:') && !request.url().startsWith('blob:')) foreign.push(request.url()); });
  await page.route(/\/(auth|rest|functions|storage)\/v1\//, (route) => route.abort());
  await page.goto(base);
  for (const test of cases) {
    const result = await page.evaluate(async ({ client, code, input }) => {
      const { runPython } = await import(client);
      const started = performance.now();
      const value = await runPython(code, input ?? '');
      return { ...value, ms: Math.round(performance.now() - started) };
    }, { client, code: test.code, input: test.input });
    const problems = Object.entries(test.expect).filter(([key, value]) => result[key] !== value).map(([key, value]) => `${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(result[key])}`);
    if (test.name === 'output capped at 100 lines' && result.out.split('\n').length !== 101) problems.push('out is not exactly 100 lines');
    // ms includes loading Pyodide, so it only bounds the limit from below; the upper bound is the 30 s start limit.
    if (test.minMs && result.ms < test.minMs) problems.push(`ended after ${result.ms} ms`);
    record(test.name, problems, { ...result, out: result.out.slice(0, 400) });
  }
  // The worker reports, from JS inside itself after the child's program ran, which network globals are still defined.
  const scrubbed = await page.evaluate(rawRun, { workerUrl: devWorker, request: { code: 'print(1)', input: '', runtimeBase: `${base}/python/${version}/`, diagnose: true } });
  record('network globals absent in the worker scope (worker diagnostic)', scrubbed.type === 'result' && scrubbed.out === '1\n' && Array.isArray(scrubbed.network) && !scrubbed.network.length ? [] : [`got ${JSON.stringify(scrubbed)}`], scrubbed);
  records.push({ name: 'no request left the site', pass: !foreign.length, foreign });
  failures += foreign.length ? 1 : 0;
} finally {
  await browser.close();
}

// Offline after the first load: the worker (built by Vite from the same worker.ts; no player bundles it yet) and the
// prepared Pyodide served with the hosted headers from cloud-build headersFor (CSP, immutable /assets and /python), a
// persistent profile (a disk cache like a real browser's), one run online, then the network off and a second run.
await (async () => {
  const name = 'second run works offline (hosted cache headers)';
  const pythonRoot = [join(dist, 'python'), fileURLToPath(new URL('../../apps/web/public/python/', import.meta.url))].find((dir) => existsSync(join(dir, version, 'pyodide.mjs')));
  if (!pythonRoot) return record(name, [`no python/${version}: run pnpm dev or pnpm build first`], null);
  const site = mkdtempSync(join(tmpdir(), 'pyodide-offline-site-'));
  const { build } = await import(pathToFileURL(createRequire(new URL('../../apps/web/package.json', import.meta.url)).resolve('vite')).href);
  await build({ configFile: false, logLevel: 'silent', build: { outDir: join(site, 'assets'), emptyOutDir: true, minify: false, lib: { entry: fileURLToPath(new URL('../../courses/posn/src/pycode/runtime/worker.ts', import.meta.url)), formats: ['es'], fileName: () => 'python-worker.js' } } });
  const rules = [];
  for (const line of headersFor('https://testtesttesttesttest.supabase.co').split('\n').filter(Boolean)) {
    if (!line.startsWith(' ')) rules.push({ prefix: line.replace(/\*$/, ''), headers: [] });
    else { const [key, ...value] = line.trim().split(': '); rules.at(-1).headers.push([key, value.join(': ')]); }
  }
  const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };
  const served = [];
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    const [root, rest] = path.startsWith('/python/') ? [pythonRoot, path.slice('/python/'.length)] : [site, path.slice(1)];
    const file = normalize(join(root, rest));
    served.push(path);
    if (!file.startsWith(normalize(root)) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
    for (const rule of rules) if (path.startsWith(rule.prefix)) for (const [key, value] of rule.headers) response.setHeader(key, value);
    response.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    response.end(readFileSync(file));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = mkdtempSync(join(tmpdir(), 'pyodide-offline-'));
  const context = await chromium.launchPersistentContext(profile, { channel: 'msedge' });
  try {
    const page = context.pages()[0] ?? await context.newPage();
    await page.goto(`${origin}/python/${version}/version.json`);
    const request = { code: 'print(sum(range(5)))', input: '', runtimeBase: `${origin}/python/${version}/` };
    const workerUrl = `${origin}/assets/python-worker.js`;
    const online = await page.evaluate(rawRun, { workerUrl, request });
    const before = served.length;
    await context.setOffline(true);
    const offline = await page.evaluate(rawRun, { workerUrl, request });
    const ok = (result) => result.type === 'result' && result.out === '10\n' && result.error === null;
    const problems = [];
    if (!ok(online)) problems.push(`online run: ${JSON.stringify(online)}`);
    if (!ok(offline)) problems.push(`offline run: ${JSON.stringify(offline)}`);
    if (served.length !== before) problems.push(`offline run reached the server: ${served.slice(before).join(', ')}`);
    record(name, problems, { online, offline, kind: ok(offline) ? 'ok' : 'failed' });
  } finally {
    await context.close();
    server.close();
    rmSync(profile, { recursive: true, force: true });
    rmSync(site, { recursive: true, force: true });
  }
})();

writeFileSync(`${out}/verification.json`, JSON.stringify({ scope: 'POSN Python B1 runtime in a real browser worker on Vite dev (no CSP there; hosted CSP is an extra layer), plus an offline second run on a local server with the hosted headers (worker built from worker.ts by Vite). Not the player or lessons.', base, version, records }, null, 2));
process.exit(failures ? 1 : 0);
