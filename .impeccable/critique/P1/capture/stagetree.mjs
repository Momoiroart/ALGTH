// Read-only probe (Relief 14 Nov P1 #2): the boxes inside the stage canvas on the Guess step (opened from its dot).
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '1366x768').split('x').map(Number);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const lang of (process.env.LANGS || 'en,th').split(',')) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  if (process.env.STEP !== '0') { await page.locator('.kit-step-node').nth(Number(process.env.STEP || 1) - 1).click(); await page.waitForTimeout(2500); }
  const tree = await page.evaluate(() => {
    const root = document.querySelector('.kit-stage-canvas'); if (!root) return null;
    const out = [];
    const walk = (el, d) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); if (r.height > 0 && d < 6) out.push(`${'  '.repeat(d)}${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(' ').slice(0, 3).join('.')} y${Math.round(r.top)} h${Math.round(r.height)} w${Math.round(r.width)} pos:${cs.position}`); if (d < 5) [...el.children].forEach(c => walk(c, d + 1)); };
    walk(root, 0); return out;
  });
  console.log(lang, '\n' + (tree ?? ['no stage']).join('\n'));
}
await browser.close();
