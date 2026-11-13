// Claude self-score captures for S sign-in (gate S fixes, Relief 13 Nov 23:50). Read-only apart from failed sign-in
// tries with the synthetic demo student (no rows written by the app). Demo accounts only.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const OUT = process.env.OUT || 'C:/Users/wee__/AppData/Local/Temp/claude/s-self';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
fs.mkdirSync(path.join(OUT, 'clips'), { recursive: true });
const SIZES = [
  { id: '1920x1080', width: 1920, height: 1080 },
  { id: '1440x900', width: 1440, height: 900 },
  { id: '1366x768', width: 1366, height: 768 },
  { id: '1366x657', width: 1366, height: 657 },
  { id: '1280x609', width: 1280, height: 609 },
  { id: '1536x753', width: 1536, height: 753 },
  { id: '1366x657-zoom110', width: 1242, height: 597, scale: 1.1 },
  { id: '768x1024', width: 768, height: 1024 },
  { id: '375x812', width: 375, height: 812 },
];
const ERROR_AT = new Set(['1440x900', '1366x657', '1280x609', '768x1024', '375x812']);
const PAUSE_AT = new Set(['1440x900', '375x812']);
const wait = ms => new Promise(r => setTimeout(r, ms));

const measure = () => {
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom) }; };
  const visible = el => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && b.bottom > 0 && b.top < innerHeight; };
  let minFont = 99, minFontText = '';
  for (const el of document.querySelectorAll('.boat-journey *, .app-topbar *')) {
    if (!visible(el)) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const f = parseFloat(getComputedStyle(el).fontSize);
    if (f < minFont) { minFont = f; minFontText = el.textContent.trim().slice(0, 30); }
  }
  const small = [...document.querySelectorAll('.boat-journey button, .boat-journey a, .boat-journey select, .app-topbar button, .app-topbar a, .app-topbar select, .boat-journey input')]
    .filter(visible).map(el => ({ el, b: el.getBoundingClientRect() })).filter(({ b }) => b.height < 48 || b.width < 48)
    .map(({ el, b }) => `${(el.getAttribute('aria-label') || el.textContent || el.id || el.className).trim().slice(0, 24)} ${Math.round(b.width)}x${Math.round(b.height)}`);
  return {
    vw: innerWidth, vh: innerHeight, sideways: document.documentElement.scrollWidth - innerWidth,
    station: document.querySelector('.boat-journey')?.getAttribute('data-station'), panel: document.querySelector('.boat-journey')?.getAttribute('data-panel'),
    form: r(document.querySelector('.auth-card')), submit: r(document.querySelector('.auth-primary')), password: r(document.querySelector('#login-password')),
    note: document.querySelector('#login-password-note, .kit-field-note')?.textContent?.trim().slice(0, 60) ?? null,
    board: r(document.querySelector('.journey-board')), still: r(document.querySelector('.journey-still')), doors: r(document.querySelector('.journey-top>.journey-doors')),
    sheetBar: r(document.querySelector('.journey-sheet-bar')), canvas: r(document.querySelector('canvas')),
    minFont, minFontText, smallTargets: small.slice(0, 8), active: document.activeElement ? `${document.activeElement.tagName}#${document.activeElement.id}` : null,
  };
};

