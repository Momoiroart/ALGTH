import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { posn2566mq2 as q2 } from '../../courses/posn/src/lessons/theory2566m';
import { posn2567mq5 as q5, posn2567mq9 as q9 } from '../../courses/posn/src/lessons/theory2567m';
import { deriveRounds, lessonLines } from '../../courses/posn/src/trace-core';
import { boxed } from '../../courses/posn/src/box';
import { gridValue, printedGrid } from '../../courses/posn/src/grid';
import { gridPartName, traceCopy } from '../../courses/posn/src/copy';
import type { CompiledTrace, GridAnswer, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 stage 3b with Relief's 23:52 fixes (Claude's claude/posn-p3-3b 95080da, Relief's review): E19, questions about the
// grid a program prints, on its three lessons: 2566m Q2 (the determinant and the sum), 2567m Q9 (a determinant of -6) and
// 2567m Q5 (the centre letter and how many Ds). PC 1440, tablet 834 and phone 390, in English and Thai. The local demo
// has stage 1 only, so the course map and these lessons' rows come from fixtures/posn-p3-3b-student-reads.json: what a
// preview student reads after content.sql (420692a), P2's add-on (681cf0a), this stage's add-on (5f6ad29) and a rerun of
// preview-learning.sql, made by Relief on a scratch database (row-level security as the student), progress empty;
// 95080da changes neither the seed nor the add-on. The
// lessons are this commit's bundle; the rows and answers typed are computed from the compiled run. Sign-in is live, as a
// fresh synthetic learner removed after each test; every lesson write (draft, note, prediction, run, completion) is
// answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-3b PW_PORT=<free port> pnpm review posn-p3-3b.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3b-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const nested = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000005')!;
const nestedRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === nested.id).sort((a, b) => a.sort_order - b.sort_order);
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** Each part's value, read from the compiled run's printed grid (as the marking does). */
const values = (lesson: TraceLesson) => (lesson.answer as GridAnswer).parts.map(part => gridValue(part.ask, printedGrid(traceOf(lesson))));
const names = (lesson: TraceLesson, locale: Locale) => (lesson.answer as GridAnswer).parts.map(part => gridPartName(locale, part));
/** The working space as the compiled program fills it (rounds derived as TracePlayground does): one row per round. */
const programRows = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  const rounds = deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson));
  return rounds.rows.map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
};
const box = (lesson: TraceLesson, k: number) => (k ? `#${lesson.id}-answer-${k}` : `#${lesson.id}-answer`);
const cell = (lesson: TraceLesson, round: number, col: number) => `#${lesson.id}-r${round}-c${col}`;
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
async function answer(page: Page, lesson: TraceLesson, parts: string[]) {
  for (const [k, value] of parts.entries()) await page.locator(box(lesson, k)).fill(value);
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
  for (let round = 1; round <= upTo; round++) {
    while (await page.locator(cell(lesson, round, 0)).count() === 0) await page.locator(`#${lesson.id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) {
      const input = page.locator(cell(lesson, round, col));
      if (await input.isEditable()) await input.fill(rows[round][col]);
    }
  }
}
async function worked(page: Page, t: (typeof traceCopy)[Locale], hintsUsed: number): Promise<Locator> {
  for (let n = hintsUsed + 1; n <= 2; n++) await page.getByRole('button', { name: t.revealHint.replace('{n}', String(n)) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.getByRole('button', { name: t.confirmYes }).click();
  const card = page.locator('.trace-worked');
  await expect(card.getByRole('heading', { name: t.workedTitle })).toBeVisible();
  return card;
}
/** A memory box's shown value in the replay (its dt is the variable's name). */
const boxValue = (page: Page, name: string) =>
  page.locator('dialog.trace-replay .trace-boxes > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${name}$`) }) }).locator('dd');
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence scope: ${SCOPE}`, fullPage: false });
};
const list = (lesson: TraceLesson, locale: Locale, parts: string[]) => names(lesson, locale).map((name, k) => `"${name} = ${parts[k]}"`).join(' and ');

for (const locale of ['en', 'th'] as const) {
  const t = traceCopy[locale];
  test(`${locale} P3.1 stage 3b: grid answers (E19) on 2566m Q2, 2567m Q9 and 2567m Q5`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(80 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 01. The Nested loops unit with the three grid questions in the ledger's order.
    expect(nestedRows.map(item => item.slug).filter(slug => [q2.id, q5.id, q9.id].includes(slug))).toEqual([q2.id, q5.id, q9.id]);
    await page.goto(`/learn/courses?unit=${nested.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(nestedRows.map(item => item.title[locale] || item.slug));
    const at = (lesson: TraceLesson) => nestedRows.findIndex(item => item.slug === lesson.id) + 1;
    await tiles.nth(at(q2) - 1).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '01-nested-unit', `Course map: Nested loops (${nestedRows.length} lessons)`,
      `Location: /learn/courses with "${nested.title[locale]}" picked. Inspect: the tiles. Expected: ${nestedRows.length} lessons in the ledger's order; the grid questions are tile ${at(q2)} "${row(q2).title[locale]}", tile ${at(q5)} "${row(q5).title[locale]}" and tile ${at(q9)} "${row(q9).title[locale]}".`);

    // 02. 2566m Q2: one box per part; the sum gets a number pad, the determinant a text keyboard (it can be negative).
    const q2Values = values(q2); const q2Rows = programRows(q2); const q2Names = names(q2, locale);
    expect(q2Values).toEqual(['0', '21']);
    expect(q2Rows.map(cells => cells.join(','))).toEqual(['6,2,0', '6,3,0', '6,4,0', '4,2,6', '4,3,0', '4,4,0', '2,2,4', '2,3,5', '2,4,6']);
    await open(page, q2, locale);
    const q2Boxes = page.locator('.trace-sets');
    await q2Boxes.scrollIntoViewIfNeeded();
    await expect(page.locator(box(q2, 0))).toHaveAttribute('inputmode', 'text');
    await expect(page.locator(box(q2, 1))).toHaveAttribute('inputmode', 'numeric');
    await shot(page, info, locale, '02-q2-answer-boxes', '2566m Q2: one answer box per part',
      `Location: /learn/lesson/${row(q2).id}, the answer box. Inspect: the parts. Expected: "${t.answerLabelGrid}", then one labelled box per part: "${q2Names[0]} =" and "${q2Names[1]} ="; nothing in the page gives either value away. On a phone, ${q2Names[1]} opens a number pad and ${q2Names[0]} a text keyboard (a determinant can be negative).`);

    // 03. A paper with a wrong printed cell and one part wrong: row 4 (y = 4, x = 2) read with >= for >, so 0 for 6, and
    // that misreading's sum, 9. Row 4 is past hint 1's replay (through row 2), so the paper replay is what stops.
    const wrongRows = q2Rows.map(cells => [...cells]); const mCol = q2.table.columns.findIndex(column => column.id === 'm');
    expect(q2Rows[3]).toEqual(['4', '2', '6']);
    wrongRows[3][mCol] = '0';
    await fillRows(page, q2, wrongRows, 3);
    await answer(page, q2, ['0', '9']);
    let result = await handIn(page, 1);
    await expect(result.locator('.trace-checks li')).toHaveCount(2);
    await expect(result.locator('.trace-checks li').nth(0)).toHaveAttribute('data-passed');
    await expect(result.locator('.trace-checks li').nth(1)).not.toHaveAttribute('data-passed');
    await shot(page, info, locale, '03-q2-one-part-wrong', '2566m Q2: a hand-in with one part wrong',
      `Location: the same lesson after typing rows 2-4 (row 4's printed number as 0: x+y = 6 read as more than 6) and the answers ${list(q2, locale, ['0', '9'])}, then "Hand in". Inspect: the result card. Expected: each part echoed after its name, then marked part by part: ${q2Names[0]} right, ${q2Names[1]} not yet; 0 of the points; an offer to show where the paper first differs (it costs hint 1).`);

    // 04. Where the paper first differs (hint 1): the wrong printed cell.
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const diff = page.locator('.trace-diff');
    await expect(diff).toBeVisible();
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-q2-first-difference', '2566m Q2: where the paper first differs',
      `Location: the same result card after "${t.diffUnlock}". Inspect: the difference. Expected: row 4's printed-number column named, quoting the paper's 0, and the replay said to stop just before line 9 prints it; "${t.watchToThere}" and "${t.goToBox}".`);

    // 05. The replay of the paper stops before line 9 prints row 4's number.
    await page.getByRole('button', { name: t.watchToThere }).click();
    const dialog = page.locator('dialog.trace-replay');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await expect(dialog.locator('.trace-screen')).toHaveText(/^\s*0 0 0↵\s*$/);
    await expect(boxValue(page, 'm')).toContainText('0');
    await expect(boxValue(page, 'm')).not.toContainText('6');
    await dialog.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '05-q2-replay-stops', '2566m Q2: the paper replay stops at the wrong cell',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the running line, the screen and the note under the narration. Expected: paused in row 4 before line 6 sets m: the m box still shows row 3's 0, nothing shows row 4's 6 or its (x+y)>6 check, the screen shows only the first printed row " 0 0 0", and the note "${t.pausedPaper}".`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();
    await expect(dialog).toHaveCount(0);

    // 06. The paper fixed and both parts right.
    await page.locator(cell(q2, 3, mCol)).fill(q2Rows[3][mCol]);
    await answer(page, q2, q2Values);
    result = await handIn(page, 2);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '06-q2-right', '2566m Q2: a right hand-in',
      `Location: the same lesson after fixing row 4 and answering ${list(q2, locale, q2Values)}, then "Hand in". Inspect: the result card. Expected: "${t.exact.replace(' {learner}', '')}", every part marked right, full points.`);

    // 07. After the pass, the computer's replay to the end: the table grouped by y in three bands.
    await result.getByRole('button', { name: t.watchComputer }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: t.end, exact: true }).click();
    const fold = dialog.locator('details.trace-computer');
    if (await fold.count() && !(await fold.evaluate(node => (node as HTMLDetailsElement).open))) await fold.locator('summary').click();
    const bands = dialog.locator('th[scope="rowgroup"]');
    await expect(bands).toHaveCount(3);
    await bands.first().scrollIntoViewIfNeeded();
    await shot(page, info, locale, '07-q2-replay-bands', '2566m Q2: the replay with its bands',
      `Location: the result card's "${t.watchComputer}", then "${t.end}" (on a phone, "${t.computerTable}" opened). Inspect: the computer's table. Expected: nine rows (one per printed number) under three headers, one for each y (6, 4, 2); the screen shows the three printed rows.`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 08. The worked answer: each part's value from what the program prints.
    let card = await worked(page, t, 1);
    const q2Parts = card.locator('.trace-worked-parts li');
    await expect(q2Parts).toHaveText(q2Names.map((name, k) => `${name} = ${q2Values[k]}`));
    await q2Parts.first().scrollIntoViewIfNeeded();
    await shot(page, info, locale, '08-q2-worked', '2566m Q2: the worked answer',
      `Location: the same lesson after hint 2, "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: the reasoning (a row of zeros, so the determinant is 0), then "${t.workedGrid}" with ${list(q2, locale, q2Values)}.`);

    // 09-12. 2567m Q9: one part, a determinant of -6; a dropped sign is marked wrong.
    const q9Values = values(q9); const q9Names = names(q9, locale);
    expect(q9Values).toEqual(['-6']);
    await open(page, q9, locale);
    await page.locator('.trace-sets').scrollIntoViewIfNeeded();
    await expect(page.locator(box(q9, 0))).toHaveAttribute('inputmode', 'text');
    await shot(page, info, locale, '09-q9-answer-box', '2567m Q9: the answer box',
      `Location: /learn/lesson/${row(q9).id}, the answer box. Inspect: the part. Expected: one labelled box "${q9Names[0]} =", with a text keyboard on a phone so a minus sign can be typed; no value shown.`);
    await answer(page, q9, ['6']);
    result = await handIn(page, 1);
    await expect(result.locator('.trace-checks li').first()).not.toHaveAttribute('data-passed');
    await shot(page, info, locale, '10-q9-sign-dropped', '2567m Q9: the sign dropped',
      `Location: the same lesson after answering "6" and "Hand in". Inspect: the result card. Expected: "${q9Names[0]} = 6" echoed and marked not yet.`);
    await answer(page, q9, q9Values);
    result = await handIn(page, 2);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '11-q9-right', '2567m Q9: a right hand-in',
      `Location: the same lesson after answering "${q9Values[0]}" and "Hand in". Inspect: the result card. Expected: "${q9Names[0]} = ${q9Values[0]}" marked right, full points.`);
    card = await worked(page, t, 0);
    await expect(card.locator('.trace-worked-parts li')).toHaveText([`${q9Names[0]} = ${q9Values[0]}`]);
    await card.locator('.trace-worked-parts').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '12-q9-worked', '2567m Q9: the worked answer',
      `Location: the same lesson after hints 1 and 2, "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: the printed 3x3 grid expanded along its first row, then "${q9Names[0]} = ${q9Values[0]}".`);

    // 13-16. 2567m Q5: the centre letter (a text keyboard) and how many Ds (a number pad).
    const q5Values = values(q5); const q5Names = names(q5, locale);
    expect(q5Values).toEqual(['F', '3']);
    await open(page, q5, locale);
    await page.locator('.trace-sets').scrollIntoViewIfNeeded();
    await expect(page.locator(box(q5, 0))).toHaveAttribute('inputmode', 'text');
    await expect(page.locator(box(q5, 0))).toHaveAttribute('autocapitalize', 'characters');
    await expect(page.locator(`#${q5.id}-answer-help`)).toContainText(t.answerHelpGridLetter);
    await expect(page.locator(box(q5, 1))).toHaveAttribute('inputmode', 'numeric');
    await shot(page, info, locale, '13-q5-answer-boxes', '2567m Q5: one answer box per part',
      `Location: /learn/lesson/${row(q5).id}, the answer box. Inspect: the parts. Expected: "${q5Names[0]} =" (a text keyboard that starts in capitals on a phone) and "${q5Names[1]} =" (a number pad); under the heading, "${t.answerHelpGridLetter}"; no value shown.`);
    await answer(page, q5, [q5Values[0], '4']);
    result = await handIn(page, 1);
    await expect(result.locator('.trace-checks li').nth(0)).toHaveAttribute('data-passed');
    await expect(result.locator('.trace-checks li').nth(1)).not.toHaveAttribute('data-passed');
    await shot(page, info, locale, '14-q5-one-part-wrong', '2567m Q5: a hand-in with one part wrong',
      `Location: the same lesson after answering ${list(q5, locale, [q5Values[0], '4'])} and "Hand in". Inspect: the result card. Expected: the first part right, the count of Ds not yet.`);
    await answer(page, q5, q5Values);
    result = await handIn(page, 2);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '15-q5-right', '2567m Q5: a right hand-in',
      `Location: the same lesson after answering ${list(q5, locale, q5Values)} and "Hand in". Inspect: the result card. Expected: both parts marked right, full points.`);
    card = await worked(page, t, 0);
    await expect(card.locator('.trace-worked-parts li')).toHaveText(q5Names.map((name, k) => `${name} = ${q5Values[k]}`));
    await card.locator('.trace-worked-parts').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '16-q5-worked', '2567m Q5: the worked answer',
      `Location: the same lesson after hints 1 and 2, "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: the printed 5x5 square of letters explained, then ${list(q5, locale, q5Values)}.`);

    // 17. 2567m Q5 with rows 2-13 typed and the centre letter (row 13) left blank: the paper replay stops before line
    // 16 makes dis the centre's F, so no box or narration holds it (95080da).
    await open(page, q5, locale);
    const q5Rows = programRows(q5); const letterCol = q5.table.columns.findIndex(column => column.at === 'out');
    expect(q5Rows[12].join(',')).toBe('3,3,F');
    const centreBlank = q5Rows.map((cells, r) => cells.map((cell, c) => (r === 12 && c === letterCol ? '' : cell)));
    await fillRows(page, q5, centreBlank, 12);
    await answer(page, q5, ['E', '3']);
    result = await handIn(page, 1);
    await page.getByRole('button', { name: t.diffUnlock }).click();
    await page.getByRole('button', { name: t.watchToThere }).click();
    const centreStop = page.locator('dialog.trace-replay');
    await expect(centreStop.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await expect(boxValue(page, 'dis')).not.toContainText('F');
    await expect(centreStop.locator('.trace-narration')).not.toContainText("'F'");
    await centreStop.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '17-q5-centre-blank', '2567m Q5: the centre left blank stops the replay before F is made',
      `Location: /learn/lesson/${row(q5).id} after typing rows 2-13 with the program's values but leaving the centre letter (row 13) blank, the answers ${list(q5, locale, ['E', '3'])} and "Hand in", then "${t.diffUnlock}" and "${t.watchToThere}". Inspect: the step, the dis box, the narration and the note. Expected: paused before line 16 makes dis the centre's letter: the dis box shows D (row 12's letter), nothing shows F, and the note "${t.pausedPaper}".`);
    await centreStop.getByRole('button', { name: t.close, exact: true }).click();
  });
}
