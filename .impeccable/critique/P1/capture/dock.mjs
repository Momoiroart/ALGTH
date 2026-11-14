// Read-only probe: the phone/tablet action dock's box over time (height, max-height, status lines) and the trace zone's
// body height, after a cold open of the HKICO lesson. Presses nothing but sign-in. Env: SIZE=375x812, LANGX=en|th.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '375x812').split('x').map(Number);
const lang = process.env.LANGX || 'th';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.waitForTimeout(1500);
const select = page.locator('.language-switch select');
if (await select.count() && (await select.inputValue()) !== lang) { await select.selectOption(lang); await page.waitForTimeout(1500); }
await page.goto(`${BASE}${LESSON}`);
let last = '';
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(250); const m = 250 * (i + 1);
  const key = await page.evaluate(() => ['.kit-workspace-zone[data-zone=trace] .kit-zone-foot', '.kit-workspace-zone[data-zone=task] .kit-zone-foot', '.kit-workspace-zone[data-zone=task] .lf-dock-status'].map(sel => { const n = document.querySelector(sel); return n ? `${Math.round(n.getBoundingClientRect().height)}:${n.textContent.length}` : '-'; }).join('|'));
  if (key === last) continue; last = key;
  console.log(m, JSON.stringify(await page.evaluate(() => {
    const box = sel => { const n = document.querySelector(sel); if (!n) return null; const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return { y: Math.round(r.y), h: Math.round(r.height), maxH: s.maxHeight, minH: s.minHeight, ov: s.overflow }; };
    const st = document.querySelector('.kit-workspace-zone[data-zone=task] .lf-dock-status');
    const tf = document.querySelector('.kit-workspace-zone[data-zone=trace] .kit-zone-foot');
    const kids = tf ? [...tf.querySelectorAll('*')].filter(n => n.children.length === 0 || n.tagName === 'P' || n.tagName === 'H3').slice(0, 14).map(n => `${n.tagName.toLowerCase()}.${String(n.className).split(' ')[0]}:${Math.round(n.getBoundingClientRect().height)}:${(n.textContent || '').slice(0, 24)}`) : null;
    return { kids, foot: box('.kit-workspace-zone[data-zone=task] .kit-zone-foot'), dock: box('.kit-workspace-zone[data-zone=task] .lf-dock'), status: st ? { text: st.textContent, h: Math.round(st.getBoundingClientRect().height) } : null, traceBody: box('.kit-workspace-zone[data-zone=trace] .kit-zone-body'), traceFoot: box('.kit-workspace-zone[data-zone=trace] .kit-zone-foot'), task: box('.kit-workspace-zone[data-zone=task]') };
  })));
}
await browser.close();
