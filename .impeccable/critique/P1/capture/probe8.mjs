// Read-only: on step 1 (Guess, looked back at) at 1440 EN: what makes the page taller than the screen, and which text is
// under 16 px. Same safe path as capture-guess.mjs (the first done dot only views the step).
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
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
await page.locator('.kit-topbar .kit-step-node').first().click(); await page.waitForTimeout(2500);
const out = await page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const lines = [`doc ${document.documentElement.scrollHeight} vh ${innerHeight}`];
  // Everything whose bottom passes the screen, outermost first (not inside a scroller that clips it).
  const low = [...document.querySelectorAll('body *')].filter(vis).filter(e => e.getBoundingClientRect().bottom > innerHeight + 1);
  const outer = low.filter(e => !low.some(o => o !== e && o.contains(e)));
  for (const e of outer.slice(0, 12)) { const r = e.getBoundingClientRect(); lines.push(`LOW ${e.tagName.toLowerCase()}.${[...e.classList].join('.')} y${Math.round(r.top)}-${Math.round(r.bottom)} pos:${getComputedStyle(e).position}`); }
  const zone = document.querySelector('.kit-workspace-zone[data-zone=stage]');
  if (zone) { const r = zone.getBoundingClientRect(); lines.push(`stage zone y${Math.round(r.top)}-${Math.round(r.bottom)} scrollH ${zone.scrollHeight} clientH ${zone.clientHeight} ov ${getComputedStyle(zone).overflowY}`); }
  const ws = document.querySelector('.kit-workspace'); if (ws) { const r = ws.getBoundingClientRect(); lines.push(`workspace y${Math.round(r.top)}-${Math.round(r.bottom)} h${Math.round(r.height)}`); }
  const main = document.querySelector('main.app-content'); if (main) { const r = main.getBoundingClientRect(); const s = getComputedStyle(main); lines.push(`main y${Math.round(r.top)}-${Math.round(r.bottom)} padB ${s.paddingBottom}`); }
  for (const e of [...document.querySelectorAll('.app-frame > *, .app-body > *')]) { const r = e.getBoundingClientRect(); lines.push(`frame-child ${e.tagName.toLowerCase()}.${[...e.classList].join('.')} y${Math.round(r.top)}-${Math.round(r.bottom)} disp ${getComputedStyle(e).display}`); }
  const abs = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); const p = getComputedStyle(e).position; return r.bottom > 901 && (p === 'absolute' || p === 'fixed'); });
  for (const e of abs.slice(0, 20)) { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); lines.push(`ABS ${e.tagName.toLowerCase()}.${[...e.classList].join('.')} y${Math.round(r.top)}-${Math.round(r.bottom)} h${Math.round(r.height)} pos:${s.position} op:${s.opacity} vis:${s.visibility} oP:${e.offsetParent?.className?.slice?.(0,40)} txt:${(e.textContent||'').trim().slice(0,30)}`); }
  const small = [...document.querySelectorAll('.kit-workspace *, .kit-topbar *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16);
  for (const e of small.slice(0, 12)) lines.push(`SMALL ${parseFloat(getComputedStyle(e).fontSize)}px ${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${e.textContent.trim().slice(0, 40)}" in ${e.closest('[class]')?.parentElement?.className?.slice?.(0, 60)}`);
  return lines.join('\n');
});
console.log(out);
await browser.close();

