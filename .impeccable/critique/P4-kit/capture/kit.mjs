// P4 kit page proof: the kit page's P4 group (p4a..p4h), one picture per piece and per wizard step, EN and TH, with
// measurements (targets, contrast, overflow, rail words). No sign-in, no writes, synthetic copy only.
// Usage: node kit.mjs <width> <height> <en|th> [port] [tag] [zoom] [light|dark]   (zoom 1.1 = the browser at 110%)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1440', h = '900', lang = 'en', port = '5175', tag = 'kit', zoom = '1', theme = 'light'] = process.argv.slice(2);
const OUT = new URL('./shots', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); // this worktree's own shots folder
mkdirSync(OUT, { recursive: true });
const z = Number(zoom);
// A zoomed run keeps its own names (1366x768z110), so it never writes over the plain run at the same size; dark adds "d".
const size = (z === 1 ? `${w}x${h}` : `${w}x${h}z${Math.round(z * 100)}`) + (theme === 'dark' ? 'd' : '');
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z, colorScheme: theme === 'dark' ? 'dark' : 'light' });
// The Copy button's "copied" line needs the clipboard; the "failed" path is measured separately below.
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${port}` });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(`http://127.0.0.1:${port}/kit.html?lang=${lang}`);
await page.waitForTimeout(2500);
// The kit page has no theme switch of its own: the app's dark theme is the data-theme attribute ThemeSync sets.
if (theme === 'dark') { await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(300); }
await page.evaluate(() => document.fonts.ready);

const measure = el => {
  // Any CSS colour (rgb, oklab from color-mix) to sRGB through a 1 px canvas.
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const parse = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = node => { for (let n = node; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c.a > 0.9) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const visible = n => { const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.opacity !== '0' && !n.closest('.kit-sr') && s.clipPath === 'none'; };
  // Every visible text run: its contrast against the background it sits on (disabled controls are exempt in WCAG).
  let worst = { ratio: 99 }, small = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const node = t.parentElement; if (!t.textContent.trim() || !node || !visible(node) || node.closest(':disabled, [aria-disabled=true]')) continue;
    if (node.closest('.kp-refs, .kp-piece-head')) continue;
    const s = getComputedStyle(node); const size = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
    const r = ratio(parse(s.color), bgOf(node)); const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (r / need < worst.ratio / (worst.need ?? 4.5)) worst = { ratio: +r.toFixed(2), need, text: t.textContent.trim().slice(0, 40), size };
    if (size < 14) small.push(`${t.textContent.trim().slice(0, 30)} ${size}px`);
  }
  const targets = [...el.querySelectorAll('.kit-wz-btn, .kit-wz-chip, .kit-wz-card, button.kit-wz-step-go, .kit-wz-box, .kit-wz-icon-btn')].filter(visible)
    .map(n => { const r = n.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), text: n.textContent.trim().slice(0, 24) }; });
  const under = targets.filter(t => t.h < 44 || t.w < 44);
  const railWords = [...el.querySelectorAll('.kit-wz-step-name')].filter(visible).length;
  const railRead = el.querySelectorAll('.kit-wz-step-name').length;
  // Squeezed text: a button label past two lines (taller than 72 px), a step name past two lines of its own leading.
  const tall = [...el.querySelectorAll('.kit-wz-btn')].filter(visible).map(n => ({ h: Math.round(n.getBoundingClientRect().height), text: n.textContent.trim().slice(0, 24) })).filter(b => b.h > 72);
  const narrow = [...el.querySelectorAll('.kit-wz-step-name')].filter(visible)
    .map(n => ({ lines: Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight)), text: n.textContent.trim() })).filter(n => n.lines > 2);
  return { height: Math.round(el.getBoundingClientRect().height), targets: targets.length, under, worstContrast: worst, small, railWords, railRead, tall, narrow,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    selects: el.querySelectorAll('select').length };
};

const facts = {};
const shot = async (id, locator) => {
  // Park the mouse off the page so no hover look lands in a picture after a scroll.
  await page.mouse.move(0, 0); await locator.scrollIntoViewIfNeeded(); await page.waitForTimeout(550);
  await locator.screenshot({ path: `${OUT}/kit-${id}-${size}-${lang}-${tag}.png` });
  facts[id] = await locator.evaluate(measure);
};
const wizard = page.locator('#p4a');
const press = async name => { await wizard.locator('.kit-wz-nav-main .kit-wz-btn[data-variant=primary]').click(); await page.waitForTimeout(450); if (name) await shot(name, wizard); };

