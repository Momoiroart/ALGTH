import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {chromium,expect} from '@playwright/test';
const dir='D:/prototype1/review/2026-11-12_0830_unified-owner-review';
const url=pathToFileURL(path.join(dir,'index.html')).href;
const shots=path.join(dir,'deck-check');fs.mkdirSync(shots,{recursive:true});
const browser=await chromium.launch();
const checks=[],captures=[];
const record=(name,data={})=>checks.push({name,...data});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await expect(page.locator('.review-part')).toHaveCount(14);
 await expect(page.locator('#accounts .account')).toHaveCount(4);
 const refs=await page.locator('a[href]').evaluateAll(a=>a.map(x=>x.getAttribute('href')).filter(x=>x&&!x.startsWith('#')&&!x.startsWith('http')));
 for(const ref of new Set(refs)){
  const target=fileURLToPath(new URL(ref,url));
  if(!fs.existsSync(target))throw Error('Missing local link: '+ref);
 }
 await page.locator('img[src]').evaluateAll(async imgs=>{for(const img of imgs){img.loading='eager';await img.decode();}});
 record('All local links exist; every embedded source image decoded',{links:new Set(refs).size,images:await page.locator('img[src]').count()});
 for(const id of await page.locator('.review-part').evaluateAll(a=>a.map(x=>x.id))){
  const part=page.locator('#'+id);
  for(const view of ['old','compare','new',...(await part.locator('[data-view=proposal]').count()?['proposal']:[])]){
   await part.locator(`[data-view=${view}]`).click();
   await expect(part.locator('.compare-grid')).toHaveAttribute('data-mode',view);
   await expect(part.locator('.evidence.old')).toBeVisible({visible:view==='old'||view==='compare'});
   await expect(part.locator('.evidence.new')).toBeVisible({visible:view==='new'||view==='compare'});
   await expect(part.locator('.evidence.proposal')).toBeVisible({visible:view==='proposal'});
  }
  await part.locator('[data-view=new]').click();
  await part.locator('input[value=change]').check();
  await part.locator('textarea').fill(id+' test note / ทดสอบ');
 }
 await page.locator('#make-summary').click();
 const reply=await page.locator('#answer-text').inputValue();
 if(!reply.includes('p12 test note')||!reply.includes('p1 test note')||!reply.includes('functional gates remain HOLD'))throw Error('Reply lost scope or notes');
 await expect(page.locator('.draft-dot:not([hidden])')).toHaveCount(14);
 await page.locator('#copy-summary').click();
 await expect(page.locator('#saved-status')).toContainText(/Copied|Copy unavailable/);
 await page.locator('#clear-draft').click();await expect(page.locator('input:checked')).toHaveCount(14);
 await page.locator('#clear-draft').click();await expect(page.locator('input:checked')).toHaveCount(0);
 record('All 14 view controls, choices, notes, reply generation, copy/fallback and two-step clear');
 await page.locator('#p9 .new [data-evidence-lang=en] .desktop .zoom').click();
 await expect(page.locator('#big')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('#big')).not.toBeVisible();
 await expect(page.locator('#p9 .new [data-evidence-lang=en] .desktop .zoom')).toBeFocused();
 record('Image dialog opens; Escape closes and returns focus');
 const sizes=[['desktop',1440,900],['tablet',834,1112],['phone',390,844]];
 for(const [device,width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const lang of ['en','th','both'])for(const theme of ['light','dark']){
   await page.locator(`button[data-lang=${lang}]`).click();
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   await page.locator('#image-language').selectOption(lang==='th'?'th':'en');
   if(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth))throw Error('Page overflow '+[device,lang,theme]);
   await expect(page.locator('h1 .'+(lang==='th'?'th':'en'))).toBeVisible();
   if(lang!=='both')await expect(page.locator('h1 .'+(lang==='th'?'en':'th'))).not.toBeVisible();
   record('Layout/language/theme',{device,width,height,lang,theme});
  }
  await page.locator('button[data-lang=both]').click();
  await page.evaluate(()=>document.documentElement.dataset.theme='light');
  await page.locator('#image-language').selectOption('en');
  await page.evaluate(()=>scrollTo(0,0));
  const f=`01-${device}-overview.png`;await page.screenshot({path:path.join(shots,f)});captures.push(f);
  await page.locator('#p9 [data-view=compare]').click();
  await page.locator('#p9').scrollIntoViewIfNeeded();
  const g=`02-${device}-p9-compare.png`;await page.screenshot({path:path.join(shots,g)});captures.push(g);
  await page.locator('#p9 [data-view=new]').click();
 }
 // Check dark/system theme override, reduced motion and keyboard-operated view switch.
 await page.setViewportSize({width:1440,height:900});
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await page.evaluate(()=>delete document.documentElement.dataset.theme);
 if(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)!=='rgb(17, 20, 24)')throw Error('System dark missing');
 await page.locator('#theme').click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.locator('#p9 [data-view=old]').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#p9 .compare-grid')).toHaveAttribute('data-mode','old');
 const outline=await page.locator('#p9 [data-view=old]').evaluate(el=>getComputedStyle(el).outlineWidth);
 if(parseFloat(outline)<3)throw Error('Focus outline missing');
 record('System dark, explicit light override, reduced-motion context, keyboard view activation and focus outline');
 // Load every named concept once. No app login/writes. Verify content and stop removes iframe.
 for(const id of await page.locator('.review-part').evaluateAll(a=>a.map(x=>x.id))){
  const part=page.locator('#'+id);
  await part.locator('.load-motion').click();
  const iframe=part.locator('iframe');await expect(iframe).toHaveCount(1);
  const frame=await iframe.elementHandle().then(x=>x.contentFrame());
  await frame.waitForLoadState('load');
  if(!(await frame.locator('body').innerText()).trim())throw Error('Blank concept '+id);
  if(await frame.locator('body').innerText().then(s=>s.includes('ERR_FILE_NOT_FOUND')))throw Error('Missing concept '+id);
  await part.locator('.stop-motion').click();await expect(part.locator('iframe')).toHaveCount(0);
 }
 record('14 concept previews load nonempty documents and stop removes frames; NOT app-motion verification');
 await page.locator('button[data-lang=th]').click();await page.locator('#image-language').selectOption('th');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');
 await page.locator('#p7').scrollIntoViewIfNeeded();
 const teacher='03-desktop-th-dark-teacher.png';await page.screenshot({path:path.join(shots,teacher)});captures.push(teacher);
 await page.setViewportSize({width:390,height:844});
 await page.locator('#accounts').scrollIntoViewIfNeeded();
 const acc='04-phone-th-dark-accounts.png';await page.screenshot({path:path.join(shots,acc)});captures.push(acc);
 // Final section composition coverage: each section's primary image row, readable at desktop.
 await page.setViewportSize({width:1440,height:900});
 await page.locator('button[data-lang=both]').click();
 await page.locator('#image-language').selectOption('en');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 for(const id of await page.locator('.review-part').evaluateAll(a=>a.map(x=>x.id))){
  await page.locator('#'+id+' [data-view=new]').click();
  await page.locator('#'+id+' .evidence.new').evaluate(el=>{el.scrollIntoView({block:'start'});scrollBy(0,-100)});
  const file='05-section-'+id+'.png';await page.screenshot({path:path.join(shots,file)});captures.push(file);
 }
 // Parent-page errors, not historical iframe console or network errors.
 if(errors.length)throw Error('Browser page errors: '+errors.join(' | '));
 record('No pageerror events');
 const accountPage=await browser.newPage({viewport:{width:390,height:844}});
 await accountPage.goto(pathToFileURL(path.join(dir,'accounts.html')).href);
 await expect(accountPage.locator('.account')).toHaveCount(4);
 if(await accountPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Accounts overflow');
 record('Standalone account card readable width; four roles');
 fs.writeFileSync(path.join(dir,'deck-validation.json'),JSON.stringify({status:'DECK_MECHANICS_PASS',at:new Date().toISOString(),checks,captures,scope:'Local review-page mechanics only. Does not re-run or accept application features. Visual screenshot inspection pending.',liveUrl:'http://127.0.0.1:5176/login',accounts:{student:'Student: demo.student.ready',parent:'Adult: demo.parent.a@example.test',teacher:'Adult: demo.teacher.a@example.test',admin:'Adult: demo.admin.a@example.test',password:'LocalDemo!2026'}},null,2));
 console.log(JSON.stringify({checks:checks.length,captures,scope:'DECK ONLY',gate:'HOLD'}));
}finally{await browser.close();}
