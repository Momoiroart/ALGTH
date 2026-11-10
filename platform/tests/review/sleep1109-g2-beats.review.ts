import { test, expect, type Page, type BrowserContext, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';

// Relief G2 + G3 live gate (10 Nov): Claude's G2 3e450e7b (Pong acts each run line on the desert trail: carry, nod, tilt,
// lap, speak, wobble; the print bubble hangs at his head, the box sign at his paws) and G3 f1fb0eb1 (the same oasis trail on
// hkico-bl1-l2 to bl1-l4), on the candidate Sleep1109 10c50e16 + 3e450e7b + f1fb0eb1.
// One learner (demo.qa.all, bl1-l1 already complete, so every step is open). Each scenario walks bl1-l1's steps, steps
// every runner (choice-step runner, See it run, a code step's replay) line by line, and reads per line: the scene's
// data-actor-beat, the trail mode, Pong's data-beat / data-alt / running animation / rotate, the print bubble and the box
// sign against Pong and the scene, and how many times Pong's still was mounted (a line acts once; a resize never re-acts).
//  A  EN 1440x900, motion on (3D desert where the browser draws it)
//  B  EN 390x844, motion on (flat), plus a resize on one line: no re-act
//  C  TH 390x844, reduced motion: no move, a False test and an error keep a lean
//  D  TH 1440x900, Graphics Lite (algth.lite=1): flat at 1440, moves kept
//  E  EN 1366x657, motion on: the short scene (one chip row) keeps the beats in the row
//  G  G3: bl1-l2, bl1-l3, bl1-l4 at EN 1440 and TH 390: the oasis trail, one leg per step, Pong acting the first runner
//  P  G4 + G5 + G6: hkico-py1..py5 first lesson and final at EN 1440 and TH 390: camp / supply tent / oasis / Nana's
//     workshop / sand-boat yard, the end icon
//  H  H8c at 360x740 EN + TH: bl1-l1 step 1 "Looking back" clear of the folded chip; py1-l4 step 1 card shows Done when
// Every flat run also checks notes o1 (Pong's holder is not mounted again while lines run) and o2 (the settled 6deg lean).
// G2_OLD=1 runs the same walk on the old build (no G2) for the Old | New pictures: it records and shoots, checks nothing.
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-g2-beats'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-g2-beats.review.ts --project=desktop --workers=1

const USER = 'demo.qa.all';
const LESSONS = { l1: 'f1600000-0000-4000-8000-000000000101', l2: 'f1600000-0000-4000-8000-000000000102', l3: 'f1600000-0000-4000-8000-000000000103', l4: 'f1600000-0000-4000-8000-000000000104' } as const;
const OLD = process.env.G2_OLD === '1';
const parts = new Set((process.env.G2_PARTS ?? 'A,B,C,D,E,G').split(','));
const MOVE: Record<string, string> = { var: 'carry', 'test:true': 'nod', 'test:false': 'tilt', round: 'lap', print: 'speak', error: 'wobble' };
const kindOf = (actor: string | null) => (!actor ? 'idle' : actor.startsWith('var:') ? 'var' : actor.startsWith('round:') ? 'round' : actor);

const guard = <T>(work: Promise<T>, ms: number, what: string) => Promise.race([work,
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} still running after ${ms / 1000}s`)), ms))]);
const dir = () => process.env.REVIEW_DIR!;
const log = (row: object) => appendFileSync(join(dir(), 'checks.jsonl'), `${JSON.stringify({ gate: 'sleep1109-g2-beats', old: OLD, ...row })}\n`);

type Run = { page: Page; info: TestInfo; locale: Locale; part: string; motion: boolean; errors: string[]; shotKinds: Set<string> };

/** Counts every time Pong's flat still is mounted (TrailStage keys it by the line, so a new line is a new node). */
async function counted(context: BrowserContext) {
  await context.addInitScript(() => {
    (window as unknown as { __pongs: number }).__pongs = 0;
    new MutationObserver(list => {
      for (const m of list) for (const node of m.addedNodes) {
        if (node instanceof Element && (node.matches('.trek-pong') || node.querySelector('.trek-pong'))) (window as unknown as { __pongs: number }).__pongs += 1;
        // dd58f601 (note o1): the holder that walks Pong along the trail; a new line must not mount it again (no jump).
        if (node instanceof Element && (node.matches('.trek-pong-at') || node.querySelector('.trek-pong-at'))) {
          const w = window as unknown as { __holders?: number }; w.__holders = (w.__holders ?? 0) + 1;
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });
}
async function start(context: BrowserContext, info: TestInfo, locale: Locale, part: string, motion: boolean, lite = false): Promise<Run> {
  await counted(context);
  context.setDefaultTimeout(15_000); // the config sets no action timeout: a hidden button must not stall the run
  if (lite) await context.addInitScript(() => { try { localStorage.setItem('algth.lite', '1'); } catch { /* storage blocked */ } });
  const page = await context.newPage();
  const run: Run = { page, info, locale, part, motion, errors: [], shotKinds: new Set() };
  page.on('pageerror', e => run.errors.push(String(e.message).slice(0, 200)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, locale, USER);
  return run;
}
async function open(page: Page, lesson: string) {
  await guard(page.goto(`/learn/lesson/${lesson}`, { timeout: 60_000 }), 65_000, 'page.goto');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
  await page.waitForTimeout(1200);
}
async function closeTour(page: Page) {
  for (let i = 0; i < 3 && await page.locator('.page-tour').count().catch(() => 0); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
}
async function toStep(page: Page, index: number) {
  await closeTour(page);
  const items = page.locator('nav.py-map > ol > li');
  if (!await items.first().isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const counts = await items.locator('.py-map-count').allTextContents().catch(() => [] as string[]);
  let j = -1, off = 0, acc = 0;
  for (let i = 0; i < counts.length; i++) { const c = Number(counts[i]!.split('/').pop()) || 1; if (index < acc + c) { j = i; off = index - acc; break; } acc += c; }
  if (j < 0) return false;
  const pick = items.nth(j).locator('button.py-map-pick');
  if (!await pick.isVisible().catch(() => false)) return false;
  await pick.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  for (let k = 0; k < 8; k++) {
    const q = Number(((await items.nth(j).locator('.py-map-count').textContent().catch(() => '')) ?? '').split('/')[0]);
    if (!q || q - 1 === off) break;
    if (q - 1 < off) {
      const next = page.locator('[data-testid="hkico-next-task"]').first();
      if ((await next.getAttribute('aria-disabled').catch(() => 'true')) === 'true') return false;
      await next.click({ timeout: 5_000 }).catch(() => undefined);
    } else await page.locator('.py-tasknav-prev').first().click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(900);
  }
  return true;
}
const stepCount = (page: Page) => page.locator('nav.py-map > ol > li .py-map-count').allTextContents()
  .then(c => c.reduce((s, x) => s + (Number(x.split('/').pop()) || 1), 0)).catch(() => 0);

/** The scene as drawn on this line. */
const probe = (page: Page) => page.evaluate(() => {
  const r = (el: Element | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 ? { x: +b.left.toFixed(1), y: +b.top.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) } : null; };
  const scene = document.querySelector('.py-scene');
  const trek = document.querySelector('.py-scene-flat.trek');
  const pong = document.querySelector('.trek-pong');
  const cs = pong ? getComputedStyle(pong) : null;
  const box = (sel: string) => { const el = document.querySelector(sel); if (!el) return null; const s = getComputedStyle(el); return { ...r(el), wun: el.getAttribute('data-wun'), display: s.display, position: s.position, text: (el.textContent ?? '').trim().slice(0, 40) }; };
  const html = document.documentElement;
  return {
    W: innerWidth, H: innerHeight, actor: scene?.getAttribute('data-actor-beat') ?? null, three: scene?.hasAttribute('data-three') ?? false,
    trail: trek?.getAttribute('data-trail') ?? null, place: trek?.getAttribute('data-place') ?? null, scene: r(scene), trek: r(trek),
    dots: document.querySelectorAll('.trek-dot').length, canvas: !!trek?.querySelector('canvas'),
    pong: r(pong), beat: pong?.getAttribute('data-beat') ?? null, alt: pong?.hasAttribute('data-alt') ?? false,
    anim: cs?.animationName ?? null, rotate: cs?.rotate ?? null, scale: cs?.scale ?? null,
    print: box('.beat-print'), sign: box('.beat-sign'), chips: r(document.querySelector('.scene-beat')),
    mounts: (window as unknown as { __pongs?: number }).__pongs ?? 0,
    holders: (window as unknown as { __holders?: number }).__holders ?? 0, holder: r(document.querySelector('.trek-pong-at')),
    placeIcon: document.querySelector('.trek-place svg')?.getAttribute('class') ?? null,
    reduced: html.hasAttribute('data-reduced'), lite: html.hasAttribute('data-lite'),
    sideways: Math.max(0, html.scrollWidth - innerWidth),
  };
});
type P = Awaited<ReturnType<typeof probe>>;

/** What must hold on this line (G2). */
function problemsOf(p: P, run: Run, settled = true): string[] {
  const out: string[] = [];
  if (OLD) return out;
  if (!p.trek) return ['no trail in the lesson scene'];
  if (p.sideways) out.push(`sideways page scroll ${p.sideways}px`);
  const want = MOVE[kindOf(p.actor)];
  if (p.trail === 'flat') {
    if (!p.pong) return [...out, 'no Pong still on the flat trail'];
    if ((p.beat ?? undefined) !== want) out.push(`Pong's beat is ${p.beat ?? 'none'} for line ${p.actor}, not ${want ?? 'none'}`);
    const moving = run.motion && !p.reduced;
    if (want && moving && p.anim !== `trek-${want}`) out.push(`motion on: Pong runs animation ${p.anim}, not trek-${want}`);
    if (!moving && p.anim && p.anim !== 'none') out.push(`reduced motion: Pong still runs ${p.anim}`);
    // Note o2 (dd58f601): with motion on, the settled pose (the move is over by then) keeps the 6deg lean too.
    if ((!moving || settled) && (want === 'tilt' || want === 'wobble')) {
      const deg = Math.abs(parseFloat(p.rotate ?? '0'));
      if (Math.abs(deg - 6) > 0.6) out.push(`${moving ? 'settled' : 'still'} pose for ${want}: rotate ${p.rotate}, not a 6deg lean`);
    }
  }
  const tall = (p.scene?.h ?? 0) > 150 && (p.chips?.h ?? 0) > 150;
  if (p.pong && p.scene && p.trail === 'flat') {
    const headX = p.pong.x + p.pong.w * 0.57, sRight = p.scene.x + p.scene.w;
    if (p.print && p.print.display !== 'none' && p.print.w) {
      const px = p.print.x ?? 0;
      if (px + p.print.w > sRight + 1) out.push(`print bubble cut at the scene's right edge (bubble right ${(px + p.print.w).toFixed(1)}, scene right ${sRight.toFixed(1)})`);
      if (tall && p.print.position === 'absolute' && (px < p.pong.x - 12 || px > headX + 40)) out.push(`print bubble at x ${px}, not at Pong's head (head x ${headX.toFixed(1)})`);
    }
    if (p.sign && p.sign.display !== 'none' && p.sign.w && tall && p.sign.position === 'absolute') {
      const sx = p.sign.x ?? 0, mid = sx + p.sign.w / 2;
      if (sx < p.scene.x - 1 || sx + p.sign.w > sRight + 1) out.push('box sign outside the scene');
      else if (Math.abs(mid - headX) > Math.max(14, p.sign.w / 2)) out.push(`box sign centre ${mid.toFixed(1)} not at Pong's paws (x ${headX.toFixed(1)})`);
    }
  }
  if (p.trail === '3d' && p.trek) {
    const t = p.trek, inside = ({ x = 0, y = 0, w = 0, h = 0 }: { x?: number; y?: number; w?: number; h?: number }) => x >= t.x - 1 && y >= t.y - 1 && x + w <= t.x + t.w + 1 && y + h <= t.y + t.h + 1;
    if (p.print && p.print.display !== 'none' && p.print.w && !inside(p.print)) out.push('3D trail: print bubble outside the trail box');
    if (p.sign && p.sign.display !== 'none' && p.sign.w && !inside(p.sign)) out.push('3D trail: box sign outside the trail box');
  }
  return out;
}

