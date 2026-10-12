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
  for (const name of ['world-r12','hardhat-r12','explorer']) {
    const file = `courses/luau/src/components/assets/${name}.glb`;
    const expected = sha(readFileSync(file));
    assert(row.assets.some(asset => asset.sha256 === expected), `${row.project}/${row.locale}: exact served ${name}`);
  }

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
  captureSourceSha256: sha(readFileSync('tests/review/luau-world-r12.review.ts')),
  records: records.map(({ project, locale, assets, hardhat, upgrades }) => ({ project, locale, assets, hardhat, upgrades })),
  limits: ['All backend calls mocked; actual auth, adult flows, persistence/RLS, physical and hosted unverified.', '400 XP upgrade fixture is synthetic; no progression award.', 'Screenshots and normal-clock videos need author visual inspection; no motion quality acceptance from assertions alone.', 'Gate properties verified, not free-roam collision.'] };
writeFileSync(join(dir, 'verification.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ passed: true, cases: 6, images: images.length, builtIndexSha256: indexSha256 }));
