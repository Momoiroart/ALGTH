// Read-only capture of the rebuilt P1 (HKICO step lesson in the kit zones) for Claude's self-score sheet.
// Never presses Run, Check, Save, Submit, Next or any data-writing button. Tour dismissed with Esc only.
// Language via localStorage 'algorithmics.language' (device-only, no server write).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = process.env.SIZES ? process.env.SIZES.split(',').map(s => s.split('x').map(Number)) : [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [375, 812]];
const VIEWS = SIZES.flatMap(([w, h]) => ['th', 'en'].map(lang => ({ name: `${w}x${h}-${lang}`, w, h, lang }))).filter(v => !process.env.ONLY || process.env.ONLY.split(',').includes(v.name));
const results = {};
const browser = await chromium.launch({ args: (process.env.GPU || '--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11').split(' ') });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
const page = await ctx.newPage();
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
await page.waitForTimeout(2000);

const measure = () => page.evaluate(() => {
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const q = (s) => document.querySelector(s);
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; };
  const ctl = [...document.querySelectorAll('button, a[href], select, summary')].filter(vis);
  const small = ctl.map(e => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30), ...R(e) })).filter(c => c.h < 44 || c.w < 44);
  const dock = q('.kit-dock, .lf-dock');
  const zones = [...document.querySelectorAll('.kit-zone')].map(z => ({ label: z.getAttribute('aria-label') || z.querySelector('h2')?.textContent?.trim().slice(0, 20), ...R(z) }));
  const counters = [...document.querySelectorAll('.kit-stepper-count')].filter(vis).length;
  const thai = [...document.querySelectorAll('.kit-zone p, .kit-zone dd')].find(e => /[\u0E00-\u0E7F]/.test(e.textContent || ''));
  return {
    doc: { scrollH: document.documentElement.scrollHeight, vh: innerHeight, scrollW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, lang: document.documentElement.lang },
    topbar: R(q('header.app-topbar')), kitTopbar: R(q('.kit-topbar')), stepper: R(q('.kit-stepper')), steps: [...document.querySelectorAll('.kit-step-node')].filter(vis).map(e => R(e)),
    zones, stage: R(q('.kit-stage')), canvas: R(q('.kit-stage-canvas')), dock: R(dock), dockTopFromBottom: dock ? Math.round(innerHeight - dock.getBoundingClientRect().top) : null,
    editor: R(q('.block-editor, .cm-editor')), counters, small,
    thai: thai ? { lh: getComputedStyle(thai).lineHeight, fs: getComputedStyle(thai).fontSize, ff: getComputedStyle(thai).fontFamily.slice(0, 40) } : null,
    tour: !!q('section.page-tour'),
  };
});

for (const v of VIEWS) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), v.lang);
  await page.setViewportSize({ width: v.w, height: v.h });
  await page.goto(`${BASE}${LESSON}`);
  await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  // STEP=1 opens that step from its dot (as Relief's gate does for "guess"); a dot only moves the view, it writes nothing.
  if (process.env.STEP) { await page.locator('.kit-step-node').nth(Number(process.env.STEP) - 1).click(); await page.waitForTimeout(2500); }
  const m = await measure();
  await page.screenshot({ path: `${OUT}/${v.name}${process.env.STEP ? `-step${process.env.STEP}` : ''}.png` });
  results[v.name] = m;
  console.log(v.name, JSON.stringify({ doc: m.doc, kitTopbar: m.kitTopbar, zones: m.zones.length, dock: m.dock, dockTop: m.dockTopFromBottom, canvas: m.canvas, counters: m.counters, small: m.small.length }));
}
const old = process.env.ONLY && fs.existsSync(`${OUT}/measure.json`) ? JSON.parse(fs.readFileSync(`${OUT}/measure.json`, 'utf8')) : {};
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify({ ...old, ...results }, null, 2));
await browser.close();
