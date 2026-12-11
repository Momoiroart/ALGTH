// Mars M1L1 pilot gate (patch rev 2). Repeatable: the same script runs the "before" build (Tester 0ded0367) and the
// "after" build (rev 2 applied), writes the pinned frames + a JSONL of every check, and a side-by-side sheet against the
// Owner-accepted CP2 frame. It launches Chromium: run ONLY inside a Lead-granted heavy slot, after build-harness.mjs.
//   node platform/scripts/verify/mars-m1l1-pilot/gate.mjs --plan                   (prints frames + checks, launches nothing)
//   MARS_PILOT_OUT=<dir>/before MARS_PILOT_LABEL=before node ...gate.mjs --baseline (records, never fails: the old state)
//   MARS_PILOT_OUT=<dir>/after  MARS_PILOT_LABEL=after  node ...gate.mjs            (exit 1 on any failed check)
//   MARS_PILOT_BEFORE=<dir>/before  adds the before frame to each sheet (optional)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const platform = path.resolve(here, '../../..');
const repo = path.resolve(platform, '..');
const out = path.resolve(process.env.MARS_PILOT_OUT ?? path.join(repo, 'evidence/m1l1-pilot/run'));
const label = process.env.MARS_PILOT_LABEL ?? 'after';
const baseline = process.argv.includes('--baseline');
const sha = (() => { try { return execSync('git rev-parse --short=8 HEAD', { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'nogit'; } })();
const dist = path.join(out, 'harness-dist');
/** Owner-accepted end frame (pixel-identical to the Owner's image, checked 11 Dec): EN 1440 Full, Mission 1 done. */
const OWNER = 'C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-m1-verify/evidence/cp2/verify-9bbe7edd/9bbe7edd-desktop-en-celebrate.png';
const CP2 = 'C:/ALGTH-Work/active/ALGTH-Visual-Coding/mars-m1-verify/evidence/cp2/verify-9bbe7edd';

const VP = { d1440: { width: 1440, height: 900 }, m390: { width: 390, height: 844 }, m320: { width: 320, height: 568 } };
const mobile = key => key !== 'd1440';
/** Pinned frames (same states as the CP2 9bbe7edd set, plus the drawer and Lite states this patch changes). */
const FRAMES = [
  ...['d1440', 'm390'].flatMap(vp => ['en', 'th'].flatMap(lang => ['full', 'lite'].flatMap(mode => ['idle', 'celebrate'].map(state => ({ vp, lang, mode, state }))))),
  ...['m390', 'm320'].flatMap(vp => ['en', 'th'].flatMap(lang => ['drawer-closed', 'drawer-open'].map(state => ({ vp, lang, mode: 'full', state })))),
  ...['m390', 'm320'].flatMap(vp => ['en', 'th'].flatMap(lang => ['tutorial-closed', 'tutorial-open'].map(state => ({ vp, lang, mode: 'lite', state })))),
];
const frameName = f => `m1l1-${label}-${f.vp}-${f.lang}-${f.mode}-${f.state}.png`;
const CHECKS = [
  'A  Lite/calm: Cadet Mina face is an <img> that loaded (naturalWidth > 0, visible) at 52px desktop and 38px phone',
  'B  End (Full + Lite): line "The base lights up! Mission done." / "ไฟฐานติดแล้ว! ภารกิจสำเร็จ", Next mission shown, Rover tag on the dock (3D)',
  'B2 Lite end: dock still point has data-lit; Rover img box with and without data-lit equal within 1px',
  'C1 320/390 TH/EN: drawer closed on load (no visible .blocklyFlyout), toggle aria-expanded=false, every block label hit-tests to its block',
  'C2 toggle opens: aria-expanded=true, flyout right edge <= panel right edge, no horizontal page overflow',
  'C3 Escape from toggle / X / a block in the drawer closes it and focus is on the toggle',
  'C4 canvas tap closes it and focus is NOT moved to the toggle; drag a block from the drawer closes it and adds the block',
  'C5 rotate 390x844 -> 844x390 -> 390x844 with an unsaved dropped block: block count kept, toggle hidden on wide, aria-expanded=false after',
  'D  first-time tutorial on phone: ring on the toggle with the open line while closed; on the flyout with the drag line once open',
  'E  XP once: last mission run -> 1 complete; run again -> still 1; reload from the saved draft -> 5 done, "Lesson complete. XP saved.", run -> 0 new completes',
  'F  desktop 1440: code panel and flyout geometry recorded (compare before/after; the patch must not change it)',
  'G  0 page errors, 0 console errors',
];

if (process.argv.includes('--plan')) {
  console.log(`Mars M1L1 pilot gate (${label}, sha ${sha}) -> ${out}`);
  console.log(`frames (${FRAMES.length}):`); for (const f of FRAMES) console.log(`  ${frameName(f)}`);
  console.log(`sheets: compare-<vp>-<lang>-<mode>-celebrate.png = Owner/CP2 | ${process.env.MARS_PILOT_BEFORE ? 'before | ' : ''}${label}`);
  console.log('checks:'); for (const c of CHECKS) console.log(`  ${c}`);
  process.exit(0);
}

const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.bin': 'application/octet-stream' };
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error(`missing ${dist} (run build-harness.mjs first)`); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const logPath = path.join(out, `gate-${label}-${sha}.jsonl`);
fs.writeFileSync(logPath, '');
const record = row => fs.appendFileSync(logPath, JSON.stringify({ label, sha, ...row }) + '\n');
const failures = [];
const check = (ok, id, where, detail = '') => { record({ kind: ok ? 'pass' : 'fail', id, where, detail }); if (!ok) failures.push(`${id} ${where}: ${detail}`); };

const { chromium } = await import(pathToFileURL(path.join(platform, 'node_modules/@playwright/test/index.mjs')).href);
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
async function open(vp, lang, query, context) {
  const ctx = context ?? await browser.newContext({ viewport: VP[vp], deviceScaleFactor: mobile(vp) ? 2 : 1, isMobile: mobile(vp), hasTouch: mobile(vp) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.route('http://mars.test/**', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(dist + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: fs.readFileSync(file), contentType: mime[path.extname(file)] ?? 'application/octet-stream' });
  });
  await page.goto(`http://mars.test/?lang=${lang}&${query}`);
  await page.locator('.mars-run').waitFor({ timeout: 25000 });
  await page.waitForFunction(() => !!window.marsHarness, null, { timeout: 20000 });
  return { page, ctx, errors };
}
const shoot = async (page, f) => { await settle(page); await page.screenshot({ path: path.join(out, frameName(f)), fullPage: true, timeout: 20000 }); };
const box = (page, sel) => page.locator(sel).first().boundingBox().catch(() => null);
const modeQuery = mode => mode === 'lite' ? 'lite=1' : 'motion=full';
const doneLine = { en: 'The base lights up! Mission done.', th: 'ไฟฐานติดแล้ว! ภารกิจสำเร็จ' };
const openLine = { en: 'Tap "Blocks" to open the blocks first.', th: 'แตะปุ่ม “บล็อก” เพื่อเปิดแถบบล็อกก่อน' };
const dragLine = { en: 'Drag "drive forward 1" under "when clicked".', th: 'ลาก “เดินหน้า 1 ช่อง” มาต่อใต้ “เมื่อคลิก”' };
const flyoutShown = page => page.evaluate(() => { const f = document.querySelector('.mars-code .blocklyFlyout'); if (!f) return false; const r = f.getBoundingClientRect(); return getComputedStyle(f).display !== 'none' && r.width > 0; });
// Top-level block groups on the program canvas (a child block inside a stack is nested, so count direct children only).
const mainBlocks = page => page.locator('.mars-blockly svg.blocklySvg > g.blocklyWorkspace > g.blocklyBlockCanvas > g.blocklyDraggable').count();
const overlap = (a, b) => !!a && !!b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

try {
  // 1. Idle + end frames, Full and Lite, desktop and phone (A, B, B2, F, G).
  for (const f of FRAMES.filter(f => f.state === 'idle')) {
    const where = `${f.vp}/${f.lang}/${f.mode}`;
    const { page, ctx, errors } = await open(f.vp, f.lang, `${modeQuery(f.mode)}&mission=0&program=answer`);
    try {
      if (f.mode === 'full') await page.locator('.mars-3d').waitFor({ timeout: 15000 }).catch(() => check(false, 'B', where, '3D stage did not load (fell back to 2D)'));
      if (f.mode === 'lite') {
        const cadet = await page.evaluate(() => { const img = document.querySelector('.mars-cadet img'); const span = document.querySelector('.mars-cadet');
          return { img: !!img, loaded: !!img && img.complete && img.naturalWidth > 0, size: span ? Math.round(span.getBoundingClientRect().width) : 0, bg: span ? getComputedStyle(span).backgroundImage : '' }; });
        check(cadet.img && cadet.loaded, 'A', where, JSON.stringify(cadet));
        check(cadet.size === (mobile(f.vp) ? 38 : 52), 'A', `${where}/size`, String(cadet.size));
      }
      if (f.vp === 'd1440') record({ kind: 'info', id: 'F', where, panel: await box(page, '.mars-code'), flyout: await box(page, '.mars-code .blocklyFlyout'), stage: await box(page, '.mars-stage') });
      await shoot(page, f);
      await page.locator('.mars-run').click();
      await page.locator('.mars-line[data-mood="right"]').waitFor({ timeout: 30000 });
      check((await page.locator('.mars-line').innerText()).trim() === doneLine[f.lang], 'B', where, await page.locator('.mars-line').innerText());
      check(await page.locator('.mars-next').count() === 1, 'B', `${where}/next`, 'Next mission button');
      if (f.mode === 'lite') {
        const lit = await page.evaluate(() => {
          const point = [...document.querySelectorAll('.mars-still-point[data-lit]')].find(p => p.getBoundingClientRect().width > 0);
          const img = point?.querySelector('img'); if (!point || !img) return null;
          const a = img.getBoundingClientRect(); point.removeAttribute('data-lit'); const b = img.getBoundingClientRect(); point.setAttribute('data-lit', '');
          return { with: [a.x, a.y, a.width, a.height], without: [b.x, b.y, b.width, b.height] };
        });
        check(!!lit, 'B2', where, 'no visible lit dock with the Rover on it');
        if (lit) check(lit.with.every((v, i) => Math.abs(v - lit.without[i]) <= 1), 'B2', `${where}/rover-box`, JSON.stringify(lit));
      }
      await shoot(page, { ...f, state: 'celebrate' });
      check(errors.length === 0, 'G', where, errors.join(' | '));
    } finally { await ctx.close(); }
  }

  // 2. Phone drawer, focus, drop, rotation (C1-C5), 320 and 390, TH and EN.
  for (const vp of ['m390', 'm320']) for (const lang of ['en', 'th']) {
    const where = `${vp}/${lang}`;
    const { page, ctx, errors } = await open(vp, lang, 'motion=full&mission=1&program=none');
    try {
      const toggle = page.locator('.mars-palette-toggle');
      check(await toggle.isVisible().catch(() => false), 'C1', `${where}/toggle`, 'toggle not visible');
      check(!(await flyoutShown(page)), 'C1', `${where}/closed`, 'flyout visible on load');
      check(await toggle.getAttribute('aria-expanded').catch(() => null) === 'false', 'C1', `${where}/aria`, 'aria-expanded');
      const hits = await page.evaluate(() => [...document.querySelectorAll('.mars-blockly svg.blocklySvg > g.blocklyWorkspace .blocklyText')].map(t => {
        const r = t.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const panel = document.querySelector('.mars-code').getBoundingClientRect();
        return { text: t.textContent, ok: !!hit?.closest('.blocklyDraggable') && !hit.closest('.blocklyFlyout'), inside: r.left >= panel.left && r.right <= panel.right };
      }));
      check(hits.length > 0 && hits.every(h => h.ok && h.inside), 'C1', `${where}/labels`, JSON.stringify(hits));
      await shoot(page, { vp, lang, mode: 'full', state: 'drawer-closed' });
      await toggle.click(); await settle(page);
      check(await flyoutShown(page), 'C2', `${where}/open`, 'flyout not shown after toggle');
      check(await toggle.getAttribute('aria-expanded').catch(() => null) === 'true', 'C2', `${where}/aria`, 'aria-expanded');
      const [fly, panel] = [await box(page, '.mars-code .blocklyFlyout'), await box(page, '.mars-code')];
      check(!!fly && !!panel && fly.x + fly.width <= panel.x + panel.width + 0.5, 'C2', `${where}/edge`, JSON.stringify({ fly, panel }));
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'C2', `${where}/overflow`, 'horizontal overflow');
      await shoot(page, { vp, lang, mode: 'full', state: 'drawer-open' });
      // Escape from the toggle, the X, a block in the drawer.
      for (const from of ['toggle', 'close', 'block']) {
        if (!(await flyoutShown(page))) { await toggle.click(); await settle(page); }
        if (from === 'toggle') await toggle.focus();
        if (from === 'close') await page.locator('.mars-palette-close').focus().catch(() => {});
        if (from === 'block') await page.locator('.mars-code .blocklyFlyout .blocklyDraggable').first().focus().catch(() => page.locator('.mars-code .blocklyFlyout').focus());
        await page.keyboard.press('Escape'); await settle(page);
        const state = await page.evaluate(() => ({ focus: document.activeElement?.className ?? '', expanded: document.querySelector('.mars-palette-toggle')?.getAttribute('aria-expanded') }));
        check(!(await flyoutShown(page)) && state.expanded === 'false' && /mars-palette-toggle/.test(String(state.focus)), 'C3', `${where}/escape-${from}`, JSON.stringify(state));
      }
      // Canvas tap: empty canvas between the open drawer and the vertical scrollbar (the corner is the scrollbar handle).
      await toggle.click(); await settle(page);
      const canvas = await box(page, '.mars-blockly');
      const flyBox = await box(page, '.mars-code .blocklyFlyout');
      const tapX = ((flyBox ? flyBox.x + flyBox.width : canvas.x) + canvas.x + canvas.width) / 2 - 20;
      await page.mouse.click(tapX, canvas.y + canvas.height / 2); await settle(page);
      const tap = await page.evaluate(() => ({ focus: document.activeElement?.className ?? '', expanded: document.querySelector('.mars-palette-toggle')?.getAttribute('aria-expanded') }));
      check(!(await flyoutShown(page)) && tap.expanded === 'false' && !/mars-palette-toggle/.test(String(tap.focus)), 'C4', `${where}/canvas-tap`, JSON.stringify(tap));
      // Drag a block from the drawer onto the canvas.
      const before = await mainBlocks(page);
      await toggle.click(); await settle(page);
      // Drag a block out of the drawer: grab near its top-left and pull right, as a learner does (a long diagonal pull
      // first scrolls the drawer instead).
      const src = await box(page, '.mars-code .blocklyFlyout .blocklyDraggable >> nth=1');
      if (src) {
        await page.mouse.move(src.x + 14, src.y + 14); await page.mouse.down();
        for (let k = 1; k <= 15; k++) await page.mouse.move(src.x + 14 + k * 12, src.y + 14 + k * 2);
        await page.mouse.up(); await settle(page);
      }
      const after = await mainBlocks(page);
      check(!!src && after > before && !(await flyoutShown(page)), 'C4', `${where}/drop`, JSON.stringify({ before, after }));
      // Rotation across 720px and back.
      await page.setViewportSize({ width: VP[vp].height, height: VP[vp].width }); await page.waitForTimeout(400);
      const wide = { blocks: await mainBlocks(page), toggle: await toggle.isVisible().catch(() => false), flyout: await flyoutShown(page) };
      await page.setViewportSize(VP[vp]); await page.waitForTimeout(400);
      const back = { blocks: await mainBlocks(page), expanded: await toggle.getAttribute('aria-expanded').catch(() => null), flyout: await flyoutShown(page) };
      check(VP[vp].height <= 720 || (wide.blocks === after && !wide.toggle && wide.flyout), 'C5', `${where}/wide`, JSON.stringify(wide));
      check(back.blocks === after && back.expanded === 'false' && !back.flyout, 'C5', `${where}/back`, JSON.stringify(back));
      check(errors.length === 0, 'G', where, errors.join(' | '));
    } finally { await ctx.close(); }
  }

  // 3. First-time tutorial on the phone (D).
  for (const vp of ['m390', 'm320']) for (const lang of ['en', 'th']) {
    const where = `${vp}/${lang}`;
    const { page, ctx, errors } = await open(vp, lang, 'lite=1&mission=0&program=none&intro=on');
    try {
      for (let i = 0; i < 4 && await page.locator('.intro-cutscene').count(); i++) { await page.locator('.intro-next').click(); await settle(page); }
      await page.locator('.intro-coach').waitFor({ timeout: 10000 });
      await page.waitForTimeout(400);
      const closed = { say: (await page.locator('.intro-coach-say').innerText()).trim(), ring: await box(page, '.intro-ring'), target: await box(page, '.mars-palette-toggle') };
      check(closed.say === openLine[lang] && overlap(closed.ring, closed.target), 'D', `${where}/closed`, JSON.stringify(closed));
      await shoot(page, { vp, lang, mode: 'lite', state: 'tutorial-closed' });
      await page.locator('.mars-palette-toggle').click(); await page.waitForTimeout(400);
      const opened = { say: (await page.locator('.intro-coach-say').innerText()).trim(), ring: await box(page, '.intro-ring'), target: await box(page, '.mars-code .blocklyFlyout') };
      check(opened.say === dragLine[lang] && overlap(opened.ring, opened.target), 'D', `${where}/open`, JSON.stringify(opened));
      await shoot(page, { vp, lang, mode: 'lite', state: 'tutorial-open' });
      check(errors.length === 0, 'G', where, errors.join(' | '));
    } finally { await ctx.close(); }
  }

  // 4. XP once and reload (E): the harness keeps the draft and "completed" in localStorage, like the server would.
  for (const lang of ['en', 'th']) {
    const where = `m390/${lang}`;
    const first = await open('m390', lang, 'lite=1&mission=4&program=answer');
    try {
      await first.page.locator('.mars-run').click();
      await first.page.locator('.mars-saved').waitFor({ timeout: 30000 });
      await first.page.locator('.mars-run').click(); await first.page.waitForTimeout(1500);
      const once = await first.page.evaluate(() => window.marsHarness.completes);
      check(once === 1, 'E', `${where}/once`, String(once));
      const again = await open('m390', lang, 'lite=1&resume=1', first.ctx);
      const resumed = await again.page.evaluate(() => ({ resumed: window.marsHarness.resumed, done: document.querySelectorAll('.mars-steps li[data-state=done]').length, saved: document.querySelector('.mars-saved')?.textContent ?? '' }));
      await again.page.locator('.mars-run').click(); await again.page.waitForTimeout(1500);
      const extra = await again.page.evaluate(() => window.marsHarness.completes);
      check(resumed.resumed && resumed.done === 5 && resumed.saved.length > 0 && extra === 0, 'E', `${where}/reload`, JSON.stringify({ ...resumed, extra }));
      check(first.errors.length + again.errors.length === 0, 'G', `${where}/xp`, [...first.errors, ...again.errors].join(' | '));
    } finally { await first.ctx.close(); }
  }

  // 5. Side-by-side sheets: Owner/CP2 | (before) | this run, same state.
  const before = process.env.MARS_PILOT_BEFORE ? path.resolve(process.env.MARS_PILOT_BEFORE) : null;
  const cp2 = { 'd1440-en-full': OWNER, 'm390-en-full': path.join(CP2, '9bbe7edd-mobile-en-celebrate.png'), 'm390-th-full': path.join(CP2, '9bbe7edd-mobile-th-celebrate.png') };
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  for (const f of FRAMES.filter(f => f.state === 'celebrate')) {
    const key = `${f.vp}-${f.lang}-${f.mode}`;
    const cells = [[`CP2 9bbe7edd${cp2[key] === OWNER ? ' (Owner frame)' : ''}`, cp2[key] ?? cp2[`${f.vp}-${f.lang}-full`]]];
    if (before) cells.push(['before 0ded0367', path.join(before, frameName(f).replace(`-${label}-`, '-before-'))]);
    cells.push([`${label} ${sha}`, path.join(out, frameName(f))]);
    const html = cells.filter(([, file]) => file && fs.existsSync(file)).map(([title, file]) =>
      `<figure style="margin:0;flex:1"><figcaption style="font:700 16px sans-serif;padding:6px">${title}</figcaption><img style="width:100%" src="data:image/png;base64,${fs.readFileSync(file).toString('base64')}"></figure>`).join('');
    await sheet.setContent(`<body style="margin:0;background:#222;color:#fff;display:flex;gap:8px;align-items:flex-start">${html}</body>`);
    await sheet.screenshot({ path: path.join(out, `compare-${key}-celebrate.png`), fullPage: true });
  }
} finally { await browser.close(); }

const lines = fs.readFileSync(logPath, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
const passed = lines.filter(l => l.kind === 'pass').length, failed = lines.filter(l => l.kind === 'fail').length;
console.log(`M1L1 pilot gate ${label} ${sha}: ${passed} pass, ${failed} fail -> ${logPath}`);
for (const f of failures) console.log(' - ' + f);
process.exit(failures.length && !baseline ? 1 : 0);
