// C2 base template capture: the HKICO Scratch lesson (hkico-sc1-l1, Pong desert stage) for the stage-zone fix.
// Read-only: never presses Run, Check, Save, Submit or Next. Steps opened from their dots (view only).
// Usage: node stage.mjs <tag> [sizes e.g. 1440x900,375x812] [step]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('C:/prototype1/.worktrees/claude-base/platform/package.json');
const { chromium } = require('@playwright/test');
const [tag = 'b0', sizesArg, stepArg] = process.argv.slice(2);
const OUT = new URL('./shots', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5199';
const LESSON = process.env.LESSON || '/learn/lesson/f1700000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000007&unit=e1700000-0000-4000-8000-000000000001';
const SIZES = (sizesArg || '2560x1440,1920x1080,1440x900,1366x768,768x1024,375x812').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(`${BASE}/login`);
await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button');
if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.waitForTimeout(1500);
const measure = () => page.evaluate(() => {
  const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const stage = document.querySelector('.kit-stage'), canvas = document.querySelector('.kit-stage-canvas');
  const fig = document.querySelector('.kit-stage-canvas .sprite-stage, .kit-stage-canvas canvas, .kit-stage-canvas svg');
  const texts = [...(canvas?.querySelectorAll('h3, p') ?? [])].filter(e => e.getBoundingClientRect().height > 0).map(e => e.textContent.trim().slice(0, 40));
  // How much of the game picture is inside the canvas box (cut = part below or right of the canvas's visible box).
  const cr = canvas?.getBoundingClientRect(), fr = fig?.getBoundingClientRect();
  const cut = cr && fr ? { bottom: Math.max(0, Math.round(fr.bottom - cr.bottom)), right: Math.max(0, Math.round(fr.right - cr.right)) } : null;
  return { stage: R(stage), canvas: R(canvas), game: R(fig), widthShare: cr && fr ? +(fr.width / cr.width).toFixed(2) : null, cut, texts,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const results = {};
for (const [w, h] of SIZES) for (const lang of ['th', 'en']) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(6000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  // The phone bar shows "Step x of y" with the dots hidden: press the dot from script (view only, as a tap would).
  if (stepArg) { await page.locator('.kit-step-node').nth(Number(stepArg) - 1).evaluate(b => b.click()); await page.waitForTimeout(2500); }
  const name = `${w}x${h}-${lang}${stepArg ? `-s${stepArg}` : ''}-${tag}`;
  await page.screenshot({ path: `${OUT}/${name}.png` });
  results[name] = await measure();
  console.log(name, JSON.stringify(results[name]));
  if (w === 1440 && lang === 'en') {
    const focusBtn = page.locator('.kit-focus-btn');
    if (await focusBtn.count()) {
      await focusBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/1440x900-en-focus-${tag}.png` });
      await focusBtn.click();
      await page.waitForTimeout(400);
    }
  }
}
fs.writeFileSync(`${OUT}/measure-${tag}.json`, JSON.stringify({ results, errors }, null, 1));
console.log('errors', errors.length);
await browser.close();
