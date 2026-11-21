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
  { id: 'set7', url: '/learn/lesson/f1800000-0000-4000-8000-000000000007?class=c1000000-0000-4000-8000-000000000002', name: 'Set 7 restricted test', slug: 'hkico-scratch-set7-final', uuid: 'f1800000-0000-4000-8000-000000000007', live: true },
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
      // Learner targets: 48 px both ways (design.md). Label and class kept so each one can be found in the code.
      // A radio or checkbox inside (or tied to) a <label> is clicked through the whole label, so the label's box is the target.
      // A visually hidden skip link (1x1 until focused) is a standard pattern, measured when focused instead.
      .filter(el => !el.matches('.trace-skip, .kit-skip'))
      .map(el => (el.matches('input[type=radio], input[type=checkbox]') && (el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`)))) || el)
      .map(el => ({ label:(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30), tag: el.tagName.toLowerCase() + (el.type ? `[${el.type}]` : ''), cls: String(el.className || '').slice(0, 60), minH: getComputedStyle(el).minHeight, ...box(el) }))
      .filter(x => x.h < 48 || x.w < 48);

    const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };

    // Visually hidden text (1 px box, for screen readers) is not on screen, so it is neither cut nor low contrast.
    const texts = [...player.querySelectorAll('*')].filter(el => vis(el) && !el.closest('.kit-sr, .trace-sr') && el.getBoundingClientRect().width > 1 && el.getBoundingClientRect().height > 1 && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const rows = texts.map(el => {
      const cs = getComputedStyle(el), fg = parse(cs.color), bg = bgOf(el);
      const [a, b] = [lum(fg) + 0.05, lum(bg) + 0.05], ratio = Math.max(a, b) / Math.min(a, b);
      const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700, need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / size;
      // An answer card's value that scrolls sideways inside its card is out of sight too (hkico-py "3.5 3." at 1440).
      const cut = (el.scrollWidth > el.clientWidth + 1 && ['hidden', 'clip'].includes(cs.overflowX)) || (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
        || (!!el.closest('.py-choice') && el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(cs.overflowX));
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
      // The kit's wrap mode (.kit-zoom-trigger) or button mode (.kit-zoom-open, code: 5d012003).
      hasZoomTrigger: !!document.querySelector('.kit-zoom-trigger, .kit-zoom-open'),
      hasLegacyCard: !!document.querySelector('.lesson-card:not([hidden])'),
      stage: stageBox ? { w: Math.round(stageBox.width), h: Math.round(stageBox.height) } : null,
      small,
      lowContrast: rows.filter(r => r.ratio < r.need),
      minContrast: Math.round(rows.reduce((m, r) => Math.min(m, r.ratio), 99) * 100) / 100,
      minFont: rows.reduce((m, r) => Math.min(m, r.size), 99),
      cut: rows.filter(r => r.cut).map(r => r.text),
      cutWhere: texts.filter(el => { const cs = getComputedStyle(el); return (el.scrollWidth > el.clientWidth + 1 && ['hidden', 'clip'].includes(cs.overflowX)) || (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1); })
        .map(el => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${el.clientWidth}/${el.scrollWidth} ${el.closest('[hidden],details:not([open])') ? 'closed' : 'open'} "${el.textContent.trim().slice(0, 20)}"`),
      // Boxes that must not cover each other in the stage zone (G2 item 3, C2 1-2): the readings, Pong's card, the canvas.
      overlaps: (() => {
        const r = sel => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const b = el.getBoundingClientRect(); return b.height > 1 ? b : null; };
        const hit = (a, b) => a && b && a.top < b.bottom - 1 && b.top < a.bottom - 1 && a.left < b.right - 1 && b.left < a.right - 1;
        const reads = r('.lf-stage .pc-game-slot > .pc-game > ul'), face = r('[data-zone=stage] .kit-face'), canvas = r('.kit-stage-canvas');
        const stage = r('[data-zone=stage] .kit-stage');
        const out = [];
        if (hit(reads, face)) out.push('readings over Pong card');
        if (hit(reads, canvas)) out.push('readings under canvas');
        if (face && stage && face.bottom > stage.bottom + 1) out.push(`Pong card cut by stage bottom (${Math.round(face.bottom - stage.bottom)} px)`);
        return out;
      })(),
      stageClipped: (() => { const s = document.querySelector('.kit-stage-canvas'); return s ? { client: s.clientHeight, scroll: s.scrollHeight, overflow: getComputedStyle(s).overflowY } : null; })(),
      thaiLow: doc.lang === 'th' ? rows.filter(r => r.block && r.size <= 18 && r.lh < 1.35 && /[฀-๿]/.test(r.text)).map(r => `${r.text}:${r.lh}`).slice(0, 8) : [],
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
        if (process.env.LESSONS && !process.env.LESSONS.split(',').includes(les.id)) continue;
        await p.goto(`${BASE}${les.url}`, { waitUntil: 'networkidle' });
        const loaded = await p.waitForSelector('.py-player, .trace-player', { timeout: 25000 }).then(() => true, () => false);
        if (!loaded) {
          // Recorded as a failed view (picture kept), never skipped silently.
          const fileName = `${les.id}-${tag}-NOT-LOADED.png`;
          report.push({ view: `${les.id} ${tag}`, file: await shot(p, fileName), lesson: les.name, missing: true, bodyText: (await p.locator('body').innerText()).slice(0, 300) });
          continue;
        }
        await p.waitForTimeout(1200);

        if (process.env.DUMP) console.log(les.id, tag, await p.evaluate(sel => {
          const out = [];
          const walk = (el, depth) => {
            if (depth > 9) return;
            const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
            out.push(`${'  '.repeat(depth)}${el.tagName.toLowerCase()}.${String(el.className).replace(/\s+/g, '.')} [${cs.position} ${cs.display} ov:${cs.overflow}] y${Math.round(r.top)}-${Math.round(r.bottom)} h${Math.round(r.height)} w${Math.round(r.width)}${el.children.length ? "" : " \"" + el.textContent.trim().slice(0, 30) + "\""}`);
            for (const c of el.children) walk(c, depth + 1);
          };
          const root = document.querySelector(sel); if (root) walk(root, 0);
          return out.join('\n');
        }, process.env.DUMP));
        // PROBE=tabs: where the selected trace tool tab sits against every clipping box above it (G2 fix round 2).
        if (process.env.PROBE === 'tabs' && les.id === 'posn-trace') console.log(les.id, tag, await p.evaluate(() => {
          const tab = document.querySelector('.trace-tools-bar .trace-tool[aria-selected="true"], .trace-tools-bar .trace-tool.is-active, .trace-tools-bar [aria-pressed="true"]');
          const bar = document.querySelector('.trace-tools-bar');
          if (!bar) return 'no bar';
          const r = e => { const b = e.getBoundingClientRect(); return `y${Math.round(b.top)}-${Math.round(b.bottom)}`; };
          const pill = getComputedStyle(bar, '::before');
          const out = [`bar ${r(bar)} pill top:${pill.top} bottom:${pill.bottom} h:${pill.height}`, `tab ${tab ? r(tab) + ' ' + tab.textContent.trim() : 'none'}`];
          for (let e = bar.parentElement; e; e = e.parentElement) {
            const cs = getComputedStyle(e);
            if (cs.overflow !== 'visible' || cs.contain !== 'none') out.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${r(e)} ov:${cs.overflow} contain:${cs.contain} scrollTop:${e.scrollTop} sh:${e.scrollHeight} ch:${e.clientHeight}`);
          }
          return out.join('\n  ');
        }));
        // PROBE=zoom: open the code zone's Zoom (kit button) and keep a picture of the dialog, then close it.
        if (process.env.PROBE === 'zoom') {
          const open = p.locator('[data-zone] .kit-zoom-open').first();
          if (await open.count()) {
            await open.click(); await p.waitForTimeout(800);
            const dlg = p.locator('.kit-zoom-backdrop');
            const box = await dlg.locator('.block-view-picture, .trace-code-lines, pre').first().boundingBox().catch(() => null);
            console.log(les.id, tag, 'zoom dialog', await dlg.count(), box ? `picture ${Math.round(box.width)}x${Math.round(box.height)}` : 'no picture');
            await shot(p, `${les.id}-${tag}-zoom.png`);
            await p.keyboard.press('Escape'); await p.waitForTimeout(300);
            console.log(les.id, tag, 'after Escape dialog', await dlg.count(), 'focus on', await p.evaluate(() => document.activeElement?.className));
          } else console.log(les.id, tag, 'NO zoom button');
        }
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
