import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';
import { capture } from './support';

// Hotfix gate (Relief, 1 Nov; OWNER APPROVAL 10:2x "Run blocks without eval"): on the hosted site the CSP
// (script-src 'self' 'wasm-unsafe-eval', no 'unsafe-eval') stopped every Blockly and Scratch Run and Check, because
// courses/posn/src/blocks/run.ts ran the generated JavaScript with new Function. Local tests used the dev server, which
// sends no CSP. Run with playwright.csp.config.ts (a production build served with the hosted headers): for demo.qa.all,
// each HKICO Blockly and Scratch lesson is walked from step 1 with Next as a learner would, up to the first block code
// step: Next line / Run to the end on each step's program, the answer key's options and Check on each choice step, then
// on the code step (fix) Run, Skip to the end, Check, and the free workspace's Run. Later code steps need blocks built
// by hand; run.ts unit tests cover those programs. Fails on any CSP violation or CSP console message, any "blocks stopped
// with an error" / "ran too long" text, or a code step with no verdict after Check. Every check is soft; each problem is
// a row in checks.jsonl and on its picture. CSP_LOCALES (default th,en) and CSP_LESSONS (comma ids) narrow a run.

const USER = 'demo.qa.all';
const IDS = (prefix: string, name: string) => [1, 2, 3, 4].map(n => ({ id: `${prefix}-0000-4000-8000-00000000010${n}`, name: `${name} ${n}` }));
const ALL = [...IDS('f1600000', 'HKICO Blockly'), ...IDS('f1700000', 'HKICO Scratch')];
const LESSONS = process.env.CSP_LESSONS ? ALL.filter(l => process.env.CSP_LESSONS!.split(',').includes(l.id)) : ALL;
const LOCALES = (process.env.CSP_LOCALES || 'th,en').split(',') as Locale[];
const STOPPED = /stopped with an error|หยุดเพราะเกิดข้อผิดพลาด|ran too long|ทำงานนานเกินไป/;
const CSP_TEXT = /Content Security Policy|unsafe-eval|Refused to (evaluate|load|connect|execute|create)/i;
const RUN = /^(Run|รัน)$/;
const FAST = /^(Skip to the end|ข้ามไปตอนจบ|Run to the end|รันจนจบ)/;
const NEXT_LINE = /^(Next line|บรรทัดถัดไป)/;
const AGAIN = /^(Answer again|ตอบอีกครั้ง|Try again|ลองอีกครั้ง)/;
const CHECK = /^(Check|ตรวจ)/;
const MINE = /^(Copy my step|คัดลอกบล็อกจากข้อนี้)/;

const facts = (page: Page) => page.evaluate(() => {
  const text = (el: Element | null | undefined, n = 200) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const player = document.querySelector('.py-player');
  return {
    kind: player?.getAttribute('data-kind') ?? null, blocks: player?.getAttribute('data-blocks') ?? null,
    title: text(document.querySelector('.py-step :is(h1,h2,h3)') ?? document.querySelector('#main-content h1'), 90),
    verdict: document.querySelector('.py-tray .py-verdict[data-verdict]')?.getAttribute('data-verdict') ?? null,
    stopped: [...document.querySelectorAll('#main-content [role=alert], .block-sandbox-error, .py-tray, .pc-goal')].map(e => text(e, 160)).filter(Boolean),
    goal: text(document.querySelector('.pc-goal'), 160), tray: text(document.querySelector('.py-tray'), 200),
    notOpen: text(document.querySelector('.data-state[role="status"], .data-state[role="alert"]'), 120) || null,
  };
});
type Facts = Awaited<ReturnType<typeof facts>>;

const visibleButton = (page: Page, scope: string, name: RegExp) => page.locator(scope).getByRole('button', { name }).locator('visible=true').first();
async function press(page: Page, scope: string, name: RegExp, wait = 900) {
  const button = visibleButton(page, scope, name);
  if (!await button.isVisible().catch(() => false) || !await button.isEnabled().catch(() => false)) return false;
  await button.click({ timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(wait);
  return true;
}
/** Check on what is in the step now: '' once a verdict shows, else why not. */
async function pressCheck(page: Page) {
  await press(page, '#main-content', AGAIN, 400);
  const check = page.locator('.pc-run-row, .py-bar, .py-actions, .py-tasknav').getByRole('button', { name: CHECK }).locator('visible=true').first();
  if (!await check.isEnabled({ timeout: 5_000 }).catch(() => false)) return 'Check not enabled';
  await check.click({ timeout: 10_000 }).catch(() => undefined);
  return page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 20_000 }).then(() => '', () => 'no verdict after Check');
}