async function shot(run: Run, id: string, title: string, expected: string, problems: string[], p: P | null, moving = false) {
  const { page, info, locale } = run;
  const { width, height } = page.viewportSize()!;
  if (run.errors.length) problems.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  const name = `${run.part}-${locale}-${id}-${width}${moving ? '-mid' : ''}`;
  const file = `${info.project.name}/${name}.png`;
  mkdirSync(join(dir(), info.project.name), { recursive: true });
  await closeTour(page);
  if (!moving) {
    await page.locator('.py-tray-toggle[aria-expanded="true"]').first().click({ timeout: 2_000 }).catch(() => undefined);
    // H keeps the page where the learner has it (the H8c checks are about that spot).
    if (run.part !== 'H') await page.locator('.py-scene').first().scrollIntoViewIfNeeded({ timeout: 3_000 }).catch(() => undefined);
  }
  await page.screenshot({ path: join(dir(), file), animations: moving ? 'allow' : 'disabled' }).catch(() => undefined);
  const check = `Expected: ${expected}. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'as expected'}`;
  appendFileSync(join(dir(), 'manifest.jsonl'), `${JSON.stringify({ id: name, title: `${run.part} · ${title} · ${width}x${height} · ${locale === 'en' ? 'English' : 'ไทย'}`, check, project: info.project.name, file })}\n`);
  log({ shot: name, part: run.part, locale, size: `${width}x${height}`, ok: problems.length === 0, problems, p, file });
  if (!OLD) expect.soft(problems, `${run.part} ${locale} ${name}`).toEqual([]);
}

