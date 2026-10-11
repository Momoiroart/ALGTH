import { openSignIn } from './support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { narrationCopy, traceCopy } from '../courses/posn/src/copy';
import { traceLessons } from '../courses/posn/src/lessons';
import { codeLines, fill, lines } from '../courses/posn/src/trace-core';
import type { CompiledTrace } from '../courses/posn/src/types';
import { studentEn } from '../apps/web/src/i18n/student.en';
import { studentTh } from '../apps/web/src/i18n/student.th';
import { freshLearner, pinPosn, posnSeeded } from './support/learner';
import { readLocalSql, runLocalSql, seedPassword } from './support/local-db';

// POSN batch 1 (29 Sep 2026): each new written-test lesson, for a fresh synthetic learner whose class has only that
// lesson pinned (locked until the test opens it). The learner predicts "first try", hands in exactly what the
// MSVC-compiled program prints (read from the committed trace, never typed by hand) and gets the pass:
// 50 + 20 (no hint) + 10 (right prediction) = 80 XP. Every fixture is removed after its test. Needs the local DB.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

const projects = ['desktop', 'tablet', 'phone'];
// Batch 1's six lessons by id (batch 2 has its own spec, posn-batch2.spec.ts), so the fixture slots below never move.
const batch1 = ['posn-2560-q2', 'posn-2564-q2', 'posn-2566m-q7', 'posn-2566m-q6', 'posn-2563-q2', 'posn-2563-q3'];
const batch = batch1.map(id => traceLessons.find(lesson => lesson.id === id)!);

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}

batch.forEach((lesson, n) => {
  test(`${lesson.id}: a fresh learner hands in the compiled output and passes first time`, async ({ page }, info) => {
    test.setTimeout(150_000);
    const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en'; const t = traceCopy[locale]; const s = locale === 'en' ? studentEn : studentTh;
    const trace = JSON.parse(readFileSync(new URL(`../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
    const answer = lines(trace.stdout, lesson.spacing).join('\n');
    const { lesson: lessonId, unit } = posnSeeded(lesson.id);
    const learner = freshLearner(180 + n * 3 + project); removeFixture = learner.remove; pinPosn(learner.classId, lessonId);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await signIn(page, learner.username, locale);

    // Locked for the class until the teacher opens it (the Classes → lesson access row).
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.getByText(s.notOpen)).toBeVisible();
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.lesson-header h1')).toHaveText(lesson.title[locale]);
    await expect(page.locator(`#${lesson.id}-question`)).toContainText(lesson.prompt[locale]);
    // Each line's exact text, leading spaces included (toHaveText collapses whitespace, so it cannot see an indent).
    const printed = codeLines(lesson.code).map(line => line || ' ');
    const codeCells = page.locator('.trace-code .trace-code-lines li code');
    await expect(codeCells).toHaveCount(printed.length);
    expect(await codeCells.evaluateAll(cells => cells.map(cell => cell.textContent))).toEqual(printed);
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

// GPT 04:52 review: exercise the two new player behaviours in a real browser, not only in unit tests.
// E4: 2563 Q2's ch1 column and its quiz take a letter (text keyboard, quotes optional). E1: 2566m Q7's if-check on
// line 6 shows its own lamp ("Check, line 6") and narration ("… so line 7 runs"), not "round N runs".
test('batch 1 interactions: letter cell + letter quiz (E4), if-check lamp + narration (E1)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one representative desktop run');
  test.setTimeout(180_000);
  const t = traceCopy.en;
  const q2 = batch.find(lesson => lesson.id === 'posn-2563-q2')!; const q7 = batch.find(lesson => lesson.id === 'posn-2566m-q7')!;
  const learner = freshLearner(199); removeFixture = learner.remove;
  const seeded = [q2, q7].map(lesson => posnSeeded(lesson.id).lesson);
  for (const lessonId of seeded) {
    pinPosn(learner.classId, lessonId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
  }
  await signIn(page, learner.username, 'en');

  // E4 — the ch1 column is a letter column; the replay's ch1 quiz accepts a quoted letter.
  await page.goto(`/learn/lesson/${seeded[0]}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  // Round 1 is the given example row; the first row the learner types in is round 2.
  const cell = page.getByRole('textbox', { name: /^Round 2 ch1, at the start of the round/ });
  await expect(cell).toHaveAttribute('inputmode', 'text');
  await cell.fill('H'); await expect(cell).toHaveValue('H');
  await page.getByRole('button', { name: fill(t.revealHint, { n: 1 }) }).click();
  await page.locator('.trace-hint button, .trace-help button').filter({ hasText: /Watch up to the end of round \d+/ }).first().click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await page.keyboard.press('End');
  const quiz = dialog.locator(`#${q2.id}-quiz`);
  await expect(quiz).toBeVisible();
  await expect(quiz).toHaveAttribute('inputmode', 'text');
  await expect(quiz).toBeFocused();
  await expect(dialog).toContainText(t.quizLetterHelp);
  await quiz.fill("'I'"); await page.keyboard.press('Enter');
  await expect(dialog.locator('.trace-quiz-done')).toContainText("'I'");
  await page.keyboard.press('Escape');

  // E1 — step the free example replay until the if on line 6 is checked.
  await page.goto(`/learn/lesson/${seeded[1]}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await page.locator('.trace-work button').filter({ hasText: '(free)' }).click();
  const lamp = dialog.locator('.trace-lamp');
  for (let step = 0; step < 12 && !(await lamp.textContent())?.includes(fill(t.checkAt, { line: 6 })); step++) await page.keyboard.press('ArrowRight');
  await expect(lamp).toContainText(fill(t.checkAt, { line: 6 }));
  await expect(lamp).toContainText(fill(narrationCopy.en.runsOne, { n: 7 }));
  await expect(dialog.locator('.trace-narration')).toContainText(fill(narrationCopy.en.runsOne, { n: 7 }));
  await expect(dialog.locator('.trace-narration')).not.toContainText('round');
  await page.keyboard.press('Escape');
});
