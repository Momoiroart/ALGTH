// GPT self-score captures for T1 P4 + P4·B class setup wizard on the P4 kit (P4 finish, 19 Nov). Local proof source.
// Synthetic demo admin only (demo.admin.a). Create and the course catalog are answered in the browser (nothing reaches
// the DB); every other read is live. Wizard draft and sign-in keys are cleared after. Own preview port, never 5176.
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:5189';
const OUT = path.join(__dirname, process.env.OUT_DIR || 'shots');
// [cssW, cssH, deviceScale, name]. TV 3840×2160 at Windows 200% = 1920×1080 CSS at scale 2 (Owner 19 Nov 12:26).
// 110% zoom on the 1366×657 school laptop = 1242×597 CSS at 1.1 (admin screens only, rule 11).
const SIZES = [[1920, 1080, 2, '3840tv'], [2560, 1440, 1, '2560'], [1920, 1080, 1, '1920'], [1440, 900, 1, '1440'], [1366, 768, 1, '1366'],
  [768, 1024, 1, '768'], [390, 844, 1, '390'], [375, 812, 1, '375'],
  [1366, 657, 1, '1366x657'], [1280, 609, 1, '1280x609'], [1536, 753, 1, '1536x753'], [1242, 597, 1.1, '1366x657z110']];
