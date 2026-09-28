import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { traceCopy } from '../courses/posn/src/copy';
import { traceLessons } from '../courses/posn/src/lessons';
import { codeLines, lines } from '../courses/posn/src/trace-core';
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
const batch = traceLessons.filter(lesson => lesson.id !== 'posn-2560-q1');

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await page.goto('/login');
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
    await expect(page.locator('.trace-code .trace-code-lines li code')).toHaveText(codeLines(lesson.code).map(line => line || ' '));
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
