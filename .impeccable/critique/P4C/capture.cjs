// GPT self-score captures for T1 P4·C class page Overview (20 Nov). Local proof source, read only.
// Synthetic demo admin (demo.admin.a) on Demo Class A (seed 10/30). Every table write and every Edge Function call is
// aborted and listed (nothing reaches the DB); list_parent_registrations (flagged by Relief: can purge + write audit) is
// answered in the browser. Opening an add form or an editor only shows it; nothing is submitted. Own preview port, never 5176.
const { chromium } = require('C:/prototype1/.worktrees/gpt-p4c/platform/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:5188';
const OUT = path.join(__dirname, process.env.OUT_DIR || 'shots');
const CLASS = 'c1000000-0000-4000-8000-000000000001';
// [cssW, cssH, deviceScale, name]: the one viewport list + admin laptops + 110% (rule 11, PLAN_NOW). TV = 1920x1080 at 2.
const SIZES = [[1920, 1080, 2, '3840tv'], [2560, 1440, 1, '2560'], [1920, 1080, 1, '1920'], [1440, 900, 1, '1440'], [1366, 768, 1, '1366'],
  [768, 1024, 1, '768'], [390, 844, 1, '390'], [375, 812, 1, '375'],
  [1366, 657, 1, '1366x657'], [1280, 609, 1, '1280x609'], [1536, 753, 1, '1536x753'], [1242, 597, 1.1, '1366x657z110']];
const ADMIN = { email: 'demo.admin.a@example.test', password: 'LocalDemo!2026' };
// The Overview at every size; the open states (an add form, the teacher editor, after the band's Next) at the sizes
// that stress them.
const EDGE = new Set(['1440', '390', '375', '1366x657z110']);
const blocked = [];

// State "nolink" = the target picture's state (1 thing left, Next: link a parent): the parent-links READ is answered
// with no rows in the browser. Read-only stub, like the P4 catalog stub; nothing is written.
async function noLinks(ctx) {
  await ctx.route(url => new URL(url).pathname === '/rest/v1/guardian_links', route =>
    route.request().method() === 'GET' ? route.fulfill({ status: 200, contentType: 'application/json', json: [] }) : route.abort());
}

async function guard(ctx) {
  await ctx.route(url => new URL(url).pathname === '/rest/v1/rpc/list_parent_registrations', route =>
    route.fulfill({ status: 200, contentType: 'application/json', json: [] }));
  await ctx.route(url => { const u = new URL(url); return u.pathname.startsWith('/functions/v1/'); }, route => { blocked.push(`EDGE ${new URL(route.request().url()).pathname}`); return route.abort(); });
  await ctx.route(url => { const u = new URL(url); return u.pathname.startsWith('/rest/v1/') && !u.pathname.startsWith('/rest/v1/rpc/'); }, route => {
    const r = route.request();
    if (r.method() === 'GET' || r.method() === 'HEAD') return route.fallback();
    blocked.push(`${r.method()} ${new URL(r.url()).pathname}`); return route.abort();
  });
}

async function measure(page, rootSel = '.admin-class-page') {
  return page.evaluate((rootSel) => {
    const doc = document.documentElement, root = document.querySelector(rootSel);
    if (!root) return { missing: true };
    const vis = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]')
      && !/inset\(50%\)/.test(getComputedStyle(el).clipPath);
    const box = el => { const r = el.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const small = [...root.querySelectorAll('button, a, summary, input:not([type=radio]):not([type=checkbox]):not(.kit-wz-date-native), select')].filter(vis)
      .map(el => ({ t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), ...box(el) })).filter(x => x.h < 44 || x.w < 44);
    const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
    const texts = [...root.querySelectorAll('*')].filter(el => vis(el) && !el.closest('.kit-sr, .school-today-sr-only') && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const rows = texts.map(el => {
      const cs = getComputedStyle(el), fg = parse(cs.color), bg = bgOf(el);
      const [a, b] = [lum(fg) + 0.05, lum(bg) + 0.05], ratio = Math.max(a, b) / Math.min(a, b);
      const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700, need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / size;
      const cut = (el.scrollWidth > el.clientWidth + 1 && ['hidden', 'clip'].includes(cs.overflowX)) || (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1);
      return { text: el.textContent.trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need, size, lh: Math.round(lh * 100) / 100, block: cs.display !== 'inline', cut };
    });
    const next = document.querySelector('.kit-cp-band-next .kit-wz-btn');
    const nb = next?.getBoundingClientRect();
    const card = sel => { const el = document.querySelector(sel); return el ? box(el) : null; };
    return {
      lang: doc.lang, overflowX: doc.scrollWidth > doc.clientWidth, overview: !!document.querySelector('.admin-class-overview'),
      band: [...document.querySelectorAll('.kit-cp-band-step')].map(li => `${li.querySelector('.kit-cp-band-name')?.firstChild?.textContent}:${li.dataset.state}`).join(', '),
      bandLeft: document.querySelector('.kit-cp-band-left')?.textContent ?? '',
      next: next ? { text: next.textContent.trim(), inView: nb.top >= 0 && nb.bottom <= innerHeight, h: Math.round(nb.height),
        onTop: (() => { const hit = document.elementFromPoint(nb.left + nb.width / 2, nb.top + nb.height / 2); return !!hit && (hit === next || next.contains(hit)); })() } : null,
      pupils: document.querySelectorAll('.kit-cp-pupil').length, columns: (() => { const a = card('.admin-class-overview-main'), b = card('.admin-class-overview-side'); return a && b ? (Math.abs(a.t - b.t) < 4 ? 2 : 1) : 0; })(),
      buttons: [...root.querySelectorAll('.admin-class-overview button, .kit-cp-band button')].filter(vis).map(b => b.textContent.trim()).filter(Boolean),
      unlabelled: [...root.querySelectorAll('button')].filter(vis).filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length,
      small, lowContrast: rows.filter(r => r.ratio < r.need), minContrast: Math.round(rows.reduce((m, r) => Math.min(m, r.ratio), 99) * 100) / 100,
      minFont: rows.reduce((m, r) => Math.min(m, r.size), 99), smallText: rows.filter(r => r.size < 14).map(r => `${r.text}:${r.size}`).slice(0, 8), cut: rows.filter(r => r.cut).map(r => r.text),
      thaiLow: doc.lang === 'th' ? rows.filter(r => r.block && r.size <= 18 && r.lh < 1.5).map(r => `${r.text}:${r.lh}`).slice(0, 8) : [],
      focused: (() => { const a = document.activeElement; return a ? `${a.tagName}#${a.id || ''}.${String(a.className).slice(0, 40)}` : ''; })(),
      courseCards: rootSel === '.cw' ? root.querySelectorAll('.kit-cp-course').length : undefined,
    };
  }, rootSel);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const report = [];
  // The pointer rests on the page title (nothing to hover there; at (1,1) it showed the skip link). In full-page pictures
  // the wizard's sticky footer and the phone's fixed bottom tab bar are pinned to the end, so they are not drawn mid-page.
  const pin = '.admin-v2 .cw .kit-wz-nav { position: static !important; } @media (max-width: 639px) { html { position: relative !important; } .app-frame.admin-v2-admin .admin-v2-navigation { position: absolute !important; bottom: 0 !important; } }';
  const shot = async (page, file, top = true) => {
    if (top) await page.evaluate(() => scrollTo(0, 0));
    const title = await page.$('h1');
    const box = title && await title.boundingBox();
    if (box && box.y >= 0 && box.y < page.viewportSize().height) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    else await page.mouse.move(page.viewportSize().width - 4, page.viewportSize().height / 2);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, file) });
    if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 4)) {
      const s = await page.addStyleTag({ content: pin });
      await page.screenshot({ path: path.join(OUT, file.replace('.png', '-full.png')), fullPage: true });
      await s.evaluate(el => el.remove());
    }
    return file;
  };
  for (const lang of (process.env.LANGS ?? 'en,th').split(',')) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
    await guard(ctx);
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
    const state = await ctx.storageState();
    await ctx.close();
    for (const [w, h, scale, name] of SIZES) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, storageState: state, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
      await guard(c);
      const p = await c.newPage();
      const tag = `${lang}-${name}`;
      const open = async () => {
        await p.goto(`${BASE}/admin/classes?class=${CLASS}`, { waitUntil: 'networkidle' });
        await p.waitForSelector('.admin-class-overview .kit-cp-pupil, .admin-class-overview .kit-cp-card', { timeout: 20000 });
        await p.waitForTimeout(500);
      };
      await open();
      report.push({ view: `overview ${tag}`, file: await shot(p, `overview-${tag}.png`), ...(await measure(p)) });
      // The target's state at every size: no parent linked yet, the band's Next leads to it.
      const n = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, storageState: state, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
      await guard(n); await noLinks(n);
      const q = await n.newPage();
      await q.goto(`${BASE}/admin/classes?class=${CLASS}`, { waitUntil: 'networkidle' });
      await q.waitForSelector('.admin-class-overview .kit-cp-pupil', { timeout: 20000 }); await q.waitForTimeout(500);
      report.push({ view: `nolink ${tag}`, file: await shot(q, `nolink-${tag}.png`), ...(await measure(q)) });
      if (EDGE.has(name)) {
        // The band's Next: where it leads and what takes focus, pictured where the admin lands.
        const next = q.locator('.kit-cp-band-next .kit-wz-btn');
        if (await next.count()) { await next.click(); await q.waitForTimeout(900); report.push({ view: `next ${tag}`, file: await shot(q, `next-${tag}.png`, false), ...(await measure(q)) }); }
        else report.push({ view: `next ${tag}`, file: null, missing: true });
      }
      await n.close();
      if (EDGE.has(name)) {
        const add = p.locator('.admin-class-overview .kit-cp-card-actions .kit-wz-btn').first();
        await add.click(); await p.waitForTimeout(500);
        report.push({ view: `add ${tag}`, file: await shot(p, `add-${tag}.png`, false), ...(await measure(p)) });
        await open();
        const teacher = p.locator('.admin-class-details .kit-cp-detail-button .kit-wz-btn').first();
        await teacher.click(); await p.waitForTimeout(500);
        report.push({ view: `teacher ${tag}`, file: await shot(p, `teacher-${tag}.png`, false), ...(await measure(p)) });
      }
      // P4·C items 2 and 4 + the bulk chip fix (21 Nov): the Lessons tab (Open lessons 1 to N, Hidden/Locked/Open buttons),
      // the bulk course chips with one course picked (a choice only; Open/Hide are never pressed), and the People tab.
      await open();
      const tabOf = key => p.locator(`[role=tab][id$="-tab-${key}"]`);
      if (await tabOf('lessons').count()) {
        await tabOf('lessons').click(); await p.waitForTimeout(700);
        report.push({ view: `lessons ${tag}`, file: await shot(p, `lessons-${tag}.png`), ...(await measure(p)) });
        const summary = p.locator('details.admin-class-edit summary').first();
        if (await summary.count()) {
          await summary.click(); await p.waitForTimeout(500);
          const chip = p.locator('.ops-bulk-course label').first();
          if (await chip.isVisible()) {
            await chip.click(); await p.waitForTimeout(600);
            report.push({ view: `bulk ${tag}`, file: await shot(p, `bulk-${tag}.png`, false), ...(await measure(p)) });
          } else report.push({ view: `bulk ${tag}`, file: null, missing: true });
        } else report.push({ view: `bulk ${tag}`, file: null, missing: true });
      } else report.push({ view: `lessons ${tag}`, file: null, missing: true });
      if (await tabOf('people').count()) {
        await tabOf('people').click(); await p.waitForTimeout(700);
        report.push({ view: `people ${tag}`, file: await shot(p, `people-${tag}.png`), ...(await measure(p)) });
      } else report.push({ view: `people ${tag}`, file: null, missing: true });
      // Wizard step 1 (P4·C CourseCard): one "Course" = the lesson courses, with pay/teachers or Set up inside the card.
      await p.goto(`${BASE}/admin/classes#class-setup`, { waitUntil: 'networkidle' });
      await p.waitForSelector('.cw .kit-cp-course', { timeout: 20000 }); await p.waitForTimeout(500);
      report.push({ view: `wizard1 ${tag}`, file: await shot(p, `wizard1-${tag}.png`), ...(await measure(p, '.cw')) });
      if (EDGE.has(name)) {
        // Mock create RPC so advancing to done writes zero rows
        await c.route('**/rest/v1/rpc/create_class_with_meetings', route => {
          const body = route.request().postDataJSON();
          return route.fulfill({ status: 200, contentType: 'application/json', json: {
            created: true, class_id: body.p_class,
            session_ids: (body.p_meetings || []).map((_, i) => '00000000-0000-4000-8000-' + String(i + 1).padStart(12, '0')),
            count: (body.p_meetings || []).length, warnings: []
          }});
        });
        const campusChip = p.locator('.cw .kit-wz-chip').first();
        if (await campusChip.count()) await campusChip.click();
        await p.locator('.cw .kit-cp-course label').first().click();
        const nameInput = p.locator('.cw input[type=text]').first();
        await nameInput.fill(lang === 'th' ? 'คลาสสังเคราะห์สำหรับทดสอบ' : 'Synthetic Class for Review');
        const next = () => p.locator('.cw .kit-wz-nav button[data-variant=primary]').last();
        await next().click(); await p.waitForTimeout(500);
        report.push({ view: `wizard2 ${tag}`, file: await shot(p, `wizard2-${tag}.png`), ...(await measure(p, '.cw')) });
        await next().click(); await p.waitForTimeout(500);
        const teacherCard = p.locator('.cw .kit-wz-card label, .cw .kit-wz-card, .cw label:has(input[type=radio])').first();
        if (await teacherCard.count()) await teacherCard.click();
        report.push({ view: `wizard3 ${tag}`, file: await shot(p, `wizard3-${tag}.png`), ...(await measure(p, '.cw')) });
        await next().click(); await p.waitForTimeout(500);
        report.push({ view: `wizard4 ${tag}`, file: await shot(p, `wizard4-${tag}.png`), ...(await measure(p, '.cw')) });
        await next().click(); await p.waitForTimeout(600);
        report.push({ view: `wizard-done ${tag}`, file: await shot(p, `wizard-done-${tag}.png`), ...(await measure(p, '.cw')) });
      }
      await c.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ blocked, report }, null, 2));
  const flags = report.filter(r => r.missing || r.overflowX || r.small?.length || r.lowContrast?.length || r.cut?.length || r.thaiLow?.length || r.unlabelled);
  console.log(`views ${report.length}, pictures ${report.filter(r => r.file).length}, flagged ${flags.length}, blocked writes ${blocked.length}`);
  for (const f of flags) console.log(f.view, JSON.stringify({ missing: f.missing, overflowX: f.overflowX, small: f.small, low: f.lowContrast, cut: f.cut, thaiLow: f.thaiLow, unlabelled: f.unlabelled }));
})().catch(e => { console.error(e); process.exit(1); });
