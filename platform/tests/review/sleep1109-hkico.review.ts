import { test, expect, type Page, type BrowserContext, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';
import { capture } from './support';

// Sleep1109 HKICO runtime gate (Relief, 9 Nov): one pack for C1 (the island runner on sc1-l1), C2 (the island banner on
// the code steps) and C3 (the sc1-l2..l4 islands on their own 2D coast worlds), plus the Python See-it-run sample.
// For demo.qa.all, English and Thai:
//  C1  sc1-l1 Learn step: step the runner forwards and back and Run to the end; the island reading (Position, Change)
//      must match the runner's line each time (Change = this frame minus the previous; a "go to"/"change x by" block
//      moves the sprite by exactly its numbers on the next frame). Answer again keeps the runner and reading together.
//  C2  sc1-l1 fix and write steps: the island name + mission sit in the task, never over the stage; a look back keeps the
//      name and hides the mission.
//  C3  sc1-l2..l4: the island h3, a 2D coast stage (no 3D canvas), a Direction row, the runner map consistent, See it
//      run's final line (x, y, direction) not clashing with the step text, the code banner naming its own island.
//  Variants: ?scratch=2d, prefers-reduced-motion and dark at 1440 and 390; axe on each island.
// Sizes 1440x900, 1366x657, 834x1112, 390x844. Every check is soft: a PROBLEM line in checks.jsonl and on the picture.
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-hkico'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5178';
//   npx playwright test --config=playwright.sleep1109.config.ts --workers=1 --project=desktop

const USER = 'demo.qa.all';
const L1 = 'f1700000-0000-4000-8000-000000000101';
const COAST = { l2: 'f1700000-0000-4000-8000-000000000102', l3: 'f1700000-0000-4000-8000-000000000103', l4: 'f1700000-0000-4000-8000-000000000104' } as const;
const PY1 = 'f1500000-0000-4000-8000-000000000101';
const SIZES = [[1440, 900], [1366, 657], [834, 1112], [390, 844]] as const;
const CHECK = /^(Check|ตรวจ)/;
const TRY_AGAIN = /^(Try again|ลองอีกครั้ง)/;
const SHOW_ME = /^(Show me how|ให้ดูวิธี|ดูวิธี)/;
const ANSWER_AGAIN = /^(Answer again|ตอบอีกครั้ง)/;
const ISLAND = 'section.hkico-island:not(.hkico-island-code)';
const CODE_ISLAND = 'section.hkico-island.hkico-island-code';
const RUNNER = 'section.py-runner';
const BACK = '.py-runner-controls .trace-btn:not(.primary) >> nth=0';
const NEXT_LINE = '.py-runner-controls .trace-btn.primary';
const NEXT_TASK = '[data-testid="hkico-next-task"]';
const LABELS = {
  position: /^(Position|ตำแหน่ง)$/, change: /^(Change since the previous frame|การเปลี่ยนแปลงจากภาพก่อนหน้า)$/, direction: /^(Direction|ทิศทาง)$/,
};

const guard = <T>(work: Promise<T>, ms: number, what: string) => Promise.race([work,
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} still running after ${ms / 1000}s`)), ms))]);
const msg = (e: unknown) => String(e instanceof Error ? e.message : e).slice(0, 200);
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');

/** The island, the runner and the stage as they are on screen. */
const facts = (page: Page) => page.evaluate(sel => {
  const seen = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false && el.getBoundingClientRect().width > 0;
  const box = (el: Element | null) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null; };
  const text = (el: Element | null | undefined) => (el?.textContent ?? '').trim().replace(/\s+/g, ' ');
  const island = document.querySelector(sel.ISLAND);
  const rows = island ? [...island.querySelectorAll('.hkico-island-reading dl > div')].map(d => ({ dt: text(d.querySelector('dt')), dd: text(d.querySelector('dd')), noTranslate: d.querySelector('dd')?.getAttribute('translate') === 'no' })) : [];
  const runner = document.querySelector(sel.RUNNER);
  const lines = runner ? [...runner.querySelectorAll('figure.py-code ol li')] : [];
  const current = lines.findIndex(li => li.getAttribute('aria-current') === 'step');
  const controls = runner ? [...runner.querySelectorAll('.py-runner-controls .trace-btn')] : [];
  const code = document.querySelector(sel.CODE_ISLAND);
  const stageEls = [...document.querySelectorAll('[data-stage3d] canvas, .sprite-stage, .py-top')].filter(el => !el.closest(sel.CODE_ISLAND) && !el.closest('.pc-mini') && seen(el));
  const player = document.querySelector('.py-player');
  return {
    W: innerWidth, scrollX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    kind: player?.getAttribute('data-kind') ?? null, done: !!document.querySelector('.py-map-pick[aria-current="step"][data-done]'),
    verdict: document.querySelector('.py-tray .py-verdict[data-verdict]')?.getAttribute('data-verdict') ?? null,
    island: island && seen(island) ? {
      label: island.getAttribute('aria-label'), mechanic: island.getAttribute('data-mechanic'), h3: text(island.querySelector('h3')),
      lead: text(island.querySelector(':scope > p')), status: text(island.querySelector('[role="status"]')) || null,
      canvas: !!island.querySelector('[data-stage3d] canvas'), svg2d: !!island.querySelector('.sprite-stage:not(.stage3d) svg'),
      head: text(island.querySelector('.hkico-island-reading > p')), rows, help: text(island.querySelector('.trace-help')), box: box(island),
    } : null,
    runner: runner && seen(runner) ? { lines: lines.map(li => text(li)), current, now: text(runner.querySelector('.py-runner-now')),
      back: controls[0]?.getAttribute('aria-disabled') === 'true', next: runner.querySelector('.py-runner-controls .trace-btn.primary')?.getAttribute('aria-disabled') === 'true',
      runAll: controls.length > 2 } : null,
    code: code && seen(code) ? { h3: text(code.querySelector('h3')), mission: text(code.querySelector(':scope > p')) || null, box: box(code), inTask: !!code.closest('.py-task'),
      over: stageEls.map(el => ({ what: el.className.toString().split(' ')[0] || el.tagName.toLowerCase(), box: box(el) })).filter(s => s.box) } : null,
    seeRun: !!document.querySelector('.trace-btn.py-see-run'),
    // Every 3D stage canvas on the page, and any 2D stage outside the small preview.
    canvases: document.querySelectorAll('[data-stage3d] canvas').length,
    errorCard: text(document.querySelector('.data-state[role="alert"]')) || null,
  };
}, { ISLAND, CODE_ISLAND, RUNNER });
type F = Awaited<ReturnType<typeof facts>>;
type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;

const xy = (s: string | undefined) => { const m = s?.match(/x:\s*(-?[\d.]+),\s*y:\s*(-?[\d.]+)/); return m ? { x: Number(m[1]), y: Number(m[2]) } : null; };
const row = (f: F, re: RegExp) => f.island?.rows.find(r => re.test(r.dt))?.dd;
type Frame = { i: number; line: string; now: string; pos: { x: number; y: number } | null; change: { x: number; y: number } | null; dir: string | null; head: string };
const frameOf = (f: F): Frame => ({ i: f.runner?.current ?? -1, line: f.runner && f.runner.current >= 0 ? f.runner.lines[f.runner.current] ?? '' : '', now: f.runner?.now ?? '',
  pos: xy(row(f, LABELS.position)), change: xy(row(f, LABELS.change)), dir: row(f, LABELS.direction) ?? null, head: f.island?.head ?? '' });

type Run = { page: Page; info: TestInfo; locale: Locale; log: (row: object) => void; errors: string[]; n: number };
async function watched(context: BrowserContext, info: TestInfo, locale: Locale): Promise<Run> {
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const page = await context.newPage();
  const run: Run = { page, info, locale, log: r => appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify(r)}\n`), errors: [], n: 0 };
  page.on('pageerror', e => run.errors.push(String(e.message).slice(0, 200)));
  return run;
}

