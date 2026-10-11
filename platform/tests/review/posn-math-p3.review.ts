import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { posn2560q2, posn2560q4 } from '../../courses/posn/src/lessons/theory2560';
import { posn2562q3, posn2562q8 } from '../../courses/posn/src/lessons/theory2562';
import { posn2563q3 } from '../../courses/posn/src/lessons/theory2563';
import { posn2566eq6 } from '../../courses/posn/src/lessons/theory2566e';
import { posn2566mq1, posn2566mq4 } from '../../courses/posn/src/lessons/theory2566m';
import { deriveRounds, fill, lessonLines, lines, traceFacts } from '../../courses/posn/src/trace-core';
import { answerFacts, boxesOctal, expectedSets, setText } from '../../courses/posn/src/sets';
import { boxed } from '../../courses/posn/src/box';
import { traceCopy } from '../../courses/posn/src/copy';
import { copyFor, type PlayerCopy } from '../../courses/posn/src/components/shared';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: Claude's P3 round on the math hints (claude/posn-math-p3 193c6d3, Relief's 13:20 REVIEW): 2563
// Q3's rows under its last step, the reworded Thai steps, the locked note, numbers before chips, and the leading-0 note. PC 1440, tablet 834 and phone 390, in English and Thai. The course map and lesson
// rows come from fixtures/posn-p3-3d-student-reads.json (all 37 POSN lessons; the math changes no seed or add-on); the
// lessons are this branch's bundle. Every step's expected text is the lesson's own step filled with the run's facts, as
// the player fills it (boxed lesson and trace, traceFacts plus answerFacts). Sign-in is live, as a fresh synthetic learner
// removed after each test; every lesson write is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-math-p3 PW_PORT=<free port> pnpm review posn-math-p3.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; slug: string; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3d-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** What the player fills the steps with: the boxed lesson and trace, the rounds, traceFacts plus answerFacts. */
const player = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  const rounds = deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson));
  const facts = { ...traceFacts(shown.trace, rounds, shown.lesson.table), ...answerFacts(shown.lesson, shown.trace) };
  const rows = rounds.rows.map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson: shown.lesson, trace: shown.trace, facts, rows };
};
const copy = (locale: Locale, lesson: TraceLesson): PlayerCopy => copyFor(locale, boxed(lesson, traceOf(lesson)).lesson);
/** A step as the page reads it: the run's facts filled in, and a box (□) read as its screen-reader word. */
/** The printed rows as HelpPanel shows a {screen} step: one row per line, a · for each space in an exact-spacing lesson. */
const screenOf = (lesson: TraceLesson) => lines(traceOf(lesson).stdout, lesson.spacing).map(line => (lesson.spacing === 'exact' ? line.replace(/ /g, '·') : line)).join('\n');
const stepText = (lesson: TraceLesson, locale: Locale, hint: number, step: number) =>
  fill(lesson.hints[hint].math![step][locale].replace('{screen}', screenOf(lesson)), player(lesson).facts).replaceAll('□', traceCopy[locale].box);
