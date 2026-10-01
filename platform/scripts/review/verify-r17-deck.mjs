// Public, loopback-only artifact QA. Run AFTER r17-scenario.review.ts, from platform/:
// node scripts/review/verify-r17-deck.mjs YYYY-MM-DD_HHMM_r17-scenario
// Reuses dated app sign-in evidence only when the served JS/CSS bytes still match.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (...args) => execFileSync('git', args, { cwd: platform, encoding: 'utf8' }).trim();
const root = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir')));
const review = join(root, 'review'), pack = process.argv[2];
assert(process.argv.length === 3 && /^\d{4}-\d{2}-\d{2}_\d{4}_r17-scenario$/.test(pack), 'Use a dated r17-scenario pack name');
const folder = join(review, pack), priorName = '2026-10-01_0844_payroll-export', prior = join(review, priorName);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const ordinaryDir = async path => {
  const info = await lstat(path);
  assert(info.isDirectory() && !info.isSymbolicLink() && resolve(await realpath(path)).toLowerCase() === resolve(path).toLowerCase(), 'Ordinary directory required');
};
const ordinaryFile = async (path, absent = false) => {
  try {
    const info = await lstat(path);
    assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1
      && resolve(await realpath(path)).toLowerCase() === resolve(path).toLowerCase(), 'Ordinary file required');
  } catch (error) { if (!absent || error.code !== 'ENOENT') throw error; }
};
for (const path of [root, review, folder, prior]) await ordinaryDir(path);
const read = async (base, file) => { const path = join(base, file); await ordinaryFile(path); return readFile(path); };
const write = async (file, content) => { const path = join(folder, file); await ordinaryFile(path, true); await writeFile(path, content, 'utf8'); };
const fetched = async url => {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  assert(response.ok, `Missing public artifact: ${url}`);
  return Buffer.from(await response.arrayBuffer()); // Consume bodies, including HTML, before the next request.
};
const oldBytes = await read(prior, 'verification.json'), old = JSON.parse(oldBytes.toString('utf8'));
assert(old.live?.status === 'passed' && old.live.checks.length === 8, 'Require actual prior four-role PC/phone checks');
for (const role of ['student', 'parent', 'teacher', 'admin']) for (const device of ['desktop', 'phone'])
  assert(old.live.checks.some(check => check.role === role && check.device === device && check.status === 'verified'
    && check.blockedOperations === 0 && check.failedReads === 0), 'Dated role check missing');
const html = (await fetched('http://127.0.0.1:5175/login')).toString('utf8'), servedAssets = [];
for (const entry of old.live.checks[0].fingerprints) {
  assert(/^\/assets\/index-[A-Za-z0-9_-]+\.(?:js|css)$/.test(entry.path) && html.includes(entry.path), 'Current built asset mismatch');
  const bytes = await fetched(`http://127.0.0.1:5175${entry.path}`);
  assert(bytes.length === entry.bytes && hash(bytes) === entry.sha256, 'Current build differs from dated role evidence');
  servedAssets.push(entry);
}
assert(servedAssets.length === 2 && servedAssets.some(entry => entry.path.endsWith('.js')) && servedAssets.some(entry => entry.path.endsWith('.css')));
for (const check of old.live.checks) assert.deepEqual(check.fingerprints, servedAssets, 'Each reused role check must identify this exact asset pair');
const reportBytes = await read(folder, 'cli-evidence.json'), report = JSON.parse(reportBytes.toString('utf8'));
assert(report.schemaVersion === 1 && report.evidence === 'offline_synthetic_empty_target_prediction' && report.selectedUsesApprovedDatePair);
const manifestBytes = await read(folder, 'manifest.jsonl');
const entries = manifestBytes.toString('utf8').trim().split('\n').map(line => JSON.parse(line));
assert(entries.length === 24 && new Set(entries.map(entry => entry.file)).size === 24, 'Require exactly 24 distinct viewport images');
const indexBytes = await read(folder, 'index.html');
const index = indexBytes.toString('utf8'), images = [];
const gallery = `http://127.0.0.1:5181/${pack}/`;
for (const device of ['desktop', 'tablet', 'phone']) await ordinaryDir(join(folder, device));
for (const entry of entries) {
  assert(/^(?:01-r17-dates|02-r17-counts|03-r17-checks|04-r17-owner)-(th|en)$/.test(entry.id)
    && ['desktop', 'tablet', 'phone'].includes(entry.project) && entry.file === `${entry.project}/${entry.id}.png`, 'Unexpected manifest ID/project/path');
  assert(typeof entry.check === 'string' && entry.check.includes(hash(reportBytes)), 'Every screenshot record must bind this exact CLI report');
  assert(index.includes(`src="${entry.file}"`) && index.includes(`href="${entry.file}"`), 'Missing exact image link');
  const bytes = await read(folder, entry.file);
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Not a PNG');
  const expected = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] }[entry.project];
  assert(expected && bytes.readUInt32BE(16) === expected[0] && bytes.readUInt32BE(20) === expected[1], 'Wrong viewport dimensions');
  const served = await fetched(gallery + entry.file);
  assert(hash(served) === hash(bytes), 'Served image differs');
  images.push({ file: entry.file, bytes: bytes.length, sha256: hash(bytes), viewport: expected });
}
for (const language of ['th', 'en']) for (let step = 1; step <= 4; step++) for (const project of ['desktop', 'tablet', 'phone'])
  assert(entries.some(entry => entry.project === project && entry.id.startsWith(`0${step}-`) && entry.id.endsWith(`-${language}`)), 'Missing numbered language/device state');
