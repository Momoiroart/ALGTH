// Read-only probe: the lesson top bar's inside width and the Next lesson button, at 1920 and 1440 (Relief P1 #1, #4).
// Signs in as the demo student, opens the lesson, presses nothing but Esc on the tour.
import { createRequire } from 'node:module';
import fs from 'node:fs';
fs.mkdirSync('D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots/after-width', { recursive: true });
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch({ args: (process.env.GPU || '--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11').split(' ') });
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
for (const [w, h, lang] of [[1920, 1080, 'en'], [1920, 1080, 'th'], [2000, 1100, 'en'], [2000, 1100, 'th'], [2560, 1440, 'en'], [2560, 1440, 'th'], [1440, 900, 'en'], [375, 812, 'th']]) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) await page.keyboard.press('Escape');
  const m = await page.evaluate(() => {
    const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) }; };
    const next = [...document.querySelectorAll('.kit-topbar a, .kit-topbar button')].filter(e => /Next lesson|บทถัดไป/.test(e.textContent || e.getAttribute('aria-label') || ''));
    return { outer: R(document.querySelector('.kit-topbar')), inner: R(document.querySelector('.kit-topbar-in')), work: R(document.querySelector('.kit-workspace')), zones: [...(document.querySelector('.kit-workspace')?.children || [])].map(R), scroll: document.documentElement.scrollWidth, next: next.map(e => ({ t: (e.textContent || '').trim().slice(0, 30), dis: e.getAttribute('aria-disabled'), ...R(e) })) };
  });
  console.log(`${w}x${h}-${lang}`, JSON.stringify(m));
  // The Owner's "fill my screen" after-picture (Relief REQUEST 11:24): the whole window, no scroll.
  await page.screenshot({ path: `D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots/after-width/${w}x${h}-${lang}.png` });
}
await browser.close();