/** The answer key's choice steps in lesson order (the first five steps of every HKICO Blockly/Scratch lesson, before fix). */
const keyed = (id: string) => {
  const file = join(process.cwd(), 'courses/posn/pysteps-keys', `hkico-${id.startsWith('f1600000') ? 'bl1' : 'sc1'}-l${id.slice(-1)}.json`);
  const key = JSON.parse(readFileSync(file, 'utf8')) as { answers: Record<string, string>; code: { fix?: { cases?: { input?: string[] }[] } } };
  return { choices: Object.values(key.answers).map(letters => letters.split(',')), input: (key.code.fix?.cases?.[0]?.input ?? []).join('\n') };
};
/** Ticks exactly the keyed options (li order is a..e), Check, and returns the verdict. */
async function answer(page: Page, letters: string[]) {
  await press(page, '#main-content', AGAIN, 500);
  const items = page.locator('.py-choice > ul > li');
  for (let k = 0; k < await items.count(); k++) {
    const want = letters.includes('abcde'[k]);
    const on = (await items.nth(k).getAttribute('data-picked')) !== null;
    if (want !== on) { await items.nth(k).locator('label').click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(150); }
  }
  const checked = await pressCheck(page);
  await page.waitForTimeout(600);
  return { checked, verdict: (await facts(page)).verdict };
}
/** Next (the task bar's, or the step's own) once it is open; false when there is none. */
async function next(page: Page) {
  const button = page.locator('[data-testid="hkico-next-task"]:not([aria-disabled]), button.py-next:not([disabled])').locator('visible=true').first();
  if (!await button.isVisible({ timeout: 3_000 }).catch(() => false)) return false;
  await button.click({ timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  return true;
}

type Watch = { csp: string[] };
async function lessonWalk(page: Page, info: TestInfo, locale: Locale, lesson: { id: string; name: string }, watch: Watch) {
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const log = (row: object) => appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify(row)}\n`);
  const width = page.viewportSize()!.width;
  const key = keyed(lesson.id);
  await page.goto(`/learn/lesson/${lesson.id}`, { timeout: 60_000 });
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await settle(page);
  // Back to step 1 on the lesson map (it is always open), then forward with Next as a learner would: a fresh learner
  // and one who already passed the choice steps both walk every step up to the first block code step (fix).
  const first = page.locator('button.py-map-pick').first();
  if (!await first.isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  if (await first.isVisible().catch(() => false)) { await first.click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(1200); }
  let codeSteps = 0, sandbox = false, n = 0, choiceAt = 0;
  const pull = async (cspBefore: number) => {
    await page.waitForTimeout(300);
    return watch.csp.slice(cspBefore);
  };
  for (let i = 0; i < 8 && !codeSteps; i++) {
    n++;
    let before = watch.csp.length;
    const start = await facts(page);
    const done: string[] = [];
    const problems: string[] = [];
    if (start.kind === 'code' && start.blocks) {
      codeSteps++;
      if (await press(page, '.py-player', RUN, 2500)) done.push('Run');
      if (await press(page, '.py-player', FAST, 1500)) done.push('Skip to the end');
      await page.waitForTimeout(1500);
      const ran = await facts(page);
      const stopped = ran.stopped.filter(t => STOPPED.test(t));
      if (stopped.length) problems.push(`after Run: ${stopped.join(' | ')}`);
      const checked = await pressCheck(page);
      done.push('Check');
      if (checked) problems.push(checked);
      // The step's own Run and Check apart from the free workspace: on the broken build Check judged a program that
      // never ran (Blockly "screen still empty", Scratch x: 0 where the sprite starts at 100).
      const own = await pull(before);
      if (own.length) problems.push(`CSP on the step's Run/Check: ${[...new Set(own)].join(' | ').slice(0, 300)}`);
      done.push(`after Check: ${(await facts(page)).goal.slice(0, 120)}`);
      before = watch.csp.length;
      if (!sandbox && await press(page, '#main-content', /^(Try it freely|ลองเล่นอิสระ)/, 1200)) {
        sandbox = true;
        await press(page, '.block-sandbox', MINE, 600);
        // A Blockly step with a prompt block shows an input box here; give it the key's first case, as a child would.
        const input = page.locator('.block-sandbox-input textarea').first();
        if (key.input && await input.isVisible().catch(() => false)) { await input.fill(key.input); done.push(`free workspace input ${key.input.replace(/\n/g, ',')}`); }
        if (await press(page, '.block-sandbox', RUN, 2500)) done.push('free workspace Run');
        await press(page, '.block-sandbox', FAST, 1500);
        const free = await page.locator('.block-sandbox-error').allInnerTexts().catch(() => [] as string[]);
        if (free.length) problems.push(`free workspace: ${free.join(' | ').slice(0, 160)}`);
        done.push(`free workspace screen: ${(await page.locator('.block-sandbox-screen').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 80)}`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    } else {
      // The step's program (shown block by block): Next line twice, then Run to the end, before the question.
      for (let k = 0; k < 2; k++) if (await press(page, '.py-player', NEXT_LINE, 700)) done.push('Next line');
      if (await press(page, '.py-player', FAST, 2500)) done.push('Run to the end');
      else if (await press(page, '.py-player', RUN, 2500)) done.push('Run');
      if (start.kind === 'choice') {
        const letters = key.choices[choiceAt++] ?? [];
        if (start.verdict !== 'right' && letters.length) {
          const { checked, verdict } = await answer(page, letters);
          done.push(`keyed ${letters.join(',')} + Check`);
          if (checked) problems.push(checked);
          else if (verdict !== 'right') problems.push(`keyed answer ${letters.join(',')} got verdict ${verdict}`);
        } else done.push(start.verdict === 'right' ? 'already right' : 'no key');
      }
    }
    const end: Facts = await facts(page);
    const stoppedEnd = end.stopped.filter(t => STOPPED.test(t));
    if (stoppedEnd.length && !problems.some(p => p.startsWith('after Run'))) problems.push(`stopped: ${stoppedEnd.join(' | ').slice(0, 200)}`);
    if (end.notOpen) problems.push(`not open: ${end.notOpen}`);
    const csp = await pull(before);
    if (csp.length) problems.push(`CSP: ${[...new Set(csp)].join(' | ').slice(0, 300)}`);
    const nn = String(i + 1).padStart(2, '0');
    log({ gate: 'hotfix-csp', locale, lesson: lesson.id, name: lesson.name, step: i + 1, size: width, kind: start.kind, blocks: start.blocks,
      title: start.title, done, verdict: end.verdict, goal: end.goal, tray: end.tray, ok: problems.length === 0, problems });
    if ((start.kind === 'code' && start.blocks) || problems.length) {
      await capture(page, info, { id: `${locale}-${lesson.id.slice(0, 4) === 'f160' ? 'blockly' : 'scratch'}${lesson.name.slice(-1)}-${nn}-${width}`, fullPage: false,
        title: `${lesson.name} · step ${i + 1} (${start.kind}${start.blocks ? `, ${start.blocks}` : ''}) · ${done.join(', ')} · ${width}px · ${locale === 'en' ? 'English' : 'ไทย'}`,
        check: `Expected: under the hosted CSP the blocks run (no "stopped with an error"), Check shows a verdict, no CSP message. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : `as expected (verdict ${end.verdict ?? 'none'}${end.goal ? `; ${end.goal}` : ''})`}` }).catch(() => undefined);
    }
    expect.soft(problems, `${locale} ${lesson.name} step ${i + 1}`).toEqual([]);
    if (start.kind === 'code' && start.blocks) break;
    if (!await next(page)) { log({ gate: 'hotfix-csp', locale, lesson: lesson.id, name: lesson.name, step: i + 1, size: width, stuck: 'Next not open', title: start.title }); break; }
  }
  log({ gate: 'hotfix-csp', locale, lesson: lesson.id, name: lesson.name, size: width, summary: true, steps: n, codeSteps, sandbox });
  expect.soft(n, `${locale} ${lesson.name}: lesson map steps`).toBeGreaterThan(0);
  expect.soft(codeSteps, `${locale} ${lesson.name}: block code steps reached`).toBeGreaterThan(0);
}

for (const locale of LOCALES) for (const lesson of LESSONS) {
  test(`hotfix CSP · ${lesson.name} · ${locale}`, async ({ page }, info) => {
    const watch: Watch = { csp: [] };
    await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error(`CSPV ${e.violatedDirective} ${e.blockedURI}`)));
    page.on('console', m => { const t = m.text(); if (/^CSPV /.test(t) || CSP_TEXT.test(t)) watch.csp.push(t.slice(0, 160)); });
    page.on('pageerror', e => { if (CSP_TEXT.test(e.message) || /EvalError/.test(e.message)) watch.csp.push(`pageerror ${e.message.slice(0, 160)}`); });
    await signIn(page, locale, USER);
    await lessonWalk(page, info, locale, lesson, watch);
  });
}