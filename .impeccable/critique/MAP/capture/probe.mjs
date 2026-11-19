// MAP probe: where the sea map's signs stand over time after open (synthetic demo.qa.c05; writes held).
// Usage: node probe.mjs <width> <height> [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '768', h = '1024', port = '5175'] = process.argv.slice(2);
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: +w, height: +h }, locale: 'en-US' })).newPage();
await page.route(/\/rest\/v1\/|\/functions\/v1\//, (route) => {
  const req = route.request();
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || /\/rpc\/(get_my_course_map|platform_health|get_my_highlights)$/.test(new URL(req.url()).pathname)) return route.continue();
  return route.fulfill({ status: 204, body: '' });
});
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill(process.env.STUDENT || 'demo.student.b');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
page.on('console', msg => { if (msg.type() === 'error' || msg.type() === 'warning') console.log('console', msg.type(), msg.text().slice(0, 200)); });
await page.goto(`${BASE}/learn/courses`);
const t0 = Date.now();
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(1500);
  const s = await page.evaluate(() => [...document.querySelectorAll('.kit-map-stop')].map(el => { const b = el.getBoundingClientRect();
    return `${el.querySelector('.kit-map-stop-mark')?.textContent}:${el.hasAttribute('data-pin') ? 'pin' : el.hasAttribute('data-compact') ? 's' : 'f'}${el.style.getPropertyValue('--kit-map-lift') ? '^' + el.style.getPropertyValue('--kit-map-lift') : ''}@${Math.round(b.left)},${Math.round(b.top)}`; }).join(' '));
  const mode = await page.evaluate(() => { const st = document.querySelector('.course-sea-stage'); const b = st?.getBoundingClientRect();
    return `${st?.getAttribute('data-mode')} ready=${st?.getAttribute('data-ready')} stage=${Math.round(b?.width ?? 0)}x${Math.round(b?.height ?? 0)} canvas=${document.querySelectorAll('.course-sea-stage canvas').length} pills=${document.querySelectorAll('.desert-map-pill').length}`; });
  console.log(((Date.now() - t0) / 1000).toFixed(1), mode, s);
  if (i === 2) await page.screenshot({ path: 'shots/probe-early.png' });
  if (i === 7) { await page.screenshot({ path: 'shots/probe.png' }); console.log('-- picture taken'); }
}
await browser.close();
