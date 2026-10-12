import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const dir=resolve(process.argv[2]);const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const builtIndexSha256=sha(readFileSync('apps/web/dist/index.html'));
const records=['desktop','tablet','phone'].flatMap(project=>['en','th'].map(locale=>read(join(dir,project,`verification-${locale}.json`))));
for(const row of records){assert(row.passed);assert.deepEqual(row.errors,[]);assert.equal(row.servedIndexSha256,builtIndexSha256);assert.equal(row.builtIndexSha256,builtIndexSha256);}
assert(read(join(dir,'failure-check.json')).passed);
const sizes={desktop:[1440,900],tablet:[834,1112],phone:[390,844]};
const entries=readFileSync(join(dir,'manifest.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const hasMeadow=records.every(row=>row.meadow),hasTrain=records.every(row=>row.train),hasFog=records.every(row=>row.fog),hasBeacon=records.every(row=>row.beacon);assert.equal(entries.length,hasBeacon?92:hasFog?80:hasTrain?68:hasMeadow?50:32);
if(hasBeacon){
 assert(hasFog&&hasTrain&&hasMeadow);
 for(const row of records){
  for(const state of [row.beacon,row.beaconReturn]){assert.equal(state.activeStop,'5');assert.equal(state.stopStatus,'ready');assert.equal(state.journeyRender,'webgl2');}
  assert.equal(row.beaconNavigation.previousStop,'4');assert.equal(row.beaconNavigation.returnedStop,'5');assert.equal(row.beaconNavigation.captionSignInOpened,true);assert.equal(row.beaconNavigation.nextDisabled,true);assert.equal(row.beaconNavigation.metBefore,row.beaconNavigation.metAfter);
  for(const step of ['16-beacon','17-beacon-return'])assert.equal(entries.filter(entry=>entry.file===`${row.project}/${step}-${row.locale}.png`).length,1);
  assert.equal(row.assets.filter(asset=>asset.name==='beacon').length,1);
 }
}
if(hasTrain)for(const row of records){assert.equal(row.assets.length,hasBeacon?16:15);assert.equal(new Set(row.assets.map(asset=>asset.name)).size,row.assets.length);for(const asset of row.assets){assert.equal(asset.sha256,sha(readFileSync('apps/web/src/features/auth/journey/assets/'+asset.file)));assert(row.responses.some(response=>response.sha256===asset.sha256));}}const images=entries.map(row=>{const b=readFileSync(join(dir,row.file));assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],sizes[row.project]);return {file:row.file,sha256:sha(b)};});
const videos=records.map(row=>{const file=`${row.project}/walkthrough-${row.locale}.webm`;const b=readFileSync(join(dir,file));assert(b.length>1000);return {file,bytes:b.length};});
const card=readFileSync(join(dir,'accounts.html'),'utf8');for(const word of ['demo.student.ready','demo.parent.a@example.test','demo.teacher.a@example.test','demo.admin.a@example.test','LocalDemo!2026','UNVERIFIED'])assert(card.includes(word));
const browser=await chromium.launch({channel:'msedge'});const cardChecks=[];
try{for(const [project,[width,height]]of Object.entries(sizes)){const page=await browser.newPage({viewport:{width,height}});await page.setContent(card);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:join(dir,`accounts-${project}.png`),fullPage:true});cardChecks.push({project,width,passed:true});await page.close();}}finally{await browser.close();}
writeFileSync(join(dir,'motion.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Garden and loading videos</title><style>body{font:16px/1.6 system-ui;margin:auto;padding:20px;max-width:1000px}video{max-width:100%;max-height:80vh}</style><h1>Actual guest garden and staged loading</h1><p><a href="index.html">Numbered pictures</a> / <a href="accounts.html">Accounts and limits</a></p><p>Normal browser time. Inspect planting, recovery, response, return to rest, later island visits, Beacon arrival/sign-in/backward-return when included, and garden return. Inspect lighthouse/arrival-light visibility in the numbered frames; readiness alone does not establish framing. Capture navigation is visible. Account APIs blocked; these videos do not establish physical-device performance.</p>${videos.map(row=>`<h2>${row.file}</h2><video controls preload="metadata" src="${row.file}"></video>`).join('')}</html>`);
const index=join(dir,'index.html');writeFileSync(index,readFileSync(index,'utf8').replace('<h1>', '<p><a href="motion.html">Real-time videos</a> / <a href="verification.json">Build and evidence verification</a></p><h1>'));
for(const match of readFileSync(index,'utf8').matchAll(/(?:href|src)="([^"]+)"/g)){if(/^(https?:|#)/.test(match[1])||match[1]==='verification.json')continue;assert(existsSync(resolve(dir,decodeURI(match[1]))),match[1]);}
const verification={passed:true,head:records[0].head,builtIndexSha256,cases:records.length+1,images,videos,cardChecks,train:records.filter(row=>row.train).map(row=>({project:row.project,locale:row.locale,...row.train})),assets:records[0].assets,meadow:records.filter(row=>row.meadow).map(row=>({project:row.project,locale:row.locale,...row.meadow})),garden:records.map(row=>({project:row.project,locale:row.locale,...row.garden})),sourceCaptureSha256:sha(readFileSync('tests/review/journey-staging-r12.review.ts')),limits:['Actual guest scene only; account API calls blocked.','Six bilingual device-emulation tours and one simulated503/retry/rapid-navigation case.','Auth, role data, persistence, RLS, physical and hosted flows UNVERIFIED.','This qualifies only the captured authored environments, not completion of all 3D worlds or evolved character models.']};
verification.beacon=records.filter(row=>row.beacon).map(row=>({project:row.project,locale:row.locale,arrival:row.beacon,returned:row.beaconReturn,navigation:row.beaconNavigation}));
writeFileSync(join(dir,'verification.json'),JSON.stringify(verification,null,2));console.log(JSON.stringify({passed:true,cases:verification.cases,images:images.length,builtIndexSha256}));
