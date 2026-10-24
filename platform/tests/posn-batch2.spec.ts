import { openSignIn } from './support/sign-in';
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
import { skipPageTour } from './support/lesson';

// POSN batch 2 (29 Sep 2026): each new written-test lesson, for a fresh synthetic learner whose class has only that
// lesson pinned (locked until the test opens it). The learner predicts "first try", hands in exactly what the
// MSVC-compiled program prints (read from the committed trace, never typed by hand) and gets the pass:
// 50 + 20 (no hint) + 10 (right prediction) = 80 XP. Then one browser check per new player extension (E2 blank cells,
// E3 event rows, E5 printed line numbers, E8 body x++). Every fixture is removed after its test. Needs the local DB.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });
test.beforeEach(({ page }) => skipPageTour(page));

const projects = ['desktop', 'tablet', 'phone'];
const ids = ['posn-2560-q3', 'posn-2560-q9', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2567m-q7', 'posn-2564-q6'];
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
    // Each line's exact text, leading spaces included (toHaveText collapses whitespace, so it cannot see an indent).
    const printed = codeLines(lesson.code).map(line => line || ' ');
    const codeCells = page.locator('.trace-code .trace-code-lines li code');
    await expect(codeCells).toHaveCount(printed.length);
    expect(await codeCells.evaluateAll(cells => cells.map(cell => cell.textContent))).toEqual(printed);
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
  await expect(dialog.locator('.trace-narration')).toContainText('Line 7: x++ changes x from 3 to 4. The loop’s own x++ on line 4 still runs, before the loop checks again.');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

// Batch-2 review fixes, phone only (below 760 px the "→ line N" strip and the column headers are sticky).
// P2 (WCAG 2.4.11): moving focus up the working space with Shift+Tab never leaves a box hidden under them, at 390 x 844
// and at 720 x 450 (a 1440 x 900 laptop at 200% zoom). P3: after a quiz stop, stepping on keeps the running line in view.
test('phone: Shift+Tab never hides a working-space box under the sticky headers; the replay keeps the running line in view after a quiz and never cuts its running part sideways', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the sticky strip and headers exist only below 760 px');
  test.setTimeout(240_000);
  const learner = freshLearner(262); removeFixture = learner.remove;
  const seeded: Record<string, string> = {};
  for (const id of ['posn-2560-q9', 'posn-2562-q2', 'posn-2560-q2']) {
    seeded[id] = posnSeeded(id).lesson; pinPosn(learner.classId, seeded[id]); open(learner.classId, seeded[id]);
  }
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const start = async (id: string) => {
    await page.goto(`/learn/lesson/${seeded[id]}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  };

  // P2 — 2560 Q9 in Thai, with 8 learner rows (24 boxes), so the table is taller than the screen.
  await signIn(page, learner.username, 'th');
  const q9 = 'posn-2560-q9';
  await start(q9);
  for (let add = 0; add < 6; add++) await page.locator(`#${q9}-add`).click();
  const boxes = await page.locator('.trace-scratch .trace-table input').count();
  expect(boxes).toBe(24);
  // The focused box's centre is the box itself (not the strip or a header cell drawn over it).
  // '' when the focused box's centre is the box itself; otherwise a short description of what covers it.
  const hidden = () => page.evaluate(() => {
    const box = document.activeElement as HTMLElement; const rect = box.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) as HTMLElement | null;
    if (top === box) return '';
    const describe = (el: Element | null) => el ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${[...el.classList].join('.')}` : 'nothing';
    const strip = document.querySelector('.trace-focus-line'); const cells = [...document.querySelectorAll('.trace-table thead :is(th,td)')];
    const headBottom = Math.max(0, ...cells.map(cell => cell.getBoundingClientRect().bottom));
    const section = box.closest('.trace-scratch') as HTMLElement | null;
    return `${describe(box)} at y=${Math.round(rect.top)}..${Math.round(rect.bottom)} of ${innerHeight} is under ${describe(top)} (parent ${describe(top?.parentElement ?? null)}); strip bottom ${Math.round(strip?.getBoundingClientRect().bottom ?? -1)}, header bottom ${Math.round(headBottom)}, --trace-sticky ${section?.style.getPropertyValue('--trace-sticky')}, scroll-margin-top ${getComputedStyle(box).scrollMarginTop}, scrollY ${Math.round(scrollY)}`;
  });
  // Since the scratch paper (4 Oct) its calculation lines (.trace-calc) sit between the table and the answer: walk through them.
  // The tools deck's tab bar (S8) sits between the working space and the answer too: walk past it into the working space.
  const walkUp = async () => {
    await page.locator(`#${q9}-answer`).focus();
    let seen = 0, inside = false;
    for (let press = 0; press < 60; press++) {
      await page.keyboard.press('Shift+Tab');
      const where = await page.evaluate(() => (document.activeElement?.closest('.trace-table') ? 'box' : document.activeElement?.closest('.trace-scratch, .trace-calc') ? 'scratch' : 'out'));
      if (where === 'out') { if (inside) break; continue; }
      inside = true;
      if (where === 'box') { seen++; await expect.poll(hidden).toBe(''); }
    }
    expect(seen).toBe(boxes);
  };
  await walkUp();
  await page.setViewportSize({ width: 720, height: 450 });
  await walkUp();
  await page.setViewportSize({ width: 390, height: 844 });

  // P3 — 2562 Q2 (Thai): the usual slip (line 11 skipped: row 2 written 7 | 7 | 7) pauses the paper replay on the quiz
  // stop (step 28; hint 1, which the first-difference card uses, opens up to step 49). The quiz input takes focus and
  // scrolls the body down; after Show me and three Next steps the line that runs is inside the body's visible area.
  const q2 = traceLessons.find(lesson => lesson.id === 'posn-2562-q2')!; const q2trace = traceOf(q2);
  const q2rounds = deriveRounds(q2trace, q2.table, lessonLines(q2)); const t = copyFor('th', q2);
  const mine = [['7', '7', '7']];
  expect(paperLimit(q2trace, q2rounds, q2.table, paperRows(q2rounds, q2.table, mine), '0', q2.spacing).limit).toBe(q2.quiz[0].at);
  await start(q2.id);
  for (const [c, value] of mine[0].entries()) await page.locator(`#${q2.id}-r1-c${c}`).fill(value);
  await page.getByRole('button', { name: t.more, exact: true }).click();
  await page.locator(`#${q2.id}-answer`).fill('0');
  await page.locator('.trace-answer .trace-btn[data-primary]').click();
  await expect(page.locator(`#${q2.id}-result`)).toContainText(t.notYet);
  await page.getByRole('button', { name: t.diffUnlock }).click();
  await page.locator(`#${q2.id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog.locator('.trace-quiz input')).toBeFocused();
  await dialog.getByRole('button', { name: t.quizShow, exact: true }).click();
  for (let step = 0; step < 3; step++) await dialog.getByRole('button', { name: t.next, exact: true }).click();
  const inView = () => dialog.evaluate(element => {
    const body = element.querySelector('.trace-replay-body')!.getBoundingClientRect();
    const line = element.querySelector('.trace-replay-code li[aria-current="step"]')!.getBoundingClientRect();
    return line.top >= body.top && line.bottom <= body.bottom;
  });
  await expect.poll(inView).toBe(true);
  await page.keyboard.press('Escape');

  // Relief P3 (29 Sep): a step brings the running line into view by scrolling the body up or down only, so the code
  // box keeps CodeView's sideways scroll. At 320 px (the narrowest phone width; at 360 px line 7 still fits) the whole
  // running part of 2560 Q2 line 7 (ch1++ at its end) stays inside the code box on every step of the free replay. With
  // scrollIntoView the box was scrolled back to 0 and ch1++ was cut by 31 px (counterfactual run, 29 Sep).
  await page.setViewportSize({ width: 320, height: 700 });
  const q560 = traceLessons.find(lesson => lesson.id === 'posn-2560-q2')!; const t560 = copyFor('th', q560);
  await start(q560.id);
  await page.getByRole('button', { name: t560.watchExample }).click();
  const replay = page.locator('dialog.trace-replay[open]'); const next = replay.getByRole('button', { name: t560.next, exact: true });
  // Pixels of the running part (<mark>) outside the code box's visible width; 0 when it is all in view.
  const cut = () => replay.evaluate(element => {
    const mark = element.querySelector('.trace-replay-code mark'); const box = element.querySelector<HTMLElement>('.trace-replay-code .trace-code-lines');
    if (!mark || !box) return 0;
    const part = mark.getBoundingClientRect(); const left = box.getBoundingClientRect().left + box.clientLeft;
    return Math.max(0, Math.round(left - part.left), Math.round(part.right - (left + box.clientWidth)));
  });
  const codeBox = replay.locator('.trace-replay-code .trace-code-lines');
  const scrolled = () => codeBox.evaluate(box => box.scrollLeft);
  let steps = 0; let line7 = 0; let sideways = 0;
  while (await next.isEnabled() && steps < 30) {
    await next.click(); steps++;
    await expect.poll(cut).toBe(0);
    if (await replay.locator('.trace-replay-code li[aria-current="step"] .trace-ln').textContent() === '7') line7++;
    // ch1++ really needs the sideways scroll here, so the check above cannot pass by fitting (a font or gutter change).
    if (await replay.locator('.trace-replay-code mark').textContent() === 'ch1++') { sideways++; expect(await scrolled()).toBeGreaterThan(0); }
  }
  expect(line7).toBeGreaterThan(1);
  expect(sideways).toBeGreaterThan(0);
  // Back at step 0 there is no running part: the box returns to the start and the line numbers show again.
  await page.keyboard.press('Home');
  await expect.poll(scrolled).toBe(0);
  await expect(codeBox.locator('li').first().locator('.trace-ln')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
