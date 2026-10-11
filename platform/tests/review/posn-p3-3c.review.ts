import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { posn2566mq1 as q1 } from '../../courses/posn/src/lessons/theory2566m';
import { posn2567mq1 as numberPadLesson, posn2567mq5 as letterLesson, posn2567mq8 as q8 } from '../../courses/posn/src/lessons/theory2567m';
import { posn2566eq6 as quizLesson } from '../../courses/posn/src/lessons/theory2566e';
import { deriveRounds, lessonLines } from '../../courses/posn/src/trace-core';
import { boxed } from '../../courses/posn/src/box';
import { productOf } from '../../courses/posn/src/grid';
import { traceCopy } from '../../courses/posn/src/copy';
import type { CompiledTrace, ProductAnswer, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 stage 3c (Claude's claude/posn-p3-3c 4c77e6f, Relief's review): E20, the product of two printed
// matrices (2566m Q1), and a box in an inner loop's bound (2567m Q8). PC 1440, tablet 834 and phone 390, in English and
// Thai. The local demo has stage 1 only, so the course map and these lessons' rows come from
// fixtures/posn-p3-3c-student-reads.json: what a preview student reads after content.sql (420692a), P2's add-on
// (681cf0a), this stage's add-on and a rerun of preview-learning.sql, made by Relief on a scratch database (row-level
// security as the student), progress empty. The lessons are this commit's bundle; the rows and answers typed are
// computed from the compiled runs. Sign-in is live, as a fresh synthetic learner removed after each test; every lesson
// write (draft, note, prediction, run, completion) is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-3c PW_PORT=<free port> pnpm review posn-p3-3c.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3c-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const nested = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000005')!;
const nestedRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === nested.id).sort((a, b) => a.sort_order - b.sort_order);
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** The working space as the compiled program fills it (rounds derived as TracePlayground does): one row per round. */
const programRows = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  const rounds = deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson));
  return rounds.rows.map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
};
const cell = (lesson: TraceLesson, round: number, col: number) => `#${lesson.id}-r${round}-c${col}`;
/** E20: the answer box for one cell of the product (the first box keeps the plain id, for the skip link). */
const matrixBox = (r: number, c: number) => (r || c ? `#${q1.id}-answer-${r}-${c}` : `#${q1.id}-answer`);
/** What each picture's evidence is (REVIEW_DECK_STANDARD: every step names its evidence scope). */
const SCOPE = "the course map and these lessons' rows are browser-mocked from the scratch-database fixture; sign-in is live, as a synthetic learner removed afterwards; every lesson write is answered in the browser, so nothing is stored; the values typed are computed from the compiled runs.";
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  for (const lesson of reads.lessons) await page.route(`**/rest/v1/lessons?**id=eq.${lesson.id}**`, route => route.fulfill({ json: [lesson] }));
  // The older POSN lessons (not new in this stage) get the same shape of row, read from the map.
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
  await expect(page.locator(`#${lesson.id}-answer`)).toBeAttached({ timeout: 30_000 });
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
async function fillMatrix(page: Page, matrix: readonly (readonly (string | number)[])[]) {
  for (const [r, values] of matrix.entries()) for (const [c, value] of values.entries()) await page.locator(matrixBox(r, c)).fill(String(value));
}
async function worked(page: Page, t: (typeof traceCopy)[Locale], hintsUsed: number): Promise<Locator> {
  for (let n = hintsUsed + 1; n <= 2; n++) await page.getByRole('button', { name: t.revealHint.replace('{n}', String(n)) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.getByRole('button', { name: t.confirmYes }).click();
  const card = page.locator('.trace-worked');
  await expect(card.getByRole('heading', { name: t.workedTitle })).toBeVisible();
  return card;
}
/** In an open replay, go to its pause; a quiz stop on the way is answered with "Show me". */
async function toPause(page: Page, t: { quizShow: string; toPause: string; end: string }) {
  const dialog = page.locator('dialog.trace-replay');
  for (let tries = 0; tries < 4 && !(await dialog.locator('.trace-pause').isVisible()); tries++) {
    if (await dialog.locator('.trace-quiz').isVisible()) await dialog.getByRole('button', { name: t.quizShow, exact: true }).click();
    else await dialog.getByRole('button', { name: t.toPause, exact: true }).or(dialog.getByRole('button', { name: t.end, exact: true })).first().click();
  }
  await expect(dialog.locator('.trace-pause')).toBeVisible();
  return dialog;
}
/** A memory box's shown value in the replay (its dt is the variable's name). */
const boxValue = (page: Page, name: string) =>
  page.locator('dialog.trace-replay .trace-boxes > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${name}$`) }) }).locator('dd');
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence scope: ${SCOPE}`, fullPage: false });
};

for (const locale of ['en', 'th'] as const) {
  const t = traceCopy[locale];
  test(`${locale} P3.1 stage 3c: 2566m Q1, the product of two printed matrices (E20)`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(90 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    const ab = productOf(q1.answer as ProductAnswer, traceOf(q1));
    expect(ab.map(values => values.join(' '))).toEqual(['20 30 40 26', '26 40 54 38', '32 50 68 50', '38 60 82 62']);
    const name = (q1.answer as ProductAnswer).name[locale];

    // 01. The Nested unit ends with the two stage-3c questions.
    await page.goto(`/learn/courses?unit=${nested.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(nestedRows.map(item => item.title[locale] || item.slug));
    expect(nestedRows.slice(-2).map(item => item.slug)).toEqual([q1.id, q8.id]);
    await tiles.last().scrollIntoViewIfNeeded();
    await shot(page, info, locale, '01-nested-unit', `Course map: Nested loops (${nestedRows.length} lessons)`,
      `Location: /learn/courses with "${nested.title[locale]}" picked. Inspect: the last two tiles. Expected: ${nestedRows.length} lessons in the ledger's order, ending with "${row(q1).title[locale]}" and "${row(q8).title[locale]}".`);

    // 02. The answer: a 4 x 4 grid of number boxes, each named by its row and column.
    await open(page, q1, locale);
    const grid = page.locator('.trace-matrix');
    await grid.scrollIntoViewIfNeeded();
    await expect(grid.locator('input')).toHaveCount(16);
    await expect(page.locator(matrixBox(0, 0))).toHaveAttribute('enterkeyhint', 'next');
    await expect(page.locator(matrixBox(3, 3))).toHaveAttribute('enterkeyhint', 'done');
    await expect(page.locator(matrixBox(1, 2))).toHaveAttribute('aria-label', t.matrixCell.replace('{name}', name).replace('{row}', '2').replace('{column}', '3'));
    await shot(page, info, locale, '02-q1-answer-grid', '2566m Q1: the answer as a 4 x 4 grid of boxes',
      `Location: /learn/lesson/${row(q1).id}, the answer box. Inspect: the grid. Expected: "${t.answerLabelProduct.replace('{name}', name)}", then 16 empty number boxes in 4 rows of 4, each read out as e.g. "${t.matrixCell.replace('{name}', name).replace('{row}', '2').replace('{column}', '3')}"; no value of ${name} anywhere.`);

    // 03. The working space: section B's first rows need a = -1, so the a column has the text keyboard.
    const q1Rows = programRows(q1);
    expect(q1Rows[16][0]).toBe('-1');
    await expect(page.locator(cell(q1, 1, 0))).toHaveAttribute('inputmode', 'text');
    const wrongRows = q1Rows.map(cells => [...cells]);
    expect(wrongRows[5][2]).toBe('3');
    wrongRows[5][2] = '4';
    await fillRows(page, q1, wrongRows, 19);
    await page.locator(cell(q1, 16, 0)).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-q1-working-space', '2566m Q1: the working space, section B starting at a = -1',
      `Location: the same lesson after typing rows 2-20 with the program's values (row 6's printed number as 4, a slip). Inspect: rows 17-20. Expected: a = -1 typed in the a column (a phone opens the text keyboard there, which has a minus key), section A's printed numbers under "line 9 prints" and section B's under "line 18 prints".`);

    // 04. One row of AB wrong (row 2), marked row by row.
    const oneWrong = ab.map((values, r) => (r === 1 ? values.map((value, c) => (c === 0 ? value + 1 : value)) : values));
    await fillMatrix(page, oneWrong);
    let result = await handIn(page, 1);
    await expect(result.locator('.trace-checks li')).toHaveCount(4);
    for (const [r, passed] of [true, false, true, true].entries()) {
      const mark = result.locator('.trace-checks li').nth(r);
      if (passed) await expect(mark).toHaveAttribute('data-passed'); else await expect(mark).not.toHaveAttribute('data-passed');
    }
    await shot(page, info, locale, '04-q1-one-row-wrong', '2566m Q1: a hand-in with one row wrong',
      `Location: the same lesson after writing ${name} with row 2's first number one too big (${oneWrong[1][0]} for ${ab[1][0]}) and "Hand in". Inspect: the result card. Expected: the matrix echoed as written, lined up, then "${t.checkProductRow.replace('{n}', '1').replace('{name}', name)}" right, row 2 not yet, rows 3 and 4 right; 0 of the points.`);

    // 05-06. Where the paper first differs (hint 1), and the paper replay stopping before row 6's m is made.
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const diff = page.locator('.trace-diff');
    await expect(diff).toBeVisible();
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '05-q1-first-difference', '2566m Q1: where the paper first differs',
      `Location: the same result card after "${t.diffUnlock}". Inspect: the difference. Expected: row 6's "line 9 prints" column named, quoting the paper's 4; "${t.watchToThere}" and "${t.goToBox}".`);
    await page.getByRole('button', { name: t.watchToThere }).click();
    const dialog = page.locator('dialog.trace-replay');
    await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await expect(boxValue(page, 'm')).not.toContainText('3');
    await dialog.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '06-q1-replay-stops', '2566m Q1: the paper replay stops before the slip',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the boxes, the screen and the note. Expected: paused in row 6 before m = a+b makes its 3: the m box still holds row 5's 2, the screen shows "1 2 3 4" and "2", and the note "${t.pausedPaper}".`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 07. The 16 boxes filled from the keyboard: Enter moves along each row, then down, and the last Enter reaches Hand in.
    await page.locator(cell(q1, 5, 2)).fill(q1Rows[5][2]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) await page.locator(matrixBox(r, c)).fill('');
    await page.locator(matrixBox(0, 0)).focus();
    for (const values of ab) for (const value of values) { await page.keyboard.type(String(value)); await page.keyboard.press('Enter'); }
    await expect(page.locator(`#${q1.id}-hand-in`)).toBeFocused();
    await page.locator('.trace-matrix').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '07-q1-enter-order', '2566m Q1: Enter through the 16 boxes',
      `Location: the same lesson, row 6 fixed, the grid cleared and typed from the keyboard with Enter after each number. Inspect: the grid and the focus. Expected: the numbers in row order, and after the 16th Enter the focus on "Hand in my answer" (the last box's key says Done on a phone).`);

    // 08. The right hand-in.
    result = await handIn(page, 2);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '08-q1-right', '2566m Q1: a right hand-in',
      `Location: the same lesson after "Hand in" with ${name} right. Inspect: the result card. Expected: "${t.exact.replace(' {learner}', '')}", every row right, full points.`);

    // 09. After the pass, the computer's replay to the end: section A then section B.
    await result.getByRole('button', { name: t.watchComputer }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: t.end, exact: true }).click();
    const fold = dialog.locator('details.trace-computer');
    if (await fold.count() && !(await fold.evaluate(node => (node as HTMLDetailsElement).open))) await fold.locator('summary').click();
    const bands = dialog.locator('th[scope="rowgroup"]');
    expect(await bands.count()).toBeGreaterThanOrEqual(2);
    await bands.nth(1).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '09-q1-replay-sections', '2566m Q1: the replay of section A, then section B',
      `Location: the result card's "${t.watchComputer}", then "${t.end}" (on a phone, "${t.computerTable}" opened). Inspect: the computer's table. Expected: 32 rows, section A's (line 9 prints) then section B's (line 18 prints), each under its loop's header; the screen shows A's 4 lines then B's 4.`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 10. The worked answer: A, B and AB as figures.
    const card = await worked(page, t, 1);
    await expect(card.locator('.trace-matrices figure')).toHaveCount(3);
    await card.locator('.trace-matrices').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '10-q1-worked', '2566m Q1: the worked answer with A, B and AB',
      `Location: the same lesson after hint 2, "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: the reasoning (one row of A times one column of B, number by number), then "${t.workedProduct}" with A, B and ${name} side by side (wrapping on a phone): ${ab.map(values => values.join(' ')).join(' / ')}.`);

    // 11. The recap after the pass: no English article drawn as the variable a (4c77e6f).
    const recap = page.locator('.trace-explain');
    await expect(recap).toBeVisible();
    if (locale === 'en') {
      await expect(recap).toContainText('one 4 × 4 matrix');
      await expect(recap.locator('.trace-recap code', { hasText: /^a$/ })).toHaveCount(0);
    }
    await recap.locator('.trace-recap').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '11-q1-recap', '2566m Q1: the recap',
      `Location: the same lesson, the recap under the task after the pass. Inspect: "What you did" and the big idea. Expected: "...two nested loops that each print one 4 × 4 matrix..." (English: no word drawn as the code variable a); the Thai recap reads as plain Thai.`);
  });

  test(`${locale} P3.1 stage 3c: 2567m Q8, a box in an inner loop's bound (E17)`, async ({ page }, info) => {
    test.setTimeout(480_000);
    const made = freshLearner(96 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    expect(q8.blank?.text).toBe('12');
    const q8Rows = programRows(q8);
    expect(q8Rows).toHaveLength(66);
    // x = 0's rows for another bound (the same C: m starts at 5; line 15 runs when (x+y)%4 is 0; line 16 adds m).
    const x0Rows = (bound: number) => {
      let m = 5; let sum = 0; const rows: string[][] = [];
      for (let y = 2; y <= bound; y++) { const set = y % 4 === 0; if (set) m = 0; sum += m; rows.push(['0', String(y), set ? '0' : '', String(sum)]); }
      return rows;
    };
    expect(x0Rows(12)).toEqual(q8Rows.slice(0, 11));

    // 12. The code with its box on line 12.
    await open(page, q8, locale);
    const code = page.locator('.trace-code');
    await expect(code.locator('.trace-box').first()).toBeVisible();
    await code.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '12-q8-box-sheet', '2567m Q8: the box on line 12',
      `Location: /learn/lesson/${row(q8).id}. Inspect: the code and the answer box. Expected: "for(y = 2; y <= □; y++)" with the box drawn on line 12, and one number field for its value; nothing names it.`);

    // 13. The free replay stops inside x = 0's rows.
    const freeButton = page.locator('.trace-work').getByRole('button', { name: /\((free|ฟรี)\)/ });
    const freeLabel = (await freeButton.textContent())?.trim() ?? '';
    await freeButton.click();
    const freeReplay = await toPause(page, t);
    await expect(boxValue(page, 'x')).toContainText('0');
    await expect(boxValue(page, 'y')).not.toContainText('12');
    await freeReplay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '13-q8-free-replay', '2567m Q8: the free replay stops in x = 0\'s first rows',
      `Location: "${freeLabel}" in the working space, then "${t.toPause}". Inspect: the boxes and the note. Expected: paused in x = 0's first rows, with no y of 12 and no check of y <= □ that is false.`);
    await freeReplay.getByRole('button', { name: t.close, exact: true }).click();

    // 14-15. A right paper (x = 0's eleven rows) and a wrong value, with hint 1 only: the box's card, and the paper
    // replay stopping where row 4 opens with the box's note.
    await fillRows(page, q8, q8Rows, 10);
    await page.locator(`#${q8.id}-answer`).fill('13');
    let result = await handIn(page, 1);
    await expect(result.locator('.trace-checks li').first()).not.toHaveAttribute('data-passed');
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const diff = page.locator('.trace-diff');
    await expect(diff.getByRole('heading', { level: 4 })).toHaveText(t.diffTitleBox);
    await expect(diff).toContainText(t.diffBox);
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '14-q8-box-card', '2567m Q8: a right paper and a wrong value: where the replay stops',
      `Location: the same lesson after typing x = 0's rows (y = 2 to 12) with the program's values, the answer 13, "Hand in" and "${t.diffUnlock}". Inspect: the result card. Expected: "13" marked not yet, and the card "${t.diffTitleBox}": "${t.diffBox}" (the rows after the stop are not compared) — no row count, no check and no value.`);
    await page.getByRole('button', { name: t.watchToThere }).click();
    let replay = page.locator('dialog.trace-replay');
    await expect(replay.locator('.trace-pause')).toHaveText(t.pausedBox);
    await expect(boxValue(page, 'x')).toContainText('0');
    await expect(boxValue(page, 'y')).not.toContainText('12');
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '15-q8-box-stop', '2567m Q8: the paper replay stops before anything depends on the box',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the boxes and the note. Expected: paused where row 4 opens (x = 0, y about 5; the same step for any bound from 5 up), no y of 12, and the note "${t.pausedBox}".`);
    await replay.getByRole('button', { name: t.close, exact: true }).click();

    // 16. Hint 2's own replay ends at the same step, with the hints' note.
    await page.getByRole('button', { name: t.revealHint.replace('{n}', '2') }).click();
    await page.locator('.trace-hint .trace-btn').last().click();
    replay = await toPause(page, t);
    await expect(boxValue(page, 'x')).toContainText('0');
    await expect(boxValue(page, 'y')).not.toContainText('12');
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '16-q8-hint-replay', '2567m Q8: hint 2\'s replay stops at the same place',
      `Location: the same lesson after hint 2, its replay and "${t.toPause}". Inspect: the boxes and the note. Expected: the same stop where row 4 opens (x = 0), no y of 12, and the hints' note "${t.pausedHint2}".`);
    await replay.getByRole('button', { name: t.close, exact: true }).click();

    // 17. A paper written for a bound of 15 (x = 0's rows y = 2 to 15) gets the same card: nothing tells it apart.
    await fillRows(page, q8, [q8Rows[0], ...x0Rows(15).slice(1)], 13);
    await page.locator(`#${q8.id}-answer`).fill('15');
    result = await handIn(page, 2);
    await expect(diff.getByRole('heading', { level: 4 })).toHaveText(t.diffTitleBox);
    await expect(diff).toContainText(t.diffBox);
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '17-q8-paper-for-15', '2567m Q8: a paper written for 15',
      `Location: the same lesson after typing x = 0's rows as if the box were 15 (y = 2 to 15), the answer 15 and "Hand in". Inspect: the card. Expected: the same "${t.diffTitleBox}" card as a right paper's; nothing says where the papers differ.`);

    // 18. An extra row far down (a 1 in row 67, past the computer's 66 rows) gets the plain box card, never "your paper
    // goes on after the loop" (4c77e6f).
    await fillRows(page, q8, q8Rows, 10);
    for (let round = 11; round <= 13; round++) for (let col = 0; col < q8.table.columns.length; col++) {
      const input = page.locator(cell(q8, round, col));
      if (await input.count() && await input.isEditable()) await input.fill('');
    }
    while (await page.locator(cell(q8, 66, 0)).count() === 0) await page.locator(`#${q8.id}-add`).click();
    await page.locator(cell(q8, 66, 0)).fill('1');
    await page.locator(`#${q8.id}-answer`).fill('14');
    result = await handIn(page, 3);
    await expect(diff.getByRole('heading', { level: 4 })).toHaveText(t.diffTitleBox);
    await expect(diff).not.toContainText(t.diffBoxExtra);
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '18-q8-extra-row', '2567m Q8: an extra row far down the paper',
      `Location: the same lesson with x = 0's rows right, rows 12-66 blank and a 1 in row 67, the answer 14 and "Hand in". Inspect: the card. Expected: the plain "${t.diffTitleBox}" card again; never "${t.diffBoxExtra}", which would count the computer's rows.`);

    // 19. The right value.
    await page.locator(cell(q8, 66, 0)).fill('');
    await page.locator(`#${q8.id}-answer`).fill(q8.blank!.text);
    result = await handIn(page, 4);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '19-q8-right', '2567m Q8: the right value',
      `Location: the same lesson after answering ${q8.blank!.text} and "Hand in". Inspect: the result card. Expected: "${t.exact.replace(' {learner}', '')}", the box's value right, full points.`);

    // 20. The worked answer: each x's sum, the total and why raising the box by 1 adds 15.
    const card = await worked(page, t, 2);
    await expect(card).toContainText('168');
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '20-q8-worked', '2567m Q8: the worked answer',
      `Location: the same lesson after "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: each x's passes added up (10 + 10 + 22 + 30 + 42 + 54 = 168), the box line filled in with ${q8.blank!.text}, and that raising the box by 1 adds 15 (11 or 13 would print 153 or 183).`);
  });

  test(`${locale} P3.1 stage 3c: keyboards (letters in capitals, a quiz below zero, a number pad kept)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const made = freshLearner(102 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 21. A letter column in the working space starts a phone keyboard in capitals (2567m Q5).
    await open(page, letterLesson, locale);
    const letterCol = letterLesson.table.columns.findIndex(column => column.at === 'out');
    const letterCell = page.locator(cell(letterLesson, 1, letterCol));
    await expect(letterCell).toHaveAttribute('autocapitalize', 'characters');
    await letterCell.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '21-letter-capitals', '2567m Q5: a letter column starts in capitals',
      `Location: /learn/lesson/${row(letterLesson).id}, the working space. Inspect: the letter column. Expected: its boxes ask a phone keyboard to start in capitals (every letter the program prints is a capital), while the number columns keep their own keyboard.`);

    // 22. 2566e Q6's quiz expects -1: its box has the text keyboard (the lesson's rule, not the answer's sign).
    await open(page, quizLesson, locale);
    await page.getByRole('button', { name: t.revealHint.replace('{n}', '1') }).click();
    await page.locator('.trace-hint .trace-btn').first().click();
    const quizReplay = page.locator('dialog.trace-replay');
    await expect(quizReplay).toBeVisible();
    if (!(await quizReplay.locator('.trace-quiz').isVisible())) {
      await quizReplay.getByRole('button', { name: t.start, exact: true }).click();
      await quizReplay.getByRole('button', { name: t.toPause, exact: true }).click();
    }
    const quizBox = quizReplay.locator(`#${quizLesson.id}-quiz`);
    await expect(quizBox).toBeVisible();
    await expect(quizBox).toHaveAttribute('inputmode', 'text');
    await quizReplay.locator('.trace-quiz').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '22-quiz-keyboard', '2566e Q6: the quiz box has the text keyboard',
      `Location: /learn/lesson/${row(quizLesson).id}, hint 1, its replay, at the quiz ("What will sum be?"). Inspect: the answer box. Expected: the text keyboard on a phone (it has a minus key), because this lesson's numbers go below 0; nothing on screen gives the answer.`);
    await quizReplay.getByRole('button', { name: t.close, exact: true }).click();

    // 23. 2567m Q1's negatives are only in its example rows, so the rows a learner writes keep the number pad.
    await open(page, numberPadLesson, locale);
    const firstLearnerRow = numberPadLesson.table.example;
    for (let col = 0; col < numberPadLesson.table.columns.length; col++) await expect(page.locator(cell(numberPadLesson, firstLearnerRow, col))).toHaveAttribute('inputmode', 'numeric');
    await page.locator(cell(numberPadLesson, firstLearnerRow, 0)).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '23-number-pad-kept', '2567m Q1: the working space keeps the number pad',
      `Location: /learn/lesson/${row(numberPadLesson).id}, the working space. Inspect: the first row a learner writes. Expected: x and sum keep the number pad (their negatives are only in the two example rows).`);
  });
}
