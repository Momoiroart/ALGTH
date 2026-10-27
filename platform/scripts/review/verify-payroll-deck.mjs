// Root-run public payroll QA verifier. No operation fixture, SQL, .env or service-role access.
// From platform: node scripts/review/verify-payroll-deck.mjs --pack <payroll-export-folder>
//   --url http://127.0.0.1:5175 --asset index-<hash>.js --mode live|artifacts
import { readFile, writeFile, realpath, lstat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const gitDir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: platform, encoding: 'utf8' }).trim();
const repo = dirname(resolve(gitDir));
const reviewRoot = join(repo, 'review');
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(['--pack', '--url', '--asset', '--mode'].includes(key) && value && !value.startsWith('--') && !flags.has(key), 'Use each documented option exactly once');
  flags.set(key, value);
}
assert(flags.size === 4 && ['live', 'artifacts'].includes(flags.get('--mode')), 'All four options are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
assert(/^\d{4}-\d{2}-\d{2}_\d{4}_payroll-export$/.test(pack) && dirname(packDir) === reviewRoot, 'Target only a dated payroll-export pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);
const app = new URL(flags.get('--url'));
assert(app.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(app.hostname) && ['5175', '5178'].includes(app.port)
  && !app.username && !app.password && !app.search && !app.hash && app.pathname === '/', 'Use the approved loopback payroll preview on port 5175 or 5178');
const assetName = flags.get('--asset').replace(/^\/assets\//, '');
assert(/^index-[A-Za-z0-9_-]+\.js$/.test(assetName), 'Asset must be the built index fingerprint');
const asset = `/assets/${assetName}`, gallery = `http://127.0.0.1:5181/${encodeURIComponent(pack)}/`;
const require = createRequire(pathToFileURL(join(platform, 'package.json')));
const { chromium, expect } = require('@playwright/test');
const roles = [
  { role: 'student', identifier: 'demo.student.ready', path: '/learn', choice: 'Student',
    inspect: 'Home and course map. Retained shared progress stays unchanged; POSN access is not promised.' },
  { role: 'parent', identifier: 'demo.parent.a@example.test', path: '/family', choice: 'Parent, teacher or admin',
    inspect: 'Linked-child overview and class calendar. Do not submit an invitation.' },
  { role: 'teacher', identifier: 'demo.teacher.a@example.test', path: '/teach', choice: 'Parent, teacher or admin',
    inspect: 'Income and class reports. The admin payroll-export panel must be absent.' },
  { role: 'admin', identifier: 'demo.admin.a@example.test', path: '/admin', choice: 'Parent, teacher or admin',
    inspect: 'Pay: teaching-date inputs, one-period guidance, approved count, nonpayable/unpriced counts, stored payable total and CSV. An empty retained dataset may disable download; populated screenshots use browser-only mocks.' },
];
const password = 'LocalDemo!2026';
const verificationPath = join(packDir, 'verification.json');
let verification;
try { verification = JSON.parse(await readFile(verificationPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
verification ??= { schema: 1, pack, url: app.origin, asset,
  scope: 'Local synthetic demo only. Capture operation rows are browser mocks; live role checks use actual unmocked reads. Neither certifies physical devices, hosted RLS isolation, real payroll acceptance or production load.' };
assert(verification.pack === pack && verification.url === app.origin && verification.asset === asset, 'Existing evidence belongs to a different build/pack');
const writeOutput = async (name, text) => { const path = join(packDir, name); await plainFile(path, true); await writeFile(path, text, 'utf8'); };
const save = () => writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
try {
  if (flags.get('--mode') === 'live') {
    // GET/HEAD responses continue unchanged. Only named, empty-body readonly RPCs and
    // the selected public demo account's Auth token exchange may POST. No mocks.
    const checks = [];
    for (const [device, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
      for (const actor of roles) {
        const context = await browser.newContext({ viewport, isMobile: device === 'phone', hasTouch: device === 'phone', reducedMotion: 'reduce' });
        // The old admin look on purpose (Y3 made the new look the default). Key from apps/web/src/features/operations/admin-v2/preference.ts:2.
        if (actor.role === 'admin') await context.addInitScript(() => localStorage.setItem('algorithmics:admin-workspace:v3:00000000-0000-4000-8000-000000000001', 'off'));
        const page = await context.newPage(), blocked = [], failedReads = [];
        const refuse = async (route, code) => { blocked.push(code); await route.fulfill({ status: 403, json: { message: 'Read-only payroll handoff blocks this operation' } }); };
        try {
          await context.route('**/*', async route => {
            const req = route.request(), url = new URL(req.url()), method = req.method();
            if (url.origin === app.origin && ['GET', 'HEAD'].includes(method)) return route.continue();
            const localApi = url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.port === '54321';
            if (!localApi) return refuse(route, 'unexpected_origin');
            const body = () => { try { return JSON.parse(req.postData() || '{}'); } catch { return null; } };
            if (url.pathname.startsWith('/auth/v1/')) {
              if (method === 'GET' && ['/auth/v1/user', '/auth/v1/settings'].includes(url.pathname)) return route.continue();
              if (method === 'POST' && url.pathname === '/auth/v1/token') {
                const grant = url.searchParams.get('grant_type'), payload = body();
                const email = actor.role === 'student' ? `${actor.identifier}@students.algorithmics.invalid` : actor.identifier;
                if (grant === 'refresh_token' || (grant === 'password' && payload?.email === email && payload?.password === password)) return route.continue();
              }
              return refuse(route, `auth_${method}`);
            }
            const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
            if (rpc) {
              const payload = body(), allowed = ['platform_health', 'staff_password_pending'];
              if (actor.role === 'student') allowed.push('get_my_course_map');
              if (actor.role === 'teacher' || actor.role === 'admin') allowed.push('get_teaching_context');
              if (actor.role === 'teacher') allowed.push('my_pay_summary');
              if (method === 'POST' && payload && typeof payload === 'object' && !Array.isArray(payload)
                && Object.keys(payload).length === 0 && allowed.includes(rpc)) return route.continue();
              return refuse(route, `rpc_${rpc}`);
            }
            if (url.pathname.startsWith('/rest/v1/') && ['GET', 'HEAD'].includes(method)) return route.continue();
            return refuse(route, `blocked_${method}_${url.pathname.split('/')[1] || 'api'}`);
          });
          page.on('response', response => {
            const url = new URL(response.url());
            if (url.port === '54321' && response.status() >= 400) failedReads.push(`${response.request().method()} ${url.pathname} ${response.status()}`);
          });
          await page.goto(`${app.origin}/login`);
          const scripts = await page.locator('script[type=module][src]').evaluateAll(nodes => nodes.map(node => new URL(node.src).pathname));
          assert(scripts.includes(asset), 'Live page must serve the exact expected built asset');
          const js = await context.request.get(`${app.origin}${asset}`);
          assert(js.status() === 200 && (await js.body()).length > 0, 'Expected built asset must be readable');
          const stylePaths = await page.locator('link[rel=stylesheet][href]').evaluateAll(nodes => nodes.map(node => new URL(node.href).pathname));
          assert(stylePaths.length > 0 && stylePaths.every(path => /^\/assets\/[A-Za-z0-9_-]+\.css$/.test(path)), 'Live page must load built stylesheets');
          const fingerprints = [];
          for (const path of [asset, ...stylePaths]) {
            const response = path === asset ? js : await context.request.get(`${app.origin}${path}`);
            const bytes = await response.body();
            assert(response.status() === 200 && bytes.length > 0, 'Every built fingerprint must be served');
            fingerprints.push({ path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
          }
          await page.locator('.language-switch select').selectOption('en');
          await page.locator('.auth-kind button').nth(actor.role === 'student' ? 0 : 1).click();
          await page.locator('#login-identifier').fill(actor.identifier);
          await page.locator('#login-password').fill(password);
          await page.locator('form .auth-primary').click();
          await page.waitForURL(url => url.pathname === actor.path, { timeout: 20_000 });
          // The pin check: only the old home draws .admin-hub (AdminHub.tsx); the new Today redirects /admin to /admin/today.
          if (actor.role === 'admin') await page.locator('.admin-hub').waitFor({ timeout: 20_000 });
          const inspected = [];
          if (actor.role === 'admin') {
            await page.goto(`${app.origin}/admin/pay`);
            await expect(page.locator('.payroll-export').getByRole('heading', { name: 'Payroll export', exact: true })).toBeVisible();
            await expect(page.locator('#payroll-start')).toBeVisible(); await expect(page.locator('#payroll-end')).toBeVisible();
            inspected.push('actual admin Pay panel/date controls');
          } else if (actor.role === 'teacher') {
            await page.goto(`${app.origin}/teach/income`);
            await expect(page.getByRole('heading', { name: 'Reports by class', exact: true })).toBeVisible();
            await expect(page.locator('.payroll-export')).toHaveCount(0); inspected.push('actual teacher income; admin export absent');
          } else if (actor.role === 'parent') {
            await expect(page.locator('.family-child-hero h2')).not.toBeEmpty();
            await expect(page.locator('#family-calendar .fam-calendar-grid')).toBeVisible(); inspected.push('actual linked child and calendar');
          } else {
            await expect(page.locator('.student-home .student-hero h1')).toBeVisible();
            inspected.push('actual student home; no lesson opened');
          }
          await page.waitForLoadState('networkidle', { timeout: 20_000 });
          assert.deepEqual(blocked, [], 'No disallowed operation may be attempted');
          assert.deepEqual(failedReads, [], 'Actual demo reads must complete without HTTP errors');
          checks.push({ role: actor.role, identifier: actor.identifier, device, viewport, status: 'verified',
            finalPath: new URL(page.url()).pathname, inspected, fingerprints, blockedOperations: blocked.length, failedReads: failedReads.length });
        } finally { await context.close(); }
      }
    }
    verification.live = { checkedAt: new Date().toISOString(), status: 'passed', checks,
      verifierSource: { commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: platform, encoding: 'utf8' }).trim(),
        webTree: execFileSync('git', ['rev-parse', 'HEAD:platform/apps/web'], { cwd: platform, encoding: 'utf8' }).trim() },
      guard: 'Unmocked GET/HEAD reads and explicit empty-body readonly RPCs; operations/learning/Edge/storage/GraphQL writes blocked. Public demo Auth sign-in/refresh is real and may change authentication bookkeeping.' };
    await save();
    console.log(`Verified ${checks.length} actual role/device sign-ins on ${app.origin} (${asset})`);
  } else {
    await plainFile(join(packDir, 'manifest.jsonl'));
    const manifest = (await readFile(join(packDir, 'manifest.jsonl'), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
    assert(manifest.length === 24 && new Set(manifest.map(entry => entry.file)).size === 24, 'Pack must contain exactly 24 unique manifest images');
    const ids = ['01-payroll-dates', '02-payroll-populated', '03-payroll-invalid', '04-payroll-downloaded'];
    const expectedFiles = ['desktop', 'tablet', 'phone'].flatMap(project => ids.flatMap(id => ['th', 'en'].map(locale => `${project}/${id}-${locale}.png`)));
    assert.deepEqual(manifest.map(entry => entry.file).sort(), expectedFiles.sort(), 'Capture matrix must be four shots in both languages at all three sizes');
    const original = await readFile(join(packDir, 'index.html'), 'utf8');
    const imageChecks = [];
    for (const entry of manifest) {
      assert(/^(desktop|tablet|phone)\/(0[1-4])-payroll-[a-z-]+-(th|en)\.png$/.test(entry.file), 'Unexpected capture path');
      assert(original.includes(`href="${entry.file}"`) && original.includes(`src="${entry.file}"`), 'Every manifest image must be linked and embedded in the pack');
      const expected = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] }[entry.project];
      assert(expected && entry.file.startsWith(`${entry.project}/`), 'Capture project/path must agree');
      await plainDirectory(join(packDir, entry.project)); await plainFile(join(packDir, entry.file));
      const bytes = await readFile(join(packDir, entry.file));
      assert(bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Every capture must be a nonempty PNG');
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], expected, 'Capture must use its exact documented viewport');
      const response = await fetch(new URL(entry.file, gallery)), served = Buffer.from(await response.arrayBuffer());
      assert(response.status === 200 && served.equals(bytes), 'Every image href must return the exact nonempty capture');
      imageChecks.push({ file: entry.file, status: 200, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    const liveVerified = verification.live?.status === 'passed' && verification.live.checks?.length === 8;
    const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role[0].toUpperCase() + actor.role.slice(1))}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${actor.role === 'student' ? 'Username' : 'Email'}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${password}</strong></p><p>${escape(actor.inspect)}</p></section>`).join('\n');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payroll export candidate — demo accounts</title><style>
      :root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}small{color:var(--muted)}
      </style></head><body><main><p><a href="index.html">Payroll review</a> · <a href="../index.html">All review packs</a></p><h1>Try the payroll export build</h1><p><a class="button" href="${escape(app.origin)}/login" target="_blank" rel="noopener">Open local build at ${escape(app.port)}</a></p><p>${liveVerified ? 'All four shared demo roles passed actual unmocked sign-in and their page checks on PC and phone against this exact built asset.' : 'Actual role sign-ins on this build have not yet been verified by this helper.'} Use a separate browser session when switching roles. These are public synthetic local demo accounts.</p><div class="cards">${cards}</div><section class="note"><h2>What the evidence establishes</h2><p>01: labelled teaching dates and period guidance. 02: three approved export rows, two not payable, one unpriced; payable snapshot total 125.35 THB, excluding cancelled stored amount 42. 03: invalid cross-period dates and disabled download; the empty state was checked before that shot. 04: a dashed, explicitly marked review-only annotation of the actual downloaded CSV, not a shipped product toast.</p><p>The 24 pictures use read-only browser-mocked operations with real local demo sign-in, across Thai/English and PC/tablet/phone. They check the BOM, 27 columns, date boundaries and approval snapshots. Live role checks separately use actual retained demo reads, whose reports may be empty. Neither certifies real reconciliation, official payment, physical devices, hosted RLS isolation or production capacity.</p><p>Build: <code>${escape(asset)}</code>. <a href="verification.json">Verification details</a>. Export does not lock a pay period or confirm payment. Keep exported files in the Owner-approved folder and send only through the approved channel; remove them when the payroll period closes.</p></section><small>Local review evidence; real payroll acceptance and launch remain Owner gates. This localhost app opens on this PC.</small></main></body></html>`;
    await writeOutput('accounts.html', html);
    let index = original.replace(/<aside id="payroll-handoff"[\s\S]*?<\/aside>/g, '')
      .replace(/href="\.\.\/accounts\.html"/g, 'href="accounts.html"');
    assert(index.includes('<main>'), 'Pack index must contain its main element');
    index = index.replace('<main>', '<main><aside id="payroll-handoff"><p><a href="accounts.html">Payroll candidate: live URL, demo accounts and what to inspect</a> · <a href="verification.json">Verification</a></p></aside>');
    await writeOutput('index.html', index);
    const context = await browser.newContext({ reducedMotion: 'reduce' }), page = await context.newPage(), accountChecks = [];
    try {
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const response = await page.goto(`${gallery}accounts.html`); assert(response.status() === 200, 'Account card must be served');
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
        assert(overflow === 0, 'Account card must have zero horizontal overflow');
        await expect(page.locator('.card')).toHaveCount(4);
        const screenshot = `accounts-${width}.png`;
        await plainFile(join(packDir, screenshot), true);
        await page.screenshot({ path: join(packDir, screenshot), fullPage: true, animations: 'disabled' });
        accountChecks.push({ width, overflow, screenshot });
      }
      const response = await page.goto(`${gallery}index.html`); assert(response.status() === 200, 'Updated pack index must be served');
      await expect(page.locator('#payroll-handoff a[href="accounts.html"]')).toBeVisible();
    } finally { await context.close(); }
    verification.artifacts = { checkedAt: new Date().toISOString(), status: 'passed', captureImages: 24, imageChecks, accountChecks,
      captureScope: 'Synthetic browser-only operation fixtures with real demo authentication. Review-only download annotation is explicitly labelled. Account screenshots are separate from the 24 capture images.', liveRoleChecksAvailable: liveVerified };
    await save();
    console.log(`Verified 24 exact image hrefs and responsive account cards for ${pack}; live-role evidence ${liveVerified ? 'available' : 'pending'}`);
  }
} finally { await browser.close(); }
