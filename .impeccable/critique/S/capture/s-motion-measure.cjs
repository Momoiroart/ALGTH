// Gate S #6: how much of the screen moves in each S view (changed pixels between two frames 1 s apart).
// Same method as Relief's gate (share of pixels whose colour changed). Read-only; demo pages only.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const OUT = 'C:/Users/wee__/AppData/Local/Temp/claude/s-self/motion.json';
const wait = ms => new Promise(r => setTimeout(r, ms));

async function changed(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d');
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data;
    x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) n++;
    return +(100 * n / (c.width * c.height)).toFixed(2);
  }, [a.toString('base64'), b.toString('base64')]);
}

(async () => {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  const rows = [];
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    for (const mode of ['live', 'paused']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addInitScript(() => { try { localStorage.setItem('algorithmics.language', 'en'); localStorage.setItem('algth.lite', '0'); } catch {} });
      const page = await ctx.newPage();
      await page.goto(BASE + '/login');
      await page.locator('.boat-journey').waitFor({ timeout: 30000 });
      await page.waitForFunction(() => document.querySelector('canvas')?.dataset.fps, null, { timeout: 45000 }).catch(() => {});
      await wait(5000);
      const measure = async view => {
        if (mode === 'paused') {
          const pause = page.locator('.boat-journey button[aria-pressed]').filter({ hasText: /Pause/ }).first();
          if (await pause.count() && await pause.getAttribute('aria-pressed') !== 'true') { await pause.click(); await wait(800); }
        }
        const a = await page.screenshot(); await wait(1000); const b = await page.screenshot();
        const row = { size: `${w}x${h}`, mode, view, changedPct: await changed(page, a, b), lite: await page.locator('.journey-lite-cards').count() > 0 };
        rows.push(row); console.log(JSON.stringify(row));
      };
      await measure('first');
      await page.locator('[data-journey-sign-in]').click(); await wait(4500);
      await measure('student');
      await page.locator('.auth-kind .kit-door').nth(1).click(); await wait(2500);
      await measure('adult');
      await ctx.close();
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
