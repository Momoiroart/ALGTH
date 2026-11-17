// Read-only capture of P1 on step 1 (Guess), the mock's own state (the program list and the answer choices), at the five
// gate sizes, TH and EN. The demo account resumes on Fix; the first (done) dot only views step 1 again: show() saves
// nothing when it looks back at a step already right (no persist call). Never presses Run, Check, Next or an answer.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [375, 812]];
const results = {};
const browser = await chromium.launch({ args: (process.env.GPU || '--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11').split(' ') });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(2000);
const measure = () => page.evaluate(() => {
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const small = [...document.querySelectorAll('button, a[href], select, summary')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30));
  const text = [...document.querySelectorAll('.kit-workspace *')].filter(e => e.childElementCount === 0 && (e.textContent || '').trim() && vis(e)).map(e => parseFloat(getComputedStyle(e).fontSize));
  return {
    doc: { scrollH: document.documentElement.scrollHeight, vh: innerHeight, scrollW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth },
    now: document.querySelector('.kit-step[data-state=now] .kit-step-label')?.textContent, counter: [...document.querySelectorAll('.kit-stepper-count')].filter(vis).map(e => e.textContent),
    heading: document.querySelector('.kit-step-heading, .lf-steps-head')?.textContent?.trim().slice(0, 60),
    choices: [...document.querySelectorAll('.py-choice label')].filter(vis).length, canvas: R(document.querySelector('.kit-stage-canvas')), gl: document.querySelectorAll('.lf-stage canvas').length,
    dock: R(document.querySelector('.lf-dock')), stageFoot: [...document.querySelectorAll('.kit-workspace-zone[data-zone=stage] .kit-zone-foot, .kit-workspace-zone[data-zone=stage] .kit-zone-body')].map(e => ({ c: e.className, sh: e.scrollHeight, ch: e.clientHeight })), stepHead: document.querySelector('.lf-step')?.textContent, smallTargets: small, minText: Math.min(...text),
  };
});
for (const lang of ['th', 'en']) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  await page.locator('.kit-topbar .kit-step-node').first().click(); await page.waitForTimeout(2500);
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(2500);
    await page.evaluate(() => window.scrollTo(0, 0));
    const name = `${w}x${h}-${lang}-guess`;
    results[name] = await measure();
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log(name, JSON.stringify(results[name]));
  }
}
fs.writeFileSync(`${OUT}/measure-guess.json`, JSON.stringify(results, null, 2));
await browser.close();