const ADMIN = { email: 'demo.admin.a@example.test', password: 'LocalDemo!2026' };
const PHONE = name => name === '390' || name === '375';
// Pictures: the main flow (step 1, weekly, teacher, confirm, done) at every size; the other modes and edge states at the
// three sizes that stress them (PC 1440, phone 375, 110% laptop). Everything else is measured.
const MAIN = new Set(['step1', 'weekly', 'teacher', 'confirm', 'done']);
const EDGE_SIZES = new Set(['1440', '390', '375', '1366x657z110']);
const picture = (state, name) => MAIN.has(state) || EDGE_SIZES.has(name);
const bangkok = n => new Date(Date.now() + 7 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const PRIMARY = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';

async function measure(page) {
  await page.evaluate(() => scrollTo(0, 0));
  return page.evaluate((PRIMARY) => {
    const doc = document.documentElement;
    const root = document.querySelector('.cw');
    const vis = el => (el.offsetParent !== null || getComputedStyle(el).position === 'fixed') && el.getBoundingClientRect().height > 0;
    const small = [...root.querySelectorAll('button, a, input:not([type=radio]):not([type=checkbox]):not(.kit-wz-date-native), select, label.kit-wz-chip, label.kit-wz-card')]
      .filter(vis).map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName, cls: String(el.className).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20) }; })
      .filter(x => x.h < 44 || x.w < 44);
    const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
    const texts = [...root.querySelectorAll('*')].filter(el => vis(el) && !el.closest('.cw-sr, .kit-sr') && getComputedStyle(el).opacity !== '0' && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const contrast = texts.map(el => {
      const cs = getComputedStyle(el); const fg = parse(cs.color); const bg = bgOf(el);
      const [a, b] = [lum(fg) + 0.05, lum(bg) + 0.05]; const ratio = Math.max(a, b) / Math.min(a, b);
      const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
      const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      // Reading copy (not a pill, a label of a summary row, a kicker or a tag): must be body size, Thai leading >= 1.6.
      const meta = el.closest('.kit-wz-kicker, .kit-wz-sum-label, .kit-wz-count, .kit-wz-step-sub, .kit-wz-rail-count, .kit-wz-pills, .cw-tag, .kit-wz-need, .kit-wz-dot');
      const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / size;
      return { text: el.textContent.trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need, size, meta: !!meta, lh: Math.round(lh * 100) / 100, block: cs.display !== 'inline' || el.tagName === 'P' };
    });
    const reading = contrast.filter(c => !c.meta);
    const rail = document.querySelector('.kit-wz-rail')?.getBoundingClientRect();
    const mainEl = document.querySelector(PRIMARY);
    const main = mainEl?.getBoundingClientRect();
    const foot = document.querySelector('.kit-wz-nav');
    return {
      step: root.getAttribute('data-step'), lang: doc.lang, overflowX: doc.scrollWidth > doc.clientWidth,
      railVisible: !!rail && rail.height > 0 && rail.bottom > 0, railStates: [...document.querySelectorAll('.kit-wz-step')].map(li => li.dataset.state).join(','),
      mainBtn: main ? { top: Math.round(main.top), bottom: Math.round(main.bottom), h: Math.round(main.height), inView: main.bottom <= innerHeight && main.top >= 0,
        onTop: (() => { const hit = document.elementFromPoint(main.left + main.width / 2, main.top + main.height / 2); return !!hit && (hit === mainEl || mainEl.contains(hit)); })() } : null,
      step0Selects: root.getAttribute('data-step') === '0' ? root.querySelectorAll('.cw-body select').length : null,
      selects: root.querySelectorAll('.cw-body select').length,
      small, lowContrast: contrast.filter(c => c.ratio < c.need), minContrast: Math.round(contrast.reduce((m, c) => Math.min(m, c.ratio), 99) * 100) / 100,
      minReadingFont: reading.reduce((m, c) => Math.min(m, c.size), 99), smallReading: reading.filter(c => c.size < 16).map(c => `${c.text}:${c.size}`).slice(0, 6),
      thaiLowBody: doc.lang === 'th' ? reading.filter(c => c.block && c.size <= 18 && c.lh < 1.5).map(c => `${c.text}:${c.lh}`).slice(0, 6) : [],
      saveWords: (() => { const b = document.querySelector('.kit-wz-nav-side .kit-wz-btn'); if (!b) return null; const span = [...b.querySelectorAll('span')].find(s => !s.classList.contains('kit-wz-btn-icon')); const r = span?.getBoundingClientRect(); return { text: span?.textContent ?? '', shown: !!r && r.width > 4 && getComputedStyle(span).visibility !== 'hidden' }; })(),
      status: document.querySelector('.kit-wz-status')?.textContent ?? '', statusShown: (() => { const s = document.querySelector('.kit-wz-status'); const r = s?.getBoundingClientRect(); return !!r && r.width > 2 && r.height > 2; })(),
      hasPay: !!document.querySelector('.kit-wz-pay'), clash: document.querySelector('.cw-side[data-state]')?.getAttribute('data-state') ?? null,
      focused: document.activeElement?.tagName + '.' + (document.activeElement?.className || ''),
      firstCard: (() => { const c = document.querySelector('.cw-body label.kit-wz-card'); const f = foot?.getBoundingClientRect(); if (!c) return null; const r = c.getBoundingClientRect(); return { bottom: Math.round(r.bottom), footTop: f ? Math.round(f.top) : innerHeight, inView: r.top >= 0 && r.bottom <= (f ? Math.min(f.top, innerHeight) : innerHeight) }; })(),
      addPupils: (() => { const b = document.querySelector('.kit-wz-done-actions .kit-wz-btn'); if (!b) return null; const r = b.getBoundingClientRect(); return { bottom: Math.round(r.bottom), inView: r.top >= 0 && r.bottom <= innerHeight }; })(),
      invalid: document.querySelectorAll('.cw [aria-invalid="true"]').length,
      // Kit look survives the host page: the main button keeps the control radius (14 px), every box edge is 3:1 or more.
      mainRadius: mainEl ? getComputedStyle(mainEl).borderTopLeftRadius : null,
      railCellRadius: (() => { const b = document.querySelector('.kit-wz-step[data-state=done] button.kit-wz-step-go'); return b ? getComputedStyle(b).borderBottomRightRadius : null; })(),
      boxEdgeMin: (() => { const boxes = [...root.querySelectorAll('.kit-wz-box')].filter(vis); if (!boxes.length) return null;
        return Math.round(Math.min(...boxes.map(el => { const fg = parse(getComputedStyle(el).borderTopColor); const bg = bgOf(el.parentElement); const [a, b] = [lum(fg) + 0.05, lum(bg) + 0.05]; return Math.max(a, b) / Math.min(a, b); })) * 100) / 100; })(),
      dateBoxes: [...document.querySelectorAll('.kit-wz-box[data-pick]')].map(el => el.value).join(' | '),
      timeBoxes: [...document.querySelectorAll('.cw-body select[name$="-time"]')].map(el => el.selectedOptions[0]?.textContent.trim() ?? '').join(' | '),
      foot: (() => {
        if (!foot) return null;
        const r = el => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
        const btns = [...foot.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => ({ t: b.textContent.trim().slice(0, 20), ...r(b) }));
        const fb = r(foot);
        const overlap = btns.some((a, i) => btns.some((b, j) => j > i && a.l < b.r && b.l < a.r && a.t < b.t + b.h && b.t < a.t + a.h));
        return { h: fb.h, top: fb.t, inView: fb.t + fb.h <= innerHeight + 1, inside: btns.every(b => b.l >= fb.l - 1 && b.r <= fb.r + 1), overlap, btns };
      })(),
    };
  }, PRIMARY);
}

