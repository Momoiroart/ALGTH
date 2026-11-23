// Coding Knight Levels 4-5 initial-state capture on the no-save kit demo only.
// No lesson session, progress endpoint, or database is used by this route.
// Usage: node c4cdCapture.mjs <candidate-base> -> shots/c4cd/*.png + report.json
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2];
if (!BASE || !/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) throw new Error('Pass an isolated candidate URL like http://127.0.0.1:5198');
const OUT = new URL('./shots/c4cd/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[2560, 1440], [1920, 1080], [1440, 900], [1366, 768], [768, 1024], [390, 844], [375, 812], [1920, 1080, 2]];
const browser = await chromium.launch();
const report = [];
for (const slug of ['ck-l4', 'ck-l5']) {
  for (const lang of ['en', 'th']) {
    for (const [w, h, dpr = 1] of SIZES) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const page = await context.newPage();
      await page.goto(`${BASE}/kit.html?p=${slug === 'ck-l4' ? 'c4c' : 'c4d'}&lang=${lang}&capture=${Date.now()}`, { waitUntil:'networkidle' });
      await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
      await page.reload({ waitUntil: 'networkidle' });
      const pieceId = slug === 'ck-l4' ? 'c4c' : 'c4d';
      const article = page.locator(`article#${pieceId}`);
      const root = article.locator('.ck');
      await root.waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(900);
      const metrics = async () => root.evaluate(el => {
        const box = s => { const e = el.querySelector(s); if (!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}; };
        const board=box('.kit-grid'), slot=box('.kit-gamezone-board-slot'), dock=box('.kit-move-dock');
        const keysHint=el.querySelector('.ck-keys')?.textContent ?? '';
        const gameZone = el.querySelector('.kit-gamezone');
        return { level:el.querySelector('.ck-level')?.textContent, stage:el.querySelector('.ck-idea')?.textContent, world:gameZone?.getAttribute('data-world'), obstacle:gameZone?.getAttribute('data-obstacle'), keysHint, hasCorrectThaiHint:!document.documentElement.lang.startsWith('th')||!location.search.includes('c4d')||keysHint.includes('Space ใช้เข้าคิวผลัก'), hasProgram:!!el.querySelector('.kit-program'),hasWinOverlay:!!el.querySelector('.ck-after'), actionKeys:[...el.querySelectorAll('.kit-move-key')].map(x=>x.getAttribute('data-key')), guardian:!!el.querySelector('[data-kind="guardian"]'),guardianSvg:!!el.querySelector('.kit-guardian-art'),rubbleSvg:!!el.querySelector('.kit-rubble-art'),crate:!!el.querySelector('[data-kind="crate"]'),bridge:!!el.querySelector('[data-fresh]'),board,slot,dock,pageOverflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth };
      });
      const tag=`${slug}-${lang}-${w}x${h}${dpr===2?'-tv200':''}`;
      const target=article.locator('.kp-ours');
      await target.scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      const rect=await target.boundingBox();
      const documentSize=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight}));
      if (!rect || rect.width > w || rect.height >= documentSize.h || await target.getAttribute('aria-label') !== (lang==='en'?'Ours':'ของเรา')) throw new Error(`${tag}: invalid capture target ${JSON.stringify({rect,documentSize,label:await target.getAttribute('aria-label')})}`);
      await target.screenshot({path:`${OUT}${tag}.png`,animations:'disabled'});
      const facts=await metrics();
      if(slug==='ck-l5'&&lang==='th'&&!facts.hasCorrectThaiHint) throw new Error(`${tag}: stale Space hint: ${facts.keysHint}`);
      report.push({tag,target:{w:Math.round(rect.width),h:Math.round(rect.height)},...facts});
      if ((w===1440&&h===900)||(w===375&&h===812)) {
        if (slug==='ck-l4') {
          // Unlock stage 4 by solving the first three one-row stages; assert each displayed stage before playing.
          for (const [stageNo, moves] of [[1,3],[2,4],[3,5]]) {
            const current = await root.locator('.ck-card-head .ck-chip').innerText();
            if (!current.includes(`${stageNo} of 12`) && !current.includes(`${stageNo} จาก 12`) && !current.includes(`ที่ ${stageNo} จาก 12`)) throw new Error(`${tag}: expected L4 stage ${stageNo}, saw ${current}`);
            for(let n=0;n<moves;n++) await root.locator('.kit-move-key[data-key="right"]').click();
            await root.locator('.kit-program-play').click(); await page.waitForTimeout(260*moves+150);
            const next=root.locator('.ck-after button[data-main]');
            await next.waitFor({state:'visible',timeout:4000});
            const overlayText=await root.locator('.ck-after').innerText();
            if(!overlayText.includes('Next stage')&&!overlayText.includes('ด่านถัดไป')) throw new Error(`${tag}: L4 stage ${stageNo} completion overlay invalid: ${overlayText}`);
            await next.click(); await page.waitForTimeout(300);
          }
          const current=await root.locator('.ck-card-head .ck-chip').innerText();
          if(!current.includes('4 of 12') && !current.includes('4 จาก 12')) throw new Error(`${tag}: failed to unlock L4 stage 4; saw ${current}`);
          let stateTag=`${slug}-${lang}-${w}x${h}-crate`; await target.screenshot({path:`${OUT}${stateTag}.png`,animations:'disabled'}); report.push({tag:stateTag,target:{w:Math.round(rect.width),h:Math.round(rect.height)},...await metrics()});
          for(const key of ['right','push']) await root.locator(`.kit-move-key[data-key="${key}"]`).click();
          await root.locator('.kit-program-play').click(); await page.waitForTimeout(420);
          const bridgeFacts=await metrics();
          if(!bridgeFacts.bridge || bridgeFacts.hasWinOverlay) throw new Error(`${tag}: L4 push did not expose an intermediate filled bridge state`);
          stateTag=`${slug}-${lang}-${w}x${h}-bridge`; await target.screenshot({path:`${OUT}${stateTag}.png`,animations:'disabled'}); report.push({tag:stateTag,target:{w:Math.round(rect.width),h:Math.round(rect.height)},...bridgeFacts});
        } else {
          for(const key of ['right','sword']) await root.locator(`.kit-move-key[data-key="${key}"]`).click();
          await root.locator('.kit-program-play').click(); await page.waitForTimeout(360+360);
          const stateTag=`${slug}-${lang}-${w}x${h}-rubble`; await target.screenshot({path:`${OUT}${stateTag}.png`,animations:'disabled'}); report.push({tag:stateTag,target:{w:Math.round(rect.width),h:Math.round(rect.height)},...await metrics()});
        }
      }
      await context.close();
    }
  }
}
await browser.close();
fs.writeFileSync(`${OUT}report.json`,JSON.stringify(report,null,2));
console.log(`Captured ${report.length} initial-state L4/L5 views to ${OUT}`);
