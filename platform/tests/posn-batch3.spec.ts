import { openSignIn } from './support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { copyFor } from '../courses/posn/src/components/shared';
import { traceCopy } from '../courses/posn/src/copy';
import { loopEnd } from '../courses/posn/src/jumps';
import { traceLessons } from '../courses/posn/src/lessons';
import { checkLamp, narrate } from '../courses/posn/src/narrate';
import { codeLines, deriveRounds, fill, lessonLines, lines, replayLimit, states } from '../courses/posn/src/trace-core';
import type { CompiledTrace, TraceLesson } from '../courses/posn/src/types';
import { studentEn } from '../apps/web/src/i18n/student.en';
import { studentTh } from '../apps/web/src/i18n/student.th';
import { freshLearner, pinPosn, posnSeeded } from './support/learner';
import { readLocalSql, runLocalSql, seedPassword } from './support/local-db';

// POSN batch 3a (29 Sep 2026): each new written-test lesson (2564 Q1, 2565 Q1, 2565 Q2), for a fresh synthetic learner
// whose class has only that lesson pinned (locked until the test opens it). The learner predicts "first try", hands in
// exactly what the MSVC-compiled program prints (read from the committed trace, never typed by hand) and gets the pass:
// 50 + 20 (no hint) + 10 (right prediction) = 80 XP. Then the E7 "Finish this loop" checks from SPEC 1.5 on 2565 Q2.
// Every fixture is removed after its test. Needs the local DB.
// Fixture slots 290-300 (freshLearner): 290 + lesson * 3 + project for the passes, 299 desktop E7, 300 phone E7.
// Free before this batch: 212-239 and 282-359 (POSN review batch 2 uses 270-281; the Thai review uses 360-361).
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

const projects = ['desktop', 'tablet', 'phone'];
const ids = ['posn-2564-q1', 'posn-2565-q1', 'posn-2565-q2'];
const batch = ids.map(id => traceLessons.find(lesson => lesson.id === id)!);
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

batch.forEach((lesson, n) => {
  test(`${lesson.id}: a fresh learner hands in the compiled output and passes first time`, async ({ page }, info) => {
    test.setTimeout(150_000);
    const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en'; const t = traceCopy[locale]; const s = locale === 'en' ? studentEn : studentTh;
    const trace = traceOf(lesson);
    const answer = lines(trace.stdout, lesson.spacing).join('\n');
    const { lesson: lessonId, unit } = posnSeeded(lesson.id);
    const learner = freshLearner(290 + n * 3 + project); removeFixture = learner.remove; pinPosn(learner.classId, lessonId);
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
    // The code as printed (2565: the blank line 2 and the paper's own indents kept), numbered from 1. Each line's exact
    // text, leading spaces included: toHaveText collapses and trims whitespace, so it cannot see an indent.
    const printed = codeLines(lesson.code).map(line => line || ' ');
    const codeCells = page.locator('.trace-code .trace-code-lines li code');
    await expect(codeCells).toHaveCount(printed.length);
    expect(await codeCells.evaluateAll(cells => cells.map(cell => cell.textContent))).toEqual(printed);
    await expect(page.locator('.trace-code .trace-code-lines li .trace-ln')).toHaveText(codeLines(lesson.code).map((_, i) => String(i + 1)));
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

    // The course map shows it mastered in its own unit (2565: the new unit posn-2565).
    await page.goto(`/learn/courses?unit=${unit}`);
    await expect(page.locator('.lesson-tile[data-state=mastered]')).toContainText(lesson.title[locale]);
    expect(errors).toEqual([]);
  });
});

// E7 on 2565 Q2 (SPEC 1.5): the inner for on line 9 (y > 0) is the loop "Finish this loop" plays to its end. Every
// target is computed from the committed trace with the player's own loopEnd, and checked against the trace itself.
const q2 = batch[2]; const q2trace = traceOf(q2); const q2code = lessonLines(q2);
const q2rounds = deriveRounds(q2trace, q2.table, q2code); const q2memory = states(q2trace);
/** The first TRUE check of the inner loop (line 9) in round r (0-based): the step index. */
const innerTrue = (r: number) => q2trace.steps.findIndex((step, i) => i > q2rounds.rows[r].start && step.kind === 'cond' && step.line === 9 && step.cond);
/** The step just after that loop's FALSE check, found in the trace (not with loopEnd). */
const afterFalse = (from: number) => q2trace.steps.findIndex((step, i) => i > from && step.kind === 'cond' && step.line === 9 && !step.cond) + 1;
/**
 * The step the replay is on, from its status line ("Step 24 · Round 5 · x = 4", Thai "ขั้นที่ 24 · …"). Never the
 * slider: a range input clamps its value to its max (the pause), so it could not show a step past the pause.
 */
