// P1/S item 4 probe: the sign-in page as a visitor sees it. No sign-in, nothing written.
// Every second for SECS seconds: is a live canvas there (data-tier, fps), is the still plate there, is a loader showing.
// Usage: node signin-probe.mjs <w> <h> <en|th> <tag> [scale] [gpu|soft]   env PORT (5195), SECS (12), OPEN (1 = press the student door)
import { createRequire } from 'node:module';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const [w, h, lang, tag, scale = '1', gpu = 'gpu'] = process.argv.slice(2); const z = +scale;
const PORT = process.env.PORT || '5195', SECS = +(process.env.SECS || 12);
const OUT = 'C:/Users/wee__/AppData/Local/Temp/claude-probe/p1s/shots'; (await import('node:fs')).mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(gpu === 'gpu' ? { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] } : {});
const ctx = await b.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z });
const page = await ctx.newPage();
await page.route(/\/rest\/v1\/|\/functions\/v1\//, r => { const q = r.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return r.continue(); return r.fulfill({ status: 204, body: '' }); });
await page.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
await page.goto(`http://127.0.0.1:${PORT}/login`);
const state = () => page.evaluate(() => {
  const c = document.querySelector('.journey-canvas canvas');
  const vis = s => { const e = document.querySelector(s); if (!e) return 0; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' ? 1 : 0; };
  return { canvas: c ? `${c.width}x${c.height} tier=${c.dataset.tier} fps=${c.dataset.fps} ms=${c.dataset.renderMs}` : 0,
    still: vis('.journey-still'), stillPic: vis('.journey-still-picture'), loader: vis('.journey-login-loader') + vis('.journey-still .kit-orbital, .journey-still [role=status]'),
    notice: document.querySelector('.journey-stop-notice')?.textContent?.trim() ?? '', lite: document.documentElement.hasAttribute('data-lite') };
});
const log = [];
for (let s = 0; s < SECS; s++) {
  if (s === 3 && process.env.OPEN === '1') { const door = page.locator('[data-journey-sign-in]'); if (await door.isVisible().catch(() => false)) await door.click(); }
  await page.waitForTimeout(1000); log.push(`${s + 1}s ${JSON.stringify(await state())}`);
}
await page.screenshot({ path: `${OUT}/signin-${w}x${h}${z === 1 ? '' : 'z' + z * 100}-${lang}-${tag}.png` });
console.log(log.join('\n'));
await b.close();
