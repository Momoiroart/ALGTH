// P4·C kit proof: the kit page pieces p4k..p4o (class page after Create), one picture per piece, EN and TH, with
// measurements (targets, contrast, overflow, small text). No sign-in, no writes, synthetic copy only.
// Usage: node kit.mjs <width> <height> <en|th> [port] [tag] [zoom]   (zoom 1.1 = the browser at 110%)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire('C:/prototype1/.worktrees/claude-p4c-kit/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1440', h = '900', lang = 'en', port = '5197', tag = 'k1', zoom = '1'] = process.argv.slice(2);
const OUT = new URL('./shots', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });
const z = Number(zoom);
const size = z === 1 ? `${w}x${h}` : `${w}x${h}z${Math.round(z * 100)}`;
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(`http://127.0.0.1:${port}/kit.html?lang=${lang}`);
await page.waitForTimeout(2500);
await page.evaluate(() => document.fonts.ready);

const measure = el => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const parse = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = node => { for (let n = node; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c.a > 0.9) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const visible = n => { const r = n.getBoundingClientRect(); const s = getComputedStyle(n); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.opacity !== '0' && !n.closest('.kit-sr') && s.clipPath === 'none'; };
  let worst = { ratio: 99, need: 4.5 }; const small = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const node = t.parentElement; if (!t.textContent.trim() || !node || !visible(node)) continue;
    if (node.closest('.kp-refs, .kp-piece-head, .kp-controls')) continue;
    const s = getComputedStyle(node); const px = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
    const r = ratio(parse(s.color), bgOf(node)); const need = px >= 24 || (bold && px >= 18.66) ? 3 : 4.5;
    if (r / need < worst.ratio / worst.need) worst = { ratio: +r.toFixed(2), need, text: t.textContent.trim().slice(0, 40), size: px };
    if (px < 14) small.push(`${t.textContent.trim().slice(0, 30)} ${px}px`);
  }
  const targets = [...el.querySelectorAll('.kit-wz-btn, .kit-wz-card')].filter(visible)
    .map(n => { const r = n.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), text: n.textContent.trim().slice(0, 24) }; });
  const under = targets.filter(t => t.h < 44 || t.w < 44);
  // Text cut or spilling out of its own box.
  const spill = [...el.querySelectorAll('*')].filter(visible).filter(n => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflowX !== 'visible')
    .map(n => n.className.toString().slice(0, 40));
  return { height: Math.round(el.getBoundingClientRect().height), targets: targets.length, under, worstContrast: worst, small, spill,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};

const facts = {};
for (const id of ['p4k', 'p4l', 'p4m', 'p4n', 'p4o']) {
  const piece = page.locator(`#${id}`);
  await page.mouse.move(0, 0); await piece.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  await piece.screenshot({ path: `${OUT}/kit-${id}-${size}-${lang}-${tag}.png` });
  facts[id] = await piece.evaluate(measure);
}
// Course card: pick the card that has no pay yet; its "Set up" button must stay inside the card.
const cards = page.locator('#p4o .kit-cp-course');
facts.p4o.cards = await cards.count();
facts.p4o.buttonInside = await page.locator('#p4o .kit-cp-course[data-missing]').evaluateAll(list => list.map(c => {
  const card = c.getBoundingClientRect(); const b = c.querySelector('.kit-cp-course-button')?.getBoundingClientRect();
  return b ? b.bottom <= card.bottom + 0.5 && b.top >= card.top : null;
}));
writeFileSync(`${OUT}/kit-facts-${size}-${lang}-${tag}.json`, JSON.stringify({ zoom: z, facts, errors }, null, 1));
const bad = Object.entries(facts).filter(([, f]) => f.under.length || f.overflowX > 0 || f.small.length || f.spill.length || f.worstContrast.ratio < f.worstContrast.need);
console.log(JSON.stringify({ size, lang, errors, buttonInside: facts.p4o.buttonInside,
  bad: bad.map(([id, f]) => ({ id, under: f.under, overflowX: f.overflowX, small: f.small, spill: f.spill, worst: f.worstContrast })) }));
await browser.close();
