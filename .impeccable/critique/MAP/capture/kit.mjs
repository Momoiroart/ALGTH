// MAP kit page proof: the kit page's MAP group (mapa..mapf), one picture per piece, EN and TH. No sign-in, no writes.
// Usage: node kit.mjs <width> <height> <en|th> [port] [tag]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1440', h = '900', lang = 'en', port = '5175', tag = 'kit'] = process.argv.slice(2);
const OUT = 'D:/prototype1/.worktrees/claude-t1-map/.impeccable/critique/MAP/capture/shots';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: +w, height: +h } })).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(`http://127.0.0.1:${port}/kit.html?lang=${lang}`);
await page.waitForTimeout(3000);
await page.evaluate(() => document.fonts.ready);
const facts = {};
// mapb-crowded: the sign group after two presses of its switch (full -> short -> crowded): one sign on a longer post, one pin.
for (const id of ['mapa', 'mapb', 'mapb-crowded', 'mapc', 'mapd', 'mape', 'mapf']) {
  const piece = page.locator(`#${id.split('-')[0]}`);
  if (id === 'mapb-crowded') { const press = piece.locator('.kp-controls button'); await press.click(); await page.waitForTimeout(300); await press.click(); }
  await piece.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  await piece.screenshot({ path: `${OUT}/kit-${id}-${w}-${lang}-${tag}.png` });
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
      brokenImages: images.filter(img => !img.complete || img.naturalWidth === 0).length, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
}
writeFileSync(`${OUT}/kit-facts-${w}-${lang}-${tag}.json`, JSON.stringify({ facts, errors }, null, 1));
console.log(JSON.stringify({ facts, errors }));
await browser.close();
