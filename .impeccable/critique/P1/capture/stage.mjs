// Read-only capture for P1 fix 2 (stage camera): the stage zone at each size, once the 3D desert has dressed Pong, plus
// Pong's box height over the canvas height. Never presses Run, Check, Save, Submit or Next. Tour dismissed with Esc only.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = (process.env.SIZES || '1920x1080,1440x900,1366x768,768x1024,375x812').split(',').map(s => s.split('x').map(Number));
const OUT = new URL('./shots/stage/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const lang = process.env.LANGX || 'en';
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
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
for (const [w, h] of SIZES) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(4000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  await page.waitForSelector('.trek-wait[data-done]', { timeout: 25000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  const stage = page.locator('.trek').first();
  await stage.scrollIntoViewIfNeeded().catch(() => undefined);
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => {
    const trek = document.querySelector('.trek');
    const canvas = trek?.querySelector('canvas');
    return { trail: trek?.getAttribute('data-trail'), done: !!trek?.querySelector('.trek-wait[data-done]'), top: Math.round(trek?.getBoundingClientRect().top ?? -1), canvas: canvas ? Math.round(canvas.getBoundingClientRect().height) : null };
  });
  const file = `${lang}-${w}x${h}-stage.png`;
  if (await stage.count()) await stage.screenshot({ path: new URL(file, OUT).pathname.slice(1) });
  console.log(w, h, JSON.stringify(info), file);
}
await browser.close();
