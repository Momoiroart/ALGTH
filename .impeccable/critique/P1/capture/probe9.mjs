import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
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
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
const out = await page.evaluate(() => {
  const h = document.querySelector('.lf-step'); const s = getComputedStyle(h);
  const a = document.activeElement;
  const rules = [];
  for (const sheet of document.styleSheets) { try { for (const r of sheet.cssRules) { if (r.selectorText && h.matches(r.selectorText.replace(/:focus-visible|:focus/g, '')) && /focus/.test(r.selectorText)) rules.push(r.cssText.slice(0, 200)); } } catch {} }
  return { active: a?.className, fv: h.matches(':focus-visible'), outline: s.outline, border: s.border, boxShadow: s.boxShadow, rules };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();