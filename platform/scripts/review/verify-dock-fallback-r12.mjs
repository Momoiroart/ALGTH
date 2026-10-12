import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const [directory, mode, baselineDirectory, ...extra] = process.argv.slice(2);
assert(directory, 'Review directory required'); assert.equal(extra.length, 0);
assert(!mode || mode === '--guest-only', 'Only --guest-only <baseline> is supported');
const guestOnly = mode === '--guest-only'; assert(!guestOnly || baselineDirectory, 'Guest-only mode requires the original full pack');
assert(mode || !baselineDirectory, 'Unexpected baseline argument');
const dir = resolve(directory), read = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const assetRoot = 'apps/web/src/features/auth/journey/assets/';
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const kinds = guestOnly ? ['guest'] : ['guest', 'lobby'];
const records = Object.keys(sizes).flatMap(project => ['en', 'th'].flatMap(locale => kinds.map(kind => ({ kind, ...read(join(dir, project, `verification-${kind}-${locale}.json`)) }))));
function checkStill(still, expected) {
  assert.equal(still.file, `island-world-r12/${expected}.webp`);
  assert.equal(still.sha256, sha(readFileSync(assetRoot + still.file)));
  const manifest = read(assetRoot + `island-world-r12/${expected}-still.json`);
  assert.equal(still.sha256, manifest.sha256); assert.deepEqual(still.size, manifest.size);
}
for (const row of records) {
  assert(row.passed, `${row.kind}/${row.project}/${row.locale}`); assert.deepEqual(row.errors, []);
  assert.equal(row.head, records[0].head); assert(row.head);
  assert.equal(row.servedIndexSha256, builtIndexSha256); assert.equal(row.builtIndexSha256, builtIndexSha256);
  checkStill(row.dock, 'dock');
  assert(row.responses.some(response => response.url === row.dock.url && response.sha256 === row.dock.sha256));
  if (row.kind === 'guest') {
    for (const caption of [row.dockCaption, row.trainCaption]) { assert(caption.text.length > 0); assert.equal(caption.standaloneStatusCount, 0); }
    assert.equal(row.dockCaption.text, row.trainCaption.text);
    assert.deepEqual(row.glbRequests, []); checkStill(row.train, 'train');
    assert(row.responses.some(response => response.url === row.train.url && response.sha256 === row.train.sha256));
  } else {
    assert.deepEqual(row.mock.unexpected, []); assert.deepEqual(row.fallbackGlbRequests, []);
    const maxHeight = row.project === 'phone' ? 160.1 : 220.1;
    assert(row.fallbackBox.height <= maxHeight); assert(row.liveBox.height <= maxHeight);
    assert(Number(row.metrics.tris) > 0); assert(Number(row.metrics.calls) > 0);
    if (row.metrics.tier === 'low') { assert(Number(row.metrics.tris) <= 60000); assert(Number(row.metrics.calls) <= 60); }
    assert.equal(row.assets.length, 4); assert.equal(new Set(row.assets.map(asset => asset.name)).size, 4);
    assert(row.assets.some(asset => asset.name === 'dock')); assert(row.assets.some(asset => asset.name === 'boat'));
    for (const asset of row.assets) { assert.equal(asset.sha256, sha(readFileSync(assetRoot + asset.file))); assert(row.responses.some(response => response.sha256 === asset.sha256)); }
  }
}
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const steps = guestOnly ? ['01-guest-dock-still', '02-guest-train-still'] : ['01-guest-dock-still', '02-guest-train-still', '03-lobby-dock-still', '04-lobby-dock-3d'];
assert.equal(entries.length, guestOnly ? 12 : 24); assert.equal(new Set(entries.map(row => row.file)).size, entries.length);
for (const project of Object.keys(sizes)) for (const locale of ['en', 'th']) for (const step of steps) {
  assert.equal(entries.filter(row => row.file === `${project}/${step}-${locale}.png`).length, 1);
}
const images = entries.map(row => {
  const path = resolve(dir, row.file); assert(!relative(dir, path).startsWith('..'));
  const bytes = readFileSync(path); assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[row.project]); assert.equal(row.fullPage, false);
  return { file: row.file, sha256: sha(bytes) };
});
let baseline;
if (guestOnly) {
  const baselineDir = resolve(baselineDirectory); assert.notEqual(baselineDir, dir);
  const originalBytes = readFileSync(join(baselineDir, 'verification.json')), original = JSON.parse(originalBytes);
  assert(original.passed); assert.equal(original.cases, 12); assert.equal(original.images.length, 24);
  assert.equal(original.head, '4785aaa1');
  assert.equal(original.builtIndexSha256, 'e78d7e10b7e5a982a54e68c4d763b203c604626b49603206d1bb2f7886771d45');
  const retainedImages = [];
  for (const project of Object.keys(sizes)) for (const locale of ['en', 'th']) for (const step of ['03-lobby-dock-still', '04-lobby-dock-3d']) {
    const file = `${project}/${step}-${locale}.png`, matches = original.images.filter(image => image.file === file);
    assert.equal(matches.length, 1); assert.equal(sha(readFileSync(join(baselineDir, file))), matches[0].sha256);
    retainedImages.push(matches[0]);
  }
  const retainedRecords = original.records.filter(row => row.kind === 'lobby'); assert.equal(retainedRecords.length, 6);
  for (const project of Object.keys(sizes)) for (const locale of ['en', 'th']) {
    const matches = retainedRecords.filter(row => row.project === project && row.locale === locale); assert.equal(matches.length, 1);
    checkStill(matches[0].dock, 'dock');
    for (const asset of matches[0].assets) assert.equal(asset.sha256, sha(readFileSync(assetRoot + asset.file)), 'Retained lobby asset changed: ' + asset.file);
  }
  baseline = { directory: baselineDir, verificationSha256: sha(originalBytes), head: original.head, builtIndexSha256: original.builtIndexSha256,
    images: retainedImages, records: retainedRecords, scope: 'Unchanged lobby only: 12 older frames, 6 mocked cases. These are not new-build captures. Original guest frames and author verdict remain preserved.' };
}
const card = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED', 'blocked', 'mocked']) assert(card.includes(text));
// Execute only after the shared GPU/browser slot is granted, just like capture.
const browser = await chromium.launch({ channel: 'msedge' }), cardChecks = [];
try {
  for (const [project, [width, height]] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport: { width, height } }); await page.setContent(card);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: join(dir, `accounts-${project}.png`), fullPage: true });
    cardChecks.push({ project, width, passed: true }); await page.close();
  }
} finally { await browser.close(); }
const index = join(dir, 'index.html');
writeFileSync(index, readFileSync(index, 'utf8').replace('<h1>', '<p><a href="verification.json">Build and evidence verification</a></p><h1>'));
for (const match of readFileSync(index, 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|#)/.test(match[1]) || match[1] === 'verification.json') continue;
  assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
}
const verification = { passed: true, head: records[0].head, builtIndexSha256, cases: records.length, images, cardChecks,
  captureSourceSha256: sha(readFileSync('tests/review/dock-fallback-r12.review.ts')),
  records: records.map(({ kind, project, locale, scope, dock, train, dockCaption, trainCaption, metrics, assets, fallbackGlbRequests, glbRequests }) => ({ kind, project, locale, scope, dock, train, dockCaption, trainCaption, metrics, assets, fallbackGlbRequests, glbRequests })),
  limits: ['Guest cases block every account API; student lobby cases mock all auth/profile/course requests. These are distinct evidence scopes.',
    'Fresh reduced-motion guest and lobby fallback cases request no GLB. Lobby then changes to no-preference to show the actual compact WebGL scene.',
    'Live lobby is paused for still inspection; no motion/FPS, physical-device or hosted acceptance.',
    'Authentication, adult roles, persistence/RLS and all-world completion remain UNVERIFIED.'] };
if (guestOnly) {
  verification.scope = 'Guest EN/TH desktop/tablet/phone confirmation only'; verification.baseline = baseline;
  verification.limits[0] = 'Six new guest cases block account APIs. Six unchanged mocked lobby cases are retained in the separately pinned older pack.';
  verification.limits[1] = 'Only the 12 guest stills are new-build evidence; no GLB requests. The 12 lobby frames retain source 4785aaa1 and its original build hash.';
}
writeFileSync(join(dir, 'verification.json'), JSON.stringify(verification, null, 2));
console.log(JSON.stringify({ passed: true, cases: records.length, images: images.length, builtIndexSha256 }));
