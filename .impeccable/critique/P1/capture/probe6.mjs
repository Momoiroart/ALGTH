// Read-only: does Pong's stage draw in 3D at 1920 TH (fresh page, then a reload)? Counts the WebGL canvas and the flat fallback.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
for (const lang of ['th', 'en', 'th']) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { if (/webgl|context|three|stage/i.test(m.text())) logs.push(m.text().slice(0, 140)); });
  await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
  const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
  const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(9000);
  const r = await page.evaluate(() => ({
    gl: document.querySelectorAll('.lf-stage canvas').length,
    trek3d: !!document.querySelector('.lf-stage .trek-3d'),
    flat: !!document.querySelector('.lf-stage .py-scene-flat'),
    want3d: document.querySelector('.py-player')?.getAttribute('data-want3d'),
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));
  console.log(lang, JSON.stringify(r), logs.slice(0, 4).join(' | '));
  await ctx.close();
}
await browser.close();