const at = async (dialog: Locator) => Number(/^\D*(\d+)/.exec(await dialog.locator('.trace-replay-status').textContent() ?? '')?.[1] ?? NaN);

test('E7 2565 Q2: Finish this loop plays the inner loop to its end, by button and Shift+ArrowRight, never past the pause', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one representative desktop run (the phone layout is checked below)');
  test.setTimeout(240_000);
  const t = copyFor('en', q2); const learner = freshLearner(299); removeFixture = learner.remove;
  const { lesson: lessonId } = posnSeeded(q2.id); pinPosn(learner.classId, lessonId); open(learner.classId, lessonId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  const dialog = page.locator('dialog.trace-replay[open]');
  const finish = dialog.locator('.trace-loop-end');
  const label = (line: number) => fill(t.finishLoop, { line });

  // 1. The free replay (no hint): Finish this loop (button or key) and Next never pass the pause at round 2's check.
  const free = replayLimit(q2trace, q2rounds, q2.table, { passed: false, revealed: false, hints: 0, last: null }).limit;
  expect(free).toBe(q2rounds.rows[1].start);
  await page.getByRole('button', { name: t.watchExample }).click();
  await expect(dialog).toBeVisible();
  await expect(finish).toHaveText(label(9));
  await expect(finish).toHaveAttribute('aria-keyshortcuts', 'Shift+ArrowRight');
  // Before the first check nothing runs: shown, but disabled.
  await expect(finish).toHaveAttribute('aria-disabled', 'true');
  await dialog.getByRole('button', { name: t.next, exact: true }).focus();
  for (let press = 0; press < 80 && await at(dialog) < free; press++) {
    const before = await at(dialog);
    if (await finish.getAttribute('aria-disabled') === 'true') await page.keyboard.press('ArrowRight');
    else await (press % 2 ? finish.click() : page.keyboard.press('Shift+ArrowRight'));
    await expect.poll(() => at(dialog)).toBeGreaterThan(before);
    expect(await at(dialog)).toBeLessThanOrEqual(free);
  }
  await expect.poll(() => at(dialog)).toBe(free);
  await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedExample);
  await expect(finish).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Shift+ArrowRight');
  // A disabled button does nothing: click it without Playwright's wait for an enabled element.
  await finish.click({ force: true });
  await expect.poll(() => at(dialog)).toBe(free);
  await page.keyboard.press('Escape');

  // 1b. Hint 1 opens up to the end of round 2, with the quiz stop inside round 2's inner loop. From inside that loop
  // the loop's end lies past the unanswered quiz, so the jump stops ON the quiz (seek), and the quiz input takes focus.
  const quiz = q2.quiz[0].at; const inner = innerTrue(1) + 1;
  expect(loopEnd(q2, q2trace, q2code, inner)).toBeGreaterThan(quiz);
  await page.getByRole('button', { name: fill(t.revealHint, { n: 1 }) }).click();
  await page.getByRole('button', { name: fill(t.watchRound, { round: 2 }) }).click();
  await expect(dialog).toBeVisible();
  await expect.poll(() => at(dialog)).toBe(q2rounds.rows[1].start);
  while (await at(dialog) < inner) await dialog.getByRole('button', { name: t.next, exact: true }).click();
  await expect(finish).not.toHaveAttribute('aria-disabled', 'true');
  await finish.click();
  await expect.poll(() => at(dialog)).toBe(quiz);
  await expect(dialog.locator('.trace-quiz input')).toBeFocused();
  await page.keyboard.press('Escape');

  // 2. After Show one answer (everything open, no quiz stops): from inside round 1 the button lands just after the
  // y > 0 FALSE check, and the lamp says this loop ends.
  await page.getByRole('button', { name: fill(t.revealHint, { n: 2 }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  await expect(dialog).toBeVisible();
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  await next.focus();
  await page.keyboard.press('Home');
  // Next round: round 1's check (x<=22 true) has played; no inner loop runs yet (the table's own level).
  await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(q2rounds.rows[0].start + 1);
  expect(loopEnd(q2, q2trace, q2code, q2rounds.rows[0].start + 1)).toBeNull();
  await expect(finish).toHaveAttribute('aria-disabled', 'true');
  const first = innerTrue(0); const land = afterFalse(first);
  expect(loopEnd(q2, q2trace, q2code, first + 1)).toBe(land);
  while (await at(dialog) < first + 1) await next.click();
  await expect(finish).not.toHaveAttribute('aria-disabled', 'true');
  await expect(finish).toHaveText(label(9));
  expect((await new AxeBuilder({ page }).include('dialog.trace-replay[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await finish.click();
  await expect.poll(() => at(dialog)).toBe(land);
  const lamp = checkLamp(q2, q2trace, q2rounds, land, 'en', q2memory)!;
  expect(lamp.state).toBe(false);
  expect(lamp.text).toMatch(/is false: this loop ends$/);
  await expect(dialog.locator('.trace-lamp')).toHaveAttribute('data-state', 'false');
  await expect(dialog.locator('.trace-lamp')).toContainText(lamp.text);
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(q2, q2trace, q2rounds, land - 1, 'en', q2memory));
  // The inner loop is over, so the button is disabled until the next round's inner loop starts.
  await expect(finish).toHaveAttribute('aria-disabled', 'true');

  // 3. Shift+ArrowRight does the same, in round 21 (x = 22: 44 passes, the longest round).
  await page.keyboard.press('Home');
  for (let round = 0; round < 21; round++) await page.keyboard.press('PageDown');
  await expect.poll(() => at(dialog)).toBe(q2rounds.rows[20].start + 1);
  const last = innerTrue(20); const lastLand = afterFalse(last);
  expect(loopEnd(q2, q2trace, q2code, last + 1)).toBe(lastLand);
  while (await at(dialog) < last + 1) await next.click();
  // While the slider has focus the key is the slider's own (a step or so), never the jump.
  await dialog.locator('.trace-slider').focus();
  await page.keyboard.press('Shift+ArrowRight');
  expect(await at(dialog)).toBeLessThan(lastLand - 100);
  await next.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(() => at(dialog)).toBe(lastLand);
  await expect(dialog.locator('.trace-lamp')).toContainText(checkLamp(q2, q2trace, q2rounds, lastLand, 'en', q2memory)!.text);
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(q2, q2trace, q2rounds, lastLand - 1, 'en', q2memory));
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

// Phone 390 and 320 (Thai label; the English one is a little longer and is not run here): the replay never scrolls sideways, and the
// Finish-this-loop button is a full 44 px target inside the dialog. After a jump the check lamp and the button are both on screen.
test('E7 phone: the replay with the Finish this loop button has no sideways scroll at 390 and 320 px, and the lamp stays in view with it after a jump', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone widths only');
  test.setTimeout(180_000);
  const t = copyFor('th', q2); const learner = freshLearner(300); removeFixture = learner.remove;
  const { lesson: lessonId } = posnSeeded(q2.id); pinPosn(learner.classId, lessonId); open(learner.classId, lessonId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page, learner.username, 'th');
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: t.watchExample }).click();
  const dialog = page.locator('dialog.trace-replay[open]'); const finish = dialog.locator('.trace-loop-end');
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  // Inside round 1's inner loop, so the button is enabled.
  while (await at(dialog) < innerTrue(0) + 1) await next.click();
  await expect(finish).toHaveText(fill(t.finishLoop, { line: 9 }));
  await expect(finish).not.toHaveAttribute('aria-disabled', 'true');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    expect(await dialog.locator('.trace-replay-body').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    const box = (await finish.boundingBox())!; const frame = (await dialog.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(frame.x);
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
    // In thumb reach without scrolling: the whole button is on screen, and its centre is the button itself (not the
    // control bar or the boxes drawn over it). It sits below the boxes and the check, so it sticks to the body's bottom.
    await expect(finish).toBeInViewport({ ratio: 1 });
    expect(await finish.evaluate(button => { const r = button.getBoundingClientRect(); return button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await new AxeBuilder({ page }).include('dialog.trace-replay[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await finish.click();
  const land = afterFalse(innerTrue(0));
  await expect.poll(() => at(dialog)).toBe(land);
  // After the jump the lamp says where it landed ("… is false: this loop ends") and the button is disabled. Both share
  // the dock at the bottom of the body, lamp above button, and both are on screen and uncovered at 390 and 320 px: the
  // point at the centre of each is the element itself, not the control bar or the dock's other half.
  const lamp = dialog.locator('.trace-lamp'); const landed = checkLamp(q2, q2trace, q2rounds, land, 'th', q2memory)!;
  expect(landed.state).toBe(false);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(lamp).toHaveAttribute('data-state', 'false');
    await expect(lamp).toContainText(landed.text);
    await expect(finish).toHaveAttribute('aria-disabled', 'true');
    for (const part of [lamp, finish]) {
      await expect(part).toBeInViewport({ ratio: 1 });
      expect(await part.evaluate(element => { const r = element.getBoundingClientRect(); return element.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })).toBe(true);
    }
    const lampBox = (await lamp.boundingBox())!;
    expect(lampBox.y + lampBox.height).toBeLessThanOrEqual((await finish.boundingBox())!.y);
  }
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
