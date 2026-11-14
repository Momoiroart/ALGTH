// Read-only probe (Relief 14 Nov P1 #1): every visible line that tells the child to press Check, next to the buttons that
// are on the screen. Presses nothing but the login; language via localStorage only.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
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
for (const lang of ['en', 'th']) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  const out = await page.evaluate(() => {
    const words = /Check|ตรวจ/;
    const buttons = [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const lines = [...document.querySelectorAll('p, dd, li, span')].filter(e => e.children.length === 0 || e.matches('p, dd'))
      .map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(s => words.test(s) && s.length < 200);
    return { buttons: buttons.filter(s => words.test(s)), lines: [...new Set(lines)] };
  });
  console.log(lang, JSON.stringify(out, null, 1));
}
await browser.close();
