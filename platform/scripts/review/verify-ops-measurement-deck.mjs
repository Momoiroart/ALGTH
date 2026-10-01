// Root-only artifact verifier: public loopback assets/gallery, no sign-in or DB.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeMeasurementReport } from '../measure/ops-measurement.mjs';
import { requireCompleteMeasurementMatrix } from './ops-measurement-evidence.mjs';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (...args) => execFileSync('git', args, { cwd: platform, encoding: 'utf8' }).trim();
const root = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir'))), review = join(root, 'review');
const pack = process.argv[2];
assert(process.argv.length === 3 && /^\d{4}-\d{2}-\d{2}_\d{4}_ops-measurement$/.test(pack), 'Use the dated operations-measurement pack');
const folder = join(review, pack), priorName = '2026-10-01_0844_payroll-export', prior = join(review, priorName);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const plainDir = async path => { const s = await lstat(path); assert(s.isDirectory() && !s.isSymbolicLink() && resolve(await realpath(path)).toLowerCase() === resolve(path).toLowerCase()); };
const plainFile = async (path, absent = false) => {
  try { const s = await lstat(path); assert(s.isFile() && !s.isSymbolicLink() && s.nlink === 1 && resolve(await realpath(path)).toLowerCase() === resolve(path).toLowerCase()); }
  catch (e) { if (!absent || e.code !== 'ENOENT') throw e; }
};
for (const dir of [root, review, folder, prior]) await plainDir(dir);
try { await lstat(join(folder, 'verification.json')); assert.fail('Never overwrite a delivered measurement pack'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const read = async (dir, file) => { await plainFile(join(dir, file)); return readFile(join(dir, file)); };
const write = async (file, content) => { const path = join(folder, file); await plainFile(path, true); await writeFile(path, content, 'utf8'); };
const get = async url => { const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) }); assert(r.status === 200); return Buffer.from(await r.arrayBuffer()); };
const reportBytes = await read(folder, 'measurement.json'), report = requireCompleteMeasurementMatrix(sanitizeMeasurementReport(JSON.parse(reportBytes.toString('utf8'))));
assert(report.samples.every(s => s.forbiddenAttempts === 0 && s.httpErrors === 0 && s.failedRequests === 0 && s.pending === 0), 'Final measurements require complete clean reads');
assert(git('rev-parse', 'HEAD:platform/apps/web') === report.source.webTree, 'Measured product source must remain unchanged');
const sourceFiles = ['scripts/measure/ops-measurement.mjs', 'scripts/measure/ops-measurement.test.mjs', 'tests/support/ops-measurement.ts',
  'tests/measure/operations.measure.ts', 'playwright.measure.config.ts'];
for (const file of sourceFiles) execFileSync('git', ['cat-file', '-e', `${report.source.commit}:platform/${file}`], { cwd: platform, stdio: 'pipe' });
execFileSync('git', ['diff', '--quiet', report.source.commit, '--', ...sourceFiles.map(f => `:(top)platform/${f}`)], { cwd: platform, stdio: 'pipe' });
const priorBytes = await read(prior, 'verification.json'), old = JSON.parse(priorBytes.toString('utf8'));
assert(old.live?.status === 'passed' && old.live.checks.length === 8);
for (const role of ['student', 'parent', 'teacher', 'admin']) for (const device of ['desktop', 'phone'])
  assert(old.live.checks.some(c => c.role === role && c.device === device && c.status === 'verified' && c.blockedOperations === 0 && c.failedReads === 0));
const login = (await get('http://127.0.0.1:5175/login')).toString('utf8');
for (const asset of report.build.assets) {
  assert(login.includes(asset.path));
  const bytes = await get(`http://127.0.0.1:5175${asset.path}`); assert(hash(bytes) === asset.sha256 && bytes.length === asset.bytes);
  for (const check of old.live.checks) assert(check.fingerprints.some(f => f.path === asset.path && f.sha256 === asset.sha256 && f.bytes === asset.bytes));
}
const manifestBytes = await read(folder, 'manifest.jsonl'), entries = manifestBytes.toString('utf8').trim().split('\n').map(line => JSON.parse(line));
assert(entries.length === 24 && new Set(entries.map(e => e.file)).size === 24);
const index = (await read(folder, 'index.html')).toString('utf8'), gallery = `http://127.0.0.1:5181/${pack}/`, images = [];
for (const device of ['desktop', 'tablet', 'phone']) await plainDir(join(folder, device));
for (const e of entries) {
  assert(/^(?:01-actual-reads|02-fixture-pages|03-warm-refresh|04-next-gates)-(th|en)$/.test(e.id)
    && ['desktop', 'tablet', 'phone'].includes(e.project) && e.file === `${e.project}/${e.id}.png` && e.fullPage === false);
  assert(e.check.includes(hash(reportBytes)) && e.check.includes(report.source.commit));
  assert(index.includes(`src="${e.file}"`) && index.includes(`href="${e.file}"`));
  const bytes = await read(folder, e.file), viewport = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] }[e.project];
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.readUInt32BE(16) === viewport[0] && bytes.readUInt32BE(20) === viewport[1]);
  assert(hash(await get(gallery + e.file)) === hash(bytes));
  images.push({ file: e.file, bytes: bytes.length, sha256: hash(bytes), viewport });
}
for (const locale of ['th', 'en']) for (let step = 1; step <= 4; step++) for (const device of ['desktop', 'tablet', 'phone'])
  assert(entries.some(e => e.project === device && e.id.startsWith(`0${step}-`) && e.id.endsWith(`-${locale}`)));
