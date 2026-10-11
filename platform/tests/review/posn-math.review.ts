import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { posn2560q1, posn2560q4, posn2560q9 } from '../../courses/posn/src/lessons/theory2560';
import { posn2561q5 } from '../../courses/posn/src/lessons/theory2561';
import { posn2562q3 } from '../../courses/posn/src/lessons/theory2562';
import { posn2563q3 } from '../../courses/posn/src/lessons/theory2563';
import { posn2564q4, posn2564q6, posn2564q7 } from '../../courses/posn/src/lessons/theory2564';
import { posn2565q9 } from '../../courses/posn/src/lessons/theory2565';
import { posn2566mq1, posn2566mq2, posn2566mq3, posn2566mq4, posn2566mq6 } from '../../courses/posn/src/lessons/theory2566m';
import { posn2567mq1, posn2567mq3, posn2567mq4, posn2567mq5, posn2567mq6, posn2567mq7, posn2567mq8, posn2567mq9 } from '../../courses/posn/src/lessons/theory2567m';
import { deriveRounds, fill, lessonLines, lines, traceFacts } from '../../courses/posn/src/trace-core';
import { answerFacts, boxesFirstWrap, boxesOctal, boxesWrap } from '../../courses/posn/src/sets';
import { boxed } from '../../courses/posn/src/box';
import { hintCopy, traceCopy } from '../../courses/posn/src/copy';
import { copyFor, type PlayerCopy } from '../../courses/posn/src/components/shared';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: the math in every POSN lesson's hints (the Owner, 3 Oct 08:49: "Full solution in hint 2"), Claude's
// claude/posn-math (batches 1-3, the 3e P3 fixes and the fix round for Relief's 11:42 and 12:12 REVIEWs), with the
// Owner's 11:41 note on Reveal hint 2. PC 1440, tablet 834 and phone 390, in English and Thai. The course map and lesson
// rows come from fixtures/posn-p3-3d-student-reads.json (all 37 POSN lessons; the math changes no seed or add-on); the
// lessons are this branch's bundle. Every step's expected text is the lesson's own step filled with the run's facts, as
// the player fills it (boxed lesson and trace, traceFacts plus answerFacts). Sign-in is live, as a fresh synthetic learner
// removed after each test; every lesson write is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-math PW_PORT=<free port> pnpm review posn-math.review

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
const cell = (lesson: TraceLesson, round: number, col: number) => `#${lesson.id}-r${round}-c${col}`;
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
async function fillRows(page: Page, lesson: TraceLesson, rows: string[][], upTo: number) {
  for (let round = lesson.table.example; round <= upTo; round++) {
    while (await page.locator(cell(lesson, round, 0)).count() === 0) await page.locator(`#${lesson.id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) {
      const input = page.locator(cell(lesson, round, col));
      if (await input.isEditable()) await input.fill(rows[round][col]);
    }
  }
}
/** In an open replay, go to its pause; a quiz stop on the way is answered with "Show me". */
async function toPause(page: Page, t: PlayerCopy) {
  const dialog = page.locator('dialog.trace-replay');
  for (let tries = 0; tries < 4 && !(await dialog.locator('.trace-pause').isVisible()); tries++) {
    if (await dialog.locator('.trace-quiz').isVisible()) await dialog.getByRole('button', { name: t.quizShow, exact: true }).click();
    else await dialog.getByRole('button', { name: t.toPause, exact: true }).or(dialog.getByRole('button', { name: t.end, exact: true })).first().click();
  }
  await expect(dialog.locator('.trace-pause')).toBeVisible();
  return dialog;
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
/** The text a step shows on screen (white-space as the browser renders it). */
const shownText = (step: Locator) => step.evaluate((element: HTMLElement) => element.innerText);
async function toList(hints: Locator, k: number) {
  await hints.nth(k).evaluate((element: HTMLElement) => element.scrollIntoView({ block: 'start' }));
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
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
/** Hint 1 alone (one list, and the line under Reveal hint 2), then both hints, each pictured. */
async function hintOneThenBoth(page: Page, info: TestInfo, locale: Locale, lesson: TraceLesson, ids: [string, string], title: string, inspect1: string, inspect2: string, check1?: (hint: Locator) => Promise<void>) {
  const t = copy(locale, lesson);
  await open(page, lesson, locale);
  await revealHints(page, t, 1, 1);
  const one = await checkLists(page, lesson, locale, 1);
  await expect(page.locator(`#${lesson.id}-hint2-full`)).toHaveText(t.hint2Full);
  if (check1) await check1(one.first());
  await toList(one, 0);
  await shot(page, info, locale, ids[0], `${title}: hint 1 alone`,
    `Location: /learn/lesson/${row(lesson).id}, after "${fill(t.revealHint, { n: 1 })}". Inspect: hint 1's numbered steps, and the line under the buttons. ${inspect1} Expected: the rule only, no answer; "${t.hint2Full}" under "${fill(t.revealHint, { n: 2 })}".`);
  await revealHints(page, t, 2, 2);
  const both = await checkLists(page, lesson, locale, 2);
  await toList(both, 1);
  const last = stepText(lesson, locale, 1, lesson.hints[1].math!.length - 1);
  await shot(page, info, locale, ids[1], `${title}: both hints`,
    `Location: the same lesson after "${fill(t.revealHint, { n: 2 })}". Inspect: hint 2's numbered steps. ${inspect2} Expected: the full solution, each step filled from the compiled run, ending with "${last}".`);
}
const firstRow = { en: 'first row', th: 'แถวแรก' } as const;

for (const locale of ['en', 'th'] as const) {
  test(`${locale} math hints: Loops`, async ({ page }, info) => {
    test.setTimeout(480_000);
    const made = freshLearner(150 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    let step = 1;
    const n = () => String(step++).padStart(2, '0');

    // Hint 1 alone: one list, and the line under Reveal hint 2 that says it is the full solution (the Owner, 11:41).
    const t1 = copy(locale, posn2560q1);
    await open(page, posn2560q1, locale);
    await revealHints(page, t1, 1, 1);
    await checkLists(page, posn2560q1, locale, 1);
    const note = page.locator(`#${posn2560q1.id}-hint2-full`);
    await expect(note).toHaveText(t1.hint2Full);
    await expect(page.getByRole('button', { name: fill(t1.revealHint, { n: 2 }) })).toHaveAttribute('aria-describedby', `${posn2560q1.id}-hint2-full`);
    for (const answer of ['110']) await expect(page.locator('.trace-hints')).not.toContainText(answer);
    await page.locator('.trace-hint').first().evaluate((element: HTMLElement) => element.scrollIntoView({ block: 'start' }));
    await shot(page, info, locale, `${n()}-2560q1-hint1`, '2560 Q1: hint 1 alone, and the note under Reveal hint 2',
      `Location: /learn/lesson/${row(posn2560q1).id} after "${fill(t1.revealHint, { n: 1 })}". Inspect: hint 1's numbered steps and the line under the buttons. Expected: the rule only (sum adds 2 × x; 0 + 1 + … + n = n(n + 1) ÷ 2), no 110 anywhere in the hints, and "${t1.hint2Full}" under "${fill(t1.revealHint, { n: 2 })}" (the Owner's 11:41 decision: the star stays).`);
    await revealHints(page, t1, 2, 2);
    const hints1 = await checkLists(page, posn2560q1, locale, 2);
    await expect(note).toHaveCount(0);
    await toList(hints1, 1);
    await shot(page, info, locale, `${n()}-2560q1-both`, '2560 Q1: both hints',
      `Location: the same lesson after "${fill(t1.revealHint, { n: 2 })}". Inspect: hint 2's steps. Expected: the full solution, step by step, ending with "${stepText(posn2560q1, locale, 1, posn2560q1.hints[1].math!.length - 1)}".`);

    await bothHints(page, info, locale, posn2567mq1, `${n()}-2567mq1-both`, '2567m Q1: both hints', 'Pairing from both ends: count × (first + last) ÷ 2.');
    // Printed spaces are kept (Relief's 11:42 P2: the list showed the known wrong 13 80).
    await bothHints(page, info, locale, posn2566mq6, `${n()}-2566mq6-both`, '2566m Q6: both hints, the longest list', 'The last step prints 13, two spaces, 80.', async hints => {
      expect(await shownText(hints.nth(1).locator('ol.trace-math > li').last())).toContain('13  80');
    });
    await bothHints(page, info, locale, posn2560q9, `${n()}-2560q9-both`, '2560 Q9: both hints', 'The last step prints T, two spaces, R.', async hints => {
      expect(await shownText(hints.nth(1).locator('ol.trace-math > li').last())).toContain('T  R');
    });
    await bothHints(page, info, locale, posn2566mq4, `${n()}-2566mq4-both`, '2566m Q4: both hints, the sets', 'Each set, then the parts 4.1 to 4.3.');
    await bothHints(page, info, locale, posn2567mq6, `${n()}-2567mq6-both`, '2567m Q6: both hints, every letter', 'Each line\'s 16 letters, filled from the run, then the sets.');
    await bothHints(page, info, locale, posn2564q7, `${n()}-2564q7-both`, '2564 Q7: both hints, the running values', 'ch after every row, filled from the run, then the printing rows.');

    // 2566m Q3: hint 1 gives the rule only; the box's line (y = 3 × x − 5) is in hint 2 (Relief's 11:42 P3 2).
    const t3 = copy(locale, posn2566mq3);
    await open(page, posn2566mq3, locale);
    await revealHints(page, t3, 1, 1);
    const hints3 = await checkLists(page, posn2566mq3, locale, 1);
    await expect(hints3.first().locator('ol.trace-math')).not.toContainText('3 × x − 5');
    await hints3.first().evaluate((element: HTMLElement) => element.scrollIntoView({ block: 'start' }));
    await shot(page, info, locale, `${n()}-2566mq3-hint1`, '2566m Q3: hint 1 without the box\'s line',
      `Location: /learn/lesson/${row(posn2566mq3).id} after "${fill(t3.revealHint, { n: 1 })}". Inspect: hint 1's steps. Expected: the rule (a line y = m × x + c, its rise per pass, the run's sum) with no numbers put in; the box's line y = 3 × x − 5 is only in hint 2.`);
    await revealHints(page, t3, 2, 2);
    await expect(page.locator('.trace-hint').nth(1).locator('ol.trace-math')).toContainText('3 × x − 5');

    // 2567m Q3 (a box): both hints; then, with hint 2 open, the box card says what the replay waits for.
    await bothHints(page, info, locale, posn2567mq3, `${n()}-2567mq3-both`, '2567m Q3: both hints, the box', 'Hint 2 ends with the box\'s value.');
    const q3 = player(posn2567mq3); const tq3 = hintCopy(copy(locale, posn2567mq3), posn2567mq3, 2);
    await fillRows(page, posn2567mq3, q3.rows, q3.rows.length - 1);
    await page.locator(box(posn2567mq3, 0)).fill('4');
    await handIn(page, 1);
    const diff = page.locator('.trace-result .trace-diff');
    await expect(diff.getByRole('heading', { level: 4 })).toHaveText(tq3.diffTitleBox);
    await expect(diff).toContainText(tq3.diffBoxOpen);
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2567mq3-card`, '2567m Q3: the box card with hint 2 open',
      `Location: the same lesson with both hints open, all 10 rows as the program runs, the answer 4 and "Hand in". Inspect: "${tq3.diffTitleBox}". Expected: "${tq3.diffBoxOpen}" (not "never gives away the value", since hint 2 now has it).`);
    await diff.getByRole('button', { name: tq3.watchToThere }).click();
    const replay3 = page.locator('dialog.trace-replay');
    await expect(replay3.locator('.trace-pause')).toHaveText(tq3.pausedBoxOpen);
    await replay3.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2567mq3-replay-note`, '2567m Q3: the replay\'s note with hint 2 open',
      `Location: the replay opened by "${tq3.watchToThere}". Inspect: the note at the pause. Expected: "${tq3.pausedBoxOpen}" (the replay waits for the answer; it stops where it did before).`);
    await replay3.getByRole('button', { name: tq3.close, exact: true }).click();

    // 2567m Q4: row 17 wrong at the box's stop: the rounds after it are not compared (3c2548f).
    const q4 = player(posn2567mq4); const tq4 = copy(locale, posn2567mq4);
    await open(page, posn2567mq4, locale);
    await revealHints(page, tq4, 1, 1);
    const last = q4.rows.length - 1; const lastCol = posn2567mq4.table.columns.length - 1;
    await fillRows(page, posn2567mq4, q4.rows, last);
    await page.locator(cell(posn2567mq4, last, lastCol)).fill('9999');
    await page.locator(box(posn2567mq4, 0)).fill('16');
    await handIn(page, 1);
    const diff4 = page.locator('.trace-result .trace-diff');
    await expect(diff4.getByRole('heading', { level: 4 })).toHaveText(tq4.diffTitleBox);
    await expect(diff4).toContainText(tq4.diffBoxEarly);
    await diff4.scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2567mq4-card`, '2567m Q4: row 17 wrong, the box card',
      `Location: /learn/lesson/${row(posn2567mq4).id} after hint 1, all 17 rows as the program runs except row 17's last box (9999), the answer 16 and "Hand in". Inspect: "${tq4.diffTitleBox}". Expected: "${tq4.diffBoxEarly}" (the stop is row 17's start, so row 17 is not compared).`);

    await bothHints(page, info, locale, posn2564q6, `${n()}-2564q6-both`, '2564 Q6: both hints, 33 terms', 'The long sum wraps on a phone, with no sideways scroll.');
  });

  test(`${locale} math hints: Nested loops 17-26 and 2562 Q3's cards`, async ({ page }, info) => {
    test.setTimeout(480_000);
    const made = freshLearner(156 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    let step = 15;
    const n = () => String(step++).padStart(2, '0');

    await bothHints(page, info, locale, posn2561q5, `${n()}-2561q5-both`, '2561 Q5: both hints', 'The last step prints 4, 2 and 6 two spaces apart.', async hints => {
      expect(await shownText(hints.nth(1).locator('ol.trace-math > li').last())).toContain('4  2  6');
    });

    // 2562 Q3: the free replay's note, then both hints, then the cards.
    const t = copy(locale, posn2562q3);
    await open(page, posn2562q3, locale);
    await page.locator('.trace-work').getByRole('button', { name: t.watchExample, exact: true }).click();
    const replay = await toPause(page, t);
    await expect(replay.locator('.trace-pause')).toHaveText(t.pausedExampleCut);
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, `${n()}-2562q3-free-note`, '2562 Q3: where the free replay stops',
      `Location: /learn/lesson/${row(posn2562q3).id}, "${t.watchExample}", then "${t.toPause}". Inspect: the note. Expected: "${t.pausedExampleCut}" (where it stops, and nothing of hint 1's reasoning).`);
    await replay.getByRole('button', { name: t.close, exact: true }).click();
    await revealHints(page, t, 1, 2);
    const hints = await checkLists(page, posn2562q3, locale, 2);
    await expect(hints.first().locator('ol.trace-math')).not.toContainText("'B'");
    if (locale === 'th') {
      const chips = hints.nth(1).locator('ol.trace-math code');
      await expect(chips.filter({ hasText: /^'C' − 'B' = 67 − 66 = 1$/ })).toHaveCount(1);
      for (const cut of [/^'B' = 67$/, /^m = 1$/]) await expect(chips.filter({ hasText: cut })).toHaveCount(0);
    }
    await toList(hints, 1);
    await shot(page, info, locale, `${n()}-2562q3-both`, '2562 Q3: both hints, the boxes',
      `Location: the same lesson after both hints. Inspect: hint 2's steps. Expected: ch = 'B' from the first letter, the step 'C' − 'B' = 1, so j − m = 1 (any such pair), ending with "${stepText(posn2562q3, locale, 1, posn2562q3.hints[1].math!.length - 1)}"; hint 1 names neither 'B' nor the step.`);

    // The cards: a box read as C reads it, and the notes (3c2548f and the 12:12 fix). The right answer comes last.
    const run = player(posn2562q3);
    const cards: { values: string[]; key: string; title: string; expect: string }[] = [
      { values: ['066', '0', '1'], key: 'octal-066', title: "ch = 066: base 8's note", expect: 'the first-letter rule not yet, the step right, and the note that 066 is 54 in base 8' },
      { values: ["'B'", '09', '10'], key: 'octal-09', title: 'm = 09: C cannot read it', expect: 'the step not yet, and the note that base 8 has no 8 or 9, so C cannot read 09' },
      { values: ['-190', '0', '1'], key: 'wrap-minus190', title: "ch = −190: ch's note", expect: 'the first-letter rule not yet, the step right, and the note asking for the letter or its code (0 to 255)' },
      { values: ['0102', '0', '2'], key: 'octal-right-ch', title: 'ch = 0102 (right) with a wrong step: no octal note', expect: 'the first-letter rule right (0102 is 66 in base 8), the step not yet, and no note telling to rewrite the right box' },
      { values: ['0102', '010', '12'], key: 'octal-m-only', title: "0102 / 010 / 12: m's note only", expect: 'the first-letter rule right, the step not yet, and the note on m alone (010 is 8 in base 8), not on the right ch' },
      { values: ["'B'", '0', '0401'], key: 'wrap-only', title: "'B' / 0 / 0401: the wrap note alone", expect: "the step not yet, and the step's wrap note alone (0401 is 257 in base 8, which only wraps around), no octal note" },
      { values: ["'B'", '010', '011'], key: 'octal-right', title: "'B' 010 011: right, with no note", expect: 'both rules right (010 and 011 are 8 and 9), full points, no note' },
    ];
    for (const [k, card] of cards.entries()) {
      for (const [i, value] of card.values.entries()) await page.locator(box(posn2562q3, i)).fill(value);
      const result = await handIn(page, k + 1);
      const text = card.values.join('\n');
      // The notes as the card shows them, in its order: ch's wrap, the step's wrap, then a leading 0 (none once right).
      const passed = card.key === 'octal-right';
      const first = boxesFirstWrap(run.lesson, run.trace, text), wrap = boxesWrap(run.lesson, run.trace, text);
      const octal = passed ? null : boxesOctal(run.lesson, run.trace, text);
      const expected = [
        ...(first !== null ? [fill(t.boxesWrapFirst, { value: first, first: 'ch' })] : []),
        ...(wrap !== null ? [fill(t.boxesWrap, { a: 'j', b: 'm', value: wrap, first: 'ch' })] : []),
        ...(octal ? [`${fill(octal.octal === null ? t.boxesOctalBad : t.boxesOctal, { var: octal.var, value: octal.value, octal: octal.octal ?? '', decimal: octal.decimal })}${octal.wraps ? '' : ` ${t.boxesOctalAdvice}`}`] : []),
      ];
      const want = { 'octal-066': 1, 'octal-09': 1, 'wrap-minus190': 1, 'octal-right-ch': 0, 'octal-m-only': 1, 'wrap-only': 1, 'octal-right': 0 }[card.key];
      expect(expected, `${card.key}: notes expected by the run's rules`).toHaveLength(want!);
      if (card.key === 'octal-m-only') expect(octal?.var).toBe('m');
      if (card.key === 'wrap-only') expect([wrap, octal]).toEqual([257, null]);
      const notes = result.locator('.trace-wrap');
      await expect(notes).toHaveText(expected);
      if (card.key === 'octal-right') await expect(result).toHaveAttribute('data-passed');
      await result.scrollIntoViewIfNeeded();
      await shot(page, info, locale, `${n()}-2562q3-${card.key}`, `2562 Q3: ${card.title}`,
        `Location: the same lesson after answering ${card.values.join(', ')} and "Hand in". Inspect: the two rules and any note. Expected: ${card.expect}.`);
    }

    await bothHints(page, info, locale, posn2565q9, `${n()}-2565q9-both`, '2565 Q9: both hints', 'The two parts of the sum, then their total.');
    await bothHints(page, info, locale, posn2564q4, `${n()}-2564q4-both`, '2564 Q4: both hints', 'The first line letter by letter, then each line one place left.');
    await hintOneThenBoth(page, info, locale, posn2566mq2, [`${n()}-2566mq2-hint1`, `${n()}-2566mq2-both`], '2566m Q2', 'The determinant along the first row.', 'The grid, its determinant along the first row, then the sum.', async hint => {
      await expect(hint.locator('ol.trace-math')).toContainText(firstRow[locale]);
    });
  });

  test(`${locale} math hints: Nested loops 27-36 and Arrays`, async ({ page }, info) => {
    test.setTimeout(480_000);
    const made = freshLearner(162 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    let step = 29;
    const n = () => String(step++).padStart(2, '0');
    await bothHints(page, info, locale, posn2567mq7, `${n()}-2567mq7-both`, '2567m Q7: both hints, the longest sums', 'The long sums wrap on a phone.');
    await bothHints(page, info, locale, posn2566mq1, `${n()}-2566mq1-both`, '2566m Q1: both hints, the product', 'Row 1 of A × B cell by cell, then each next row.');
    await bothHints(page, info, locale, posn2567mq8, `${n()}-2567mq8-both`, '2567m Q8: both hints, the box', 'Each x\'s passes, the total 168, and □ = 12.');
    await hintOneThenBoth(page, info, locale, posn2560q4, [`${n()}-2560q4-hint1`, `${n()}-2560q4-both`], '2560 Q4', 'Only line 18 changes sum, to its remainder, when y%3 == 0.', 'Each round\'s sum and its remainder, letter by letter.', async hint => {
      await expect(hint.locator('ol.trace-math')).toContainText(locale === 'en' ? 'line 18' : 'บรรทัด 18');
    });
    // 2563 Q3 (exact spacing): its rows are shown with a · for each space, the leading spaces kept (Relief's 12:12 P2 1).
    const rowsShown = lines(traceOf(posn2563q3).stdout, 'exact').map(line => line.replace(/ /g, '·'));
    await bothHints(page, info, locale, posn2563q3, `${n()}-2563q3-both`, '2563 Q3: both hints, the exact rows', 'The printed rows, a · for each space.', async hints => {
      const shown = await shownText(hints.nth(1).locator('ol.trace-math'));
      for (const printed of rowsShown) expect(shown).toContain(printed);
    });
    await hintOneThenBoth(page, info, locale, posn2567mq9, [`${n()}-2567mq9-hint1`, `${n()}-2567mq9-both`], '2567m Q9', 'The determinant along the first row, its signs + − +.', 'The grid, then the determinant along the first row.', async hint => {
      await expect(hint.locator('ol.trace-math')).toContainText(firstRow[locale]);
    });
    await bothHints(page, info, locale, posn2567mq5, `${n()}-2567mq5-both`, '2567m Q5: both hints, ending with the result', 'The group first, then the centre and the count of D.', async hints => {
      await expect(hints.nth(1).locator('ol.trace-math > li').last()).toContainText('F');
    });
  });
}
