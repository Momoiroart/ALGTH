import { test, expect, type Page, type BrowserContext, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';
import { capture } from './support';

// C0 gate (Relief, 30 Oct; plan C0-gate): HKICO Scratch lesson 1 runs its stage in 3D, a coordinate desert with Nana and
// Pong (GLBs), a ground grid, a 3D / bird's-eye toggle, a speech bubble and an oasis at the goal (hidden or a faint
// "oasis?" mirage before a run; found = water + sparkles on a pass on the goal; wrong = Pong on dry sand, footprints and a
// gap marker, the oasis still shown). For demo.qa.all, English and Thai, at 1920x1080, 1366x768, 834x1112 and 390x844,
// the deck shows the guess step, a block code step in both views, a wrong stop, a pass (a solved step) and the 2D fallback
// (?scratch=2d); a second context with prefers-reduced-motion must get the 2D stage too. English at 1366 and 390 also
// samples frame time (rAF, 3 s, p50/p95 ms) idle, while the camera turns and while Pong walks; at 1366 five lesson round
// trips (lesson -> /learn -> lesson, in the app) must leave one stage canvas and under 8 MB JS heap growth after a forced
// GC (CDP HeapProfiler.collectGarbage, Performance.getMetrics JSHeapUsedSize). Every check is soft: a missing selector is
// a PROBLEM line in checks.jsonl and on the picture, never a crash.
// Run from platform/: $env:REVIEW_TOPIC='desert-c0-gate'; $env:PW_PORT='5177'; pnpm review desert-c0-gate.review.ts --project=desktop

const LESSON = 'f1700000-0000-4000-8000-000000000101'; // HKICO Scratch L1; step 1 is a guess step
const USER = 'demo.qa.all';
const SIZES = [[1920, 1080], [1366, 768], [834, 1112], [390, 844]] as const;

// C0 selectors, aligned with Claude's DONE (22:21, claude/desert-c0 0200e377): Stage3D.tsx sets data-stage3d, data-view,
// data-footprints (only when prints > 0), data-actor/data-oasis/data-gap spans with data-box, data-stage-bubble, and the
// data-stage-view toggle buttons with aria-pressed.
const STAGE3D_HOST = '[data-stage3d]';
const STAGE3D = '[data-stage3d] canvas';
const TOGGLE = '[data-stage-view]'; // the 3D / bird's-eye button(s); data-stage-view="3d" | "top", aria-pressed on the shown one
const VIEW_ATTR = 'data-view'; // on STAGE3D_HOST: the view shown; else the pressed toggle's data-stage-view
const OASIS = '[data-oasis]'; // its value is the state: hidden | mirage | found | wrong
// Screen boxes of things drawn in the canvas: an element over the canvas, or data-box="x y w h" in CSS px from its top left.
const PONG = '[data-actor="pong"]';
const NANA = '[data-actor="nana"]';
const BUBBLE = '[data-stage-bubble]';
const FOOTPRINTS = '[data-footprints]';
const GAP = '[data-gap]';
const GLB = { nana: /nana[^/]*\.glb$/i, pong: /pong[^/]*\.glb$/i };
const SPRITE_2D = '.sprite-stage:not(.stage3d) svg'; // the 3D figure also carries .sprite-stage (Stage3D.tsx)
const OASIS_BEFORE = { guess: ['hidden', 'mirage'], code: ['mirage'] };
const HEAP_GROWTH_MAX = 8 * 1024 * 1024;
const ROUND_TRIPS = 5;
const TURN_MS = 1200; // the camera's move between the views
const WALK_MS = 3000; // Pong's walk after Check
const BLANK_PNG_BYTES = 3000; // a flat or empty canvas compresses to a few hundred bytes
const AGAIN = /^(Answer again|ตอบอีกครั้ง|Try again|ลองอีกครั้ง)/;
const CHECK = /^(Check|ตรวจ)/;

type State = 'guess' | 'code' | 'top' | 'wrong' | 'found' | '2d' | 'reduced';
const ORDER: Record<State, number> = { guess: 1, code: 2, top: 3, wrong: 4, found: 5, '2d': 6, reduced: 7 };
const LABEL: Record<State, string> = { guess: 'guess step, 3D', code: 'code step, 3D', top: 'code step, bird\'s-eye', wrong: 'wrong stop',
  found: 'oasis found', '2d': '2D fallback (?scratch=2d)', reduced: '2D under reduced motion' };
const EXPECT: Record<State, string> = {
  guess: 'the 3D desert (Nana and Pong models, ground grid, speech bubble, 3D / bird\'s-eye toggle); on this guess step the oasis is hidden or a faint "oasis?" mirage; one canvas, no sideways scroll',
  code: 'a block code step in 3D: the faint "oasis?" mirage at the goal, Nana and Pong GLBs loaded, the grid numbers readable',
  top: 'bird\'s-eye view after the toggle: the same desert from above, grid and mirage readable, the toggle shows the view',
  wrong: 'after Check on the starter code (a wrong stop): Pong on dry sand with footprints and a gap marker to the goal; the oasis stays visible and Pong\'s screen box does not overlap it',
  found: 'a pass on the goal: the oasis found, water and sparkles',
  '2d': '?scratch=2d: the 2D stage (SpriteStage) and no 3D canvas',
  reduced: 'prefers-reduced-motion: the 2D stage, no 3D canvas and no GLB loaded',
};

const guard = <T>(work: Promise<T>, ms: number, what: string) => Promise.race([work,
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} still running after ${ms / 1000}s`)), ms))]);
const msg = (e: unknown) => String(e instanceof Error ? e.message : e).slice(0, 200);
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');

const SEL = { STAGE3D_HOST, STAGE3D, TOGGLE, VIEW_ATTR, OASIS, PONG, NANA, BUBBLE, FOOTPRINTS, GAP, SPRITE_2D };
/** The stage as it is on screen, in the page. */
const stageFacts = (page: Page) => page.evaluate(sel => {
  const W = innerWidth, H = innerHeight;
  const seen = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const round = (r: DOMRect) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  const host = document.querySelector(sel.STAGE3D_HOST);
  const canvases = [...document.querySelectorAll(sel.STAGE3D)].filter((c): c is HTMLCanvasElement => c instanceof HTMLCanvasElement);
  const canvas = canvases.find(seen) ?? null;
  const boxOf = (s: string) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const raw = el.getAttribute('data-box');
    if (raw) {
      const [x, y, w, h] = raw.trim().split(/[\s,]+/).map(Number);
      if (![x, y, w, h].every(Number.isFinite)) return null;
      const o = (canvas ?? host)?.getBoundingClientRect();
      return { x: Math.round((o?.left ?? 0) + x), y: Math.round((o?.top ?? 0) + y), w: Math.round(w), h: Math.round(h) };
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? round(r) : null;
  };
  const toggles = [...document.querySelectorAll(sel.TOGGLE)].filter(seen).map(el => ({ value: el.getAttribute('data-stage-view'),
    pressed: el.getAttribute('aria-pressed') ?? el.getAttribute('aria-checked'), name: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30), ...round(el.getBoundingClientRect()) }));
  const oasis = document.querySelector(sel.OASIS);
  const bubble = document.querySelector(sel.BUBBLE);
  const player = document.querySelector('.py-player');
  return {
    W, H, scrollX: Math.max(0, document.documentElement.scrollWidth - W),
    host: host ? round(host.getBoundingClientRect()) : null, canvases: document.querySelectorAll('canvas').length, stageCanvases: canvases.length,
    canvas: canvas ? { ...round(canvas.getBoundingClientRect()), bufferW: canvas.width, bufferH: canvas.height } : null,
    view: host?.getAttribute(sel.VIEW_ATTR) ?? toggles.find(t => t.pressed === 'true')?.value ?? null, toggles,
    oasis: oasis ? { state: oasis.getAttribute('data-oasis') || oasis.getAttribute('data-state') || '', box: boxOf(sel.OASIS) } : null,
    pong: boxOf(sel.PONG), nana: boxOf(sel.NANA),
    bubble: seen(bubble) ? (bubble.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60) : null,
    footprints: !!document.querySelector(sel.FOOTPRINTS), gap: !!document.querySelector(sel.GAP),
    // The full 2D stage, not the small preview (.pc-mini) a narrow screen shows beside the editor.
    sprite2d: [...document.querySelectorAll(sel.SPRITE_2D)].some(el => !el.closest('.pc-mini') && seen(el)),
    player: player ? { kind: player.getAttribute('data-kind'), blocks: player.getAttribute('data-blocks'), done: player.hasAttribute('data-done') } : null,
    solved: !!document.querySelector('.py-map-pick[aria-current="step"][data-done]'),
    verdict: document.querySelector('.py-tray .py-verdict[data-verdict]')?.getAttribute('data-verdict') ?? null,
    notOpen: document.querySelector('.data-state[role="status"]')?.textContent?.trim().slice(0, 120) ?? null,
    errorCard: document.querySelector('.data-state[role="alert"]')?.textContent?.trim().slice(0, 120) ?? null,
  };
}, SEL);
type F = Awaited<ReturnType<typeof stageFacts>>;
type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const at = (b: Box) => `${b.x},${b.y} ${b.w}x${b.h}`;

/** The plan's rules, as problems found on one screen in one state. */
function stageProblems(f: F, state: State): string[] {
  const out: string[] = [];
  if (f.notOpen || f.errorCard) out.push(`not open: ${f.notOpen ?? f.errorCard}`);
  if (f.scrollX > 0) out.push(`sideways scroll ${f.scrollX}px`);
  if (state === '2d' || state === 'reduced') {
    if (f.stageCanvases) out.push(`${f.stageCanvases} 3D canvas where the 2D stage is expected`);
    if (!f.sprite2d) out.push(`no 2D stage (${SPRITE_2D})`);
    return out;
  }
  if (!f.canvas) { out.push(`no 3D stage canvas (${STAGE3D})`); return out; }
  if (f.stageCanvases !== 1) out.push(`${f.stageCanvases} stage canvases`);
  if (f.canvas.w < 120 || f.canvas.h < 90) out.push(`canvas ${f.canvas.w}x${f.canvas.h}`);
  if (f.canvas.x < -1 || f.canvas.x + f.canvas.w > f.W + 1) out.push(`canvas off screen sideways ${f.canvas.x}-${f.canvas.x + f.canvas.w}`);
  if (f.sprite2d) out.push('the 2D stage shows beside the 3D one');
  if (!f.toggles.length) out.push(`no 3D / bird's-eye toggle (${TOGGLE})`);
  const s = f.oasis?.state ?? 'absent';
  if (state === 'guess' && f.oasis && !OASIS_BEFORE.guess.includes(s)) out.push(`oasis "${s}" on a guess step (expected hidden or mirage)`);
  if ((state === 'code' || state === 'top') && !OASIS_BEFORE.code.includes(s)) out.push(`oasis "${s}" before a run (expected mirage, ${OASIS})`);
  if (state === 'wrong') {
    if (s !== 'wrong') out.push(`oasis "${s}" after a wrong stop (expected wrong)`);
    if (!f.oasis?.box) out.push('the oasis has no screen box after a wrong stop (it must stay visible)');
    if (!f.footprints) out.push(`no footprints (${FOOTPRINTS})`);
    if (!f.gap) out.push(`no gap marker (${GAP})`);
    if (!f.pong) out.push(`no screen box for Pong (${PONG}): clarity rule not tested`);
    if (f.pong && f.oasis?.box && overlaps(f.pong, f.oasis.box)) out.push(`clarity: Pong ${at(f.pong)} overlaps the oasis ${at(f.oasis.box)}`);
  }
  if (state === 'found' && s !== 'found') out.push(`oasis "${s}" on a pass on the goal (expected found)`);
  return out;
}

const GLB_KEYS = Object.keys(GLB) as (keyof typeof GLB)[];
const glbProblems = (glbs: { url: string; status: number }[]) => GLB_KEYS.flatMap(who => {
  const hit = glbs.filter(g => GLB[who].test(g.url));
  return !hit.length ? [`no ${who} GLB loaded (${GLB[who]})`] : hit.every(g => g.status >= 400) ? [`${who} GLB failed: ${hit.map(g => g.status).join(', ')}`] : [];
});

type Run = { page: Page; info: TestInfo; locale: Locale; log: (row: object) => void; errors: string[]; glbs: { url: string; status: number }[] };
/** One page with its watchers: page errors, WebGL/three.js console errors, and every GLB the page fetched. */
async function watched(context: BrowserContext, info: TestInfo, locale: Locale): Promise<Run> {
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const page = await context.newPage();
  const run: Run = { page, info, locale, log: row => appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify(row)}\n`), errors: [], glbs: [] };
  page.on('pageerror', e => run.errors.push(String(e.message).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && /webgl|three|gltf|glb|context lost|shader/i.test(m.text())) run.errors.push(`console: ${m.text().slice(0, 160)}`); });
  page.on('response', r => { const url = r.url().split('?')[0]; if (/\.glb$/i.test(url)) run.glbs.push({ url: url.split('/').pop()!, status: r.status() }); });
  return run;
}

async function open(page: Page, query = '') {
  await guard(page.goto(`/learn/lesson/${LESSON}${query}`, { timeout: 60_000 }), 65_000, 'page.goto');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await guard(settle(page), 20_000, 'settle');
}
/** Waits (bounded, never failing) for the stage: the 3D canvas, or the 2D one. */
async function stageReady(page: Page, three: boolean) {
  // Below 1024 the stage is a small 2D preview (.pc-mini) until the learner taps it open, as a learner would.
  const target = page.locator(three ? STAGE3D : `${SPRITE_2D}:not(.pc-mini *)`).locator('visible=true').first();
  if (!await target.isVisible().catch(() => false)) {
    const tap = page.locator('.pc-mini button').first();
    if (await tap.isVisible().catch(() => false)) await tap.click({ timeout: 5_000 }).catch(() => undefined);
  }
  await target.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined);
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
  await page.waitForTimeout(600);
}

const isGuess = (f: F) => f.player?.kind === 'choice';
const isCode = (f: F) => f.player?.kind === 'code' && !!f.player.blocks;
/** Goes to the first step the lesson map (or the stepper's dots) can open that matches; a solved one when `solved`. */
async function toStep(page: Page, want: (f: F) => boolean, solved = false): Promise<string | null> {
  const here = async () => { const f = await stageFacts(page).catch(() => null); return !!f && want(f) && (!solved || f.solved); };
  if (await here()) return 'here';
  const picks = page.locator(solved ? 'button.py-map-pick[data-done]' : 'button.py-map-pick, button.py-map-dot');
  if (!await picks.first().isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  const n = Math.min(await picks.count(), 24);
  for (let i = 0; i < n; i++) {
    const pick = picks.nth(i);
    if (!await pick.isVisible().catch(() => false)) continue;
    await pick.click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(900);
    if (await here()) return `pick ${i + 1}`;
  }
  return null;
}
/** Presses the toggle that is not pressed (or the one toggle), then waits for the camera. */
async function flip(page: Page) {
  const all = page.locator(`${TOGGLE}:visible`);
  const n = await all.count();
  if (!n) return false;
  await (n > 1 ? page.locator(`${TOGGLE}:visible:not([aria-pressed="true"])`).first() : all.first()).click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(TURN_MS);
  return true;
}
/** Check on the code in the editor (the starter code on a fresh step): '' once a verdict shows, else why not. */
async function pressCheck(page: Page) {
  const again = page.getByRole('button', { name: AGAIN });
  if (await again.count()) { await again.first().click({ timeout: 10_000 }).catch(() => undefined); await page.waitForTimeout(400); }
  const check = page.locator('.pc-run-row, .py-bar, .py-actions').getByRole('button', { name: CHECK }).first();
  if (!await check.isEnabled({ timeout: 5_000 }).catch(() => false)) return 'Check not enabled';
  await check.click({ timeout: 10_000 }).catch(() => undefined);
  return page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 20_000 }).then(() => '', () => 'no verdict after Check');
}
const frameTimes = (page: Page, ms = 3000) => page.evaluate(ms => new Promise<{ frames: number; p50: number; p95: number; max: number }>(done => {
  const d: number[] = []; let last = 0; const end = performance.now() + ms;
  const tick = (t: number) => {
    if (last) d.push(t - last);
    last = t;
    if (t < end) { requestAnimationFrame(tick); return; }
    d.sort((a, b) => a - b);
    const q = (p: number) => Math.round((d[Math.min(d.length - 1, Math.floor(p * d.length))] ?? 0) * 10) / 10;
    done({ frames: d.length, p50: q(0.5), p95: q(0.95), max: q(1) });
  };
  requestAnimationFrame(tick);
}), ms);

/** Reads one state, logs its row and takes its picture: id <locale>-<NN>-<state>-<width>. */
async function record(run: Run, state: State, extra: string[] = []) {
  const { page, info, locale } = run;
  const { width, height } = page.viewportSize()!;
  const f = await guard(stageFacts(page), 10_000, 'facts').catch(() => null);
  const found = [...extra, ...(f ? stageProblems(f, state) : ['could not read the stage'])];
  // The canvas as pixels: a blank one (no scene drawn, a lost context) is a tiny PNG.
  if (f?.canvas && state !== '2d' && state !== 'reduced') {
    const png = await page.locator(STAGE3D).first().screenshot({ timeout: 10_000 }).catch(() => null);
    if (png && png.length < BLANK_PNG_BYTES) found.push(`canvas looks blank (${png.length} B)`);
  }
  if (run.errors.length) found.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  const nn = String(ORDER[state]).padStart(2, '0');
  run.log({ gate: 'c0', locale, lesson: LESSON, state, size: `${width}x${height}`, ok: found.length === 0, problems: found, f });
  await guard(capture(page, info, { id: `${locale}-${nn}-${state}-${width}`, fullPage: false,
    title: `${nn} · HKICO Scratch lesson 1 · ${LABEL[state]} · ${width}x${height} · ${lang(locale)}`,
    check: `Expected: ${EXPECT[state]}. Result: ${found.length ? `PROBLEM ${found.join('; ')}` : 'as expected'}` }), 30_000, 'picture').catch(() => undefined);
  expect.soft(found, `${locale} ${state} ${width}`).toEqual([]);
  return f;
}

async function deck(context: BrowserContext, locale: Locale, info: TestInfo) {
  const run = await watched(context, info, locale);
  const { page } = run;
  await page.setViewportSize({ width: 1366, height: 768 });
  await signIn(page, locale, USER);
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    run.errors.length = 0;
    const bubbles: string[] = [];
    const opened = await open(page).then(() => '', msg);
    await stageReady(page, true);
    // 1. The guess step (step 1): the desert, the toggle, the bubble, the oasis hidden or a mirage.
    const guess = await toStep(page, isGuess);
    const g = await record(run, 'guess', [...(opened ? [`open: ${opened}`] : []), ...(guess ? [] : ['no guess step reached'])]);
    if (g?.bubble) bubbles.push(g.bubble);
    // 2. A block code step, in 3D and then bird's-eye.
    const code = await toStep(page, isCode);
    if (code) await codeStates(run, bubbles);
    else { run.log({ gate: 'c0', locale, state: 'code', size: `${width}x${height}`, ok: false, problems: ['no block code step reached'] }); expect.soft(code, `${locale} code step ${width}`).not.toBeNull(); }
    if (!bubbles.length) {
      run.log({ gate: 'c0', locale, state: 'bubble', size: `${width}x${height}`, ok: false, problems: [`no speech bubble in any state (${BUBBLE})`] });
      expect.soft(bubbles, `${locale} speech bubble ${width}`).not.toEqual([]);
    }
    // 5. The 2D fallback by address.
    const twoD = await open(page, '?scratch=2d').then(() => '', msg);
    await stageReady(page, false);
    const code2d = await toStep(page, isCode);
    await stageReady(page, false);
    await record(run, '2d', [...(twoD ? [`open: ${twoD}`] : []), ...(code2d ? [] : ['no block code step reached'])]);
  }
  // 6. prefers-reduced-motion: the 2D stage, and three.js never fetches the models.
  const reduced = await context.browser()!.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB', reducedMotion: 'reduce', storageState: await context.storageState() });
  const quiet = await watched(reduced, info, locale);
  for (const [width, height] of [[1366, 768], [390, 844]] as const) {
    await quiet.page.setViewportSize({ width, height });
    const opened = await open(quiet.page).then(() => '', msg);
    await stageReady(quiet.page, false);
    const code = await toStep(quiet.page, isCode);
    await stageReady(quiet.page, false);
    await record(quiet, 'reduced', [...(opened ? [`open: ${opened}`] : []), ...(code ? [] : ['no block code step reached']),
      ...(quiet.glbs.length ? [`GLBs loaded under reduced motion: ${quiet.glbs.map(g => g.url).join(', ')}`] : [])]);
  }
  await reduced.close();
  await page.close();
}

/** On a block code step: 3D, bird's-eye and back, then Check for a wrong stop, then a solved step for the found oasis. */
async function codeStates(run: Run, bubbles: string[]) {
  const { page, locale } = run;
  const { width, height } = page.viewportSize()!;
  await stageReady(page, true);
  const c = await record(run, 'code', glbProblems(run.glbs));
  if (c?.bubble) bubbles.push(c.bubble);
  const before = c?.view ?? null;
  const flipped = await flip(page);
  const after = (await stageFacts(page).catch(() => null))?.view ?? null;
  const t = await record(run, 'top', [...(flipped ? [] : ['no toggle to press']), ...(flipped && after === before ? [`view stayed "${after}" after the toggle`] : [])]);
  if (t?.bubble) bubbles.push(t.bubble);
  const back = flipped && await flip(page) && (await stageFacts(page).catch(() => null))?.view === before;
  // 3. Check on the starter code: a wrong stop (or, if this account's saved code passes, the pass itself).
  const checked = await pressCheck(page);
  await page.waitForTimeout(WALK_MS);
  const v = (await stageFacts(page).catch(() => null))?.verdict ?? null;
  const late = [...(flipped && !back ? ['the toggle did not bring the 3D view back'] : []), ...(checked ? [checked] : [])];
  if (v === 'right') { await record(run, 'found', [...late, 'wrong stop not reached: the code in the editor passes']); return; }
  const w = await record(run, 'wrong', late);
  if (w?.bubble) bubbles.push(w.bubble);
  // 4. A pass on the goal: type the goal from Nana's line into the block's number fields and Check, then put the starter
  // values back so the next locale and size still get a wrong stop. A step this account has solved is the fallback.
  if (await solveInPlace(run, c?.bubble ?? '')) return;
  if (await toStep(page, isCode, true)) { await stageReady(page, true); await page.waitForTimeout(WALK_MS); await record(run, 'found'); }
  else run.log({ gate: 'c0', locale, state: 'found', size: `${width}x${height}`, ok: null, unverified: `no solved block code step for ${USER}: found state not shown` });
}

// The step's blocks: "go to x: (100) y: (0)" then "change x by (-30)"; the number fields are Blockly number fields.
const NUMBER = (block: string) => `.block-editor-space g.${block} g.blocklyNumberField`;
const fieldText = async (page: Page, sel: string, i: number) => ((await page.locator(sel).nth(i).textContent().catch(() => '')) ?? '').trim();
/** Types `value` into the i-th field of `sel` (the field's own HTML input). A hint sheet a Not yet opened over the blocks is closed first. */
async function setField(page: Page, sel: string, i: number, value: string) {
  const close = page.locator('.pc-sheet').getByRole('button', { name: /^(Close|ปิด)/ }).first();
  if (await close.isVisible().catch(() => false)) { await close.click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(300); }
  await page.locator(sel).nth(i).click({ timeout: 5_000 }).catch(() => undefined);
  const input = page.locator('.blocklyHtmlInput').first();
  if (!await input.isVisible({ timeout: 3_000 }).catch(() => false)) return false;
  await input.fill(value);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  return true;
}
/** Makes the starter code end on the goal (from Nana's "Go to x: 50"): the change-x by goal minus the start, or the go-to itself. */
async function solveInPlace(run: Run, line: string) {
  const { page } = run;
  const m = line.match(/x:\s*(-?\d+)(?:,\s*y:\s*(-?\d+))?/);
  if (!m) return false;
  const [gx, gy] = [Number(m[1]), Number(m[2] ?? 0)];
  const again = page.getByRole('button', { name: AGAIN });
  if (await again.count()) { await again.first().click({ timeout: 10_000 }).catch(() => undefined); await page.waitForTimeout(400); }
  const goTo = NUMBER('sprite_go_to'), change = NUMBER('sprite_change_x');
  const x0 = Number(await fieldText(page, goTo, 0));
  const edits: [string, number, string][] = await page.locator(change).count()
    ? [[change, 0, String(gx - x0)]] : [[goTo, 0, String(gx)], [goTo, 1, String(gy)]];
  const was: [string, number, string][] = [];
  for (const [sel, i, value] of edits) {
    was.push([sel, i, await fieldText(page, sel, i)]);
    if (!await setField(page, sel, i, value)) return false;
  }
  const checked = await pressCheck(page);
  await page.waitForTimeout(WALK_MS);
  await record(run, 'found', [...(checked ? [checked] : []), ...(Number.isFinite(x0) ? [] : ['could not read the go-to x'])]);
  if (await again.count()) { await again.first().click({ timeout: 10_000 }).catch(() => undefined); await page.waitForTimeout(400); }
  for (const [sel, i, value] of was) await setField(page, sel, i, value);
  await pressCheck(page); // saves the starter code again, so the next size opens on a wrong stop
  await page.waitForTimeout(WALK_MS);
  return true;
}

/** Frame time at one size: idle, while the camera turns to bird's-eye and back, and while Pong walks after Check. */
async function frames(run: Run, width: number, height: number) {
  const { page } = run;
  await page.setViewportSize({ width, height });
  const opened = await open(page).then(() => '', msg);
  const code = await toStep(page, isCode);
  await stageReady(page, true);
  const problems = [...(opened ? [`open: ${opened}`] : []), ...(code ? [] : ['no block code step reached'])];
  if (!await page.locator(STAGE3D).first().isVisible().catch(() => false)) problems.push(`no 3D stage canvas (${STAGE3D})`);
  const idle = await frameTimes(page);
  // Sampling starts at the click, so the camera's move and Pong's walk fall inside the 3 s.
  type Sample = Awaited<ReturnType<typeof frameTimes>>;
  let turning: Sample | null = null, walking: Sample | null = null;
  const turnClick = page.locator(`${TOGGLE}:visible:not([aria-pressed="true"])`).first();
  if (await turnClick.isVisible().catch(() => false)) {
    await turnClick.click({ timeout: 5_000 }).catch(() => undefined);
    turning = await frameTimes(page);
    await flip(page);
  } else problems.push('no toggle: turn not sampled');
  // The deck test's Check may have left a verdict on this step (Answer again first, as in pressCheck).
  const again = page.getByRole('button', { name: AGAIN });
  if (await again.count()) { await again.first().click({ timeout: 10_000 }).catch(() => undefined); await page.waitForTimeout(400); }
  const check = page.locator('.pc-run-row, .py-bar, .py-actions').getByRole('button', { name: CHECK }).first();
  if (await check.isEnabled({ timeout: 5_000 }).catch(() => false)) {
    await check.click({ timeout: 10_000 }).catch(() => undefined);
    walking = await frameTimes(page);
  } else problems.push('Check not enabled: walk not sampled');
  const say = (name: string, s: { p50: number; p95: number; frames: number } | null) => (s ? `${name} p50 ${s.p50} / p95 ${s.p95} ms (${s.frames} frames)` : `${name} not sampled`);
  const summary = [say('idle', idle), say('turn', turning), say('walk', walking)].join('; ');
  if (run.errors.length) problems.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  run.log({ gate: 'c0', locale: run.locale, lesson: LESSON, state: 'frames', size: `${width}x${height}`, ok: problems.length === 0, problems, idle, turning, walking });
  await guard(capture(page, run.info, { id: `${run.locale}-08-frames-${width}`, fullPage: false, title: `08 · HKICO Scratch lesson 1 · frame time · ${width}x${height} · ${lang(run.locale)}`,
    check: `Expected: smooth frames on the 3D stage (rAF over 3 s; headless GL is software, so read the numbers against the older build, not as absolutes). Measured: ${summary}. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'measured'}` }), 30_000, 'picture').catch(() => undefined);
  expect.soft(problems, `frames ${width}`).toEqual([]);
}

/** Five in-app lesson round trips: the stage must leave one canvas and under 8 MB of JS heap behind (after forced GC). */
async function memory(run: Run, context: BrowserContext) {
  const { page } = run;
  await page.setViewportSize({ width: 1366, height: 768 });
  const lessonPath = `/learn/lesson/${LESSON}`;
  const problems: string[] = [];
  const opened = await open(page).then(() => '', msg);
  if (opened) problems.push(`open: ${opened}`);
  await toStep(page, isCode);
  await stageReady(page, true);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    return metrics.find(m => m.name === 'JSHeapUsedSize')?.value ?? null;
  };
  const count = () => page.evaluate(s => ({ all: document.querySelectorAll('canvas').length, stage: document.querySelectorAll(s).length }), STAGE3D);
  // The app's own link when one is on screen, else a router-style history push (react-router listens to popstate).
  const go = async (path: string) => {
    const link = page.locator(`a[href$="${path}"]:visible`).first();
    if (await link.count()) { await link.click({ timeout: 5_000 }); return 'link'; }
    await page.evaluate(p => { history.pushState({ usr: null, key: 'c0gate', idx: ((history.state as { idx?: number } | null)?.idx ?? 0) + 1 }, '', p); dispatchEvent(new PopStateEvent('popstate', { state: history.state })); }, path);
    return 'history';
  };
  await page.evaluate(() => { (window as unknown as { __c0gate?: number }).__c0gate = 1; });
  const start = { heap: await heap(), canvases: await count() };
  const trips: object[] = [];
  for (let i = 1; i <= ROUND_TRIPS; i++) {
    const out = await go('/learn').catch(e => `failed: ${msg(e)}`);
    await page.waitForURL(u => u.pathname === '/learn', { timeout: 10_000 }).catch(() => problems.push(`trip ${i}: not on /learn`));
    await expect(page.locator(STAGE3D_HOST)).toHaveCount(0, { timeout: 10_000 }).catch(() => problems.push(`trip ${i}: the stage stayed mounted on /learn`));
    await guard(settle(page), 20_000, 'settle').catch(() => undefined);
    const back = await go(lessonPath).catch(e => `failed: ${msg(e)}`);
    await page.waitForURL(u => u.pathname === lessonPath, { timeout: 10_000 }).catch(() => problems.push(`trip ${i}: not back on the lesson`));
    await stageReady(page, true);
    trips.push({ i, out, back, canvases: await count() });
  }
  await page.waitForTimeout(1500);
  const end = { heap: await heap(), canvases: await count() };
  const reloaded = await page.evaluate(() => !(window as unknown as { __c0gate?: number }).__c0gate);
  await cdp.detach().catch(() => undefined);
  const growth = start.heap !== null && end.heap !== null ? end.heap - start.heap : null;
  if (reloaded) problems.push('a full page load happened during the trips: the heap test did not test in-app trips');
  if (growth === null) problems.push('JSHeapUsedSize not read');
  else if (growth >= HEAP_GROWTH_MAX) problems.push(`JS heap grew ${(growth / 1048576).toFixed(1)} MB over ${ROUND_TRIPS} trips (limit 8 MB)`);
  if (end.canvases.stage !== 1) problems.push(`${end.canvases.stage} stage canvases after the trips`);
  if (end.canvases.all > start.canvases.all) problems.push(`canvases ${start.canvases.all} -> ${end.canvases.all}`);
  if (run.errors.length) problems.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  const mb = (n: number | null) => (n === null ? '?' : `${(n / 1048576).toFixed(1)} MB`);
  run.log({ gate: 'c0', locale: run.locale, lesson: LESSON, state: 'memory', size: '1366x768', ok: problems.length === 0, problems, start, end, growth, reloaded, trips });
  await guard(capture(page, run.info, { id: `${run.locale}-09-memory-1366`, fullPage: false, title: `09 · HKICO Scratch lesson 1 · after ${ROUND_TRIPS} round trips · 1366x768 · ${lang(run.locale)}`,
    check: `Expected: after ${ROUND_TRIPS} lesson -> /learn -> lesson trips in the app, one stage canvas and under 8 MB JS heap growth after forced GC. Measured: heap ${mb(start.heap)} -> ${mb(end.heap)}, canvases ${start.canvases.all} -> ${end.canvases.all} (stage ${end.canvases.stage}). Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'as expected'}` }), 30_000, 'picture').catch(() => undefined);
  expect.soft(problems, 'memory').toEqual([]);
}

for (const locale of ['en', 'th'] as const) {
  test(`C0 gate: desert stage, both views and the 2D fallback, four sizes, ${locale}`, async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(30 * 60_000);
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    await deck(context, locale, info);
    await context.close();
  });
}

test('C0 gate: frame time and memory (English)', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
  test.skip(browser.browserType().name() !== 'chromium', 'CDP heap metrics are Chromium only');
  test.setTimeout(20 * 60_000);
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: 'en-GB' });
  const run = await watched(context, info, 'en');
  await run.page.setViewportSize({ width: 1366, height: 768 });
  await signIn(run.page, 'en', USER);
  for (const [width, height] of [[1366, 768], [390, 844]] as const) await guard(frames(run, width, height), 120_000, 'frame time').catch(e => run.log({ gate: 'c0', state: 'frames', size: `${width}x${height}`, skipped: msg(e) }));
  // A fresh page (same sign-in): a frame-time run that timed out keeps driving its own page, never the heap test's.
  await run.page.close().catch(() => undefined);
  const heapRun = await watched(context, info, 'en');
  await guard(memory(heapRun, context), 600_000, 'memory test').catch(e => { run.log({ gate: 'c0', state: 'memory', skipped: msg(e) }); expect.soft(msg(e), 'memory test').toBe(''); });
  await context.close();
});
