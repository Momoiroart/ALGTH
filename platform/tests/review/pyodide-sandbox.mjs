// Real-browser proofs for the POSN Python runtime (B1), for Relief to run; builders do not run it.
//   pnpm dev  (predev copies Pyodide into apps/web/public/python), then from platform/:
//   node tests/review/pyodide-sandbox.mjs [outDir]      (DIAGNOSTIC_URL overrides http://127.0.0.1:5175)
// Each run uses the real client and worker served by Vite dev; the result lands in <outDir>/verification.json.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const out = resolve(process.argv[2] ?? '../../review/pyodide-sandbox');
mkdirSync(out, { recursive: true });
const base = process.env.DIAGNOSTIC_URL ?? 'http://127.0.0.1:5175';
const client = '/@fs/' + fileURLToPath(new URL('../../courses/posn/src/pycode/runtime/client.ts', import.meta.url)).replaceAll('\\', '/').replace(/^\//, '');

const cases = [
  { name: 'import js and friends raise', code: 'import sys\nfor s in ("import js", "import pyodide_js", "import pyodide.http", "from pyodide.http import pyfetch"):\n    try:\n        exec(s); print("IMPORTED", s)\n    except ImportError:\n        print("blocked")\ndel sys.modules["js"]\ntry:\n    import js; print("IMPORTED js")\nexcept ImportError:\n    print("blocked")', expect: { kind: 'ok', out: 'blocked\n'.repeat(5) } },
  { name: 'network globals absent in the worker scope', code: 'import pyodide.code\nprint(pyodide.code.run_js("[typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof importScripts, typeof EventSource, typeof Worker, typeof caches, typeof WebTransport].join()"))', expect: { kind: 'ok', out: Array(8).fill('undefined').join(',') + '\n' } },
  { name: 'while True ends at the 2 s limit', code: 'while True:\n    pass', expect: { kind: 'timeout', timedOut: true }, minMs: 2000 },
  { name: 'input() reads the given lines, then EOFError', code: 'a = int(input())\nb = int(input())\nprint(a + b)\ninput()', input: '3\n4\n', expect: { kind: 'error', out: '7\n', line: 4 } },
  { name: 'output capped at 100 lines', code: 'for i in range(1000):\n    print(i)', expect: { kind: 'ok', truncated: true } },
  { name: 'print loop that never ends still times out', code: 'while True:\n    print("x")', expect: { kind: 'timeout' } },
];

const browser = await chromium.launch({ channel: 'msedge' });
const records = [];
let failures = 0;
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
    failures += problems.length ? 1 : 0;
    records.push({ name: test.name, pass: !problems.length, problems, result: { ...result, out: result.out.slice(0, 400) } });
    console.log(`${problems.length ? 'FAIL' : 'PASS'} ${test.name}${problems.length ? ' - ' + problems.join('; ') : ''}`);
  }
  records.push({ name: 'no request left the site', pass: !foreign.length, foreign });
  failures += foreign.length ? 1 : 0;
} finally {
  await browser.close();
}
writeFileSync(`${out}/verification.json`, JSON.stringify({ scope: 'POSN Python B1 runtime in a real browser worker on Vite dev (no CSP there; hosted CSP is an extra layer). Not the player or lessons.', base, records }, null, 2));
process.exit(failures ? 1 : 0);
