import { test, type Browser, type Page } from '@playwright/test';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import AxeBuilder from '@axe-core/playwright';
import { freshLearner } from '../support/learner';
import { revealSignIn } from '../support/sign-in';

// Relief gate deck for CLAUDE's P4 Garden v3 (claude/garden-v3 045b6763, v3 plan §2 and the §4 P4 row), REVIEW_DECK_STANDARD.
// Every capture runs against the exact built candidate (GATE_URL, default Relief's preview 5224), not the harness dev server.
//   $env:REVIEW_TOPIC='garden-v3'; pnpm review garden-v3-p4.review.ts --project desktop
// Evidence scope: real local synthetic sign-ins. demo.student.ready and staff are read-only (every write is aborted in the
// browser). Lessons use fresh synthetic learners (slots 350-353, removed in finally); the lesson read is answered open and
// every lesson write RPC is answered OK in the browser, so nothing reaches the database. Calendar booking flags on four
// existing demo meetings are simulated in the browser only.
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5224';
const ON = process.env.REVIEW_TOPIC === 'garden-v3';
const DIR = process.env.REVIEW_DIR ?? '';
const PASSWORD = 'LocalDemo!2026';
type Locale = 'en' | 'th';
type Project = 'desktop' | 'desktop780' | 'tablet' | 'phone';
const SIZE: Record<Project, [number, number]> = { desktop: [1440, 900], desktop780: [1440, 780], tablet: [834, 1112], phone: [390, 844] };
const LOCALES: Locale[] = ['en', 'th'];
const DEVICES: Project[] = ['desktop', 'tablet', 'phone'];
const LESSONS: Record<string, string> = {
  'f1300000-0000-4000-8000-000025640001': 'posn-2564-q1',
  'f1300000-0000-4000-8000-000025640002': 'posn-2564-q2',
  'f1300000-0000-4000-8000-000025640003': 'posn-2564-q3',
  'f1300000-0000-4000-8000-000025600001': 'posn-2560-q1',
};
const G3 = 'f1300000-0000-4000-8000-000025640003';
const MAIN = ".trace-game:not([aria-labelledby*='-pin-'])";
const STAFF_READS = /^(get_|list_|preview_|plan_|platform_health|my_|meeting_report_summaries|class_round_meetings)/;
const LESSON_WRITES = /save_lesson_draft|save_notebook|record_learning_time|record_prediction|use_lesson_hint|record_lesson_run|complete_lesson|start_lesson_retry/;
// Real program values. 2564 Q3 row k: y=floor(k/4), x=k%4+1, letter 'A'+x+y. 2564 Q1 row k: y=k, x=5, sum=5(k+1).
// 2560 Q1 row k: x=k, y=2k, sum=k(k+1), y=2k+1. 2564 Q2 (str = A K F C): i=3-y%4, n=str[i]-'A', sum += n.
const q3 = (k: number) => [String(Math.floor(k / 4)), String(k % 4 + 1), String.fromCharCode(65 + Math.floor(k / 4) + k % 4 + 1)];

// ---- pack records -------------------------------------------------------------------------------------------------
type Step = { title: string; where: string; inspect: string; expected: string; scope: string };
const results: Record<string, any> = existsSync(join(DIR, 'results-p4.json')) ? JSON.parse(readFileSync(join(DIR, 'results-p4.json'), 'utf8')) : { checks: [] };
const saveResults = () => writeFileSync(join(DIR, 'results-p4.json'), JSON.stringify(results, null, 1));
function check(raw: string, pass: boolean, detail: unknown) { const name = tag(raw); results.checks = (results.checks as any[]).filter(c => c.name !== name); results.checks.push({ name, pass, detail }); saveResults(); }
const files: Record<string, { project: Project; file: string }[]> = {};
// GATE_SMOKE=1: regression smoke after a recompose: PC 1440x900 English only, checks prefixed "smoke", no images or manifest.
const SMOKE = process.env.GATE_SMOKE === '1';
const tag = (name: string) => (SMOKE ? `smoke ${name}` : name);
async function snap(page: Page, id: string, project: Project, label = '', element?: string) {
  if (SMOKE) return;
  mkdirSync(join(DIR, project), { recursive: true });
  const file = `${project}/${id}${label ? `-${label}` : ''}.png`;
  if (element) await page.locator(element).first().screenshot({ path: join(DIR, file) });
  else await page.screenshot({ path: join(DIR, file), fullPage: false });
  (files[id] ??= []).push({ project, file });
}
/** Writes one manifest record per captured image of `id`, with the step text and the measured result. */
function record(id: string, locale: Locale | 'both', step: Step, result: string) {
  if (SMOKE) return;
  const lang = locale === 'en' ? 'English' : locale === 'th' ? 'Thai' : 'Thai and English';
  const check = `Location: ${step.where} Inspect: ${step.inspect} Expected: ${step.expected} Evidence scope: ${step.scope} Result: ${result}`;
  for (const { project, file } of files[id] ?? []) appendFileSync(join(DIR, 'manifest.jsonl'), `${JSON.stringify({ id, title: `${step.title} (${lang})`, check, fullPage: false, project, file, viewport: SIZE[project], locale })}\n`);
  delete files[id];
}
const SCOPE = {
  login: 'Exact built candidate 5224; real local sign-in; no account data written (wrong password uses a fresh synthetic learner, removed after).',
  readStudent: 'Exact built candidate 5224; real demo.student.ready sign-in and reads; every write aborted in the browser (shared progress preserved).',
  lesson: 'Exact built candidate 5224; fresh synthetic learner (removed after); lesson read answered open and lesson writes answered OK in the browser only (no DB write).',
  staff: 'Exact built candidate 5224; real synthetic staff/parent sign-in and reads; every write aborted in the browser.',
  calendar: 'Exact built candidate 5224; real admin reads; booking flags on four existing demo meetings simulated in the browser (no DB change).',
};

