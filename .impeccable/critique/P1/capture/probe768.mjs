// Read-only probe: the 3D trail's boxes at 768x1024 (why the canvas outgrows the scene slot). Presses nothing but sign-in.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: +(process.env.VW || 768), height: +(process.env.VH || 1024) } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(4000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
await page.waitForSelector('.trek-wait[data-done]', { timeout: 25000 }).catch(() => undefined);
console.log(JSON.stringify(await page.evaluate(() => {
  const box = (sel) => { const n = document.querySelector(sel); if (!n) return null; const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return { w: Math.round(r.width), h: Math.round(r.height), cls: n.className, width: s.width, height: s.height, ct: s.containerType, pos: s.position }; };
  const el = document.querySelector('.trek .sprite-stage'), sizer = document.querySelector('.trek .stage3d-sizer');
  const rules = [];
  const walk = (list, media) => { for (const r of list) { if (r.cssRules && !r.selectorText) { if (!r.media || matchMedia(r.media.mediaText).matches) walk(r.cssRules, r.media?.mediaText || media); continue; } if (!r.selectorText) continue; for (const n of [el, sizer]) { try { if (n && n.matches(r.selectorText) && /width|height|aspect/.test(r.style.cssText)) rules.push([n === el ? 'stage' : 'sizer', media || '', r.selectorText.slice(0, 160), r.style.cssText.slice(0, 160)]); } catch {} } } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, ''); } catch {} }
  console.log('x');
  return { lf: !!document.querySelector('.lf-stage .trek'), inline: el?.getAttribute('style'), sizerTag: sizer?.tagName, sizerInline: sizer?.getAttribute('style'), rules, boxes: ['.kit-stage-canvas', '.kit-stage-canvas > :first-child', '.py-scene', '.py-scene > .py-say', '.trek', '.trek-3d', '.trek .sprite-stage', '.trek .stage3d-sizer', '.trek canvas'].map(sel => [sel, box(sel)]) };
}), null, 1));
await browser.close();