const box = (lesson: TraceLesson, k: number) => (k ? `#${lesson.id}-answer-${k}` : `#${lesson.id}-answer`);
const SCOPE = "the course map and these lessons' rows are browser-mocked from the scratch-database fixture; sign-in is live, as a synthetic learner removed afterwards; every lesson write (hints included) is answered in the browser, so nothing is stored; each expected step is the lesson's own step filled with the compiled run's facts, as the player fills it.";
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  for (const lesson of reads.lessons) await page.route(`**/rest/v1/lessons?**id=eq.${lesson.id}**`, route => route.fulfill({ json: [lesson] }));
  for (const item of reads.get_my_course_map.filter(entry => entry.course_slug === 'posn' && !reads.lessons.some(lesson => lesson.id === entry.id))) {
    await page.route(`**/rest/v1/lessons?**id=eq.${item.id}**`, route => route.fulfill({ json: [{ id: item.id, slug: item.slug, kind: 'trace', content_version: 'posn-2026-09-v1' }] }));
  }
  for (const table of ['predictions', 'notebook_entries']) await page.route(`**/rest/v1/${table}?**`, route => route.fulfill({ json: [] }));
  for (const name of ['save_lesson_draft', 'save_notebook', 'record_learning_time', 'use_lesson_hint', 'record_prediction']) {
    await page.route(`**/rest/v1/rpc/${name}`, route => route.fulfill({ json: { ok: true } }));
  }
  await page.route('**/rest/v1/rpc/record_lesson_run', route => route.fulfill({ json: { attempts: 1 } }));
  await page.route('**/rest/v1/rpc/complete_lesson', route => route.fulfill({ json: { completed: true, alreadyCompleted: false, xpAwarded: 70, totalXp: 70, level: 1 } }));
}
async function signIn(page: Page, user: string, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function open(page: Page, lesson: TraceLesson, locale: Locale) {
  await page.goto(`/learn/lesson/${row(lesson).id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(row(lesson).title[locale]);
  await expect(page.locator(box(lesson, 0))).toBeAttached({ timeout: 30_000 });
}
async function revealHints(page: Page, t: PlayerCopy, from: number, to: number) {
  for (let n = from; n <= to; n++) await page.getByRole('button', { name: fill(t.revealHint, { n }) }).click();
}
/** Hand in; the first hand-in without a prediction only nudges, so it is pressed again. */
async function handIn(page: Page, attempt: number) {
  const button = page.locator('.trace-answer .trace-btn[data-primary]');
  const heading = page.locator('.trace-result h3');
  await button.click();
  if (!(await heading.filter({ hasText: new RegExp(`\\b${attempt}\\b`) }).waitFor({ timeout: 1_500 }).then(() => true, () => false))) await button.click();
  await expect(heading).toContainText(String(attempt), { timeout: 15_000 });
  const result = page.locator('.trace-result');
  await result.scrollIntoViewIfNeeded();
  return result;
}
/** Each opened hint's numbered math list, step for step, as the player fills it. */
async function checkLists(page: Page, lesson: TraceLesson, locale: Locale, opened: number) {
  const hints = page.locator('.trace-hint');
  await expect(hints).toHaveCount(opened);
  for (let k = 0; k < opened; k++) {
    const list = hints.nth(k).locator('ol.trace-math');
    await expect(list).toHaveAttribute('aria-label', fill(traceCopy[locale].mathSteps, { n: k + 1 }));
    await expect(list.locator(':scope > li')).toHaveText(lesson.hints[k].math!.map((_, s) => stepText(lesson, locale, k, s)));
  }
  return hints;
}
async function toList(hints: Locator, k: number) {
  await hints.nth(k).evaluate((element: HTMLElement) => element.scrollIntoView({ block: 'start' }));
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** How far the hint cards reach past their column, and every box around them that scrolls sideways (the page too). */
const fit = (page: Page) => page.evaluate(() => {
  const hints = document.querySelector('.trace-hints')!; const column = hints.getBoundingClientRect().right;
  const past = Math.max(...[...document.querySelectorAll('.trace-hint')].map(card => card.getBoundingClientRect().right - column));
  const scrolls: string[] = [];
  for (let node = hints.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth && getComputedStyle(node).overflowX !== 'visible') scrolls.push(`${node.tagName.toLowerCase()}.${String(node.className).split(' ')[0]} ${node.scrollWidth - node.clientWidth}px`);
  }
  const root = document.documentElement;
  return { viewport: innerWidth, pastColumn: Math.max(0, Math.round(past * 10) / 10), scrolls, pageScroll: root.scrollWidth - root.clientWidth };
});
/** Another font for the program's rows, and classic scrollbars (they take room, as Windows Chrome's do), or neither. */
const restyle = (page: Page, family: string, scrollbars: boolean) => page.evaluate(([value, bars]) => {
  document.getElementById('relief-restyle')?.remove();
  const css = `${value ? `.trace-output,.trace-echo{font-family:${value} !important}` : ''}${bars ? '::-webkit-scrollbar{width:15px;height:15px}::-webkit-scrollbar-thumb{background:#999}' : ''}`;
  if (css) document.head.append(Object.assign(document.createElement('style'), { id: 'relief-restyle', textContent: css }));
}, [family, scrollbars] as const);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence scope: ${SCOPE}`, fullPage: false });
};
/** Both hints open on a lesson: both lists checked, then hint 2's list pictured from its top. */
async function bothHints(page: Page, info: TestInfo, locale: Locale, lesson: TraceLesson, id: string, title: string, inspect: string, extra?: (hints: Locator) => Promise<void>) {
  const t = copy(locale, lesson);
  await open(page, lesson, locale);
  await revealHints(page, t, 1, 2);
  const hints = await checkLists(page, lesson, locale, 2);
  if (extra) await extra(hints);
  await toList(hints, 1);
  const last = stepText(lesson, locale, 1, lesson.hints[1].math!.length - 1);
  await shot(page, info, locale, id, title,
    `Location: /learn/lesson/${row(lesson).id}, after "${fill(t.revealHint, { n: 1 })}" and "${fill(t.revealHint, { n: 2 })}". Inspect: hint 2's numbered math steps (hint 1's are above it). ${inspect} Expected: hint 1's steps give the rule; hint 2's are the full solution, each filled from the compiled run, ending with "${last}".`);
}


