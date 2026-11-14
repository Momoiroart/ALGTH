// Probe: what makes the phone page wider than the screen (reads only; writes held).
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
await page.route(/\/rest\/v1\/|\/functions\/v1\//, (route) => {
  const req = route.request(); const path = new URL(req.url()).pathname;
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || /\/rpc\/(get_my_course_map|platform_health|get_my_highlights)$/.test(path)) return route.continue();
  return route.fulfill({ status: 204, body: '' });
});
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.qa.c05');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.goto(`${BASE}/learn/courses?course=d1000000-0000-4000-8000-000000000005`); await page.waitForTimeout(9000);
console.log(JSON.stringify(await page.evaluate(() => {
  const doc = document.documentElement;
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect();
    if (b.right > doc.clientWidth + 1 && b.width > 0) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} L=${Math.round(b.left)} R=${Math.round(b.right)} ox=${getComputedStyle(el).overflowX} pos=${getComputedStyle(el).position}`);
  }
  // Drill down: the child whose clipping brings the page back to the screen's width is the culprit's ancestor.
  const path = [];
  let at = document.body;
  for (let depth = 0; depth < 30; depth++) {
    let found = null;
    for (const child of at.children) {
      const was = child.style.overflow; child.style.overflow = 'clip';
      const sw = doc.scrollWidth; child.style.overflow = was;
      if (sw <= doc.clientWidth + 1) { found = child; break; }
    }
    if (!found) {
      path.push('children: ' + [...at.children].map(child => { const b = child.getBoundingClientRect(); return `${child.tagName.toLowerCase()}.${[...child.classList].join('.')} R=${Math.round(b.right)} sw=${child.scrollWidth} pos=${getComputedStyle(child).position} ox=${getComputedStyle(child).overflowX}`; }).join(' | '));
      break;
    }
    const b = found.getBoundingClientRect();
    path.push(`${found.tagName.toLowerCase()}.${[...found.classList].join('.')} L=${Math.round(b.left)} R=${Math.round(b.right)} W=${Math.round(b.width)} sw=${found.scrollWidth} ox=${getComputedStyle(found).overflowX}`);
    at = found;
  }
  const placed = [...document.querySelectorAll('body *')].filter(el => /absolute|fixed/.test(getComputedStyle(el).position) && el.getBoundingClientRect().right > doc.clientWidth + 1)
    .map(el => { const b = el.getBoundingClientRect(); const op = el.offsetParent; return `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} L=${Math.round(b.left)} R=${Math.round(b.right)} T=${Math.round(b.top)} pos=${getComputedStyle(el).position} cb=${op ? op.tagName.toLowerCase() + '.' + [...op.classList].join('.') : 'none'}`; });
  path.push(...placed.slice(0, 15));
  return { sw: doc.scrollWidth, bodyOx: getComputedStyle(document.body).overflowX, htmlOx: getComputedStyle(doc).overflowX, path };
}), null, 1));
await browser.close();
