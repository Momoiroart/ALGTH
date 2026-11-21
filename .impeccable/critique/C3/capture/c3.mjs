// C3 Coding Knight game zone capture. Read-only on the real lesson: arrow taps only, never finishes a stage (a win saves
// stars), never presses Finish. The win state is captured on the kit page demo (same GameZone + MoveDock pieces).
// Board fit for the bigger stages: the real stage-1 board's DOM is resized to 9x5 / 6x5 tiles in the page (measurement only).
// Usage: node c3.mjs [base]   -> shots/*.png + report.json
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5194';
const OUT = new URL('./shots/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const LESSON = '/learn/lesson/f1900000-0000-4000-8000-000000000101';
const SIZES = (process.env.SIZES ?? '1920x1080,1440x900,1366x768,768x1024,390x844,375x812').split(',').map(s => s.split('x').map(Number));
const LANGS = (process.env.LANGS ?? 'en,th').split(',');
const browser = await chromium.launch();
const report = [];

const measure = page => page.evaluate(() => {
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const scene = document.querySelector('.kit-gamezone-scene'); const slot = document.querySelector('.kit-gamezone-board-slot');
  const grid = document.querySelector('.kit-gamezone .kit-grid'); const dock = document.querySelector('.kit-gamezone-dock');
  const s = box(slot), g = box(grid);
  const keys = [...document.querySelectorAll('.kit-gamezone .kit-move-key')].map(k => ({ key: k.dataset.key, ...box(k), disabled: k.disabled }));
  const tile = box(document.querySelector('.kit-gamezone .kit-grid-tile'));
  const knight = box(document.querySelector('.kit-gamezone .kit-grid-knight'));
  const cut = [...document.querySelectorAll('button, a, p, h1, h2, h3, li')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).length;
  const small = [...document.querySelectorAll('button, a[href], [role=button]')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 48 || r.height < 48); }).map(el => (el.className || el.tagName).toString().slice(0, 40));
  return { scene: box(scene), slot: s, grid: g, dock: box(dock), tile, knight, keys,
    gridInsideSlot: !!(s && g && g.x >= s.x - 1 && g.y >= s.y - 1 && g.x + g.w <= s.x + s.w + 1 && g.y + g.h <= s.y + s.h + 1),
    knightOnGrid: !!(g && knight && knight.x >= g.x - 1 && knight.x + knight.w <= g.x + g.w + 1),
    dockBottomInView: dock ? Math.round(dock.getBoundingClientRect().bottom + scrollY) : null, viewportH: innerHeight, zoneTopDoc: scene ? Math.round(scene.getBoundingClientRect().top + scrollY) : null,
    pageOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, cut, small };
});
const resize = (page, cols, rows) => page.evaluate(([c, r]) => {
  const grid = document.querySelector('.kit-gamezone .kit-grid'); const tiles = grid.querySelector('.kit-grid-tiles');
  const first = tiles.firstElementChild;
  tiles.replaceChildren(...Array.from({ length: c * r }, () => first.cloneNode(true)));
  grid.style.setProperty('--cols', c); grid.style.setProperty('--rows', r);
}, [cols, rows]);

for (const lang of LANGS) for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
  await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
  const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
  const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(4000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  const skip = page.getByRole('button', { name: /Skip tour|à¸‚à¹‰à¸²à¸¡à¸„à¸³à¹à¸™à¸°à¸™à¸³/ });
  if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForTimeout(400); }
  await page.evaluate(() => window.scrollTo(0, 0));
  const tag = `${lang}-${w}x${h}`;
  const r = { tag, url: page.url(), hasZone: await page.locator('.kit-gamezone').count() };
  if (r.hasZone) {
    r.docLang = await page.evaluate(() => document.querySelector('.ck')?.getAttribute('lang'));
    await page.screenshot({ path: `${OUT}lesson-${tag}.png` });
    await page.locator('.kit-gamezone').scrollIntoViewIfNeeded();
    r.stage1 = await measure(page);
    await page.locator('.kit-gamezone').screenshot({ path: `${OUT}zone-${tag}.png` });
    // two taps right (no stage finishes in 2 taps: stage 1 needs 6): parallax layers move, dock unchanged
    const before = await page.evaluate(() => [...document.querySelectorAll('[data-depth]')].map(g => getComputedStyle(g).transform));
    await page.locator('.kit-move-key[data-key=right]').click(); await page.locator('.kit-move-key[data-key=right]').click();
    await page.waitForTimeout(700);
    r.layersMovedAfterTaps = await page.evaluate(b => [...document.querySelectorAll('[data-depth]')].map((g, i) => getComputedStyle(g).transform !== b[i]), before);
    r.afterTaps = await measure(page);
    for (const [c, rr] of [[9, 5], [6, 5]]) { await resize(page, c, rr); await page.waitForTimeout(200); r[`board${c}x${rr}`] = await measure(page); await page.locator('.kit-gamezone').screenshot({ path: `${OUT}zone-${tag}-${c}x${rr}.png` }); }
  }
  r.errors = errors.slice(0, 3);
  report.push(r);
  await ctx.close();
}

// Win state on the kit demo: solve the 6x3 demo board (Light at the lantern, then the flag).
for (const [w, h] of [[1440, 900], [375, 812]]) for (const lang of LANGS) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${BASE}/kit.html?lang=${lang}`, { waitUntil: 'networkidle' });
  const zone = page.locator('.kp-gz .kit-gamezone'); await zone.scrollIntoViewIfNeeded();
  const tag = `kit-${lang}-${w}`;
  const r = { tag, play: await measure(page) };
  for (const k of ['right', 'right', 'light', 'right', 'right', 'right', 'up', 'up']) await zone.locator(`.kit-move-key[data-key=${k}]`).click();
  await page.waitForTimeout(800);
  r.won = await page.locator('.kp-gz-win').count();
  r.win = await measure(page);
  r.focusOnWin = await page.evaluate(() => document.activeElement?.className);
  // sizes only: focusing the win card's button may scroll the page
  r.dockSame = r.play.dock.w === r.win.dock.w && r.play.dock.h === r.win.dock.h && r.play.scene.w === r.win.scene.w && r.play.scene.h === r.win.scene.h;
  await zone.screenshot({ path: `${OUT}${tag}-win.png` });
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  r.restarted = (await page.locator('.kp-gz-win').count()) === 0;
  report.push(r);
  await page.close();
}
await browser.close();
fs.writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.map(r => ({ tag: r.tag, zone: r.hasZone, lang: r.docLang, s1: r.stage1 && { scene: r.stage1.scene?.h, dock: r.stage1.dock?.h, tile: r.stage1.tile?.w, inside: r.stage1.gridInsideSlot, ox: r.stage1.pageOverflowX, cut: r.stage1.cut, small: r.stage1.small.length }, moved: r.layersMovedAfterTaps, b95: r.board9x5 && { inside: r.board9x5.gridInsideSlot, tile: r.board9x5.tile?.w, scene: r.board9x5.scene?.h }, won: r.won, dockSame: r.dockSame, focus: r.focusOnWin, restarted: r.restarted, err: r.errors?.length })), null, 0));