async function tabWalk(page, stops = 18) {
  await page.focus('.cw-head h2');
  const out = [];
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press('Tab');
    out.push(await page.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const target = el.closest('label') ?? el;
      const ring = [getComputedStyle(target), getComputedStyle(el)].some(s => s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0);
      return { tag: el.tagName, type: el.getAttribute('type') || '', text: (el.getAttribute('aria-label') || target.textContent || '').trim().slice(0, 24), ring };
    }));
  }
  return out.filter(Boolean);
}

// Read-only stubs, browser side only (same as round 5/6 and Relief's P4 gate): the local DB has no active course and its
// classes have no campus name, so the catalog read returns 4 synthetic courses and classes get a synthetic campus.
const SYN_COURSES = [
  ['5e0c0000-0000-4000-8000-000000000001', 'Python Start', 'local', 'regular', ['python-start']],
  ['5e0c0000-0000-4000-8000-000000000002', 'Game Design', 'algonova', 'regular', ['game-design']],
  ['5e0c0000-0000-4000-8000-000000000003', 'Front-end', 'local', 'regular', ['front-end']],
  ['5e0c0000-0000-4000-8000-000000000004', 'Coding Knight', 'custom', 'regular', ['coding-knight']],
];
const writesSeen = [];
const doneDisabled = [];
async function stub(ctx) {
  let org = '00000000-0000-4000-8000-000000000000';
  await ctx.route(url => new URL(url).pathname === '/rest/v1/rpc/create_class_with_meetings', async route => {
    const a = JSON.parse(route.request().postData() || '{}'); const ids = (a.p_meetings ?? []).map((_, i) => `5e550000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`);
    return route.fulfill({ status: 200, contentType: 'application/json', json: { created: true, class_id: a.p_class, session_ids: ids, count: ids.length, warnings: [] } });
  });
  // The admin page also asks for parent registrations; Relief flagged that RPC as one that can purge and write audit rows,
  // so it is answered here with an empty list and never reaches the DB.
  await ctx.route(url => new URL(url).pathname === '/rest/v1/rpc/list_parent_registrations', route =>
    route.fulfill({ status: 200, contentType: 'application/json', json: [] }));
  ctx.on('request', r => { const u = new URL(r.url()); if (r.method() !== 'GET' && u.pathname.startsWith('/rest/v1/') && !/\/(create_class_with_meetings|list_parent_registrations)$/.test(u.pathname)) writesSeen.push(`${r.method()} ${u.pathname}`); });
  await ctx.route(url => new URL(url).pathname === '/rest/v1/classes', async route => {
    if (route.request().method() !== 'GET') return route.abort();
    try {
      const res = await route.fetch(); let rows;
      try { rows = await res.json(); } catch { return await route.fulfill({ response: res }); }
      if (Array.isArray(rows)) rows = rows.map((r, i) => { if (r.org_id) org = r.org_id; return 'branch' in r && !String(r.branch ?? '').trim() ? { ...r, branch: i % 3 === 2 ? 'Campus B' : 'Campus A' } : r; });
      return await route.fulfill({ response: res, json: rows });
    } catch (e) { if (!/disposed|closed/i.test(String(e))) throw e; }
  });
  await ctx.route(url => new URL(url).pathname === '/rest/v1/operational_courses', async route => {
    if (route.request().method() !== 'GET') return route.abort();
    const first = !new URL(route.request().url()).searchParams.has('or');
    const rows = first ? SYN_COURSES.map(([id, name, kind, pay, levels]) => ({ id, org_id: org, name, kind, status: 'active', restrict_teachers: false,
      revision: 1, default_pay_kind: pay, default_course_levels: levels, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' })) : [];
    return route.fulfill({ status: 200, contentType: 'application/json', json: rows });
  });
}

const clearDraft = page => page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft')) localStorage.removeItem(k); });
const next = async (page, step) => { await page.click(PRIMARY); await page.waitForSelector(`.cw[data-step="${step}"]`, { timeout: 10000 }); await page.waitForTimeout(450); };
const mode = async (page, i) => { await page.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(i).click(); await page.waitForTimeout(250); };
const perDay = async (page, n) => { await page.locator(`label.kit-wz-chip:has(input[name$="-perday"][value="${n}"])`).click(); await page.waitForTimeout(200); };
const dateNative = (page, i) => page.locator('input.kit-wz-date-native').nth(i);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const report = [];
  // PC/tablet: the window as the admin first sees it (sticky footer included), plus "-full" when the page is longer, with
  // the footer pinned to the end so nothing below the fold goes unscored. Phone: the window and the stitched page.
  // Pin the sticky footer to the card's end; on phones also pin the fixed bottom tab bar to the page end. The PC sidebar
  // is left alone (pinning it to the bottom drew it over the step in the first full-page pictures).
  const pin = '.admin-v2 .cw .kit-wz-nav { position: static !important; } @media (max-width: 639px) { html { position: relative !important; } .app-frame.admin-v2-admin .admin-v2-navigation { position: absolute !important; bottom: 0 !important; } }';
  // States after a press of Next with a problem (problem, late, pasttime) are pictured where the page is, as the admin
  // sees it after Next (gate 3fc9418e item 1); every other window picture starts at the top.
  const AS_SEEN = new Set(['problem', 'late', 'pasttime']);
  const shot = async (page, file) => {
    if (!AS_SEEN.has(file.split(/-(?:en|th)-/)[0])) await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, file) });
    const over = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 4);
    if (over) {
      const s = await page.addStyleTag({ content: pin });
      await page.screenshot({ path: path.join(OUT, file.replace('.png', '-full.png')), fullPage: true });
      await s.evaluate(el => el.remove());
    }
    return file;
  };
  const record = async (p, state, tag, name, extra = {}) =>
    report.push({ view: `${state} ${tag}`, file: picture(state, name) ? await shot(p, `${state}-${tag}.png`) : null, ...(await measure(p)), ...extra });
  for (const lang of (process.env.LANGS ?? 'en,th').split(',')) {
    const locale = lang === 'th' ? 'th-TH' : 'en-GB';
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale });
    await stub(ctx);
    await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#login-identifier', { state: 'attached' });
    if (!(await page.isVisible('#login-identifier'))) await page.click('[data-journey-sign-in]');
    await page.locator('.auth-kind button').nth(1).click();
    await page.waitForSelector('#login-identifier', { state: 'visible' });
    await page.fill('#login-identifier', ADMIN.email); await page.fill('#login-password', ADMIN.password);
    await page.click('.auth-primary');
    await page.waitForURL(url => url.pathname.startsWith('/admin'), { timeout: 20000 });
    await page.waitForLoadState('networkidle');
    if (!(await page.waitForSelector('.admin-v2-frame', { timeout: 8000 }).catch(() => null))) { await page.click('.admin-look-switch'); await page.waitForSelector('.admin-v2-frame', { timeout: 10000 }); }
    // The sign-in carries from size to size; it is re-read after each size because the past-time clock (10:30) makes the
    // page renew its token, and the next size must start from the renewed one (r7: a stale token signed size 375 out).
    let state = await ctx.storageState();
    for (const [w, h, scale, name] of SIZES) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      // A new context per size, so the device scale can change; the sign-in comes over in the storage state.
      const zctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, locale, storageState: state });
      await stub(zctx);
      await zctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
      const p = await zctx.newPage();
      await p.goto(`${BASE}/admin/classes`, { waitUntil: 'networkidle' });
      await clearDraft(p);
      await p.goto(`${BASE}/admin/classes#class-setup`, { waitUntil: 'networkidle' });
      await p.reload({ waitUntil: 'networkidle' });
      await p.waitForSelector('.cw[data-step="0"] label.kit-wz-card:has(input[name$="-course"])', { timeout: 20000 }).catch(async e => {
        await p.screenshot({ path: path.join(OUT, `debug-${lang}-${name}.png`), fullPage: true });
        console.log(p.url(), await p.evaluate(() => document.querySelector('.cw')?.outerHTML.slice(0, 1200) ?? 'no .cw'));
        throw e;
      });
      await p.waitForTimeout(500);
      const tag = `${lang}-${name}`;
      await p.click(PRIMARY); await p.waitForTimeout(400);
      await record(p, 'problem', tag, name);
      await p.locator('label.kit-wz-card:has(input[name$="-course"])').first().click(); await p.waitForTimeout(400);
      await record(p, 'step1', tag, name, name === '1440' ? { tabs: await tabWalk(p) } : {});
      await next(p, 1);
      await record(p, 'weekly', tag, name);
      await mode(p, 1);
      await record(p, 'oneday', tag, name);
      await mode(p, 2); await perDay(p, 2);
      await record(p, 'intensive', tag, name, { plan: await p.textContent('.cw-plan-line') });
      await mode(p, 3);
      await record(p, 'flexible', tag, name);
      if (EDGE_SIZES.has(name)) {
        // Days off + Save: weekly, one day off added, then Save (the saved words must stay on a phone, gate fab6bedc 1).
        await mode(p, 0);
        await dateNative(p, 1).fill('2026-12-28', { force: true }); await p.waitForTimeout(150);
        await p.locator('.cw-inline > .kit-wz-btn').click(); await p.waitForTimeout(200);
        await p.locator('.kit-wz-nav-side .kit-wz-btn').click(); await p.waitForTimeout(400);
        await record(p, 'dayoff-saved', tag, name);
        while (await p.locator('.cw-offs button').count()) { await p.locator('.cw-offs button').first().click(); await p.waitForTimeout(100); }
        // After midnight: intensive, 2 a day, first at 22:00.
        await mode(p, 2); await perDay(p, 2);
        const was = await p.inputValue('select[name$="-time"]');
        await p.selectOption('select[name$="-time"]', '22:00'); await p.waitForTimeout(250);
        // Then Next, from the top of the page: the picture is what the admin sees after it (gate 3fc9418e item 1).
        await p.evaluate(() => scrollTo(0, 0)); await p.click(PRIMARY); await p.waitForTimeout(400);
        await record(p, 'late', tag, name);
        await p.selectOption('select[name$="-time"]', was);
        // Past time: one day, today in Bangkok at 06:00, then Next. The time box is marked, not the date.
        // The page clock is held at 10:30 Bangkok today, so 06:00 has passed whenever the run starts (r7 ran at 00:30
        // and Next went on to step 3). Afterwards the clock is held at the real time for the rest of the run.
        await p.clock.setFixedTime(new Date(`${bangkok(0)}T10:30:00+07:00`));
        await mode(p, 1);
        await dateNative(p, 0).fill(bangkok(0), { force: true });
        await p.selectOption('select[name$="-time"]', '06:00'); await p.waitForTimeout(150);
        await p.click(PRIMARY); await p.waitForTimeout(400);
        await record(p, 'pasttime', tag, name);
        await dateNative(p, 0).fill(bangkok(1), { force: true });
        await p.selectOption('select[name$="-time"]', was); await p.waitForTimeout(150);
        await p.clock.setFixedTime(new Date());
      }
      await mode(p, 0);
      await next(p, 2);
      await p.waitForFunction(() => document.querySelector('.cw-side[data-state]')?.getAttribute('data-state') !== 'checking', null, { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(300);
      await record(p, 'teacher', tag, name);
      await next(p, 3); await p.waitForTimeout(400);
      await record(p, 'confirm', tag, name);
      await p.click(PRIMARY); await p.waitForSelector('.cw-done', { timeout: 10000 }); await p.waitForTimeout(600);
      doneDisabled.push(`${tag}:${await p.evaluate(() => document.querySelectorAll('.kit-wz-done-actions .kit-wz-btn:disabled').length)}`);
      await record(p, 'done', tag, name);
      await clearDraft(p);
      state = await zctx.storageState();
      await zctx.unrouteAll({ behavior: 'ignoreErrors' }); await zctx.close();
    }
    await clearDraft(page);
    await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log('POSTs reaching the server (read RPCs; Create and parent registrations are answered in the browser):', JSON.stringify([...new Set(writesSeen)]));
  console.log('done buttons disabled at 600 ms:', doneDisabled.filter(x => !x.endsWith(':0')).join(' ') || 'none');
  console.log('views', report.length, 'pictures', report.filter(r => r.file).length);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
