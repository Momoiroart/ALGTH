// Read-only probe: what draws the thin vertical line left of Back in the trace zone's foot? Presses only sign-in.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.goto(`${BASE}${LESSON}`);
await page.waitForSelector('.kit-workspace-zone[data-zone=task]', { timeout: 30000 });
await page.waitForTimeout(6000);
console.log(JSON.stringify(await page.evaluate(() => {
  const foot = document.querySelector('.kit-zone .kit-zone-foot'); if (!foot) return 'no foot';
  const out = [];
  for (const n of [foot, ...foot.querySelectorAll('*')]) {
    const s = getComputedStyle(n); const r = n.getBoundingClientRect();
    const b = ['Left', 'Right', 'Top'].filter(k => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none').map(k => `${k}:${s[`border${k}Width`]} ${s[`border${k}Color`]}`);
    if (b.length || r.width < 6) out.push(`${n.tagName.toLowerCase()}.${String(n.className).trim().split(/\s+/).slice(0, 3).join('.')} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${b.join(' ')} text="${(n.textContent || '').trim().slice(0, 20)}"`);
  }
  return { html: foot.innerHTML.slice(0, 600), out };
}), null, 1));
await browser.close();
