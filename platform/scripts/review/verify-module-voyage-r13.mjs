import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

assert.equal(process.argv.length, 3, 'Usage: node scripts/review/verify-module-voyage-r13.mjs <pack>');
const dir = resolve(process.argv[2]), read = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const garden = 'e1310000-0000-4000-8000-000000000005', course = 'd1000000-0000-4000-8000-000000000003';
const builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const records = Object.keys(sizes).flatMap(project => ['en', 'th'].flatMap(locale => ['native', 'fallback'].map(mode => ({mode, ...read(join(dir, project, `verification-${mode}-${locale}.json`))}))));
for (const row of records) {
  assert(row.passed); assert(row.head); assert.equal(row.head, records[0].head);
  assert.equal(row.servedIndexSha256, builtIndexSha256); assert.equal(row.builtIndexSha256, builtIndexSha256);
  assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(row.base).hostname));
  assert.deepEqual(row.errors, []); assert.deepEqual(row.mock.unexpected, []);
  assert.equal(row.overview.choices.length, 3); assert.equal(row.introduction.module, garden); assert.equal(row.introduction.arrived, 'true'); assert(row.introduction.text.length > 0);
  if (row.mode === 'native') { assert(row.cameraControls.movedAnchors); assert(row.cameraControls.reset); assert(row.liveStory.ready); assert.equal(row.liveStory.guide, 'tumtum mok'); }
  assert.equal(row.lessonJourney.count, 20); assert.equal(row.lessonJourney.titles.length, 20);
  const href = new URL(row.lessonJourney.href); assert.equal(href.pathname, '/learn/courses'); assert.equal(href.searchParams.get('unit'), garden); assert.equal(href.searchParams.get('course'), course);
  assert(row.lessonJourney.lessonUrls.length > 0);
  if (row.mode === 'fallback') { assert.equal(row.fallback, true); assert.equal(row.overview.canvasCount, 0); assert.deepEqual(row.glbRequests, []); }
  else {
    assert.equal(row.fallback, false); assert.equal(row.overview.canvasCount, 1); assert.equal(row.returned, true); assert.equal(row.previewBack, true);
    assert(row.livingOverview.ticking && row.livingOverview.pauseFreezes && row.livingOverview.resumes);
    assert(['low', 'medium', 'high'].includes(row.livingOverview.tier));
    if (row.livingOverview.tier !== 'low') assert.deepEqual(row.livingOverview.guides, ['mok', 'tao', 'tumtum', 'wun']);
    assert.equal(row.gardenCanvas.view, 'island'); assert.equal(row.gardenCanvas.settled, 'true'); assert.equal(row.gardenCanvas.guide, 'tumtum mok');
    assert.deepEqual(row.assets.map(asset => asset.name).sort(), ['boat', 'garden', 'meadow', 'mok', 'tao', 'train', 'tumtum', 'wun']);
    for (const asset of row.assets) {
      assert.equal(asset.sha256, sha(readFileSync('apps/web/src/features/auth/journey/assets/' + asset.file)));
      assert(row.responses.some(response => response.sha256 === asset.sha256), asset.file);
    }
  }
}
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const steps = ['01-overview', '01b-living-overview', '02-garden-arrival', '02b-garden-introduction', '03a-living-introduction', '03-lesson-journey', '04-return-overview', '05-reduced-overview'];
assert.equal(entries.length, 48); assert.equal(new Set(entries.map(row => row.file)).size, 48);
for (const project of Object.keys(sizes)) for (const locale of ['en', 'th']) for (const step of steps) assert.equal(entries.filter(row => row.file === `${project}/${step}-${locale}.png`).length, 1);
const images = entries.map(row => {
  const path = resolve(dir, row.file); assert(!relative(dir, path).startsWith('..'));
  const bytes = readFileSync(path); assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[row.project]); assert.equal(row.fullPage, false);
  return { file: row.file, sha256: sha(bytes) };
});
const card = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED', 'Direct module overview', 'browser-mocked']) assert(card.includes(text));
// Root runs this only in its browser/GPU slot; preparation uses node --check.
const browser = await chromium.launch({channel: 'msedge'}), cardChecks = [];
try {
  for (const [project, [width, height]] of Object.entries(sizes)) {
    const page = await browser.newPage({viewport: {width, height}}); await page.setContent(card);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({path: join(dir, `accounts-${project}.png`), fullPage: true});
    cardChecks.push({project, width, passed: true}); await page.close();
  }
} finally { await browser.close(); }
const index = join(dir, 'index.html');
writeFileSync(index, readFileSync(index, 'utf8').replace('<h1>', '<p><a href="verification.json">Build and evidence verification</a> / <a href="accounts.html">Accounts and direct review link</a></p><h1>'));
for (const match of readFileSync(index, 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|#)/.test(match[1]) || match[1] === 'verification.json') continue;
  assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
}
const verification = { passed: true, head: records[0].head, builtIndexSha256, cases: records.length, images, cardChecks,
  captureSourceSha256: sha(readFileSync('tests/review/module-voyage-r13.review.ts')), records,
  limits: ['All backend traffic including login and learning data is browser-mocked; no real account or data acceptance.',
    'Requested POSN module preview only: three native islands, Garden arrival/introduction, unchanged20-stop LessonJourney, return and reduced-motion fallback.',
    'Settled-camera assertions and stills do not prove animation smoothness, physical-device performance, frame budgets or accessibility beyond the exercised controls.',
    'No earned-form, all-world completion, adult-flow, persistence/RLS or hosted acceptance. Visual author review still required.'] };
writeFileSync(join(dir, 'verification.json'), JSON.stringify(verification, null, 2));
console.log(JSON.stringify({passed: true, cases: records.length, images: images.length, builtIndexSha256}));