const EXPECT: Record<string, string> = {
  carry: 'Pong hops with the box (a changed box); the box sign at his paws', nod: 'Pong nods with two small hops (a True test)',
  tilt: 'Pong leans back (a False test) and keeps a 6deg lean', lap: 'Pong turns on the spot (a new round)',
  speak: 'Pong breathes out (a print); the print bubble at his head, inside the scene', wobble: 'Pong shakes (an error) and keeps a 6deg lean',
};

/** One line: probe, check, log; the first line of each kind gets its pictures (mid-move with motion on, then settled). */
async function onLine(run: Run, where: string, at: number) {
  const { page } = run;
  await page.waitForTimeout(run.motion ? 160 : 350);
  const mid = run.motion ? await probe(page) : null;
  const kind = kindOf((mid ?? await probe(page)).actor);
  const want = MOVE[kind];
  const first = want && !run.shotKinds.has(kind);
  if (first && run.motion) await shot(run, `${where}-l${at}-${want}`, `${where} line ${at + 1}: ${want}, mid-move`, EXPECT[want]!, problemsOf(mid!, run, false), mid, true);
  await page.waitForTimeout(run.motion ? 750 : 0);
  const p = await probe(page);
  const problems = problemsOf(p, run);
  if (mid) {
    if (mid.actor === p.actor && p.mounts !== mid.mounts && p.trail === 'flat' && mid.trail === 'flat') problems.push(`Pong mounted again on the same line (${mid.mounts} -> ${p.mounts})`);
  }
  if (first) { run.shotKinds.add(kind); await shot(run, `${where}-l${at}-${want}`, `${where} line ${at + 1}: ${want}, settled`, `${EXPECT[want]}; settled, the bubble/sign placed`, problems, p); }
  else log({ part: run.part, locale: run.locale, where, line: at, actor: p.actor, beat: p.beat, anim: p.anim, rotate: p.rotate, trail: p.trail, ok: problems.length === 0, problems, print: p.print, sign: p.sign, pong: p.pong, scene: p.scene, chips: p.chips });
  if (!OLD && !first) expect.soft(problems, `${run.part} ${run.locale} ${where} line ${at}`).toEqual([]);
  return p;
}

