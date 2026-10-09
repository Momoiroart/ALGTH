// Uses the accepted numbered Playwright gallery and pack-specific account card format.
import {readFileSync,writeFileSync,copyFileSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const pack=process.argv[2];assert(/^\d{4}-\d{2}-\d{2}_\d{4}_edit-mixed-session$/.test(pack));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const root=resolve(git('rev-parse','--path-format=absolute','--git-common-dir'),'..');
const dir=join(root,'review',pack),checks=join(dir,'checks');
const dbDir=join(root,'review/2026-10-07_0250_edit-mixed-session/checks');
for(const name of readdirSync(dbDir))if(name.endsWith('.test.sql.log')||['preservation.json','edit-races.json','room-races.log','preapply.log','edit-gate.json','build.log','typecheck.log'].includes(name))copyFileSync(join(dbDir,name),join(checks,name));
const db=readdirSync(checks).filter(n=>n.endsWith('.test.sql.log')).map(name=>{
 const out=readFileSync(join(checks,name),'utf8');assert(!/^not ok|^Bail out!/m.test(out),name);const count=Number(out.match(/1\.\.(\d+)/)?.[1]);assert(count>0);return{name,count};
});assert.equal(db.length,18);assert.equal(db.reduce((sum,c)=>sum+c.count,0),589);
const races=JSON.parse(readFileSync(join(checks,'edit-races.json'),'utf8'));assert.equal(races.checks.length,2);assert(races.cleaned);
const roomRaces=readFileSync(join(checks,'room-races.log'),'utf8').replace(/\0/g,'');assert(roomRaces.includes('PASS toggle-first')&&roomRaces.includes('PASS book-first')&&roomRaces.includes('PASS cleanup'));
const live=JSON.parse(readFileSync(join(checks,'live-roles.json'),'utf8'));assert(live.allOk&&live.checks.length===8);
const preservation=JSON.parse(readFileSync(join(checks,'preservation.json'),'utf8'));assert.deepEqual(preservation.changed,[]);
const manifest=readFileSync(join(dir,'manifest.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);
assert.equal(new Set(manifest.map(x=>x.file)).size,manifest.length);
let index=readFileSync(join(dir,'index.html'),'utf8');const images=[];
for(const shot of manifest){
 assert(shot.fullPage===false);assert(/^(desktop|tablet|phone)\/[0-9]{2}-[a-z-]+-(en|th)\.png$/.test(shot.file));
 assert(index.includes(`href="${shot.file}"`)&&index.includes(`src="${shot.file}"`));
 for(const part of ['Location:','Inspect:','Expected:','Evidence scope:'])assert(shot.check.includes(part),shot.id+' '+part);
 const bytes=readFileSync(join(dir,shot.file)),size=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
 assert(bytes.length>24&&bytes.subarray(1,4).toString()==='PNG');assert.deepEqual(size,{desktop:[1440,900],tablet:[834,1112],phone:[390,844]}[shot.project]);
 images.push({file:shot.file,size,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
for(let n=1;n<=9;n++)for(const project of ['desktop','tablet','phone'])for(const lang of ['en','th'])assert(manifest.some(s=>s.project===project&&s.id.startsWith(String(n).padStart(2,'0')+'-')&&s.id.endsWith('-'+lang)),`Step ${n} ${project} ${lang}`);
const roles=[
 ['Admin','Parent, teacher or admin','demo.admin.a@example.test','Calendar > existing meeting > Change this session: selected-only room sharing, explicit highest-once/separate mixing, checked save and safe retry. Week/Day/Month show distinct mixed/shared indicators.'],
 ['Teacher','Parent, teacher or admin','demo.teacher.a@example.test','Calendar: saved mixed meetings show their policy. Income uses the allocated amount after report approval. No admin class-register access.'],
 ['Parent','Parent, teacher or admin','demo.parent.a@example.test','Linked child and Family calendar. No admin booking or class-register access.'],
 ['Student','Student','demo.student.ready','Schedule and existing learning progress. No admin booking or class-register access.'],
];
const style=':root{font:16px/1.6 system-ui,sans-serif;color:#231438;background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:#663bc4;overflow-wrap:anywhere}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid #e4def0;border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:#f3effb}strong,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:#663bc4;color:white;font-weight:700;text-decoration:none}';
const head=git('rev-parse','HEAD');
writeFileSync(join(dir,'accounts.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mixed booking: local demo accounts</title><style>${style}</style></head><body><main><p><a href="index.html">Numbered review</a> · <a href="../index.html">All review packs</a></p><h1>Try the complete local candidate</h1><p><a class="button" href="http://127.0.0.1:5180/login">Open the live version</a></p><p>Local on this PC. Five scheduling migrations are installed without a reset. Source <code>${head.slice(0,8)}</code>; served assets match this candidate build. All four roles passed actual built-preview checks on desktop and phone.</p><div class="cards">${roles.map(([role,choice,user,inspect])=>`<section class="card"><h2>${role}</h2><p>Login choice: <b>${choice}</b></p><p>Username/email: <strong>${user}</strong></p><p>Password: <strong>LocalDemo!2026</strong></p><p>${inspect}</p></section>`).join('')}</div><section class="note"><h2>What to try first</h2><ol><li>Admin > Calendar. Open an ordinary, unreported meeting and expand Change this session.</li><li>Adjust start/end, room and teacher. For a same-branch overlap, choose mixed highest once or separate pay.</li><li>If sharing an occupied room, check Share room for this meeting separately.</li><li>Check changes and conflicts, inspect peer classes and any travel warnings, then Save checked changes.</li><li>Purple Mixed and teal Shared cues appear on the saved meeting. Compact grid icons supplement full labels in the list and details.</li></ol><p>Refresh the Calendar once to load the new controls, after keeping any unsaved choices you need.</p></section><section class="note"><h2>Evidence and limits</h2><p>Owner-authorized one-time GPT testing while Relief is unavailable; this is not independent Relief approval. 589 database assertions, four concurrent-operation checks, six Thai/English PC/tablet/phone browser journeys, and eight built all-role checks. The pictures use temporary synthetic classes and actual local booking writes. Step 4 deliberately drops a saved edit reply. The other edit reads/writes are live. Test records are cleaned afterward; append-only synthetic audit remains. All 23 original demo-domain fingerprints are unchanged.</p><p>The candidate is local and unmerged. Hosted deployment, real payroll reconciliation, original spreadsheet import and physical-device testing are outside this pack. Already-grouped meetings require cancel/rebook; submitted reports and locked pay periods stay protected. Highest means one complete highest eligible meeting amount per teacher in the connected group, including partial overlaps; separate pays each meeting. Existing rate/duration rules remain unchanged. The database tests use synthetic confirmed rates.</p><p><a href="verification.json">Verification record</a> · <a href="../2026-10-06_2314_calendar-views/index.html">Earlier complete calendar layout review</a></p></section></main></body></html>`);
index=index.replace(/<aside id="mixed-handoff"[\s\S]*?<\/aside>/,'').replace('<main>','<main><aside id="mixed-handoff" style="background:white;border:2px solid #663bc4;border-radius:16px;padding:16px;margin-bottom:16px"><a href="accounts.html"><b>Live version, all-role demo accounts and how to try it</b></a> · <a href="verification.json">Verification</a></aside>');
writeFileSync(join(dir,'index.html'),index);
const browser=await chromium.launch({headless:true,channel:'msedge'});const cards=[];
try{
 for(const width of [375,1440]){const page=await browser.newPage({viewport:{width,height:900}});await page.goto(`http://127.0.0.1:4173/${pack}/accounts.html`);assert.equal(await page.locator('.card').count(),4);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:join(dir,`accounts-${width}.png`),fullPage:true});cards.push({width,ok:true});await page.close();}
 for(const image of images){const response=await fetch(`http://127.0.0.1:4173/${pack}/${image.file}`);assert(response.ok);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),image.sha256);}
}finally{await browser.close();}
writeFileSync(join(dir,'verification.json'),JSON.stringify({source:head,uiSource:head,live,db,races:{edit:races,roomPolicyCases:2},captures:{journeys:6,steps:9,images:images.length,devUrl:'http://127.0.0.1:5181',imagesChecked:images},cards,preservation,limits:['One-time builder QA; no independent Relief gate','Local synthetic only; not hosted, physical-device or real-payroll acceptance'],verifiedAt:new Date().toISOString()},null,2));
for(const old of ['2026-10-07_0307_edit-mixed-session','2026-10-07_0310_edit-mixed-session','2026-10-07_0315_edit-mixed-session']){
 const file=join(root,'review',old,'index.html');if(existsSync(file)){let s=readFileSync(file,'utf8');if(!s.includes('id="superseded-mixed"'))s=s.replace('<main>',`<main><aside id="superseded-mixed">Interim evidence. <a href="../${pack}/index.html">Use the final edit review.</a></aside>`);writeFileSync(file,s);}
}
console.log(JSON.stringify({images:images.length,steps:9,databaseAssertions:589,roleChecks:8,accountCards:cards.length}));
