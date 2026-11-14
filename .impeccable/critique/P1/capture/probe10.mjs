// Read-only probe for P1 fix 3 (canvas band 240-340): the canvas box and the rules behind its height at each size.
// Never presses Run, Check, Save, Submit or Next. Tour dismissed with Esc only.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = (process.env.SIZES || '1920x1080,1440x900,1366x768,768x1024,375x812').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`);
await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button');
if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), process.env.LANGX || 'en');
for (const [w, h] of SIZES) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  console.log(w, h, JSON.stringify(await page.evaluate(() => {
    const cv = document.querySelector('.kit-stage-canvas');
    if (!cv) return 'no canvas';
    const chain = [];
    for (let e = cv; e && chain.length < 6; e = e.parentElement) { const s = getComputedStyle(e); chain.push(`${e.className.toString().slice(0, 40)} h=${Math.round(e.getBoundingClientRect().height)} flex=${s.flex} minH=${s.minHeight} maxH=${s.maxHeight} height=${s.height}`); }
    const kids = [...cv.children].map(k => `${k.className.toString().slice(0, 40)} h=${Math.round(k.getBoundingClientRect().height)}`);
    return { chain, kids };
  }), null, 1));
}
await browser.close();