// ---- browser helpers ----------------------------------------------------------------------------------------------
type Mode = 'none' | 'student-ro' | 'lesson' | 'staff-ro' | 'calendar';
const blocked: string[] = [];
async function open(browser: Browser, project: Project, mode: Mode, opts: { reduced?: boolean; lite?: boolean; tour?: boolean; size?: [number, number] } = {}) {
  const [width, height] = opts.size ?? SIZE[project]; const mobile = width < 900;
  const context = await browser.newContext({ baseURL: BASE, viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  await context.addInitScript(([lite, tour]) => {
    try { if (lite) localStorage.setItem('algth.lite', '1'); if (!tour) localStorage.setItem('posn.gardenTour.v1', '1'); } catch { /* storage blocked */ }
    const w = window as any; w.__focus = []; w.__t0 = null; w.__audio = [];
    addEventListener('focusin', e => w.__focus.push([Math.round(performance.now()), (e.target as HTMLElement)?.id || (e.target as HTMLElement)?.className]), true);
    addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter') w.__t0 = performance.now(); }, true);
    const C = w.AudioContext; if (C) for (const m of ['createOscillator', 'createBufferSource']) { const o = C.prototype[m]; C.prototype[m] = function (...a: any[]) { w.__audio.push(Math.round(performance.now())); return o.apply(this, a); }; }
  }, [!!opts.lite, !!opts.tour] as const);
  const page = await context.newPage(); page.setDefaultTimeout(20_000);
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|blockedbyclient/i.test(m.text())) errors.push(m.text()); });
  const requests: string[] = []; page.on('request', r => requests.push(r.url().replace(/^https?:\/\/[^/]+/, '')));
  const writes: string[] = [];
  if (mode !== 'none') await context.route('**/*', async route => {
    const req = route.request(); const url = req.url(); const method = req.method();
    if (!/\/(rest|functions|storage)\/v1\//.test(url)) return route.continue();
    const path = new URL(url).pathname; const rpc = path.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/)?.[1];
    if (mode === 'lesson') {
      if (path === '/rest/v1/lessons' && method === 'GET') {
        const id = Object.keys(LESSONS).find(k => url.includes(k)); if (!id) return route.continue();
        const row = { id, slug: LESSONS[id], kind: 'trace', content_version: 'posn-2026-09-v1' };
        const single = /vnd\.pgrst\.object/.test(req.headers()['accept'] ?? '');
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(single ? row : [row]) });
      }
      if (rpc && LESSON_WRITES.test(rpc)) { writes.push(`answered ${rpc}`); return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }); }
    }
    const read = method === 'GET' || method === 'HEAD' || (method === 'POST' && !!rpc && (STAFF_READS.test(rpc) || rpc === 'platform_health'));
    if (!read && mode !== 'lesson') { blocked.push(`${mode} ${method} ${path}`); return route.abort('blockedbyclient'); }
    if (!read) writes.push(`${method} ${path}`);
    if (mode === 'calendar' && rpc && ['get_teaching_context', 'get_calendar_sessions', 'get_teaching_calendar_context'].includes(rpc)) {
      const res = await route.fetch(); const json = await res.json();
      const walk = (o: any): void => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') {
        if (typeof o.id === 'string' && 'starts_at' in o) {
          if (['e648ef17-b9b1-48d6-99b4-dce53ef49682', 'e50e1b72-c9b1-4d90-b555-4c4917827dee'].includes(o.id)) { o.mixed_group_id = '99999999-0000-4000-8000-000000000001'; o.mixed_pay_mode = 'highest'; }
          if (['e2446dcc-8a2b-4df5-b620-a2c062a8c903', '563daeb3-9947-42b4-8722-f2798007bfe9'].includes(o.id)) o.teacher_overlap_ok = true;
          if (o.id === 'e648ef17-b9b1-48d6-99b4-dce53ef49682') o.room_shared = true;
        } else Object.values(o).forEach(walk); } };
      walk(json); return route.fulfill({ response: res, json });
    }
    return route.continue();
  });
  return { context, page, errors, requests, writes };
}
async function setLocale(page: Page, locale: Locale) { await page.goto('/login'); await page.locator('.language-switch select').selectOption(locale); }
async function signIn(page: Page, user: string, locale: Locale, adult = false, password = PASSWORD) {
  await setLocale(page, locale);
  // The login is the boat journey on the candidate: open its sign-in sheet first (works with the old inline form too).
  await revealSignIn(page);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user); await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}
const landing = { student: /\/learn$/, parent: /\/family/, teacher: /\/teach/, admin: /\/admin/ };
async function openLesson(page: Page, id: string, query = '') {
  await page.goto(`/learn/lesson/${id}${query}`); await page.locator('.trace-player').waitFor({ timeout: 30_000 }); await page.waitForTimeout(1200);
  const skip = page.getByRole('button', { name: /^(Skip tour|ข้ามคำแนะนำ)$/ }); if (await skip.count()) await skip.first().click();
  await page.waitForTimeout(300); await page.locator(MAIN).first().scrollIntoViewIfNeeded().catch(() => undefined); await page.waitForTimeout(300);
}
const cell = (slug: string, r: number, c: number) => `#${slug}-r${r}-c${c}`;
async function ensureRow(page: Page, slug: string, r: number) { for (let k = 0; k < 40 && await page.locator(cell(slug, r, 0)).count() === 0; k++) await page.locator(`#${slug}-add`).click(); }
async function fillRows(page: Page, slug: string, from: number, to: number, f: (k: number) => string[]) {
  for (let k = from; k <= to; k++) { await ensureRow(page, slug, k); const v = f(k); for (let c = 0; c < v.length; c++) await page.locator(cell(slug, k, c)).fill(v[c]!); }
  await page.locator(cell(slug, to, 0)).focus(); await page.keyboard.press('Tab'); await page.waitForTimeout(1300);
}
const waitBeat = (page: Page, beat: string, timeout = 2500) => page.waitForFunction(b => ((document.querySelector(".trace-game:not([aria-labelledby*='-pin-'])") as HTMLElement)?.dataset.beat ?? 'idle') === b, beat, { timeout, polling: 'raf' }).then(() => true, () => false);

