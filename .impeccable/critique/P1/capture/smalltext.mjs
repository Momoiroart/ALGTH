// Read-only probe: list visible text under 16 px inside the lesson workspace (Relief P1 minor "text under 16 px").
// Signs in as the demo student, opens the lesson, presses nothing but Esc on the tour and the first step dot (look back).
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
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
const probe = () => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  return [...document.querySelectorAll('body *')].filter(e => e.childElementCount === 0 && (e.textContent || '').trim() && vis(e) && !e.closest('.blocklySvg, svg')).map(e => ({ fs: parseFloat(getComputedStyle(e).fontSize), c: (e.className && e.className.baseVal === undefined ? e.className : '') + '', p: e.parentElement?.className + '', t: e.textContent.trim().slice(0, 40) })).filter(x => x.fs < 16);
});
for (const lang of ['en', 'th']) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) await page.keyboard.press('Escape');
  console.log(lang, 'current', JSON.stringify(await probe()));
  await page.locator('.kit-step').first().click();
  await page.waitForTimeout(1500);
  console.log(lang, 'guess', JSON.stringify(await probe()));
}
await browser.close();
