// Read-only look at S sign-in on the dev server (5175). No sign-in is submitted; nothing is written.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const out = 'C:/Users/wee__/AppData/Local/Temp/claude/s-shots';
require('fs').mkdirSync(out, { recursive: true });
const only = process.argv[2] ? process.argv[2].split(',') : null;
const views = [];
for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [375, 812]]) for (const lang of ['en', 'th']) views.push({ w, h, lang, mode: 'live' });
for (const lang of ['en', 'th']) { views.push({ w: 1440, h: 900, lang, mode: 'calm' }); views.push({ w: 1440, h: 900, lang, mode: 'lite' }); views.push({ w: 375, h: 812, lang, mode: 'lite' }); }
(async () => {
  // The real GPU: SwiftShader makes the quality probe pick Lite at every desktop size, which is not what a school PC shows.
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  for (const v of views) {
    const name = `${v.lang}-${v.w}-${v.mode}`; if (only && !only.includes(name)) continue;
    const context = await browser.newContext({ viewport: { width: v.w, height: v.h }, reducedMotion: v.mode === 'calm' ? 'reduce' : 'no-preference' });
    // Lite views force Lite ('1'); the other views force Full ('0') so slow headless graphics do not drop to Auto-lite.
    const liteFlag = v.mode === 'lite' ? '1' : '0';
    await context.addInitScript(flag => { try { localStorage.setItem('algth.lite', flag); } catch {} }, liteFlag);
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:5175/login');
    await page.locator('.language-switch select').selectOption(v.lang);
    // Let the 60-frame quality probe finish before any screenshot (a screenshot mid-probe slows frames and can tip it to Lite).
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.fps || document.querySelector('.journey-still[data-lite]') || matchMedia('(prefers-reduced-motion: reduce)').matches, null, { timeout: 45000 }).catch(() => console.log('probe wait timed out'));
    await page.waitForTimeout(3000);
    const a = await page.screenshot({ path: `${out}/${name}-1-first.png` });
    await page.waitForTimeout(1000);
    const b = await page.screenshot();
    const facts = await page.evaluate(() => {
      const shown = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden]') && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
      const controls = [...document.querySelectorAll('.boat-journey button, .boat-journey a, .boat-journey select, header button, header a, header select')].filter(shown);
      const small = controls.filter(el => { const r = el.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(el => (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + ` ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
      const imgs = [...document.querySelectorAll('img')].filter(shown);
      return { controls: controls.length, labels: controls.map(el => (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)), small, h1: [...document.querySelectorAll('h1')].filter(shown).map(h => h.textContent.trim().slice(0, 40)), brokenImgs: imgs.filter(i => !i.complete || i.naturalWidth === 0).length, imgs: imgs.length, hscroll: document.documentElement.scrollWidth - innerWidth, loader: !!document.querySelector('.kit-orbital'), canvas: !!document.querySelector('canvas') };
    });
    const moving = Buffer.compare(a, b) !== 0;
    // Open the Student door, then the adult door inside the card.
    await page.locator('[data-journey-sign-in]').click();
    await page.locator('#login-identifier').waitFor({ state: 'visible' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-2-student.png` });
    await page.locator('.auth-kind button').nth(1).click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}-3-adult.png` });
    const sheet = await page.evaluate(() => { const help = document.querySelector('.auth-help'); const r = help?.getBoundingClientRect(); const box = help?.closest('section')?.parentElement; return { help: help?.textContent, helpBottom: r && Math.round(r.bottom), helpRightClip: r && Math.round(r.right - innerWidth), doors: [...document.querySelectorAll('.auth-kind .kit-door')].map(d => `${d.textContent.trim()} ${d.getAttribute('aria-pressed')} ${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)}`), note: document.querySelector('.kit-doors-note')?.textContent, h1: document.querySelector('.auth-card h1')?.textContent, scrollable: box ? box.scrollHeight - box.clientHeight : null }; });
    if (v.w <= 768) { await page.locator('.auth-help').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${name}-4-help.png` }); }
    console.log(JSON.stringify({ name, moving, ...facts, sheet }));
    await context.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
