import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { copyFor } from '../courses/posn/src/components/shared';
import { traceCopy } from '../courses/posn/src/copy';
import { traceLessons } from '../courses/posn/src/lessons';
import { narrate } from '../courses/posn/src/narrate';
import { codeLines, deriveRounds, fill, lessonLines, lines, paperLimit, paperRows, states } from '../courses/posn/src/trace-core';
import type { CompiledTrace, TraceLesson } from '../courses/posn/src/types';
import { studentEn } from '../apps/web/src/i18n/student.en';
import { studentTh } from '../apps/web/src/i18n/student.th';
import { freshLearner, pinPosn, posnSeeded } from './support/learner';
import { readLocalSql, runLocalSql, seedPassword } from './support/local-db';

// POSN batch 2 (29 Sep 2026): each new written-test lesson, for a fresh synthetic learner whose class has only that
// lesson pinned (locked until the test opens it). The learner predicts "first try", hands in exactly what the
// MSVC-compiled program prints (read from the committed trace, never typed by hand) and gets the pass:
// 50 + 20 (no hint) + 10 (right prediction) = 80 XP. Then one browser check per new player extension (E2 blank cells,
// E3 event rows, E5 printed line numbers, E8 body x++). Every fixture is removed after its test. Needs the local DB.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

const projects = ['desktop', 'tablet', 'phone'];
const ids = ['posn-2560-q3', 'posn-2560-q9', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2567m-q7', 'posn-2564-q6'];
const batch = ids.map(id => traceLessons.find(lesson => lesson.id === id)!);
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
const open = (classId: string, lessonId: string) =>
  runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${classId}' and lesson_id='${lessonId}';`);

batch.forEach((lesson, n) => {
  test(`${lesson.id}: a fresh learner hands in the compiled output and passes first time`, async ({ page }, info) => {
    test.setTimeout(150_000);
    const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en'; const t = traceCopy[locale]; const s = locale === 'en' ? studentEn : studentTh;
    const trace = traceOf(lesson);
    const answer = lines(trace.stdout, lesson.spacing).join('\n');
    const { lesson: lessonId, unit } = posnSeeded(lesson.id);
    const learner = freshLearner(240 + n * 3 + project); removeFixture = learner.remove; pinPosn(learner.classId, lessonId);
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
    // The code as printed, numbered as printed (2567m from 8).
    await expect(page.locator('.trace-code .trace-code-lines li code')).toHaveText(codeLines(lesson.code).map(line => line || ' '));
    const first = lesson.firstLine ?? 1;
    await expect(page.locator('.trace-code .trace-code-lines li .trace-ln')).toHaveText(codeLines(lesson.code).map((_, i) => String(first + i)));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // At 1440 x 900 no printed line of the question is cut: the code column is as wide as its longest line.
    if (project === 0) expect(await page.locator('.trace-code .trace-code-lines').evaluate(list => list.scrollWidth - list.clientWidth)).toBeLessThanOrEqual(0);
    if (project === 0) expect((await new AxeBuilder({ page }).include('.trace-player').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);

    // Predict "first try", hand in the compiled program's output: exactly right, 80 XP, recorded once.
    await page.getByRole('button', { name: t.pass }).click();
    await page.locator(`#${lesson.id}-answer`).fill(answer);
    await page.locator('.trace-answer .trace-btn[data-primary]').click();
    await expect(page.locator('.lesson-celebration')).toContainText('+80 XP', { timeout: 30_000 });
    await expect(page.locator(`#${lesson.id}-result`)).toContainText(t.exact.replace('{learner}', learner.displayName));
    expect(readLocalSql(`select status from public.lesson_progress where student_id='${learner.id}' and lesson_id='${lessonId}';`)).toBe('completed');
    expect(readLocalSql(`select sum(amount) from public.xp_ledger where student_id='${learner.id}' and lesson_id='${lessonId}';`)).toBe('80');

    // The course map shows it mastered in its own unit.
    await page.goto(`/learn/courses?unit=${unit}`);
    await expect(page.locator('.lesson-tile[data-state=mastered]')).toContainText(lesson.title[locale]);
    expect(errors).toEqual([]);
  });
});

// One representative desktop run per new player extension, in the real app (the unit tests cover the logic).
test('batch 2 interactions: E2 blank cells accepted, E3 event-row replay, E5 printed line numbers, E8 body x++ narration', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one representative desktop run');
  test.setTimeout(240_000);
  const t = traceCopy.en; const learner = freshLearner(259); removeFixture = learner.remove;
  const pick = (id: string) => batch.find(lesson => lesson.id === id)!;
  const seeded: Record<string, string> = {};
  for (const id of ['posn-2560-q9', 'posn-2560-q3', 'posn-2567m-q7', 'posn-2564-q6']) {
    seeded[id] = posnSeeded(id).lesson; pinPosn(learner.classId, seeded[id]); open(learner.classId, seeded[id]);
  }
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, 'en');
  const dialog = page.locator('dialog.trace-replay[open]');
  const start = async (id: string) => {
    await page.goto(`/learn/lesson/${seeded[id]}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  };
  const watchFree = async (lesson: TraceLesson) => {
    await page.locator('.trace-work button').filter({ hasText: copyFor('en', lesson).watchExample }).click();
    await expect(dialog).toBeVisible();
  };

  // E2 — 2560 Q9: rows 2 (x = 10) and 3 (x = 12) written with a blank and a dash where line 14 / line 12 did not run.
  // After a (wrong) hand-in, hint 1 shows the first difference: the missing row 4, not a blank cell.
  const q9 = pick('posn-2560-q9'); const q9trace = traceOf(q9); const q9rounds = deriveRounds(q9trace, q9.table, lessonLines(q9));
  await start(q9.id);
  const mine = [['10', 'C', ''], ['12', '-', 'Y']];
  for (const [r, row] of mine.entries()) for (const [c, value] of row.entries()) await page.locator(`#${q9.id}-r${r + 1}-c${c}`).fill(value);
  await page.getByRole('button', { name: t.more }).click();
  await page.locator(`#${q9.id}-answer`).fill('T R');
  await page.locator('.trace-answer .trace-btn[data-primary]').click();
  await expect(page.locator(`#${q9.id}-result`)).toContainText(t.notYet);
  await page.getByRole('button', { name: t.diffUnlock }).click();
  const paper = paperLimit(q9trace, q9rounds, q9.table, paperRows(q9rounds, q9.table, mine), 'T R', q9.spacing);
  expect(paper.pause).toEqual({ kind: 'missing', round: 3 });
  await expect(page.locator(`#${q9.id}-diff`)).toContainText(fill(copyFor('en', q9).diffMissing, { rows: 3, line: q9trace.steps[paper.limit].line }));
  await expect(page.locator('.trace-scratch input[aria-invalid="true"]')).toHaveCount(0);
  await page.locator(`#${q9.id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  // The computer's table: rows 2 and 3 show "—" where their line did not run, and no "yours" mark.
  await expect(dialog.locator('.trace-ctable tbody tr')).toHaveCount(3);
  await expect(dialog.locator('.trace-ctable .trace-skipped')).toHaveCount(3);
  await expect(dialog.locator('.trace-ctable .trace-yours')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // E3 — 2560 Q3: the free replay plays 8 passes of the for on line 6 but only one row (x = 0, the example).
  const q3 = pick('posn-2560-q3'); const q3trace = traceOf(q3); const q3rounds = deriveRounds(q3trace, q3.table, lessonLines(q3));
  await start(q3.id);
  await expect(page.locator('.trace-scratch tbody th').first()).toContainText('Row 1');
  await watchFree(q3);
  await page.keyboard.press('End');
  const free = q3rounds.rows[1].start;
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(q3, q3trace, q3rounds, free - 1, 'en', states(q3trace)));
  await expect(dialog.locator('.trace-narration')).toContainText('so this loop runs pass 8');
  await expect(dialog.locator('.trace-ctable tbody tr')).toHaveCount(1);
  await expect(dialog.locator('.trace-ctable tbody th')).toHaveText('Row 1');
  await page.keyboard.press('Escape');

  // E5 — 2567m Q7: the code is numbered 8-21 as printed, and the replay marks and narrates printed line numbers.
  const q7 = pick('posn-2567m-q7'); const q7trace = traceOf(q7); const q7rounds = deriveRounds(q7trace, q7.table, lessonLines(q7));
  await start(q7.id);
  await expect(page.locator('.trace-code .trace-ln')).toHaveText(codeLines(q7.code).map((_, i) => String(8 + i)));
  await watchFree(q7);
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('li[aria-current="step"] .trace-ln')).toHaveText(String(q7trace.steps[2].line));
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(q7, q7trace, q7rounds, 2, 'en', states(q7trace)));
  await expect(dialog.locator('.trace-narration')).toContainText('Line 12:');
  await page.keyboard.press('Escape');

  // E8 — 2564 Q6: the body x++ on line 7 is narrated as an update, and the loop's own x++ on line 4 still comes.
  const q6 = pick('posn-2564-q6'); const q6trace = traceOf(q6);
  await start(q6.id);
  await watchFree(q6);
  const body = q6trace.steps.findIndex(step => step.line === 7);
  for (let step = 0; step <= body; step++) await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('li[aria-current="step"] .trace-ln')).toHaveText('7');
  await expect(dialog.locator('.trace-narration')).toContainText('Line 7: x++ changes x from 3 to 4. The loop’s own x++ on line 4 still runs too, before the loop checks again.');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