const disabled = (page: Page, sel: string) => page.locator(sel).first().getAttribute('aria-disabled').then(v => v === 'true', () => true);
/** Steps a LineRunner (a choice step's runner or See it run) from line 1 to the end. */
async function walkRunner(run: Run, where: string) {
  const { page } = run;
  const controls = page.locator('.py-runner-controls').first();
  if (!await controls.isVisible().catch(() => false)) return 0;
  const pause = controls.getByRole('button', { name: /^(Pause|หยุด)/ });
  if (await pause.isVisible().catch(() => false)) await pause.click().catch(() => undefined);
  const back = controls.locator('.trace-btn').first(), fwd = controls.locator('.trace-btn.primary');
  for (let k = 0; k < 40 && !await disabled(page, '.py-runner-controls .trace-btn'); k++) { await back.click().catch(() => undefined); await page.waitForTimeout(60); }
  let at = 0;
  await onLine(run, where, at);
  for (; at < 30 && !await disabled(page, '.py-runner-controls .trace-btn.primary'); ) { await fwd.click().catch(() => undefined); at += 1; await onLine(run, where, at); }
  return at + 1;
}
/** A code step: Run, then the replay's Next line to the end. */
async function walkCode(run: Run, where: string) {
  const { page } = run;
  const runBtn = page.locator('.pc-run-row, .py-bar, .py-actions').getByRole('button', { name: /^(Run|รัน)(?!.*(end|จบ))/ }).first();
  if (!await runBtn.isEnabled({ timeout: 5_000 }).catch(() => false)) { log({ part: run.part, where, unverified: 'no Run button on the code step' }); return 0; }
  await runBtn.click().catch(() => undefined);
  await page.locator('.pc-replay').first().waitFor({ timeout: 20_000 }).catch(() => undefined);
  const group = page.locator('.pc-replay').first();
  if (!await group.isVisible().catch(() => false)) { log({ part: run.part, where, unverified: 'no replay after Run' }); return 0; }
  const pause = group.getByRole('button', { name: /^(Pause|หยุด)/ });
  if (await pause.isVisible().catch(() => false)) await pause.click().catch(() => undefined);
  const btns = group.locator('.trace-btn');
  for (let k = 0; k < 40 && (await btns.first().getAttribute('aria-disabled')) !== 'true'; k++) { await btns.first().click().catch(() => undefined); await page.waitForTimeout(60); }
  let at = 0;
  await onLine(run, where, at);
  for (; at < 30 && (await btns.last().getAttribute('aria-disabled')) !== 'true'; ) { await btns.last().click().catch(() => undefined); at += 1; await onLine(run, where, at); }
  return at + 1;
}