/** Logs a row, takes the numbered picture and records soft problems. */
async function record(run: Run, part: string, what: string, expected: string, problems: string[], extra: object = {}) {
  const { page, info, locale } = run;
  const { width, height } = page.viewportSize()!;
  if (run.errors.length) problems.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  run.n += 1;
  const nn = String(run.n).padStart(2, '0');
  run.log({ gate: 'sleep1109-hkico', part, locale, what, size: `${width}x${height}`, ok: problems.length === 0, problems, ...extra });
  await guard(capture(page, info, { id: `${locale}-${nn}-${part}-${what.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40)}-${width}`, fullPage: false,
    title: `${nn} · ${part} · ${what} · ${width}x${height} · ${lang(locale)}`,
    check: `Expected: ${expected}. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'as expected'}` }), 30_000, 'picture').catch(() => undefined);
  expect.soft(problems, `${locale} ${part} ${what} ${width}`).toEqual([]);
}

async function open(page: Page, lesson: string, query = '') {
  await guard(page.goto(`/learn/lesson/${lesson}${query}`, { timeout: 60_000 }), 65_000, 'page.goto');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
}
/** Opens step `index` (0-based, counting every question) from the lesson map. The map lists phases (Guess, Watch, Try 3,
 *  Fix, Write, Star), not steps: find the phase holding the step from the chips' counts, open it, then move to the question.
 *  r2 (20:05): r1 took the n-th open chip as the n-th step, so "step 5" opened Star or nothing and the C2 look back and
 *  write checks ran on the wrong step (pictures 09/10/16/17). */
