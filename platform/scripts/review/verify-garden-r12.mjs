import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from '@playwright/test';

const dir = resolve(process.argv[2]);
const read = file => JSON.parse(readFileSync(join(dir, file), 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const cases = Object.keys(sizes).flatMap(project => ['en', 'th'].flatMap(locale => ['motion', 'window'].map(kind => {
  const row = read(`${project}/${kind}-${locale}.json`);
  assert(row.passed, `${project}/${kind}/${locale}`);
  assert.deepEqual(row.errors, []); assert.deepEqual(row.mock.unexpected, []);
  assert.equal(row.servedIndexSha256, builtIndexSha256);
  if (kind === 'window') {
    assert.equal(row.builtIndexSha256, builtIndexSha256);
    assert.deepEqual(row.rows.map(state => state.row), [16, 17, 32, 33, 89, 1]);
    for (const state of row.rows) {
      assert.equal(Number(state.gardenWindow), Math.floor((state.row - 1) / 16) * 16);
      assert(Number(state.tris) <= (state.tier === 'low' ? 60000 : 120000));
      assert(Number(state.calls) <= (state.tier === 'low' ? 60 : 90));
    }
  } else { assert(row.plantDurationMs >= 2200); assert.equal(row.finalClip, 'idle'); }
  return { kind, ...row };
})));
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(entries.length, 66); assert.equal(new Set(entries.map(row => row.file)).size, 66);
const images = entries.map(row => {
  const bytes = readFileSync(join(dir, row.file));
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[row.project]);
  return { file: row.file, sha256: sha(bytes) };
});
const card = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED', 'http://127.0.0.1:5231']) assert(card.includes(text));
const browser = await chromium.launch({ channel: 'msedge' });
const cardChecks = [];
try {
  for (const [project, [width, height]] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport: { width, height } }); await page.setContent(card);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: join(dir, `accounts-${project}.png`), fullPage: true });
    cardChecks.push({ project, passed: true }); await page.close();
  }
} finally { await browser.close(); }
for (const document of ['index.html', 'accounts.html', 'motion.html']) {
  for (const match of readFileSync(join(dir, document), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (!/^(https?:|#)/.test(match[1])) assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
  }
}
const videos = cases.filter(row => row.kind === 'motion').map(row => {
  const file = `${row.project}/motion-${row.locale}.webm`, bytes = readFileSync(join(dir, file));
  assert(bytes.length > 1000); return { file, bytes: bytes.length, sha256: sha(bytes) };
});
writeFileSync(join(dir, 'verification.json'), JSON.stringify({ passed: true, head: cases[0].head,
  url: 'http://127.0.0.1:5231/login', builtIndexSha256, cases, images, videos, cardChecks,
  limits: ['Browser-mocked synthetic worksheets and student account; actual authentication, other roles, persistence, RLS, physical devices and hosted behavior UNVERIFIED.',
    'The late-row fixture is deliberately incorrect learner input, not lesson answers or a progress award.',
    'This qualifies one authored Garden lesson environment, not all requested worlds or evolved 3D characters.'] }, null, 2));
console.log(JSON.stringify({ passed: true, cases: cases.length, images: images.length, builtIndexSha256 }));