await shot('p4a-1', wizard);
await press('p4a-2');
// Clear Monday: the problem line under the days and the footer both say a day is missing; Next stays put.
await wizard.locator('.kit-wz-chip:has(input[type=checkbox]:checked)').first().click(); await page.waitForTimeout(300);
await press('p4a-2-missing');
await wizard.locator('.kit-wz-chip:has(input[type=checkbox])').nth(5).click(); await page.waitForTimeout(300);
await press('p4a-3');
await wizard.locator('.kit-wz-chip').nth(1).click(); await page.waitForTimeout(350);
await shot('p4a-3-clash', wizard);
await wizard.locator('.kit-wz-clash .kit-wz-btn').click(); await page.waitForTimeout(300);
await press('p4a-4');
await wizard.locator('.kit-wz-nav-main .kit-wz-btn[data-variant=primary]').click(); await page.waitForTimeout(120);
// Fix 1, 2, 4: while busy every rail button and footer button waits, the status says so, focus stays on the button.
const busyCheck = await wizard.evaluate(el => ({
  railLive: [...el.querySelectorAll('button.kit-wz-step-go')].filter(b => !b.disabled).length,
  footerLive: [...el.querySelectorAll('.kit-wz-nav .kit-wz-btn')].filter(b => !b.disabled && b.getAttribute('aria-disabled') !== 'true').length,
  status: el.querySelector('.kit-wz-status')?.textContent ?? null,
  bodyInert: el.querySelector('[inert]') !== null,
  focus: document.activeElement?.textContent?.trim().slice(0, 30) ?? '',
}));
// Busy lasts 900 ms on the kit page, so this picture is taken at once (no scroll, no settle wait), while it is still busy.
await wizard.screenshot({ path: `${OUT}/kit-p4a-4-busy-${size}-${lang}-${tag}.png` });
facts['p4a-4-busy'] = await wizard.evaluate(measure);
facts['p4a-4-busy'].busyCheck = busyCheck;
facts['p4a-4-busy'].stillBusy = await wizard.locator('[aria-busy=true]').count();
await page.waitForTimeout(1200);
await shot('p4a-done', wizard);
facts['p4a-done'].focused = await page.evaluate(() => document.activeElement?.className ?? '');

for (const id of ['p4b', 'p4c', 'p4d', 'p4e', 'p4f', 'p4g', 'p4h', 'p4i', 'p4j']) await shot(id, page.locator(`#${id}`));
// Fix 5: the clash shown on load is not an alert; picking B again after A makes it one.
facts.p4g.clashRoleOnLoad = await page.locator('#p4g .kit-wz-clash').getAttribute('role');
// Fix 7: the cream "Learned from" tag's own contrast (the piece measure skips the kit page's own frame).
facts['p4a-1'].tagRef = await page.locator('#p4a .kp-tag-ref').first().evaluate(n => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgb = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = a => a.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const s = getComputedStyle(n); const [x, y] = [lum(rgb(s.color)), lum(rgb(s.backgroundColor))].sort((p, q) => q - p);
  return +((x + 0.05) / (y + 0.05)).toFixed(2);
});
// P4-i: the name left empty (the problem line), then the code copied ("copied" line), then the date box's words.
const fields = page.locator('#p4i');
await fields.locator('.kp-controls .kit-wz-btn').click(); await page.waitForTimeout(250);
await fields.locator('.kit-wz-field-row[data-stack] .kit-wz-btn[aria-label]').click(); // Copy (the date row's button has visible words, no aria-label) await page.waitForTimeout(300);
await shot('p4i-empty-copied', fields);
facts['p4i-empty-copied'].said = await fields.locator('.kit-wz-field-said').textContent();
facts['p4i-empty-copied'].dateShown = await fields.locator('input[data-pick]').inputValue();
facts['p4i-empty-copied'].nameInvalid = await fields.locator('input.kit-wz-box').first().getAttribute('aria-invalid');
await page.locator('#p4f .kp-controls .kit-wz-btn').click(); await page.waitForTimeout(250);
await shot('p4f-missing', page.locator('#p4f'));
await page.locator('#p4d .kp-controls .kit-wz-btn').first().click(); await page.waitForTimeout(250);
await shot('p4d-missing', page.locator('#p4d'));

writeFileSync(`${OUT}/kit-facts-${size}-${lang}-${tag}.json`, JSON.stringify({ zoom: z, facts, errors }, null, 1));
const bad = Object.entries(facts).filter(([id, f]) => f.under.length || f.overflowX > 0 || (f.selects && !id.startsWith('p4j')) || f.small.length || f.worstContrast.ratio < f.worstContrast.need
  || f.railWords < f.railRead || f.tall.length || f.narrow.length);
console.log(JSON.stringify({ size: `${w}x${h}@${z} ${theme}`, lang, errors, busy: facts['p4a-4-busy'].busyCheck, busyShot: facts['p4a-4-busy'].stillBusy, clashRoleOnLoad: facts.p4g.clashRoleOnLoad,
  tagRef: facts['p4a-1'].tagRef, fields: { said: facts['p4i-empty-copied'].said, date: facts['p4i-empty-copied'].dateShown, invalid: facts['p4i-empty-copied'].nameInvalid }, bad: bad.map(([id, f]) => ({ id, under: f.under, overflowX: f.overflowX, small: f.small, worst: f.worstContrast, rail: `${f.railWords}/${f.railRead}`, tall: f.tall, narrow: f.narrow })) }));
await browser.close();