/** A lesson's Thai: no code chip reads as a false equation (the 13:20 shapes): checked on the chips the page draws. */
const chipTexts = (list: Locator) => list.locator('code').allTextContents();

for (const locale of ['en', 'th'] as const) {
  test(`${locale} math P3 round: the rows, the reworded steps, the locked note and the leading-0 note`, async ({ page }, info) => {
    test.setTimeout(480_000);
    const made = freshLearner(170 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    let step = 1;
    const n = () => String(step++).padStart(2, '0');

    // 2563 Q3: hint 2's last step shows the printed rows as the worked answer does: one per line, code font, · per space.
    const rows = screenOf(posn2563q3).split('\n');
    await bothHints(page, info, locale, posn2563q3, `${n()}-2563q3-rows`, '2563 Q3: hint 2 shows the rows as printed', 'The last step, with the printed rows under its sentence, one per line. The cards stay inside their column, and nothing but the rows block scrolls sideways (measured on the phone at 390 and 375px, and in the PC side panel at 1280px with classic scrollbars, with the page font and with a monospace font 0.6em wide).', async hints => {
      const block = hints.nth(1).locator('ol.trace-math > li').last().locator('pre.trace-output');
      await expect(block).toHaveText(rows.join('\n'));
      expect(await block.evaluate(element => getComputedStyle(element).fontFamily)).toMatch(/mono|Consolas|Cascadia/i);
      // Relief's 16:54 P2: the rows block keeps the cards in their column and nothing scrolls sideways: on the phone at
      // 390 and 375px, and in the PC's side panel at 1280px with classic scrollbars; with the page's font and with a
      // monospace font 0.6em wide (as wide as an iPhone's SF Mono). The rows may scroll inside their own block.
      const size = page.viewportSize()!;
      const widths = info.project.name === 'phone' ? [390, 375] : info.project.name === 'desktop' ? [1280] : [];
      for (const family of ['', '"Courier New", monospace']) for (const width of widths) {
        await restyle(page, family, info.project.name === 'desktop');
        await page.setViewportSize({ width, height: size.height });
        await expect.poll(() => fit(page), `${width}px, ${family || 'the page font'}`).toEqual({ viewport: width, pastColumn: 0, scrolls: [], pageScroll: 0 });
      }
      await restyle(page, '', false);
      await page.setViewportSize(size);
    });

    // The reworded steps (Thai chips no longer state a false equation).
    const reworded: [TraceLesson, string, string][] = [
      [posn2566mq1, '2566mq1', 'A and B row by row'],
      [posn2566mq4, '2566mq4', 'the sets, "… 24, so A = {…}"'],
      [posn2560q2, '2560q2', 'y = 2 × n, n the number of rounds'],
      [posn2566eq6, '2566eq6', 'sum = sum + v'],
    ];
    for (const [lesson, key, what] of reworded) {
      await bothHints(page, info, locale, lesson, `${n()}-${key}-both`, `${lesson.id.replace('posn-', '')}: both hints, reworded`, `The reworded step: ${what}.`, async hints => {
        if (locale !== 'th') return;
        const chips = await chipTexts(hints.locator('ol.trace-math'));
        for (const bad of [/^y = 2$/, /^sum = 2$/, /^sum = sum$/, /^A = 1$/, /^B = 0$/]) expect(chips.filter(chip => bad.test(chip.trim())), `${key}: no chip ${bad}`).toEqual([]);
      });
    }

    // Hint 1 open: numbers before chips reworded (2560 Q4, 2562 Q8), and the locked note names its button.
    for (const lesson of [posn2560q4, posn2562q8]) {
      const t = copy(locale, lesson);
      await open(page, lesson, locale);
      await revealHints(page, t, 1, 1);
      const one = await checkLists(page, lesson, locale, 1);
      await expect(page.locator(`#${lesson.id}-answer-locked`)).toHaveText(t.showAnswerLocked);
      if (locale === 'th') {
        const text = (await one.first().locator('ol.trace-math').textContent()) ?? '';
        expect(text, `${lesson.id}: no number right before a bracketed chip`).not.toMatch(/(?:รอบที่|แถวที่|บรรทัด)\s*\d+\s*\(/);
      }
      await toList(one, 0);
      await shot(page, info, locale, `${n()}-${lesson.id.replace('posn-', '').replace('-', '')}-hint1`, `${lesson.id.replace('posn-', '')}: hint 1 alone, and the locked note`,
        `Location: /learn/lesson/${row(lesson).id} after "${fill(t.revealHint, { n: 1 })}". Inspect: hint 1's steps and the line under Show one answer. Expected: in Thai, a joining word inside each bracket after a number (for example "รอบที่ 2 (เมื่อ y = 1)"); and "${t.showAnswerLocked}" under "${t.showAnswer}".`);
    }

    // 2566e Q6's replay narration for line 5: in Thai the equation is one chip again ("sum = 0 + (-1) = -1").
    const t6 = copy(locale, posn2566eq6);
    await open(page, posn2566eq6, locale);
    await page.locator('.trace-work').getByRole('button', { name: t6.watchExample, exact: true }).click();
    const replay = page.locator('dialog.trace-replay');
    const narration = replay.locator('.trace-narration');
    const next = replay.getByRole('button', { name: t6.next, exact: true });
    for (let k = 0; k < 12 && !(((await narration.textContent()) ?? '').includes('(-1)')); k++) await next.click();
    await expect(narration).toContainText('(-1)');
    if (locale === 'th') expect(await narration.locator('code').allTextContents()).toContain('sum = 0 + (-1) = -1');
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2566eq6-line5`, '2566e Q6: the replay at line 5',
      `Location: /learn/lesson/${row(posn2566eq6).id}, "${t6.watchExample}", stepped to line 5 with x = -1. Inspect: the narration. Expected: the whole equation "sum = 0 + (-1) = -1" as one code chip in Thai (it was cut to "sum = 0").`);
    await replay.getByRole('button', { name: t6.close, exact: true }).click();

    // 2562 Q3: 'B' / 0 / 0257: the base-8 note, with no advice (257 would only wrap).
    const t3 = copy(locale, posn2562q3); const run = player(posn2562q3);
    await open(page, posn2562q3, locale);
    for (const [k, value] of ["'B'", '0', '0257'].entries()) await page.locator(box(posn2562q3, k)).fill(value);
    const result = await handIn(page, 1);
    const octal = boxesOctal(run.lesson, run.trace, ["'B'", '0', '0257'].join('\n'));
    expect(octal?.wraps).toBe(true);
    await expect(result.locator('.trace-wrap')).toHaveText([fill(t3.boxesOctal, { var: octal!.var, value: octal!.value, octal: octal!.octal ?? '', decimal: octal!.decimal })]);
    await expect(result.locator('.trace-wrap')).not.toContainText(t3.boxesOctalAdvice);
    await result.locator('.trace-wrap').scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2562q3-0257`, "2562 Q3: 'B' / 0 / 0257, the base-8 note without advice",
      `Location: /learn/lesson/${row(posn2562q3).id} after answering 'B', 0 and 0257 and "Hand in". Inspect: the note. Expected: "0257 is 175, not 257" in base 8, with no "${t3.boxesOctalAdvice}" (257 would only wrap around).`);

    // 2566m Q4's result card: the check labels. In Thai each part's number gets its word and a colon, so no number stands
    // right before the set's chip ("คำตอบข้อ 4.1: A ∩ B ถูกต้องทุกตัว"; Relief's 16:54 P3 4).
    const t4 = copy(locale, posn2566mq4); const run4 = player(posn2566mq4); const answer4 = run4.lesson.answer;
    if (answer4?.kind !== 'sets') throw new Error('2566m Q4 is a sets lesson');
    const want = expectedSets(answer4, run4.trace);
    await open(page, posn2566mq4, locale);
    const fields = page.locator('.trace-sets input');
    await fields.nth(0).fill(setText(want[0]));
    await fields.nth(1).fill('Z');
    const card = await handIn(page, 1);
    const checks4 = card.locator('.trace-checks li');
    const labels = answer4.parts.map(part => fill(t4.checkPartNumbered, { label: part.label, expr: part.expr }));
    await expect(checks4).toHaveText(labels.map((label, k) => `${label}: ${k === 0 ? t4.right : t4.notYetShort}`));
    if (locale === 'th') for (const k of labels.keys()) {
      const head = await checks4.nth(k).locator('span').first().evaluate(span => span.innerHTML.split('<code')[0].replace(/<[^>]+>/g, ''));
      expect(head, `check ${k + 1}: no number right before the set's chip`).not.toMatch(/\d\s*\(?$/);
    }
    await card.locator('.trace-checks').scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2566mq4-checks`, "2566m Q4: the result card's check labels",
      `Location: /learn/lesson/${row(posn2566mq4).id} after answering the first set right and the second wrong, then "Hand in". Inspect: the three check lines. Expected: ${labels.map(label => `"${label}"`).join(', ')}, the first right and the others not yet; in Thai a word and a colon after each number ("ข้อ 4.1:"), so no number stands right before the set.`);
  });
}
