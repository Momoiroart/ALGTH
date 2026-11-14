// Read-only: measures the Blockly editor on the current step (scale, block text size, program vs view width). No presses.
// SIZES=1366x768 node blockfit.mjs
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = (process.env.SIZES || '1366x768').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const [w, h] of SIZES) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6500);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  const m = await page.evaluate(() => {
    const svg = document.querySelector('.block-editor .blocklySvg'); const t = document.querySelector('.block-editor .blocklyBlockCanvas .blocklyText');
    const canvas = [...document.querySelectorAll('.block-editor .blocklyBlockCanvas')].sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]; const tb = document.querySelector('.block-editor .blocklyToolboxDiv, .block-editor .blocklyToolbox');
    const r = (el) => el && el.getBoundingClientRect();
    return { svg: r(svg) && [Math.round(r(svg).left), Math.round(r(svg).width)], toolbox: r(tb) && Math.round(r(tb).right), blocks: r(canvas) && [Math.round(r(canvas).left), Math.round(r(canvas).right)],
      textPx: t && Math.round(r(t).height * 10) / 10, font: t && getComputedStyle(t).fontSize, transform: canvas && canvas.getAttribute('transform') };
  });
  console.log(`${w}x${h}`, JSON.stringify(m));
}
await browser.close();
