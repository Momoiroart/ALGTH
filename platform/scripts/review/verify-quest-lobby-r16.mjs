import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
assert.equal(process.argv.length,3,'Usage: node scripts/review/verify-quest-lobby-r16.mjs <pack>');
const dir=resolve(process.argv[2]),read=path=>JSON.parse(readFileSync(path,'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sizes={desktop:[1440,900],tablet:[834,1112],phone:[390,844]};
const builtIndexSha256=sha(readFileSync('apps/web/dist/index.html'));
const records=Object.keys(sizes).flatMap(project=>['en','th'].map(locale=>read(join(dir,project,`verification-lobby-${locale}.json`))));
for(const row of records){
 assert(row.passed);assert(row.head);assert.equal(row.head,records[0].head);
 assert.equal(row.servedIndexSha256,builtIndexSha256);assert.equal(row.builtIndexSha256,builtIndexSha256);
 assert(['127.0.0.1','localhost','[::1]'].includes(new URL(row.base).hostname));
 assert.deepEqual(row.errors,[]);assert.deepEqual(row.mock.unexpected,[]);assert.deepEqual(row.fallbackGlbRequests,[]);
 assert(Number(row.metrics.tris)>0);assert(Number(row.metrics.calls)>0);assert.equal(row.assets.length,4);
 for(const asset of row.assets){assert.equal(asset.sha256,sha(readFileSync('apps/web/src/features/auth/journey/assets/'+asset.file)));assert(row.responses.some(response=>response.sha256===asset.sha256));}
 assert.equal(row.quest.links.length,2);assert.equal(row.quest.images.length,2);assert.notEqual(row.quest.images[0].sha256,row.quest.images[1].sha256);assert(row.quest.keyboardEntered);
 assert.deepEqual(row.quest.images.map(image=>image.name).sort(),['course-luau','course-posn']);
 for(const image of row.quest.images)assert.equal(image.sha256,sha(readFileSync('apps/web/src/features/auth/journey/assets/quest-r16/'+image.name+'.webp')));
 for(const link of row.quest.links){const url=new URL(link.href);assert.equal(url.pathname,'/learn/courses');assert(url.searchParams.get('course'));}
}
const entries=readFileSync(join(dir,'manifest.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
assert.equal(entries.length,24);assert.equal(new Set(entries.map(row=>row.file)).size,24);
for(const project of Object.keys(sizes))for(const locale of ['en','th'])for(const step of ['01-lobby-dock-still','02-lobby-dock-3d','03a-quest-notice','03b-quest-notice'])assert.equal(entries.filter(row=>row.file===`${project}/${step}-${locale}.png`).length,1);
const images=entries.map(row=>{const path=resolve(dir,row.file);assert(!relative(dir,path).startsWith('..'));const bytes=readFileSync(path);assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],sizes[row.project]);assert.equal(row.fullPage,false);return {file:row.file,sha256:sha(bytes)};});
const card = readFileSync(join(dir, 'accounts.html'), 'utf8');
for (const text of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026', 'UNVERIFIED', 'Live local preview', 'browser-mocked']) assert(card.includes(text));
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
const verification = { passed:true, head:records[0].head, builtIndexSha256, cases:records.length, images, cardChecks,
  captureSourceSha256:sha(readFileSync('tests/review/quest-lobby-r16.review.ts')), records,
  limits:['All backend/auth traffic browser-mocked. Actual authentication, adult routes, persistence/RLS, hosted and physical devices UNVERIFIED.',
    'Reduced-motion lobby requests no GLB, then switches to actual WebGL; pause is checked. Still frames do not certify motion smoothness or FPS.',
    'Quest board checks both course pictures and links and keyboard entry; no lesson completion is performed.'] };
writeFileSync(join(dir,'verification.json'),JSON.stringify(verification,null,2));
console.log(JSON.stringify({passed:true,cases:records.length,images:images.length,builtIndexSha256}));