async function toStep(page: Page, index: number) {
  const items = page.locator('nav.py-map > ol > li');
  if (!await items.first().isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const counts = await items.locator('.py-map-count').allTextContents().catch(() => [] as string[]);
  let j = -1, off = 0, acc = 0;
  for (let i = 0; i < counts.length; i++) {
    const c = Number(counts[i]!.split('/').pop()) || 1;
    if (index < acc + c) { j = i; off = index - acc; break; }
    acc += c;
  }
  if (j < 0) return false;
  const pick = items.nth(j).locator('button.py-map-pick');
  if (!await pick.isVisible().catch(() => false)) return false;
  await pick.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
  for (let k = 0; k < 6; k++) {
    const q = Number(((await items.nth(j).locator('.py-map-count').textContent().catch(() => '')) ?? '').split('/')[0]);
    if (!q || q - 1 === off) break;
    if (q - 1 < off) { if (!await nextTask(page)) break; }
    else { await page.locator('.py-tasknav-prev').first().click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(900); }
  }
  return true;
}
const isDisabled = (page: Page, sel: string) => page.locator(sel).first().getAttribute('aria-disabled').then(v => v === 'true', () => true);
/** Waits until the island reading follows the runner (the route loads lazily). */
async function islandReady(page: Page) {
  await page.locator(`${ISLAND} .hkico-island-reading`).first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(250);
}

/** C1 core: forward map, back map and Run to the end, checked against each other and against the blocks. */
async function runnerMap(run: Run, part: string, mechanic: string) {
  const { page } = run;
  const problems: string[] = [];
  if (!await page.locator(RUNNER).first().isVisible().catch(() => false)) {
    await record(run, part, 'runner map', 'a runner beside the island', ['no runner on this step']);
    return [] as Frame[];
  }
  for (let k = 0; k < 40 && !await isDisabled(page, BACK); k++) { await page.locator(BACK).click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(150); }
  await islandReady(page);
  const forward: Frame[] = [frameOf(await facts(page))];
  await record(run, part, 'runner start', 'the runner at its first line, the island reading "Before this block" with a Position row and no Change row', [
    ...(forward[0]!.pos ? [] : ['no Position row at the start']), ...(forward[0]!.change ? ['a Change row at the first frame'] : []),
    ...(mechanic !== 'coordinates' && !forward[0]!.dir ? ['no Direction row on a coast island'] : []), ...(mechanic === 'coordinates' && forward[0]!.dir ? ['a Direction row on sc1-l1'] : []),
  ]);
  for (let k = 0; k < 40 && !await isDisabled(page, NEXT_LINE); k++) {
    await page.locator(NEXT_LINE).click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(250);
    forward.push(frameOf(await facts(page)));
    if (k === 2) await record(run, part, 'runner middle', 'the reading follows the highlighted line: Position, and Change since the previous frame', []);
  }
  // Each frame: Change = this Position minus the previous one; a block's numbers show on the next frame.
  forward.forEach((f, k) => {
    if (!f.pos) problems.push(`frame ${k}: no Position`);
    if (mechanic !== 'coordinates' && !f.dir) problems.push(`frame ${k}: no Direction`);
    const prev = forward[k - 1];
    if (k > 0 && prev?.pos && f.pos) {
      const dx = +(f.pos.x - prev.pos.x).toFixed(3), dy = +(f.pos.y - prev.pos.y).toFixed(3);
      if (!f.change) problems.push(`frame ${k}: no Change row`);
      else if (Math.abs(f.change.x - dx) > 1e-3 || Math.abs(f.change.y - dy) > 1e-3) problems.push(`frame ${k}: Change ${f.change.x},${f.change.y} but Position moved ${dx},${dy}`);
      const goTo = prev.line.match(/go to x:\s*\(?(-?[\d.]+)\)?\s*y:\s*\(?(-?[\d.]+)\)?/i);
      const changeX = prev.line.match(/change x by\s*\(?(-?[\d.]+)\)?/i);
      if (goTo && (f.pos.x !== Number(goTo[1]) || f.pos.y !== Number(goTo[2]))) problems.push(`frame ${k}: after "${prev.line}" Position is ${f.pos.x},${f.pos.y}`);
      if (changeX && Math.abs(dx - Number(changeX[1])) > 1e-3) problems.push(`frame ${k}: after "${prev.line}" x moved ${dx}`);
    }
    if (k > 0 && prev && f.i === prev.i && f.now === prev.now) problems.push(`frame ${k}: Next line did not move the runner`);
  });
  const end = forward.at(-1)!;
  await record(run, part, 'runner end', 'the last frame: the reading says "End of this run", the Position matches the last block', [
    ...problems, ...(/(End of this run|เมื่อรอบนี้ทำงานจบ)/.test(end.head) ? [] : [`end heading "${end.head}"`]),
  ], { frames: forward.length, forward });
  // Back from the end must show the same readings as forwards.
  const backProblems: string[] = [];
  for (let k = forward.length - 2; k >= 0; k--) {
    await page.locator(BACK).click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(200);
    const f = frameOf(await facts(page));
    const want = forward[k]!;
    if (f.i !== want.i || JSON.stringify(f.pos) !== JSON.stringify(want.pos) || JSON.stringify(f.change) !== JSON.stringify(want.change) || f.dir !== want.dir)
      backProblems.push(`back to frame ${k}: line ${f.i} pos ${JSON.stringify(f.pos)} change ${JSON.stringify(f.change)} dir ${f.dir} (forward: line ${want.i} pos ${JSON.stringify(want.pos)} change ${JSON.stringify(want.change)} dir ${want.dir})`);
  }
  // Run to the end from the start lands on the same end reading.
  const all = page.locator('.py-runner-controls .trace-btn').nth(2);
  if (await all.isVisible().catch(() => false)) {
    await all.click({ timeout: 5_000 }).catch(() => undefined);
    for (let k = 0; k < 40 && !await isDisabled(page, NEXT_LINE); k++) await page.waitForTimeout(250);
    await page.waitForTimeout(400);
    const f = frameOf(await facts(page));
    if (f.i !== end.i || JSON.stringify(f.pos) !== JSON.stringify(end.pos) || f.dir !== end.dir) backProblems.push(`Run to the end: line ${f.i} pos ${JSON.stringify(f.pos)} dir ${f.dir}; Next line to the end gave line ${end.i} pos ${JSON.stringify(end.pos)} dir ${end.dir}`);
  } else backProblems.push('no Run to the end button');
  await record(run, part, 'back and run to end', 'Back from the end shows each forward reading again; Run to the end from the start lands on the same end reading', backProblems);
  return forward;
}

/** Answers a choice step right: each radio in turn; for check boxes, three tries then Show me how and the marked options. */
async function passChoice(page: Page) {
  const check = page.getByRole('button', { name: CHECK }).first();
  const right = async () => (await facts(page)).verdict === 'right' || !await isDisabled(page, NEXT_TASK);
  const all = page.locator(`${RUNNER} .py-runner-controls .trace-btn`).nth(2);
  if (await all.isVisible().catch(() => false) && !await isDisabled(page, NEXT_LINE)) { await all.click().catch(() => undefined); await page.waitForTimeout(1500); }
  if (await right()) return 'open';
  const mode = await page.locator('fieldset.py-choice').first().getAttribute('data-mode').catch(() => null);
  const inputs = page.locator('fieldset.py-choice input');
  const n = await inputs.count();
  const tryAgain = async () => { const b = page.getByRole('button', { name: TRY_AGAIN }).first(); if (await b.isVisible().catch(() => false)) { await b.click().catch(() => undefined); await page.waitForTimeout(300); } };
  if (mode !== 'multi' && (await inputs.first().getAttribute('type').catch(() => null)) === 'radio') {
    for (let i = 0; i < n; i++) {
      await inputs.nth(i).check({ force: true }).catch(() => undefined);
      await check.click({ timeout: 5_000 }).catch(() => undefined);
      await page.waitForTimeout(700);
      if (await right()) return `radio ${i + 1}`;
      await tryAgain();
    }
  }
  for (let k = 0; k < 3; k++) {
    await inputs.nth(k % Math.max(1, n)).check({ force: true }).catch(() => undefined);
    await check.click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(700);
    if (await right()) return `try ${k + 1}`;
    await tryAgain();
  }
  const show = page.getByRole('button', { name: SHOW_ME }).first();
  if (await show.isVisible().catch(() => false)) { await show.click().catch(() => undefined); await page.waitForTimeout(800); }
  for (let i = 0; i < n; i++) await inputs.nth(i).setChecked(await page.locator('fieldset.py-choice li').nth(i).getAttribute('data-marked').then(v => v !== null), { force: true }).catch(() => undefined);
  await check.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(700);
  return await right() ? 'shown' : null;
}
/** A code step: Check the starter three times (Show me how opens after the third wrong Check), then Show me how. */
async function passCode(page: Page) {
  for (let k = 0; k < 3 && await isDisabled(page, NEXT_TASK); k++) {
    const check = page.locator('.pc-run-row, .py-bar, .py-actions').getByRole('button', { name: CHECK }).first();
    if (!await check.isEnabled({ timeout: 5_000 }).catch(() => false)) break;
    await check.click({ timeout: 10_000 }).catch(() => undefined);
    await page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 20_000 }).catch(() => undefined);
    await page.waitForTimeout(1200);
  }
  let show = page.locator('.pc-show').first();
  if (!await show.isVisible().catch(() => false)) show = page.getByRole('button', { name: SHOW_ME }).first();
  if (await isDisabled(page, NEXT_TASK) && await show.isVisible().catch(() => false)) { await show.click().catch(() => undefined); await page.waitForTimeout(1500); }
  return !await isDisabled(page, NEXT_TASK);
}
async function nextTask(page: Page) {
  const next = page.locator(NEXT_TASK).first();
  if (await isDisabled(page, NEXT_TASK)) return false;
  await next.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
  return true;
}

