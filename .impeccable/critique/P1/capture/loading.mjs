// Read-only P1·B probe: a cold open of the HKICO lesson URL (signed in), with every layout shift (time, value, what moved)
// and pictures along the wait. Presses nothing but sign-in; Esc only for the tour. Env: SIZE=1440x900, LANGX=en|th, CALM=1.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '1440x900').split('x').map(Number);
const lang = process.env.LANGX || 'en';
const calm = !!process.env.CALM;
const OUT = new URL('./shots/loading/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: calm ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.waitForTimeout(1500);
// Pick the language in this browser only (localStorage), so the capture saves nothing to the profile.
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
await page.addInitScript(() => {
  window.__shifts = []; window.__t0 = performance.now();
  new PerformanceObserver(list => { for (const e of list.getEntries()) { if (e.hadRecentInput) continue; window.__shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), src: (e.sources || []).map(s => { const n = s.node; return n && n.nodeType === 1 ? `${n.tagName.toLowerCase()}.${String(n.className).split(' ').slice(0, 2).join('.')} ${s.previousRect.y}->${s.currentRect.y} h${s.previousRect.height}->${s.currentRect.height}` : '#text'; }) }); } }).observe({ type: 'layout-shift', buffered: true });
});
const t0 = Date.now();
await page.goto(`${BASE}${LESSON}`, { waitUntil: 'commit' });
const marks = [150, 400, 900, 1600, 3000, 6000, 10000];
for (const m of marks) {
  const wait = m - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
  const name = `${lang}-${W}x${H}${calm ? '-calm' : ''}-load-${m}ms.png`;
  await page.screenshot({ path: fileURLToPath(new URL(name, OUT)) }).catch(e => console.log('shot failed', e.message));
  const state = await page.evaluate(() => ({ frame: !!document.querySelector('.lesson-load[data-frame]'), orbital: !!document.querySelector('.kit-orbital, .lesson-load:not([data-frame])'), auth: !!document.querySelector('.auth-state'), flow: !!document.querySelector('[data-flow]') })).catch(() => ({}));
  console.log(m, JSON.stringify(state), name);
}
const shifts = await page.evaluate(() => window.__shifts);
console.log('CLS', shifts.reduce((a, s) => a + s.v, 0).toFixed(4));
for (const s of shifts) console.log(JSON.stringify(s));
await browser.close();