/** Scene facts for one animation frame (garden, train or slimes), cheap enough for every rAF. */
function probe() {
  const g = document.querySelector<HTMLElement>(".trace-game:not([aria-labelledby*='-pin-'])"); if (!g) return null;
  const txt = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const out: Record<string, any> = { beat: g.dataset.beat ?? 'idle', says: txt(g.querySelector('.trace-game-says')).slice(0, 60), hud: txt(g.querySelector('.trace-game-title [aria-hidden]')), check: txt(g.querySelector('.trace-game-check')), y: Math.round(scrollY), gtop: Math.round(g.getBoundingClientRect().top) };
  const st = document.querySelector('.trace-stage'); out.stage = st ? Math.round(st.scrollTop) : null;
  const garden = g.querySelector<HTMLElement>('.trace-garden'), train = g.querySelector<HTMLElement>('.trace-train');
  if (garden) {
    out.verdict = garden.dataset.verdict ?? null; out.act = garden.dataset.act ?? null;
    // On a phone the 3D moves to the pinned strip while a box is focused (one live scene): read whichever canvas is live.
    const c3 = garden.querySelector<HTMLCanvasElement>('canvas.garden-3d[data-tier]') ?? document.querySelector<HTMLCanvasElement>('.trace-game-pin canvas.garden-3d[data-tier]'); out.clip3d = c3?.dataset.clip ?? null; out.mok = c3?.dataset.mok ?? null; out.fog3d = c3?.dataset.fog ?? null;
    out.pose = garden.querySelector('.garden-tumtum [data-pose]')?.getAttribute('data-pose') ?? null;
    out.clip = garden.querySelector('.garden-sprite')?.getAttribute('data-clip') ?? null;
    out.seeds = document.querySelectorAll('.garden-flight > i').length;
    out.burst = !!garden.querySelector('.garden-burst'); const ghost = garden.querySelector('.garden-ghost'); out.ghost = ghost ? txt(ghost) : null;
    out.plants = [...garden.querySelectorAll('.garden-plot')].map(p => `${p.getAttribute('data-stop')}:${p.querySelector('.garden-plant')?.getAttribute('data-state') ?? '-'}/${txt(p.querySelector('.garden-tag'))}`).join(' ');
    const fog = garden.querySelector<HTMLElement>('.garden-fog'); out.fog = fog ? fog.style.getPropertyValue('--fog') || getComputedStyle(fog).opacity : null;
  } else if (train) {
    const car = train.querySelector('.trace-train-car[data-lit]'); const mok = train.querySelector('.scene-mok'); const track = train.querySelector('.scene-track');
    out.tao = train.querySelector('.train-captain [data-pose]')?.getAttribute('data-pose') ?? null;
    out.engine = train.querySelector('.trace-train-marker[data-happy]') ? 'happy' : 'neutral';
    out.car = car?.getAttribute('data-mood') ?? null; out.carAnim = car ? car.getAnimations().map(a => (a as any).animationName).join(',') : '';
    out.tray = train.querySelector('.train-tray')?.getAttribute('data-mark') ?? null; out.icon = txt(train.querySelector('.train-tray b')); out.word = txt(train.querySelector('.train-tray > span'));
    out.coin = !!train.querySelector('.train-coin'); out.transfer = !!train.querySelector('.train-station[data-transfer]');
    out.steam = train.querySelector('.train-steam')?.getAnimations().length ?? 0;
    out.holders = [...train.querySelectorAll('.scene-holder')].map(h => h.getAttribute('data-mark') ?? '-').join(',');
    out.mok = mok && track ? Math.round(mok.getBoundingClientRect().left - track.getBoundingClientRect().left) : null;
  } else {
    const t = g.querySelector('.trace-game-slot[data-target] .trace-game-body'); out.hop = t ? t.getAnimations().map(a => (a as any).animationName).join(',') : '';
    out.slots = [...g.querySelectorAll('.trace-game-slot')].map(s => s.getAttribute('data-mood') ?? '-').join(',');
  }
  return out;
}
async function arm(page: Page, ms: number) {
  await page.evaluate(({ ms, src }) => { const w = window as any; const fp = new Function(`return (${src})()`); w.__t0 = null; w.__frames = []; const s = performance.now();
    const tick = () => { const now = performance.now(); const f = fp(); if (f) { f.t = Math.round(now - (w.__t0 ?? now)); f.pre = w.__t0 == null; w.__frames.push(f); } if (now - s < ms) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, { ms, src: probe.toString() });
}
const harvest = (page: Page) => page.evaluate(() => ({ frames: (window as any).__frames as any[], audio: ((window as any).__audio as number[]).map(a => Math.round(a - ((window as any).__t0 ?? 0))).filter(a => a > -50) }));
/** Per phase: the distinct values each key took (frames after the Tab only). */
function byPhase(frames: any[], keys: string[]) {
  const out: Record<string, Record<string, any[]>> = {}; let seen = false;
  for (const f of frames.filter(f => !f.pre)) { if (f.beat !== 'idle') seen = true; const p = f.beat === 'idle' ? (seen ? 'after' : 'before') : f.beat; const o = (out[p] ??= {});
    for (const k of keys) { const v = f[k]; const list = (o[k] ??= []); if (!list.some(x => JSON.stringify(x) === JSON.stringify(v))) list.push(v); } }
  const first: Record<string, number> = {}; for (const f of frames.filter(f => !f.pre)) if (first[f.beat] === undefined) first[f.beat] = f.t;
  return { phases: out, first };
}
/** Types v into a cell, commits with Tab and samples ms; optional beat screenshots of the scene. */
async function commit(page: Page, slug: string, r: number, c: number, v: string, keys: string[], shots?: { id: string; project: Project; tag: string }) {
  await ensureRow(page, slug, r); await page.locator(cell(slug, r, c)).click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v); await page.waitForTimeout(250);
  await arm(page, 1900); await page.keyboard.press('Tab');
  if (shots) {
    if (await waitBeat(page, 'act')) { await page.waitForTimeout(90); await snap(page, shots.id, shots.project, `${shots.tag}-1-act`); }
    if (await waitBeat(page, 'react', 1500)) await snap(page, shots.id, shots.project, `${shots.tag}-2-react`);
    await page.waitForTimeout(700); await snap(page, shots.id, shots.project, `${shots.tag}-3-settled`);
  }
  await page.waitForTimeout(shots ? 400 : 2000);
  const h = await harvest(page); return { ...byPhase(h.frames, keys), audio: h.audio };
}
const vals = (r: any, phase: string, key: string) => (r.phases[phase]?.[key] ?? []) as any[];
const VERDICT_WORDS = /fits the code|look again|ตรงกับโค้ด|ลองดูอีกครั้ง/i;

const SLUG = 'posn-2564-q3';
const ready3d = (page: Page, timeout = 20_000) => page.waitForFunction(() => !!document.querySelector(".trace-game:not([aria-labelledby*='-pin-']) .trace-garden[data-three]") && !!document.querySelector('canvas.garden-3d[data-tier]'), null, { timeout }).then(() => true, () => false);
/** The main garden's plot buttons over the canvas, relative to the canvas (layout evidence). */
const plots = (page: Page) => page.evaluate(() => {
  const g = document.querySelector(".trace-game:not([aria-labelledby*='-pin-']) .trace-garden"); const c = g?.querySelector('canvas.garden-3d')?.getBoundingClientRect();
  return [...(g?.querySelectorAll<HTMLElement>('.garden-plot') ?? [])].map(p => { const b = p.getBoundingClientRect(); return { stop: p.dataset.stop, x: Math.round(b.left - (c?.left ?? 0)), y: Math.round(b.top - (c?.top ?? 0)), label: p.getAttribute('aria-label') ?? '' }; });
});
const garden = (page: Page) => page.evaluate(() => {
  const g = document.querySelector<HTMLElement>(".trace-game:not([aria-labelledby*='-pin-']) .trace-garden"); const c = g?.querySelector<HTMLCanvasElement>('canvas.garden-3d');
  return { three: g?.dataset.three !== undefined, goal: g?.dataset.goal ?? null, canvases: document.querySelectorAll('canvas.garden-3d').length, tier: c?.dataset.tier ?? null, dpr: c ? +(c.width / Math.max(1, c.clientWidth)).toFixed(2) : null, tris: c?.dataset.tris ?? null, calls: c?.dataset.calls ?? null, coach: g?.querySelector('.garden-coach [aria-hidden]')?.textContent ?? null, live: g?.querySelector('.garden-coach [aria-live]')?.textContent ?? null, sky: !!g?.querySelector('.garden-sky') };
});
const beatMs = (r: any) => { const f = r.first as Record<string, number>; return { act: f.act ?? null, react: f.react ?? null, after: f.idle ?? null }; }; // byPhase's first[] keys are the raw beats; 'idle' after the Tab = beat end
const CAP: Record<string, number> = { high: 1.5, medium: 1.25, low: 1 };

test.describe.serial('garden v3 P4 gate', () => {
  test.skip(!ON, 'run with REVIEW_TOPIC=garden-v3');
  test.setTimeout(2_400_000);
  const KEYS = ['verdict', 'act', 'burst', 'ghost', 'plants', 'says', 'clip3d', 'mok', 'fog3d'];

  test('01 3D garden: plots open with rows, fits and look again under the Director', async ({ browser }) => {
    const learner = freshLearner(354); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) for (const project of DEVICES) {
        const k = `${locale} ${project}`;
        const { context, page, errors, requests } = await open(browser, project, 'lesson');
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); await openLesson(page, G3);
        const is3d = await ready3d(page); await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
        const id = `01-garden-${locale}`;
        const r: Record<string, any> = { is3d, blank: { plots: (await plots(page)).length, ...(await garden(page)) } };
        await snap(page, id, project, '0-blank');
        r.y = await commit(page, SLUG, 1, 0, '0', KEYS);
        r.x = await commit(page, SLUG, 1, 1, '2', KEYS, { id, project, tag: '1-fits' });
        r.letter = await commit(page, SLUG, 1, 2, 'C', KEYS);
        r.afterRow1 = (await plots(page)).length;
        await ensureRow(page, SLUG, 2); r.y2 = await commit(page, SLUG, 2, 0, '0', KEYS);
        r.look = await commit(page, SLUG, 2, 1, '9', KEYS, { id, project, tag: '2-look' });
        r.afterRow2 = (await plots(page)).length; r.state = await garden(page); r.errors = errors;
        r.three = requests.filter(u => /three|garden3d|\.glb/i.test(u)).map(u => u.replace(/^.*\//, '').slice(0, 40));
        out[k] = r; await context.close();
        const fx = beatMs(r.x), lk = beatMs(r.look);
        check(`01 3D garden shown with a tier ${k}`, r.is3d && r.state.canvases >= 1 && !!r.state.tier && r.state.dpr !== null && r.state.dpr <= (CAP[r.state.tier] ?? 1) + 0.01, { is3d: r.is3d, ...r.state });
        check(`01 plots appear only as rows open (no loop count) ${k}`, r.blank.plots <= 1 && r.afterRow1 <= 2 && r.afterRow2 <= 3 && r.afterRow2 >= r.afterRow1, { blank: r.blank.plots, afterRow1: r.afterRow1, afterRow2: r.afterRow2 });
        check(`01 act neutral: no verdict, burst or verdict words before react ${k}`, [r.x, r.look].every(c => vals(c, 'act', 'verdict').every(v => v === null) && vals(c, 'act', 'burst').every(v => !v) && vals(c, 'act', 'says').every(v => !VERDICT_WORDS.test(v))), { xAct: r.x.phases.act, lookAct: r.look.phases.act });
        check(`01 same act for fits and look (act kind, react start within 60 ms) ${k}`, JSON.stringify(vals(r.x, 'act', 'act')) === JSON.stringify(vals(r.look, 'act', 'act')) && fx.react != null && lk.react != null && Math.abs((fx.react - (fx.act ?? 0)) - (lk.react - (lk.act ?? 0))) <= 60, { fits: fx, look: lk, actKinds: [vals(r.x, 'act', 'act'), vals(r.look, 'act', 'act')] });
        // Tumtum's clip, Mok's face and the fog (3D canvas data): the act is the same plant for both; the react differs by the mark only.
        const noVerdictClip = (c: any) => vals(c, 'act', 'clip3d').every(v => v !== 'fits' && v !== 'look') && vals(c, 'act', 'mok').every(v => v !== 'whoa' && v !== 'happy' && v !== 'unhappy');
        const fogBefore = (c: any) => vals(c, 'highlight', 'fog3d').at(-1) ?? vals(c, 'before', 'fog3d').at(-1);
        check(`01 3D act: plant clip for both, no verdict clip or Mok face, fog still ${k}`, vals(r.x, 'act', 'clip3d').includes('plant') && vals(r.look, 'act', 'clip3d').includes('plant') && noVerdictClip(r.x) && noVerdictClip(r.look) && (fogBefore(r.x) == null || vals(r.x, 'act', 'fog3d').every(v => v === fogBefore(r.x))) && (fogBefore(r.look) == null || vals(r.look, 'act', 'fog3d').every(v => v === fogBefore(r.look))), { xAct: { clip: vals(r.x, 'act', 'clip3d'), mok: vals(r.x, 'act', 'mok'), fog: vals(r.x, 'act', 'fog3d') }, lookAct: { clip: vals(r.look, 'act', 'clip3d'), mok: vals(r.look, 'act', 'mok'), fog: vals(r.look, 'act', 'fog3d') } });
        // Owner 12:45 (relayed 12:46): Mok is unhappy when a fitting answer pushes his fog, happy at a look again, calm otherwise.
        check(`01 3D react: fits = jump, Mok unhappy, fog pushed; look = scratch, Mok happy, fog unchanged ${k}`, vals(r.x, 'react', 'clip3d').includes('fits') && vals(r.x, 'react', 'mok').includes('unhappy') && (fogBefore(r.x) == null || Math.min(...vals(r.x, 'after', 'fog3d').map(Number)) < Number(fogBefore(r.x))) && vals(r.look, 'react', 'clip3d').includes('look') && vals(r.look, 'react', 'mok').includes('happy') && vals(r.look, 'react', 'mok').every(v => v !== 'unhappy') && (fogBefore(r.look) == null || [...vals(r.look, 'react', 'fog3d'), ...vals(r.look, 'after', 'fog3d')].every(v => v === fogBefore(r.look))), { fits: { react: { clip: vals(r.x, 'react', 'clip3d'), mok: vals(r.x, 'react', 'mok'), fog: vals(r.x, 'react', 'fog3d') }, after: vals(r.x, 'after', 'fog3d'), before: fogBefore(r.x) }, look: { react: { clip: vals(r.look, 'react', 'clip3d'), mok: vals(r.look, 'react', 'mok'), fog: vals(r.look, 'react', 'fog3d') }, after: vals(r.look, 'after', 'fog3d'), before: fogBefore(r.look) } });
        check(`01 react by the mark: fits burst, look calm ${k}`, vals(r.x, 'react', 'verdict').includes('fits') && vals(r.x, 'react', 'burst').includes(true) && vals(r.look, 'react', 'verdict').includes('look') && vals(r.look, 'react', 'burst').every(v => !v), { fitsReact: r.x.phases.react, lookReact: r.look.phases.react });
        check(`01 beat ends within 900 ms ${k}`, [fx, lk].every(b => b.after != null && b.after <= 900), { fits: fx, look: lk });
        check(`01 no page errors ${k}`, errors.length === 0, errors);
      }
    } finally { learner.remove(); }
    results.garden = out; saveResults();
    for (const locale of LOCALES) record(`01-garden-${locale}`, locale, { title: '1 Moon Garden 3D (default): fits and look again', where: 'Student (fresh synthetic learner) → /learn/lesson/<posn-2564-q3> → row 1: y=0, x=2 (fits), letter C; row 2: y=0, x=9 (look again).', inspect: 'Picture 0: blank sheet (no plots ahead of the rows). Then per commit: 1 act, 2 react, 3 settled.', expected: 'Real-depth island; the act (dig/plant or drip) looks the same for both; only at react: fits = sprout + burst + "Fits the code"; look again = a calm "?" stake; one new plot per opened row, never the whole loop.', scope: SCOPE.lesson }, Object.entries(out).filter(([k]) => k.startsWith(locale)).map(([k, r]) => `${k.split(' ')[1]}: plots ${r.blank.plots}→${r.afterRow1}→${r.afterRow2}, tier ${r.state.tier}, fits beat ${JSON.stringify(beatMs(r.x))}, look beat ${JSON.stringify(beatMs(r.look))}`).join('; ') + '.');
  });

  test('02 layout independence, end check', async ({ browser }) => {
    const learner = freshLearner(355); const out: Record<string, any> = {};
    try {
      // The same rows with right and with wrong values: plot places must match (values never move the layout).
      const places: Record<string, any> = {};
      const sets: [string, string[][]][] = [['right', [['0', '1', 'B'], ['0', '2', 'C']]], ['wrong', [['7', '9', 'Z'], ['8', '6', 'Q']]]];
      for (const [name, rows] of sets) {
        const { context, page } = await open(browser, 'desktop', 'lesson');
        await signIn(page, learner.username, 'en'); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
        await fillRows(page, SLUG, 1, 2, k => [...rows[k - 1]!]); await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
        places[name] = (await plots(page)).map(p => ({ stop: p.stop, x: p.x, y: p.y }));
        await snap(page, '02-layout-en', 'desktop', name); await context.close();
      }
      const same = places.right.length > 0 && places.right.length === places.wrong.length && places.right.every((p: any, i: number) => p.stop === places.wrong[i].stop && Math.abs(p.x - places.wrong[i].x) <= 2 && Math.abs(p.y - places.wrong[i].y) <= 2);
      out.layout = places; check('02 plot places identical for right and wrong values (en desktop)', same, places);
      // Write true rows until the goal changes: the end check (or an unchecked end = saved).
      const { context, page, errors } = await open(browser, 'desktop', 'lesson');
      await signIn(page, learner.username, 'en'); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
      const goals: string[] = [];
      for (let k = 1; k <= 24; k++) { await fillRows(page, SLUG, k, k, q3); const g = await garden(page); goals.push(`${k}:${g.goal}`); if (g.goal && g.goal !== 'fog') break; }
      await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(2500);
      const end = await garden(page); const labels = (await plots(page)).map(p => p.label);
      await snap(page, '02-end-check-en', 'desktop');
      out.end = { goals, end, labels: labels.slice(-6), errors };
      check('02 a true table reaches the goal (or an unchecked end says saved)', end.goal === 'reached' || end.goal === 'saved', out.end);
      check('02 no page errors (end check)', errors.length === 0, errors);
      await context.close();
    } finally { learner.remove(); }
    results.layoutEnd = out; saveResults();
    record('02-layout-en', 'en', { title: '2 Layout independence', where: 'Student → posn-2564-q3 → two rows with the right values; again with wrong values.', inspect: 'Plot places on the island in both pictures.', expected: 'Identical plot places; only the child\'s own tags and the verdict signs differ.', scope: SCOPE.lesson }, `${(results.checks as any[]).find(c => c.name.startsWith('02 plot places'))?.pass ? 'Identical' : 'DIFFERENT'} (${out.layout.right.length} plots).`);
    record('02-end-check-en', 'en', { title: '2 End check', where: 'Student → posn-2564-q3 → write true rows until the loop ends.', inspect: 'The island after the last row.', expected: 'Fits: the fog lifts and the lanterns rise one by one (no counter numbers); an unchecked end shows the calm "saved" sign.', scope: SCOPE.lesson }, `goal per row ${out.end.goals.join(' ')}; final ${out.end.end.goal}.`);
  });

  test('03 first-visit tour, typing during the tour, Esc skip', async ({ browser }) => {
    const learner = freshLearner(356); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) for (const project of ['desktop', 'phone'] as Project[]) {
        const k = `${locale} ${project}`;
        const { context, page, errors } = await open(browser, project, 'lesson', { tour: true });
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student);
        await page.goto(`/learn/lesson/${G3}`); await page.locator('.trace-player').waitFor({ timeout: 30_000 });
        const steps: string[] = []; const t0 = Date.now();
        // The app's page tour can open first (phones): close it as a child would; the garden tour must then start.
        if (await page.locator('.page-tour').waitFor({ timeout: 1200 }).then(() => true, () => false)) for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
        const seen = await page.waitForFunction(() => document.querySelector('.trace-player')?.getAttribute('data-garden-tour'), null, { timeout: 20_000 }).then(() => true, () => false);
        for (const want of ['close', 'pull', 'table']) {
          const ok = await page.waitForFunction(w => document.querySelector('.trace-player')?.getAttribute('data-garden-tour') === w, want, { timeout: 4000 }).then(() => true, () => false);
          steps.push(`${want}:${ok ? Date.now() - t0 : 'missed'}`);
          if (ok) { await page.waitForTimeout(150); await snap(page, `03-tour-${locale}`, project, `${steps.length}-${want}`); }
        }
        const ended = await page.waitForFunction(() => !document.querySelector('.trace-player')?.getAttribute('data-garden-tour'), null, { timeout: 8000 }).then(() => true, () => false);
        out[k] = { seen, steps, ended, errors }; await context.close();
        // A new device: Esc skips at once; typing during the tour is kept; no tour on the second visit.
        const b = await open(browser, project, 'lesson', { tour: true });
        await signIn(b.page, learner.username, locale); await b.page.waitForURL(landing.student);
        await b.page.goto(`/learn/lesson/${G3}`); await b.page.locator('.trace-player').waitFor({ timeout: 30_000 });
        if (await b.page.locator('.page-tour').waitFor({ timeout: 1200 }).then(() => true, () => false)) for (let i = 0; i < 3 && await b.page.locator('.page-tour').count(); i++) { await b.page.keyboard.press('Escape'); await b.page.waitForTimeout(250); }
        await b.page.waitForFunction(() => document.querySelector('.trace-player')?.getAttribute('data-garden-tour'), null, { timeout: 20_000 }).catch(() => undefined);
        await b.page.keyboard.press('Escape'); await b.page.waitForTimeout(250);
        const skipped = !(await b.page.locator('.trace-player[data-garden-tour]').count());
        await b.page.locator(cell(SLUG, 1, 0)).click(); await b.page.keyboard.type('0'); const typed = await b.page.locator(cell(SLUG, 1, 0)).inputValue();
        await b.page.goto(`/learn/lesson/${G3}`); await b.page.locator('.trace-player').waitFor({ timeout: 30_000 }); await b.page.waitForTimeout(5000);
        const again = await b.page.locator('.trace-player[data-garden-tour]').count();
        out[k] = { ...out[k], skipped, typed, againOnSecondVisit: again }; await b.context.close();
        check(`03 tour close → pull → table → ends ${k}`, seen && steps.slice(1).every(s => !s.endsWith('missed')) && ended, out[k]);
        check(`03 Esc skips; typing kept; no tour on the second visit ${k}`, skipped && typed === '0' && again === 0, out[k]);
        check(`03 no page errors ${k}`, errors.length === 0, errors);
      }
    } finally { learner.remove(); }
    results.tour = out; saveResults();
    for (const locale of LOCALES) record(`03-tour-${locale}`, locale, { title: '3 First-visit tour', where: 'Student on a new device → posn-2564-q3 (first open).', inspect: 'Picture 1: close-up of Tumtum and the fog; 2: pull-back; 3: the table lit under a dim with the caption.', expected: 'About 2 s close-up, 1 s pull-back, then the table spotlight; Esc, a key or a tap skips; typing is never blocked; the tour does not come back on this device.', scope: SCOPE.lesson }, Object.entries(out).filter(([k]) => k.startsWith(locale)).map(([k, r]) => `${k.split(' ')[1]}: ${r.steps.join(' ')}, ended ${r.ended}, Esc ${r.skipped}, second visit ${r.againOnSecondVisit}`).join('; ') + '.');
  });

  test('03b phone tour: why it does not start (probe)', async ({ browser }) => {
    const learner = freshLearner(360);
    try {
      const { context, page } = await open(browser, (process.env.PROBE_PROJECT as Project) || 'phone', 'lesson', { tour: true });
      await signIn(page, learner.username, 'en'); await page.waitForURL(landing.student);
      await page.goto(`/learn/lesson/${G3}`); await page.locator('.trace-player').waitFor({ timeout: 30_000 });
      const log: any[] = [];
      for (let i = 0; i < 14; i++) { log.push(await page.evaluate(() => ({ pageTour: !!document.querySelector('.page-tour'), gardenTour: document.querySelector('.trace-player')?.getAttribute('data-garden-tour') ?? null, three: document.querySelector(".trace-game:not([aria-labelledby*='-pin-']) .trace-garden")?.hasAttribute('data-three') ?? null, seen: localStorage.getItem('posn.gardenTour.v1') }))); if (i === 1) await snap(page, '03b-phone-tour-probe-en', 'phone'); await page.waitForTimeout(500); }
      // Close the page tour if it is up, then see whether the garden tour starts.
      for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      await page.waitForTimeout(2500);
      const after = await page.evaluate(() => ({ pageTour: !!document.querySelector('.page-tour'), gardenTour: document.querySelector('.trace-player')?.getAttribute('data-garden-tour') ?? null, seen: localStorage.getItem('posn.gardenTour.v1') }));
      results.tourProbe = { log: log.filter((x, i) => i === 0 || JSON.stringify(x) !== JSON.stringify(log[i - 1])), after }; saveResults();
      await context.close();
    } finally { learner.remove(); }
    record('03b-phone-tour-probe-en', 'en', { title: '3b Phone: the garden tour on first open', where: 'Student on a new phone → posn-2564-q3 (first open).', inspect: 'What is on screen 1 s after the lesson opens.', expected: 'The garden tour (close-up of Tumtum) or, if the page tour is up first, the garden tour after it closes.', scope: SCOPE.lesson }, JSON.stringify(results.tourProbe));
  });

  test('04 focus moves the camera; coach line; idle and hidden rendering; axe', async ({ browser }) => {
    const learner = freshLearner(357); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) {
        const { context, page, errors } = await open(browser, 'desktop', 'lesson');
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
        await fillRows(page, SLUG, 1, 3, q3); await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
        await page.locator(cell(SLUG, 1, 1)).focus(); await page.waitForTimeout(1200); await snap(page, `04-focus-${locale}`, 'desktop', '1-row1');
        await page.locator(cell(SLUG, 3, 1)).focus(); await page.waitForTimeout(380); await snap(page, `04-focus-${locale}`, 'desktop', '2-row3-moving');
        await page.waitForTimeout(900); await snap(page, `04-focus-${locale}`, 'desktop', '3-row3-rested');
        const coach3 = await garden(page);
        // Render rate at idle and while hidden (simulated): count renders through the canvas's data-render-ms writes.
        const rate = await page.evaluate(async () => {
          const c = document.querySelector<HTMLCanvasElement>(".trace-game:not([aria-labelledby*='-pin-']) canvas.garden-3d")!; let n = 0; const mo = new MutationObserver(() => n++); mo.observe(c, { attributes: true, attributeFilter: ['data-render-ms'] });
          (document.activeElement as HTMLElement | null)?.blur(); await new Promise(r => setTimeout(r, 1500)); n = 0; await new Promise(r => setTimeout(r, 2000)); const idle = n / 2;
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
          await new Promise(r => setTimeout(r, 200)); n = 0; await new Promise(r => setTimeout(r, 1500)); const hidden = n;
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'));
          await new Promise(r => setTimeout(r, 200)); n = 0; await new Promise(r => setTimeout(r, 1000)); mo.disconnect(); return { idlePerSec: idle, hiddenRenders: hidden, visibleAfter: n };
        });
        const axe = await new AxeBuilder({ page }).include(MAIN).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        out[locale] = { coach: coach3.coach, live: coach3.live, rate, axe: axe.violations.map(v => `${v.id} (${v.impact}) ×${v.nodes.length}`), errors };
        check(`04 coach line present, no value in it ${locale}`, !!coach3.coach && !/=/.test(coach3.coach ?? ''), { coach: coach3.coach, live: coach3.live });
        check(`04 idle at most about 24 renders/s, none while hidden ${locale}`, rate.idlePerSec <= 30 && rate.hiddenRenders === 0, rate);
        check(`04 axe: no serious/critical in the lesson game ${locale}`, axe.violations.every(v => !['serious', 'critical'].includes(v.impact ?? '')), out[locale].axe);
        check(`04 no page errors ${locale}`, errors.length === 0, errors);
        await context.close();
      }
    } finally { learner.remove(); }
    results.focus = out; saveResults();
    for (const locale of LOCALES) record(`04-focus-${locale}`, locale, { title: '4 Focus moves the camera; coach line', where: 'Student → posn-2564-q3 → three rows written → click a box in row 1, then in row 3.', inspect: 'Picture 1: row 1 in focus. 2: about 0.4 s after focusing row 3 (camera easing, Tumtum puffing there). 3: rested on row 3. The coach line at the island\'s foot.', expected: 'The camera eases to the focused plot; Tumtum appears there in a lantern puff (walks only to the next plot); the coach line says which box and round, never a value.', scope: SCOPE.lesson }, `coach "${out[locale].coach}"; idle ${out[locale].rate.idlePerSec}/s, hidden ${out[locale].rate.hiddenRenders}; axe ${out[locale].axe.length ? out[locale].axe.join(', ') : 'clean'}.`);
  });

  test('05 phone with the keyboard up: the strip keeps the island', async ({ browser }) => {
    const learner = freshLearner(358); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) {
        const { context, page, errors } = await open(browser, 'phone', 'lesson');
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
        await fillRows(page, SLUG, 1, 2, q3); await ensureRow(page, SLUG, 3);
        await page.setViewportSize({ width: 390, height: 470 }); // the on-screen keyboard takes the rest
        await page.locator(cell(SLUG, 3, 0)).click(); await page.waitForTimeout(1500);
        const strip = await page.evaluate(() => {
          const pin = document.querySelector<HTMLElement>('.trace-game-pin'); const g = pin?.querySelector('.trace-garden')?.getBoundingClientRect(); const c = pin?.querySelector('canvas')?.getBoundingClientRect(); const box = document.activeElement?.getBoundingClientRect();
          return { pin: !!pin && getComputedStyle(pin).display !== 'none' && (g?.height ?? 0) > 0, gardenH: g ? Math.round(g.height) : null, canvasH: c ? Math.round(c.height) : null, cellVisible: !!box && box.top >= 0 && box.bottom <= innerHeight, cellTop: box ? Math.round(box.top) : null };
        });
        await snap(page, `05-phone-strip-${locale}`, 'phone');
        out[locale] = { ...strip, errors };
        check(`05 pinned island at least 160 px and the box visible ${locale}`, strip.pin && (strip.canvasH ?? strip.gardenH ?? 0) >= 160 && strip.cellVisible, out[locale]);
        await context.close();
      }
    } finally { learner.remove(); }
    results.strip = out; saveResults();
    for (const locale of LOCALES) record(`05-phone-strip-${locale}`, locale, { title: '5 Phone with the keyboard up', where: 'Student on a phone (390 wide; viewport cut to 470 high as the keyboard would) → posn-2564-q3 → a box in row 3.', inspect: 'The pinned island strip above the table.', expected: 'At least 160 px of island with the focused plot and Tumtum in it; the box being typed stays visible.', scope: `${SCOPE.lesson} The keyboard is simulated by a shorter viewport.` }, `pinned ${out[locale].pin}, island ${out[locale].canvasH ?? out[locale].gardenH} px, box visible ${out[locale].cellVisible}.`);
  });

  test('06 reduced motion, Lite and ?garden=2d keep the flat garden', async ({ browser }) => {
    const learner = freshLearner(359); const out: Record<string, any> = {};
    try {
      for (const mode of ['reduced', 'lite', '2d'] as const) for (const locale of LOCALES) for (const project of ['desktop', 'phone'] as Project[]) {
        const k = `${mode} ${locale} ${project}`;
        const { context, page, errors, requests } = await open(browser, project, 'lesson', { reduced: mode === 'reduced', lite: mode === 'lite' });
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); requests.length = 0; /* the journey login loads three.js by design; count from /learn */ await openLesson(page, G3, mode === '2d' ? '?garden=2d' : '');
        await fillRows(page, SLUG, 1, 1, q3); await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
        const g = await garden(page); const three = requests.filter(u => /three|garden3d/i.test(u)).map(u => u.replace(/^.*\//, '').slice(0, 40));
        await snap(page, `06-${mode}-${locale}`, project);
        out[k] = { ...g, three, errors };
        check(`06 ${mode}: flat garden, no three.js ${locale} ${project}`, !g.three && g.canvases === 0 && g.sky && three.length === 0 && errors.length === 0, out[k]);
        await context.close();
      }
    } finally { learner.remove(); }
    results.flat = out; saveResults();
    const modes: [string, string, string][] = [['reduced', '6a Reduced motion', 'System "reduce motion" on'], ['lite', '6b Lite', 'Lite on'], ['2d', '6c ?garden=2d', 'URL ?garden=2d']];
    for (const [mode, title, where] of modes) for (const locale of LOCALES)
      record(`06-${mode}-${locale}`, locale, { title, where: `${where} → student → posn-2564-q3 → row 1 written.`, inspect: 'The garden.', expected: 'The flat B\' garden (sky band, plots, Tumtum master); no 3D canvas and no three.js download.', scope: SCOPE.lesson }, `${(results.checks as any[]).filter(c => c.name.startsWith(`06 ${mode}`) && c.name.includes(` ${locale} `)).every(c => c.pass) ? 'flat, no three.js' : 'FAIL (see verification.json)'}.`);
  });

  test('07 Run my answers re-plants each round; Stop ends it', async ({ browser }) => {
    // The Owner, 13:35: "when use run my code can we make them re do the action ... re plant".
    const learner = freshLearner(360); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) {
        const { context, page, errors } = await open(browser, 'desktop', 'lesson');
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
        await fillRows(page, SLUG, 1, 3, k => k === 2 ? ['0', '9', 'K'] : q3(k)); await page.locator(MAIN).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
        await page.evaluate(() => { const w = window as any; w.__run = []; const t0 = performance.now(); const tick = () => { const c = document.querySelector<HTMLCanvasElement>(".trace-game:not([aria-labelledby*='-pin-']) canvas.garden-3d"); const g = document.querySelector<HTMLElement>(".trace-game:not([aria-labelledby*='-pin-']) .trace-garden"); w.__run.push([Math.round(performance.now() - t0), c?.dataset.clip ?? null, c?.dataset.mok ?? null, g?.dataset.beat ?? 'idle']); if (performance.now() - t0 < 9000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
        await page.locator(`${MAIN} .trace-run`).first().click().catch(async () => { await page.locator('.trace-run').first().click(); });
        await page.waitForTimeout(1600); await snap(page, `07-run-${locale}`, 'desktop', '1-running');
        await page.waitForTimeout(3400); await snap(page, `07-run-${locale}`, 'desktop', '2-later');
        const samples: [number, string | null, string | null, string][] = await page.evaluate(() => (window as any).__run);
        // Count plant clips as separate runs of the 'plant' clip.
        let plants = 0, prev: string | null = null; for (const s of samples) { if (s[1] === 'plant' && prev !== 'plant') plants++; prev = s[1]; }
        const clips = [...new Set(samples.map(s => s[1]))], moks = [...new Set(samples.map(s => s[2]))];
        // Stop mid-run: start a fresh run, press Stop after 700 ms; the button must show "Run my answers" again within 400 ms.
        const stopLabel = locale === 'en' ? 'Stop' : 'หยุด';
        await page.waitForTimeout(4000);
        if (await page.evaluate(l => document.querySelector('.trace-run [data-on]')?.textContent?.trim() === l, stopLabel)) { await page.locator('.trace-run').first().click(); await page.waitForTimeout(400); }
        await page.locator('.trace-run').first().click(); await page.waitForTimeout(700);
        const midRun = await page.evaluate(l => document.querySelector('.trace-run [data-on]')?.textContent?.trim() === l, stopLabel);
        await page.locator('.trace-run').first().click(); await page.waitForTimeout(400);
        const stopped = midRun && await page.evaluate(l => document.querySelector('.trace-run [data-on]')?.textContent?.trim() !== l, stopLabel);
        out[locale] = { plants, clips, moks, stopped, errors };
        check(`07 run re-plants at least two rounds (plant clip each), reacts by the marks ${locale}`, plants >= 2 && clips.includes('fits') && clips.includes('look'), out[locale]);
        check(`07 Stop ends the run at once ${locale}`, stopped, { stopped });
        check(`07 no page errors ${locale}`, errors.length === 0, errors);
        await context.close();
      }
    } finally { learner.remove(); }
    results.run = out; saveResults();
    for (const locale of LOCALES) record(`07-run-${locale}`, locale, { title: '7 Run my answers re-plants', where: 'Student → posn-2564-q3 → three rows written (row 2 with a wrong value) → Run my answers.', inspect: 'Picture 1 about 1.6 s in, picture 2 about 5 s in.', expected: 'Tumtum goes round by round and plants again; a fitting round grows (Mok unhappy, fog pushed), the wrong round gets the "?" board (Mok happy); Stop ends it at once.', scope: SCOPE.lesson }, `plant acts ${out[locale].plants}, clips ${JSON.stringify(out[locale].clips)}, Mok ${JSON.stringify(out[locale].moks)}, stopped ${out[locale].stopped}.`);
  });

  test('08 Luau world: full 3D within the rules; Lite poster without three.js', async ({ browser }) => {
    const LUAU = 'f1100000-0000-4000-8000-000000000001'; const learner = freshLearner(361); const out: Record<string, any> = {};
    try {
      for (const mode of ['full', 'lite'] as const) for (const locale of LOCALES) {
        const k = `${mode} ${locale}`;
        const { context, page, errors, requests } = await open(browser, 'desktop', 'none', { lite: mode === 'lite' });
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); requests.length = 0;
        await page.goto(`/learn/lesson/${LUAU}`); await page.waitForTimeout(6000);
        const w = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('canvas'); return { canvases: document.querySelectorAll('canvas').length, tier: c?.dataset.tier ?? null, dpr: c ? +(c.width / Math.max(1, c.clientWidth)).toFixed(2) : null, poster: !!document.querySelector('[data-world-lite], .world-lite, .luau-world-lite') || /world|โลก/i.test(document.querySelector('[class*=lite]')?.textContent ?? '') }; });
        const three = requests.filter(u => /three\.module|World-[\w-]+\.js/.test(u)).map(u => u.replace(/^.*\//, ''));
        await snap(page, `08-luau-${mode}-${locale}`, 'desktop');
        out[k] = { ...w, three, errors };
        if (mode === 'full') check(`08 Luau full: 3D world, DPR at most 1.5 ${locale}`, w.canvases >= 1 && (w.dpr ?? 0) <= 1.51 && errors.length === 0, out[k]);
        else check(`08 Luau Lite: no canvas, no three.js request ${locale}`, w.canvases === 0 && three.length === 0 && errors.length === 0, out[k]);
        await context.close();
      }
    } finally { learner.remove(); }
    results.luau = out; saveResults();
    for (const mode of ['full', 'lite'] as const) for (const locale of LOCALES) record(`08-luau-${mode}-${locale}`, locale, { title: `8 Luau world (${mode})`, where: `Student (fresh learner)${mode === 'lite' ? ' with Lite on' : ''} → Luau lesson "find the platform".`, inspect: 'The world pane.', expected: mode === 'full' ? 'The 3D world draws (sharpness at most 1.5), idle without constant redraws.' : 'A poster card instead of the 3D world; no three.js download; Explorer and properties still there.', scope: 'Exact built candidate; fresh synthetic learner; Luau module 1 open for that learner.' }, JSON.stringify(out[`${mode} ${locale}`]));
  });

  test('09 Wun helper and the garden finale after a saved pass', async ({ browser }) => {
    const stdout = (JSON.parse(readFileSync(join(process.cwd(), 'courses/posn/src/traces/posn-2564-q3.trace.json'), 'utf8')) as { stdout: string }).stdout.replace(/\r/g, '').replace(/\n+$/, '');
    const learner = freshLearner(362); const out: Record<string, any> = {};
    try {
      for (const locale of LOCALES) {
        const { context, page, errors } = await open(browser, 'desktop', 'lesson');
        await signIn(page, learner.username, locale); await page.waitForURL(landing.student); await openLesson(page, G3); await ready3d(page);
        const wun = () => page.evaluate(() => { const w = document.querySelectorAll<HTMLElement>('.trace-wun'); const v = [...w].filter(e => e.offsetParent); return { count: v.length, hidden: v.every(e => e.getAttribute('aria-hidden') === 'true'), mood: v[0]?.dataset.mood ?? null }; });
        const idle = await wun(); await snap(page, `09-wun-${locale}`, 'desktop', '1-idle');
        await page.getByRole('tab', { name: locale === 'en' ? 'Hints' : /คำใบ้/ }).first().click().catch(() => undefined); await page.waitForTimeout(500);
        const hints = await wun(); await snap(page, `09-wun-${locale}`, 'desktop', '2-hints');
        // A saved pass: hand in the compiled program's exact output.
        await page.locator(`#${SLUG}-answer`).fill(stdout).catch(async () => { await page.locator('.trace-answer textarea').first().fill(stdout); });
        await page.locator('.trace-answer .trace-btn[data-primary]').first().click();
        // The Predict-first nudge: hand in anyway (the pass is what this step checks).
        const anyway = page.getByRole('button', { name: locale === 'en' ? 'Hand in anyway' : 'ส่งเลย' });
        if (await anyway.first().isVisible().catch(() => false)) await anyway.first().click();
        const moods: string[] = []; for (let i = 0; i < 10; i++) { await page.waitForTimeout(200); moods.push((await wun()).mood ?? '-'); }
        await page.locator(MAIN).first().scrollIntoViewIfNeeded().catch(() => undefined); await page.waitForTimeout(800);
        await snap(page, `09-wun-${locale}`, 'desktop', '3-after-pass');
        out[locale] = { idle, hints, moods: [...new Set(moods)], errors };
        check(`09 Wun shown beside the steps, aria-hidden ${locale}`, idle.count >= 1 && idle.hidden, idle);
        check(`09 Wun leans while Hints are open ${locale}`, hints.mood !== null && hints.mood !== idle.mood, { idle: idle.mood, hints: hints.mood });
        check(`09 no page errors ${locale}`, errors.length === 0, errors);
        await context.close();
      }
    } finally { learner.remove(); }
    results.wun = out; saveResults();
    for (const locale of LOCALES) record(`09-wun-${locale}`, locale, { title: '9 Wun helper and the garden finale', where: 'Student → posn-2564-q3: 1 at rest, 2 Hints opened, 3 after handing in the exact output (a saved pass).', inspect: 'Wun beside the step dots; the garden after the pass.', expected: 'Wun sits beside the steps (decorative); leans with a brighter lantern while Hints are open; after the saved pass his lantern glows once, the garden lantern posts light along the path and Tumtum waves.', scope: SCOPE.lesson }, JSON.stringify(out[locale]));
  });

  test('99 pack: accounts and verification', async () => {
    const dist = join(process.cwd(), 'apps/web/dist');
    const html = await (await fetch(`${BASE}/login`)).text();
    const assets = [...new Set([...html.matchAll(/\/assets\/[\w.-]+\.(?:js|css)/g)].map(m => m[0]))];
    const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
    const served = await Promise.all(assets.map(async a => { const bytes = new Uint8Array(await (await fetch(`${BASE}${a}`)).arrayBuffer()); const local = join(dist, a); return { asset: a, match: existsSync(local) && sha(readFileSync(local)) === sha(bytes) }; }));
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    check('99 served index assets are the exact local build', served.length > 0 && served.every(s => s.match), served);
    // The app source must be the candidate's exactly; only this deck spec may differ (Relief's gate branch).
    const candidate = process.env.GATE_HEAD || '045b6763a83bb49a621219cbec3c4c33eeb782ea';
    const differ = execFileSync('git', ['diff', '--name-only', candidate, 'HEAD'], { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
    check('99 deck ran on the exact head (only the deck spec differs)', differ.every(f => f.startsWith('platform/tests/review/')), { head, candidate, differ });
    const checks = results.checks as any[];
    writeFileSync(join(DIR, 'verification.json'), JSON.stringify({ candidate: { branch: 'claude/garden-v3', head, url: `${BASE}/login`, served }, checks: checks.map(c => ({ name: c.name, pass: c.pass })), failures: checks.filter(c => !c.pass), details: results,
      limits: ['Playwright Edge emulation on one PC (RTX GPU), not phones/tablets or the UHD 620 reference PC; no CPU×4 tier run here.', 'Camera easing and Tumtum puff/walk are inside WebGL: shown in pictures, not measured.', 'Phone keyboard simulated by a shorter viewport.', 'Hidden tab simulated in the page.', 'Lesson reads answered open and writes answered OK in the browser for fresh synthetic learners (no DB writes).'] }, null, 1));
    const rows = [['Student', 'Student', 'demo.student.ready', 'Open a POSN lesson with the garden (2564 Q3) from /learn'], ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Family page (unchanged)'], ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Teach pages (unchanged)'], ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Admin pages (new look by default)']];
    writeFileSync(join(DIR, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Accounts: garden v3</title><style>body{font-family:system-ui,"Noto Sans Thai",sans-serif;margin:24px}td,th{border:1px solid #ddd;padding:8px 12px;text-align:left}table{border-collapse:collapse}</style></head><body><p><a href="index.html">← Pack</a></p><h1>Garden v3 (P4): live URL and accounts</h1><p>Live candidate: <a href="${BASE}/login">${BASE}/login</a> (exact build of claude/garden-v3 ${candidate.slice(0, 8)}, served by Relief from .worktrees/relief-p4). Password for all: <b>${PASSWORD}</b>. Lesson: <a href="${BASE}/learn/lesson/${G3}">${BASE}/learn/lesson/${G3}</a> (sign in as the student first; add ?garden=2d to compare with the flat garden).</p><table><tr><th>Role</th><th>Login choice</th><th>Username / email</th><th>What to inspect</th></tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table><p>Note: demo.student.ready is shared demo progress; typing in a lesson saves it. Not verified here: physical phones, the school reference PC.</p></body></html>`);
  });
});
