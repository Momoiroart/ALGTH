// Read-only: what sits between the app bar and the workspace at 1440 (the 12 px above and below it).
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
await page.evaluate(() => localStorage.setItem('algorithmics.language', 'en'));
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
const out = await page.evaluate(() => {
  const d = (x) => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return `${x.tagName.toLowerCase()}#${x.id}.${[...x.classList].join('.')} y${Math.round(r.top)} h${Math.round(r.height)} pad${s.padding} mar${s.margin} disp${s.display} gap${s.gap}`; };
  const lp = document.querySelector('.lesson-page'); const chain = []; let e = lp; while (e) { chain.push(d(e)); e = e.parentNode instanceof Element ? e.parentNode : null; }
  const body = document.querySelector('.app-body');
  return { chain, bodyKids: [...body.children].map(d), lpKids: [...lp.children].map(d) };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
