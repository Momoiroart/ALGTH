// Read-only probe: where the lesson bar's three columns sit at 1366 (stepper vs Saved chip). Presses only sign-in.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const W = Number(process.env.W || 1366), H = Number(process.env.H || 768);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
for (const lang of (process.env.LANGS || 'th,en').split(',')) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: W, height: H });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForSelector('.kit-topbar', { timeout: 30000 }); await page.waitForTimeout(5000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  console.log(lang, JSON.stringify(await page.evaluate(() => {
    const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return `${Math.round(r.left)}..${Math.round(r.right)}`; };
    const q = (s) => document.querySelector(s);
    return {
      bar: R(q('.kit-topbar-in')), start: R(q('.kit-topbar-start')), steps: R(q('.kit-topbar-steps')), list: R(q('.kit-stepper-list')), end: R(q('.kit-topbar-end')),
      endKids: [...(q('.kit-topbar-end')?.children || [])].map(c => `${c.className.split(' ')[0]}:${R(c)}`),
      startKids: [...(q('.kit-topbar-start')?.children || [])].map(c => `${c.className.split(' ')[0]}:${R(c)}`),
      lastStep: R([...document.querySelectorAll('.kit-topbar .kit-step')].pop()),
    };
  })));
}
await browser.close();
