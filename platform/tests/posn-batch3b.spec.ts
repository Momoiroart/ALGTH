import { openSignIn } from './support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { columnName, copyFor } from '../courses/posn/src/components/shared';
import { traceCopy } from '../courses/posn/src/copy';
import { traceLessons } from '../courses/posn/src/lessons';
import { checkLamp, narrate } from '../courses/posn/src/narrate';
import { codeLines, deriveRounds, fill, lessonLines, lines, paperLimit, paperRows, show, states } from '../courses/posn/src/trace-core';
import type { CompiledTrace, TraceLesson } from '../courses/posn/src/types';
import { studentEn } from '../apps/web/src/i18n/student.en';
import { studentTh } from '../apps/web/src/i18n/student.th';
import { freshLearner, pinPosn, posnSeeded } from './support/learner';
import { readLocalSql, runLocalSql, seedPassword } from './support/local-db';
import { skipPageTour } from './support/lesson';

// POSN batch 3b (29 Sep 2026, E13 nested loops): each new written-test lesson (2560 Q4, 2562 Q8, 2565 Q9, 2566m Q5),
// for a fresh synthetic learner whose class has only that lesson pinned (locked until the test opens it). The learner
// predicts "first try", hands in exactly what the MSVC-compiled program prints (read from the committed trace, never
// typed by hand) and gets the pass: 50 + 20 (no hint) + 10 (right prediction) = 80 XP. Then the E13 browser checks from
// SPEC 2.5: 2560 Q4's exit column (its values, a wrong exit cell as the first difference, the paper replay stopping
// before the step that writes that value), the band headers of 2566m Q5 (desktop, tablet, phone; also its char-0 memory
// box and its longest code line whole at 834 px; on PC the code column is capped at 34% (Lantern Isles B6, the Owner's GO
// 10 Oct 11:10), so a long line scrolls inside the code box there) and 2565 Q9 (bands with event rows), no sideways scroll at
// 390 / 320 px, and axe on the replay and the worked table. Every fixture is removed after its test. Needs the local DB.
// Fixture slots 312-329 (freshLearner): 312 + lesson * 3 + project for the passes, 324 the 2560 Q4 exit column,
// 325-327 the 2566m Q5 bands (one per project), 328 the 2565 Q9 bands, 329 the phone widths. The review pack
// (tests/review/posn.review.ts, batch 3b) uses 330-343. Free before this batch: 212-239, 282-289, 301 and 312-359
// (batch 3a: 290-300 here, 302-311 in its review pack; the Thai review uses 360-361).
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });
test.beforeEach(({ page }) => skipPageTour(page));

const projects = ['desktop', 'tablet', 'phone'];
const ids = ['posn-2560-q4', 'posn-2562-q8', 'posn-2565-q9', 'posn-2566m-q5'];
const batch = ids.map(id => traceLessons.find(lesson => lesson.id === id)!);
const pick = (id: string) => batch.find(lesson => lesson.id === id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
const open = (classId: string, lessonId: string) =>
  runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${classId}' and lesson_id='${lessonId}';`);
/**
 * The step the replay is on, from its status line ("Step 207 · Round 2 · y = 1", Thai "ขั้นที่ 207 · …"). Never the
 * slider: a range input clamps its value to its max (the pause), so it could not show a step past the pause.
 */
const at = async (dialog: Locator) => Number(/^\D*(\d+)/.exec(await dialog.locator('.trace-replay-status').textContent() ?? '')?.[1] ?? NaN);
/** One memory box's value (its <dd>) in the replay, by variable name. */
const memoryBox = (dialog: Locator, name: string) =>
  dialog.locator('.trace-boxes > div').filter({ has: dialog.page().locator('dt', { hasText: new RegExp(`^${name}$`) }) }).locator('dd');
const axe = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).include(selector).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations;
/** Hint 1 and 2, then Show one answer (confirmed): the worked answer and its computer's table open. */
async function showAnswer(page: Page, t: ReturnType<typeof copyFor>, hintsUsed = 0) {
  // Since the S8 deck the hints live in their own tab, and after a hand-in the Result tab is open: open Hints first (only
  // when it is not already open: on a phone a click on the open tab closes the sheet).
  const hintsTab = page.getByRole('tab', { name: t.hintsTitle });
  if (await hintsTab.getAttribute('aria-selected') !== 'true') await hintsTab.click();
  for (let level = hintsUsed + 1; level <= 2; level++) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
  await expect(page.locator('.trace-worked')).toBeVisible();
}
/** The replay's computer's table: the third column on a wide screen, open under the boxes on a tablet, folded on a phone (opened here). */
async function replayTable(dialog: Locator, project: number) {
  if (project === 0) return dialog.locator('.trace-replay-table .trace-ctable');
  const details = dialog.locator('details.trace-computer');
  if (project === 2) { await expect(details).not.toHaveAttribute('open'); await details.locator('summary').click(); }
  await expect(details).toHaveAttribute('open');
  return details.locator('.trace-ctable');
}

