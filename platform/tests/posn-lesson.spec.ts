import { openSignIn } from './support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { traceCopy } from '../courses/posn/src/copy';
import { posn2560q1 as lesson } from '../courses/posn/src/lessons/theory2560';
import { narrate } from '../courses/posn/src/narrate';
import { codeLines, deriveRounds, fill, lines, states, traceFacts } from '../courses/posn/src/trace-core';
import type { CompiledTrace } from '../courses/posn/src/types';
import { studentEn } from '../apps/web/src/i18n/student.en';
import { studentTh } from '../apps/web/src/i18n/student.th';
import { freshLearner, pinPosn, posnLesson, posnSeeded } from './support/learner';
import { readLocalSql, runLocalSql, seedPassword } from './support/local-db';
import { skipPageTour } from './support/lesson';

// POSN written-test lesson (theory2560 page 2 question 1) for a fresh synthetic learner whose class has
// the POSN course pinned, lesson locked until the test opens it. Every fixture is removed after its test.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });
test.beforeEach(({ page }) => skipPageTour(page));

// The compiled MSVC trace (read from disk: Node needs an import attribute for JSON). All expected values
// come from it; no answer is typed by hand.
const trace = JSON.parse(readFileSync(new URL('../courses/posn/src/traces/posn-2560-q1.trace.json', import.meta.url), 'utf8')) as CompiledTrace;
const rounds = deriveRounds(trace, lesson.table, codeLines(lesson.code));
const memory = states(trace);
const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id].value));
const answer = lines(trace.stdout).join('\n');
const facts = traceFacts(trace, rounds, lesson.table);
const id = lesson.id; const cell = (round: number, col: number) => `#${id}-r${round}-c${col}`;
const projects = ['desktop', 'tablet', 'phone'];
const unit = posnSeeded('posn-2560-q1').unit; // its seeded unit (POSN · Loops since P2)

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
const openLesson = (classId: string) => runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${classId}' and lesson_id='${posnLesson}';`);
const progress = (student: string, column: string) => readLocalSql(`select ${column} from public.lesson_progress where student_id='${student}' and lesson_id='${posnLesson}';`);
const handIn = (page: Page) => page.locator('.trace-answer .trace-btn[data-primary]').click();
/** Writes learner rounds (0-based round index) into the working space, adding rows as needed. */
async function writeRounds(page: Page, from: number, to: number, value: (round: number, col: number) => string) {
  for (let round = from; round <= to; round++) {
    while (await page.locator(cell(round, 0)).count() === 0) await page.locator(`#${id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) await page.locator(cell(round, col)).fill(value(round, col));
  }
}
const slip = (round: number, col: number) => (round === 4 && col === 2 ? '22' : grid[round][col]);
/** Visible words outside code and translate="no" (the Thai UI must not show English-only text). The learner's
 *  display name ("Learner 152") is user data in a translate="no" span, so it is excluded too. */
const latinWords = (page: Page) => page.locator('.trace-player').evaluate(root => {
  const copy = root.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[translate="no"], code, .trace-name').forEach(node => node.remove());
  return copy.textContent?.match(/[A-Za-z]+/g) ?? [];
});

test('A: locked by URL, hand in with a slip, first difference for hint 1, fix, XP once, restore after reload', async ({ page }, info) => {
  test.setTimeout(240_000);
  const project = projects.indexOf(info.project.name); const locale = project === 1 ? 'th' : 'en';
  const t = traceCopy[locale]; const s = locale === 'en' ? studentEn : studentTh;
  const learner = freshLearner(140 + project); removeFixture = learner.remove; pinPosn(learner.classId);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const heavy: string[] = []; page.on('request', request => { if (/players\/luau|courses\/luau\/src\/(index|LessonPlayground)|codemirror|luau-web|\/assets\/(luau|LessonPlayground)-[\w-]+\.js/i.test(request.url())) heavy.push(request.url()); });
  await signIn(page, learner.username, locale);

  // 1. Locked for the class: closed even by direct URL.
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.getByText(s.notOpen)).toBeVisible();
  // Count only on the lesson page. What is proved here is that the written test never loads the Luau studio or its code
  // editor. three.js is not counted: in full mode the game's 3D meadow is the default (islandGate.ts; Lite, reduced
  // motion and ?meadow=2d keep the flat scene), as are the boat journey, the lobby's island and the sea map.
  heavy.length = 0;

  // 2. The teacher opens it (the row Classes → lesson access writes). The printed code, no sideways page scroll.
  openLesson(learner.classId);
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.lesson-header h1')).toHaveText(lesson.title[locale]);
  await expect(page.locator(`#${id}-question`)).toContainText(lesson.prompt[locale]);
  // Each line's exact text, leading spaces included (toHaveText collapses whitespace, so it cannot see an indent).
  const printed = codeLines(lesson.code).map(line => line || ' ');
  const codeCells = page.locator('.trace-code .trace-code-lines li code');
  await expect(codeCells).toHaveCount(printed.length);
  expect(await codeCells.evaluateAll(cells => cells.map(cell => cell.textContent))).toEqual(printed);
  await expect(page.locator('.trace-code .trace-code-lines')).toHaveAttribute('translate', 'no');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('.trace-player').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);

  // 3. An empty hand-in records nothing: a visible reason and focus in the answer box.
  await handIn(page);
  await expect(page.locator(`#${id}-notice`)).toHaveText(t.writeFirst);
  await expect(page.locator(`#${id}-answer`)).toBeFocused();
  expect(readLocalSql(`select coalesce(max(attempts),0) from public.lesson_progress where student_id='${learner.id}';`)).toBe('0');

  // 4. Predict "another go", trace rounds 2-5 with a slip in round 5 (sum 22), answer 112.
  await page.getByRole('button', { name: t.more }).click();
  await writeRounds(page, 1, 4, slip);
  await page.locator(`#${id}-answer`).fill('112');
  const run = page.waitForResponse(response => response.url().includes('/rpc/record_lesson_run'));
  await handIn(page);
  expect((await run).ok()).toBe(true);
  await expect(page.locator(`#${id}-result`)).toBeFocused();
  await expect(page.locator(`#${id}-result`)).toContainText(t.notYet);
  expect(progress(learner.id, 'attempts')).toBe('1');
  expect(readLocalSql(`select (locked_at is not null)::text from public.predictions where student_id='${learner.id}' and lesson_id='${posnLesson}';`)).toBe('true');
  if ((page.viewportSize()?.width ?? 0) >= 1232) {
    // Wide side panel: the locked prediction shrinks to one line, "Your guess: … · Locked in" since Lantern Isles B2
    // (approved 10 Oct), with no buttons left to press.
    await expect(page.locator('.trace-predict[data-compact]')).toContainText(fill(t.predictLockedLine, { choice: t.more }));
    await expect(page.locator('.trace-predict button')).toHaveCount(0);
  } else await expect(page.getByRole('button', { name: t.pass })).toBeDisabled();

  // 5. Where the paper first differs costs hint 1 (Owner, 28 Sep): nothing of it shows until the learner asks.
  await expect(page.locator(`#${id}-diff`)).toHaveCount(0);
  await expect(page.locator(cell(4, 2))).not.toHaveAttribute('aria-invalid', 'true');
  const hint = page.waitForResponse(response => response.url().includes('/rpc/use_lesson_hint'));
  await page.getByRole('button', { name: t.diffUnlock }).click();
  expect((await hint).ok()).toBe(true);
  expect(progress(learner.id, 'hints_used')).toBe('1');
  await expect(page.locator(`#${id}-diff h4`)).toBeFocused();
  await expect(page.locator(`#${id}-diff`)).toContainText(fill(t.diffWrong, { round: 5, column: `${fill(t.line, { n: 9 })} → sum`, mine: '22', line: 9 }));
  await expect(page.locator(cell(4, 2))).toHaveAttribute('aria-invalid', 'true');

  // The replay of the paper stops just before the slip: step 24 of an unknown total, the recorded sentence.
  const watch = page.locator(`#${id}-diff`).getByRole('button', { name: t.watchToThere });
  await watch.click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog.locator('.trace-replay-status')).toHaveText(`${fill(t.stepN, { n: 24 })} · ${fill(t.roundNow, { round: 5, var: 'x', value: grid[4][0] })}`);
  await expect(dialog.locator('.trace-narration')).toHaveText(narrate(lesson, trace, rounds, 23, locale, memory));
  await expect(dialog.locator('.trace-slider')).toHaveAttribute('max', '24');
  await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedPaper);
  if (project === 0) expect((await new AxeBuilder({ page }).include('dialog.trace-replay').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(watch).toBeFocused();

  // 6. Fix the slip, finish all the rounds, hand in the program's output: 50 + 10 prediction (hint 1 used: no +20).
  await page.locator(cell(4, 2)).fill(grid[4][2]);
  await writeRounds(page, 5, rounds.rows.length - 1, (round, col) => grid[round][col]);
  await page.locator(`#${id}-answer`).fill(answer);
  await handIn(page);
  await expect(page.locator('.lesson-celebration-text')).toContainText('+60 XP', { timeout: 30_000 });
  await expect(page.locator(`#${id}-result`)).toContainText(t.exact.replace('{learner}', learner.displayName));

  // 7. Handing in again never pays twice.
  await handIn(page);
  await expect(page.locator('.lesson-celebration')).toContainText(s.alreadyInStory, { timeout: 30_000 });

  // 8. Coming back: Explain is there, and the full replay ends on the printed output.
  await page.reload();
  await expect(page.locator('.trace-explain')).toBeVisible({ timeout: 30_000 });
  await page.locator('.trace-explain .trace-btn[data-primary]').click();
  await page.keyboard.press('End');
  await expect(dialog.locator('.trace-replay-status')).toHaveText(fill(t.stepNofM, { n: trace.steps.length, m: trace.steps.length }));
  await expect(dialog.locator('.trace-screen')).toHaveText(trace.stdout.replace(/\n/g, '↵\n'));
  await page.keyboard.press('Escape');

  // 9. The written test never loaded the Luau studio; the course map shows the lesson mastered.
  expect(heavy).toEqual([]);
  await page.goto(`/learn/courses?unit=${unit}`);
  await expect(page.locator('.lesson-tile[data-state=mastered]')).toContainText(lesson.title[locale]);
  expect(errors).toEqual([]);
});

