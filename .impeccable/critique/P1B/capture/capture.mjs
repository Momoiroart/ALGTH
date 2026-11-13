// Read-only capture of P1Â·B (the lesson's loading states) for Claude's self-score sheet.
// Each wait is held open by delaying requests (never by changing data). Never presses Run, Check, Next, an answer,
// Start from the beginning or any data-writing button. The tour is dismissed with Esc only.
// Language via localStorage 'algorithmics.language' (device-only, no server write).
// States: rings = the lesson row is not read yet (REST lesson reads held); frame = HKICO row read, player chunk held;
// stage = lesson open, the 3D desert's models held (the sand-boat wait over the stage); *-slow = the same past the 15 s slow line (the timer starts when the loader shows).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1B/capture/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [375, 812]];
const LANGS = ['th', 'en'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = {};

const HOLDS = {
  rings: url => /\/rest\/v1\//.test(url) && /lesson/i.test(url),
  frame: url => /\/players\/trace/.test(url),
  stage: url => /desert-assets\/.*\.glb/.test(url),
};

async function signIn(ctx) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await wait(1500);
  const open = page.locator('[data-journey-sign-in]');
  if (await open.isVisible().catch(() => false)) await open.click();
  const door = page.locator('.auth-kind .kit-door, .auth-kind button');
  if (await door.count()) await door.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL('**/learn**', { timeout: 30000 });
  await wait(2000);
  return page;
}

const measure = page => page.evaluate(() => {
  const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const q = s => document.querySelector(s);
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
  const wait3d = q('.trek-wait');
  const state = q('.lesson-load[data-frame]') ? 'frame' : q('.lesson-load') ? 'rings' : wait3d && !wait3d.hasAttribute('data-done') ? 'stage' : q('.kit-zone') ? 'lesson' : 'other';
  const words = [...document.querySelectorAll('.kit-orbital, .kit-stage-loading, .lesson-load, .trek-wait')].filter(vis).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160));
  const ctl = [...document.querySelectorAll('button, a[href], select, summary')].filter(vis);
  const small = ctl.map(e => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30), ...R(e) })).filter(c => c.h < 44 || c.w < 44);
  const rider = [...document.querySelectorAll('image')].find(i => /pong-trail/.test(i.getAttribute('href') || ''));
  const thai = [...document.querySelectorAll('.kit-orbital *, .kit-stage-loading *, .kit-zone h2')].find(e => /[\u0E00-\u0E7F]/.test(e.textContent || '') && e.children.length === 0);
  return {
    state, words, busy: !!q('[aria-busy=true]'),
    doc: { scrollW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, scrollH: document.documentElement.scrollHeight, vh: innerHeight, lang: document.documentElement.lang },
    topbar: R(q('.kit-topbar')), title: R(q('.kit-lesson-title[data-loading]')), zones: [...document.querySelectorAll('.kit-zone')].filter(vis).map(z => ({ h: z.querySelector('h2')?.textContent?.trim().slice(0, 24), ...R(z) })),
    stage: R(q('.kit-stage, .trek')), wait: R(wait3d), rider: rider ? R(rider) : null, small,
    thai: thai ? { lh: getComputedStyle(thai).lineHeight, fs: getComputedStyle(thai).fontSize, ff: getComputedStyle(thai).fontFamily.slice(0, 40) } : null,
    cls: Math.round((window.__cls || 0) * 1000) / 1000,
  };
});

async function view(ctx, page, { name, w, h, lang, hold, settle = 2500, release = false }) {
  if (ONLY && !ONLY.some(o => name.includes(o))) return;
  let open = true; const held = [];
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (open && HOLDS[hold](url)) { held.push(url); while (open) await wait(100); }
    await route.continue().catch(() => {});
  });
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`, { waitUntil: 'commit' });
  await wait(settle);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await wait(600); }
  const m = await measure(page);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  // Stacked screens: the stage sits below the fold, so also picture the stage zone itself (scroll only, nothing pressed).
  if (w < 1280 && hold !== 'rings') {
    const zone = page.locator(hold === 'stage' ? '.kit-zone:has(.trek-wait), .kit-stage:has(.trek-wait), .trek:has(.trek-wait)' : '.kit-zone:has(.kit-stage-load)').first();
    if (await zone.count()) { await zone.scrollIntoViewIfNeeded(); await wait(400); await zone.screenshot({ path: `${OUT}/${name}-zone.png` }); }
  }
  m.held = held.length;
  if (release) {
    // CLS from the moment the wait lets go until the lesson has stood for 5 s (no input happens).
    await page.evaluate(() => { window.__cls = 0; });
    open = false; await wait(6000);
    const after = await measure(page);
    m.after = { state: after.state, cls: after.cls, zones: after.zones.map(z => ({ x: z.x, y: z.y, w: z.w, h: z.h })), stage: after.stage };
    await page.screenshot({ path: `${OUT}/${name}-landed.png` });
  }
  open = false; await page.unroute('**/*'); await wait(300);
  results[name] = m;
  console.log(name, JSON.stringify({ state: m.state, held: m.held, busy: m.busy, doc: m.doc, zones: m.zones.length, rider: m.rider, small: m.small.length, words: m.words[0], cls: m.after?.cls }));
}

const browser = await chromium.launch();
for (const motion of ['live', 'calm']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', reducedMotion: motion === 'calm' ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(() => {
    window.__cls = 0;
    try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  });
  const page = await signIn(ctx);
  if (motion === 'live') {
    for (const [w, hgt] of SIZES) for (const lang of LANGS) {
      await view(ctx, page, { name: `rings-${w}-${lang}`, w, h: hgt, lang, hold: 'rings', settle: 3000 });
      await view(ctx, page, { name: `frame-${w}-${lang}`, w, h: hgt, lang, hold: 'frame', settle: 4000, release: w === 1440 || w === 375 });
      await view(ctx, page, { name: `stage-${w}-${lang}`, w, h: hgt, lang, hold: 'stage', settle: 6000, release: w === 1440 || w === 375 });
    }
    for (const lang of LANGS) {
      await view(ctx, page, { name: `frame-slow-1440-${lang}`, w: 1440, h: 900, lang, hold: 'frame', settle: 19500 });
      await view(ctx, page, { name: `stage-slow-1440-${lang}`, w: 1440, h: 900, lang, hold: 'stage', settle: 17000 });
    }
  } else {
    for (const lang of LANGS) {
      await view(ctx, page, { name: `calm-frame-1440-${lang}`, w: 1440, h: 900, lang, hold: 'frame', settle: 4000 });
      await view(ctx, page, { name: `calm-stage-1440-${lang}`, w: 1440, h: 900, lang, hold: 'stage', settle: 6000 });
    }
  }
  // The kit page piece (no login needed, never ships).
  if (!ONLY || ONLY.includes('kit')) for (const lang of LANGS) {
    const kit = await ctx.newPage();
    await kit.setViewportSize({ width: 1440, height: 900 });
    await kit.goto(`${BASE}/kit.html?lang=${lang}#p1bc`); await wait(3500);
    await kit.locator('#p1bc').scrollIntoViewIfNeeded(); await wait(1500);
    await kit.locator('#p1bc').screenshot({ path: `${OUT}/kit-p1bc-${motion}-${lang}.png` });
    await kit.close();
  }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
await browser.close();
