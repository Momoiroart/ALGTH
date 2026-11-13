// Read-only layout probe for the P1 page: ancestor chain of the workspace, the dock. No buttons pressed.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const sizes = (process.env.SIZES || '1440x900,768x1024').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
await page.evaluate(() => localStorage.setItem('algorithmics.language', 'en'));
for (const [w, h] of sizes) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  const out = await page.evaluate(() => {
    const chain = []; let e = document.querySelector('.kit-workspace');
    while (e && e !== document.documentElement) { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      chain.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} y${Math.round(r.top)} h${Math.round(r.height)} pad${s.paddingTop}/${s.paddingBottom} mar${s.marginTop}/${s.marginBottom} ${s.display} ov${s.overflow}`); e = e.parentElement; }
    const sib = [...document.querySelectorAll('.app-frame > *, .app-body > *, .lesson-page > *, .py-player > *, .lesson-flow > *')].map(x => { const r = x.getBoundingClientRect(); return `${x.tagName.toLowerCase()}.${[...x.classList].join('.')} y${Math.round(r.top)} h${Math.round(r.height)}`; });
    const dock = document.querySelector('.lf-dock'); const foot = dock?.closest('.kit-zone-foot');
    const ds = foot ? getComputedStyle(foot) : null; const dr = dock?.getBoundingClientRect();
    return { scrollH: document.documentElement.scrollHeight, vh: innerHeight, chain, sib, foot: ds && { pos: ds.position, bottom: ds.bottom, maxH: ds.maxHeight }, dock: dr && { y: Math.round(dr.top), h: Math.round(dr.height) },
      dockKids: dock ? [...dock.querySelectorAll('button, a, p, .lf-dock-status')].map(b => { const r = b.getBoundingClientRect(); return `${b.tagName}.${b.className} "${(b.innerText||'').replace(/\s+/g,' ').slice(0,24)}" x${Math.round(r.left)} y${Math.round(r.top)} w${Math.round(r.width)} h${Math.round(r.height)}`; }) : [] };
  });
  console.log(`== ${w}x${h}`); console.log(JSON.stringify(out, null, 1));
}
await browser.close();

