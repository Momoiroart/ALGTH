import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { posn2566mq3 as sumLesson, posn2566mq4 as setsLesson } from '../../courses/posn/src/lessons/theory2566m';
import { posn2567mq3 as boxLesson, posn2567mq6 as twoFreeLesson } from '../../courses/posn/src/lessons/theory2567m';
import { posn2561q5 as misprintLesson } from '../../courses/posn/src/lessons/theory2561';
import { posn2566eq6 as loopsLesson } from '../../courses/posn/src/lessons/theory2566e';
import { posn2565q3 as lastLineLesson } from '../../courses/posn/src/lessons/theory2565';
import { expectedSets, setText } from '../../courses/posn/src/sets';
import { deriveRounds, lessonLines } from '../../courses/posn/src/trace-core';
import { boxed } from '../../courses/posn/src/box';
import { traceCopy } from '../../courses/posn/src/copy';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 player changes up to stage 3a with Relief's 22:29, 23:52 and 01:40 fixes (Claude's claude/posn-p3 a567cb9,
// Relief's review), for the Owner's look: E16 sets answers (2566m Q4), E17 a box in the code (2567m Q3), including where
// the paper replay stops for a box, and E18 a declared misprint (2561 Q5). PC
// 1440, tablet 834 and phone 390, in English and Thai. The local demo has stage 1 only, so the course map and these
// lessons' rows come from fixtures/posn-p3-chain-student-reads.json: what a preview student reads after content.sql
// (420692a), P2's add-on (681cf0a), this chain's add-on (51da273) and a rerun of preview-learning.sql, made by Relief on
// a scratch database (row-level security as the student), progress empty. 0c6235d, 74bcbfa and a567cb9 change
// neither the seed nor the add-on, so the reads are the same. The lessons are this commit's bundle, and
// the sets typed are computed from the compiled run. Sign-in is live, as a fresh synthetic learner removed after each
// test; every lesson write (draft, note, prediction, run, completion) is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-chain PW_PORT=<free port> pnpm review posn-p3-chain.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-chain-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const loops = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000004')!;
const loopRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === loops.id).sort((a, b) => a.sort_order - b.sort_order);
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** What each picture's evidence is (REVIEW_DECK_STANDARD: every step names its evidence scope). */
const SCOPE = "the course map and these lessons' rows are browser-mocked from the scratch-database fixture; sign-in is live, as a synthetic learner removed afterwards; every lesson write is answered in the browser, so nothing is stored.";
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
  await page.goto('/login');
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
/** The working space as the compiled program fills it, derived as TracePlayground does (the boxed lesson and trace). */
const programRows = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  return deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson)).rows
    .map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
};
async function fillRows(page: Page, lesson: TraceLesson, rows: string[][]) {
  for (let round = lesson.table.example; round < rows.length; round++) {
    while (await page.locator(`#${lesson.id}-r${round}-c0`).count() === 0) await page.locator(`#${lesson.id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) {
      const input = page.locator(`#${lesson.id}-r${round}-c${col}`);
      if (await input.isEditable()) await input.fill(rows[round][col]);
    }
  }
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
async function handInNow(page: Page) {
  const button = page.locator('.trace-answer .trace-btn[data-primary]');
  await button.click();
  if (!(await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false))) await button.click();
  await expect(page.locator('.trace-result')).toBeVisible({ timeout: 15_000 });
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
  test(`${locale} P3.1 player changes: sets, a box in the code, a declared misprint`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(70 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 01. The Loops unit with this chain's lessons in the ledger's order.
    await page.goto(`/learn/courses?unit=${loops.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(loopRows.map(item => item.title[locale] || item.slug));
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await shot(page, info, locale, '01-loops-unit', `Course map: Loops (${loopRows.length} lessons)`,
      `Location: /learn/courses with "${loops.title[locale]}" picked. Inspect: the tiles. Expected: ${loopRows.length} lessons in the ledger's order, including the sets questions (2566m Q4, 2567m Q6) and the box questions (2566m Q3, 2567m Q3, 2567m Q4).`);

    // 02-03. E16: one box per part, read back as a set, then the result card echoing each part.
    await open(page, setsLesson, locale);
    const sets = expectedSets(setsLesson.answer as Parameters<typeof expectedSets>[0], traceOf(setsLesson));
    for (const [k, set] of sets.entries()) await page.locator(k ? `#${setsLesson.id}-answer-${k}` : `#${setsLesson.id}-answer`).fill(setText(set));
    const fieldset = page.locator('.trace-sets');
    await fieldset.scrollIntoViewIfNeeded();
    await expect(fieldset.locator('.trace-set-read').first()).not.toBeEmpty();
    await shot(page, info, locale, '02-sets-answer', '2566m Q4: one box per part, read back as a set',
      `Location: /learn/lesson/${row(setsLesson).id}, the answer box. Inspect: the parts. Expected: one labelled box per part (the paper's expression, then "="), each read back under it as a set, typed here as the right sets computed from the compiled run.`);
    const handIn = page.locator('.trace-answer .trace-btn[data-primary]');
    await handIn.click();
    if (!(await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false))) await handIn.click();
    const result = page.locator('.trace-result');
    await expect(result).toBeVisible({ timeout: 15_000 });
    await result.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-sets-result', '2566m Q4: the result card',
      `Location: the same lesson after "Hand in" with the right sets (the run and the completion are answered in the browser). Inspect: the result card. Expected: each part named and echoed with its set, marked right; order and repeats do not matter.`);

    // 04-05. E17: the box stays a box in the code, the working space and the narration, and the answer is one number.
    await open(page, boxLesson, locale);
    const code = page.locator('.trace-code, pre').filter({ has: page.locator('.trace-box') }).first();
    await expect(page.locator('.trace-box').first()).toBeVisible();
    await code.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-box-in-code', '2567m Q3: the box in the code',
      `Location: /learn/lesson/${row(boxLesson).id}. Inspect: the code and the working space. Expected: the paper's box drawn as a bordered box where the compiled program has its value (read as "${t.box}"); no view names the value before the answer is right.`);
    const number = page.locator(`#${boxLesson.id}-answer`);
    await number.scrollIntoViewIfNeeded();
    await expect(number).toBeVisible();
    // Focused, so the field is shown with its focus ring (on a PC the code and the field share one screen with step 04).
    await number.focus();
    await shot(page, info, locale, '05-box-answer', '2567m Q3: the box\'s value as one number',
      `Location: the same lesson, the answer box. Inspect: the field. Expected: one short number field with a visible label for the box's value, focused (its focus ring shows).`);

    // 06-07. E17 with fix 3: a right working space and the off-by-one 47. Where the paper first differs, and the paper
    // replay stop before the check that would decide the box.
    await open(page, boxLesson, locale);
    const boxRows = programRows(boxLesson);
    expect(boxRows).toHaveLength(10);
    await fillRows(page, boxLesson, boxRows);
    expect(boxLesson.blank?.text).toBe('48');
    await page.locator(`#${boxLesson.id}-answer`).fill('47');
    await handIn.click();
    if (!(await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false))) await handIn.click();
    await expect(page.locator('.trace-result')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const diff = page.locator('.trace-diff');
    await expect(diff).toContainText(t.diffBox);
    await expect(diff.getByRole('heading', { level: 4 })).toHaveText(t.diffTitleBox);
    await expect(diff).toContainText(t.pauseRuleBox);
    await diff.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '06-box-difference', '2567m Q3: where the replay stops, for a box',
      `Location: /learn/lesson/${row(boxLesson).id} after typing the ${boxRows.length - 1} rows with the program's values, answering 47 (one too few) and "Hand in", then "${t.diffUnlock}". Inspect: the card. Expected: the heading "${t.diffTitleBox}" (not "first differs"), "${t.diffBox}" and the rule "${t.pauseRuleBox}" It names no row, no check and no value.`);
    await page.getByRole('button', { name: t.watchToThere }).click();
    const dialog = page.locator('dialog.trace-replay');
    await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedBox);
    await dialog.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '07-box-replay-stop', '2567m Q3: the paper replay stops before the box is decided',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the running line, the boxes and the note. Expected: paused before the last check of line 12 that is still true, so no check that would decide the box is shown; the note "${t.pausedBox}"`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 08. E18: the code stays as printed, and the note under it says how the program reads the misprint.
    await open(page, misprintLesson, locale);
    const note = page.locator('.trace-misprint[role="note"]');
    await expect(note).toHaveCount(1);
    await note.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '08-misprint-note', '2561 Q5: a misprint on the paper, declared',
      `Location: /learn/lesson/${row(misprintLesson).id}. Inspect: the code and the note under it. Expected: the code as printed (with "= =", which is not C) and the note saying the program reads it as "==".`);

    // 09. A right working space and a wrong sum (2566m Q3): with hint 1, the replay plays to the end and says the
    // difference is in the answer ('match'), not where the paper differs.
    await open(page, sumLesson, locale);
    await fillRows(page, sumLesson, programRows(sumLesson));
    await page.locator(`#${sumLesson.id}-answer`).fill('90');
    await handIn.click();
    if (!(await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false))) await handIn.click();
    await expect(page.locator('.trace-result')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.trace-diff-locked, .trace-diff')).toHaveCount(0);
    await page.getByRole('button', { name: t.revealHint.replace('{n}', '1') }).click();
    await page.locator('.trace-hint .trace-btn').first().click();
    const matchReplay = await toPause(page, t);
    await expect(matchReplay.locator('.trace-pause')).toHaveText(t.pausedMatch);
    await expect(matchReplay.getByRole('button', { name: t.end, exact: true })).toBeVisible();
    await expect(matchReplay.getByRole('button', { name: t.toPause, exact: true })).toHaveCount(0);
    await matchReplay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '09-match-text', '2566m Q3: a right paper with a wrong answer',
      `Location: /learn/lesson/${row(sumLesson).id} after typing every row with the program's values, answering 90 (not the sum) and "Hand in", then "${t.revealHint.replace('{n}', '1')}", hint 1's replay and "${t.end}". Inspect: the note under the narration and the jump button. Expected: the replay has played to the end, the note says "${t.pausedMatch}", and the jump button reads "${t.end}" (not "${t.toPause}"); the result card offers no "first differs" (there is none).`);
    await matchReplay.getByRole('button', { name: t.close, exact: true }).click();

    // 10. Two free example rows (2567m Q6): the button names both, and the free replay pauses after row 2.
    await open(page, twoFreeLesson, locale);
    const freeLabel = twoFreeLesson.copy?.watchExample?.[locale] ?? '';
    expect(freeLabel).toContain('2');
    await page.getByRole('button', { name: freeLabel, exact: true }).click();
    const freeReplay = await toPause(page, t);
    // The lesson's own words for two example rows (its copy), else the player's.
    const freePause = twoFreeLesson.copy?.pausedExample?.[locale] ?? t.pausedExample;
    await expect(freeReplay.locator('.trace-pause')).toHaveText(freePause);
    await expect(boxValue(page, 'ch1')).toContainText('D');
    await freeReplay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '10-two-free-rows', '2567m Q6: the free replay of rows 1 and 2',
      `Location: /learn/lesson/${row(twoFreeLesson).id}, "${freeLabel}" in the working space, then "${t.toPause}" (a quiz on the way answered with "${t.quizShow}"). Inspect: the status line, the ch1 box, the computer's table and the note. Expected: paused after row 2 (x = 5) and before line 17 makes row 3's letter: the ch1 box shows D, row 2's letter, never row 3's E; "${freePause}".`);
    await freeReplay.getByRole('button', { name: t.close, exact: true }).click();

    // 11. 2567m Q6 with x filled and the letters left blank: the paper replay stops where row 3's letter is made
    // (before line 17), so no box holds a letter the paper lacks.
    await open(page, twoFreeLesson, locale);
    const xOnly = programRows(twoFreeLesson).map(cells => cells.map((cell, c) => (twoFreeLesson.table.columns[c].at === 'out' ? '' : cell)));
    await fillRows(page, twoFreeLesson, xOnly);
    await page.locator(`#${twoFreeLesson.id}-answer`).fill('{A}');
    await handInNow(page);
    await page.getByRole('button', { name: t.diffUnlock }).click();
    await page.getByRole('button', { name: t.watchToThere }).click();
    const blankStop = page.locator('dialog.trace-replay');
    // Hint 1's own replay runs through row 3, past this stop, so the replay opens here without a pause note.
    await expect(blankStop.locator('.trace-replay-status')).toContainText('13');
    await expect(boxValue(page, 'ch1')).toContainText('D');
    await blankStop.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '11-blank-letters-stop', '2567m Q6: blank letters stop the replay before the letter is made',
      `Location: /learn/lesson/${row(twoFreeLesson).id} after typing only x in every row (letters left blank), the answer {A} and "Hand in", then "${t.diffUnlock}" and "${t.watchToThere}". Inspect: the step and the ch1 box. Expected: the replay opens at step 13, before line 17 makes row 3's letter E: the ch1 box shows D (row 2's letter). Hint 1's own replay covers row 3, so the learner may play on from here; no pause note at this step.`);
    await blankStop.getByRole('button', { name: t.close, exact: true }).click();

    // 12. 2566e Q6 with every row right and a trap answer: the card names line 14, the printf whose text differs,
    // though the replay stops earlier (before line 12).
    await open(page, loopsLesson, locale);
    await fillRows(page, loopsLesson, programRows(loopsLesson));
    await page.locator(`#${loopsLesson.id}-answer`).fill('SUM = 207 SUM = 55');
    await handInNow(page);
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const lineCard = page.locator('.trace-diff');
    await expect(lineCard).toContainText(locale === 'en' ? 'line 14' : 'บรรทัด 14');
    await expect(lineCard).not.toContainText(locale === 'en' ? 'line 12' : 'บรรทัด 12');
    await lineCard.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '12-trap-answer-line', '2566e Q6: a trap answer, and the card names line 14',
      `Location: /learn/lesson/${row(loopsLesson).id} after typing every row with the program's values, the answer "SUM = 207 SUM = 55" and "Hand in", then "${t.diffUnlock}". Inspect: the card's text. Expected: it asks whether the answer is exactly what line 14 prints (line 14 is the printf), never line 12.`);

    // 13. 2565 Q3 with every row and the first six lines right, and the last line wrong: the replay stops before the
    // last x's later passes (before line 12 at y = 24), with the last row's B and Z, and the card names line 20.
    await open(page, lastLineLesson, locale);
    await fillRows(page, lastLineLesson, programRows(lastLineLesson));
    const printed = traceOf(lastLineLesson).stdout.replace(/\r\n?/g, '\n').split('\n').filter((line, i, all) => line !== '' || i < all.length - 1);
    const lastLine = printed.at(-1)!;
    expect(lastLine.startsWith('Char = B')).toBe(true);
    await page.locator(`#${lastLineLesson.id}-answer`).fill([...printed.slice(0, -1), lastLine.replace('Char = B', 'Char = Y')].join('\n'));
    await handInNow(page);
    await page.getByRole('button', { name: t.diffUnlock }).click();
    await expect(page.locator('.trace-diff')).toContainText(locale === 'en' ? 'line 20' : 'บรรทัด 20');
    await page.getByRole('button', { name: t.watchToThere }).click();
    const lastStop = page.locator('dialog.trace-replay');
    await expect(lastStop.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await expect(boxValue(page, 'ch3')).toContainText('B');
    await expect(boxValue(page, 'ch4')).toContainText('Z');
    await lastStop.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '13-last-line-stop', '2565 Q3: a wrong last line stops before the last pass of x',
      `Location: /learn/lesson/${row(lastLineLesson).id} after typing the rows, the first six lines right and the last as "Char = Y   Z", then "Hand in", "${t.diffUnlock}" (its card names line 20) and "${t.watchToThere}". Inspect: the step and the boxes. Expected: paused just after the last row, before line 12 runs for y = 24, with ch3 B and ch4 Z (the last row's letters); the replay does not play x = 25's remaining passes, and the note "${t.pausedPaper}".`);
    await lastStop.getByRole('button', { name: t.close, exact: true }).click();

    // 14-15. 2565 Q3 with the six rows, a 7th row the computer never makes, and the wrong last line: the card keeps the
    // extra row's text (row 7, the check on line 7), and the replay stops before the last x's later passes (a567cb9).
    await open(page, lastLineLesson, locale);
    await fillRows(page, lastLineLesson, [...programRows(lastLineLesson), ['26', '24', 'B', 'Z']]);
    await page.locator(`#${lastLineLesson.id}-answer`).fill([...printed.slice(0, -1), lastLine.replace('Char = B', 'Char = Y')].join('\n'));
    await handInNow(page);
    await page.getByRole('button', { name: t.diffUnlock }).click();
    const extraCard = page.locator('.trace-diff');
    await expect(extraCard).toContainText(locale === 'en' ? 'row 7' : 'แถวที่ 7');
    await expect(extraCard).toContainText(locale === 'en' ? 'line 7' : 'บรรทัด 7');
    await expect(extraCard).not.toContainText(locale === 'en' ? 'line 20' : 'บรรทัด 20');
    await extraCard.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '14-extra-row-card', '2565 Q3: a 7th row the computer never makes',
      `Location: /learn/lesson/${row(lastLineLesson).id} after typing the six rows, a 7th row (26, 24, B, Z), the first six lines right and the last as "Char = Y   Z", then "Hand in" and "${t.diffUnlock}". Inspect: the card. Expected: it names row 7 as a row the computer never makes and points to the check on line 7 (not "your working space matches the computer").`);
    await page.getByRole('button', { name: t.watchToThere }).click();
    const extraStop = page.locator('dialog.trace-replay');
    await expect(extraStop.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await expect(boxValue(page, 'ch3')).toContainText('B');
    await expect(boxValue(page, 'x')).toContainText('25');
    await extraStop.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '15-extra-row-stop', '2565 Q3: the extra row\'s stop',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the step and the boxes. Expected: the same stop as a wrong last line, just after row 6 and before line 12 runs for y = 24 (x = 25, ch3 B, ch4 Z); the loop's end is never played, and the note "${t.pausedPaper}".`);
    await extraStop.getByRole('button', { name: t.close, exact: true }).click();
  });
}
