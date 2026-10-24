import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { posn2567mq3 as boxLesson, posn2567mq5 as q5, posn2567mq6 as q6, posn2567mq8 as q8 } from '../../courses/posn/src/lessons/theory2567m';
import { posn2562q3 as q3 } from '../../courses/posn/src/lessons/theory2562';
import { posn2565q3 } from '../../courses/posn/src/lessons/theory2565';
import { posn2566eq6 } from '../../courses/posn/src/lessons/theory2566e';
import { posn2566mq1 as q1, posn2566mq4 as setsLesson } from '../../courses/posn/src/lessons/theory2566m';
import { posn2563q3 as printedLesson } from '../../courses/posn/src/lessons/theory2563';
import { deriveRounds, fill, lessonLines } from '../../courses/posn/src/trace-core';
import { boxed } from '../../courses/posn/src/box';
import { columnName, copyFor, type PlayerCopy } from '../../courses/posn/src/components/shared';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 stage 3e (Claude's claude/posn-p3-3e 12174fc, Relief's review): the texts at a replay stop
// say where it is (inside a row, before a row starts, early before a difference, before the last row for a box), 2562
// Q3's boxes read as C reads constants (with their notes and the mask), and the Thai and capitals fixes. PC 1440, tablet
// 834 and phone 390, in English and Thai. The course map and lesson rows come from fixtures/posn-p3-3d-student-reads.json
// (all 37 POSN lessons; 12174fc changes no seed or add-on, only a seed comment): what a preview student reads after
// content.sql (420692a), P2's add-on (681cf0a), 3d's add-on (4ca5b53) and a rerun of preview-learning.sql, made by Relief
// on a scratch database (row-level security as the student), progress empty. The lessons are this commit's bundle; the
// rows typed and every expected card, note and mark were computed from the compiled runs with this commit's modules
// (Relief's probe of 12174fc). Sign-in is live, as a fresh synthetic learner removed after each test; every lesson write
// (draft, note, prediction, hint, run, completion) is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-3e PW_PORT=<free port> pnpm review posn-p3-3e.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3d-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** The working space as the compiled program fills it (rounds derived as TracePlayground does): one row per round. */
const programRows = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  const rounds = deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson));
  return rounds.rows.map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
};
/** The player's copy for a lesson: row wording for event rows and the lesson's own texts (as TracePlayground reads it). */
const copy = (locale: Locale, lesson: TraceLesson): PlayerCopy => copyFor(locale, boxed(lesson, traceOf(lesson)).lesson);
const box = (lesson: TraceLesson, k: number) => (k ? `#${lesson.id}-answer-${k}` : `#${lesson.id}-answer`);
const cell = (lesson: TraceLesson, round: number, col: number) => `#${lesson.id}-r${round}-c${col}`;
const letterColumn = (lesson: TraceLesson) => lesson.table.columns.findIndex(column => column.at === 'out');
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
  // The POSN lessons without a row in the fixture get the same shape of row, read from the map.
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
/** Writes the learner's rows (from the first row after the examples up to row index upTo) as the program fills them. */
async function fillRows(page: Page, lesson: TraceLesson, rows: string[][], upTo: number) {
  for (let round = lesson.table.example; round <= upTo; round++) {
    while (await page.locator(cell(lesson, round, 0)).count() === 0) await page.locator(`#${lesson.id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) {
      const input = page.locator(cell(lesson, round, col));
      if (await input.isEditable()) await input.fill(rows[round][col]);
    }
  }
}
async function revealHints(page: Page, t: PlayerCopy, upTo: number) {
  for (let n = 1; n <= upTo; n++) await page.getByRole('button', { name: fill(t.revealHint, { n }) }).click();
}
async function worked(page: Page, t: PlayerCopy, hintsUsed: number): Promise<Locator> {
  for (let n = hintsUsed + 1; n <= 2; n++) await page.getByRole('button', { name: fill(t.revealHint, { n }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.getByRole('button', { name: t.confirmYes }).click();
  const card = page.locator('.trace-worked');
  await expect(card.getByRole('heading', { name: t.workedTitle })).toBeVisible();
  return card;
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
/** Steps the open replay forward until the narration starts with the given line. */
async function stepToLine(page: Page, t: PlayerCopy, locale: Locale, line: number) {
  const dialog = page.locator('dialog.trace-replay');
  const narration = dialog.locator('.trace-narration');
  const start = locale === 'en' ? `Line ${line}:` : `บรรทัด ${line}:`;
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  for (let k = 0; k < 40 && !((await narration.textContent()) ?? '').trim().startsWith(start); k++) {
    if ((await next.getAttribute('aria-disabled')) === 'true') throw new Error(`the replay's gate ends before line ${line}`);
    await next.click();
  }
  await expect(narration).toContainText(start);
  return dialog;
}
/** A memory box's shown value in the replay (its dt is the variable's name). */
const memoryBox = (page: Page, name: string) =>
  page.locator('dialog.trace-replay .trace-boxes > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${name}$`) }) });
async function closeReplay(page: Page, t: PlayerCopy) {
  await page.locator('dialog.trace-replay').getByRole('button', { name: t.close, exact: true }).click();
  await expect(page.locator('dialog.trace-replay')).toHaveCount(0);
}
/** The result card's difference block (shown once hint 1 is used). */
async function diffCard(page: Page, title: string) {
  const diff = page.locator('.trace-result .trace-diff');
  await expect(diff.getByRole('heading', { level: 4 })).toHaveText(title);
  await diff.scrollIntoViewIfNeeded();
  return diff;
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence scope: ${SCOPE}`, fullPage: false });
};

/**
 * The three lessons whose printed letter is written at the end of the row before (2567m Q6, 2567m Q5, 2562 Q3), with what
 * Relief's probe of 12174fc's modules gives: the hint buttons' rows, the missing paper (rows up to index missingTo) and
 * its card's line, the wrong letter (in the first row after the examples) and its card's line, and a wrong answer.
 */
const ROW_STOPS = [
  { key: 'q6', name: '2567m Q6', lesson: q6, hintRows: [3, 4], missingTo: 3, missingLine: 17, wrongLine: 17, mine: 'F', wrong: ['A'] },
  { key: 'q5', name: '2567m Q5', lesson: q5, hintRows: [2, 3], missingTo: 2, missingLine: 16, wrongLine: 16, mine: 'F', wrong: ['Z', '0'] },
  { key: 'q3', name: '2562 Q3', lesson: q3, hintRows: [2, 3], missingTo: 2, missingLine: 14, wrongLine: 14, mine: 'F', wrong: ["'A'", '0', '1'] },
] as const;

for (const locale of ['en', 'th'] as const) {
  test(`${locale} P3.1 stage 3e: stops inside a row and before a row starts (2567m Q6, 2567m Q5, 2562 Q3)`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(120 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    let step = 1;
    const n = () => String(step++).padStart(2, '0');
    for (const scene of ROW_STOPS) {
      const { lesson } = scene; const t = copy(locale, lesson); const rows = programRows(lesson); const ex = lesson.table.example;
      const letter = letterColumn(lesson);
      await open(page, lesson, locale);

      // The free replay stops just before the example ends: the next step writes the next row's letter.
      await page.locator('.trace-work').getByRole('button', { name: t.watchExample, exact: true }).click();
      let replay = await toPause(page, t);
      await expect(replay.locator('.trace-pause')).toHaveText(t.pausedExampleCut);
      await replay.locator('.trace-say').scrollIntoViewIfNeeded();
      await shot(page, info, locale, `${n()}-${scene.key}-free-note`, `${scene.name}: where the free replay stops`,
        `Location: /learn/lesson/${row(lesson).id}, "${t.watchExample}", then "${t.toPause}". Inspect: the note at the pause. Expected: "${t.pausedExampleCut}" (it stops just before the example ${ex > 1 ? 'rows end' : 'ends'}, before the step that writes the next letter, so it never shows a letter the learner writes).`);
      await closeReplay(page, t);

      // Hint 1 and 2: each button says its replay stops just before the row ends.
      await revealHints(page, t, 2);
      const buttons = page.locator('.trace-hint .trace-btn');
      const labels = scene.hintRows.map(round => fill(t.watchRoundCut, { round }));
      await expect(buttons).toHaveText(labels);
      await page.locator('.trace-hint').first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, `${n()}-${scene.key}-hint-buttons`, `${scene.name}: the hint buttons`,
        `Location: the same lesson after "${fill(t.revealHint, { n: 1 })}" and "${fill(t.revealHint, { n: 2 })}". Inspect: each hint's replay button. Expected: "${labels[0]}" and "${labels[1]}" (each replay stops just before that row ends, where the next letter is written).`);

      // A paper that stops early: the card says the replay stops just before the paper's last row ends.
      await fillRows(page, lesson, rows, scene.missingTo);
      await answer(page, lesson, [...scene.wrong]);
      await handIn(page, 1);
      let diff = await diffCard(page, t.diffTitle);
      const missing = fill(t.diffMissingInside, { rows: scene.missingTo + 1, line: scene.missingLine });
      await expect(diff).toContainText(missing);
      await expect(diff).toContainText(t.pauseRule);
      await shot(page, info, locale, `${n()}-${scene.key}-missing-card`, `${scene.name}: a paper that stops after row ${scene.missingTo + 1}`,
        `Location: the same lesson with rows ${ex + 1}-${scene.missingTo + 1} written as the program runs, a wrong answer, then "Hand in". Inspect: "${t.diffTitle}". Expected: "${missing}" and the rule "${t.pauseRule}".`);

      // A wrong letter in the first row the learner writes: the card says the replay stops before that row starts.
      await page.locator(cell(lesson, ex, letter)).fill(scene.mine);
      await handIn(page, 2);
      diff = await diffCard(page, t.diffTitle);
      const wrong = fill(t.diffWrongEarly, { round: ex + 1, column: columnName(t, lesson.table.columns[letter]), mine: `'${scene.mine}'`, line: scene.wrongLine });
      await expect(diff).toContainText(wrong);
      await shot(page, info, locale, `${n()}-${scene.key}-wrong-card`, `${scene.name}: a wrong letter in row ${ex + 1}`,
        `Location: the same lesson after changing row ${ex + 1}'s letter from ${rows[ex][letter]} to ${scene.mine}, then "Hand in". Inspect: "${t.diffTitle}" and the marked box. Expected: "${wrong}" (that letter is written at the end of the row before), and row ${ex + 1}'s letter box marked.`);
    }
  });

  test(`${locale} P3.1 stage 3e: the box's stop before the last row (2567m Q8) and the plain one (2567m Q3)`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(126 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    const t = copy(locale, q8); const rows = programRows(q8);

    // 13. A right paper (rows 2-5) with a wrong box at hint 2: the box's own card and note, which say it stops early.
    await open(page, q8, locale);
    await revealHints(page, t, 2);
    await fillRows(page, q8, rows, 4);
    await page.locator(box(q8, 0)).fill('14');
    await handIn(page, 1);
    let diff = await diffCard(page, t.diffTitleBox);
    await expect(diff).toContainText(t.diffBoxEarly);
    await expect(diff).toContainText(t.pauseRuleBox);
    await shot(page, info, locale, '13-q8-right-paper-card', '2567m Q8: a right paper at hint 2, the box card',
      `Location: /learn/lesson/${row(q8).id} after both hints, rows 2-5 as the program runs them (x = 0, y = 3 to 6), the answer 14 and "Hand in". Inspect: "${t.diffTitleBox}". Expected: "${t.diffBoxEarly}" (the stop comes before the last row, so the rest is not compared) and "${t.pauseRuleBox}".`);

    // 14. Its replay: the box's early note (hint 2's replay ends at the same step; the paper's reason wins the tie).
    await diff.getByRole('button', { name: t.watchToThere }).click();
    let replay = page.locator('dialog.trace-replay');
    await expect(replay.locator('.trace-pause')).toHaveText(t.pausedBoxEarly);
    await expect(memoryBox(page, 'y').locator('dd')).not.toContainText('12');
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '14-q8-right-paper-replay', '2567m Q8: the replay at the box\'s stop',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the note at the pause and y's box. Expected: "${t.pausedBoxEarly}", paused where row 4 opens (x = 0), and no y of 12.`);
    await closeReplay(page, t);

    // 15. Row 4 wrong (y = 6): its difference is at the box's stop, so the paper's own card and note win.
    await page.locator(cell(q8, 3, 1)).fill('6');
    await handIn(page, 2);
    diff = await diffCard(page, t.diffTitle);
    const wrong = fill(t.diffWrong, { round: 4, column: 'y', mine: '6', line: 12 });
    await expect(diff).toContainText(wrong);
    await expect(diff).toContainText(t.pauseRule);
    await shot(page, info, locale, '15-q8-row4-card', '2567m Q8: row 4 wrong at the box\'s stop',
      `Location: the same lesson after changing row 4's y from 5 to 6, then "Hand in". Inspect: "${t.diffTitle}". Expected: "${wrong}" and "${t.pauseRule}" (the paper's own card, not the box's).`);

    // 16. Its replay: the paper's note.
    await diff.getByRole('button', { name: t.watchToThere }).click();
    replay = page.locator('dialog.trace-replay');
    await expect(replay.locator('.trace-pause')).toHaveText(t.pausedPaper);
    await replay.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '16-q8-row4-replay', '2567m Q8: the replay for row 4',
      `Location: the replay opened by "${t.watchToThere}". Inspect: the note at the pause. Expected: "${t.pausedPaper}", at the same step as before (where row 4 opens).`);
    await closeReplay(page, t);

    // 17. 2567m Q3: the box's stop is in the last row, so its card keeps the plain text.
    const tb = copy(locale, boxLesson);
    await open(page, boxLesson, locale);
    await revealHints(page, tb, 1);
    await fillRows(page, boxLesson, programRows(boxLesson), boxLesson.table.example + 8);
    await page.locator(box(boxLesson, 0)).fill('4');
    await handIn(page, 1);
    diff = await diffCard(page, tb.diffTitleBox);
    await expect(diff).toContainText(tb.diffBox);
    await expect(diff).not.toContainText(tb.diffBoxEarly);
    await expect(diff).toContainText(tb.pauseRuleBox);
    await shot(page, info, locale, '17-q3m-plain-box-card', '2567m Q3: the plain box card',
      `Location: /learn/lesson/${row(boxLesson).id} after hint 1, all 10 rows as the program runs them, the answer 4 and "Hand in". Inspect: "${tb.diffTitleBox}". Expected: "${tb.diffBox}" (no "rounds after it are not compared": the stop is in the last row) and "${tb.pauseRuleBox}".`);
  });

  test(`${locale} P3.1 stage 3e: a stop moved before its difference (2565 Q3, 2566e Q6)`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(132 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    const scenes = [
      { key: '2565q3', name: '2565 Q3', lesson: posn2565q3, line: 20, answer: [...traceOf(posn2565q3).stdout.split('\n').slice(0, 6), 'Char = B   Y'].join('\n'),
        written: 'the six "B  U" to "B  Z" lines right and the last line "Char = B   Y"' },
      { key: '2566eq6', name: '2566e Q6', lesson: posn2566eq6, line: 14, answer: 'SUM = 208 SUM = 55', written: '"SUM = 208 SUM = 55" (the first sum wrong)' },
    ];
    let step = 18;
    for (const scene of scenes) {
      const { lesson } = scene; const t = copy(locale, lesson); const rows = programRows(lesson);
      await open(page, lesson, locale);
      await revealHints(page, t, 1);
      await fillRows(page, lesson, rows, rows.length - 1);
      await page.locator(box(lesson, 0)).fill(scene.answer);
      await handIn(page, 1);
      const diff = await diffCard(page, t.diffTitle);
      const text = fill(t.diffOutput, { line: scene.line });
      await expect(diff).toContainText(text);
      await expect(diff).toContainText(t.pauseRuleEarly);
      await shot(page, info, locale, `${String(step++).padStart(2, '0')}-${scene.key}-early-card`, `${scene.name}: a wrong printed line, the early rule`,
        `Location: /learn/lesson/${row(lesson).id} after hint 1, every row of the working space as the program runs, the answer ${scene.written} and "Hand in". Inspect: "${t.diffTitle}" and the rule under it. Expected: "${text}" and "${t.pauseRuleEarly}" (the stop comes before the difference).`);

      await diff.getByRole('button', { name: t.watchToThere }).click();
      const replay = page.locator('dialog.trace-replay');
      await expect(replay.locator('.trace-pause')).toHaveText(t.pausedEarly);
      await replay.locator('.trace-say').scrollIntoViewIfNeeded();
      await shot(page, info, locale, `${String(step++).padStart(2, '0')}-${scene.key}-early-note`, `${scene.name}: the replay's early note`,
        `Location: the replay opened by "${t.watchToThere}". Inspect: the note at the pause. Expected: "${t.pausedEarly}" (paused before line ${scene.line} prints, ahead of a step that changes a value the paper does not show yet).`);
      await closeReplay(page, t);
    }
  });

  test(`${locale} P3.1 stage 3e: 2562 Q3's boxes read as C reads constants`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(138 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    const t = copy(locale, q3);
    expect(q3.boxes?.map(item => item.var)).toEqual(['ch', 'm', 'j']);
    await open(page, q3, locale);

    // 22. Each box has its own help: the char's (single quotes) and a number's. Read in each field's own row: at 12174fc
    // the char's help shares its id with the fieldset's help (both posn-2562-q3-answer-help), Relief's P3 in the REVIEW.
    const helps = [t.answerHelpBoxChar, t.answerHelpBoxNumber, t.answerHelpBoxNumber];
    const sets = page.locator('.trace-sets .trace-set');
    await expect(sets).toHaveCount(3);
    for (const [k, help] of helps.entries()) {
      await expect(sets.nth(k).locator('.trace-set-read')).toHaveText(help);
      await expect(sets.nth(k).locator('input')).toHaveAttribute('aria-describedby', `${box(q3, k).slice(1)}-help`);
    }
    await expect(page.locator('.trace-answer')).toContainText(t.answerHelpBoxes);
    await page.locator('.trace-sets').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '22-q3-box-help', '2562 Q3: each box\'s own help',
      `Location: /learn/lesson/${row(q3).id}, the answer box. Inspect: the help under each field. Expected: "${t.answerHelpBoxes}", then under ch "${t.answerHelpBoxChar}", and under m and j "${t.answerHelpBoxNumber}".`);

    // 23. The masked replay at line 5: m and j are declared with no value yet (only set values are hidden).
    await page.locator('.trace-work').getByRole('button', { name: t.watchExample, exact: true }).click();
    const replay = await stepToLine(page, t, locale, 5);
    for (const name of ['ch', 'm', 'j']) await expect(memoryBox(page, name).locator('dd')).toContainText(t.noValue);
    await expect(replay.locator('.trace-replay-state')).toContainText(t.hiddenNote.split('{names}')[0].trim());
    await replay.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '23-q3-replay-line-5', '2562 Q3: the replay at line 5',
      `Location: "${t.watchExample}", stepped to line 5 (int x,y,m,j;). Inspect: the memory boxes and the note under them. Expected: ch, m and j (and x, y) with "?" (${t.noValue}), none drawn as a box yet, and the note "${fill(t.hiddenNote, { names: 'ch, m, j' })}" (or its list form).`);
    // Line 7 sets m: only m (and ch, set on line 6) become boxes; j still has no value.
    await stepToLine(page, t, locale, 7);
    for (const name of ['ch', 'm']) await expect(memoryBox(page, name).locator('dd')).not.toContainText(t.noValue);
    await expect(memoryBox(page, 'j').locator('dd')).toContainText(t.noValue);
    await closeReplay(page, t);

    // 24. 066 is octal (54, the character '6'): the first letter is not yet; the step is right; no note.
    const marks = async (values: string[], attempt: number) => {
      await answer(page, q3, values);
      const result = await handIn(page, attempt);
      return { result, checks: result.locator('.trace-checks li') };
    };
    let { result, checks } = await marks(['066', '0', '1'], 1);
    await expect(checks.nth(0)).not.toHaveAttribute('data-passed');
    await expect(checks.nth(1)).toHaveAttribute('data-passed');
    await expect(result.locator('.trace-wrap')).toHaveCount(0);
    await shot(page, info, locale, '24-q3-octal-066', '2562 Q3: ch = 066, m = 0, j = 1',
      `Location: the same lesson after answering 066, 0 and 1 and "Hand in". Inspect: the result card. Expected: "${fill(t.checkBoxesFirst, { var: 'ch' })}" not yet (C reads 066 as octal 54, the character '6'), "${fill(t.checkBoxesStep, { a: 'j', b: 'm' })}" right, and no note.`);

    // 25. 'A' 0 257: both rules not yet; the step's note speaks only of the step (true though ch is wrong).
    ({ result, checks } = await marks(["'A'", '0', '257'], 2));
    await expect(checks.nth(0)).not.toHaveAttribute('data-passed');
    await expect(checks.nth(1)).not.toHaveAttribute('data-passed');
    const stepNote = fill(t.boxesWrap, { a: 'j', b: 'm', value: 257, first: 'ch' });
    await expect(result.locator('.trace-wrap')).toHaveCount(1);
    await expect(result.locator('.trace-wrap')).toHaveText(stepNote);
    await result.locator('.trace-wrap').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '25-q3-a-0-257', "2562 Q3: 'A' 0 257 and the step's note",
      `Location: the same lesson after answering 'A', 0 and 257 and "Hand in". Inspect: the two rules and the note. Expected: both not yet, and "${stepNote}" (about the step only; it says nothing of ch).`);

    // 26. 322 wraps around to 'B' (322 − 256 = 66): ch's own note; the step is right.
    ({ result, checks } = await marks(['322', '0', '1'], 3));
    await expect(checks.nth(0)).not.toHaveAttribute('data-passed');
    await expect(checks.nth(1)).toHaveAttribute('data-passed');
    const chNote = fill(t.boxesWrapFirst, { value: 322, first: 'ch' });
    await expect(result.locator('.trace-wrap')).toHaveCount(1);
    await expect(result.locator('.trace-wrap')).toHaveText(chNote);
    await result.locator('.trace-wrap').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '26-q3-322', "2562 Q3: ch = 322 and ch's note",
      `Location: the same lesson after answering 322, 0 and 1 and "Hand in". Inspect: the two rules and the note. Expected: the first-letter rule not yet, the step rule right, and "${chNote}".`);

    // 27. 'B' 07 010: octal 7 and 8, a step of 1: right.
    ({ result } = await marks(["'B'", '07', '010'], 4));
    await expect(result).toHaveAttribute('data-passed');
    await expect(result.locator('.trace-echo')).toContainText('m = 07');
    await shot(page, info, locale, '27-q3-right-octal', "2562 Q3: 'B' 07 010, right",
      `Location: the same lesson after answering 'B', 07 and 010 and "Hand in". Inspect: the result card. Expected: the values echoed as written (ch = 'B', m = 07, j = 010), both rules right (C reads 07 and 010 as 7 and 8, a step of 1), full points.`);
  });

  test(`${locale} P3.1 stage 3e: Thai readings and capitals (2566m Q1, 2567m Q8, 2563 Q3, 2566m Q4)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const made = freshLearner(144 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 28. 2566m Q1: the loop-only column header ("เฉพาะลูป บรรทัด 5" keeps บรรทัด whole on a phone).
    const t1 = copy(locale, q1);
    await open(page, q1, locale);
    const heads = page.locator('.trace-table thead th .trace-col-kind');
    for (const line of ['5', '14']) await expect(heads.filter({ hasText: new RegExp(`^${fill(t1.loopOnly, { lines: line })}$`) })).toHaveCount(1);
    await page.locator('.trace-scratch').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '28-q1-loop-header', '2566m Q1: the loop-only column headers',
      `Location: /learn/lesson/${row(q1).id}, the working space. Inspect: the headers of the two printed columns. Expected: "${fill(t1.loopOnly, { lines: '5' })}" and "${fill(t1.loopOnly, { lines: '14' })}"; in Thai on a phone, บรรทัด is never split in the middle.`);

    // 29. 2567m Q8's worked answer (the Thai readings: no number right before a variable).
    const t8 = copy(locale, q8);
    await open(page, q8, locale);
    const card = await worked(page, t8, 0);
    await expect(card).toContainText('168');
    if (locale === 'th') await expect(card).toContainText('ค่าของ y จะวนตั้งแต่ 2 ถึง 12');
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '29-q8-worked', '2567m Q8: the worked answer',
      `Location: /learn/lesson/${row(q8).id} after both hints, "${t8.showAnswer}" and "${t8.confirmYes}". Inspect: the worked answer's wording. Expected: each x's passes (10 + 10 + 22 + 30 + 42 + 54 = 168) and why raising the box by 1 adds 15; in Thai "ค่าของ y จะวนตั้งแต่ 2 ถึง 12", never a number right before a variable.`);

    // 30. 2563 Q3: every letter it prints is a capital, so the answer box starts a phone keyboard in capitals.
    await open(page, printedLesson, locale);
    const printed = page.locator(box(printedLesson, 0));
    await expect(printed).toHaveAttribute('autocapitalize', 'characters');
    await printed.focus();
    await page.locator('.trace-answer').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '30-2563q3-answer-capitals', '2563 Q3: the answer box starts in capitals',
      `Location: /learn/lesson/${row(printedLesson).id}, the answer box (focused). Inspect: the box. Expected: it asks a phone keyboard to start in capitals (autocapitalize="characters"): every letter the program prints is a capital.`);

    // 31. 2566m Q4: every member of its sets is a capital letter, so each set box starts in capitals.
    await open(page, setsLesson, locale);
    const fields = page.locator('.trace-sets input');
    await expect(fields).toHaveCount((setsLesson.answer?.kind === 'sets' ? setsLesson.answer.parts.length : -1));
    for (let k = 0; k < await fields.count(); k++) await expect(fields.nth(k)).toHaveAttribute('autocapitalize', 'characters');
    await fields.first().focus();
    await page.locator('.trace-sets').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '31-2566mq4-sets-capitals', '2566m Q4: the set boxes start in capitals',
      `Location: /learn/lesson/${row(setsLesson).id}, the answer box (first set focused). Inspect: the set boxes. Expected: each asks a phone keyboard to start in capitals (autocapitalize="characters"): every member of every set is a capital letter.`);
  });
}