const oldCard = (await read(prior, 'accounts.html')).toString('utf8');
const historicalBlock = /<section class="note"><h2>What the evidence establishes<\/h2>[\s\S]*?<\/section>/g;
assert([...oldCard.matchAll(historicalBlock)].length === 1, 'Expected one historical payroll detail block');
const historicalNote = `<section class="note"><h2>Historical 08:44 payroll role checks</h2><p>Only dated role readiness is reused here, after both current app assets match. The original payroll screenshot/check details remain in the <a href="../${priorName}/index.html">08:44 payroll pack</a>. This measurement pack has its own four numbered steps, report and 24 viewport pictures; it does not repeat payroll acceptance.</p></section>`;
const note = `<section class="note"><h2>Operations measurements / วัดงานดำเนินการ</h2><p>Product UI unchanged. This pack’s measurement.json has actual small-demo teacher/admin read samples and separate browser-fixture boundaries. It performs no operation write. Cold means fresh app/query after sign-in; browser assets may be cached.</p><p>All-role account evidence is reused from ${priorName}, checked ${old.live.checkedAt}, after current JS/CSS hashes match all eight PC/phone fingerprints. Zero new all-role sign-ins are claimed; actual teacher/admin measurement sign-ins are separate.</p><p>Inspect 01: actual local samples; 02: mock pagination; 03: warm navigation/full-refetch cost; 04: next acceptance gates. <a href="measurement.json">Exact numeric report</a> · <a href="verification.json">Artifact verification</a>. Hosted/physical/private/payroll/peak acceptance remains unverified. Student learning state is preserved.</p></section>`;
const card = oldCard.replace('<title>Payroll export candidate — demo accounts</title>', '<title>Operations measurements — local demo accounts</title>')
  .replace(historicalBlock, historicalNote)
  .replace('Payroll review</a>', 'Operations measurements</a>').replace('<h1>Try the payroll export build</h1>', '<h1>Operations measurements: unchanged local app</h1>')
  .replace('href="verification.json"', `href="../${priorName}/verification.json"`).replace('<div class="cards">', `${note}<div class="cards">`);
await write('accounts.html', card);
const caption = '<p class="check">Review-only numeric measurement panels. Actual small demo and browser-mocked boundaries are distinct; no hosted/capacity result. <a href="measurement.json">Measured JSON</a> · <a href="verification.json">Verification</a>.</p>';
await write('index.html', index.replace('href="../accounts.html"', 'href="accounts.html"').replace(caption, '').replace('<p class="meta">', `${caption}<p class="meta">`));
const require = createRequire(join(platform, 'package.json')), { chromium } = require('@playwright/test');
const browser = await chromium.launch({ channel: 'msedge' }), accountLayouts = [];
try {
  const context = await browser.newContext(), page = await context.newPage();
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    return url.origin === 'http://127.0.0.1:5181' && ['GET', 'HEAD'].includes(req.method()) ? route.continue() : route.abort();
  });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 }); await page.goto(gallery + 'accounts.html');
    await page.getByRole('heading', { name: 'Operations measurements: unchanged local app' }).waitFor();
    for (const id of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test']) assert(await page.getByText(id, { exact: true }).count() === 1);
    assert(await page.getByText('LocalDemo!2026', { exact: true }).count() === 4);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(overflow <= 1);
    await plainFile(join(folder, `accounts-${width}.png`), true); await page.screenshot({ path: join(folder, `accounts-${width}.png`), fullPage: true });
    accountLayouts.push({ width, overflow });
  }
  await context.close();
} finally { await browser.close(); }
await write('verification.json', `${JSON.stringify({ schema: 1, status: 'passed', pack, checkedAt: new Date().toISOString(),
  source: { commit: git('rev-parse', 'HEAD'), measurementCommit: report.source.commit, webTree: report.source.webTree,
    files: await Promise.all([...sourceFiles, 'tests/review/ops-measurement.review.ts', 'scripts/review/verify-ops-measurement-deck.mjs'].map(async f => ({ file: f, sha256: hash(await readFile(join(platform, f))) }))) },
  measurementSHA256: hash(reportBytes), manifestSHA256: hash(manifestBytes), sampleCount: report.samples.length,
  modes: [...new Set(report.samples.map(s => s.mode))], images, accountLayouts,
  app: { liveUrl: 'http://127.0.0.1:5175/login', assets: report.build.assets, datedAllRoleChecksReused: 8, reusedPack: priorName,
    originalCheckedAt: old.live.checkedAt, priorVerificationSHA256: hash(priorBytes), freshAllRoleChecks: 0 },
  limits: ['Small retained synthetic demo, separate browser read mocks; no SQL fixture or real operation write.',
    'Decoded response bytes are not wire sizes; summed request durations are not page wall time.',
    'Fresh app/query cold after Auth; assets may be cached. Two sequential actual samples per role/project do not establish percentiles or capacity.',
    'Tablet pictures reuse desktop measurement aggregates; tablet timing is not measured.', 'Hosted/private/physical/payroll/peak acceptance remains unperformed.'] }, null, 2)}\n`);
console.log(JSON.stringify({ status: 'passed', pack, samples: report.samples.length, images: images.length, accountLayouts, matchedAssets: report.build.assets.length, datedRoleChecksReused: 8 }));