const oldCard = (await read(prior, 'accounts.html')).toString('utf8');
const note = `<section class="note"><h2>R17 synthetic preparation / เตรียมข้อมูลทดสอบ R17</h2><p>Product UI unchanged. Eight actual four-role PC/phone sign-ins are reused from ${priorName}, checked ${old.live.checkedAt}; today's served JS/CSS hashes match. No new sign-ins are claimed. The 24 pictures in this pack are review-only CLI evidence panels, not hosted app or terminal screenshots.</p><p>Inspect 01 dates, 02 freshly derived counts, 03 executed checks and 04 the Owner-run TEST checklist. <a href="cli-evidence.json">Exact CLI report</a> · <a href="verification.json">Artifact verification</a> · <a href="../${priorName}/index.html">Unchanged product screenshots</a>.</p><p>Hosted TEST URL/accounts, physical devices, real payroll/private rehearsals and concurrent capacity remain unavailable or unverified. The 12 versus 13 October production-load date remains an Owner decision. Cloud credentials stay in the Owner's outside-repo terminal.</p></section>`;
const card = oldCard.replace('<title>Payroll export candidate — demo accounts</title>', '<title>R17 preparation — local demo accounts</title>')
  .replace('Payroll review</a>', 'R17 preparation review</a>').replace('<h1>Try the payroll export build</h1>', '<h1>R17 preparation: unchanged local app</h1>')
  .replace('<h2>What the evidence establishes</h2>', '<h2>Dated product context / ภาพแอปเดิม</h2>')
  .replace('href="verification.json"', `href="../${priorName}/verification.json"`)
  .replace('<div class="cards">', `${note}<div class="cards">`);
await write('accounts.html', card);
const noteMarkup = `<p class="check">Synthetic CLI preparation; product UI unchanged. <a href="cli-evidence.json">Counts/source/checks JSON</a> · <a href="verification.json">Verification</a>.</p>`;
await write('index.html', index.replace('href="../accounts.html"', 'href="accounts.html"')
  .replace(noteMarkup, '').replace('<p class="meta">', `${noteMarkup}<p class="meta">`));
const require = createRequire(pathToFileURL(join(platform, 'package.json'))), { chromium } = require('@playwright/test');
const browser = await chromium.launch({ channel: 'msedge' });
const accountLayouts = [];
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === 'http://127.0.0.1:5181' && ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort();
  });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(gallery + 'accounts.html');
    await page.getByRole('heading', { name: 'R17 preparation: unchanged local app' }).waitFor();
    for (const identifier of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test'])
      assert(await page.getByText(identifier, { exact: true }).count() === 1, 'Account missing or duplicated');
    assert(await page.getByText('LocalDemo!2026', { exact: true }).count() === 4, 'Password card missing');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(overflow <= 1, 'Account card horizontal overflow');
    await ordinaryFile(join(folder, `accounts-${width}.png`), true);
    await page.screenshot({ path: join(folder, `accounts-${width}.png`), fullPage: true });
    accountLayouts.push({ width, overflow });
  }
  await context.close();
} finally { await browser.close(); }
const verification = {
  schemaVersion: 1, pack, checkedAt: new Date().toISOString(), status: 'passed',
  source: { commit: git('rev-parse', 'HEAD'), appTree: git('rev-parse', 'HEAD:platform/apps/web'),
    files: await Promise.all(['scripts/migration/synthetic.ts', 'scripts/migration/synthetic.test.ts', 'scripts/review/r17-scenario.ts',
      'scripts/review/verify-r17-deck.mjs', 'tests/review/r17-scenario.review.ts'].map(async file => ({ file, sha256: hash(await readFile(join(platform, file))) }))) },
  cliReportSha256: hash(reportBytes), manifestSha256: hash(manifestBytes), checks: report.rootChecks,
  app: { liveUrl: 'http://127.0.0.1:5175/login', servedAssets, actualSignInsReused: 8,
    reusedPack: priorName, reusedCheckedAt: old.live.checkedAt, reusedVerificationSha256: hash(oldBytes) },
  images, accountLayouts, limitations: [...report.limitations, 'Review screenshots display public CLI aggregates; they do not execute the hosted rehearsal.',
    'No app state, database fixtures, environment secrets or cloud credentials were accessed by this verifier.'],
};
await write('verification.json', JSON.stringify(verification, null, 2) + '\n');
console.log(JSON.stringify({ pack, status: 'passed', viewportImages: images.length, appHashesMatched: servedAssets.length,
  actualSignInsReused: 8, newSignIns: 0, accountLayouts }, null, 2));
