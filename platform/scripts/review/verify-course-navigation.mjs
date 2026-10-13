import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [dir,head] = process.argv.slice(2);
if (!dir || !head) throw new Error('Usage: node scripts/review/verify-course-navigation.mjs <pack> <head>');
const rows=readFileSync(join(dir,'manifest.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
if(rows.length!==24 || new Set(rows.map(r=>r.file)).size!==24) throw new Error('Expected 24 unique captures');
for(const r of rows){
  const b=readFileSync(join(dir,r.file)), size={desktop:[1440,900],tablet:[834,1112],phone:[390,844]}[r.project];
  if(b.readUInt32BE(16)!==size[0]||b.readUInt32BE(20)!==size[1]) throw new Error('Wrong viewport: '+r.file);
  if(!readFileSync(join(dir,'index.html'),'utf8').includes(r.file)) throw new Error('Unlinked capture: '+r.file);
}
for(const device of ['desktop','tablet','phone']) for(const locale of ['en','th']){
  const r=JSON.parse(readFileSync(join(dir,`result-${device}-${locale}.json`),'utf8'));
  if(r.errors.length||!r.pan||!r.rotation||!r.reset||!r.arrival) throw new Error('Incomplete navigation checks');
  if(r.head!==head || (device!=='desktop' && !r.emulatedTouchScroll)) throw new Error('Wrong source or missing emulated touch scroll');
}
const roles=[['Student / Sign in now','demo.student.ready','Lessons: Move/Rotate, drag, arrows, Reset, mark and sail. Student APIs mocked in evidence.'],['Parent, teacher or admin','demo.parent.a@example.test','Family: unverified.'],['Parent, teacher or admin','demo.teacher.a@example.test','Teaching studio: unverified.'],['Parent, teacher or admin','demo.admin.a@example.test','Operations: unverified.']];
writeFileSync(join(dir,'accounts.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Course navigation test accounts</title><style>body{font:17px/1.6 system-ui;max-width:760px;padding:20px;margin:auto;overflow-wrap:anywhere}article{margin:24px 0}</style><h1>Course navigation</h1><a href="index.html">Numbered screenshots</a><p><a href="http://127.0.0.1:5231/login?look=cel">Local preview</a></p><p>All accounts are LOCAL SYNTHETIC. Actual authentication, adult flows, physical touch devices, database and hosted behavior are unverified. Browser evidence uses mocked student APIs.</p>${roles.map(([choice,user,what])=>`<article><h2>${choice}</h2><p>${user}<br>Password: LocalDemo!2026</p><p>${what}</p></article>`).join('')}</html>`);
writeFileSync(join(dir,'verification.json'),JSON.stringify({head,captures:rows.length,viewportAndLinks:true,tests:6,emulatedTouchScroll:true,buildIndexSha256:createHash('sha256').update(readFileSync('apps/web/dist/index.html')).digest('hex'),scope:'Synthetic mocked student. Mouse and CDP touch in emulated viewports; no physical touch, auth, adult, database, hosted or Relief acceptance.'},null,2));
console.log('24 image dimensions/links and 6 result records verified; account card written.');
