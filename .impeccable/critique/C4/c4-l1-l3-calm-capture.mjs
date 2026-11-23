// No-save L1-L3 reaction and theme captures. L4/L5 warm-scene evidence is gathered separately.
// Usage: node .impeccable/critique/C4/c4-l1-l3-calm-capture.mjs http://127.0.0.1:5198
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2];
if (!BASE || !/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) throw new Error('Pass an isolated candidate URL like http://127.0.0.1:5198');
const OUT = new URL('./shots/c4-l1-l3/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const results=[];
for (const slug of ['ck-l2','ck-l3']) for (const lang of ['en','th']) for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  const page=await browser.newPage({viewport}); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  const pieceId=slug==='ck-l2'?'c4a':'c4b';
  await page.goto(`${BASE}/kit.html?p=${pieceId}&lang=${lang}&capture=${Date.now()}`,{waitUntil:'networkidle'});
  const article=page.locator(`article#${pieceId}`); await article.locator('.ck-level').waitFor({state:'visible'});
  const root=article.locator('.ck');
  const before=await root.evaluate(el=>{
    const box=s=>{const n=el.querySelector(s);if(!n)return null;const r=n.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}};
    const z=el.querySelector('.kit-gamezone'),rail=el.querySelector('.ck .kit-trail');
    return {title:el.querySelector('.ck-level')?.textContent,world:z.dataset.world,obstacle:z.dataset.obstacle,scene:box('.kit-gamezone-scene'),board:box('.kit-gamezone-board-slot'),dock:box('.kit-gamezone-dock'),task:box('.ck-card'),stops:el.querySelectorAll('.ck .kit-trail-stop').length,rail:{client:rail.clientWidth,scroll:rail.scrollWidth,left:rail.scrollLeft},pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,actions:[...el.querySelectorAll('.ck .kit-move-key')].map(b=>({key:b.dataset.key,w:Math.round(b.getBoundingClientRect().width),h:Math.round(b.getBoundingClientRect().height)}))};
  });
  await root.screenshot({path:`${OUT}/${slug}-${lang}-${viewport.width}x${viewport.height}-initial.png`,animations:'disabled'});
  // Exercise one actual action via the real MoveDock; no-op callbacks mean no persisted lesson/session or DB write.
  const action=slug==='ck-l2'?'right':'right'; await root.locator(`.kit-move-key[data-key="${action}"]`).click();
  const after=await root.evaluate(el=>({kitMood:el.querySelector('.ck-kit-face')?.dataset.mood,pongMood:el.querySelector('.kit-face')?.dataset.mood,line:el.querySelector('.kit-face-line')?.textContent?.trim(),clip:el.querySelector('.kit-game-pong')?.dataset.clip,world:el.querySelector('.kit-gamezone')?.dataset.world}));
  await root.screenshot({path:`${OUT}/${slug}-${lang}-${viewport.width}x${viewport.height}-right-action.png`,animations:'disabled'});
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await root.locator('.kit-gamezone [data-depth]').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationName));
  await root.screenshot({path:`${OUT}/${slug}-${lang}-${viewport.width}x${viewport.height}-reduced-motion.png`,animations:'disabled'});
  results.push({slug,lang,viewport,before,action:'right',after,reducedMotionAnimationNames:reduced,consoleErrors:errors,scope:'isolated kit demonstration; callbacks do not persist progress/run/completion'});
  await page.close();
}
await browser.close(); fs.writeFileSync(`${OUT}/report.json`,JSON.stringify(results,null,2)); console.log(JSON.stringify({out:OUT,rows:results.length},null,2));