batch.forEach((lesson, n) => {
  test(`${lesson.id}: a fresh learner hands in the compiled output and passes first time`, async ({ page }, info) => {
    test.setTimeout(150_000);
    const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en'; const t = traceCopy[locale]; const s = locale === 'en' ? studentEn : studentTh;
    const trace = traceOf(lesson);
    const answer = lines(trace.stdout, lesson.spacing).join('\n');
    const { lesson: lessonId, unit } = posnSeeded(lesson.id);
    const learner = freshLearner(312 + n * 3 + project); removeFixture = learner.remove; pinPosn(learner.classId, lessonId);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await signIn(page, learner.username, locale);

    // Locked for the class until the teacher opens it (the Classes → lesson access row).
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.getByText(s.notOpen)).toBeVisible();
    open(learner.classId, lessonId);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.lesson-header h1')).toHaveText(lesson.title[locale]);
    await expect(page.locator(`#${lesson.id}-question`)).toContainText(lesson.prompt[locale]);
    // The code as printed (2566m Q5: the blank line 6 and the paper's own indents kept; 2562 Q8: 5 / 8 / 12 / 15 spaces),
    // numbered as printed. Each line's exact text, leading spaces included: toHaveText collapses and trims whitespace,
    // so it cannot see an indent.
    const first = lesson.firstLine ?? 1;
    const printed = codeLines(lesson.code).map(line => line || ' ');
    const codeCells = page.locator('.trace-code .trace-code-lines li code');
    await expect(codeCells).toHaveCount(printed.length);
    expect(await codeCells.evaluateAll(cells => cells.map(cell => cell.textContent))).toEqual(printed);
    await expect(page.locator('.trace-code .trace-code-lines li .trace-ln')).toHaveText(codeLines(lesson.code).map((_, i) => String(first + i)));
    // The learner's sheet never groups its rows (the rows per band are part of the question).
    await expect(page.locator('.trace-scratch .trace-band, .trace-scratch th[scope="rowgroup"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // On PC the code column is capped at 34% (B6, Owner GO 10 Oct 11:10): a long line scrolls inside the code box, never the page.
    if (project === 0) expect(await axe(page, '.trace-player')).toEqual([]);

    // Predict "first try", hand in the compiled program's output: exactly right, 80 XP, recorded once.
    await page.getByRole('button', { name: t.pass }).click();
    await page.locator(`#${lesson.id}-answer`).fill(answer);
    await page.locator('.trace-answer .trace-btn[data-primary]').click();
    await expect(page.locator('.lesson-celebration')).toContainText('+80 XP', { timeout: 30_000 });
    await expect(page.locator(`#${lesson.id}-result`)).toContainText(t.exact.replace('{learner}', learner.displayName));
    expect(readLocalSql(`select status from public.lesson_progress where student_id='${learner.id}' and lesson_id='${lessonId}';`)).toBe('completed');
    expect(readLocalSql(`select sum(amount) from public.xp_ledger where student_id='${learner.id}' and lesson_id='${lessonId}';`)).toBe('80');

    // The course map shows it mastered in its own unit (each new lesson is the last of an existing unit).
    await page.goto(`/learn/courses?unit=${unit}`);
    await expect(page.locator('.lesson-tile[data-state=mastered]')).toContainText(lesson.title[locale]);
    expect(errors).toEqual([]);
  });
});

// E13 exit column on 2560 Q4: sum when line 10's x<=20 is false. Every value and step is read from the committed trace.
test('E13 2560 Q4: a wrong exit cell is the first difference, the paper replay stops before that sum is written, and the computer’s table holds every exit value', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one representative desktop run (the phone widths are checked below)');
  test.setTimeout(240_000);
  const q4 = pick('posn-2560-q4'); const trace = traceOf(q4); const rounds = deriveRounds(trace, q4.table, lessonLines(q4)); const memory = states(trace);
  const t = copyFor('en', q4);
  const exitCol = q4.table.columns.findIndex(column => column.at === 'exit'); const exitColumn = q4.table.columns[exitCol];
  expect(exitColumn).toMatchObject({ var: 'sum', line: 10, code: 'x<=20' });
  const exits = rounds.rows.map(round => round.cells[exitColumn.id].value);
  // Round 2 (y = 1) on the paper: y right, the exit sum one less than the computer's, lines 18 and 19 blank (they
  // did not run); the answer box holds only the first printed line, so the output is not yet right either.
  const wrong = String(Number(exits[1]) - 1);
  const mine = [[rounds.rows[1].cells.y.value, wrong, '', '']];
  const answer = lines(trace.stdout, q4.spacing)[0];
  const paper = paperLimit(trace, rounds, q4.table, paperRows(rounds, q4.table, mine), answer, q4.spacing);
  expect(paper.pause).toEqual({ kind: 'wrong', round: 1, col: exitCol, mine: wrong });
  // The first difference is the exit cell itself. The replay stops at the cell's pauseAt, just before the step that
  // puts round 2's exit value in sum (line 12, sum = 210 + 20+1), not at line 10's FALSE check (revealAt, where the
  // computer's table shows the value) three steps later. Checked against the trace itself: the last write of sum
  // before that FALSE check, which writes exactly the exit value.
  const cell = rounds.rows[1].cells[exitColumn.id];
  const falseCheck = trace.steps.findIndex((step, i) => i > rounds.rows[1].start && step.kind === 'cond' && step.line === exitColumn.line && !step.cond);
  let written = falseCheck; while (!trace.steps[written].set?.sum) written--;
  expect(paper.limit).toBe(cell.pauseAt);
  expect([paper.limit, cell.revealAt]).toEqual([written, falseCheck]);
  expect(show(trace.steps[written].set!.sum)).toBe(exits[1]);
  // At the pause sum does not hold the answer yet, and the step is not on line 10: the difference card names its line.
  const before = show(memory[paper.limit - 1].sum); const pauseLine = trace.steps[paper.limit].line;
  expect(before).not.toBe(exits[1]);
  expect(pauseLine).not.toBe(exitColumn.line);

  const learner = freshLearner(324); removeFixture = learner.remove;
  const { lesson: lessonId } = posnSeeded(q4.id); pinPosn(learner.classId, lessonId); open(learner.classId, lessonId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  // The sheet's exit header: "x<=20 false → sum", "when the loop ends"; a screen reader hears the whole sentence.
  const header = page.locator('.trace-scratch thead th').nth(exitCol);
  await expect(header).toContainText(t.exitFalse);
  await expect(header).toContainText(t.loopEnds);
  await expect(header).toContainText(fill(t.exitCell, { var: 'sum', code: 'x<=20', n: 10 }));

  for (const [c, value] of mine[0].entries()) await page.locator(`#${q4.id}-r1-c${c}`).fill(value);
  await page.getByRole('button', { name: t.more }).click();
  await page.locator(`#${q4.id}-answer`).fill(answer);
  await page.locator('.trace-answer .trace-btn[data-primary]').click();
  await expect(page.locator(`#${q4.id}-result`)).toContainText(t.notYet);
  // Seeing the first difference costs hint 1: then it names the exit column and the line its replay stops before.
  await page.getByRole('button', { name: t.diffUnlock }).click();
  await expect(page.locator(`#${q4.id}-diff`)).toContainText(fill(t.diffWrong, { round: 2, column: columnName(t, exitColumn), mine: wrong, line: pauseLine }));
  await expect(page.locator(`#${q4.id}-r1-c${exitCol}`)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('.trace-scratch input[aria-invalid="true"]')).toHaveCount(1);

  // Watch to there: the replay opens at the pause. Line 10's check has just come out true (the loop's last pass), and
  // neither the sum box, the sentence nor the loop check shows round 2's exit value yet.
  await page.locator(`#${q4.id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  await expect.poll(() => at(dialog)).toBe(paper.limit);
  const sumBox = memoryBox(dialog, 'sum'); const narration = dialog.locator('.trace-narration'); const lamp = dialog.locator('.trace-lamp');
  await expect(sumBox).toHaveText(before);
  await expect(narration).toHaveText(narrate(q4, trace, rounds, paper.limit - 1, 'en', memory));
  await expect(lamp).toContainText(checkLamp(q4, trace, rounds, paper.limit, 'en', memory)!.text);
  for (const part of [sumBox, narration, lamp]) await expect(part).not.toContainText(exits[1]);
  const table = dialog.locator('.trace-replay-table .trace-ctable');
  await expect(table.locator('thead th').nth(exitCol)).toHaveText(columnName(t, exitColumn));
  await expect(table.locator('tbody tr')).toHaveCount(2);
  // Round 1's exit value is shown; round 2's is not yet, but its cell carries the flag and "yours 230".
  await expect(table.locator('tbody tr').nth(0).locator('td').nth(exitCol).locator(':scope > span[translate="no"]')).toHaveText(exits[0]);
  const flagged = table.locator('tbody tr').nth(1).locator('td').nth(exitCol);
  await expect(table.locator('td[data-flag]')).toHaveCount(1);
  await expect(flagged).toHaveAttribute('data-flag', 'true');
  await expect(flagged.locator(':scope > span[translate="no"]')).toHaveText('');
  await expect(flagged.locator('.trace-yours')).toContainText(fill(t.yours, { mine: wrong }));
  await expect(flagged.locator('.trace-yours')).toContainText(t.firstDifference);
  // One step on: line 12 puts the exit value in the sum box ("was" the value before), but the computer's table waits.
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  await next.click();
  await expect.poll(() => at(dialog)).toBe(paper.limit + 1);
  await expect(dialog.locator('li[aria-current="step"] .trace-ln')).toHaveText(String(pauseLine));
  await expect(sumBox.locator(':scope > span[translate="no"]')).toHaveText(exits[1]);
  await expect(sumBox.locator('small')).toHaveText(fill(t.was, { old: before }));
  await expect(narration).toHaveText(narrate(q4, trace, rounds, paper.limit, 'en', memory));
  await expect(flagged.locator(':scope > span[translate="no"]')).toHaveText('');
  // On to line 10's FALSE check: the loop ends, and the computer's value appears beside "yours".
  while (await at(dialog) < cell.revealAt + 1) await next.click();
  await expect.poll(() => at(dialog)).toBe(cell.revealAt + 1);
  await expect(dialog.locator('li[aria-current="step"] .trace-ln')).toHaveText(String(exitColumn.line));
  await expect(narration).toHaveText(narrate(q4, trace, rounds, cell.revealAt, 'en', memory));
  await expect(narration).toContainText('is false');
  await expect(lamp).toHaveAttribute('data-state', 'false');
  await expect(lamp).toContainText(checkLamp(q4, trace, rounds, cell.revealAt + 1, 'en', memory)!.text);
  await expect(flagged.locator(':scope > span[translate="no"]')).toHaveText(exits[1]);
  await expect(flagged.locator('.trace-yours')).toContainText(fill(t.yours, { mine: wrong }));
  expect(await axe(page, 'dialog.trace-replay[open]')).toEqual([]);
  await page.keyboard.press('Escape');

  // After Show one answer: the worked table and the full replay hold every exit value, 189 … 1099 in the trace.
  await showAnswer(page, t, 1);
  const exitCells = (ctable: Locator) => ctable.locator(`tbody tr td:nth-child(${exitCol + 2}) > span[translate="no"]`);
  const worked = page.locator('.trace-worked .trace-ctable');
  await expect(worked.locator('thead th').nth(exitCol)).toHaveText(columnName(t, exitColumn));
  await expect(exitCells(worked)).toHaveText(exits);
  expect(await axe(page, '.trace-worked')).toEqual([]);
  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: t.next, exact: true }).focus();
  await page.keyboard.press('End');
  await expect.poll(() => at(dialog)).toBe(trace.steps.length);
  await expect(exitCells(table)).toHaveText(exits);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

// E13 bands on 2566m Q5 at 1440, 834 and 390 px: the computer's table groups its 30 rows under "y = 1" … "y = 5", one
// <tbody> each, with continuous row numbers; a band shows only once its first row does.
test('E13 2566m Q5: band headers in the computer’s table, never ahead of the replay (desktop, tablet, phone)', async ({ page }, info) => {
  test.setTimeout(240_000);
  const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en';
  const q5 = pick('posn-2566m-q5'); const trace = traceOf(q5); const rounds = deriveRounds(trace, q5.table, lessonLines(q5));
  const t = copyFor(locale, q5);
  const bands = rounds.bands!.map(band => `y = ${band.value}`);
  expect(bands).toEqual(['y = 1', 'y = 2', 'y = 3', 'y = 4', 'y = 5']);
  const rowNames = rounds.rows.map((_, r) => fill(t.round, { n: r + 1 }));
  const learner = freshLearner(325 + project); removeFixture = learner.remove;
  const { lesson: lessonId } = posnSeeded(q5.id); pinPosn(learner.classId, lessonId); open(learner.classId, lessonId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, locale);
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  // The code box holds line 12 (49 characters, the longest so far) whole on the tablet (834). On the laptop sizes the code
  // column is capped at 34% (B6, Owner GO 10 Oct 11:10), so the line scrolls inside the code box and the page never
  // scrolls sideways; the phone's code box scrolls sideways by design.
  const cut = () => page.locator('.trace-code .trace-code-lines').evaluate(list => list.scrollWidth - list.clientWidth);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(Math.max(...q5.code.split('\n').map(line => line.length))).toBe(49);
  if (project === 1) expect(await cut()).toBeLessThanOrEqual(0);
  if (project === 0) {
    for (const size of [{ width: 1280, height: 800 }, { width: 1366, height: 768 }]) {
      await page.setViewportSize(size);
      await expect(page.locator('.trace-player[data-wide]')).toBeVisible();
      await expect.poll(sideways).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await showAnswer(page, t);

  // The worked answer's table: all five bands, six rows each, rows numbered 1 … 30 across them.
  const worked = page.locator('.trace-worked .trace-ctable');
  await expect(worked.locator('th[scope="rowgroup"]')).toHaveText(bands);
  await expect(worked.locator('tbody')).toHaveCount(5);
  for (let b = 0; b < 5; b++) await expect(worked.locator('tbody').nth(b).locator('tr')).toHaveCount(7);
  await expect(worked.locator('th[scope="row"]')).toHaveText(rowNames);
  await expect(page.locator('.trace-scratch th[scope="rowgroup"]')).toHaveCount(0);
  if (project === 0) expect(await axe(page, '.trace-worked')).toEqual([]);

  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  const table = await replayTable(dialog, project);
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  await next.focus();
  await page.keyboard.press('Home');
  await expect(table.locator('th[scope="rowgroup"]')).toHaveCount(0);
  // Row 1 has started: one band. Rows 2-6 stay in it; row 7 (y = 2, x = 1) opens the second band.
  await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(rounds.rows[0].start + 1);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(bands.slice(0, 1));
  // char 0: ch_print holds char 0 from its declaration (line 4) until line 12 first runs, which is the next step. Its
  // box shows the C escape \0 as code and a screen reader hears "no letter (0)"; after line 12 the "was" note says the
  // same. Never a raw NUL character in the page. The steps come from the trace.
  const declared = trace.steps.findIndex(step => step.set?.ch_print?.t === 'char');
  const line12 = trace.steps.findIndex(step => step.line === 12 && step.set?.ch_print);
  expect(trace.steps[declared]).toMatchObject({ line: 4, kind: 'decl', set: { ch_print: { t: 'char', v: 0 } } });
  expect(line12).toBe(rounds.rows[0].start + 1);
  const chPrint = memoryBox(dialog, 'ch_print'); const zero = fill(t.controlChar, { code: 0 });
  const noNul = async () => expect(await dialog.evaluate(element => element.textContent!.includes(String.fromCharCode(0)))).toBe(false);
  await expect(chPrint.locator(':scope > code')).toHaveText('\\0');
  await expect(chPrint.locator(':scope > .trace-sr')).toHaveText(zero);
  await noNul();
  await next.click();
  await expect.poll(() => at(dialog)).toBe(line12 + 1);
  await expect(chPrint.locator(':scope > span[translate="no"]')).toHaveText(show(states(trace)[line12].ch_print));
  await expect(chPrint.locator('small code')).toHaveText('\\0');
  await expect(chPrint.locator('small .trace-sr')).toHaveText(zero);
  await noNul();
  // From row 1 (one step in), Next row goes on to rows 2 … 6.
  for (let row = 1; row < 6; row++) await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(rounds.rows[5].start + 1);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(bands.slice(0, 1));
  await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(rounds.rows[6].start + 1);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(bands.slice(0, 2));
  await expect(table.locator('th[scope="row"]')).toHaveText(rowNames.slice(0, 7));
  await page.keyboard.press('End');
  await expect.poll(() => at(dialog)).toBe(trace.steps.length);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(bands);
  await expect(table.locator('th[scope="row"]')).toHaveText(rowNames);
  // The header spans the whole row: it adds no width, so nothing scrolls sideways at any size.
  await expect(table.locator('th[scope="rowgroup"]').first()).toHaveAttribute('colspan', String(q5.table.columns.length + 1));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await dialog.locator('.trace-replay-body').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  expect(await axe(page, 'dialog.trace-replay[open]')).toEqual([]);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

// E13 bands with event rows on 2565 Q9: 21 rows in 7 bands (x = 0, 3, … 18); the other 14 passes of the x loop have no
// row, so they never get a header. The y loop's FALSE check ends only this pass of the inner loop.
test('E13 2565 Q9: band headers only for passes with rows, and the inner loop ends "for x = 0"', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one representative desktop run');
  test.setTimeout(240_000);
  const q9 = pick('posn-2565-q9'); const trace = traceOf(q9); const rounds = deriveRounds(trace, q9.table, lessonLines(q9)); const memory = states(trace);
  const t = copyFor('en', q9);
  // Bands that hold a row, in order (from the trace): x = 0, 3, … 18.
  const shown = [...new Set(rounds.rows.map(round => round.band!))].map(b => `x = ${rounds.bands![b].value}`);
  expect([rounds.bands!.length, rounds.rows.length, shown.length]).toEqual([21, 21, 7]);
  const rowNames = rounds.rows.map((_, r) => fill(t.round, { n: r + 1 }));
  expect(rowNames[0]).toBe('Row 1');
  // The y loop's first FALSE check (x = 0), after row 3.
  const innerFalse = trace.steps.findIndex(step => step.kind === 'cond' && step.line === 5 && !step.cond);
  expect(innerFalse).toBeGreaterThan(rounds.rows[2].start);
  expect(innerFalse).toBeLessThan(rounds.rows[3].start);
  const learner = freshLearner(328); removeFixture = learner.remove;
  const { lesson: lessonId } = posnSeeded(q9.id); pinPosn(learner.classId, lessonId); open(learner.classId, lessonId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await showAnswer(page, t);
  const worked = page.locator('.trace-worked .trace-ctable');
  await expect(worked.locator('th[scope="rowgroup"]')).toHaveText(shown);
  await expect(worked.locator('th[scope="row"]')).toHaveText(rowNames);
  expect(await axe(page, '.trace-worked')).toEqual([]);

  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  const table = dialog.locator('.trace-replay-table .trace-ctable');
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  await next.focus();
  await page.keyboard.press('Home');
  for (let row = 0; row < 3; row++) await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(rounds.rows[2].start + 1);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(shown.slice(0, 1));
  await expect(table.locator('th[scope="row"]')).toHaveText(rowNames.slice(0, 3));
  while (await at(dialog) < innerFalse + 1) await next.click();
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(q9, trace, rounds, innerFalse, 'en', memory));
  await expect(dialog.locator('.trace-narration')).toContainText('so this pass of the inner loop ends for x = 0.');
  await expect(dialog.locator('.trace-lamp')).toHaveAttribute('data-state', 'false');
  await expect(dialog.locator('.trace-lamp')).toContainText(checkLamp(q9, trace, rounds, innerFalse + 1, 'en', memory)!.text);
  // Passes x = 1 and x = 2 run (and are counted as bands) but hold no row: the next header is x = 3, with row 4.
  await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(rounds.rows[3].start + 1);
  expect(rounds.rows[3].band).toBe(3);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(shown.slice(0, 2));
  await page.keyboard.press('End');
  await expect.poll(() => at(dialog)).toBe(trace.steps.length);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(shown);
  await expect(table.locator('th[scope="row"]')).toHaveText(rowNames);
  expect(await axe(page, 'dialog.trace-replay[open]')).toEqual([]);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

// Phone 390 and 320 (English: the exit header's "when the loop ends" is longer than the Thai one): 2560 Q4's sheet with
// the exit column, and the 2566m Q5 replay with its band headers open, never scroll sideways.
test('E13 phone: the exit column and the band headers leave no sideways scroll at 390 and 320 px', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone widths only');
  test.setTimeout(180_000);
  const q4 = pick('posn-2560-q4'); const q5 = pick('posn-2566m-q5');
  const learner = freshLearner(329); removeFixture = learner.remove;
  const seeded = Object.fromEntries([q4, q5].map(lesson => [lesson.id, posnSeeded(lesson.id).lesson]));
  for (const lessonId of Object.values(seeded)) { pinPosn(learner.classId, lessonId); open(learner.classId, lessonId); }
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const sideways = async (dialog?: Locator) => {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      if (dialog) {
        expect(await dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
        expect(await dialog.locator('.trace-replay-body').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await signIn(page, learner.username, 'en');

  // 2560 Q4: the sheet's exit header at both widths, then the computer's table in the free replay (round 1 ends).
  const t4 = copyFor('en', q4);
  await page.goto(`/learn/lesson/${seeded[q4.id]}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.trace-scratch thead th').nth(1)).toContainText(t4.loopEnds);
  await sideways();
  await page.locator('.trace-work button').filter({ hasText: t4.watchExample }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: t4.next, exact: true }).focus();
  await page.keyboard.press('End');
  const table4 = await replayTable(dialog, 2);
  await expect(table4.locator('thead th').nth(1)).toHaveText(columnName(t4, q4.table.columns[1]));
  await sideways(dialog);
  await page.keyboard.press('Escape');

  // 2566m Q5 after Show one answer: the whole replay, all five band headers open under the boxes.
  const t5 = copyFor('en', q5);
  await page.goto(`/learn/lesson/${seeded[q5.id]}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await showAnswer(page, t5);
  await sideways();
  await page.locator('.trace-worked').getByRole('button', { name: t5.watchComputer }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: t5.next, exact: true }).focus();
  await page.keyboard.press('End');
  const table5 = await replayTable(dialog, 2);
  await expect(table5.locator('th[scope="rowgroup"]')).toHaveCount(5);
  await sideways(dialog);
  expect(await axe(page, 'dialog.trace-replay[open]')).toEqual([]);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
