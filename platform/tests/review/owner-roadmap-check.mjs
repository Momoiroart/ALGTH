// node tests/review/owner-roadmap-check.mjs <page.html> <outdir> : overflow + answer-flow check of the answerable roadmap
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [, , PAGE, OUT] = process.argv;
mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(PAGE).href;
const browser = await chromium.launch();
let fail = 0;
for (const [w, h] of [[390, 844], [834, 1112], [1366, 768], [1920, 1080]]) for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url);
  const r = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll('body *')].filter(el => {
      const b = el.getBoundingClientRect();
      if (!b.width) return false;
      for (let a = el.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return false; }
      return b.right > vw + 1 || b.left < -1;
    }).slice(0, 5).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().right));
    const small = [...document.querySelectorAll('#p6 button, #p6 .opt, #p6 .jump a')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.height < 24 || b.width < 24); }).length;
    return { scrollW: document.documentElement.scrollWidth, vw, wide, small, cards: document.querySelectorAll('.dec').length, imgs: document.querySelectorAll('.dec img').length };
  });
  // answer flow: pick the team proposal on 1 and 5, add a note, check count + copy text
  await p.locator('#d1 .opt').first().click();
  await p.locator('#d5 .opt').nth(1).click();
  await p.locator('textarea[data-note="5"]').fill('test note');
  const count = await p.locator('#done-count').textContent();
  await p.locator('#copy').click();
  const out = await p.locator('#out').inputValue();
  const msg = await p.locator('#copy-msg').textContent();
  await p.reload();
  const kept = await p.locator('#done-count').textContent();
  await p.locator('#d5 .zoom').first().click();
  const dlg = await p.locator('#big').evaluate(d => d.open);
  await p.keyboard.press('Escape');
  const ok = r.scrollW <= r.vw && !r.wide.length && r.cards === 10 && count.startsWith('2 of 10') && kept.startsWith('2 of 10') && out.includes('5. ') && out.includes('test note') && dlg && !errs.length;
  if (!ok) fail++;
  console.log(`${w} ${scheme} ${ok ? 'OK' : 'FAIL'} scrollW=${r.scrollW}/${r.vw} wide=${JSON.stringify(r.wide)} small=${r.small} cards=${r.cards} imgs=${r.imgs} count="${count}" kept="${kept}" copy="${msg}" zoom=${dlg} errs=${errs.length}`);
  await p.locator('#clear').click(); await p.locator('#clear').click();
  await p.locator('#p6').scrollIntoViewIfNeeded();
  await p.locator('#d5').evaluate(e => e.scrollIntoView({ block: 'start' }));
  await p.screenshot({ path: `${OUT}/d5-${w}-${scheme}.png` });
  if (w === 1920 && scheme === 'light') await p.screenshot({ path: `${OUT}/full-1920.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
process.exit(fail ? 1 : 0);