/** C2: the banner sits in the task with its name; never over the stage; a look back hides the mission. */
function bannerProblems(f: F, lookBack: boolean, title?: string) {
  const out: string[] = [];
  if (!f.code) return ['no island banner on this code step'];
  if (!f.code.inTask) out.push('the banner is not inside .py-task');
  if (!f.code.h3) out.push('the banner has no name');
  if (title && f.code.h3 !== title) out.push(`the banner names "${f.code.h3}", the island is "${title}"`);
  if (lookBack && f.code.mission) out.push(`a look back still shows the mission "${f.code.mission.slice(0, 60)}"`);
  if (!lookBack && !f.code.mission) out.push('no mission line on the current code step');
  for (const s of f.code.over) if (f.code.box && s.box && overlaps(f.code.box, s.box)) out.push(`the banner overlaps ${s.what} (${s.box.x},${s.box.y} ${s.box.w}x${s.box.h})`);
  if (f.scrollX) out.push(`sideways scroll ${f.scrollX}px`);
  return out;
}
function islandProblems(f: F, want: { mechanic: string; twoD: boolean }) {
  const out: string[] = [];
  if (f.errorCard) out.push(`error card: ${f.errorCard}`);
  if (!f.island) return [...out, 'no island on this step'];
  if (f.island.mechanic !== want.mechanic) out.push(`mechanic "${f.island.mechanic}", expected "${want.mechanic}"`);
  if (!f.island.h3 || f.island.h3 !== f.island.label) out.push(`h3 "${f.island.h3}" vs section label "${f.island.label}"`);
  if (f.island.status) out.push(`status line shown: "${f.island.status}"`);
  if (want.twoD && f.island.canvas) out.push('a 3D canvas in the island where the 2D stage is expected');
  if (want.twoD && !f.island.svg2d) out.push('no 2D stage in the island');
  if (f.island.rows.some(r => !r.noTranslate)) out.push('a reading value without translate="no"');
  if (f.scrollX) out.push(`sideways scroll ${f.scrollX}px`);
  return out;
}
async function axe(run: Run, part: string) {
  const r = await new AxeBuilder({ page: run.page }).include('.py-player').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze().catch(e => ({ violations: [{ id: `axe failed: ${msg(e)}`, nodes: [] }] }));
  const v = r.violations.map(x => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
  run.log({ gate: 'sleep1109-hkico', part, locale: run.locale, what: 'axe', size: `${run.page.viewportSize()!.width}`, ok: v.length === 0, problems: v });
  expect.soft(v, `${run.locale} ${part} axe`).toEqual([]);
  return v;
}

/** sc1-l1 at 1440: the whole C1 + C2 path, which also writes this account's progress for the other sizes. */
async function lessonOne(run: Run) {
  const { page, locale } = run;
  await open(page, L1);
  await toStep(page, 0);
  const s0 = await facts(page);
  await record(run, 'C1', 'predict step island', 'the sc1-l1 island on the first step: its name, the locked line (no route before the step is answered), no reading',
    [...(s0.island ? [] : ['no island']), ...(s0.island?.rows.length ? ['a reading before any runner'] : [])]);
  const p0 = await passChoice(page);
  if (!await nextTask(page)) await toStep(page, 1);
  await islandReady(page);
  const s1 = await facts(page);
  await record(run, 'C1', 'learn step island', 'the Learn step: the desert island stage, the reading beside the runner, the help line, no Direction row on sc1-l1',
    [...islandProblems(s1, { mechanic: 'coordinates', twoD: false }), ...(p0 ? [] : ['the predict step did not open the next step'])]);
  await axe(run, 'C1 learn');
  const map = await runnerMap(run, 'C1', 'coordinates');
  const passed = await passChoice(page);
  // Look back at the Learn step: the runner starts at its end; Back once; Answer again keeps the line and the reading.
  if (passed) await nextTask(page);
  await toStep(page, 1);
  await islandReady(page);
  const atEnd = frameOf(await facts(page));
  await page.locator(BACK).click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(250);
  const before = frameOf(await facts(page));
  const again = page.getByRole('button', { name: ANSWER_AGAIN }).first();
  const hasAgain = await again.isVisible().catch(() => false);
  if (hasAgain) { await again.click().catch(() => undefined); await page.waitForTimeout(600); }
  const after = frameOf(await facts(page));
  const want = map[before.i >= 0 ? map.findIndex(m => m.i === before.i && m.now === before.now) : -1];
  await record(run, 'C1', 'answer again', 'looking back the runner opens at its end; after Back and Answer again the runner stays on its line and the reading still matches that line', [
    ...(map.length && atEnd.i !== map.at(-1)!.i ? [`look back opened on line ${atEnd.i}, not the end ${map.at(-1)!.i}`] : []),
    ...(hasAgain ? [] : ['no Answer again button on the look back']),
    ...(after.i !== before.i ? [`Answer again moved the runner ${before.i} -> ${after.i}`] : []),
    ...(JSON.stringify(after.pos) !== JSON.stringify(before.pos) ? [`Answer again changed the reading ${JSON.stringify(before.pos)} -> ${JSON.stringify(after.pos)}`] : []),
    ...(want && JSON.stringify(want.pos) !== JSON.stringify(after.pos) ? [`reading ${JSON.stringify(after.pos)} does not match the forward map ${JSON.stringify(want.pos)}`] : []),
  ], { atEnd, before, after });
  run.log({ gate: 'sleep1109-hkico', part: 'C1', locale, what: 'see my last round', unverified: 'seePrev keeping the runner line is covered by the unit test, not driven here' });
  // Practise steps 3..5, then the fix step.
  await toStep(page, 2);
  for (let s = 2; s <= 4; s++) { await passChoice(page); if (!await nextTask(page)) await toStep(page, s + 1); }
  await page.waitForTimeout(800);
  const fix = await facts(page);
  const title = s1.island?.h3;
  await record(run, 'C2', 'fix step banner', 'the island name and the fix mission above the task, inside the task column, never over the stage or the top bar', bannerProblems(fix, false, title), { code: fix.code });
  await passCode(page);
  if (!await nextTask(page)) await toStep(page, 6);
  await page.waitForTimeout(800);
  const write = await facts(page);
  await record(run, 'C2', 'write step banner', 'the island name and the write mission above the task, never over the stage', bannerProblems(write, false, title), { code: write.code });
  await page.locator('.py-tasknav-prev').first().click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const back = await facts(page);
  await record(run, 'C2', 'look back at fix', 'a look back at the fix step: the island name stays, the mission is hidden', bannerProblems(back, true, title), { code: back.code });
  return title;
}

/** Another size, after the 1440 pass: the Learn runner map (a look back), the fix look back and the write banner. */
async function lessonOneAgain(run: Run, title?: string) {
  const { page } = run;
  await open(page, L1);
  await toStep(page, 1);
  await islandReady(page);
  const f = await facts(page);
  await record(run, 'C1', 'learn step island', 'the Learn step island and reading at this size, no sideways scroll, the reading not clipped', islandProblems(f, { mechanic: 'coordinates', twoD: false }));
  await runnerMap(run, 'C1', 'coordinates');
  await toStep(page, 5);
  await record(run, 'C2', 'look back at fix', 'the fix step looked back at: name only, never over the stage', bannerProblems(await facts(page), true, title));
  await toStep(page, 6);
  const w = await facts(page);
  await record(run, 'C2', 'write step banner', 'the write step: name and mission, never over the stage', bannerProblems(w, !!w.done, title));
}

/** C3: one coast island. The Learn runner map, See it run's last line, and the code banner naming this island. */
async function coast(run: Run, key: keyof typeof COAST, mechanic: string, query = '', full = true) {
  const { page } = run;
  await open(page, COAST[key], query);
  // The first step with a runner (Learn) is step 1 on the HKICO Scratch lessons; fall back to scanning.
  let idx = 1;
  await toStep(page, idx);
  for (let k = 0; k < 8 && !await page.locator(RUNNER).first().isVisible().catch(() => false); k++) { idx = k; await toStep(page, k); }
  await islandReady(page);
  const f = await facts(page);
  await record(run, `C3 ${key}`, `island${query ? ` ${query}` : ''}`, `the ${key} island: its name (h3 = section label), the 2D coast stage and no 3D canvas, Position and Direction rows, plain copy that promises only what is drawn`,
    islandProblems(f, { mechanic, twoD: true }), { island: f.island });
  if (!full) return;
  await axe(run, `C3 ${key}`);
  await runnerMap(run, `C3 ${key}`, mechanic);
  // See it run on an answered choice step without a recorded runner.
  await passChoice(page);
  let saw = false;
  for (let k = 0; k < 8 && !saw; k++) {
    await toStep(page, k);
    const see = page.locator('.trace-btn.py-see-run').first();
    if (await see.isVisible().catch(() => false)) {
      await see.click().catch(() => undefined);
      await page.waitForTimeout(1200);
      const all = page.locator('.py-runner-controls .trace-btn').nth(2);
      if (await all.isVisible().catch(() => false)) await all.click().catch(() => undefined);
      for (let j = 0; j < 40 && !await isDisabled(page, NEXT_LINE); j++) await page.waitForTimeout(250);
      await islandReady(page);
      const s = await facts(page);
      const last = s.runner?.now ?? '';
      await record(run, `C3 ${key}`, 'see it run end', 'See it run plays the step on the island; its last runner line ends with the sprite\'s x, y and direction, matching the island reading and not clashing with the step text',
        [...islandProblems(s, { mechanic, twoD: true }), ...(s.runner ? [] : ['no runner after See it run'])], { now: last, rows: s.island?.rows });
      saw = true;
    }
  }
  if (!saw) run.log({ gate: 'sleep1109-hkico', part: `C3 ${key}`, locale: run.locale, what: 'see it run', unverified: 'no See it run button reached (needs an answered choice step without a runner)' });
  // The code banner names this island.
  for (const k of [5, 6]) {
    await toStep(page, k);
    const c = await facts(page);
    if (c.kind === 'code') await record(run, `C3 ${key}`, `code banner step ${k + 1}`, 'the code step banner names this island, inside the task, never over the stage', bannerProblems(c, !!c.done, f.island?.h3), { code: c.code });
  }
}

/** Python sample: See it run on a past choice step brings up a runner; Answer again hides it; leaving and coming back needs a fresh press. */
async function python(run: Run) {
  const { page, locale } = run;
  await open(page, PY1);
  // r2 (20:05): the CURRENT answered step keeps its runner by design; the fresh-press rule is for past steps. Move the
  // current step on first so step 0 becomes a past step (QA account; a progress write here is expected).
  await toStep(page, 0);
  if (await isDisabled(page, NEXT_TASK)) await passChoice(page);
  await nextTask(page);
  for (let k = 0; k < 8; k++) {
    await toStep(page, k);
    const see = page.locator('.trace-btn.py-see-run').first();
    if (!await see.isVisible().catch(() => false)) continue;
    await see.click().catch(() => undefined);
    await page.locator(RUNNER).first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined);
    const shown = await page.locator(RUNNER).first().isVisible().catch(() => false);
    const again = page.getByRole('button', { name: ANSWER_AGAIN }).first();
    let hidden: boolean | null = null;
    if (await again.isVisible().catch(() => false)) { await again.click().catch(() => undefined); await page.waitForTimeout(600); hidden = !await page.locator(RUNNER).first().isVisible().catch(() => false); }
    await toStep(page, k === 0 ? 1 : 0); await toStep(page, k);
    const fresh = !await page.locator(RUNNER).first().isVisible().catch(() => false);
    await record(run, 'Python', 'see it run', 'Python See it run on a past choice step shows a runner; Answer again hides it; leaving and coming back needs a fresh press',
      [...(shown ? [] : ['no runner after See it run']), ...(hidden === false ? ['the runner stayed after Answer again'] : []), ...(fresh ? [] : ['the runner came back without a press'])], { step: k, hidden });
    return;
  }
  run.log({ gate: 'sleep1109-hkico', part: 'Python', locale, what: 'see it run', unverified: `no past choice step with See it run on hkico-py1-l1 for ${USER}` });
}

