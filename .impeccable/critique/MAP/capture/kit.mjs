// MAP kit page proof: the kit page's MAP group (mapa..mapf), one picture per piece, EN and TH. No sign-in, no writes.
// Usage: node kit.mjs <width> <height> <en|th> [port] [tag] [scale] [light|dark]   (scale 2 = TV 3840x2160 at 200%: lays out at w/2 x h/2)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1440', h = '900', lang = 'en', port = '5175', tag = 'kit', scale = '1', theme = 'light'] = process.argv.slice(2);
const z = Number(scale);
const size = (z === 1 ? `${w}` : `${w}z${Math.round(z * 100)}`) + (theme === 'dark' ? 'd' : '');
const OUT = 'D:/prototype1/.worktrees/claude-map-fix/.impeccable/critique/MAP/capture/shots';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z, colorScheme: theme })).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(`http://127.0.0.1:${port}/kit.html?lang=${lang}`);
await page.waitForTimeout(3000);
if (theme === 'dark') { await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(300); }
await page.evaluate(() => document.fonts.ready);
const facts = {};
// mapb-crowded: the sign group after two presses of its switch (full -> short -> crowded): one sign on a longer post, one pin.
for (const id of ['mapa', 'mapb', 'mapb-crowded', 'mapc', 'mapd', 'mape', 'mapf']) {
  const piece = page.locator(`#${id.split('-')[0]}`);
  if (id === 'mapb-crowded') { const press = piece.locator('.kp-controls button'); await press.click(); await page.waitForTimeout(300); await press.click(); }
  await piece.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  await piece.screenshot({ path: `${OUT}/kit-${id}-${size}-${lang}-${tag}.png` });
  facts[id] = await piece.evaluate(el => {
    const box = el.getBoundingClientRect();
    const stops = [...el.querySelectorAll('.kit-map-stop')].map(stop => stop.getBoundingClientRect());
    let overlaps = 0;
    for (let a = 0; a < stops.length; a++) for (let b = a + 1; b < stops.length; b++) {
      const p = stops[a], q = stops[b];
      if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) overlaps++;
    }
    const pill = el.querySelector('.kit-map-here-pill')?.getBoundingClientRect();
    if (pill) overlaps += stops.filter(q => pill.left < q.right && q.left < pill.right && pill.top < q.bottom && q.top < pill.bottom).length;
    const images = [...el.querySelectorAll('img')];
    return { height: Math.round(box.height), stops: stops.length, overlaps, compact: el.querySelectorAll('.kit-map-stop[data-compact]').length,
      lifted: el.querySelectorAll('.kit-map-stop[data-lift]').length, pins: el.querySelectorAll('.kit-map-stop[data-pin]').length,
      brokenImages: images.filter(img => !img.complete || img.naturalWidth === 0).length, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // Learner targets: every button / link inside the piece (not the kit page's own switch row) at least 48 px each way.
      under48: [...el.querySelectorAll('button, a[href], [role=button]')].filter(t => !t.closest('.kp-controls') && t.getClientRects().length).map(t => ({ t: (t.textContent || t.getAttribute('aria-label') || '').trim().slice(0, 24), r: t.getBoundingClientRect() }))
        .filter(o => o.r.width < 47.5 || o.r.height < 47.5).map(o => `${o.t} ${Math.round(o.r.width)}x${Math.round(o.r.height)}`),
      small: [...el.querySelectorAll('*')].filter(n => !n.closest('.kit-sr') && n.childNodes.length && [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && n.getClientRects().length && !n.closest('.kp-learned') && parseFloat(getComputedStyle(n).fontSize) < 14).map(n => `${n.textContent.trim().slice(0, 20)} ${getComputedStyle(n).fontSize}`).slice(0, 6),
      // Card names that break inside a word: a name box narrower than its longest word.
      brokenWords: [...el.querySelectorAll('.kit-map-card-name, .kit-map-card h3, .kit-map-card strong')].filter(n => n.scrollWidth > n.clientWidth + 1 || (n.getBoundingClientRect().width < 60 && n.textContent.trim().length > 4)).map(n => n.textContent.trim().slice(0, 24)) };
  });
}
writeFileSync(`${OUT}/kit-facts-${size}-${lang}-${tag}.json`, JSON.stringify({ facts, errors }, null, 1));
console.log(JSON.stringify({ facts, errors }));
await browser.close();
