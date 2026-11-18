// Round 4 F1 (Relief 18 Nov 16:20): read-only focus check on Claude's synthetic full-test harness (invented content only).
// For each view and question, every choice is brought into view by the keyboard two ways: (1) Tab into the group from the
// top of the page, then ArrowDown through A..E; (2) Shift+Tab back into the group from the dock. After an 800 ms settle
// the whole focused card (its li) must end above the fixed dock, and the point at the input's centre and at the card's
// bottom edge must hit the card itself, not the dock. Synthetic, not live: no login, backend, save or exam text.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-t1-map/.impeccable/critique/hkico-test/capture/r4';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5188';
const SIZES = (process.env.SIZES || '768x1024,390x844,375x812').split(',').map(s => s.split('x').map(Number));
const STEPS = (process.env.STEPS || '1,4').split(',').map(Number);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const results = {}; let fails = 0;

const check = () => page.evaluate(() => {
  const input = document.activeElement; const li = input?.closest?.('.py-choice li');
  if (!li) return { focused: input?.tagName ?? null, ok: false };
  const foot = document.querySelector('.kit-workspace-zone[data-zone=task] .kit-zone-foot'); const dock = document.querySelector('.lf-dock');
  const dockTop = Math.min(foot?.getBoundingClientRect().top ?? innerHeight, dock?.getBoundingClientRect().top ?? innerHeight, innerHeight);
  const card = li.getBoundingClientRect(); const box = input.getBoundingClientRect();
  const at = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (li.contains(e) ? 'card' : `${e.tagName}.${`${e.className}`.split(' ')[0]}`) : 'none'; };
  const centre = at(box.left + box.width / 2, box.top + box.height / 2); const edge = at(card.left + card.width / 2, card.bottom - 2);
  return { letter: input.value, card: [Math.round(card.top), Math.round(card.bottom)], input: [Math.round(box.top), Math.round(box.bottom)], dockTop: Math.round(dockTop), clear: Math.round(dockTop - card.bottom), centre, edge, ok: card.bottom <= dockTop && card.top >= 0 && centre === 'card' && edge === 'card' };
});

for (const [w, h] of SIZES) for (const lang of ['th', 'en']) for (const step of STEPS) {
  const name = `${w}x${h}-${lang}-q${step}`;
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}/synthetic-hkico-test.html?lang=${lang}${process.env.QUERY ? `&${process.env.QUERY}` : ''}`);
  await page.waitForTimeout(2500);
  // BASELINE=1 switches the F1 margin off, to show the check finds the defect Relief reported on the old sheet.
  if (process.env.BASELINE) await page.addStyleTag({ content: '.py-player[data-test] .py-choice :is(li,input,button){scroll-margin-bottom:0!important}' });
  for (let i = 1; i < step; i++) { await page.locator('.lf-dock [data-main-action]').click(); await page.waitForTimeout(500); }
  await page.waitForTimeout(800);
  const rows = [];
  // (1) From the page's top: Tab until the first choice has focus, then ArrowDown through the rest.
  await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur?.(); });
  await page.locator('.py-choice li input').first().evaluate(e => { const prev = [...document.querySelectorAll('a[href],button,input,select,summary,[tabindex]:not([tabindex="-1"])')].filter(x => x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !x.closest('.py-choice') && x.getClientRects().length).at(-1); prev?.focus({ preventScroll: true }); scrollTo(0, 0); });
  await page.keyboard.press('Tab'); await page.waitForTimeout(800); rows.push({ how: 'tab', ...(await check()) });
  const count = await page.locator('.py-choice li input').count();
  for (let k = 1; k < count; k++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(800); rows.push({ how: 'arrow', ...(await check()) }); }
  await page.screenshot({ path: `${OUT}/${name}-focus-last.png` });
  // (2) From the dock: Shift+Tab back into the group (the checked card takes focus), from the page's top.
  await page.evaluate(() => scrollTo(0, 0)); await page.locator('.lf-dock button, .lf-dock a').first().focus();
  await page.evaluate(() => scrollTo(0, 0));
  for (let k = 0; k < 6; k++) { await page.keyboard.press('Shift+Tab'); if (await page.evaluate(() => !!document.activeElement?.closest?.('.py-choice'))) break; }
  await page.waitForTimeout(800); rows.push({ how: 'shift-tab', ...(await check()) });
  const bad = rows.filter(r => !r.ok); fails += bad.length;
  results[name] = rows;
  console.log(name, bad.length ? `FAIL ${JSON.stringify(bad)}` : `ok ${rows.length} focus moves, min clear ${Math.min(...rows.map(r => r.clear))}px`);
}
fs.writeFileSync(`${OUT}/focus.json`, JSON.stringify(results, null, 2));
console.log(fails ? `FAILED ${fails}` : 'ALL CLEAR');
await browser.close();