/** Every step of a lesson: its runner, else See it run, else (a code step) Run and the replay. */
async function walkLesson(run: Run, tag: string, only?: number) {
  const { page } = run;
  const total = await stepCount(page);
  log({ part: run.part, locale: run.locale, lesson: tag, steps: total });
  for (let s = 0; s < total; s++) {
    if (only !== undefined && s !== only) continue;
    if (!await toStep(page, s)) {
      const nav = await page.locator('nav.py-map').first().evaluate(el => ({ visible: !!(el as HTMLElement).offsetParent, html: el.outerHTML.replace(/\s+/g, ' ').slice(0, 900) })).catch(() => null);
      log({ part: run.part, lesson: tag, step: s + 1, unverified: 'step not reachable', nav });
      continue;
    }
    const where = `${tag}-s${s + 1}`;
    const before = await probe(page);
    let lines = await walkRunner(run, where);
    // Note o1: walking a runner's lines never mounts Pong's holder again on the flat trail (a jump back to the start).
    const after = await probe(page);
    if (!OLD && lines && before.trail === 'flat' && after.trail === 'flat' && after.holders !== before.holders) {
      const q = [`Pong's holder mounted again while the lines ran (${before.holders} -> ${after.holders}): he would jump`];
      log({ part: run.part, locale: run.locale, where, ok: false, problems: q });
      expect.soft(q, `${run.part} ${run.locale} ${where} holder`).toEqual([]);
    }
    if (!lines) {
      const see = page.locator('button.py-see-run').first();
      if (await see.isVisible().catch(() => false)) { await see.click().catch(() => undefined); await page.waitForTimeout(600); lines = await walkRunner(run, `${where}-seen`); }
    }
    if (!lines && await page.locator('.pc-run-row, .pc-editor, .block-editor').first().isVisible().catch(() => false)) lines = await walkCode(run, `${where}-code`);
    log({ part: run.part, locale: run.locale, lesson: tag, step: s + 1, lines });
  }
}

