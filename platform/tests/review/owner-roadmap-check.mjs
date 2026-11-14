// node tests/review/owner-roadmap-check.mjs <page.html> <outdir> : overflow + answer-flow check of the answerable roadmap
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [, , PAGE, OUT] = process.argv;
mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(PAGE).href;
// part 7 "Check the new looks": open the first check's changed parts, flip Old / Compare / New, answer the check and one part,
// then the count, the copy text and the 44 px targets of the section. Rows are inflated from a <template> on first open.
async function looks(p) {
  const g = p.locator('#p8 article.look').first();
  if (!await g.count()) return { ok: true, line: 'looks=none' };
  const gid = await g.getAttribute('data-g'), code = await g.getAttribute('data-code');
  await g.locator('details.lk-rows[data-rows=changed] > summary').click();
  const row = g.locator('.lr').first();
  await row.waitFor({ state: 'visible' });
  const modes = [];
  if (await row.locator('.sw').count()) for (const v of ['old', 'cmp', 'new']) {
    await row.locator(`.lseg button[data-v=${v}]`).click();
    modes.push(await row.locator('.sw').evaluate(s => s.dataset.mode + (s.querySelector('input[type=range]').hidden ? '' : '+range')));
  }
  await g.locator(`input[data-g="${gid}"][value=new]`).check();
  await row.locator('input[value=change]').check();
  await row.locator('textarea[data-rnote]').fill('looks note');
  const r = await p.evaluate(() => ({
    count: document.getElementById('lk-count').textContent, out: document.getElementById('out').value,
    gate: (document.querySelector('#p8 article.look input[data-g][value=change]') || {}).checked,
    t44: [...document.querySelectorAll('#p8 button, #p8 summary, #p8 .gopt, #p8 .lpick label, #p8 .lk-index a')]
      .filter(el => { const b = el.getBoundingClientRect(); return b.width && b.height && b.height < 43.5; }).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().height)),
  }));
  const modeOk = !modes.length || modes.join() === 'old,cmp+range,new';
  const ok = modeOk && r.count.startsWith('1 of') && r.gate && r.out.includes('NEW LOOKS') && r.out.includes(code) && r.out.includes('looks note') && !r.t44.length;
  return { ok, line: `looks=${ok ? 'OK' : 'FAIL'} modes=${modes.join('/')} count="${r.count}" gate->change=${r.gate} t44=${r.t44.length}${r.t44.length ? JSON.stringify(r.t44.slice(0, 4)) : ''}` };
}
const browser = await chromium.launch();
let fail = 0;
for (const [w, h] of [[390, 844], [834, 1112], [1366, 768], [1920, 1080]]) for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' });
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
    // touch targets: every visible control in the top bar, part 6, rail, cells and phone bar is at least 44 px tall
    const t44 = [...document.querySelectorAll('.top button, .top select, .top a.ring, #p6 button, #p6 .opt, #p6 summary, .cells a, .rail a, .mbar button')]
      .filter(el => { const b = el.getBoundingClientRect(); return b.width && b.height && b.height < 43.5; }).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().height));
    return { scrollW: document.documentElement.scrollWidth, vw, wide, small, t44, cards: document.querySelectorAll('.dec').length, imgs: document.querySelectorAll('.dec img').length };
  });
  // the decide pane shows one question at a time: open a question by its hash first
  const show = async n => { await p.evaluate(n => { location.hash = '#d' + n; }, n); await p.locator('#d' + n).waitFor({ state: 'visible' }); };
  // questions the Owner already answered in TEAM_CHAT (data-owner) are counted as done and have no radios.
  // answer flow: first open question gets its first option; the next open question that has pictures gets option 2 + a note + zoom.
  const pick = await p.evaluate(() => {
    const open = [...document.querySelectorAll('.dec:not([data-owner])')];
    const a = open[0], b = open.slice(1).find(d => d.querySelector('.zoom'));
    return { own: document.querySelectorAll('.dec[data-owner]').length, n1: a && a.dataset.n, n2: b && b.dataset.n };
  });
  // with only one open question, the second step re-answers that same question (option 2 + note), so one card is counted
  const { own, n1 } = pick, n2 = pick.n2 || n1, opened = pick.n2 ? 2 : 1;
  if (!n1) {
    // every question is answered by the Owner: no radios to drive, so check layout, the done count, the review list, parts and zoom on an answered card
    const zn = await p.evaluate(() => { const d = [...document.querySelectorAll('.dec')].find(x => x.querySelector('.zoom')); return d && d.dataset.n; });
    const count = await p.locator('#done-count').textContent();
    const rv = await p.evaluate(() => ({ rows: document.querySelectorAll('#rv li').length, titles: document.querySelectorAll('#rv li .rt').length }));
    let dlg = true, fcs = 'big-close';
    if (zn) { await show(zn); await p.locator(`#d${zn} .zoom`).first().click(); dlg = await p.locator('#big').evaluate(d => d.open); fcs = await p.evaluate(() => document.activeElement && document.activeElement.id); await p.keyboard.press('Escape'); }
    const ok = r.scrollW <= r.vw && !r.wide.length && r.cards > 0 && own === r.cards && count.startsWith(`${r.cards} of ${r.cards}`) && dlg && fcs === 'big-close' && rv.rows === r.cards && !errs.length && !r.t44.length;
    if (!ok) fail++;
    console.log(`${w} ${scheme} ${ok ? 'OK' : 'FAIL'} all-answered scrollW=${r.scrollW}/${r.vw} wide=${JSON.stringify(r.wide)} t44=${r.t44.length}${r.t44.length ? JSON.stringify(r.t44.slice(0, 6)) : ''} cards=${r.cards} owner=${own} imgs=${r.imgs} count="${count}" zoom=${dlg} focus=${fcs} rv=${rv.titles}/${rv.rows} errs=${errs.length}${errs.length ? ' ' + errs[0] : ''}`);
    if (zn) { await p.locator(`#d${zn}`).evaluate(e => e.scrollIntoView({ block: 'start' })); await p.screenshot({ path: `${OUT}/d${zn}-${w}-${scheme}.png` }); }
    if (w === 1920 && scheme === 'light') await p.screenshot({ path: `${OUT}/full-1920.png`, fullPage: true });
    await ctx.close();
    continue;
  }
  await show(n1);
  await p.locator(`#d${n1} .opt`).first().click();
  await show(n2);
  await p.locator(`#d${n2} .opt`).nth(1).click();
  await p.locator(`#d${n2} .addnote`).click();
  await p.locator(`textarea[data-note="${n2}"]`).fill('test note');
  const count = await p.locator('#done-count').textContent();
  await p.locator('#copy').click();
  await p.waitForFunction(() => (document.getElementById('copy-msg').textContent || '').length > 0, null, { timeout: 3000 }).catch(() => {});
  const out = await p.locator('#out').inputValue();
  const msg = await p.locator('#copy-msg').textContent();
  // review rows carry the short question title as well as the answer; part numbers follow page order and match Jump to
  const rv = await p.evaluate(() => ({ rows: document.querySelectorAll('#rv li').length, titles: document.querySelectorAll('#rv li .rt').length }));
  const parts = await p.evaluate(() => {
    const shown = [...document.querySelectorAll('.sh .n, .since h3 .n')].map(n => ({ n: +n.textContent, y: n.getBoundingClientRect().top + scrollY, id: n.closest('[id^=p]').id }));
    shown.sort((a, b) => a.y - b.y);
    const jump = Object.fromEntries([...document.querySelectorAll('#jump option')].filter(o => /^p\d$/.test(o.value)).map(o => [o.value, +o.textContent.split(' ')[0]]));
    return { inOrder: shown.every((s, i) => s.n === i + 1), matches: shown.every(s => jump[s.id] === s.n), list: shown.map(s => s.id + '=' + s.n).join(',') };
  });
  const lk = await looks(p);
  if (!lk.ok) fail++;
  console.log(`  ${w} ${scheme} ${lk.line}`);
  if (await p.locator('#p8 .lr').count()) { await p.locator('#p8 .lr').first().evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/looks-${w}-${scheme}.png` }); }
  await p.reload();
  const lkKept = await p.locator('#lk-count').textContent().catch(() => '1 of');
  if (!lkKept.startsWith('1 of')) { fail++; console.log(`  FAIL looks answer not kept after reload: "${lkKept}"`); }
  const kept = await p.locator('#done-count').textContent();
  await show(n2);
  await p.locator(`#d${n2} .zoom`).first().click();
  const dlg = await p.locator('#big').evaluate(d => d.open);
  const fcs = await p.evaluate(() => document.activeElement && document.activeElement.id);
  await p.keyboard.press('Escape');
  const want = `${own + opened} of ${r.cards}`;
  const ok = r.scrollW <= r.vw && !r.wide.length && r.cards > 0 && count.startsWith(want) && kept.startsWith(want) && out.includes(`${n2}. `) && out.includes('test note')
    && dlg && fcs === 'big-close' && rv.rows === r.cards && rv.titles === r.cards && parts.inOrder && parts.matches && !errs.length && !r.t44.length;
  if (!ok) fail++;
  console.log(`${w} ${scheme} ${ok ? 'OK' : 'FAIL'} scrollW=${r.scrollW}/${r.vw} wide=${JSON.stringify(r.wide)} small=${r.small} t44=${r.t44.length}${r.t44.length ? JSON.stringify(r.t44.slice(0, 6)) : ''} cards=${r.cards} owner=${own} picked=${n1},${n2} imgs=${r.imgs} count="${count}" kept="${kept}" copy="${msg}" zoom=${dlg} focus=${fcs} rvTitles=${rv.titles}/${rv.rows} parts=${parts.list} order=${parts.inOrder} jump=${parts.matches} errs=${errs.length}${errs.length ? ' ' + errs[0] : ''}`);
  await p.locator('#clear').click(); await p.locator('#clear').click();
  const cleared = await p.locator('#done-count').textContent();
  if (!cleared.startsWith(`${own} of ${r.cards}`)) { fail++; console.log(`  FAIL clear left "${cleared}", want ${own} (Owner answers stay)`); }
  const lkCleared = await p.locator('#lk-count').textContent().catch(() => '0 of');
  if (!lkCleared.startsWith('0 of')) { fail++; console.log(`  FAIL clear left looks "${lkCleared}"`); }
  await p.locator('#p6').scrollIntoViewIfNeeded();
  await p.locator(`#d${n2}`).evaluate(e => e.scrollIntoView({ block: 'start' }));
  await p.screenshot({ path: `${OUT}/d${n2}-${w}-${scheme}.png` });
  if (w === 1920 && scheme === 'light') await p.screenshot({ path: `${OUT}/full-1920.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
process.exit(fail ? 1 : 0);
