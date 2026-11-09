import { test, expect, type Page, type BrowserContext, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';

// Relief G1b live gate (10 Nov): Claude's G1b da212c13 (Pong's desert trail on hkico-bl1-l1, Relief 02:03 items 1-5) on
// the H8+G1b candidate. One learner (demo.qa.all), so the steps run in order:
//  T  Thai, normal motion: the first trail at 1440 / 834 / 390, then one wrong Check (the gust picture is taken while it
//     blows, animations on).
//  E  English, reduced motion (flat trail at every size, so the dots can be measured): wrong Checks give one gust each
//     (item 2); a reload gives none; a return to a step already wrong gives none; each right step walks Pong one dot
//     (item 1: the leg moves with the verdict on screen); the code steps: three wrong Checks then Show me how give a ring
//     dot (shown); the Challenge completes the lesson and Pong stands beside the place, never over it (item 3); the dot
//     sizes and shapes (item 4); the 390 trail is a full-width band above Pong's line (item 5).
//  A  Thai and English after completion: the arrived trail at 1440 and 390, the live line. The fix and write steps need a
//     built Blockly program and Show me how keeps Next locked, so E stops at the fix step; A runs on its own
//     (G1B_PARTS=A, G1B_N0=<last shot>) after a data step marks demo.qa.all's own bl1-l1 progress complete.
//  F  Forced colours (item 4): the shapes still tell the states.
// Item 1's late code Check (a right Check that ends while the pupil looks back) needs a right Blockly program, which this
// run cannot build; it is logged as not proven live (unit tests: trek.test.ts heldSteps, PyStepsPlayer.code.test.ts).
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-g1b-trail'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-g1b-trail.review.ts --project=desktop --workers=1

const USER = 'demo.qa.all';
const BL1 = 'f1600000-0000-4000-8000-000000000101';
const CHECK = /^(Check|ตรวจ)/;
const TRY_AGAIN = /^(Try again|ลองอีกครั้ง)/;
const SHOW_ME = /^(Show me how|ให้ดูวิธี|ดูวิธี)/;
const NEXT_TASK = '[data-testid="hkico-next-task"]';
const SIZES = [[1440, 900], [834, 1112], [390, 844]] as const;

const guard = <T>(work: Promise<T>, ms: number, what: string) => Promise.race([work,
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} still running after ${ms / 1000}s`)), ms))]);
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');

type Run = { page: Page; info: TestInfo; locale: Locale; tag: string; errors: string[] };
// G1B_N0 continues the numbering of an earlier pack; G1B_PARTS picks the parts (T,E,A,F) for a run after a data step.
let n = Number(process.env.G1B_N0 ?? 0);
const parts = new Set((process.env.G1B_PARTS ?? 'T,E,A,F').split(','));
const dir = () => process.env.REVIEW_DIR!;
const log = (row: object) => appendFileSync(join(dir(), 'checks.jsonl'), `${JSON.stringify({ gate: 'sleep1109-g1b-trail', ...row })}\n`);

/** Counts every sand gust the page mounts (TrailStage keys the gust span by its count, so each new gust is a new node). */
async function counted(context: BrowserContext) {
  await context.addInitScript(() => {
    (window as unknown as { __gusts: number }).__gusts = 0;
    new MutationObserver(list => {
      for (const m of list) for (const node of m.addedNodes) {
        if (node instanceof Element && (node.matches('.trek-gust') || node.querySelector('.trek-gust'))) (window as unknown as { __gusts: number }).__gusts += 1;
      }
    }).observe(document, { childList: true, subtree: true });
  });
}
async function start(context: BrowserContext, info: TestInfo, locale: Locale, tag: string): Promise<Run> {
  await counted(context);
  const page = await context.newPage();
  const run: Run = { page, info, locale, tag, errors: [] };
  page.on('pageerror', e => run.errors.push(String(e.message).slice(0, 200)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, locale, USER);
  return run;
}

async function open(page: Page) {
  await guard(page.goto(`/learn/lesson/${BL1}`, { timeout: 60_000 }), 65_000, 'page.goto');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await guard(settle(page), 20_000, 'settle').catch(() => undefined);
  await page.waitForTimeout(800);
}
async function toStep(page: Page, index: number) {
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
  for (let k = 0; k < 6; k++) {
    const q = Number(((await items.nth(j).locator('.py-map-count').textContent().catch(() => '')) ?? '').split('/')[0]);
    if (!q || q - 1 === off) break;
    if (q - 1 < off) { if (!await nextTask(page)) break; }
    else { await prev(page); }
  }
  return true;
}
const isDisabled = (page: Page, sel: string) => page.locator(sel).first().getAttribute('aria-disabled').then(v => v === 'true', () => true);
async function nextTask(page: Page) {
  if (await isDisabled(page, NEXT_TASK)) return false;
  await page.locator(NEXT_TASK).first().click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(1000);
  return true;
}
async function prev(page: Page) {
  await page.locator('.py-tasknav-prev').first().click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(1000);
}
async function foldTray(page: Page) {
  const t = page.locator('.py-tray-toggle[aria-expanded="true"]').first();
  if (await t.isVisible().catch(() => false)) { await t.click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(400); }
}
const verdict = (page: Page) => page.locator('.py-tray .py-verdict[data-verdict]').first().getAttribute('data-verdict', { timeout: 2_000 }).catch(() => null);

/** The trail as drawn: its mode, the dots (leg, size, centre), the place, Pong, the 390 band, the live line, the gusts. */
const trail = (page: Page) => page.evaluate(() => {
  const r = (el: Element | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 ? { x: +b.left.toFixed(1), y: +b.top.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) } : null; };
  const t = document.querySelector('.py-scene-flat.trek');
  const scene = document.querySelector('.py-scene');
  const flat = document.querySelector('.trek-flat');
  const place = document.querySelector('.trek-place');
  const before = scene ? getComputedStyle(scene, '::before') : null;
  return {
    W: innerWidth, mode: t?.getAttribute('data-trail') ?? null, box: r(t), scene: r(scene), say: r(document.querySelector('.py-say')),
    dots: [...document.querySelectorAll('.trek-dot')].map(d => ({ leg: d.getAttribute('data-leg'), ...r(d)! })),
    place: r(place), placeBorder: place ? getComputedStyle(place).borderTopStyle : null, pong: r(document.querySelector('.trek-pong')),
    arrived: flat ? flat.hasAttribute('data-arrived') : null,
    live: [...document.querySelectorAll('p.trace-sr[aria-live]')].map(p => (p.textContent ?? '').trim()).find(s => /Pong|ป๋อง/.test(s)) ?? null,
    gusts: (window as unknown as { __gusts?: number }).__gusts ?? 0,
    before: before && before.content !== 'none' ? { h: before.height, display: before.display, position: before.position } : null,
    sideways: Math.max(0, document.documentElement.scrollWidth - innerWidth),
  };
});
type T = Awaited<ReturnType<typeof trail>>;
const mid = (b: { x: number; w: number }) => b.x + b.w / 2;
const legsOf = (t: T) => t.dots.filter(d => d.leg !== 'start');
const walkedOf = (t: T) => legsOf(t).filter(d => d.leg !== 'ahead').length;

/** What must hold on any flat trail. */
function problemsOf(t: T): string[] {
  const out: string[] = [];
  if (!t.box) return ['no trail in the lesson scene'];
  if (t.sideways) out.push(`sideways page scroll ${t.sideways}px`);
  if (t.mode !== 'flat') return out;
  const legs = legsOf(t);
  for (const d of legs) {
    const want = d.leg === 'ahead' ? 6 : 12;
    if (Math.abs(d.w - want) > 0.6) out.push(`${d.leg} dot is ${d.w}px, not ${want}px`);
  }
  if (t.place && t.dots.length) {
    const xs = [...t.dots.map(mid), mid(t.place)];
    const gaps = xs.slice(1).map((x, i) => x - xs[i]!);
    if (Math.max(...gaps) - Math.min(...gaps) > 1.5) out.push(`dots not evenly spaced (gaps ${gaps.map(g => g.toFixed(1)).join(', ')})`);
  }
  if (t.pong && t.place) {
    if (t.arrived) {
      if (t.pong.x + t.pong.w > t.place.x - 2) out.push(`Pong's box overlaps the place (Pong right ${(t.pong.x + t.pong.w).toFixed(1)}, place left ${t.place.x})`);
      if (t.placeBorder !== 'solid') out.push(`arrived place border is ${t.placeBorder}, not solid`);
    } else {
      const at = t.dots[walkedOf(t)];
      if (at && Math.abs(mid(t.pong) - mid(at)) > 3) out.push(`Pong stands at x ${mid(t.pong).toFixed(1)}, not on dot ${walkedOf(t)} (x ${mid(at).toFixed(1)})`);
      if (t.placeBorder !== 'dashed') out.push(`place border is ${t.placeBorder} before arrival, not dashed`);
    }
  }
  if (t.W <= 600 && t.scene) {
    if (Math.abs(t.box.w - t.scene.w) > 2) out.push(`phone trail is ${t.box.w}px wide in a ${t.scene.w}px scene, not full width`);
    // trek.css: min-height 56px; a code step's scene slot is taller by design (pysteps.css keeps the slot's heights).
    if (t.box.h < 55) out.push(`phone trail band is ${t.box.h}px high, under the 56px floor`);
    if (t.box.y - t.scene.y > 4) out.push(`blank band of ${(t.box.y - t.scene.y).toFixed(1)}px above the trail`);
    if (t.say && t.say.y < t.box.y + t.box.h - 1) out.push('Pong\'s line overlaps the trail band');
  }
  return out;
}