const MECH = { l2: 'heading', l3: 'repeat', l4: 'variables' } as const;

for (const locale of ['en', 'th'] as const) {
  test(`Sleep1109 HKICO islands C1 + C2 + C3, four sizes, ${locale}`, async ({ browser }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-hkico');
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(45 * 60_000);
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    const run = await watched(context, info, locale);
    await run.page.setViewportSize({ width: 1440, height: 900 });
    await signIn(run.page, locale, USER);
    const title = await guard(lessonOne(run), 15 * 60_000, 'sc1-l1 at 1440').catch(e => { run.log({ gate: 'sleep1109-hkico', part: 'C1', locale, skipped: msg(e) }); expect.soft(msg(e), 'sc1-l1 1440').toBe(''); return undefined; });
    for (const [width, height] of SIZES.slice(1)) {
      await run.page.setViewportSize({ width, height });
      await guard(lessonOneAgain(run, title), 6 * 60_000, `sc1-l1 at ${width}`).catch(e => { run.log({ gate: 'sleep1109-hkico', part: 'C1', locale, size: width, skipped: msg(e) }); expect.soft(msg(e), `sc1-l1 ${width}`).toBe(''); });
    }
    for (const [width, height] of [[1440, 900], [390, 844]] as const) {
      await run.page.setViewportSize({ width, height });
      for (const key of ['l2', 'l3', 'l4'] as const) await guard(coast(run, key, MECH[key], '', width === 1440), 6 * 60_000, `${key} at ${width}`).catch(e => { run.log({ gate: 'sleep1109-hkico', part: `C3 ${key}`, locale, size: width, skipped: msg(e) }); expect.soft(msg(e), `${key} ${width}`).toBe(''); });
    }
    await run.page.setViewportSize({ width: 1440, height: 900 });
    await guard(python(run), 4 * 60_000, 'python').catch(e => run.log({ gate: 'sleep1109-hkico', part: 'Python', locale, skipped: msg(e) }));
    await context.close();
  });

  test(`Sleep1109 HKICO islands: 2D, reduced motion and dark, ${locale}`, async ({ browser }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-hkico');
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(20 * 60_000);
    const base = { baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' };
    const variants = [['2d', {}, '?scratch=2d'], ['reduced', { reducedMotion: 'reduce' as const }, ''], ['dark', { colorScheme: 'dark' as const }, '']] as const;
    for (const [name, extra, query] of variants) {
      const context = await browser.newContext({ ...base, ...extra });
      const run = await watched(context, info, locale);
      run.n = name === '2d' ? 60 : name === 'reduced' ? 70 : 80;
      await run.page.setViewportSize({ width: 1440, height: 900 });
      await signIn(run.page, locale, USER);
      for (const [width, height] of [[1440, 900], [390, 844]] as const) {
        await run.page.setViewportSize({ width, height });
        await guard((async () => {
          await open(run.page, L1, query);
          await toStep(run.page, 1);
          await islandReady(run.page);
          const f = await facts(run.page);
          const twoD = name !== 'dark';
          await record(run, `C1 ${name}`, 'learn step island', `${name}: the sc1-l1 island ${twoD ? 'on the 2D stage, no 3D canvas' : 'in the dark theme, text readable'}, the reading present`,
            [...islandProblems(f, { mechanic: 'coordinates', twoD }), ...(f.island?.rows.length ? [] : ['no reading'])]);
          if (name === 'dark') await axe(run, 'C1 dark');
          await toStep(run.page, 5);
          await record(run, `C2 ${name}`, 'fix step banner', `${name}: the fix step banner, never over the stage`, bannerProblems(await facts(run.page), true));
          await coast(run, 'l3', MECH.l3, query, false);
        })(), 6 * 60_000, `${name} at ${width}`).catch(e => { run.log({ gate: 'sleep1109-hkico', part: name, locale, size: width, skipped: msg(e) }); expect.soft(msg(e), `${name} ${width}`).toBe(''); });
      }
      await context.close();
    }
  });
}
