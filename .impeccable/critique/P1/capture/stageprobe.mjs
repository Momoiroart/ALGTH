// Read-only probe on the Guess step (looked back at, nothing saved): what sits at a point, and which words are under 16 px.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [X, Y] = (process.env.PT || '1240,975').split(',').map(Number);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), process.env.LANG2 || 'th');
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
await page.locator('.kit-topbar .kit-step-node').first().click(); await page.waitForTimeout(2500);
await page.setViewportSize({ width: Number(process.env.W || 1920), height: Number(process.env.H || 1080) }); await page.waitForTimeout(2500);
console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-zone=stage], .kit-stage, .lf-stage')].map(z => ({ z: z.className + ' h=' + Math.round(z.getBoundingClientRect().height) + ' bottom=' + Math.round(z.getBoundingClientRect().bottom) + ' sh=' + z.scrollHeight + ' ch=' + z.clientHeight + ' ov=' + getComputedStyle(z).overflowY, kids: [...z.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && ['auto','scroll','hidden'].includes(getComputedStyle(e).overflowY)).map(e => e.className.toString().split(' ')[0] + ' sh=' + e.scrollHeight + ' ch=' + e.clientHeight + ' ov=' + getComputedStyle(e).overflowY + ' more=' + e.hasAttribute('data-more')) })))));
console.log(JSON.stringify(await page.evaluate(([x, y]) => {
  const at = document.elementsFromPoint(x, y).slice(0, 5).map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().split(/\s+/).slice(0, 3).join('.')} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pos=${getComputedStyle(e).position}`; });
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const small = [...document.querySelectorAll('.kit-workspace *')].filter(e => e.childElementCount === 0 && (e.textContent || '').trim() && vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16)
    .map(e => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} ${getComputedStyle(e).fontSize} "${e.textContent.trim().slice(0, 24)}"`);
  return { at, small: [...new Set(small)].slice(0, 20) };
}, [X, Y]), null, 1));
await browser.close();