/** One numbered picture of the scene, with its row in checks.jsonl and manifest.jsonl. */
async function shot(run: Run, part: string, what: string, expected: string, problems: string[], t: T | null, moving = false) {
  const { page, info, locale } = run;
  const { width, height } = page.viewportSize()!;
  if (run.errors.length) problems.push(`page errors: ${run.errors.join(' | ')}`);
  run.errors.length = 0;
  n += 1;
  const nn = String(n).padStart(2, '0');
  const id = `${locale}-${nn}-${part}-${what.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40)}-${width}`;
  const file = `${info.project.name}/${id}.png`;
  mkdirSync(join(dir(), info.project.name), { recursive: true });
  // The app's page tour can open after a resize (phones): close it as a child would, so it never covers the trail.
  for (let i = 0; i < 3 && await page.locator('.page-tour').count().catch(() => 0); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
  if (!moving) {
    await foldTray(page);
    await page.locator('.py-scene').first().scrollIntoViewIfNeeded({ timeout: 3_000 }).catch(() => undefined);
  }
  await page.screenshot({ path: join(dir(), file), animations: moving ? 'allow' : 'disabled' }).catch(() => undefined);
  const check = `Expected: ${expected}. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'as expected'}`;
  appendFileSync(join(dir(), 'manifest.jsonl'), `${JSON.stringify({ id, title: `${nn} · ${part} · ${what} · ${width}x${height} · ${lang(locale)}`, check, project: info.project.name, file })}\n`);
  log({ n: nn, part, locale, what, size: `${width}x${height}`, ok: problems.length === 0, problems, mode: t?.mode, legs: t ? legsOf(t).map(d => d.leg) : null, arrived: t?.arrived, gusts: t?.gusts, live: t?.live, file });
  expect.soft(problems, `${locale} ${part} ${what} ${width}`).toEqual([]);
}
async function sizes(run: Run, part: string, what: string, expected: string, extra: (t: T) => string[] = () => []) {
  for (const [w, h] of SIZES) {
    await run.page.setViewportSize({ width: w, height: h });
    await run.page.waitForTimeout(900);
    const t = await trail(run.page);
    await shot(run, part, what, expected, [...problemsOf(t), ...extra(t)], t);
  }
  await run.page.setViewportSize({ width: 1440, height: 900 });
  await run.page.waitForTimeout(500);
}

/** One wrong Check on a choice step: picks options from the last one up until the verdict is not right. */
async function wrongChoice(page: Page) {
  const inputs = page.locator('fieldset.py-choice input');
  const count = await inputs.count();
  for (let i = count - 1; i >= 0; i--) {
    const again = page.getByRole('button', { name: TRY_AGAIN }).first();
    if (await again.isVisible().catch(() => false)) { await again.click().catch(() => undefined); await page.waitForTimeout(300); }
    if (await inputs.nth(i).isDisabled().catch(() => true)) continue;
    await inputs.nth(i).check({ force: true }).catch(() => undefined);
    await page.getByRole('button', { name: CHECK }).first().click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(150);
    const v = await verdict(page);
    if (v && v !== 'right') return { option: i, verdict: v };
    if (v === 'right') return { option: i, verdict: v };
  }
  return null;
}
/** Passes a choice step: tries each option; Show me how after three wrong tries. */
async function passChoice(page: Page) {
  const check = page.getByRole('button', { name: CHECK }).first();
  const right = async () => (await verdict(page)) === 'right' || !await isDisabled(page, NEXT_TASK);
  // A copy step runs the program line by line first (the runner's Run all), as sleep1109-hkico.review.ts does.
  const all = page.locator('section.py-runner .py-runner-controls .trace-btn').nth(2);
  if (await all.isVisible().catch(() => false) && !await isDisabled(page, 'section.py-runner .py-runner-controls .trace-btn.primary')) { await all.click().catch(() => undefined); await page.waitForTimeout(1500); }
  if (await right()) return 'open';
  const inputs = page.locator('fieldset.py-choice input');
  const count = await inputs.count();
  const mode = await page.locator('fieldset.py-choice').first().getAttribute('data-mode').catch(() => null);
  const tryAgain = async () => { const b = page.getByRole('button', { name: TRY_AGAIN }).first(); if (await b.isVisible().catch(() => false)) { await b.click().catch(() => undefined); await page.waitForTimeout(300); } };
  if (mode !== 'multi' && (await inputs.first().getAttribute('type').catch(() => null)) === 'radio') {
    for (let i = 0; i < count; i++) {
      await tryAgain();
      await inputs.nth(i).check({ force: true }).catch(() => undefined);
      await check.click({ timeout: 5_000 }).catch(() => undefined);
      await page.waitForTimeout(800);
      if (await right()) return `option ${i + 1}`;
    }
  }
  for (let k = 0; k < 3; k++) {
    await tryAgain();
    await inputs.nth(k % Math.max(1, count)).check({ force: true }).catch(() => undefined);
    await check.click({ timeout: 5_000 }).catch(() => undefined);
    await page.waitForTimeout(800);
    if (await right()) return `try ${k + 1}`;
  }
  await tryAgain();
  const show = page.getByRole('button', { name: SHOW_ME }).first();
  if (await show.isVisible().catch(() => false)) { await show.click().catch(() => undefined); await page.waitForTimeout(800); }
  for (let i = 0; i < count; i++) await inputs.nth(i).setChecked(await page.locator('fieldset.py-choice li').nth(i).getAttribute('data-marked').then(v => v !== null), { force: true }).catch(() => undefined);
  await check.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  return await right() ? 'shown' : null;
}
async function codeCheck(page: Page) {
  const check = page.locator('.pc-run-row, .py-bar, .py-actions').getByRole('button', { name: CHECK }).first();
  if (!await check.isEnabled({ timeout: 5_000 }).catch(() => false)) return false;
  await check.click({ timeout: 10_000 }).catch(() => undefined);
  await page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(1200);
  return true;
}
async function showMe(page: Page) {
  const bulb = page.locator('.lesson-hint-btn[aria-expanded="false"]').first();
  if (await bulb.isVisible().catch(() => false)) { await bulb.click().catch(() => undefined); await page.waitForTimeout(500); }
  const show = page.locator('.pc-show').first();
  if (!await show.isVisible().catch(() => false)) return false;
  await show.click().catch(() => undefined);
  await page.waitForTimeout(1800);
  await page.keyboard.press('Escape').catch(() => undefined);
  return true;
}

test('G1b trail live gate', async ({ browser }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-g1b-trail');
  test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
  test.setTimeout(30 * 60_000);
  mkdirSync(dir(), { recursive: true });
  const base = { baseURL: info.project.use.baseURL };

  // T: Thai, normal motion, the first trail and one wrong Check while the gust blows.
  if (parts.has('T')) {
    const context = await browser.newContext({ ...base, locale: 'th-TH' });
    const run = await start(context, info, 'th', 'T');
    await open(run.page);
    await toStep(run.page, 0);
    const first = await trail(run.page);
    log({ part: 'T', note: 'trail on opening', legs: legsOf(first).map(d => d.leg), arrived: first.arrived, mode: first.mode, live: first.live });
    const fresh = walkedOf(first) === 0 && !first.arrived;
    await sizes(run, 'T', 'first trail', 'Pong at the start dot, 8 small ahead dots, the dashed oasis place at the end; 1440 may show the 3D desert; 390 a 56px full-width band above Pong\'s line',
      t => (fresh && t.mode === 'flat' && walkedOf(t) !== 0 ? [`${walkedOf(t)} legs walked on a fresh lesson`] : []));
    if (!fresh) log({ part: 'T', unverified: 'the lesson was not fresh for demo.qa.all: wrong-try and walk checks run on what is open' });
    const before = (await trail(run.page)).gusts;
    const wrong = await wrongChoice(run.page);
    const during = await trail(run.page);
    await shot(run, 'T', 'wrong check gust', 'one sand gust sweeps over the trail; Pong stays where he was',
      [...(wrong?.verdict === 'right' ? ['the first option tried was right: no wrong try'] : []), ...(during.gusts - before !== 1 && wrong?.verdict !== 'right' ? [`${during.gusts - before} gusts after one wrong Check, not 1`] : [])], during, true);
    await context.close();
  }

  // E: English, reduced motion: the flat trail through the whole lesson.
  if (parts.has('E')) {
    const context = await browser.newContext({ ...base, locale: 'en-GB', reducedMotion: 'reduce' });
    const run = await start(context, info, 'en', 'E');
    const { page } = run;
    await open(page);
    await toStep(page, 0);
    await sizes(run, 'E', 'flat trail on opening', 'flat at every size: square start dot, small dots ahead, dashed place; dots evenly spaced with the place one more step on');

    // Item 2: one gust per new wrong try; none on a reload.
    let g0 = (await trail(page)).gusts;
    const w1 = await wrongChoice(page);
    let t = await trail(page);
    const p1: string[] = [];
    if (w1?.verdict === 'right') p1.push('the option tried was right: no wrong try to test');
    else if (t.gusts - g0 !== 1) p1.push(`${t.gusts - g0} gusts after the first wrong Check, not 1`);
    g0 = t.gusts;
    const w2 = await wrongChoice(page);
    t = await trail(page);
    if (w2 && w2.verdict !== 'right' && t.gusts - g0 !== 1) p1.push(`${t.gusts - g0} gusts after the second wrong Check, not 1`);
    if (walkedOf(t) !== 0 && !t.arrived) p1.push(`Pong walked ${walkedOf(t)} legs on a wrong Check`);
    await shot(run, 'E', 'two wrong checks', 'one gust per wrong Check (2 in all); Pong stays at the start', [...p1, ...problemsOf(t)], t);
    await page.reload();
    await open(page);
    await page.waitForTimeout(1500);
    t = await trail(page);
    await shot(run, 'E', 'reload after wrong', 'no gust on the reload (count 0); the trail as before', [...(t.gusts !== 0 ? [`${t.gusts} gusts on a reload`] : []), ...problemsOf(t)], t);

    // Item 1: each right step walks Pong one dot, with the verdict on screen.
    for (let s = 0; s < 5; s++) {
      if (s > 0 && !await nextTask(page)) { log({ part: 'E', step: s + 1, unverified: 'Next locked' }); break; }
      const was = walkedOf(await trail(page));
      const how = await passChoice(page);
      await page.waitForTimeout(900);
      t = await trail(page);
      const p: string[] = [...problemsOf(t)];
      if (!how) p.push('the step did not pass');
      else if (how !== 'open' && walkedOf(t) !== was + 1) p.push(`walked ${was} -> ${walkedOf(t)} after a right verdict, not +1`);
      if (s === 0 || s === 2) await shot(run, 'E', `step ${s + 1} right`, `Pong walks to dot ${s + 1} as the right verdict shows; that leg is a big filled dot (a ring if the answer was shown)`, p, t);
      else log({ part: 'E', step: s + 1, how, ok: p.length === 0, problems: p, legs: legsOf(t).map(d => d.leg) });
      if (s === 2) {
        await sizes(run, 'E', 'trail part way', 'three legs walked; Pong on dot 3 at every size; 390 band full width, Pong\'s line below it');
      }
    }

    // Item 2 on a code step, and the return to a step already wrong.
    if (await nextTask(page)) {
      g0 = (await trail(page)).gusts;
      await codeCheck(page);
      t = await trail(page);
      const p: string[] = [];
      if (t.gusts - g0 !== 1) p.push(`${t.gusts - g0} gusts after a wrong code Check, not 1`);
      g0 = t.gusts;
      await prev(page);
      await nextTask(page);
      t = await trail(page);
      if (t.gusts !== g0) p.push(`${t.gusts - g0} gusts on returning to a step already wrong`);
      await shot(run, 'E', 'fix step wrong then back', 'one gust for the wrong Check; none on going back and returning', [...p, ...problemsOf(t)], t);
      await codeCheck(page); await codeCheck(page);
      const was = walkedOf(await trail(page));
      const shown = await showMe(page);
      await page.waitForTimeout(900);
      t = await trail(page);
      const q: string[] = [...problemsOf(t)];
      if (!shown) q.push('Show me how was not offered after three wrong Checks');
      else if (walkedOf(t) !== was + 1 || legsOf(t)[was]?.leg !== 'shown') q.push(`after Show me how: walked ${was} -> ${walkedOf(t)}, leg ${legsOf(t)[was]?.leg}`);
      await shot(run, 'E', 'fix step shown', 'Show me how after three wrong Checks: Pong walks one dot, that leg is a ring (shown)', q, t);
      log({ part: 'E', unverified: 'item 1 late code Check (right Check ending while looking back): needs a right Blockly program; covered by unit tests only' });
    }
    if (await nextTask(page)) {
      for (let k = 0; k < 3; k++) await codeCheck(page);
      await showMe(page);
      await page.waitForTimeout(900);
      t = await trail(page);
      log({ part: 'E', step: 7, legs: legsOf(t).map(d => d.leg), problems: problemsOf(t) });
    }
    // Item 3: the Challenge completes the lesson; Pong beside the place.
    if (await nextTask(page)) {
      const how = await passChoice(page);
      await page.waitForTimeout(1500);
      t = await trail(page);
      await shot(run, 'E', 'challenge right arrived', 'the lesson is complete: every dot walked, the place solid green, Pong beside it (not over it)',
        [...(!how ? ['the Challenge did not pass'] : []), ...(!t.arrived ? ['not arrived after the Challenge'] : []), ...problemsOf(t)], t);
    } else log({ part: 'E', unverified: 'Challenge not reached (Next locked)' });
    await context.close();
  }

  // A: after completion, Thai and English, normal motion.
  // The code steps (fix, write) need a built Blockly program to pass and Show me how keeps Next locked (it only shows the
  // model), so a run from a fresh start stops at the fix step. A is run after a data step that marks demo.qa.all's own
  // bl1-l1 progress complete (G1B_PARTS=A,F; %TEMP%\claude\g1b-fresh\complete.sql, original rows backed up beside it).
  for (const locale of parts.has('A') ? ['th', 'en'] as const : [] as const) {
    const context = await browser.newContext({ ...base, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    const run = await start(context, info, locale, 'A');
    await open(run.page);
    for (const [w, h] of [[1440, 900], [390, 844]] as const) {
      await run.page.setViewportSize({ width: w, height: h });
      await run.page.waitForTimeout(1200);
      const t = await trail(run.page);
      const want = locale === 'th' ? /ป๋องถึง/ : /Pong reached/;
      await shot(run, 'A', 'lesson complete', 'Pong beside the solid green place; the live line says he reached the oasis',
        [...problemsOf(t), ...(t.live && !want.test(t.live) ? [`live line: ${t.live}`] : []), ...(t.mode === 'flat' && !t.arrived ? ['not arrived on a completed lesson'] : [])], t);
    }
    await context.close();
  }

  // F: forced colours (reduced motion keeps the flat trail).
  if (parts.has('F')) {
    const context = await browser.newContext({ ...base, locale: 'en-GB', forcedColors: 'active', reducedMotion: 'reduce' });
    const run = await start(context, info, 'en', 'F');
    await open(run.page);
    await toStep(run.page, 2);
    await sizes(run, 'F', 'forced colours', 'system colours; dots, ring, square start and place still differ by shape and size');
    await context.close();
  }
});
