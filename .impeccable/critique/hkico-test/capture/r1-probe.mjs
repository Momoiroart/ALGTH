// R1: the lesson top bar's step pills at phone sizes (real app, own port, read-only: API writes answered 204 here).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5189';
const OUT = process.env.OUT || 'C:/Users/wee__/AppData/Local/Temp/claude-probe/r1'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const blocked = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
await page.route(/\/rest\/v1\/|\/functions\/v1\//, route => { const r = route.request(); if (['GET','HEAD','OPTIONS'].includes(r.method()) || /\/rpc\/(get_|platform_health|list_|my_)/.test(new URL(r.url()).pathname)) return route.continue(); blocked.push(r.method() + ' ' + new URL(r.url()).pathname); return route.fulfill({ status: 204, body: '' }); });
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
const lesson = process.env.LESSON;
if (!lesson) { await page.waitForTimeout(3000); console.log(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/learn/"]')].map(a => a.getAttribute('href')))].slice(0, 40).join('\n'))); await b.close(); process.exit(0); }
for (const [w, h] of (process.env.SIZES || '360x800,375x812,390x844').split(',').map(s => s.split('x').map(Number))) for (const lang of ['en', 'th']) {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${lesson}`); await page.waitForTimeout(5000);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const cell = document.querySelector('.kit-topbar-steps'); if (!cell) return 'no steps cell';
    const c = cell.getBoundingClientRect(); const ol = cell.querySelector('.py-map ol');
    const pills = [...cell.querySelectorAll('.py-map li')].map(li => { const r = li.getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}${r.right > c.right + 0.5 || r.left < c.left - 0.5 ? '!' : ''}`; });
    const ocs = ol && getComputedStyle(ol);
    return { cell: `${Math.round(c.left)}-${Math.round(c.right)} ${getComputedStyle(cell).overflowX}`, ol: ol ? `${Math.round(ol.getBoundingClientRect().left)}-${Math.round(ol.getBoundingClientRect().right)} ovx=${ocs.overflowX} sw=${ol.scrollWidth} cw=${ol.clientWidth}` : null, pills, doc: document.documentElement.scrollWidth - innerWidth, more: [cell.querySelector('.py-map')?.dataset.moreStart, cell.querySelector('.py-map')?.dataset.moreEnd], mask: ol && getComputedStyle(ol).maskImage.slice(0, 40), now: (() => { const n = cell.querySelector('.py-map li[data-now]'); if (!n) return null; const r = n.getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}`; })() };
  });
  console.log(w, lang, JSON.stringify(m));
  await page.screenshot({ path: `${OUT}/bar-${w}-${lang}.png`, clip: { x: 0, y: 0, width: w, height: 120 } });
}
console.log('blocked', blocked.length, [...new Set(blocked)].join(' '));
await b.close();
