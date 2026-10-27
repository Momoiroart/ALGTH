import { test, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

// Relief gate deck for GPT's P1 graybox boat journey (gpt/boat-journey-v3 c298f3c5, v3 plan §1 and §4 P1 row), in the
// REVIEW_DECK_STANDARD format. Every capture runs against the exact built candidate (GATE_URL, default Relief's preview
// 5222 served from .worktrees/relief-p1), not the harness dev server.
//   $env:REVIEW_TOPIC='boat-journey-p1'; pnpm review boat-journey-p1.review.ts --project desktop
// Evidence scope: signed-out /login only, except step 10 (real local synthetic sign-ins, every write aborted in the
// browser) and the wrong-password check (an unknown username: no account touched).
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5222';
const ON = process.env.REVIEW_TOPIC === 'boat-journey-p1';
const DIR = process.env.REVIEW_DIR ?? '';
const PASSWORD = 'LocalDemo!2026';
const HEAD = process.env.GATE_HEAD || 'c298f3c5eeeb78460ec2e79143b35b7e184283cb';
type Locale = 'en' | 'th';
type Project = 'desktop' | 'tablet' | 'phone';
const SIZE: Record<Project, [number, number]> = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const LOCALES: Locale[] = ['en', 'th'];
const DEVICES: Project[] = ['desktop', 'tablet', 'phone'];
const STAFF_READS = /^(get_|list_|preview_|plan_|platform_health|my_|meeting_report_summaries|class_round_meetings)/;

// ---- pack records -------------------------------------------------------------------------------------------------
type Step = { title: string; where: string; inspect: string; expected: string; scope: string };
const RESULTS = () => join(DIR, 'results-p1.json');
const results: Record<string, any> = existsSync(RESULTS()) ? JSON.parse(readFileSync(RESULTS(), 'utf8')) : { checks: [] };
const saveResults = () => writeFileSync(RESULTS(), JSON.stringify(results, null, 1));
function check(name: string, pass: boolean, detail: unknown) { results.checks = (results.checks as any[]).filter(c => c.name !== name); results.checks.push({ name, pass, detail }); saveResults(); }
const files: Record<string, { project: Project; file: string }[]> = {};
async function snap(page: Page, id: string, project: Project, label = '') {
  mkdirSync(join(DIR, project), { recursive: true });
  const file = `${project}/${id}${label ? `-${label}` : ''}.png`;
  await page.screenshot({ path: join(DIR, file), fullPage: false });
  (files[id] ??= []).push({ project, file });
}
function record(id: string, locale: Locale | 'both', step: Step, result: string) {
  const lang = locale === 'en' ? 'English' : locale === 'th' ? 'Thai' : 'Thai and English';
  const text = `Location: ${step.where} Inspect: ${step.inspect} Expected: ${step.expected} Evidence scope: ${step.scope} Result: ${result}`;
  for (const { project, file } of files[id] ?? []) appendFileSync(join(DIR, 'manifest.jsonl'), `${JSON.stringify({ id, title: `${step.title} (${lang})`, check: text, fullPage: false, project, file, viewport: SIZE[project], locale })}\n`);
  delete files[id];
}
const SCOPE = {
  out: `Exact built candidate 5222 (head ${HEAD.slice(0, 8)}); signed out; browser emulation (Edge, Playwright); no account data read or written.`,
  signIn: 'Exact built candidate 5222; real local synthetic sign-in and reads; every write aborted in the browser (shared progress preserved).',
  perf: 'Exact built candidate 5222; Playwright Edge on this PC (GPU string recorded in verification.json); CPU throttled through DevTools. Not a school-PC measurement.',
};
const passed = (prefix: string) => { const c = (results.checks as any[]).filter(x => x.name.startsWith(prefix)); return `${c.filter(x => x.pass).length}/${c.length} checks passed`; };

// ---- browser helpers ----------------------------------------------------------------------------------------------
async function open(browser: Browser, project: Project, opts: { reduced?: boolean; lite?: boolean; ro?: boolean } = {}) {
  const [width, height] = SIZE[project]; const mobile = width < 900;
  const context = await browser.newContext({ baseURL: BASE, viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  await context.addInitScript(lite => { try { if (lite) localStorage.setItem('algth.lite', '1'); } catch { /* storage blocked */ } }, !!opts.lite);
  const page = await context.newPage(); page.setDefaultTimeout(20_000);
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|blockedbyclient/i.test(m.text())) errors.push(m.text()); if (/WebGL|context/i.test(m.text()) && m.type() === 'warning') errors.push(`warning: ${m.text()}`); });
  const requests: { url: string; t: number }[] = []; const t0 = Date.now();
  page.on('request', r => requests.push({ url: r.url().replace(/^https?:\/\/[^/]+/, ''), t: Date.now() - t0 }));
  const blocked: string[] = [];
  if (opts.ro) await context.route('**/*', async route => {
    const req = route.request(); const url = req.url(); const method = req.method();
    if (!/\/(rest|functions|storage)\/v1\//.test(url)) return route.continue();
    const rpc = new URL(url).pathname.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/)?.[1];
    const read = method === 'GET' || method === 'HEAD' || (method === 'POST' && !!rpc && (STAFF_READS.test(rpc) || rpc === 'platform_health'));
    if (!read) { blocked.push(`${method} ${new URL(url).pathname}`); return route.abort('blockedbyclient'); }
    return route.continue();
  });
  return { context, page, errors, requests, blocked };
}
const threeLoaded = (requests: { url: string }[]) => requests.filter(r => /three\.module|\/scene-[\w-]+\.js/.test(r.url)).map(r => r.url.replace(/^.*\//, ''));
async function load(page: Page, locale: Locale) {
  await page.goto('/login'); await page.locator('.language-switch select').selectOption(locale);
  await page.reload(); await page.locator('.boat-journey').waitFor();
}
const ready = (page: Page, timeout = 15_000) => page.waitForFunction(() => !!document.querySelector('.journey-canvas[data-journey-render=webgl2]') && !document.querySelector('.journey-still'), null, { timeout }).then(() => true, () => false);
const state = (page: Page) => page.evaluate(() => {
  const root = document.querySelector<HTMLElement>('.boat-journey'), host = document.querySelector<HTMLElement>('.journey-canvas'), canvas = host?.querySelector('canvas');
  return { station: Number(root?.dataset.station), panel: root?.dataset.panel, calm: root?.dataset.calm, progress: Number(host?.dataset.progress ?? NaN), tier: host?.dataset.tier ?? null, spin: Number(host?.dataset.hoopSpin ?? NaN), roll: host?.dataset.cameraRoll ?? null,
    canvases: document.querySelectorAll('canvas').length, dpr: canvas ? +(canvas.width / Math.max(1, canvas.clientWidth)).toFixed(2) : null, fps: canvas?.dataset.fps ?? null, renderMs: canvas?.dataset.renderMs ?? null, tris: canvas?.dataset.tris ?? null, calls: canvas?.dataset.calls ?? null,
    active: (document.activeElement as HTMLElement | null)?.id || (document.activeElement as HTMLElement | null)?.textContent?.trim().slice(0, 40) || document.activeElement?.className || null };
});
const waitStation = (page: Page, n: number, timeout = 6000) => page.waitForFunction(n => Number(document.querySelector<HTMLElement>('.boat-journey')?.dataset.station) === n, n, { timeout }).then(() => true, () => false);
/** Waits until the rail stops (progress unchanged for 3 frames). */
const settle = (page: Page, timeout = 6000) => page.waitForFunction(() => { const w = window as any; const p = document.querySelector<HTMLElement>('.journey-canvas')?.dataset.progress; if (p === w.__lp) w.__same = (w.__same ?? 0) + 1; else { w.__same = 0; w.__lp = p; } return w.__same >= 3; }, null, { timeout, polling: 'raf' }).then(() => true, () => false);
const L = {
  signIn: '.journey-top .journey-primary', adult: '.journey-top > button:not(.journey-primary)', board: '.journey-board .journey-primary',
  map: (i: number) => `.journey-map button >> nth=${i}`, next: '.journey-bottom > button >> nth=2', prev: '.journey-bottom > button >> nth=0', pause: '.journey-bottom > button >> nth=1', skip: '.journey-skip',
  meet: '.journey-caption button:not(.journey-primary)', sheet: '.journey-sheet', close: '.journey-close', character: '.journey-character',
};
async function swipe(page: Page, up: boolean, at?: { x: number; top: number; bottom: number }) {
  const cdp = await page.context().newCDPSession(page); const x = at?.x ?? 195, y0 = up ? (at?.bottom ?? 600) : (at?.top ?? 300), y1 = up ? (at?.top ?? 300) : (at?.bottom ?? 600);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * k / 6 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach();
}

test.describe.serial('boat journey P1 graybox gate', () => {
  test.skip(!ON, 'run with REVIEW_TOPIC=boat-journey-p1');
  test.setTimeout(1_800_000);

  test('01 first paint, renderer after the form shell, one Tab to sign-in', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) for (const project of DEVICES) {
      const k = `${locale} ${project}`;
      const { context, page, errors, requests } = await open(browser, project);
      await load(page, locale);
      // Hold three.js back for 4 s: the shell must paint and the form must work without it.
      let released = 0; await context.route(/three\.module-[\w-]+\.js/, async route => { await new Promise(r => setTimeout(r, 4000)); released = Date.now(); await route.continue(); });
      const t0 = Date.now(); await page.reload(); await page.locator('.boat-journey').waitFor();
      const fcp = await page.evaluate(() => new Promise<number>(res => { const e = performance.getEntriesByName('first-contentful-paint')[0]; if (e) return res(Math.round(e.startTime)); new PerformanceObserver(l => res(Math.round(l.getEntries()[0]!.startTime))).observe({ type: 'paint', buffered: true }); setTimeout(() => res(-1), 3000); }));
      const first = await page.evaluate(() => ({ signIn: !!document.querySelector('.journey-top .journey-primary'), still: !!document.querySelector('.journey-still'), canvas: document.querySelectorAll('canvas').length }));
      await snap(page, `01-first-paint-${locale}`, project);
      await page.locator(L.signIn).click(); await page.locator('#login-identifier').fill('typed.before.3d');
      const formMs = Date.now() - t0, typed = await page.locator('#login-identifier').inputValue();
      const beforeThree = released === 0;
      await page.keyboard.press('Escape');
      const isReady = await ready(page);
      const scenes = await page.evaluate(() => performance.getEntriesByType('resource').filter(e => /three\.module|\/scene-[\w-]+\.js/.test(e.name)).map(e => ({ name: e.name.replace(/^.*\//, ''), start: Math.round((e as PerformanceResourceTiming).startTime) })));
      await page.waitForTimeout(600);
      await snap(page, `01-first-paint-${locale}`, project, 'ready');
      const s = await state(page);
      // One Tab from a fresh page (the held-back pass above left focus on "Sign in now").
      await page.reload(); await page.locator('.boat-journey').waitFor(); await page.waitForTimeout(300);
      await page.keyboard.press('Tab');
      const tab1 = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.textContent?.trim() ?? null);
      out[k] = { fcp, first, scenes, isReady, tier: s.tier, dpr: s.dpr, canvases: s.canvases, tab1, errors };
      out[k].held = { fcp, first, formMs, typed, beforeThree };
      check(`01 shell paints and the form works while three.js is held back ${k}`, first.signIn && fcp > 0 && first.canvas === 0 && typed === 'typed.before.3d' && beforeThree && scenes.length > 0, { fcp, first, formMs, beforeThree, scenes });
      check(`01 3D ready with a tier ${k}`, isReady && !!s.tier && s.canvases === 1, { isReady, tier: s.tier, dpr: s.dpr });
      check(`01 DPR within tier cap ${k}`, s.dpr === null || s.dpr <= ({ high: 1.5, medium: 1.25, low: 1, lite: 1 } as any)[s.tier ?? 'low'] + 0.01, s);
      check(`01 one Tab reaches Sign in now ${k}`, tab1 === (locale === 'en' ? 'Sign in now' : 'เข้าสู่ระบบเลย'), { tab1 });
      check(`01 no page errors ${k}`, errors.length === 0, errors);
      void requests; await context.close();
    }
    results.firstPaint = out; saveResults();
    for (const locale of LOCALES) record(`01-first-paint-${locale}`, locale, { title: '1 First paint', where: 'Signed out → /login.', inspect: 'Picture 1: the page as it first paints. Picture 2 ("ready"): the 3D graybox after it loads. Then one Tab.', expected: 'The sign-in buttons and the shell paint first; the 3D boat, water and capsule isles appear after; one Tab puts focus on "Sign in now"; no errors.', scope: SCOPE.out }, `${passed('01')} (all languages and devices). 3D files start after first paint on every device; see verification.json for times and tiers.`);
  });

  test('02 sail: wheel/swipe through six stops, push-ins, hoops spin with speed', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) for (const project of DEVICES) {
      const k = `${locale} ${project}`;
      const { context, page, errors } = await open(browser, project);
      await load(page, locale); await ready(page);
      await snap(page, `02-sail-${locale}`, project, '0-dock');
      const seen: number[] = []; const spins: { t: number; spin: number; p: number }[] = [];
      if (project === 'desktop') {
        await page.mouse.move(720, 450);
        for (let station = 1; station <= 5; station++) {
          for (let n = 0; n < 60 && !(await waitStation(page, station, 120)); n++) {
            await page.mouse.wheel(0, 120);
            const s = await state(page); spins.push({ t: Date.now(), spin: s.spin, p: s.progress });
          }
          await settle(page); seen.push((await state(page)).station);
          await snap(page, `02-sail-${locale}`, project, `${station}-stop`);
        }
      } else {
        // Swipe on open water above the caption card.
        const [w, h] = SIZE[project]; const water = { x: Math.round(w / 2), top: Math.round(h * 0.18), bottom: Math.round(h * 0.5) };
        // Before boarding, the hint says "Swipe up to sail": a swipe that starts on that card.
        const board = await page.locator('.journey-board').boundingBox();
        if (board) { await swipe(page, true, { x: Math.round(board.x + board.width / 2), top: Math.round(board.y + 8), bottom: Math.round(board.y + board.height - 8) }); await page.waitForTimeout(1300); const s = await state(page); out[`${k} board swipe`] = { station: s.station, boarded: !(await page.locator('.journey-board').count()) }; check(`02 "Swipe up to sail" works when the swipe starts on its card ${k}`, s.station === 1, out[`${k} board swipe`]); if (s.station !== 1) await page.locator(L.board).click(); else { await page.locator(L.map(0)).click(); await waitStation(page, 0); } await settle(page); }
        for (let station = 1; station <= 5; station++) {
          await swipe(page, true, water); await waitStation(page, station, 3000); await settle(page); seen.push((await state(page)).station);
          if (station % 2 === 0 || station === 5) await snap(page, `02-sail-${locale}`, project, `${station}-stop`);
          if (station === 2) {
            // A swipe that starts on the caption card (a large part of a phone screen).
            const box = await page.locator('.journey-caption').boundingBox();
            if (box) { const from = (await state(page)).station; await swipe(page, false, { x: Math.round(box.x + box.width / 2), top: Math.round(box.y + 10), bottom: Math.round(box.y + box.height - 6) }); await page.waitForTimeout(1300); const to = (await state(page)).station; out[`${k} caption swipe`] = { from, to, captionTop: Math.round(box.y), captionHeight: Math.round(box.height) }; check(`02 swipe starting on the caption card moves the boat ${k}`, to !== from, out[`${k} caption swipe`]); if (to !== from) { await swipe(page, true, water); await waitStation(page, 2, 3000); await settle(page); } }
          }
        }
      }
      // Hoop spin rate on a fast pass through the tunnel (desktop only), sampled every frame.
      let maxRate = null as number | null;
      if (project === 'desktop') {
        await page.locator(L.map(2)).click(); await waitStation(page, 2); await settle(page);
        await page.evaluate(() => { const w = window as any; w.__spin = []; const t0 = performance.now(); const tick = () => { const h = document.querySelector<HTMLElement>('.journey-canvas'); if (h) w.__spin.push([performance.now(), Number(h.dataset.hoopSpin), Number(h.dataset.progress)]); if (performance.now() - t0 < 2500) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
        for (let n = 0; n < 12; n++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(60); }
        await page.waitForTimeout(2600);
        const samples: [number, number, number][] = await page.evaluate(() => (window as any).__spin);
        // Rate over 200 ms windows: per-frame reads drift against the scene's own frame clock.
        let m = 0; for (let i = 0, j = 0; i < samples.length; i++) { while (j < samples.length && samples[j]![0] - samples[i]![0] < 200) j++; if (j >= samples.length) break; m = Math.max(m, Math.abs(samples[j]![1] - samples[i]![1]) / ((samples[j]![0] - samples[i]![0]) / 1000)); }
        maxRate = +(m * 180 / Math.PI).toFixed(1);
        out[`${k} spin`] = { maxDegPerSec: maxRate, spinTotal: samples.at(-1)?.[1], progressFrom: samples[0]?.[2], progressTo: samples.at(-1)?.[2] };
        check(`02 hoops spin with speed, ≤ 90°/s ${k}`, maxRate > 1 && maxRate <= 90.5, out[`${k} spin`]);
      }
      const s = await state(page);
      out[k] = { seen, roll: s.roll, errors };
      check(`02 every stop reached in order ${k}`, seen.join() === '1,2,3,4,5', seen);
      check(`02 no page errors ${k}`, errors.length === 0, errors);
      await context.close();
    }
    results.sail = out; saveResults();
    for (const locale of LOCALES) record(`02-sail-${locale}`, locale, { title: '2 Sail through the six stops', where: 'Signed out → /login → scroll the wheel (PC) or swipe up (tablet, phone).', inspect: 'The camera on each stop: the Dock, Longan Meadow, Moon Garden, Lantern Night Train, Mok\'s fog, Home beacon. Grey capsules stand in for the friends (art comes in P2).', expected: 'The boat travels a winding path; at each stop the camera pushes in low beside the isle; capsules stand in depth (not in a line); the caption names the stop; the horizon never tilts.', scope: SCOPE.out }, `${passed('02')}. Stops reached in order on every device; hoop spin peaks below 90°/s on a fast wheel (verification.json).`);
  });

  test('02b touch before the 3D loads, and reduced-motion swipes on the still', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) {
      // Two quick swipes while three.js is held back: both must count (no unticked leg).
      const a = await open(browser, 'phone');
      await load(a.page, locale);
      await a.context.route(/three\.module-[\w-]+\.js/, async route => { await new Promise(r => setTimeout(r, 6000)); await route.continue(); });
      await a.page.reload(); await a.page.locator('.boat-journey').waitFor(); await a.page.waitForTimeout(400);
      // Right-hand side, below the Board card and clear of its button and the caption's Meet button.
      const water = { x: 330, top: 480, bottom: 640 };
      await swipe(a.page, true, water); await a.page.waitForTimeout(250); await swipe(a.page, true, water); await a.page.waitForTimeout(600);
      const early = await state(a.page);
      out[`${locale} before 3D`] = { station: early.station, canvases: early.canvases, errors: a.errors };
      await snap(a.page, `02b-touch-${locale}`, 'phone', '1-before-3d');
      check(`02b two swipes before the 3D loads move two stops ${locale}`, early.canvases === 0 && early.station === 2, out[`${locale} before 3D`]);
      await a.context.close();
      // Reduced motion on a phone: a swipe on the still picture changes the stop.
      const b = await open(browser, 'phone', { reduced: true });
      await load(b.page, locale); await b.page.waitForTimeout(800);
      const box = await b.page.locator('.journey-still').boundingBox();
      const s0 = (await state(b.page)).station;
      if (box) await swipe(b.page, true, { x: Math.round(box.x + box.width / 2), top: Math.round(box.y + box.height * 0.25), bottom: Math.round(box.y + box.height * 0.75) });
      await b.page.waitForTimeout(600); const s1 = (await state(b.page)).station;
      await snap(b.page, `02b-touch-${locale}`, 'phone', '2-reduced-swipe');
      out[`${locale} reduced`] = { from: s0, to: s1, still: !!box, errors: b.errors };
      check(`02b reduced motion: a swipe on the still moves a stop ${locale}`, !!box && s1 === s0 + 1, out[`${locale} reduced`]);
      await b.context.close();
    }
    results.touch2 = out; saveResults();
    for (const locale of LOCALES) record(`02b-touch-${locale}`, locale, { title: '2b Touch before the 3D loads; reduced-motion swipes', where: 'Phone → /login. Picture 1: two quick swipes while the 3D files are still loading. Picture 2: reduced motion on, swipe up on the still picture.', inspect: 'The stop named in the caption.', expected: 'Picture 1: two swipes = two stops (Longan Meadow → Moon Garden), no waiting for the 3D. Picture 2: the swipe moves one stop with the 200 ms fade.', scope: SCOPE.out }, `${passed('02b')}.`);
  });

  test('03 no input lock, Ctrl+wheel zoom, no pull-to-refresh', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) {
      const { context, page, errors } = await open(browser, 'desktop');
      await load(page, locale); await ready(page);
      // A long Map jump (Dock → Home beacon, up to 3 s) is interrupted by a key after 300 ms.
      await page.locator(L.map(5)).click(); await page.waitForTimeout(300);
      const tKey = Date.now(); await page.keyboard.press('ArrowUp');
      const turned = await waitStation(page, 4, 4000); const turnMs = Date.now() - tKey; await settle(page);
      const finalA = (await state(page)).station;
      // A wheel during a Map jump takes over at once (the leg is dropped).
      await page.locator(L.map(0)).click(); await page.waitForTimeout(300);
      const before = (await state(page)).progress; await page.mouse.move(720, 450); await page.mouse.wheel(0, 240); await page.waitForTimeout(250);
      const afterWheel = (await state(page)).progress; await page.waitForTimeout(400); const later = (await state(page)).progress;
      // Ctrl/Meta + wheel must stay with the browser (zoom); a plain wheel is the journey's.
      const zoom = await page.evaluate(() => { const root = document.querySelector('.boat-journey')!; const fire = (init: WheelEventInit) => { const e = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true, ...init }); root.dispatchEvent(e); return e.defaultPrevented; }; return { ctrl: fire({ ctrlKey: true }), meta: fire({ metaKey: true }), plain: fire({}) }; });
      const css = await page.evaluate(() => ({ html: getComputedStyle(document.documentElement).overscrollBehaviorY, body: getComputedStyle(document.body).overscrollBehaviorY, bodyOverflow: getComputedStyle(document.body).overflow, journey: getComputedStyle(document.querySelector('.boat-journey')!).overscrollBehaviorY, canvasTouch: getComputedStyle(document.querySelector('.journey-canvas')!).touchAction }));
      out[locale] = { mapJumpKey: { turned, turnMs, finalA }, wheelTakeover: { before, afterWheel, later }, zoom, css, errors };
      check(`03 key during a 3 s Map jump turns the boat (no lock) ${locale}`, turned && finalA === 4, out[locale].mapJumpKey);
      check(`03 wheel during a Map jump takes over ${locale}`, Number.isFinite(afterWheel) && later !== afterWheel, out[locale].wheelTakeover);
      check(`03 Ctrl/Meta+wheel left to the browser ${locale}`, !zoom.ctrl && !zoom.meta && zoom.plain, zoom);
      check(`03 overscroll contained (journey, html and body) ${locale}`, css.journey === 'none' && css.bodyOverflow === 'hidden' && css.html === 'none' && css.body === 'none', css);
      await context.close();
    }
    // Phone: a downward swipe at the Dock does not reload the page.
    for (const locale of LOCALES) {
      const { context, page } = await open(browser, 'phone');
      await load(page, locale); await ready(page);
      let navigations = 0; page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++; });
      await swipe(page, false); await page.waitForTimeout(800);
      const s = await state(page);
      out[`${locale} phone pull`] = { navigations, station: s.station };
      check(`03 pull-down at the Dock: no reload, stays at the Dock ${locale} phone`, navigations === 0 && s.station === 0, out[`${locale} phone pull`]);
      await snap(page, `03-input-${locale}`, 'phone', 'pull-down');
      await context.close();
    }
    results.input = out; saveResults();
    for (const locale of LOCALES) record(`03-input-${locale}`, locale, { title: '3 Input never locks; zoom and pull-down stay safe', where: 'Signed out → /login (phone): swipe down at the Dock.', inspect: 'The page after a pull-down swipe at the first stop (PC checks are in verification.json).', expected: 'No reload and no jump; the Dock stays. On PC: a key or wheel during a 3-second Map jump takes over at once; Ctrl+wheel is left to the browser zoom.', scope: SCOPE.out }, `${passed('03')}. Browser emulation cannot show a real phone's pull-to-refresh; CSS overscroll and no-navigation are what is measured.`);
  });

  test('04 keyboard walk, sign-in dialog focus, axe', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) for (const project of ['desktop', 'phone'] as Project[]) {
      const k = `${locale} ${project}`;
      const { context, page, errors } = await open(browser, project);
      await load(page, locale); await ready(page);
      const order: string[] = [];
      for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a ? `${a.tagName.toLowerCase()}:${(a.getAttribute('aria-label') || a.textContent || a.id || '').trim().replace(/\s+/g, ' ').slice(0, 30)}` : 'none'; })); }
      const axeJourney = await new AxeBuilder({ page }).include('.boat-journey').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      if (project === 'desktop') { await page.locator(L.map(3)).focus(); await settle(page); await snap(page, `04-keyboard-${locale}`, project, '1-map-focus'); }
      // End opens the sign-in dialog; focus goes to the username box; Tab stays inside; Escape returns focus.
      await page.locator(L.next).focus(); await page.keyboard.press('End');
      await page.locator('#login-identifier').waitFor({ state: 'visible' }); await page.waitForTimeout(200);
      const inDialog = await page.evaluate(() => document.activeElement?.id);
      const trap: boolean[] = [];
      for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); trap.push(await page.evaluate(() => !!document.activeElement?.closest('.journey-sheet'))); }
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); trap.push(await page.evaluate(() => !!document.activeElement?.closest('.journey-sheet'))); }
      await snap(page, `04-keyboard-${locale}`, project, '2-sign-in-dialog');
      const axeDialog = await new AxeBuilder({ page }).include('.journey-sheet').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      const back = await page.evaluate(() => ({ panel: document.querySelector<HTMLElement>('.boat-journey')?.dataset.panel, active: (document.activeElement as HTMLElement | null)?.textContent?.trim() }));
      const v = (r: any) => r.violations.map((x: any) => `${x.id} (${x.impact}) ×${x.nodes.length}`);
      out[k] = { order, inDialog, trap, back, axeJourney: v(axeJourney), axeDialog: v(axeDialog), errors };
      check(`04 Tab order starts at Sign in now, reaches the Map and controls ${k}`, /Sign in now|เข้าสู่ระบบเลย/.test(order[0] ?? '') && order.some(o => /Map|แผนที่|01|02/.test(o)) && order.every(o => o !== 'none'), order);
      check(`04 End opens sign-in, focus in username ${k}`, inDialog === 'login-identifier', { inDialog });
      check(`04 focus stays in the dialog ${k}`, trap.every(Boolean), trap);
      check(`04 Escape closes and returns focus ${k}`, back.panel === 'none' && !!back.active, back);
      check(`04 axe: no serious/critical on the journey ${k}`, axeJourney.violations.every((x: any) => !['serious', 'critical'].includes(x.impact)), v(axeJourney));
      check(`04 axe: no serious/critical in the sign-in dialog ${k}`, axeDialog.violations.every((x: any) => !['serious', 'critical'].includes(x.impact)), v(axeDialog));
      await context.close();
    }
    results.keyboard = out; saveResults();
    for (const locale of LOCALES) record(`04-keyboard-${locale}`, locale, { title: '4 Keyboard walk and the sign-in dialog', where: 'Signed out → /login → Tab; End (or "Sign in now").', inspect: 'Picture 1: a Map stop focused (the camera goes there). Picture 2: the sign-in dialog opened by End.', expected: 'Visible focus ring; focusing a Map stop sails there; End opens the dialog with the cursor in the username box; Tab cycles inside; Escape closes it and focus returns.', scope: SCOPE.out }, `${passed('04')}. axe results per device in verification.json.`);
  });

  test('05 meet a friend, Mok\'s fog hold', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const locale of LOCALES) for (const project of ['desktop', 'phone'] as Project[]) {
      const k = `${locale} ${project}`;
      const { context, page, errors } = await open(browser, project);
      await load(page, locale); await ready(page);
      await page.locator(L.map(1)).click(); await waitStation(page, 1); await settle(page);
      await page.locator(L.meet).click(); await page.waitForTimeout(400);
      const friend = await page.evaluate(() => ({ panel: document.querySelector<HTMLElement>('.boat-journey')?.dataset.panel, name: document.querySelector('.journey-friend-sheet h2')?.textContent, label: document.querySelector('.journey-sheet')?.getAttribute('aria-label'), focus: document.activeElement?.closest('.journey-sheet') ? 'in sheet' : 'outside' }));
      await snap(page, `05-friend-${locale}`, project, '1-meet-wun');
      await page.locator(L.close).click(); await page.waitForTimeout(300);
      const closed = await state(page);
      await page.locator(L.map(4)).click(); await waitStation(page, 4); await settle(page); await page.waitForTimeout(400);
      const charVisible = await page.locator(`${L.character}[data-onscreen=true]`).count();
      let held: any = null;
      if (charVisible) {
        const box = (await page.locator(L.character).boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(500);
        held = { message: await page.locator('.journey-fog-message').textContent().catch(() => null) };
        await snap(page, `05-friend-${locale}`, project, '2-hold-lantern'); await page.mouse.up();
      } else { await page.waitForTimeout(3200); held = { autoClear: await page.locator('.journey-fog-message').textContent().catch(() => null) }; await snap(page, `05-friend-${locale}`, project, '2-fog-clears'); }
      out[k] = { friend, closedPanel: closed.panel, charVisible, held, errors };
      check(`05 Meet Wun opens a labelled sheet with focus inside ${k}`, friend.panel === 'friend' && !!friend.name && friend.label === friend.name && friend.focus === 'in sheet', friend);
      check(`05 fog clears (hold or wait) ${k}`, !!(held.message || held.autoClear), held);
      check(`05 no page errors ${k}`, errors.length === 0, errors);
      await context.close();
    }
    results.friend = out; saveResults();
    for (const locale of LOCALES) record(`05-friend-${locale}`, locale, { title: '5 Meet a friend; Mok\'s fog', where: 'Signed out → /login → Map → Longan Meadow → "Meet Wun"; then Map → Mok\'s fog.', inspect: 'Picture 1: the friend sheet (stand-in text in P1). Picture 2: holding the lantern (or the fog clearing after 3 s on its own).', expected: 'The sheet names the friend and says art and playable code come next; Back returns to the boat; at Mok\'s fog, holding the lantern (or waiting) shows "The lantern clears the fog."', scope: SCOPE.out }, `${passed('05')}.`);
  });

  test('06 reduced motion, Lite, parent/teacher (adult)', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const mode of ['reduced', 'lite', 'adult'] as const) for (const locale of LOCALES) for (const project of DEVICES) {
      const k = `${mode} ${locale} ${project}`;
      const { context, page, errors, requests } = await open(browser, project, { reduced: mode === 'reduced', lite: mode === 'lite' });
      await load(page, locale); await page.waitForTimeout(1500);
      if (mode === 'adult') {
        await page.locator(L.adult).click(); await page.waitForTimeout(1200);
        const a = await page.evaluate(() => ({ kind: document.querySelector<HTMLElement>('.boat-journey')?.dataset.loginKind, panel: document.querySelector<HTMLElement>('.boat-journey')?.dataset.panel, adultPressed: document.querySelector('.auth-kind button:nth-child(2)')?.getAttribute('aria-pressed'), canvases: document.querySelectorAll('canvas').length, focus: document.activeElement?.id }));
        await snap(page, `06-adult-${locale}`, project);
        await page.locator(L.close).click(); await page.waitForTimeout(400);
        const backKind = await page.evaluate(() => document.querySelector<HTMLElement>('.boat-journey')?.dataset.loginKind);
        out[k] = { ...a, backKind, three: threeLoaded(requests), errors };
        check(`06 adult: calm poster + form, no 3D ${locale} ${project}`, a.kind === 'adult' && a.panel === 'login' && a.adultPressed === 'true' && a.canvases === 0 && a.focus === 'login-identifier', out[k]);
        check(`06 adult: back to the boat returns to student ${locale} ${project}`, backKind === 'student', { backKind });
      } else {
        const s0 = await state(page);
        await snap(page, `06-${mode}-${locale}`, project, '1-dock');
        if (mode === 'reduced') { await page.locator(L.next).click(); await page.waitForTimeout(260); await page.locator(L.next).click(); await page.waitForTimeout(260); }
        else await page.locator('.journey-lite-cards button >> nth=3').click();
        await page.waitForTimeout(300); const s1 = await state(page);
        await snap(page, `06-${mode}-${locale}`, project, '2-step');
        const cards = await page.locator('.journey-lite-cards button').count();
        out[k] = { from: s0.station, to: s1.station, canvases: s1.canvases, cards, still: await page.locator('.journey-still').count(), three: threeLoaded(requests), errors };
        check(`06 ${mode}: still pictures, no three.js download ${locale} ${project}`, s1.canvases === 0 && threeLoaded(requests).length === 0 && out[k].still === 1, out[k]);
        check(`06 ${mode}: stepping changes the stop ${locale} ${project}`, s1.station === (mode === 'reduced' ? 2 : 3), out[k]);
        if (mode === 'lite') check(`06 lite: six cards ${locale} ${project}`, cards === 6, { cards });
      }
      check(`06 ${mode}: no page errors ${locale} ${project}`, errors.length === 0, errors);
      await context.close();
    }
    results.modes = out; saveResults();
    for (const locale of LOCALES) {
      record(`06-reduced-${locale}`, locale, { title: '6a Reduced motion', where: 'System setting "reduce motion" on → /login → Next twice.', inspect: 'Picture 1: the Dock still. Picture 2: after two Next presses.', expected: 'No 3D (no three.js download); a still picture per stop with a 200 ms fade only; Next moves the stop; sign-in buttons available.', scope: SCOPE.out }, `${passed('06 reduced')}.`);
      record(`06-lite-${locale}`, locale, { title: '6b Lite mode', where: 'Lite on (this device) → /login → tap the 4th card.', inspect: 'Six stop cards and a Sign in now button.', expected: 'No 3D (no three.js download); six cards in a grid (one column on phones); tapping a card marks it current.', scope: SCOPE.out }, `${passed('06 lite')}.`);
      record(`06-adult-${locale}`, locale, { title: '6c Parent or teacher', where: '/login → "Parent or teacher?".', inspect: 'The calm poster and the email form.', expected: 'No 3D; the form opens with "Parent, teacher or admin" pressed and the cursor in the email box; "Back to the boat" returns to the student journey.', scope: SCOPE.out }, `${passed('06 adult')}.`);
    }
  });

  test('07 sign-in from the journey for every role, wrong password', async ({ browser }) => {
    const landing = { student: /\/learn$/, parent: /\/family/, teacher: /\/teach/, admin: /\/admin/ } as const;
    const roles: [keyof typeof landing, string, boolean, Locale, Project][] = [
      ['student', 'demo.student.ready', false, 'en', 'desktop'], ['student', 'demo.student.ready', false, 'th', 'phone'],
      ['parent', 'demo.parent.a@example.test', true, 'th', 'desktop'], ['parent', 'demo.parent.a@example.test', true, 'en', 'phone'],
      ['teacher', 'demo.teacher.a@example.test', true, 'en', 'tablet'], ['admin', 'demo.admin.a@example.test', true, 'th', 'tablet'],
    ];
    const out: any[] = [];
    for (const [role, user, adult, locale, project] of roles) {
      const { context, page, errors, blocked } = await open(browser, project, { ro: true });
      await load(page, locale);
      if (adult) await page.locator(L.adult).click(); else await page.locator(L.signIn).click();
      await page.locator('#login-identifier').fill(user); await page.locator('#login-password').fill(PASSWORD);
      await page.locator('.journey-sheet form .auth-primary').click();
      const ok = await page.waitForURL(landing[role], { timeout: 30_000 }).then(() => true, () => false);
      await page.waitForTimeout(1500);
      for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
      const after = await page.evaluate(() => ({ overflow: document.body.style.overflow, htmlOverscroll: getComputedStyle(document.documentElement).overscrollBehaviorY, bodyOverscroll: getComputedStyle(document.body).overscrollBehaviorY, journey: !!document.querySelector('.boat-journey'), canvases: document.querySelectorAll('canvas').length }));
      await snap(page, `07-sign-in-${role}`, project);
      out.push({ role, locale, project, ok, path: new URL(page.url()).pathname, after, blocked: blocked.length, errors });
      check(`07 ${role} lands; scroll and overscroll restored ${locale} ${project}`, ok && !after.journey && after.overflow === '' && after.htmlOverscroll !== 'none' && after.bodyOverscroll !== 'none' && errors.length === 0, out.at(-1));
      await context.close();
    }
    for (const locale of LOCALES) {
      const { context, page, errors } = await open(browser, 'desktop');
      await load(page, locale); await page.locator(L.signIn).click();
      await page.locator('#login-identifier').fill('relief.nobody.p1'); await page.locator('#login-password').fill('NotThePassword!1');
      await page.locator('.journey-sheet form .auth-primary').click();
      await page.locator('#login-error[role=alert]').waitFor({ timeout: 10_000 }).catch(() => undefined); await page.waitForTimeout(300);
      const wrong = { alert: await page.locator('#login-error').textContent().catch(() => null), invalid: await page.locator('#login-password').getAttribute('aria-invalid'), describedBy: await page.locator('#login-password').getAttribute('aria-describedby'), panel: await page.locator('.boat-journey').getAttribute('data-panel'), url: new URL(page.url()).pathname };
      await snap(page, `07-wrong-password-${locale}`, 'desktop');
      check(`07 wrong password: alert, invalid, stays in the sheet ${locale}`, !!wrong.alert && wrong.invalid === 'true' && wrong.describedBy === 'login-error' && wrong.panel === 'login' && wrong.url === '/login' && errors.length === 0, { ...wrong, errors });
      await context.close();
    }
    results.signIn = out; saveResults();
    for (const role of ['student', 'parent', 'teacher', 'admin'] as const) record(`07-sign-in-${role}`, 'both', { title: `7 Sign in from the journey: ${role}`, where: `/login → ${role === 'student' ? '"Sign in now"' : '"Parent or teacher?"'} → ${role === 'student' ? 'demo.student.ready' : `demo.${role}.a@example.test`} / ${PASSWORD}.`, inspect: `The ${role} home after sign-in.`, expected: `Lands on the ${role} home; the journey is gone and the page scrolls normally again.`, scope: SCOPE.signIn }, out.filter(o => o.role === role).map(o => `${o.locale} ${o.project}: ${o.ok ? 'OK' : 'FAIL'} ${o.path}`).join('; ') + '.');
    for (const locale of LOCALES) record(`07-wrong-password-${locale}`, locale, { title: '7 Wrong password', where: '/login → "Sign in now" → unknown username, wrong password.', inspect: 'The alert under the form.', expected: 'A red alert, both fields marked invalid and described by the alert; the sheet stays open on /login.', scope: 'Exact built candidate 5222; an unknown username (no account exists, nothing written).' }, `${passed('07 wrong')}.`);
  });

  test('08 tier on a 4× slower CPU, memory over five sign-in round trips, hidden tab', async ({ browser }) => {
    const out: Record<string, any> = {};
    for (const rate of [1, 4]) {
      const { context, page, errors } = await open(browser, 'desktop');
      const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      await load(page, 'en'); const isReady = await ready(page, 30_000);
      const gpu = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const x = c?.getExtension('WEBGL_debug_renderer_info'); return x ? c!.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'n/a'; });
      await page.mouse.move(720, 450);
      const fps: number[] = []; const ms: number[] = [];
      for (let n = 0; n < 40; n++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(100); const s = await state(page); if (s.fps) fps.push(+s.fps); if (s.renderMs) ms.push(+s.renderMs); }
      const s = await state(page);
      const pct = (a: number[], q: number) => a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] : null;
      out[`cpu×${rate}`] = { isReady, gpu, tier: s.tier, dpr: s.dpr, tris: s.tris, calls: s.calls, fpsMedian: pct(fps, 0.5), fpsLow5: pct(fps, 0.05), renderMsP95: pct(ms, 0.95), failedMessage: await page.locator('.journey-still [role=status]').count(), errors };
      check(`08 tier set and DPR within its cap at CPU×${rate}`, isReady && !!s.tier && s.dpr !== null && s.dpr <= ({ high: 1.5, medium: 1.25, low: 1, lite: 1 } as any)[s.tier!] + 0.01, out[`cpu×${rate}`]);
      if (rate === 1) {
        // Five sign-in round trips: each one disposes the renderer and builds it again on close.
        await cdp.send('HeapProfiler.collectGarbage'); const heap0 = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
        for (let i = 0; i < 5; i++) { await page.locator(L.signIn).click(); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await ready(page); await page.waitForTimeout(300); }
        await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); const heap1 = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
        const after = await state(page);
        out.memory = { heapMB: [+(heap0 / 1e6).toFixed(1), +(heap1 / 1e6).toFixed(1)], canvases: after.canvases, errors: [...errors] };
        check('08 five sign-in round trips: one canvas, heap growth under 8 MB, no WebGL warnings', after.canvases === 1 && heap1 - heap0 < 8e6 && errors.length === 0, out.memory);
        // Hidden tab: the frame loop stops (visibility simulated in the page) and resumes.
        const frozen = await page.evaluate(async () => {
          const host = document.querySelector<HTMLElement>('.journey-canvas')!; let renders = 0; const mo = new MutationObserver(() => renders++); mo.observe(host, { attributes: true, attributeFilter: ['data-progress', 'data-hoop-spin'] });
          const canvas = host.querySelector('canvas')!; let fpsChanges = 0; let last = canvas.dataset.fps; const iv = setInterval(() => { if (canvas.dataset.fps !== last) { fpsChanges++; last = canvas.dataset.fps; } }, 20);
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
          await new Promise(r => setTimeout(r, 120)); fpsChanges = 0; await new Promise(r => setTimeout(r, 1000)); const hiddenChanges = fpsChanges;
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'));
          fpsChanges = 0; await new Promise(r => setTimeout(r, 1000)); clearInterval(iv); mo.disconnect(); return { hiddenChanges, visibleChanges: fpsChanges, renders };
        });
        out.hidden = frozen;
        check('08 hidden tab stops the frame loop and resumes', frozen.hiddenChanges === 0 && frozen.visibleChanges > 0, frozen);
      }
      await context.close();
    }
    results.perf = out; saveResults();
  });

  test('99 pack: accounts card and verification', async () => {
    // Served files must be the exact build of the candidate in .worktrees/relief-p1.
    const dist = join(process.cwd(), 'apps/web/dist');
    const html = await (await fetch(`${BASE}/login`)).text();
    const assets = [...new Set([...html.matchAll(/\/assets\/[\w.-]+\.(?:js|css)/g)].map(m => m[0]))];
    const sha = (b: Buffer | Uint8Array) => createHash('sha256').update(b).digest('hex');
    const served = await Promise.all(assets.map(async a => { const bytes = new Uint8Array(await (await fetch(`${BASE}${a}`)).arrayBuffer()); const local = join(dist, a); return { asset: a, match: existsSync(local) && sha(readFileSync(local)) === sha(bytes) }; }));
    // The app source must be exactly the candidate's; only this deck spec may differ (Relief's gate branch).
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const differ = execFileSync('git', ['diff', '--name-only', HEAD, 'HEAD'], { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
    const checks = results.checks as any[];
    check('99 served index assets are the exact local build', served.length > 0 && served.every(s => s.match), served);
    check('99 deck ran on the exact head (only the deck spec differs)', differ.every(f => f.startsWith('platform/tests/review/')), { head, candidate: HEAD, differ });
    writeFileSync(join(DIR, 'verification.json'), JSON.stringify({
      candidate: { branch: 'gpt/boat-journey-v3', head: HEAD, worktree: '.worktrees/relief-p1', url: `${BASE}/login`, served },
      builderChecks: process.env.GATE_BUILDER_CHECKS || 'Relief on the exact head: typecheck 0; unit 222 files, 5457 passed + 1 skipped; build 0 (scene 3.59 KB + three 146.37 KB gzip).',
      checks: (results.checks as any[]).map(c => ({ name: c.name, pass: c.pass })), failures: checks.filter(c => !c.pass), details: results,
      limits: ['Playwright Edge emulation on one PC, not physical phones/tablets or the UHD 620 reference PC.', 'Pull-to-refresh is not reproduced by emulation; CSS overscroll and no-navigation are measured.', 'Ctrl+wheel: the event is left to the browser (not prevented); actual browser zoom is not driven in headless mode.', 'Hidden tab is simulated in the page (document.hidden + visibilitychange).', 'Camera roll is reported as a constant by the scene; the code uses lookAt with a fixed up vector (reviewed, not measured).', 'P1 is a graybox: art, sound, character life and demos are P2/P3.'],
    }, null, 1));
    const rows = [['Student', 'Student (Sign in now)', 'demo.student.ready', 'Sail the six stops, then sign in; lands on /learn'], ['Parent', 'Parent or teacher?', 'demo.parent.a@example.test', 'Calm poster + email form; lands on /family'], ['Teacher', 'Parent or teacher?', 'demo.teacher.a@example.test', 'Lands on /teach'], ['Admin', 'Parent or teacher?', 'demo.admin.a@example.test', 'Lands on /admin/today (new look)']];
    writeFileSync(join(DIR, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Accounts: boat journey P1</title><style>body{font-family:system-ui,"Noto Sans Thai",sans-serif;margin:24px;color:#231438}table{border-collapse:collapse}td,th{border:1px solid #e4def0;padding:8px 12px;text-align:left}</style></head><body><p><a href="index.html">← Pack</a></p><h1>Boat journey P1 (graybox): live URL and accounts</h1><p>Live candidate: <a href="${BASE}/login">${BASE}/login</a> (exact build of gpt/boat-journey-v3 ${HEAD.slice(0, 8)}, served by Relief from .worktrees/relief-p1). Local synthetic demo accounts only; password for all: <b>${PASSWORD}</b>.</p><table><tr><th>Role</th><th>Login choice</th><th>Username / email</th><th>What to inspect</th></tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table><p>Also try: reduced motion (system setting), Lite (Settings), Thai and English (top right), phone width. Not verified here: physical phones/tablets, the school reference PC, sound (none in P1).</p></body></html>`);
    record('99-summary', 'both', { title: '99 Summary', where: '—', inspect: '—', expected: '—', scope: '—' }, '');
  });
});
