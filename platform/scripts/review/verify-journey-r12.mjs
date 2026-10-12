import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
// A camera-only phone correction keeps the original full deck immutable. This
// explicit mode links its unaffected desktop/tablet evidence to its own build.
const [directory,mode,baselineDirectory,...extra]=process.argv.slice(2);
assert(directory,'Review directory required');assert.equal(extra.length,0);
assert(!mode||mode==='--phone-only','Only --phone-only <full92Pack> is supported');
const phoneOnly=mode==='--phone-only';assert(!phoneOnly||baselineDirectory,'Phone-only verification requires the original full92 pack');
const dir=resolve(directory);const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const builtIndexSha256=sha(readFileSync('apps/web/dist/index.html'));
const projects=phoneOnly?['phone']:['desktop','tablet','phone'];
const records=projects.flatMap(project=>['en','th'].map(locale=>read(join(dir,project,`verification-${locale}.json`))));
for(const row of records){assert(row.passed);assert.deepEqual(row.errors,[]);assert.equal(row.servedIndexSha256,builtIndexSha256);assert.equal(row.builtIndexSha256,builtIndexSha256);}
if(!phoneOnly)assert(read(join(dir,'failure-check.json')).passed);
const sizes={desktop:[1440,900],tablet:[834,1112],phone:[390,844]};
const entries=readFileSync(join(dir,'manifest.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const hasMeadow=records.every(row=>row.meadow),hasTrain=records.every(row=>row.train),hasFog=records.every(row=>row.fog),hasBeacon=records.every(row=>row.beacon);
if(phoneOnly)assert(hasBeacon,'Phone-only mode is limited to the complete Beacon tour');
assert.equal(entries.length,phoneOnly?30:hasBeacon?92:hasFog?80:hasTrain?68:hasMeadow?50:32);
if(phoneOnly){
 assert(entries.every(row=>row.project==='phone'));
 const steps=['01-garden','02-plant','03-response','04-return','05-form','08-meadow','09-meadow-story','10-meadow-hop','11-dock','12-train','13-train-action','14-fog','15-fog-clear','16-beacon','17-beacon-return'];
 for(const locale of ['en','th'])for(const step of steps)assert.equal(entries.filter(row=>row.file===`phone/${step}-${locale}.png`).length,1);
}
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
let baseline;
if(phoneOnly){
 const baselineDir=resolve(baselineDirectory);assert.notEqual(baselineDir,dir);
 const original=read(join(baselineDir,'verification.json'));
 assert(original.passed);assert.equal(original.images.length,92);assert.equal(original.cases,7);assert.equal(original.assets.length,16);
 const assets=rows=>rows.map(({name,sha256})=>({name,sha256})).sort((a,b)=>a.name.localeCompare(b.name));
 for(const row of records)assert.deepEqual(assets(row.assets),assets(original.assets),'Phone camera correction must retain all baseline model hashes');
 const retainedImages=original.images.filter(row=>/^(desktop|tablet)\//.test(row.file));assert.equal(retainedImages.length,62);
 for(const row of retainedImages)assert.equal(sha(readFileSync(join(baselineDir,row.file))),row.sha256,row.file+' baseline unchanged');
 baseline={directory:baselineDir,verificationSha256:sha(readFileSync(join(baselineDir,'verification.json'))),head:original.head,builtIndexSha256:original.builtIndexSha256,retainedProjects:['desktop','tablet'],images:retainedImages,limits:'Separate older-build evidence retained for unchanged desktop/tablet only. Old phone frames remain diagnostic; this does not turn the two packs into one-build evidence.'};
}
const card=readFileSync(join(dir,'accounts.html'),'utf8');for(const word of ['demo.student.ready','demo.parent.a@example.test','demo.teacher.a@example.test','demo.admin.a@example.test','LocalDemo!2026','UNVERIFIED'])assert(card.includes(word));
const browser=await chromium.launch({channel:'msedge'});const cardChecks=[];
try{for(const project of projects){const [width,height]=sizes[project];const page=await browser.newPage({viewport:{width,height}});await page.setContent(card);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:join(dir,`accounts-${project}.png`),fullPage:true});cardChecks.push({project,width,passed:true});await page.close();}}finally{await browser.close();}
writeFileSync(join(dir,'motion.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Garden and loading videos</title><style>body{font:16px/1.6 system-ui;margin:auto;padding:20px;max-width:1000px}video{max-width:100%;max-height:80vh}</style><h1>Actual guest garden and staged loading</h1><p><a href="index.html">Numbered pictures</a> / <a href="accounts.html">Accounts and limits</a></p><p>Normal browser time. Inspect planting, recovery, response, return to rest, later island visits, Beacon arrival/sign-in/backward-return when included, and garden return. Inspect lighthouse/arrival-light visibility in the numbered frames; readiness alone does not establish framing. Capture navigation is visible. Account APIs blocked; these videos do not establish physical-device performance.</p>${videos.map(row=>`<h2>${row.file}</h2><video controls preload="metadata" src="${row.file}"></video>`).join('')}</html>`);
const index=join(dir,'index.html');writeFileSync(index,readFileSync(index,'utf8').replace('<h1>', '<p><a href="motion.html">Real-time videos</a> / <a href="verification.json">Build and evidence verification</a></p><h1>'));
for(const match of readFileSync(index,'utf8').matchAll(/(?:href|src)="([^"]+)"/g)){if(/^(https?:|#)/.test(match[1])||match[1]==='verification.json')continue;assert(existsSync(resolve(dir,decodeURI(match[1]))),match[1]);}
const verification={passed:true,head:records[0].head,builtIndexSha256,cases:records.length+1,images,videos,cardChecks,train:records.filter(row=>row.train).map(row=>({project:row.project,locale:row.locale,...row.train})),assets:records[0].assets,meadow:records.filter(row=>row.meadow).map(row=>({project:row.project,locale:row.locale,...row.meadow})),garden:records.map(row=>({project:row.project,locale:row.locale,...row.garden})),sourceCaptureSha256:sha(readFileSync('tests/review/journey-staging-r12.review.ts')),limits:['Actual guest scene only; account API calls blocked.','Six bilingual device-emulation tours and one simulated503/retry/rapid-navigation case.','Auth, role data, persistence, RLS, physical and hosted flows UNVERIFIED.','This qualifies only the captured authored environments, not completion of all 3D worlds or evolved character models.']};
verification.beacon=records.filter(row=>row.beacon).map(row=>({project:row.project,locale:row.locale,arrival:row.beacon,returned:row.beaconReturn,navigation:row.beaconNavigation}));
if(phoneOnly){verification.cases=records.length;verification.scope='Phone EN/TH confirmation only';verification.baseline=baseline;verification.limits[1]='Two bilingual phone-emulation tours only; unchanged desktop/tablet and simulated failure evidence remain in the separately pinned older full pack.';}
writeFileSync(join(dir,'verification.json'),JSON.stringify(verification,null,2));console.log(JSON.stringify({passed:true,cases:verification.cases,images:images.length,builtIndexSha256}));
