// Read-only: the stage zone's tree (sizes, display, overflow) at 1440 and 1920.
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
for (const [w, h] of [[1440, 900], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  const out = await page.evaluate(() => {
    const z = document.querySelector('.kit-workspace-zone[data-zone=stage]');
    const lines = [];
    const walk = (x, depth) => {
      if (depth > 9) return;
      const r = x.getBoundingClientRect(), s = getComputedStyle(x);
      if (r.height === 0 && r.width === 0) return;
      lines.push(`${'  '.repeat(depth)}${x.tagName.toLowerCase()}.${[...x.classList].join('.')} y${Math.round(r.top)}-${Math.round(r.bottom)} w${Math.round(r.width)} disp:${s.display} pos:${s.position} ov:${s.overflow} flex:${s.flex}`);
      if (x.tagName === 'CANVAS' || x.tagName === 'svg') return;
      for (const c of x.children) walk(c, depth + 1);
    };
    walk(z, 0);
    for (const sel of ['.lf-stage .pc-game', '.lf-stage .pc-ev-line', '.lf-stage .pc-game > ul']) {
      const x = document.querySelector(sel); if (!x) continue; const s = getComputedStyle(x);
      lines.unshift(`${sel}: rows=${s.gridTemplateRows} h=${s.height} mar=${s.margin} pad=${s.padding} top=${s.top} tf=${s.transform} trans=${s.translate} pos=${s.position} alignC=${s.alignContent} row=${s.gridRow}`);
    }
    return JSON.stringify(document.documentElement.dataset) + '\n' + lines.join('\n');
  });
  console.log(`=== ${w}x${h}\n${out}`);
}
await browser.close();
