import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {chromium,expect} from '@playwright/test';
const root='C:/prototype1';
const out=path.join(root,'review/2026-11-12_0830_unified-owner-review');
const targets=[
 {id:'p2',source:'2026-11-10-hkico-desert-island-map-mock.html',selector:'#map',setup:"document.querySelector('button[data-lang=\"'+locale+'\"]').click();document.querySelector('button[data-vp=\"'+device+'\"]').click();"},
 {id:'p4',source:'2026-11-11-tranche1-parent-class-wizard-mockup.html',selector:'#p4-new',setup:"if(locale==='th')toggleLang();goToStep(1);"},
 {id:'p4-schedule',source:'2026-11-11-tranche1-parent-class-wizard-mockup.html',selector:'#step-content-2',setup:"if(locale==='th')toggleLang();goToStep(2);"}
];
const previewDir=path.join(out,'concept-corrections');fs.mkdirSync(previewDir,{recursive:true});
const browser=await chromium.launch();const ledger=[];
try{
 for(const t of targets){
  const sourcePath=path.join(root,'docs/proposals',t.source),source=fs.readFileSync(sourcePath,'utf8');
  const sourceSha256=crypto.createHash('sha256').update(source).digest('hex');
  // A review-only adapter selects the real existing subject, language and viewport.
  // It does not edit original proposals, fabricate application evidence or verify their claims.
  const boot=`<script>(()=>{const p=new URLSearchParams(location.search);const locale=p.get('lang')==='th'?'th':'en';const device=innerWidth<640?'phone':innerWidth<1024?'tab':'pc';${t.setup}document.documentElement.dataset.theme='light';const target=document.querySelector('${t.selector}');target.scrollIntoView({block:'start',behavior:'instant'});const n=document.createElement('div');n.textContent='REVIEW CONCEPT ONLY / แนวคิดเท่านั้น — not application evidence; example rates unapproved';n.style.cssText='position:fixed;bottom:0;left:0;right:0;padding:8px 16px;background:#fff1cf;color:#593b00;z-index:99999;font:14px/1.5 system-ui';document.body.append(n);})();</script>`;
  const adapted=source.replace('</body>',boot+'</body>');
  fs.writeFileSync(path.join(previewDir,t.id+'.html'),adapted);
  for(const [device,width,height] of [['desktop',1440,900],['tablet',834,1112],['phone',390,844]])for(const locale of ['en','th']){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   await page.goto(pathToFileURL(path.join(previewDir,t.id+'.html')).href+'?lang='+locale);
   await page.locator(t.selector).waitFor({state:'visible'});
   await page.evaluate(async()=>{await document.fonts.ready;});
   await page.locator(t.selector).evaluate(el=>{el.scrollIntoView({block:'start',behavior:'instant'});const top=document.querySelector('.top, .control-bar');if(top&&getComputedStyle(top).position==='sticky')scrollBy(0,-top.getBoundingClientRect().height-8);});
   if(t.id==='p4-schedule')await expect(page.locator('#mode-intensive-btn')).toBeVisible();
   if(t.id==='p2')await expect(page.locator('#device svg[role=img]')).toBeVisible();
   const file=`concept-corrections/${t.id}-${locale}-${device}.png`;
   await page.screenshot({path:path.join(out,file),fullPage:false});
   ledger.push({id:t.id,locale,device,file,width,height,source:t.source,sourceSha256,selector:t.selector,scope:'NEW_CORRECTED_CONCEPT_CAPTURE_NOT_RUNTIME',sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,file))).digest('hex')});
   await page.close();
  }
 }
 fs.writeFileSync(path.join(previewDir,'manifest.json'),JSON.stringify({at:new Date().toISOString(),images:ledger,limits:'Original proposal content and example financial claims are not accepted. Viewport stills only, no motion acceptance.'},null,2));
 console.log(JSON.stringify({conceptCaptures:ledger.length,originals:'PRESERVED',applicationTests:'NOT RUN'}));
}finally{await browser.close();}
