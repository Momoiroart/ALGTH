// C2 follow-up: kit page P1-g, code block zoom with a separate button (no nested focus). Measures + screenshots.
// node .impeccable/critique/C2/capture/zoom-code.mjs http://127.0.0.1:5193
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-base/platform/package.json')('@playwright/test');
const base = process.argv[2] ?? 'http://127.0.0.1:5193';
const out = new URL('./shots/zoom-code/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const report = [];
for (const [w, h] of [[1440, 900], [375, 812]]) for (const lang of ['en', 'th']) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${base}/kit.html?lang=${lang}`, { waitUntil: 'networkidle' });
  const wrap = page.locator('.kit-zoom-wrap[data-trigger=button]').first();
  await wrap.scrollIntoViewIfNeeded();
  const tag = `${lang}-${w}`;
  const r = { tag };
  r.nestedFocusInButtons = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.querySelector('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')).length);
  r.codeTabIndex = await wrap.locator('pre').getAttribute('tabindex');
  const btn = wrap.locator('.kit-zoom-open');
  r.btnBox = await btn.boundingBox();
  r.btnText = await btn.innerText();
  await wrap.screenshot({ path: out + `inline-${tag}.png` });
  // keyboard: focus code box, arrow scroll, Tab to Zoom, Enter opens
  await wrap.locator('pre').focus();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500); // keyboard scroll lands a few frames later
  r.codeScrollTopAfterArrows = await wrap.locator('pre').evaluate(el => el.scrollTop);
  await page.keyboard.press('Tab');
  r.tabFromCodeLandsOnZoom = await page.evaluate(() => document.activeElement?.classList.contains('kit-zoom-open'));
  await page.keyboard.press('Enter');
  await page.waitForSelector('.kit-zoom-backdrop');
  r.focusOnOpen = await page.evaluate(() => document.activeElement?.className);
  const stops = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); stops.push(await page.evaluate(() => document.activeElement?.className || document.activeElement?.tagName)); }
  r.tabStopsInDialog = stops;
  await page.waitForTimeout(700); // let the open fade finish before the picture
  await page.screenshot({ path: out + `open-${tag}.png` });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.kit-zoom-backdrop', { state: 'detached' });
  r.focusAfterEsc = await page.evaluate(() => document.activeElement?.className);
  r.horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  report.push(r);
  await page.close();
}
await browser.close();
fs.writeFileSync(out + 'report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
