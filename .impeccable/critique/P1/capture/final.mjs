// Read-only capture of P1 after fixes 1-11 (claude/t1-p1-fix), the 20 score-sheet views: Write (where the demo student
// is) and Guess (step 1 looked back at from its dot), 5 sizes, TH and EN. Never presses Run, Check, Save, Next or an
// answer; Esc closes the tour. At 375 the dots are hidden behind the phone counter, so the first dot is clicked by
// script there: the same look-back the dot does at other sizes (show() saves nothing for a step already right).
// Language via localStorage only (device, not the profile).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots/final';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = (process.env.SIZES || '1920x1080,1440x900,1366x768,768x1024,375x812').split(',').map(s => s.split('x').map(Number));
const results = {};
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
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
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const small = [...document.querySelectorAll('button, a[href], select, summary')].filter(vis).map(e => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30), r: R(e) })).filter(c => c.r[3] < 48 || c.r[2] < 48);
  const tiny = [...document.querySelectorAll('body *:not(svg *)')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.blocklySvg, .blocklyFlyout, .blocklyToolboxDiv')).map(e => parseFloat(getComputedStyle(e).fontSize)).filter(s => s < 16).length;
  return {
    scrollW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, scrollH: document.documentElement.scrollHeight, vh: innerHeight,
    appHeader: R(document.querySelector('header.app-topbar')), kitTopbar: R(document.querySelector('.kit-topbar')),
    now: document.querySelector('.kit-step[data-state=now] .kit-step-label')?.textContent, counter: document.querySelector('.kit-stepper-count')?.textContent,
    canvas: R(document.querySelector('.kit-stage-canvas')), dock: R(document.querySelector('.lf-dock')), goal: R(document.querySelector('.pc-goal')),
    moreEnd: !!document.querySelector('.block-editor[data-more-end]'), webgl: !!document.querySelector('.kit-stage-canvas canvas'),
    small, tiny,
  };
});

for (const [w, h] of SIZES) for (const lang of ['th', 'en']) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`);
  await page.locator('.kit-workspace').waitFor({ timeout: 45000 }); await page.waitForTimeout(5000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  const name = `${w}x${h}-${lang}`;
  results[name] = await measure();
  await page.screenshot({ path: `${OUT}/${name}.png` });
  const dot = page.locator('.kit-topbar .kit-step-node').first();
  if (await dot.isVisible().catch(() => false)) await dot.click(); else await dot.dispatchEvent('click');
  await page.waitForTimeout(3000);
  results[`${name}-guess`] = await measure();
  await page.screenshot({ path: `${OUT}/${name}-guess.png` });
  const m = results[name], g = results[`${name}-guess`];
  console.log(name, 'scrollW', m.scrollW, m.vw, 'small', m.small.length, g.small.length, 'tiny', m.tiny, g.tiny, 'canvas', m.canvas?.join(','), '/', g.canvas?.join(','), 'dock', m.dock?.[3], 'goal', m.goal?.[3], 'more', m.moreEnd, 'guessNow', g.now, g.counter, 'appHeader', !!m.appHeader && m.appHeader[3] > 0);
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
await browser.close();
