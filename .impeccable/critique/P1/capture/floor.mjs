// Read-only probe for gate fixes 8 and 9: lists Thai text under line-height 1.5 and learner targets under 48 px,
// on the open step and on every done step reached from the top-bar stepper. Presses nothing but sign-in and the stepper.
// Env: SIZE=1440x900, LANGX=th|en.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '1440x900').split('x').map(Number);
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
await page.waitForSelector('.kit-workspace-zone[data-zone=task]', { timeout: 30000 });
await page.waitForTimeout(6000);
const scan = () => page.evaluate(() => {
  const seen = (n) => { const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const name = (n) => `${n.tagName.toLowerCase()}${n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const lh = []; const thai = /[\u0E00-\u0E7F]/;
  for (const n of document.querySelectorAll('body *')) {
    if (!seen(n) || n.closest('.blocklySvg,svg,canvas')) continue;
    const own = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.nodeValue).join('').trim();
    if (!own || !thai.test(own)) continue;
    const s = getComputedStyle(n); const fs = parseFloat(s.fontSize); const l = s.lineHeight === 'normal' ? NaN : parseFloat(s.lineHeight) / fs;
    if (!(l >= 1.495)) lh.push(`${name(n)} lh=${Number.isNaN(l) ? 'normal' : l.toFixed(2)} fs=${fs} "${own.slice(0, 28)}"`);
  }
  const small = [];
  for (const n of document.querySelectorAll('button, a[href], select, input, summary, [role=tab], [role=button]')) {
    if (!seen(n) || n.closest('.blocklySvg,.blocklyToolboxDiv,.blocklyWidgetDiv')) continue;
    const r = n.getBoundingClientRect(); if (r.width < 48 || r.height < 48) small.push(`${name(n)} in ${name(n.parentElement)} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} "${(n.getAttribute('aria-label') || n.textContent || '').trim().slice(0, 24)}"`);
  }
  return { lh: [...new Set(lh)], small: [...new Set(small)] };
});
const out = { open: await scan() };
if (process.env.SHOT) await page.screenshot({ path: `shots/floor-${W}-${lang}.png` });
out.blocks = await page.evaluate(() => { const svg = document.querySelector('.blocklySvg'); const rs = [...document.querySelectorAll('.blocklyBlockCanvas .blocklyPath')].map(p => p.getBoundingClientRect()).filter(r => r.width); const c = rs.length && { getBoundingClientRect: () => ({ left: Math.min(...rs.map(r => r.left)), right: Math.max(...rs.map(r => r.right)) }) }; const tb = document.querySelector('.blocklyToolboxDiv, .blocklyToolbox'); if (!svg || !c) return null; const s = svg.getBoundingClientRect(); const b = c.getBoundingClientRect(); return { svg: [Math.round(s.left), Math.round(s.right)], blocks: [Math.round(b.left), Math.round(b.right)], toolbox: tb ? Math.round(tb.getBoundingClientRect().width) : null, over: Math.round(b.right - s.right) }; });
out.tabs = await page.evaluate(() => [...document.querySelectorAll('.trace-tool')].map(n => { const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return `${n.textContent} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} lh=${(parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(2)} vis=${s.visibility}/${s.display}`; }));
const steps = page.locator('.kit-stepper button.kit-step-node');
const count = await steps.count();
for (let i = 0; i < count; i++) {
  const b = steps.nth(i); if (!(await b.isVisible().catch(() => false))) continue;
  const label = (await b.textContent()).trim().slice(0, 20);
  await b.click(); await page.waitForTimeout(1500);
  out[`step ${i + 1} ${label}`] = await scan();
  if (process.env.SHOT) await page.screenshot({ path: `shots/floor-${W}-${lang}-step${i + 1}.png` });
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
