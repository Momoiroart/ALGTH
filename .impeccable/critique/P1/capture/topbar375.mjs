// Read-only probe (Relief 14 Nov P1 #3, #4): the app bar's controls at phone width, sizes and font sizes. Presses only sign-in.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const OUT = process.env.OUT;
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '375x812').split('x').map(Number);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const lang of (process.env.LANGS || 'th,en').split(',')) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  for (const path of (process.env.PATHS || `/learn,${LESSON}`).split(',')) {
    await page.goto(`${BASE}${path}`); await page.waitForTimeout(6000);
    if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
    const bar = await page.evaluate(() => {
      const top = document.querySelector('header.app-topbar'); if (!top) return null;
      const r = e => { const b = e.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)},${Math.round(b.top)}`; };
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
      const ctl = [...top.querySelectorAll('a, button, select')].filter(vis).map(e => `${e.tagName.toLowerCase()}.${e.className} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${r(e)}`);
      const text = [...top.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => `${e.tagName.toLowerCase()}.${e.className} "${e.textContent.trim().slice(0, 20)}" ${getComputedStyle(e).fontSize}`);
      return { bar: r(top), ctl, text };
    });
    console.log(lang, path.slice(0, 20), JSON.stringify(bar, null, 1));
    if (OUT) await page.screenshot({ path: `${OUT}/bar-${W}-${lang}-${path === '/learn' ? 'home' : 'lesson'}.png`, clip: { x: 0, y: 0, width: W, height: 160 } });
  }
}
await browser.close();
