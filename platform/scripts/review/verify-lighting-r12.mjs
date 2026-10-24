import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

const dir = resolve(process.argv[2]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const buildLabel = process.argv[3];
assert(buildLabel, 'Provide the verified base-build source description, not only the unchanged guest chunk head.');
const records = ['desktop', 'phone'].flatMap(project => ['en', 'th'].flatMap(locale => ['a-fill22', 'b-fill11'].map(variant => {
  const file = join(dir, project, `lighting-${variant}-${locale}.json`), row = JSON.parse(readFileSync(file, 'utf8'));
  assert(row.passed); assert.deepEqual(row.errors, []); assert.equal(row.metrics.length, 6);
  assert.equal(row.builtIndexSha, row.servedIndexSha); assert(row.patched.length > 0);
  assert.equal(row.key, 2.4);
  for (const change of row.patched) assert.equal(change.originalSha === change.responseSha, row.fill === 2.2);
  // Correct the early capture label: 7e5099ef identified the guest chunk, not the later combined dist.
  if (row.sourceHead) { row.originalSourceHeadLabelAtCapture = row.sourceHead; delete row.sourceHead; }
  row.sourceBuildLabel = buildLabel; row.guestSceneReferenceHead = '7e5099ef';
  writeFileSync(file, JSON.stringify(row, null, 2)); return row;
})));
assert.equal(new Set(records.map(row => row.servedIndexSha)).size, 1);
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(entries.length, 48); assert.equal(new Set(entries.map(row => row.file)).size, 48);
const images = entries.map(row => {
  const bytes = readFileSync(join(dir, row.file));
  const size = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  assert.deepEqual(size, row.project === 'desktop' ? [1440, 900] : [390, 844]);
  return { file: row.file, size, sha256: sha(bytes) };
});
const html = readFileSync(join(dir, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (!/^(https?:|#)/.test(match[1])) assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
}
const accounts = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const required of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'http://127.0.0.1:5231/login']) assert(accounts.includes(required));
const phone = records.filter(row => row.project === 'phone').flatMap(row => row.metrics);
assert(phone.every(row => row.tier === 'low' && Number(row.triangles) <= 60000 && Number(row.drawCalls) <= 60));
const pairedMetricsUnchanged = ['desktop', 'phone'].every(project => ['en', 'th'].every(locale => {
  const pair = records.filter(row => row.project === project && row.locale === locale);
  return pair[0].metrics.every((row, index) => row.triangles === pair[1].metrics[index].triangles && row.drawCalls === pair[1].metrics[index].drawCalls);
}));
assert(pairedMetricsUnchanged);
writeFileSync(join(dir, 'verification.json'), JSON.stringify({
  scope: records[0].scope, sourceBuildLabel: buildLabel, guestSceneReferenceHead: '7e5099ef',
  url: 'http://127.0.0.1:5231/login', cases: records.length, images, records, pairedMetricsUnchanged,
  lowMaximum: { triangles: Math.max(...phone.map(row => Number(row.triangles))), calls: Math.max(...phone.map(row => Number(row.drawCalls))) },
  decision: { retain: 2.2, reject: 1.1, key: 2.4, sourceChanged: false,
    reason: 'Lower fill adds foliage/wood depth but reduces Tao face/cap and Tumtum shaded-face readability. Retain the brighter cast; address static contact shading separately.' },
  limits: ['B is browser-response substitution, never shipped.', 'Texture assets and geometry unchanged; no new texture allocation or postprocess. GPU residency was not remeasured.',
    'Traveller visible only at small scale in desktop meadow/train/beacon captures; phone settled-stop framing does not certify traveller face readability.',
    'All backend APIs blocked. Auth/roles/persistence/physical/hosted unverified. Account-card content verified; no new visual card render.'],
}, null, 2));
console.log(JSON.stringify({ passed: true, cases: records.length, images: images.length, pairedMetricsUnchanged }));
