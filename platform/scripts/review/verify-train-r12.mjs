import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const dir = resolve(process.argv[2]), read = p => JSON.parse(readFileSync(p, 'utf8'));
const sha = b => createHash('sha256').update(b).digest('hex');
const indexSha256 = sha(readFileSync('apps/web/dist/index.html'));
const environmentSha256 = sha(readFileSync('courses/posn/src/components/scenes/island-assets/train-environment-r12.glb'));
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const records = Object.keys(sizes).flatMap(project => ['en', 'th'].map(locale => read(join(dir, project, `verification-${locale}.json`))));
for (const row of records) {
  assert(row.passed, `${row.project}/${row.locale}`); assert.deepEqual(row.errors, []); assert.deepEqual(row.mock.unexpected, []);
  assert.equal(row.servedIndexSha256, indexSha256); assert.equal(row.builtIndexSha256, indexSha256);
  assert.equal(row.environmentSha256, environmentSha256); assert(row.responses.some(asset => asset.sha256 === environmentSha256));
  for(const key of ['stationClearance','scanClearance','departureClearance','arrivalClearance']) {
    const geometry=row[key];assert(geometry.canvas.height>=(geometry.pinned?166:149));
    for(const tag of geometry.tags){assert(tag.width>=44&&tag.height>=44);assert(tag.bottom<=geometry.canvas.top-7);}
    for(const bubble of geometry.bubbles)assert(bubble.bottom<=geometry.canvas.top-7);
  }
  const typing=row.typingClearance;assert(typing.height>=44);assert(typing.top>=typing.safeTop-1);assert(typing.bottom<=typing.safeBottom+1);
  assert(row.departureObserved); assert.equal(row.departurePresentation.rendererCount, 1); assert.equal(row.finalMetrics.crates, ',,,'); assert.equal(row.finalMetrics.pull, '0');
}
const entries = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(entries.length, 36); assert.equal(new Set(entries.map(row => row.file)).size, 36);
const images = entries.map(row => {
  const b = readFileSync(join(dir, row.file)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], sizes[row.project]);
  return { file: row.file, sha256: sha(b) };
});
const videos = records.map(row => { const file = `${row.project}/walkthrough-${row.locale}.webm`; const bytes = readFileSync(join(dir, file)).length; assert(bytes > 1000); return { file, bytes }; });
const accounts = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED']) assert(accounts.includes(text));
writeFileSync(join(dir, 'motion.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Train action</title><style>body{font:16px/1.6 system-ui;margin:auto;padding:20px;max-width:1000px}video{max-width:100%;max-height:80vh}</style><h1>Authored Train action</h1><p><a href="index.html">Numbered pictures</a> / <a href="accounts.html">Accounts and limits</a></p><p>Scan, correction and repaired-value frames deliberately pause browser time. Final n/sum entry and departure run in normal time; inspect the train passing the fixed inspector and returning without old cargo. All backend calls mocked.</p>${videos.map(row => `<h2>${row.file}</h2><video controls preload="metadata" src="${row.file}"></video>`).join('')}`);
const index = join(dir, 'index.html'); writeFileSync(index, readFileSync(index, 'utf8').replace('<h1>', '<p><a href="motion.html">Action videos</a> / <a href="verification.json">Evidence verification</a></p><h1>'));
for (const match of readFileSync(index, 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|#)/.test(match[1]) || match[1] === 'verification.json') continue; assert(existsSync(resolve(dir, decodeURI(match[1]))), match[1]);
}
const out = { passed: true, head: records[0].head, builtIndexSha256: indexSha256, environmentSha256, cases: 6, images, videos,
  captureSourceSha256: sha(readFileSync('tests/review/train-world-r12.review.ts')),
  metrics: records.map(({ project, locale, initialMetrics, finalMetrics, stationClearance, departureClearance, typingClearance }) => ({ project, locale, initialMetrics, finalMetrics, stationClearance, departureClearance, typingClearance })),
  limits: ['All backend calls mocked; real authentication, adult roles, persistence/RLS, physical and hosted behavior unverified.', 'Scan/correction pictures use paused time; departure alone runs in normal time.', 'This qualifies the captured Train candidate, not all-world completion.'] };
writeFileSync(join(dir, 'verification.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ passed: true, cases: 6, images: images.length, builtIndexSha256: indexSha256 }));
