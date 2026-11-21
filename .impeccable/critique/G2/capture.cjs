// GPT self-score captures for G2 lesson migration (21 Nov).
// Covers representative lessons across POSN Python, HKICO Scratch, HKICO Python, and POSN trace
// across all mandated viewports (TV 3840, 2560, 1920, 1440, 1366, 768, 390, 375) in TH and EN.
// Read-only: never mutates server state; uses synthetic demo student demo.student.ready.
const { chromium } = require('C:/prototype1/.worktrees/gpt-g2/platform/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');

const BASE = process.env.BASE || 'http://127.0.0.1:5189';
const OUT = path.join(__dirname, process.env.OUT_DIR || 'shots');

const SIZES = [
  [1920, 1080, 2, '3840tv'],
  [2560, 1440, 1, '2560'],
  [1920, 1080, 1, '1920'],
  [1440, 900, 1, '1440'],
  [1366, 768, 1, '1366'],
  [768, 1024, 1, '768'],
  [390, 844, 1, '390'],
  [375, 812, 1, '375'],
];

const STUDENT = { username: 'demo.student.ready', password: 'LocalDemo!2026' };

const LESSONS = [
  { id: 'posn-py', url: '/learn/lesson/f1310000-0000-4000-8000-000000000101', name: 'POSN Python (posn-py1-l1)', slug: 'posn-py1-l1', uuid: 'f1310000-0000-4000-8000-000000000101' },
  { id: 'hkico-sc', url: '/learn/lesson/f1700000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000007&unit=e1700000-0000-4000-8000-000000000001', name: 'HKICO Scratch (hkico-sc1-l1)', slug: 'hkico-sc1-l1', uuid: 'f1700000-0000-4000-8000-000000000101' },
  { id: 'hkico-bl', url: '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001', name: 'HKICO Blockly (hkico-bl1-l1)', slug: 'hkico-bl1-l1', uuid: 'f1600000-0000-4000-8000-000000000101' },
  { id: 'set6', url: '/learn/lesson/f1800000-0000-4000-8000-000000000006?class=c1000000-0000-4000-8000-000000000002', name: 'Set 6 restricted test', slug: 'hkico-scratch-set6-final', uuid: 'f1800000-0000-4000-8000-000000000006', live: true },
  { id: 'hkico-py', url:'/learn/lesson/f1500000-0000-4000-8000-000000000101', name: 'HKICO Python (hkico-py1-l1)', slug: 'hkico-py1-l1', uuid: 'f1500000-0000-4000-8000-000000000101' },
  { id: 'posn-trace', url: '/learn/lesson/f1300000-0000-4000-8000-000025600001', name: 'POSN C Trace (posn-2560-q1)', slug: 'posn-2560-q1', uuid: 'f1300000-0000-4000-8000-000025600001' },
];

