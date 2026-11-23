import fs from 'node:fs';
import {createRequire} from 'node:module';
const {chromium}=createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const base='http://127.0.0.1:5198'; const out='.impeccable/critique/C4/shots/c4-l1-l3';
const browser=await chromium.launch();const results=[];
for(const lang of ['en','th'])for(const viewport of [{width:1440,height:900},{width:390,height:844}])for(const [piece,act,route] of [['c4a','plant',['right','right','plant']],['c4b','torch',['right','torch']]]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`${base}/kit.html?p=${piece}&lang=${lang}`);
 const article=page.locator(`article#${piece}`),root=article.locator('.ck');await article.locator('.ck-level').waitFor({timeout:60000});
 const tag=`${piece}-${lang}-${viewport.width}`,zone=root.locator('.kit-gamezone');const world=await zone.getAttribute('data-world'),obstacle=await zone.getAttribute('data-obstacle');
 await root.screenshot({path:`${out}/${tag}-initial-final.png`,animations:'disabled'});
 await root.locator(`.kit-move-key[data-key=${act}]`).click();await page.waitForTimeout(100);const wrong=(await article.locator('.ck-card').innerText()).slice(-140);await root.screenshot({path:`${out}/${tag}-wrong-final.png`,animations:'disabled'});
 await root.locator('.ck-btn').filter({hasText:/Again|Start|เริ่ม/}).click();await page.waitForTimeout(250);
 if(piece==='c4a'){for(const key of route){await root.locator(`.kit-move-key[data-key=${key}]`).click();await page.waitForTimeout(key==='plant'?1050:450)}}
 else {await root.locator('.kit-move-key[data-key=right]').click();await page.waitForTimeout(350);await root.locator('.kit-move-key[data-key=torch]').click();await page.waitForTimeout(850)}
 const success=(await article.locator('.ck-card').innerText()).slice(-170),board=await root.locator('.kit-grid').getAttribute('aria-label');
 await root.screenshot({path:`${out}/${tag}-success-final.png`,animations:'disabled'});await page.emulateMedia({reducedMotion:'reduce'});await root.screenshot({path:`${out}/${tag}-success-calm-final.png`,animations:'disabled'});
 results.push({tag,piece,lang,viewport,world,obstacle,wrong,success,board,errors,scope:'isolated no-save kit demo; no-op lesson persistence callbacks'});await page.close();
}
await browser.close();fs.writeFileSync(`${out}/final-report.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({rows:results.length,results},null,2));
