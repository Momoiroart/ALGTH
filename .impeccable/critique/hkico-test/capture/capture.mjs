// Read-only capture of Claude's synthetic full-test harness (synthetic-hkico-test.html, invented content only) for the
// D1-D5 self-score (Relief 18 Nov 11:27). Synthetic, not live: no login, backend, save or exam text.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-t1-map/.impeccable/critique/hkico-test/capture/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5188';
const SIZES = process.env.SIZES ? process.env.SIZES.split(',').map(s => s.split('x').map(Number)) : [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [375, 812], [390, 844]];
const VIEWS = SIZES.flatMap(([w, h]) => ['th', 'en'].map(lang => ({ name: `${w}x${h}-${lang}`, w, h, lang }))).filter(v => !process.env.ONLY || process.env.ONLY.split(',').includes(v.name));
const STEP = Number(process.env.STEP || 1);
const results = {};
const browser = await chromium.launch();
// SCALE=2: a 3840x2160 TV at Windows display scale 200% (Owner 19 Nov ~12:45) = CSS 1920x1080 at device pixel ratio 2.
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.SCALE || 1) })).newPage();

const measure = () => page.evaluate(() => {
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; };
  const q = (s) => document.querySelector(s);
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const hit = (a, b) => a && b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const stepper = R(q('.kit-stepper'));
  const barItems = ['.kit-exit', '.kit-lesson-title', '.save-state, .kit-save', '.lesson-more > summary', '.kit-next', '.topbar-right'].map(s => [...document.querySelectorAll(s)].filter(vis)[0]).filter(Boolean);
  const overlaps = barItems.filter(e => hit(stepper, R(e))).map(e => e.className || e.tagName);
  // The task prompt: whole words in view, inside every clip box, above "More below" and the dock.
  const prompt = [...document.querySelectorAll('[id$="-prompt"]')].filter(vis)[0];
  let promptShown = null;
  if (prompt) {
    const box = prompt.getBoundingClientRect(); let top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
    for (let el = prompt.parentElement; el && el !== document.body; el = el.parentElement) { if (getComputedStyle(el).overflowY === 'visible') continue; const c = el.getBoundingClientRect(); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
    const scroller = prompt.closest('.kit-zone-scroll'); const more = scroller?.querySelector(':scope > .kit-zone-more');
    if (more && !more.hidden && vis(more)) bottom = Math.min(bottom, more.getBoundingClientRect().top);
    const dock = q('.lf-dock'); if (dock && innerWidth < 1280) bottom = Math.min(bottom, dock.getBoundingClientRect().top);
    promptShown = { px: Math.max(0, Math.round(bottom - top)), of: Math.round(box.height), top: Math.round(box.top) };
  }
  const lines = [...document.querySelectorAll('.prose-exam-line')].filter(vis).slice(0, 4).map(e => ({ lang: e.lang, ff: getComputedStyle(e).fontFamily.split(',')[0], lh: getComputedStyle(e).lineHeight, fs: getComputedStyle(e).fontSize, display: getComputedStyle(e).display }));
  const choices = [...document.querySelectorAll('.lf-answer label, .lf-answer button')].filter(vis).slice(0, 5).map(e => getComputedStyle(e.querySelector('span, p') || e).fontFamily.split(',')[0]);
  const dock = q('.lf-dock'); const held = q('[data-round="held"]');
  const ctl = [...document.querySelectorAll('button, a[href], select, summary, input[type=radio]')].filter(vis);
  const small = ctl.map(e => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24), ...R(e) })).filter(c => c.h < 44 || c.w < 44);
  // R1 (Relief 12:48): the first choice card starts in the first screen, above every clip box, "More below" and the dock.
  const first = [...document.querySelectorAll('.lf-answer .py-choice li, .lf-answer label')].filter(vis)[0];
  let firstChoice = null;
  if (first) {
    const top = first.getBoundingClientRect().top; let limit = innerHeight;
    for (let el = first.parentElement; el && el !== document.body; el = el.parentElement) { if (getComputedStyle(el).overflowY === 'visible') continue; limit = Math.min(limit, el.getBoundingClientRect().bottom); }
    const more = first.closest('.kit-zone-scroll')?.querySelector(':scope > .kit-zone-more'); if (more && !more.hidden && vis(more)) limit = Math.min(limit, more.getBoundingClientRect().top);
    if (dock) limit = Math.min(limit, dock.getBoundingClientRect().top);
    firstChoice = { top: Math.round(top), limit: Math.round(limit), inFirstScreen: top + 24 < limit, choices: [...document.querySelectorAll('.lf-answer .py-choice li')].filter(vis).map(e => Math.round(e.getBoundingClientRect().bottom)) };
  }
  // Round 3 #1 (Relief 14:03): every task part row sits above "More below", the dock and every clip box.
  const partRows = [...document.querySelectorAll('.lf-brief-part')].filter(vis);
  let parts = null;
  if (partRows.length) {
    let limit = innerHeight;
    for (let el = partRows[0].parentElement; el && el !== document.body; el = el.parentElement) { if (getComputedStyle(el).overflowY === 'visible') continue; limit = Math.min(limit, el.getBoundingClientRect().bottom); }
    const more = partRows[0].closest('.kit-zone-scroll')?.querySelector(':scope > .kit-zone-more'); if (more && !more.hidden && vis(more)) limit = Math.min(limit, more.getBoundingClientRect().top);
    if (dock) limit = Math.min(limit, dock.getBoundingClientRect().top);
    const bottoms = partRows.map(e => Math.round(e.getBoundingClientRect().bottom));
    parts = { n: partRows.length, heights: partRows.map(e => Math.round(e.getBoundingClientRect().height)), last: bottoms.at(-1), limit: Math.round(limit), allShown: bottoms.every(b => b <= limit) };
  }
  // N1: choice columns (distinct left edges of the cards).
  const cols = new Set([...document.querySelectorAll('.lf-answer .py-choice li')].filter(vis).map(e => Math.round(e.getBoundingClientRect().left))).size;
  // R3: the question picture's width against its column.
  const qimg = [...document.querySelectorAll('.py-question-media img')].filter(vis)[0];
  const picture = qimg ? { w: Math.round(qimg.getBoundingClientRect().width), h: Math.round(qimg.getBoundingClientRect().height), col: Math.round(qimg.closest('.kit-zone, .kit-workspace-zone')?.getBoundingClientRect().width ?? 0) } : null;
  const emptyBox = q('.py-test-empty'); const emptyIcon = emptyBox?.querySelector('svg');
  const empty = emptyBox ? { box: R(emptyBox), icon: R(emptyIcon), centred: emptyIcon ? Math.abs((emptyIcon.getBoundingClientRect().left + emptyIcon.getBoundingClientRect().right) / 2 - (emptyBox.getBoundingClientRect().left + emptyBox.getBoundingClientRect().right) / 2) < 4 : false } : null;
  // R1: no box inside the task zone scrolls on its own (the zone body is the one scroller).
  const taskZone = [...document.querySelectorAll('.kit-zone')].find(z => z.querySelector('.lf-brief'));
  const nested = taskZone ? [...taskZone.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1; }).map(e => `${e.className}`.slice(0, 40)) : [];
  // R2: dock rows (distinct tops of the status line and buttons).
  const dockParts = dock ? [...dock.querySelectorAll('.lf-dock-status, button, a')].filter(vis).map(e => Math.round(e.getBoundingClientRect().top)) : [];
  // Round 3 #5: rows by vertical centre (a status line centred beside a taller button is on the same row).
  const dockCentres = dock ? [...dock.querySelectorAll('.lf-dock-status, button, a')].filter(vis).map(e => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; }).sort((a, b) => a - b) : [];
  const dockRows = dockCentres.reduce((rows, c, i) => rows + (i && c - dockCentres[i - 1] > 12 ? 1 : 0), dockCentres.length ? 1 : 0);
  // R4: no phrase run spills out of its line box (a run that would split is kept whole, so it must fit).
  const spill = [...document.querySelectorAll('.lf-phrase')].filter(vis).filter(e => { const p = e.parentElement.getBoundingClientRect(); const r = e.getBoundingClientRect(); return r.right > p.right + 1 || r.left < p.left - 1; }).length;
  // Picture options load (Set 7 EN 1920: empty edges).
  const imgs = [...document.querySelectorAll('.py-option-media img')].map(i => i.complete && i.naturalWidth > 0);
  // Scored mode: the lock mark, the score page and the Try-it box.
  const scored = { mark: q('.py-test-mark')?.getAttribute('data-mark') ?? null, locked: !!q('.lf-answer fieldset:disabled'), score: q('[data-testid=test-score]')?.textContent?.trim() ?? null, scoreBox: R(q('[data-testid=test-score]')), marks: [...document.querySelectorAll('.py-test-marks li')].map(e => e.getAttribute('data-mark')).join(''), try: R(q('[data-testid=test-try]')) };
  return {
    scored, firstChoice, nested, dockRows, spill, imgs, parts, cols, picture, empty,
    // R3: the bottom edge of each workspace zone's panel (trace, task, stage); full height = all equal.
    zoneBottoms: [...document.querySelectorAll('.kit-workspace-zone')].filter(vis).map(z => { const k = z.querySelector(':scope > .kit-zone, :scope > .lf-stage > .kit-stage'); return k ? Math.round(k.getBoundingClientRect().bottom) : null; }),
    doc: { scrollW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, scrollH: document.documentElement.scrollHeight, vh: innerHeight },
    bar: R(q('.kit-topbar')), stepper, overlaps, stepNodes: [...document.querySelectorAll('.kit-step-node')].filter(vis).length,
    zones: [...document.querySelectorAll('.kit-zone')].filter(vis).map(z => ({ t: z.querySelector('h2')?.textContent?.trim().slice(0, 18), ...R(z) })),
    promptShown, lines, choices,
    dock: R(dock), dockShare: dock ? +(dock.getBoundingClientRect().height / innerHeight).toFixed(2) : null, dockStatus: q('.lf-dock-status')?.textContent,
    held: R(held), moreVisible: [...document.querySelectorAll('.kit-zone-more')].filter(e => !e.hidden && vis(e)).length,
    small,
  };
});

