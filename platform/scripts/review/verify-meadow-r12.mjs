import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const dir = resolve(process.argv[2]), read = p => JSON.parse(readFileSync(p, 'utf8'));
const sha = b => createHash('sha256').update(b).digest('hex');
const indexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const records = Object.keys(sizes).flatMap(project => ['en', 'th'].map(locale => read(join(dir, project, `verification-${locale}.json`))));
for (const row of records) {
  assert(row.passed, `${row.project}/${row.locale}`); assert.deepEqual(row.errors, []); assert.deepEqual(row.mock.unexpected, []);
  assert.equal(row.servedIndexSha256, indexSha256); assert.equal(row.builtIndexSha256, indexSha256);
  assert(row.openStoryInputClearance.height >= 44);
  assert(row.openStoryInputClearance.top >= row.openStoryInputClearance.visibleTop - 1);
  assert(row.openStoryInputClearance.bottom <= row.openStoryInputClearance.visibleBottom + 1);
  assert(['intentional narrow-screen flat fallback', 'authored 3D'].includes(row.meadowPresentation));
  if (row.project !== 'tablet') assert.equal(row.meadowPresentation, row.project === 'phone' ? 'intentional narrow-screen flat fallback' : 'authored 3D');
}
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(entries.length, 42); assert.equal(new Set(entries.map(row => row.file)).size, 42);
const images = entries.map(row => {
  const b = readFileSync(join(dir, row.file)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], sizes[row.project]);
  return { file: row.file, sha256: sha(b) };
});
for (const match of readFileSync(join(dir, 'index.html'), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|#)/.test(match[1])) continue; assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
}
const accounts = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED']) assert(accounts.includes(text));
const out = { passed: true, head: records[0].head, builtIndexSha256: indexSha256, cases: 6, images,
  captureSourceSha256: sha(readFileSync('tests/review/meadow-world-r12.review.ts')),
  records: records.map(({ project, locale, meadowPresentation, meadowMetrics, loaded }) => ({ project, locale, meadowPresentation, meadowMetrics, loaded })),
  limits: ['All backend calls mocked; real authentication, all-role data, persistence/RLS, physical and hosted behavior unverified.', 'Act/react pictures use explicitly paused browser time; no motion-smoothness claim.', 'Phone Meadow intentionally retains its existing flat fallback. This is not completion of every authored world.'] };
writeFileSync(join(dir, 'verification.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ passed: true, cases: 6, images: images.length, builtIndexSha256: indexSha256 }));
