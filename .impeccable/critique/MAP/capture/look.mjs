// MAP: the course maps as a student sees them. Signs in as a synthetic student (STUDENT, default demo.student.b), opens the all-courses sea and the HKICO
// course, and takes the screen on open (no scroll) plus the full page. Every write is held and logged; reads pass.
// Usage: node look.mjs <width> <height> <en|th> [port] [tag] [scale] [light|dark]   (scale 2 = TV 3840x2160 at 200%; tag 'flat' = calm motion)
// Dark: the student's saved theme is not changed (that would be a write); the page's data-theme is set to dark after load.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1366', h = '768', lang = 'en', port = '5175', tag = 'live', scale = '1', theme = 'light'] = process.argv.slice(2);
const z = Number(scale);
const size = (z === 1 ? `${w}x${h}` : `${w}x${h}z${Math.round(z * 100)}`) + (theme === 'dark' ? 'd' : '');
const OUT = 'D:/prototype1/.worktrees/claude-map-fix/.impeccable/critique/MAP/capture/shots';
mkdirSync(OUT, { recursive: true });
const BASE = `http://127.0.0.1:${port}`;
const HKICO = 'd1000000-0000-4000-8000-000000000005';
// The machine's own GPU: without it the 3D sea's speed probe finds headless software drawing too slow (Lite) and the map
// falls back to its flat version some seconds after open. Tag 'flat' asks for calm motion, which opens the flat version
// at once (the same one a slow device or a speed-probe fail gets).
const flat = tag === 'flat';
const browser = await chromium.launch(flat ? {} : { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z, colorScheme: theme, locale: 'en-US', ...(flat ? { reducedMotion: 'reduce' } : {}) })).newPage();
const blocked = [];
await page.route(/\/rest\/v1\/|\/functions\/v1\//, (route) => {
  const req = route.request();
  const path = new URL(req.url()).pathname;
  if (req.method() === 'GET' || req.method() === 'HEAD' || req.method() === 'OPTIONS') return route.continue();
  if (/\/rpc\/(get_my_course_map|platform_health|get_my_highlights)$/.test(path)) return route.continue();
  blocked.push(`${req.method()} ${path}`);
  return route.fulfill({ status: 204, body: '' });
});
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill(process.env.STUDENT || 'demo.student.b');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
const facts = {};
const shoot = async (name, url) => {
  await page.goto(`${BASE}${url}`); await page.waitForTimeout(9000);
  await page.evaluate(() => document.fonts.ready);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  if (theme === 'dark') { await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(500); }
  const v = `${name}-${size}-${lang}-${tag}`;
  // Measured first, at the same moment as the picture on open: the full-page picture resizes the window, and the map
  // lays its signs out again for that size.
  facts[name] = await measure();
  await page.screenshot({ path: `${OUT}/${v}.png` });
  const after = await measure();
  if (JSON.stringify(after.signs) !== JSON.stringify(facts[name].signs)) facts[name].signsAfterPicture = after.signs;
  await page.screenshot({ path: `${OUT}/${v}-full.png`, fullPage: true });
};
const measure = () => page.evaluate(() => {
    const doc = document.documentElement;
    const map = document.querySelector('.kit-map, .island-chart');
    const r = map?.getBoundingClientRect();
    const stage = document.querySelector('.kit-map-stage, .module-voyage-world')?.getBoundingClientRect();
    // What sticks out past the right edge (outermost first; inside a scroll row does not count).
    const wide = [...document.querySelectorAll('body *')].filter(el => {
      const box = el.getBoundingClientRect(); if (box.right <= doc.clientWidth + 1 || box.width === 0) return false;
      for (let up = el.parentElement; up; up = up.parentElement) { const s = getComputedStyle(up); if (/auto|scroll|hidden|clip/.test(s.overflowX)) return false; }
      return true;
    }).slice(0, 5).map(el => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} right=${Math.round(el.getBoundingClientRect().right)}`);
    // Signs that rise past the stage's top or bottom.
    const clipped = stage ? [...document.querySelectorAll('.kit-map-stop')].filter(el => { const b = el.getBoundingClientRect(); return b.top < stage.top - 1 || b.bottom > stage.bottom + 1; }).map(el => el.textContent?.slice(0, 24)) : [];
    // Signs that cover each other (their boxes meet), by number; and each sign's box and form.
    const stops = [...document.querySelectorAll('.kit-map-stop')].map(el => ({ n: el.querySelector('.kit-map-stop-mark')?.textContent || '✓', b: el.getBoundingClientRect(),
      form: el.hasAttribute('data-pin') ? 'pin' : el.hasAttribute('data-compact') ? 'short' : 'full', lift: el.style.getPropertyValue('--kit-map-lift') || '', align: el.style.getPropertyValue('--kit-map-align') }));
    const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const overlaps = stops.flatMap((a, i) => stops.slice(i + 1).filter(b => meet(a.b, b.b)).map(b => `${a.n}x${b.n}`));
    // The flat map's "Pong is here" pill must not cover a sign either.
    const pill = document.querySelector('.kit-map-here-pill')?.getBoundingClientRect();
    if (pill) overlaps.push(...stops.filter(s => meet(pill, s.b)).map(s => `here x${s.n}`));
    const signs = stops.map(s => `${s.n}:${s.form}${s.lift ? ` lift ${s.lift}` : ''} @${s.align} [${Math.round(s.b.left)},${Math.round(s.b.top)},${Math.round(s.b.right)},${Math.round(s.b.bottom)}]`);
    const under48 = [...document.querySelectorAll('.kit-map button, .kit-map a[href], .course-sea-open, .kit-map-bar a, .kit-map-bar button')].filter(t => t.getClientRects().length && !t.closest('.kit-sr'))
      .map(t => ({ t: (t.textContent || t.getAttribute('aria-label') || '').trim().slice(0, 20), r: t.getBoundingClientRect() })).filter(o => o.r.width < 47.5 || o.r.height < 47.5).map(o => `${o.t} ${Math.round(o.r.width)}x${Math.round(o.r.height)}`);
    const small = [...document.querySelectorAll('.kit-map *')].filter(n => !n.closest('.kit-sr') && n.getClientRects().length && [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(n).fontSize) < 14).map(n => n.textContent.trim().slice(0, 16)).slice(0, 5);
    const bar = document.querySelector('.kit-map-bar')?.getBoundingClientRect();
    const go = document.querySelector('.kit-map-go')?.getBoundingClientRect();
    return { under48, small, barInView: bar ? Math.round(bar.bottom) <= innerHeight : null, goInView: go ? Math.round(go.bottom) <= innerHeight : null, bar: bar ? [Math.round(bar.top), Math.round(bar.bottom)] : null, scrollH: doc.scrollHeight, overflowX: doc.scrollWidth - doc.clientWidth, map: r ? [Math.round(r.top), Math.round(r.bottom)] : null,
      stage: stage ? [Math.round(stage.top), Math.round(stage.bottom), Math.round(stage.height)] : null, viewH: innerHeight, wide, clipped, overlaps, signs };
  });
await shoot('courses', '/learn/courses');
await shoot('hkico', `/learn/courses?course=${HKICO}`);
writeFileSync(`${OUT}/facts-${size}-${lang}-${tag}.json`, JSON.stringify({ facts, blocked }, null, 1));
console.log(JSON.stringify({ facts, blocked }));
await browser.close();
