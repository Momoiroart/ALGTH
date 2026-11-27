// Rule 11 captures: the open sign-in sheet at Mok's fog (adult door), the state of the approved target login-old.png.
// Signed-out only; no accounts used. Guarded local production build @ the commit under review.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = 'http://127.0.0.1:5238', out = new URL('./part1-rule11-v3/', import.meta.url);
mkdirSync(out, { recursive: true });
const sizes = [
  ['2560x1440', 2560, 1440, 1], ['tv-3840x2160', 1920, 1080, 2], ['1920x1080', 1920, 1080, 1], ['1440x900', 1440, 900, 1],
  ['1366x768', 1366, 768, 1], ['768x1024', 768, 1024, 1], ['375x812', 375, 812, 1], ['390x844', 390, 844, 1],
];
const browser = await chromium.launch({ channel: 'msedge' });
const rows = [];
try {
  for (const [name, width, height, dpr] of sizes) for (const locale of ['en', 'th']) for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, colorScheme: theme, isMobile: width < 800, hasTouch: width < 800 });
    await context.addInitScript(l => localStorage.setItem('algorithmics.language', l), locale);
    const page = await context.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', r => /\/(auth|rest|functions|storage)\/v1\//.test(r.request().url()) ? r.abort() : r.continue());
    await page.goto(base + '/login');
    const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible().catch(() => false)) await board.click();
    await page.locator('.journey-map button').nth(4).click();
    await page.locator('.journey-canvas[data-active-stop="4"][data-stop-status="ready"]').waitFor({ timeout: 40_000 });
    await page.locator('.journey-doors .journey-door:not([data-journey-sign-in])').click();
    await page.locator('#login-identifier').waitFor();
    await page.waitForTimeout(2500);
    const file = `login-${name}-${locale}-${theme}.png`;
    await page.screenshot({ path: new URL(file, out).pathname.slice(1) });
    const m = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      theme: document.documentElement.dataset.theme || getComputedStyle(document.documentElement).colorScheme,
      signInVisible: (() => { const b = document.querySelector('form .auth-primary'); if (!b) return false; const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })(),
      signInHeight: Math.round(document.querySelector('form .auth-primary')?.getBoundingClientRect().height ?? 0),
      station: document.querySelector('.boat-journey')?.getAttribute('data-station'),
    }));
    rows.push({ file, name, locale, theme, dpr, ...m, errors: errors.length });
    console.log(JSON.stringify(rows.at(-1)));
    await context.close();
  }
} finally { writeFileSync(new URL('measures.json', out), JSON.stringify(rows, null, 2)); await browser.close(); }