for (const v of VIEWS) {
  await page.setViewportSize({ width: v.w, height: v.h });
  await page.goto(`${BASE}/synthetic-hkico-test.html?lang=${v.lang}${process.env.QUERY ? `&${process.env.QUERY}` : ''}`);
  // WAIT=ms: a longer settle for the 3D stage (headless WebGL can paint after 2.5 s at 1920).
  await page.waitForTimeout(Number(process.env.WAIT || 2500));
  if (STEP > 1) {
    const node = page.locator('.kit-step-node').nth(STEP - 1);
    if (await node.isVisible().catch(() => false)) await node.click();
    // A phone shows no step nodes: walk forward with the main button instead.
    else for (let i = 1; i < STEP; i++) { await page.locator('.lf-dock [data-main-action]').click(); await page.waitForTimeout(500); }
    await page.waitForTimeout(1200);
  }
  // TRY=1: bring the Try-it playground (under the picture) into view for its own picture.
  if (process.env.TRY) { await page.locator('[data-testid=test-try]').scrollIntoViewIfNeeded().catch(() => undefined); await page.waitForTimeout(1500); }
  // TRYOPEN=1: press the playground's opener ("Try it freely", or "Open full screen" on a wide screen) for the dialog.
  if (process.env.TRYOPEN) { await page.locator('[data-testid=test-try] .block-sandbox-open, .py-test-try-foot .block-sandbox-open').first().click(); await page.waitForTimeout(2000); }
  // PICK=1: pick the first choice and press Check (the closed test: ?shut=1 refuses that check).
  if (process.env.PICK) {
    await page.locator('.lf-answer label:visible').first().click();
    await page.locator('[data-testid=question-check]:visible').first().click(); await page.waitForTimeout(1200);
    await page.locator('[data-mark=closed]').first().scrollIntoViewIfNeeded().catch(() => undefined); await page.waitForTimeout(400);
  }
  const m = await measure();
  const tag = `${STEP > 1 ? `-q${STEP}` : ''}${process.env.TAG ? `-${process.env.TAG}` : ''}`;
  await page.screenshot({ path: `${OUT}/${v.name}${tag}.png` });
  results[v.name] = m;
  console.log(v.name, JSON.stringify({ scored: m.scored, parts: m.parts, cols: m.cols, picture: m.picture, empty: m.empty, first: m.firstChoice && { top: m.firstChoice.top, limit: m.firstChoice.limit, ok: m.firstChoice.inFirstScreen }, nested: m.nested, rows: m.dockRows, spill: m.spill, imgs: m.imgs.length ? `${m.imgs.filter(Boolean).length}/${m.imgs.length}` : '-', zones: m.zones.map(z => z.h), zb: m.zoneBottoms, doc: m.doc, overlaps: m.overlaps, stepper: m.stepper, nodes: m.stepNodes, prompt: m.promptShown, lines: m.lines.slice(0, 2), dock: m.dock?.h, share: m.dockShare, status: m.dockStatus, more: m.moreVisible, small: m.small.length }));
}
if (process.env.LOADING) {
  for (const lang of ['th', 'en']) for (const [w, h] of [[1440, 900], [375, 812]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${BASE}/synthetic-hkico-test.html?lang=${lang}&closed=1`); await page.waitForTimeout(2500);
    const c = await page.evaluate(() => ({ card: !!document.querySelector('.restricted-card[data-state=closed]'), back: document.querySelector('.restricted-back')?.getBoundingClientRect().height, saved: !!document.querySelector('.save-state, .kit-save'), scrollW: document.documentElement.scrollWidth, vw: innerWidth }));
    console.log(`closed ${w}x${h}-${lang}`, JSON.stringify(c));
    await page.screenshot({ path: `${OUT}/${w}x${h}-${lang}-closed.png` });
  }
}
fs.writeFileSync(`${OUT}/measure${STEP > 1 ? `-q${STEP}` : ''}${process.env.TAG ? `-${process.env.TAG}` : ''}.json`, JSON.stringify(results, null, 2));
await browser.close();