test('G2 + G3 beats live gate', async ({ browser }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-g2-beats');
  test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
  test.setTimeout(60 * 60_000);
  mkdirSync(dir(), { recursive: true });
  const base = { baseURL: info.project.use.baseURL };
  const scenarios = [
    { part: 'A', locale: 'en' as Locale, size: [1440, 900], motion: true, lite: false },
    { part: 'B', locale: 'en' as Locale, size: [390, 844], motion: true, lite: false },
    { part: 'C', locale: 'th' as Locale, size: [390, 844], motion: false, lite: false },
    { part: 'D', locale: 'th' as Locale, size: [1440, 900], motion: true, lite: true },
    { part: 'E', locale: 'en' as Locale, size: [1366, 657], motion: true, lite: false },
  ];
  for (const sc of scenarios) {
    if (!parts.has(sc.part)) continue;
    const context = await browser.newContext({ ...base, locale: sc.locale === 'th' ? 'th-TH' : 'en-GB', reducedMotion: sc.motion ? 'no-preference' : 'reduce' });
    const run = await start(context, info, sc.locale, sc.part, sc.motion, sc.lite);
    await run.page.setViewportSize({ width: sc.size[0]!, height: sc.size[1]! });
    await open(run.page, LESSONS.l1);
    const first = await probe(run.page);
    log({ part: sc.part, note: 'on opening', trail: first.trail, three: first.three, lite: first.lite, reduced: first.reduced, scene: first.scene });
    await walkLesson(run, 'bl1-l1');
    // B: a resize on a line never acts the line again.
    if (sc.part === 'B' && !OLD && await toStep(run.page, 1)) {
      const where = 'bl1-l1-s2-resize';
      if (await walkRunner(run, where)) {
        const a = await probe(run.page);
        await run.page.setViewportSize({ width: 414, height: 860 }); await run.page.waitForTimeout(700);
        await run.page.setViewportSize({ width: 390, height: 844 }); await run.page.waitForTimeout(700);
        const b = await probe(run.page);
        const p = b.actor === a.actor && b.mounts !== a.mounts ? [`Pong acted again after a resize (${a.mounts} -> ${b.mounts} mounts)`] : [];
        await shot(run, 'bl1-l1-s2-resize', 'after a resize on the last line', 'the same line, Pong not mounted again (no second move)', [...p, ...problemsOf(b, run)], b);
      }
    }
    await context.close();
  }
  // G: G3, the other Blockly lessons.
  if (parts.has('G')) {
    for (const [locale, w, h] of [['en', 1440, 900], ['th', 390, 844]] as const) {
      const context = await browser.newContext({ ...base, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
      const run = await start(context, info, locale, 'G', true);
      await run.page.setViewportSize({ width: w, height: h });
      for (const tag of ['l2', 'l3', 'l4'] as const) {
        await open(run.page, LESSONS[tag]);
        await toStep(run.page, 0);
        const total = await stepCount(run.page);
        const p = await probe(run.page);
        const q: string[] = [];
        if (!OLD) {
          if (!p.trek) q.push('no trail in the lesson scene');
          if (p.place !== 'oasis') q.push(`trail place ${p.place}, not oasis`);
          if (p.trail === 'flat' && p.dots !== total + 1) q.push(`${p.dots} dots for ${total} steps (want a start dot + one per step)`);
          if (p.sideways) q.push(`sideways page scroll ${p.sideways}px`);
        }
        run.shotKinds.clear();
        await shot(run, `bl1-${tag}-open`, `bl1-${tag} opened`, `the oasis trail in the lesson scene, ${total} legs, Pong at his place on it`, q, p);
        await walkLesson(run, `bl1-${tag}`, 0);
        await walkLesson(run, `bl1-${tag}`, 1);
      }
      await context.close();
    }
  }
  // P: G4 1c927c5e + G5 53a37d73, the Python trails: module 1 to camp (Tent icon), module 2 to the supply tent (Package),
  // module 3 to the oasis (TreePalm); a first lesson and the module's final each, at EN 1440 (3D where drawn) and TH 390.
  if (parts.has('P')) {
    const PY = [
      ['py1-l1', '101', 'camp', 'lucide-tent'], ['py1-final', '106', 'camp', 'lucide-tent'],
      ['py2-l1', '201', 'tent', 'lucide-package'], ['py2-final', '205', 'tent', 'lucide-package'],
      ['py3-l1', '301', 'oasis', 'lucide-tree-palm'], ['py3-final', '306', 'oasis', 'lucide-tree-palm'],
      // G6 71b313c7: module 4 to Nana's workshop (Wrench), module 5 to the sand-boat yard (Sailboat).
      ['py4-l1', '401', 'nana', 'lucide-wrench'], ['py4-final', '406', 'nana', 'lucide-wrench'],
      ['py5-l1', '501', 'yard', 'lucide-sailboat'], ['py5-final', '506', 'yard', 'lucide-sailboat'],
    ] as const;
    const LANDMARK: Record<string, string> = { camp: 'lantern post', tent: 'teal tent with crates', oasis: 'oasis', nana: 'workbench, toolbox and the brass gear', yard: 'sand-boat hull with its sail up' };
    for (const [locale, w, h] of [['en', 1440, 900], ['th', 390, 844]] as const) {
      const context = await browser.newContext({ ...base, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
      const run = await start(context, info, locale, 'P', true);
      await run.page.setViewportSize({ width: w, height: h });
      for (const [tag, n, place, icon] of PY) {
        await open(run.page, `f1500000-0000-4000-8000-000000000${n}`);
        await toStep(run.page, 0);
        const total = await stepCount(run.page);
        const p = await probe(run.page);
        const q: string[] = [];
        if (!OLD) {
          if (!p.trek) q.push('no trail in the lesson scene');
          else {
            if (p.place !== place) q.push(`trail place ${p.place}, not ${place}`);
            if (p.trail === 'flat' && p.dots !== total + 1) q.push(`${p.dots} dots for ${total} steps (want a start dot + one per step)`);
            if (p.trail === 'flat' && !(p.placeIcon ?? '').includes(icon)) q.push(`end icon ${p.placeIcon ?? 'none'}, not ${icon}`);
          }
          if (p.sideways) q.push(`sideways page scroll ${p.sideways}px`);
        }
        run.shotKinds.clear();
        await shot(run, `${tag}-open`, `hkico-${tag} opened`, `the trail to the ${place} in the lesson scene (${p.trail === '3d' ? `3D: the start camp; the ${LANDMARK[place]} stays hidden until Pong arrives (part R)` : `flat: ${total} legs, the ${icon.replace('lucide-', '')} icon at the end`}), Pong on it`, q, p);
        await walkLesson(run, tag, 0);
        await walkLesson(run, tag, 1);
      }
      await context.close();
    }
  }
  // R: the places as Pong arrives (G4/G5/G6): each module's final lesson shown as passed. demo.qa.all has not passed them, and
  // the database stays as it is: the page's own read of lesson_progress for these five lessons is answered "completed" in the
  // browser, and every write the page sends is answered in the browser and never reaches the database (each one logged).
  if (parts.has('R')) {
    const FINALS = [['py1-final', '106', 'camp'], ['py2-final', '205', 'tent'], ['py3-final', '306', 'oasis'], ['py4-final', '406', 'nana'], ['py5-final', '506', 'yard']] as const;
    const ids = FINALS.map(([, n]) => `f1500000-0000-4000-8000-000000000${n}`);
    const LANDMARK: Record<string, string> = { camp: 'the lantern post, its lamp lit', tent: 'the teal tent with crates', oasis: 'the oasis grown in round Pong', nana: "Nana's workshop: workbench, toolbox and the brass gear turned", yard: 'the sand-boat yard: hull on runners, the sail up' };
    for (const [locale, w, h] of [['en', 1440, 900], ['th', 390, 844]] as const) {
      const context = await browser.newContext({ ...base, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
      const run = await start(context, info, locale, 'R', true);
      const writes: string[] = [];
      await context.route('**/rest/v1/**', async route => {
        const req = route.request(), url = new URL(req.url());
        if (req.method() !== 'GET' && req.method() !== 'HEAD') {
          writes.push(`${req.method()} ${url.pathname.replace('/rest/v1/', '')}`);
          return route.fulfill({ status: url.pathname.includes('/rpc/') ? 200 : 204, contentType: 'application/json', body: url.pathname.includes('/rpc/') ? 'null' : '' });
        }
        const id = ids.find(each => url.pathname.endsWith('/lesson_progress') && url.search.includes(each));
        if (!id) return route.continue();
        const lesson = await route.fetch({ url: `${url.origin}/rest/v1/lessons?select=content_version&id=eq.${id}`, headers: { ...req.headers(), accept: 'application/json' } });
        const version = ((await lesson.json().catch(() => [])) as { content_version?: number }[])[0]?.content_version ?? 1;
        const row = { draft_code: null, hints_used: 0, answer_revealed: false, clean_retry_at: null, retry_started_at: null, retry_revealed: false, attempts: 1, status: 'completed', content_version: version, updated_at: new Date().toISOString() };
        const one = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(one ? row : [row]) });
      });
      await run.page.setViewportSize({ width: w, height: h });
      for (const [tag, n, place] of FINALS) {
        await open(run.page, `f1500000-0000-4000-8000-000000000${n}`);
        await closeTour(run.page);
        await run.page.waitForTimeout(7000); // the place grows in after Pong arrives (desert3d GROWN_S)
        const p = await probe(run.page);
        const arrived = await run.page.locator('.trek-flat[data-arrived]').count().catch(() => 0);
        const q: string[] = [];
        if (!p.trek) q.push('no trail in the lesson scene');
        else if (p.place !== place) q.push(`trail place ${p.place}, not ${place}`);
        if (p.trail === 'flat' && !arrived) q.push('flat trail not marked arrived');
        if (p.sideways) q.push(`sideways page scroll ${p.sideways}px`);
        log({ part: 'R', locale, lesson: tag, arrived, writesDropped: [...writes] });
        writes.length = 0;
        run.shotKinds.clear();
        await shot(run, `${tag}-arrive`, `hkico-${tag} passed, Pong arrived`, p.trail === '3d' ? `3D: ${LANDMARK[place]}, beside Pong at the trail's end` : `flat: Pong beside the ${place} icon past the last dot`, q, p);
      }
      await context.close();
    }
  }
  // H: H8c c5dd83ff on a short phone (360x740, the page opened at that size, as a learner meets it).
  //  m1 bl1-l1 step 1 looked back at: the "Looking back" note sits clear of the folded "Right!" chip, all its words in view.
  //  m2 py1-l4 step 1: the task card is not cut; its whole "Done when" line shows.
  if (parts.has('H')) {
    for (const locale of ['en', 'th'] as const) {
      const context = await browser.newContext({ ...base, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
      const run = await start(context, info, locale, 'H', true);
      await run.page.setViewportSize({ width: 360, height: 740 });
      // m1
      await open(run.page, LESSONS.l1);
      await toStep(run.page, 0);
      await run.page.waitForTimeout(900);
      const fold = run.page.locator('.py-tray-toggle[aria-expanded="true"]').first();
      if (await fold.isVisible().catch(() => false)) { await fold.click().catch(() => undefined); await run.page.waitForTimeout(700); }
      const m1 = await run.page.evaluate(() => {
        const note = document.querySelector('.py-past:not([data-round])') as HTMLElement | null;
        const chip = document.querySelector('.py-tray[data-folded]') as HTMLElement | null;
        const r = (el: HTMLElement | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
        const n = r(note), c = r(chip), q: string[] = [];
        if (!note) q.push('no "Looking back" note on step 1 looked back at');
        if (note && chip && getComputedStyle(chip).position === 'fixed') {
          const overlapX = Math.min(n!.r, c!.r) - Math.max(n!.x, c!.x), overlapY = Math.min(n!.b, c!.b) - Math.max(n!.y, c!.y);
          if (overlapX > 0 && overlapY > 0) q.push(`"Looking back" note under the folded chip by ${overlapY}px`);
        }
        if (note) {
          const span = note.querySelector('span') as HTMLElement | null;
          if (span) {
            const range = document.createRange(); range.selectNodeContents(span);
            for (const rc of range.getClientRects()) {
              const hit = document.elementFromPoint(Math.min(rc.right - 2, innerWidth - 1), rc.top + rc.height / 2);
              if (rc.bottom > innerHeight || rc.top < 0) q.push('a "Looking back" line is off the screen');
              else if (hit && !note.contains(hit)) q.push(`the end of a "Looking back" line is covered by ${hit.tagName.toLowerCase()}.${String(hit.className).split(' ')[0]}`);
            }
          }
        }
        const sx = document.documentElement.scrollWidth - innerWidth;
        if (sx > 0) q.push(`sideways page scroll ${sx}px`);
        return { q, note: n, chip: c, chipPos: chip ? getComputedStyle(chip).position : null, text: note?.innerText.trim().slice(0, 80) ?? null };
      });
      log({ part: 'H', locale, item: 'm1', ...m1 });
      run.shotKinds.clear();
      await shot(run, 'bl1-l1-s1-lookback', 'bl1-l1 step 1 looked back at, 360x740, chip folded', 'the "Looking back" note and its "Back to now" button in full, clear above the folded "Right!" chip', m1.q, null);
      // m2
      await open(run.page, 'f1500000-0000-4000-8000-000000000104');
      await toStep(run.page, 0);
      await run.page.waitForTimeout(700);
      const m2 = await run.page.evaluate(() => {
        const q: string[] = [];
        const card = document.querySelector('.py-player > .lesson-card') as HTMLElement | null;
        if (!card) return { q: ['no task card'], done: null, card: null };
        const s = getComputedStyle(card);
        if (s.overflowY !== 'visible' && card.scrollHeight > card.clientHeight + 1) q.push(`task card cut: ${card.scrollHeight}px of words in a ${card.clientHeight}px box`);
        const doneEl = [...card.querySelectorAll('p, li, dd, div')].find(e => /^(Done when|เสร็จเมื่อ)/.test(((e as HTMLElement).innerText ?? '').trim())) as HTMLElement | undefined;
        if (!doneEl) q.push('no "Done when" line on the card');
        else {
          const cb = card.getBoundingClientRect(), db = doneEl.getBoundingClientRect();
          if (db.bottom > cb.bottom + 1) q.push(`"Done when" ends ${Math.round(db.bottom - cb.bottom)}px below the card`);
        }
        return { q, done: doneEl?.innerText.trim().slice(0, 120) ?? null, card: { h: card.clientHeight, sh: card.scrollHeight, maxH: s.maxHeight, oy: s.overflowY } };
      });
      log({ part: 'H', locale, item: 'm2', ...m2 });
      const doneLoc = run.page.locator('.py-player > .lesson-card').first();
      await doneLoc.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })).catch(() => undefined);
      await run.page.waitForTimeout(300);
      run.shotKinds.clear();
      await shot(run, 'py1-l4-s1-card', 'hkico-py1-l4 step 1 at 360x740', 'the whole task card, its last "Done when" line in full (not cut)', m2.q, null);
      await context.close();
    }
  }
});
