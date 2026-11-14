// Re-gate S (Relief 14 Nov 07:29) fixes 1-3, read-only on the dev server (5175). Opens the Student door only; nothing is submitted.
// 1 loader card whole inside the still box; 2 moon clear of the top bar (pictures); 3 Pause word shown at 375.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const out = 'C:/Users/wee__/AppData/Local/Temp/claude/s-regate2';
require('fs').mkdirSync(out, { recursive: true });
const sizes = [[1920, 1080], [1440, 900], [1366, 768], [1366, 657], [1280, 609], [1536, 753], [768, 1024], [375, 812]];
(async () => {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  for (const [w, h] of sizes) for (const lang of ['en', 'th']) {
    const name = `${lang}-${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    await context.addInitScript(() => { try { localStorage.setItem('algth.lite', '0'); } catch {} });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:5175/login');
    await page.locator('.language-switch select').selectOption(lang);
    // Loader: measure the card against its still box while it shows.
    const loader = await page.waitForFunction(() => {
      const card = document.querySelector('.journey-still .kit-orbital'); if (!card) return null;
      const box = card.closest('.journey-still').getBoundingClientRect(), r = card.getBoundingClientRect();
      return { card: [Math.round(r.top), Math.round(r.bottom)], box: [Math.round(box.top), Math.round(box.bottom)], whole: r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 };
    }, null, { timeout: 8000 }).then(x => x.jsonValue()).catch(() => 'loader not seen');
    if (loader !== 'loader not seen') await page.screenshot({ path: `${out}/${name}-0-loader.png` });
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.fps, null, { timeout: 45000 }).catch(() => console.log('probe wait timed out'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${name}-1-first.png` });
    const bar = await page.evaluate(() => { const r = document.querySelector('.journey-top')?.getBoundingClientRect(); return r && Math.round(r.bottom); });
    await page.locator('[data-journey-sign-in]').click();
    await page.locator('#login-identifier').waitFor({ state: 'visible' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-2-door.png` });
    const pause = await page.evaluate(() => { const p = document.querySelector('.journey-sheet-bar .kit-pause'); if (!p) return null; const word = [...p.querySelectorAll('span')].find(s => !s.className.includes('track') && s.textContent.trim()); const r = p.getBoundingClientRect(), wr = word?.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, word: word?.textContent.trim(), wordShown: !!wr && wr.width > 2, hscroll: document.documentElement.scrollWidth - innerWidth }; });
    console.log(JSON.stringify({ name, loader, barBottom: bar, pause }));
    await context.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