test('B: hints, the quiz stop, Show one answer, then handing in without a prediction', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'desktop and phone');
  test.setTimeout(180_000);
  const t = traceCopy.en; const learner = freshLearner(145 + projects.indexOf(info.project.name));
  removeFixture = learner.remove; pinPosn(learner.classId); openLesson(learner.classId);
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });

  // 1. Hint 1 is open from the start and is recorded. On a phone the tools deck is a bottom sheet, closed until a tab
  // opens it (S8); wider screens show it open on Hints.
  const phone = info.project.name === 'phone';
  if (phone) await page.getByRole('tab', { name: t.hintsTitle }).click();
  const hint = page.waitForResponse(response => response.url().includes('/rpc/use_lesson_hint'));
  await page.getByRole('button', { name: fill(t.revealHint, { n: 1 }) }).click();
  expect((await hint).ok()).toBe(true);
  expect(progress(learner.id, 'hints_used')).toBe('1');

  // 2. Hint 1's replay: the quiz stop at step 8 (y), then up to the end of round 2 only.
  await page.getByRole('button', { name: fill(t.watchRound, { round: 2 }) }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  // Jumping forward (End, then the slider) stops ON the unanswered quiz instead of skipping it (GPT 22:40).
  await page.keyboard.press('End');
  await expect(dialog.locator('.trace-quiz')).toBeVisible();
  await expect(dialog.locator('.trace-replay-status')).toContainText(fill(t.stepN, { n: lesson.quiz[0].at }));
  await expect(dialog.locator(`#${id}-quiz`)).toBeFocused();
  await dialog.locator('.trace-slider').fill(String(rounds.rows[2].start));
  await expect(dialog.locator('.trace-replay-status')).toContainText(fill(t.stepN, { n: lesson.quiz[0].at }));
  await expect(dialog.locator('.trace-quiz')).toBeVisible();
  const quiz = lesson.quiz[0];
  await dialog.locator(`#${id}-quiz`).fill(String(Number(grid[1][1]) + 1));
  await page.keyboard.press('Enter');
  await expect(dialog.locator(`#${id}-quiz-note`)).toHaveText(quiz.notYet.en);
  await dialog.locator(`#${id}-quiz`).fill(grid[1][1]);
  await page.keyboard.press('Enter');
  await expect(dialog.locator('.trace-quiz-done')).toContainText(fill(t.quizRight, { value: grid[1][1] }));
  await page.keyboard.press('End');
  await expect(dialog.locator('.trace-replay-status')).toContainText(fill(t.stepN, { n: rounds.rows[2].start }));
  await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedHint1);
  await page.keyboard.press('Escape');

  // 3. Hint 2, then Show one answer (confirmed): the worked answer is filled from the trace.
  await page.getByRole('button', { name: fill(t.revealHint, { n: 2 }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  const reveal = page.waitForResponse(response => response.url().includes('/rpc/use_lesson_hint') && (response.request().postData() ?? '').includes('"p_hint_index":3'));
  await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
  expect((await reveal).ok()).toBe(true);
  expect(progress(learner.id, "hints_used || ',' || answer_revealed")).toBe('3,true');
  await expect(page.locator('.trace-worked')).toContainText(`${facts.series} = ${answer}`);

  // 4. No prediction: one nudge, then "Hand in anyway". A pass after help: 50 XP. (The phone's open sheet sits over the answer.)
  if (phone) await page.locator('.trace-sheet-close').filter({ visible: true }).click();
  await page.locator(`#${id}-answer`).fill(answer);
  await handIn(page);
  await expect(page.locator('.trace-nudge')).toBeVisible();
  await page.getByRole('button', { name: t.nudgeSkip }).click();
  // The total alone: every award lists "Lesson finished +50 XP", so only the total and a one-line split prove the rule.
  await expect(page.locator('.lesson-celebration-text')).toContainText('+50 XP', { timeout: 30_000 });
  await expect(page.locator('.lesson-celebration-xp li')).toHaveCount(1);
});

test('C: keyboard only, reduced motion', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard flow on desktop');
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const t = traceCopy.en; const learner = freshLearner(150);
  removeFixture = learner.remove; pinPosn(learner.classId); openLesson(learner.classId);
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });

  // Tab order = visual order. Desktop 1440 is the wide layout: skip link, Crack the pattern (the header link, 9 Oct),
  // the code, the code's steps and the game, the working space, then the side panel (Predict, the answer box). The guided
  // tour replaced "How this page works" in the header (the Owner, 10 Oct 16:43). Narrow layouts put Predict first (SSR test covers that order).
  await expect(page.locator('.trace-player[data-wide]')).toBeVisible();
  // Crossing the wide breakpoint moves Predict between the side panel and the page; keyboard focus follows it
  // (GPT 00:58 review), and a resize never pulls focus away from something else.
  await page.getByRole('button', { name: t.more }).focus();
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(page.locator('.trace-player[data-wide]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: t.more })).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.trace-panel').getByRole('button', { name: t.more })).toBeFocused();
  await page.locator(`#${id}-answer`).focus();
  await page.setViewportSize({ width: 1100, height: 900 }); await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(`#${id}-answer`)).toBeFocused();
  await page.locator('.trace-skip').focus();
  await expect(page.locator('.trace-skip')).toBeVisible();
  await page.keyboard.press('Tab'); await expect(page.locator('.trace-sheet .trace-crack-link')).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.locator('.trace-code .trace-code-lines')).toBeFocused();
  // Wide: then What the code does (one button per line), Run my answers, the meadow's story (its summary, 12 Oct), the
  // game's slots and its next stone (one roving stop), all in visual order, and then the table's first box: Tab alone
  // reaches the table.
  for (const selector of ['.trace-stage-line', '.trace-run', '.meadow-story summary', '.trace-game-slot', '.scene-stone[tabindex="0"]']) {
    const stops = page.locator(`.trace-sheet ${selector}`); const count = await stops.count();
    expect(count, selector).toBeGreaterThan(0);
    for (let k = 0; k < count; k++) { await page.keyboard.press('Tab'); await expect(stops.nth(k)).toBeFocused(); }
  }
  await page.keyboard.press('Tab'); await expect(page.locator(cell(1, 0))).toBeFocused();
  // Enter moves cell to cell, then from the last cell to the answer box.
  const last = lesson.table.startRows - 1; const width = lesson.table.columns.length;
  for (let round = 1; round <= last; round++) for (let col = 0; col < width; col++) {
    await expect(page.locator(cell(round, col))).toBeFocused();
    await page.keyboard.type(grid[round][col]); await page.keyboard.press('Enter');
  }
  await expect(page.locator(`#${id}-answer`)).toBeFocused();
  // In the side panel the tools deck (S8: the Hints tab, its panel, Reveal hint 1 and Show one answer) sits between
  // Predict and the answer box, in visual order; Shift+Tab walks back through it to Predict.
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('button', { name: t.showAnswer })).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('button', { name: fill(t.revealHint, { n: 1 }) })).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(page.locator(`#${id}-tool-hints`)).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(page.locator(`#${id}-tab-hints`)).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('button', { name: t.unsure })).toBeFocused();
  // The skip link goes straight to the answer box.
  await page.locator('.trace-skip').focus(); await page.keyboard.press('Enter');
  await expect(page.locator(`#${id}-answer`)).toBeFocused();

  // Replay keys work inside the dialog; Esc returns focus to the button that opened it.
  const watch = page.getByRole('button', { name: t.watchExample });
  await watch.focus(); await page.keyboard.press('Enter');
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('.trace-replay-status')).toContainText(fill(t.stepN, { n: 3 }));
  expect(await dialog.locator('.trace-boxes dd').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).animationName))).toEqual(trace.vars.map(() => 'none'));
  await page.keyboard.press('End');
  await expect(dialog.locator('.trace-replay-status')).toContainText(fill(t.stepN, { n: rounds.rows[1].start }));
  await expect(dialog.locator('.trace-pause')).toHaveText(t.pausedExample);
  await page.keyboard.press('Home');
  await expect(dialog.locator('.trace-replay-status')).toHaveText(fill(t.stepN, { n: 0 }));
  await page.keyboard.press('Escape');
  await expect(watch).toBeFocused();
});

test('D: the Thai lesson shows no English-only words outside code', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'Thai on tablet');
  test.setTimeout(150_000);
  const t = traceCopy.th; const learner = freshLearner(152);
  removeFixture = learner.remove; pinPosn(learner.classId); openLesson(learner.classId);
  await signIn(page, learner.username, 'th');
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  const allowed = new Set(['MSVC', 'theory', 'pdf', 'Microsoft', 'C', 'XP']);
  const check = async () => expect((await latinWords(page)).filter(word => !allowed.has(word))).toEqual([]);
  await check();
  await page.getByRole('button', { name: t.more }).click();
  for (const n of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n }) }).click();
  await writeRounds(page, 1, 4, slip);
  await page.locator(`#${id}-answer`).fill('112');
  await handIn(page);
  await expect(page.locator(`#${id}-diff`)).toBeVisible({ timeout: 30_000 });
  await check();
  await page.locator(`#${id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  await expect(page.locator('dialog.trace-replay[open]')).toBeVisible();
  await check();
});