async function run() {
  // The real GPU: SwiftShader makes the quality probe pick Lite at every size, which is not what a school PC shows.
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  const results = [];
  const shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); const m = await page.evaluate(measure); results.push({ name, ...m }); console.log(name, JSON.stringify({ sideways: m.sideways, station: m.station, submit: m.submit, vh: m.vh, minFont: m.minFont, small: m.smallTargets.length })); };
  // A live view whose frame probe ran slow in headless Chrome falls to the Lite still grid (the designed weak-device
  // path). Retry it up to twice so the sheet scores the 3D view; the result records how many tries it took.
  const open = async (size, lang, mode) => {
    for (let attempt = 1; ; attempt++) {
      const got = await openOnce(size, lang, mode);
      const fell = (mode === 'live' || mode === 'clip') && await got.page.locator('.journey-lite-cards').count();
      if (!fell || attempt === 3) { if (fell) console.log('LITE-FALLBACK', size.id, lang, mode); return got; }
      await got.ctx.close();
    }
  };
  const openOnce = async (size, lang, mode) => {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.scale || 1, reducedMotion: mode === 'calm' ? 'reduce' : 'no-preference', ...(mode === 'clip' ? { recordVideo: { dir: path.join(OUT, 'clips'), size: { width: size.width, height: size.height } } } : {}) });
    await ctx.addInitScript(([l, lite]) => { try { localStorage.setItem('algorithmics.language', l); localStorage.setItem('algth.lite', lite ? '1' : '0'); } catch {} }, [lang, mode === 'lite']);
    const page = await ctx.newPage();
    await page.goto(BASE + '/login');
    await page.locator('.boat-journey').waitFor({ timeout: 30000 });
    // Let the 60-frame quality probe finish before any screenshot (a screenshot mid-probe can tip it to Lite).
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.fps || document.querySelector('.journey-still[data-lite]') || matchMedia('(prefers-reduced-motion: reduce)').matches, null, { timeout: 45000 }).catch(() => console.log('probe wait timed out'));
    await wait(mode === 'live' || mode === 'clip' ? 6000 : 2500);
    return { ctx, page };
  };
  for (const size of SIZES) {
    if (ONLY && !ONLY.includes(size.id)) continue;
    for (const lang of ['en', 'th']) {
      const modes = ['live', ...(size.id === '1440x900' || size.id === '375x812' ? ['calm', 'lite'] : [])];
      for (const mode of modes) {
        const { ctx, page } = await open(size, lang, mode);
        const p = `${lang}-${size.id}-${mode}`;
        try {
          await shot(page, `${p}-1-first`);
          await page.locator('[data-journey-sign-in]').click(); await wait(mode === 'live' ? 4500 : 1500);
          await shot(page, `${p}-2-student`);
          if (ERROR_AT.has(size.id) && mode === 'live') {
            await page.locator('#login-identifier').fill('demo.student.ready');
            await page.locator('#login-password').fill('not-the-password');
            await page.locator('.auth-primary').click();
            await page.locator('.auth-card [role=alert], .auth-card .kit-field-error, [aria-invalid=true]').first().waitFor({ timeout: 15000 }).catch(() => {});
            await wait(1200);
            await shot(page, `${p}-4-error`);
            await page.locator('#login-password').fill('');
          }
          await page.locator('.auth-kind .kit-door').nth(1).click(); await wait(mode === 'live' ? 2500 : 1000);
          await shot(page, `${p}-3-adult`);
          if (PAUSE_AT.has(size.id) && mode === 'live') {
            await page.locator('.journey-sheet-bar button').first().click(); await wait(3500);
            const pause = page.locator('.boat-journey button[aria-pressed]').filter({ hasText: /Pause|หยุด/ }).first();
            if (await pause.count()) { await pause.click(); await wait(800); }
            await shot(page, `${p}-5-paused`);
          }
        } catch (e) { console.log('FAIL', p, e.message.split('\n')[0]); }
        await ctx.close();
      }
    }
  }
  if (!ONLY || ONLY.includes('clip')) {
    const { ctx, page } = await open({ width: 1440, height: 900 }, 'en', 'clip');
    await wait(3000); await page.locator('[data-journey-sign-in]').click(); await wait(6000);
    await page.locator('.auth-kind .kit-door').nth(1).click(); await wait(3000);
    const video = page.video(); await ctx.close();
    if (video) fs.renameSync(await video.path(), path.join(OUT, 'clips', 'en-1440-signin-motion.webm'));
  }
  fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(results, null, 1));
  await browser.close();
}
run().catch(e => { console.error(e); process.exit(1); });
