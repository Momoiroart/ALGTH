// File/build evidence only. Browser behavior is established by the numbered review spec.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const dir = resolve(process.argv[2]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const verification = read(join(dir, 'verification.json'));
const expected = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844], 'user-2048': [2048, 1152] };
assert.equal(verification.records.length, 7);
const records = verification.records.map(file => read(join(dir, file)));
const builtHash = sha(readFileSync('apps/web/dist/index.html'));
for (const record of records) {
  assert.equal(record.passed, true, `${record.project}/${record.locale}`);
  assert.deepEqual(record.errors, []);
  assert.equal(record.servedIndexSha256, builtHash);
  assert.equal(record.builtIndexSha256, builtHash);
}
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const seen = new Set();
const images = entries.map(entry => {
  assert(!seen.has(entry.file), `duplicate ${entry.file}`); seen.add(entry.file);
  const file = resolve(dir, entry.file);
  assert(!relative(dir, file).startsWith('..'), 'image escapes review pack');
  const bytes = readFileSync(file);
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  const dimensions = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  assert.deepEqual(dimensions, expected[entry.project], entry.file);
  assert(entry.check.includes('mocked'), 'evidence must disclose synthetic browser data');
  return { file: entry.file, dimensions, sha256: sha(bytes) };
});
assert.equal(images.length, 119);
const index = readFileSync(join(dir, 'index.html'), 'utf8');
for (const match of index.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|#)/.test(match[1])) continue;
  assert(existsSync(resolve(dir, decodeURI(match[1]))), `broken link ${match[1]}`);
}
const accounts = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const id of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED']) assert(accounts.includes(id));
writeFileSync(join(dir, 'artifact-verification.json'), JSON.stringify({
  passed: true, builtIndexSha256: builtHash, source: records[0].head,
  captureSourceSha256: sha(readFileSync('tests/review/story-learning-r12.review.ts')),
  records: verification.records, imageCount: images.length, images,
  limits: verification.limits,
}, null, 2));
console.log(JSON.stringify({ passed: true, cases: records.length, images: images.length, builtIndexSha256: builtHash }));
