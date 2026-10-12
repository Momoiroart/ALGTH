import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

assert(process.argv[2], 'Review directory required');
const dir = resolve(process.argv[2]), read = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const assetRoot = 'apps/web/src/features/auth/journey/assets/';
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const records = Object.keys(sizes).flatMap(project => ['en', 'th'].flatMap(locale => ['guest', 'lobby'].map(kind => ({ kind, ...read(join(dir, project, `verification-${kind}-${locale}.json`)) }))));
function checkStill(still, expected) {
  assert.equal(still.file, `island-world-r12/${expected}.webp`);
  assert.equal(still.sha256, sha(readFileSync(assetRoot + still.file)));
  const manifest = read(assetRoot + `island-world-r12/${expected}-still.json`);
  assert.equal(still.sha256, manifest.sha256); assert.deepEqual(still.size, manifest.size);
}
for (const row of records) {
  assert(row.passed, `${row.kind}/${row.project}/${row.locale}`); assert.deepEqual(row.errors, []);
  assert.equal(row.servedIndexSha256, builtIndexSha256); assert.equal(row.builtIndexSha256, builtIndexSha256);
  checkStill(row.dock, 'dock');
  assert(row.responses.some(response => response.url === row.dock.url && response.sha256 === row.dock.sha256));
  if (row.kind === 'guest') {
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
assert.equal(entries.length, 24); assert.equal(new Set(entries.map(row => row.file)).size, 24);
for (const project of Object.keys(sizes)) for (const locale of ['en', 'th']) for (const step of ['01-guest-dock-still', '02-guest-train-still', '03-lobby-dock-still', '04-lobby-dock-3d']) {
  assert.equal(entries.filter(row => row.file === `${project}/${step}-${locale}.png`).length, 1);
}
const images = entries.map(row => {
  const path = resolve(dir, row.file); assert(!relative(dir, path).startsWith('..'));
  const bytes = readFileSync(path); assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[row.project]); assert.equal(row.fullPage, false);
  return { file: row.file, sha256: sha(bytes) };
});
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
  records: records.map(({ kind, project, locale, scope, dock, train, metrics, assets, fallbackGlbRequests, glbRequests }) => ({ kind, project, locale, scope, dock, train, metrics, assets, fallbackGlbRequests, glbRequests })),
  limits: ['Guest cases block every account API; student lobby cases mock all auth/profile/course requests. These are distinct evidence scopes.',
    'Fresh reduced-motion guest and lobby fallback cases request no GLB. Lobby then changes to no-preference to show the actual compact WebGL scene.',
    'Live lobby is paused for still inspection; no motion/FPS, physical-device or hosted acceptance.',
    'Authentication, adult roles, persistence/RLS and all-world completion remain UNVERIFIED.'] };
writeFileSync(join(dir, 'verification.json'), JSON.stringify(verification, null, 2));
console.log(JSON.stringify({ passed: true, cases: records.length, images: images.length, builtIndexSha256 }));