async function measure(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const player = document.querySelector('.py-player, .trace-player');
    if (!player) return { missing: true };

    const vis = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]');
    const box = el => { const r = el.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };

    const small = [...player.querySelectorAll('button, a, input, select')].filter(vis)
      .map(el => ({ t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), ...box(el) }))
      .filter(x => x.h < 44 || x.w < 44);

    const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };

    const texts = [...player.querySelectorAll('*')].filter(el => vis(el) && !el.closest('.kit-sr, .trace-sr') && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const rows = texts.map(el => {
      const cs = getComputedStyle(el), fg = parse(cs.color), bg = bgOf(el);
      const [a, b] = [lum(fg) + 0.05, lum(bg) + 0.05], ratio = Math.max(a, b) / Math.min(a, b);
      const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700, need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / size;
      const cut = (el.scrollWidth > el.clientWidth + 1 && ['hidden', 'clip'].includes(cs.overflowX)) || (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1);
      return { text: el.textContent.trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need, size, lh: Math.round(lh * 100) / 100, block: cs.display !== 'inline', cut };
    });

    const stageCanvas = document.querySelector('.kit-stage-canvas, .trace-arena canvas, .trace-arena .trace-game');
    const stageBox = stageCanvas ? stageCanvas.getBoundingClientRect() : null;

    return {
      lang: doc.lang,
      overflowX: doc.scrollWidth > doc.clientWidth,
      hasWorkspace: !!document.querySelector('.kit-workspace'),
      hasFaceCard: !!document.querySelector('.kit-face'),
      faceMood: document.querySelector('.kit-face')?.getAttribute('data-mood') ?? null,
      faceTicks: document.querySelectorAll('.kit-face-tick').length,
      hasFocusToggle: !!document.querySelector('.kit-focus-btn'),
      hasZoomTrigger: !!document.querySelector('.kit-zoom-trigger'),
      hasLegacyCard: !!document.querySelector('.lesson-card:not([hidden])'),
      stage: stageBox ? { w: Math.round(stageBox.width), h: Math.round(stageBox.height) } : null,
      small,
      lowContrast: rows.filter(r => r.ratio < r.need),
      minContrast: Math.round(rows.reduce((m, r) => Math.min(m, r.ratio), 99) * 100) / 100,
      minFont: rows.reduce((m, r) => Math.min(m, r.size), 99),
      cut: rows.filter(r => r.cut).map(r => r.text),
      thaiLow: doc.lang === 'th' ? rows.filter(r => r.block && r.size <= 18 && r.lh < 1.35).map(r => `${r.text}:${r.lh}`).slice(0, 8) : [],
    };
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  const report = [];

  const shot = async (page, file) => {
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, file) });
    return file;
  };

  const guard = async ctx => {
    // Read-only guard: abort all writes
    await ctx.route(url => true, route => {
      const method = route.request().method();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        const u = route.request().url();
        if (u.includes('/auth/v1/token') || u.includes('/rest/v1/rpc/platform_health')) {
          route.continue();
        } else {
          route.abort();
        }
      } else {
        route.continue();
      }
    });

    // Stubs for reading locked lessons
    for (const les of LESSONS) {
      if (les.id === 'hkico-sc' || les.id === 'hkico-bl' || les.live) continue; // seeded open, or restricted server path
      await ctx.route(`**/rest/v1/lessons?*id=eq.${les.uuid}*`, route => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{
            id: les.uuid,
            slug: les.slug,
            kind: 'trace',
            content_version: 'posn-2026-09-v1',
            xp_reward: 50,
          }]),
        });
      });
      await ctx.route(`**/rest/v1/lesson_progress?*lesson_id=eq.${les.uuid}*`, route => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{
            draft_code: null,
            hints_used: 0,
            answer_revealed: false,
            clean_retry_at: null,
            retry_started_at: null,
            retry_revealed: false,
            attempts: 0,
            status: 'not_started',
            content_version: 'posn-2026-09-v1',
            updated_at: null,
          }]),
        });
      });
    }
  };

  for (const lang of (process.env.LANGS ?? 'en,th').split(',')) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
    await guard(ctx);
    await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
    // Read-only captures may not have a page tour obscure the lesson. This marks only the local seen bit for the synthetic user.
    await ctx.addInitScript(() => {
      const user = '00000000-0000-4000-8000-000000000005';
      for (const scope of ['trace', 'posn-loops']) {
        try { localStorage.setItem(`algth.tour.v1:${encodeURIComponent(user)}:${encodeURIComponent(scope)}`, '1'); } catch {}
      }
    });
    const page = await ctx.newPage();

    // Login as student
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const open = page.locator('[data-journey-sign-in]');
    if (await open.isVisible().catch(() => false)) await open.click();
    const kind = page.locator('.auth-kind button');
    if (await kind.count()) await kind.nth(0).click();
    await page.locator('#login-identifier').fill(STUDENT.username);
    await page.locator('#login-password').fill(STUDENT.password);
    await page.locator('form .auth-primary').click();
    await page.waitForURL('**/learn**', { timeout: 30000 });
    await page.waitForTimeout(1500);

    const state = await ctx.storageState();
    await ctx.close();

    for (const [w, h, scale, name] of SIZES) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, storageState: state, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
      await guard(c);
      const p = await c.newPage();
      const tag = `${lang}-${name}`;

      for (const les of LESSONS) {
        await p.goto(`${BASE}${les.url}`, { waitUntil: 'networkidle' });
        await p.waitForSelector('.py-player, .trace-player', { timeout: 25000 });
        await p.waitForTimeout(1200);

        const data = await measure(p);
        const fileName = `${les.id}-${tag}.png`;
        report.push({ view: `${les.id} ${tag}`, file: await shot(p, fileName), lesson: les.name, ...data });

        // Focus mode capture on representative lesson (posn-py at desktop 1440)
        if (les.id === 'posn-py' && name === '1440') {
          const focusBtn = p.locator('.kit-focus-btn');
          if (await focusBtn.count()) {
            await focusBtn.click();
            await p.waitForTimeout(600);
            report.push({ view: `posn-py-focus ${tag}`, file: await shot(p, `posn-py-focus-${tag}.png`), lesson: `${les.name} (Focused)`, ...(await measure(p)) });
            await focusBtn.click(); // restore
            await p.waitForTimeout(400);
          }
        }
      }
      await c.close();
    }
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ report }, null, 2));
  console.log(`G2 capture complete: ${report.length} views captured.`);
})().catch(e => { console.error(e); process.exit(1); });
