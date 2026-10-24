import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { columnName, copyFor } from '../../courses/posn/src/components/shared';
import { traceCopy } from '../../courses/posn/src/copy';
import { traceLessons } from '../../courses/posn/src/lessons';
import { posn2560q1 as lesson } from '../../courses/posn/src/lessons/theory2560';
import { checkLamp } from '../../courses/posn/src/narrate';
import { codeLines, deriveRounds, fill, lessonLines, lines, show, states } from '../../courses/posn/src/trace-core';
import type { CompiledTrace } from '../../courses/posn/src/types';
import { freshLearner, pinPosn, posnLesson, posnSeeded } from '../support/learner';
import { runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: the POSN written-test lesson (theory2560 page 2 question 1) at PC 1440, tablet 834
// and phone 390, in English, Thai and dark mode. Run (in a DB window only): REVIEW_TOPIC=posn-written-test pnpm review posn.review
// Synthetic learners only (each removed after its test); the answer typed is the compiled program's output.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

const trace = JSON.parse(readFileSync(new URL('../../courses/posn/src/traces/posn-2560-q1.trace.json', import.meta.url), 'utf8')) as CompiledTrace;
const rounds = deriveRounds(trace, lesson.table, codeLines(lesson.code));
const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id].value));
const answer = lines(trace.stdout).join('\n');
const id = lesson.id; const cell = (round: number, col: number) => `#${id}-r${round}-c${col}`;
const devices = ['desktop', 'tablet', 'phone'];
const unit = posnSeeded('posn-2560-q1').unit; // its seeded unit (POSN · Loops since P2)
type Locale = 'en' | 'th';
const lang = (locale: Locale, dark = false) => `${locale === 'en' ? 'English' : 'ไทย'}${dark ? ', dark' : ''}`;

async function signIn(page: Page, user: string, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function learnerWithPosn(slot: number, open: boolean, dark = false) {
  const learner = freshLearner(slot); cleanups.push(learner.remove); pinPosn(learner.classId);
  if (open) runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${posnLesson}';`);
  if (dark) runLocalSql(`update public.student_profiles set theme_mode='dark' where user_id='${learner.id}';`);
  return learner;
}
const handIn = (page: Page) => page.locator('.trace-answer .trace-btn[data-primary]').click();
async function writeRounds(page: Page, from: number, to: number, value: (round: number, col: number) => string) {
  for (let round = from; round <= to; round++) {
    while (await page.locator(cell(round, 0)).count() === 0) await page.locator(`#${id}-add`).click();
    for (let col = 0; col < lesson.table.columns.length; col++) await page.locator(cell(round, col)).fill(value(round, col));
  }
}
const slip = (round: number, col: number) => (round === 4 && col === 2 ? '22' : grid[round][col]);
const shot = (page: Page, info: TestInfo, key: string, id: string, title: string, check: string, fullPage = false) =>
  capture(page, info, { id: `${id}-${key}`, title: `${title} (${key.startsWith('th') ? lang('th', key.endsWith('dark')) : lang('en', key.endsWith('dark'))})`, check, fullPage });

for (const locale of ['en', 'th'] as const) {
  test(`${locale} POSN written test: slip, first difference, pass`, async ({ page }, info) => {
    test.setTimeout(240_000);
    const t = traceCopy[locale]; const learner = await learnerWithPosn(160 + devices.indexOf(info.project.name) * 2 + (locale === 'en' ? 0 : 1), false);
    await signIn(page, learner.username, locale);

    await page.goto(`/learn/courses?unit=${unit}`);
    await expect(page.locator('.lesson-tile')).toHaveCount(1);
    await shot(page, info, locale, '01-locked', 'Course map: the POSN unit, lesson locked', `Unit "${locale === 'en' ? 'POSN · Loops' : 'สอวน. · ลูป'}" with one locked card "${lesson.title[locale]}". The lesson cannot be opened until the teacher opens it.`, true);

    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${posnLesson}';`);
    await page.goto(`/learn/lesson/${posnLesson}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '02-open', 'First open: the practice sheet', 'PC (1440): three columns in one screen — the printed code | the working space | a side panel with Predict, the answer box and Hand in (hints below). Tablet/phone: Predict above the sheet. Step bar "Step 1 of 5 · Predict"; Predict first; label "Practice sheet · based on the POSN … 2560 theory paper · question 1 of 9" and a "1 point" chip (never "EXAM PAPER"); the 15 printed lines incl. conio.h and getch(); working space with round 1 given and only 3 rows; answer box; hints open from the start.', true);

    await page.locator(cell(1, 2)).focus();
    await shot(page, info, locale, '03-focus', 'A working-space box has focus', 'PC/tablet: line 9 of the code gets the arrow, a bar and "sum = sum + y;" underlined. Phone: the strip above the table reads "line 9 · sum = sum + y;". Faint formulas only in round 2.');

    await handIn(page);
    await shot(page, info, locale, '04-empty', 'Hand in with an empty answer', 'The answer box has focus and the message "Write your answer in the answer box first." sits right under it. Nothing is recorded.');

    await page.getByRole('button', { name: t.more }).click();
    await writeRounds(page, 1, 4, slip);
    await page.locator(`#${id}-answer`).fill('112');
    await handIn(page);
    await expect(page.locator(`#${id}-result`)).toBeFocused({ timeout: 30_000 });
    await shot(page, info, locale, '05a-slip', 'Hand-in 1: not yet (the first difference costs hint 1)', '"Hand-in 1: Not yet"; "0 of 1 point"; the two checks with icons and words; then the button "Show where my paper first differs — uses hint 1" with its cost ("you keep your XP but lose the +20 no-hint bonus"). No flag on the paper yet.');
    await page.getByRole('button', { name: t.diffUnlock }).click();
    await expect(page.locator(`#${id}-diff`)).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '05b-first-difference', 'After hint 1: where the paper first differs', 'Hints say "1 of 2 used" and show hint 1. The dashed card "Round 5, column “line 9 → sum”: your paper says 22." The round-5 sum box has a dashed border and a "First difference" flag.');

    await page.locator(`#${id}-diff`).getByRole('button', { name: t.watchToThere }).click();
    await expect(page.locator('dialog.trace-replay[open]')).toBeVisible();
    await shot(page, info, locale, '06-replay-24', 'Computer’s turn, paused at the first difference', 'Header "Step 24 · Round 5 · x = 4" (no total). Line 8 is running; boxes x 4, y 8 "was 7", sum 12; loop check "4<=10 is true: round 5 runs"; screen empty; the pause reason; the computer’s table shows "yours 22" with a flag in round 5.');
    await page.keyboard.press('Escape');

    await page.locator(cell(4, 2)).fill(grid[4][2]);
    await writeRounds(page, 5, rounds.rows.length - 1, (round, col) => grid[round][col]);
    await page.locator(`#${id}-answer`).fill(answer);
    await handIn(page);
    await expect(page.locator('.lesson-celebration')).toContainText('+60 XP', { timeout: 30_000 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await shot(page, info, locale, '09-pass', 'Hand-in 2: exactly right, +60 XP', 'Banner "+60 XP" (50 + 10 correct prediction; no +20 because hint 1 showed the first difference). Step bar moves to Explain. The result card says "Exactly right!" and "1 of 1 point".');

    await page.locator('.trace-explain .trace-btn[data-primary]').click();
    await page.keyboard.press('End');
    await expect(page.locator('dialog.trace-replay[open] .trace-screen')).toContainText('↵');
    await shot(page, info, locale, '10-replay-end', 'The full replay, to the end', 'Header "Step 60 of 60". The screen shows the printed output with ↵. The sentence says the program ends and what the screen shows. Line 14 getch() waits and prints nothing.');
    await page.keyboard.press('Escape');

    await page.locator(`#${id}-note`).fill(locale === 'en' ? 'Line 10 changes y after sum used it.' : 'บรรทัด 10 เปลี่ยน y หลังจาก sum ใช้ไปแล้ว');
    await page.locator('.trace-explain').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '11-explain', 'Explain and the notebook', 'Explain: "Watch the computer trace it", "Your paper vs the computer: 11 of 11 rounds match", four exam habits filled from the trace (e.g. "runs 11 rounds: x = 0 … 10"), Keep this idea (did / found / big idea / try at home "x<=4"), Practise again; then "A thought worth keeping".', true);

    await page.goto(`/learn/courses?unit=${unit}`);
    await expect(page.locator('.lesson-tile[data-state=mastered]')).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '12-map-mastered', 'Course map after the pass', 'The POSN card is now Mastered.', true);
  });

  test(`${locale} POSN written test: hints, quiz, Show one answer`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const t = traceCopy[locale]; const learner = await learnerWithPosn(166 + devices.indexOf(info.project.name) * 2 + (locale === 'en' ? 0 : 1), true);
    await signIn(page, learner.username, locale);
    await page.goto(`/learn/lesson/${posnLesson}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: fill(t.revealHint, { n: 1 }) }).click();
    await page.getByRole('button', { name: fill(t.watchRound, { round: 2 }) }).click();
    const dialog = page.locator('dialog.trace-replay[open]');
    await dialog.getByRole('button', { name: t.next }).click();
    await expect(dialog.locator('.trace-quiz')).toBeVisible();
    await shot(page, info, locale, '07-hint1-quiz', 'Hint 1, then the quiz stop in the replay', '"Your turn": "y is 1 right now. Line 8 runs: y = x*2, and x is 1. What will y be?" with an answer box, Check and Show me. Next, Play and Next round are paused until it is answered.');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: fill(t.revealHint, { n: 2 }) }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await expect(page.locator('dialog.trace-confirm[open]')).toBeVisible();
    await shot(page, info, locale, '08a-confirm', 'Show one answer asks first', 'A dialog: "Open the worked answer? You still write and hand in your own answer, but the no-hint bonus is gone for this lesson and passing it now earns half its practice points." with "Open it" / "Not now".');
    await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await page.locator('.trace-worked').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '08b-worked', 'The worked answer, filled from the compiled run', 'Worked answer "… 0 + 2 + 4 + … + 20 = 110 …", then the computer’s full table (11 rounds) and "Watch the computer trace it". The learner still hands in their own answer.');
  });
}

test.describe('wide screen (1920 x 1080)', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  for (const locale of ['en', 'th'] as const) {
    test(`${locale} 1920: the whole task in one screen`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'one wide pass, on the desktop project');
      test.setTimeout(180_000);
      const t = traceCopy[locale]; const learner = await learnerWithPosn(176 + (locale === 'en' ? 0 : 1), true);
      await signIn(page, learner.username, locale);
      await page.goto(`/learn/lesson/${posnLesson}`);
      await expect(page.locator('.trace-player[data-wide]')).toBeVisible({ timeout: 30_000 });
      await shot(page, info, locale, 'W1-open-1920', 'Wide screen: everything in one screen', 'At 1920 x 1080 nothing is below the fold: step bar, question, the printed code, the working space and the side panel (Predict, answer box, Hand in, hints). The player uses the width (up to 1760 px) instead of a narrow centre column.');
      await page.getByRole('button', { name: t.more }).click();
      await writeRounds(page, 1, 4, slip);
      await page.locator(`#${id}-answer`).fill('112');
      await handIn(page);
      await expect(page.locator(`#${id}-result`)).toBeFocused({ timeout: 30_000 });
      await shot(page, info, locale, 'W2-handed-in-1920', 'Wide: the result right under Hand in', 'Predict has shrunk to one line; the result card sits under Hand in in the side panel, next to the paper, with "Show where my paper first differs — uses hint 1".');
      await page.getByRole('button', { name: t.diffUnlock }).click();
      await expect(page.locator(`#${id}-diff`)).toBeVisible();
      await shot(page, info, locale, 'W3-first-difference-1920', 'Wide: the first difference beside the paper', 'The flagged round-5 sum box (table, middle) and the difference card (side panel) are on screen together.');
      await page.locator(`#${id}-diff`).getByRole('button', { name: t.watchToThere }).click();
      await expect(page.locator('dialog.trace-replay[open] .trace-replay-table')).toBeVisible();
      await shot(page, info, locale, 'W4-replay-1920', 'Wide replay: three columns', 'The replay dialog is wider: code | memory boxes, loop check, screen and sentence | the computer’s table (open, with "yours 22" flagged). Controls stay at the bottom.');
    });
  }
});

test('dark mode: contrast of the sheet, the result and the replay', async ({ page }, info) => {
  test.setTimeout(180_000);
  const t = traceCopy.en; const learner = await learnerWithPosn(172 + devices.indexOf(info.project.name), true, true);
  await signIn(page, learner.username, 'en');
  await page.goto(`/learn/lesson/${posnLesson}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: t.more }).click();
  await writeRounds(page, 1, 4, slip);
  await page.locator(`#${id}-answer`).fill('112');
  await handIn(page);
  await page.getByRole('button', { name: t.diffUnlock }).click();
  await expect(page.locator(`#${id}-diff`)).toBeVisible({ timeout: 30_000 });
  await shot(page, info, 'en-dark', '13a-dark-sheet', 'Dark mode: the sheet and the result', 'All text readable (4.5:1): the code, table, placeholders, flag, result card, hints. Borders visible. Colours come from the theme only.', true);
  await page.locator(`#${id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  await expect(page.locator('dialog.trace-replay[open]')).toBeVisible();
  await shot(page, info, 'en-dark', '13b-dark-replay', 'Dark mode: the replay', 'Boxes, loop check, the fixed dark screen, narration and controls all readable; focus ring visible on the Close button.');
});

test('teacher: the Classes view of Demo Other Class (GPT area, screenshot only)', async ({ page }, info) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.teacher.other@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/classes');
  await page.waitForLoadState('networkidle');
  await capture(page, info, { id: '14-teacher-classes', title: 'Teacher → Classes (Demo Other Class)', check: 'Screenshot only (GPT’s page, unchanged): the class lists the course "POSN code tracing" with its lesson, locked. The teacher opens it here for the class.', fullPage: true });
});

// POSN batch 1 (29 Sep 2026): one PC 1440 screen (English, both hints and the worked answer open, so the compiled
// output, the working-space columns and the computer's table are all visible) and one phone 390 screen (Thai, first
// open) per new lesson. Synthetic learners only, each with just that lesson pinned and open.
const batchChecks: Record<string, string> = {
  'posn-2560-q2': 'Code as printed (13 lines, conio.h/getch kept). Columns ch1 (tagged "a letter") | x | line 9 → y. Worked answer "… 2 + 2 + … + 2 = 52 …", exit character "[" named, the computer’s table has 26 rounds A…Z.',
  'posn-2564-q2': 'Code as printed (printf/return 2 spaces in, as on the paper). Four columns y | line 9 → i | line 10 → n | line 11 → sum (boxes stay 44 px wide on a phone). Worked answer "2 + 5 + 10 + 0 + … = 87" and SUM = 87; 21 rounds. Text keyboard for the answer ("SUM = …").',
  'posn-2566m-q7': 'UNOFFICIAL paper: sheet label says "unofficial English translation …", Thai prompt says it is a translation. Rows are "Row n" (each time line 6 is true), not "Round n"; x column has no faint formula. Worked answer "0 + 15 + … + 90 = 315", output SUM = 315.',
  'posn-2563-q2': 'Nested loops; ch1 columns tagged "a letter". Worked answer says "the 6 rows shown below" and the output block shows the six rows exactly (A B C D E F / H I J K L M / …).',
  'posn-2566m-q6': 'UNOFFICIAL paper. Code keeps the misleading indentation of lines 13-15 exactly as printed. Columns x | line 13 → m | line 14 → A | line 15 → B. The worked answer keeps the TWO spaces in "13  80".',
  'posn-2563-q3': 'Spaces count here: the marking note says spaces at the start of a line count. The output block shows each space as · (a staircase: 1, 3, 6, 10, 15, 21 leading dots). Four columns as in 2563 Q2.',
};
// Batch 1's six lessons by id (batch 2 follows below), so the screen keys B01-B06 and the fixture slots never move.
['posn-2560-q2', 'posn-2564-q2', 'posn-2566m-q7', 'posn-2566m-q6', 'posn-2563-q2', 'posn-2563-q3'].map(id => traceLessons.find(item => item.id === id)!).forEach((item, n) => {
  test(`batch 1 · ${item.id}`, async ({ page }, info) => {
    test.skip(info.project.name === 'tablet', 'one PC 1440 and one phone 390 screen per lesson');
    test.setTimeout(150_000);
    const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en'; const t = traceCopy[locale];
    const { lesson: lessonId } = posnSeeded(item.id);
    const learner = freshLearner(200 + n * 2 + (phone ? 1 : 0)); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
    await signIn(page, learner.username, locale);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    const key = `B${String(n + 1).padStart(2, '0')}-${item.id}`;
    if (phone) {
      await capture(page, info, { id: key, title: `${item.title.th} (ไทย, first open)`, check: `Phone 390, Thai. Nothing wider than the screen; code scrolls inside its box. ${batchChecks[item.id]}` });
      return;
    }
    for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await capture(page, info, { id: key, title: `${item.title.en} (English, hints and worked answer open)`, check: `PC 1440. ${batchChecks[item.id]}` });
  });
});

// POSN batch 2 (29 Sep 2026): the same two screens per new lesson (PC 1440 English with both hints and the worked
// answer open; phone 390 Thai at first open), keys C01-C06, with what each new player extension should look like.
const batch2Checks: Record<string, string> = {
  'posn-2560-q3': 'E3 event rows: the working space and the computer’s table say "Row n" and "when line 8 is true" (not "Round n"); 9 rows x = 0 … 56. Worked answer "0 + 7 + … + 56 = 252", output 252. x column has no faint formula.',
  'posn-2560-q9': 'E2 + E3: one row per pass where line 11 OR line 13 is true (26 rows; x = 60 is one row with both letters). ch1 and ch2 columns tagged "may be blank" / "a letter"; the help says a blank or - is fine where a line did not run; the computer’s table shows — in those cells (row 1: ch2 —). Answer "T  R" with TWO spaces, text keyboard.',
  'posn-2562-q2': 'E3 event rows (line 8). Two sum columns told apart by line (line 10 → sum, line 11 → sum); the help names all three columns. Worked answer lists 0, 14, 42, … 504 and says each x is added twice. Code keeps the paper’s own indents (5 / 8 / 11).',
  'posn-2567m-q1': 'E5: the code is numbered 8-17 as printed (line 9 empty), UNOFFICIAL practice paper label in the sheet line and the source. Two example rows (x = -1, 0). Worked answer pairs the ends (51 pairs × 99) to Sum = 5049. The computer’s table under the worked answer is folded: rounds 1-5, a “Show all 102 rows” button, rounds 100-102.',
  'posn-2567m-q7': 'E5: code numbered 8-21 as printed ("for (" on line 12, "for(" on line 13). Columns x | m (start) | line 16 → m | line 17 → sum: m carries over, 5 only in round 1. Worked answer lists the ten sums to sum = 807.',
  'posn-2564-q6': 'E3 + E8: rows are the passes where line 5 is true (33 rows); columns x | line 7 x++; → x | line 8 → sum. Worked answer "4 + 6 + 10 + … + 100 = 1709" and "after x = 5 the next check is 7, not 6". Code indents 2 / 5 / 8 as printed.',
};
Object.keys(batch2Checks).map(id => traceLessons.find(item => item.id === id)!).forEach((item, n) => {
  test(`batch 2 · ${item.id}`, async ({ page }, info) => {
    test.skip(info.project.name === 'tablet', 'one PC 1440 and one phone 390 screen per lesson');
    test.setTimeout(150_000);
    const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en'; const t = traceCopy[locale];
    const { lesson: lessonId } = posnSeeded(item.id);
    const learner = freshLearner(270 + n * 2 + (phone ? 1 : 0)); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
    await signIn(page, learner.username, locale);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    const key = `C${String(n + 1).padStart(2, '0')}-${item.id}`;
    if (phone) {
      await capture(page, info, { id: key, title: `${item.title.th} (ไทย, first open)`, check: `Phone 390, Thai. Nothing wider than the screen; code scrolls inside its box; every box at least 44 px. ${batch2Checks[item.id]}` });
      return;
    }
    for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await capture(page, info, { id: key, title: `${item.title.en} (English, hints and worked answer open)`, check: `PC 1440. ${batch2Checks[item.id]}` });
  });
});

// POSN batch 3a (29 Sep 2026): the same two screens per new lesson (PC 1440 English with both hints and the worked
// answer open; phone 390 Thai at first open), keys D01-D03. Then the E7 "Finish this loop" button in the 2565 Q2 replay
// (D04 before, D05 after the jump) and the 2564 Q1 recap on a 101-round loop (D06). Fixture slots 302-311
// (posn-batch3.spec.ts uses 290-300).
const batch3Checks: Record<string, string> = {
  'posn-2564-q1': 'Code as printed: for(int i = 0; i <= 12;i++) on line 8, printf and return 2 spaces in (as Q2). Columns y | line 10 → x | line 11 → sum; the x column has no faint formula. The working-space help says the loop has too many rounds to write them all (fill in the first few, spot the pattern); "room for 12 rounds". Worked answer "5 × 101 = 505" and SUM = 505, never 500 or 404. The computer’s table under it is folded: rounds 1-5, "Show all 101 rows", rounds 99-101.',
  'posn-2565-q1': 'The 2565 practice paper (English original): the sheet line and the source say so, and the Thai prompt says it is our translation. Code keeps the paper’s blank line 2 and its indents (2 / 5 / 9 / 13). Columns x | sum2 (start) | line 14 → sum3. Worked answer: only the last round (x = 22) sets sum3; output sum2 = 24 / sum3 = 45 shown as printed. 21 rounds, not folded.',
  'posn-2565-q2': 'Same paper as Q1. Columns x | sum2 (start) | line 15 → ch1 (tagged "a letter", no faint formula) | line 17 → sum3. Worked answer: y counts down, so the last ch1 is from y = 1; output sum2 = 24 / sum3 = 67 / Char = X shown as printed. 21 rounds, not folded.',
};
Object.keys(batch3Checks).map(id => traceLessons.find(item => item.id === id)!).forEach((item, n) => {
  test(`batch 3a · ${item.id}`, async ({ page }, info) => {
    test.skip(info.project.name === 'tablet', 'one PC 1440 and one phone 390 screen per lesson');
    test.setTimeout(150_000);
    const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en'; const t = traceCopy[locale];
    const { lesson: lessonId } = posnSeeded(item.id);
    const learner = freshLearner(302 + n * 2 + (phone ? 1 : 0)); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
    await signIn(page, learner.username, locale);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    const key = `D${String(n + 1).padStart(2, '0')}-${item.id}`;
    if (phone) {
      await capture(page, info, { id: key, title: `${item.title.th} (ไทย, first open)`, check: `Phone 390, Thai. Nothing wider than the screen; code scrolls inside its box; every box at least 44 px. ${batch3Checks[item.id]}` });
      return;
    }
    for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await capture(page, info, { id: key, title: `${item.title.en} (English, hints and worked answer open)`, check: `PC 1440. ${batch3Checks[item.id]}` });
  });
});

const lessonById = (lessonId: string) => traceLessons.find(item => item.id === lessonId)!;
const traceFile = (lessonId: string) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lessonId}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;

// E7: 2565 Q2 after Show one answer, round 21 (x = 22, 44 passes of the inner loop). D04 inside the inner loop, D05 after
// "Finish this loop (line 9)": the step just after the y > 0 FALSE check.
test('batch 3a · Finish this loop in the 2565 Q2 replay', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'PC 1440 English and phone 390 Thai');
  test.setTimeout(180_000);
  const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en';
  const q2 = lessonById('posn-2565-q2'); const q2trace = traceFile(q2.id); const t = copyFor(locale, q2);
  const q2rounds = deriveRounds(q2trace, q2.table, lessonLines(q2));
  const first = q2trace.steps.findIndex((step, i) => i > q2rounds.rows[20].start && step.kind === 'cond' && step.line === 9 && step.cond);
  const { lesson: lessonId } = posnSeeded(q2.id);
  const learner = freshLearner(phone ? 309 : 308); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
  runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
  await signIn(page, learner.username, locale);
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  const dialog = page.locator('dialog.trace-replay[open]'); const finish = dialog.locator('.trace-loop-end');
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  const at = async () => Number(await dialog.locator('.trace-slider').inputValue());
  await next.focus();
  for (let round = 0; round < 21; round++) await page.keyboard.press('PageDown');
  while (await at() < first + 1) await next.click();
  // No scrolling before the shots: they show the dialog as the learner has it after stepping and after the jump. On the
  // phone the dock (check + button) must be whole on screen in both, as the text says.
  const docked = async () => { if (phone) for (const part of [dialog.locator('.trace-lamp'), finish]) await expect(part).toBeInViewport({ ratio: 1 }); };
  await docked();
  const label = fill(t.finishLoop, { line: 9 });
  await capture(page, info, { id: 'D04-finish-loop', title: `2565 Q2 replay: "${label}" (${phone ? 'ไทย' : 'English'})`, fullPage: false,
    check: `Round 21 (x = 22) has just started its inner loop: the loop check says 44 > 0 is true (pass 1 of this loop). Under the check sits the button "${label}" with a loop icon: same size and look as the other replay buttons (44 px), and it is NOT in the control bar (still 6 buttons + slider). Phone (the view as it lands, no scroll): the loop check and the button share one dock, a card that sticks to the bottom of the replay just above the control bar, so both are on screen while the code and the boxes scroll under it: the check on top in smaller text, the button full width below it. New since batch 2: the same button also shows (and works) in the replays of 2563 Q2, 2563 Q3 and 2567m Q7, which have a loop inside the table's loop. 2566m Q7 has no button: its only loop holds the rows, so Next row / End already do that job.` });
  await finish.click();
  await expect(dialog.locator('.trace-lamp')).toHaveAttribute('data-state', 'false');
  await docked();
  await capture(page, info, { id: 'D05-finish-loop-landed', title: `2565 Q2 replay after "${label}" (${phone ? 'ไทย' : 'English'})`, fullPage: false,
    check: `One press skipped the 44 passes: the step is just after the y > 0 FALSE check ("0 > 0 is false: this loop ends" in the loop check and the sentence), line 9 is marked, sum1 is 67 and ch1 is X in the boxes. The button is now greyed (disabled): no inner loop is running until the next round. Phone: the dock at the bottom shows "0 > 0 is false: this loop ends" above the greyed button, both whole; the button never covers the check. Keyboard: Shift+Right arrow does the same (aria-keyshortcuts).` });
});

// 2564 Q1: 101 rounds on a sheet with room for 12. A full sheet and the right answer; Explain compares only the rounds
// the sheet holds and says how many the loop ran.
test('batch 3a · 2564 Q1 recap: the first 12 rounds of 101', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'PC 1440 English and phone 390 Thai');
  test.setTimeout(180_000);
  const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en';
  const q1 = lessonById('posn-2564-q1'); const q1trace = traceFile(q1.id); const t = copyFor(locale, q1);
  const q1rounds = deriveRounds(q1trace, q1.table, lessonLines(q1));
  const q1grid = q1rounds.rows.map(round => q1.table.columns.map(column => round.cells[column.id].value));
  const { lesson: lessonId } = posnSeeded(q1.id);
  const learner = freshLearner(phone ? 311 : 310); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
  runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
  await signIn(page, learner.username, locale);
  await page.goto(`/learn/lesson/${lessonId}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: t.pass }).click();
  for (let round = q1.table.example; round < q1.table.maxRows; round++) {
    while (await page.locator(`#${q1.id}-r${round}-c0`).count() === 0) await page.locator(`#${q1.id}-add`).click();
    for (let col = 0; col < q1.table.columns.length; col++) await page.locator(`#${q1.id}-r${round}-c${col}`).fill(q1grid[round][col]);
  }
  await page.locator(`#${q1.id}-answer`).fill(lines(q1trace.stdout, q1.spacing).join('\n'));
  await handIn(page);
  await expect(page.locator('.lesson-celebration')).toContainText('+80 XP', { timeout: 30_000 });
  const recap = fill(t.paperVsComputerPart, { same: q1.table.maxRows, rows: q1.table.maxRows, total: q1rounds.rows.length });
  await expect(page.locator('.trace-explain')).toContainText(recap);
  await page.locator('.trace-explain').scrollIntoViewIfNeeded();
  await capture(page, info, { id: 'D06-2564-q1-recap', title: `2564 Q1: Explain after a pass with a full sheet (${phone ? 'ไทย' : 'English'})`, fullPage: false,
    check: `"${recap}" The sheet holds 12 rounds, so Explain compares those 12 (never "12 of 101") and says the loop ran 101 rounds. +80 XP (no hint, right prediction). The habits say "runs 101 rounds: y = 0 … 100".` });
});

// POSN batch 3b (29 Sep 2026, E13 nested loops), keys E01-E04: per new lesson a phone 390 screen (Thai, first open: no
// hint, no worked answer) and a PC 1440 screen (English, both hints and the worked answer open), then E01-E04 "-table":
// the worked answer's computer's table on the PC. The index shows ONE check text per key (the first shot's), so the
// E01-E04 text describes both devices. Then the band headers in the 2566m Q5 replay (E05), 2560 Q4's exit column as the
// first difference (E06) and the 2566m Q5 recap on a 30-round loop (E07). Fixture slots 330-343 (posn-batch3b.spec.ts
// uses 312-329).
const en3b = traceCopy.en; const th3b = traceCopy.th;
const exitName = (id: string) => { const item = lessonById(id); return columnName(copyFor('en', item), item.table.columns.find(column => column.at === 'exit')!); };
// 2565 Q9's event rows: "Row n", "when line 6 is true" (the lesson's own row wording).
const q9en = copyFor('en', lessonById('posn-2565-q9')); const q9th = copyFor('th', lessonById('posn-2565-q9'));
/** pc: the PC shot (sheet + worked answer); phone: what first open shows; table: the worked answer's computer's table on the PC (whole: all of it fits the panel). */
const batch3bChecks: Record<string, { pc: string; phone: string; table: string; whole: boolean }> = {
  'posn-2560-q4': {
    pc: `Code (left): 24 lines numbered 1-24 as printed, 4-space indents by structure (the paper prints lines 18-20 one level deeper; here they sit inside the braces of the if on line 16). Working space (middle): y | the exit column "x<=20", "${en3b.exitFalse} → sum", "${en3b.loopEnds}" | line 18 → sum (${en3b.sparseCell}) | line 19 → ch (${en3b.letterCell}, ${en3b.sparseCell}), with the code of lines 18 and 19 in their headers only if the working space is at least 560 px wide; example round 1: 0, 189, 7, H. Side panel: the worked answer lists sum when the loop on line 10 ends (189, 231, 476, … 1099) and says only y = 0, 3, 6 and 9 print; the output block under it shows H / A / A / H, one per line.`,
    phone: `The exit column keeps its check "x<=20" above "${th3b.exitFalse} → sum" and "${th3b.loopEnds}"; the columns of lines 18 and 19 show no code on the phone and say "${th3b.sparseCell}" (ch also "${th3b.letterCell}"); example round 1: 0, 189, 7, H; the code keeps its 24 lines, numbered 1-24.`,
    table: `The column is named “${exitName('posn-2560-q4')}” and holds the ten exit values 189, 231, 476, 728, 287, 595, 910, 350, 721, 1099; lines 18 and 19 show — where they did not run (y = 1, 2, 4, 5, 7, 8). The whole table (10 rounds) and “${en3b.watchComputer}” under it are on screen.`,
    whole: true,
  },
  'posn-2562-q8': {
    pc: `Code (left): 15 lines numbered 1-15 with the paper’s own indents (5 / 8 / 12 / 15 spaces, like Q2). Working space (middle): y (faint y + 3 in round 2) | the exit column "x>0", "${en3b.exitFalse} → A", "${en3b.loopEnds}"; example round 1: 0, 8. Side panel: the worked answer: 17 rounds, y = 0, 3, 6, …, 48; A after each round 8, 8, 16, 16, … 72; 9 rounds where y%6 is 0, each adding 8: 9 × 8 = 72; printf prints a space before the number and no new line.`,
    phone: `The code keeps the paper’s own indents (5 / 8 / 12 / 15). The exit column keeps "x>0" above "${th3b.exitFalse} → A" and "${th3b.loopEnds}"; example round 1: 0, 8; round 2’s y box shows the faint y + 3.`,
    table: `The column is named “${exitName('posn-2562-q8')}”: 17 rounds, A = 8, 8, 16, 16, … 64, 64, 72 (a round where y%6 is 3 adds nothing). The whole table and “${en3b.watchComputer}” under it are on screen.`,
    whole: true,
  },
  'posn-2565-q9': {
    pc: `The 2565 paper (English original; the sheet line and the source say so). Code (left): 10 lines numbered 1-10. Working space (middle): rows are "${fill(q9en.round, { n: 'n' })}", one each time line 6 is true: x and y ("${q9en.roundStart}") | line 7 → sum (faint sum + x + y in row 2); example row 1: 0, 82, 82. Side panel: the worked answer: x = 0, 3, …, 18 (x = 0 counts), y = 82, 41 and 0 (y > -1 lets 0 in), 7 × 123 = 861 and 3 × 63 = 189, sum = 861 + 189 = 1050, printed as Sum = 1050.`,
    phone: `Rows are "${fill(q9th.round, { n: 'n' })}"; x and y say "${q9th.roundStart}"; example row 1: 0, 82, 82; the Thai prompt says the question is our translation of the English paper.`,
    table: 'The table groups its rows by the x loop: a tinted header row "x = 0" (dark text, a 2 px line above, spanning the row) with rows 1-3, then "x = 3" with rows 4-6, and so on; the passes x = 1, 2, 4, 5, … hold no row and get no header, and the row numbers keep counting across groups. The first groups are on screen; the rest scrolls inside the panel.',
    whole: false,
  },
  'posn-2566m-q5': {
    pc: `UNOFFICIAL midterm translation (the sheet line says so). Code (left): numbered 1-18 as printed, blank line 6, indents 2 / 5 / 9; line 12 (49 characters, the longest printed line so far) is shown whole. Working space (middle): y | x (faint x++ in round 2) | line 12 → ch_print (${en3b.letterCell}; the header leaves out line 12’s code while the working space is under 560 px wide); the help says there are too many letters to write them all: fill in the first few rounds and spot the pattern; example round 1: 1, 1, A. Side panel: the worked answer: 5 × 6 = 30 rounds, round 12 (y = 2, x = 6) wraps to A; the output block under it shows the five lines with the two spaces between letters kept.`,
    phone: `The sheet line says it is an unofficial translation, and the Thai prompt that it is translated from the English paper. The code (numbered 1-18, blank line 6) scrolls sideways inside its box, line 12 too. Columns y | x (faint x++) | "${columnName(th3b, lessonById('posn-2566m-q5').table.columns[2])}" (no code on the phone, "${th3b.letterCell}"); example round 1: 1, 1, A; the help says to fill in the first few rounds and spot the pattern.`,
    table: 'The table groups the 30 rounds by the outer loop: a tinted header row "y = 1" (dark text, a 2 px line above, spanning the row) with rounds 1-6, then "y = 2" with rounds 7-12, and so on; round numbers keep counting across groups. The first groups are on screen; the rest scrolls inside the panel (E05 shows all five in the replay).',
    whole: false,
  },
};
/**
 * PC 1440 (wide layout): the side panel is sticky, one screen tall at most, with its own scroll, so a full-page shot
 * shows only its top. This scrolls the page until the sheet's columns start at the top of the screen, then the panel
 * until `selector` starts at its top edge, and checks that it is on screen.
 */
async function panelTo(page: Page, selector: string) {
  const target = page.locator(selector).first();
  await target.evaluate(element => {
    const panel = element.closest<HTMLElement>('.trace-panel')!; const work = panel.parentElement!.querySelector<HTMLElement>('.trace-work')!;
    window.scrollTo({ top: work.getBoundingClientRect().top + window.scrollY - 16, behavior: 'instant' });
    panel.scrollTop += element.getBoundingClientRect().top - panel.getBoundingClientRect().top - 8;
  });
  await expect(target).toBeInViewport();
}
Object.keys(batch3bChecks).map(id => traceLessons.find(item => item.id === id)!).forEach((item, n) => {
  test(`batch 3b · ${item.id}`, async ({ page }, info) => {
    test.skip(info.project.name === 'tablet', 'one PC 1440 and one phone 390 screen per lesson');
    test.setTimeout(150_000);
    const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en'; const t = copyFor(locale, item);
    const checks = batch3bChecks[item.id];
    const { lesson: lessonId } = posnSeeded(item.id);
    const learner = freshLearner(330 + n * 2 + (phone ? 1 : 0)); cleanups.push(learner.remove); pinPosn(learner.classId, lessonId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${lessonId}';`);
    await signIn(page, learner.username, locale);
    await page.goto(`/learn/lesson/${lessonId}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    const key = `E${String(n + 1).padStart(2, '0')}-${item.id}`;
    const title = `${item.title.en}: PC with the worked answer (English), phone at first open (ไทย)`;
    const check = `PC 1440, English, both hints and the worked answer open; the page is scrolled so the sheet’s columns start at the top, and the side panel so the worked answer starts at its top. ${checks.pc} Phone 390, Thai, first open (no hint, no worked answer; the screens top to bottom): nothing wider than the screen, every box at least 44 px. ${checks.phone}`;
    if (phone) {
      await capture(page, info, { id: key, title, check });
      return;
    }
    for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
    // Show one answer focuses the worked answer's heading (one frame later); wait for it, so its scroll comes first.
    await expect(page.locator('.trace-worked > h4')).toBeFocused();
    // The worked answer at the top of the side panel: its heading, text and (with more than one printed line) the
    // output block are whole on screen, next to the code and the working space.
    await panelTo(page, '.trace-worked');
    for (const part of ['.trace-worked > h4', '.trace-worked > p', '.trace-worked .trace-output']) {
      if (await page.locator(part).count()) await expect(page.locator(part)).toBeInViewport({ ratio: 1 });
    }
    await capture(page, info, { id: key, title, check, fullPage: false });
    // Then its computer's table, scrolled to the top of the panel: the header row and the first two groups (or the whole table).
    const worked = page.locator('.trace-worked .trace-ctable');
    await panelTo(page, '.trace-worked .trace-ctable');
    await expect(worked.locator('thead')).toBeInViewport({ ratio: 1 });
    if (checks.whole) for (const part of [worked, page.locator('.trace-worked > .trace-btn')]) await expect(part).toBeInViewport({ ratio: 1 });
    else for (const b of [0, 1]) await expect(worked.locator('th[scope="rowgroup"]').nth(b)).toBeInViewport({ ratio: 1 });
    await capture(page, info, { id: `${key}-table`, title: `${item.title.en}: the worked answer’s computer’s table (English, PC)`, fullPage: false,
      check: `PC 1440, English: the side panel scrolled on to the computer’s table under the worked answer (the only scroll since the shot above). ${checks.table}` });
  });
});

/** Opens a fresh learner's copy of one lesson (pinned and open) and returns its replay helpers. */
async function openLesson(page: Page, lessonId: string, slot: number, locale: Locale) {
  const { lesson: seeded } = posnSeeded(lessonId);
  const learner = freshLearner(slot); cleanups.push(learner.remove); pinPosn(learner.classId, seeded);
  runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${seeded}';`);
  await signIn(page, learner.username, locale);
  await page.goto(`/learn/lesson/${seeded}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
}

// E13 bands: 2566m Q5 after Show one answer, the replay played to its end (End). PC: the table in the replay's right
// column; phone: the learner opens "The computer's table" under the boxes (the tap scrolls the replay to it).
test('batch 3b · band headers in the 2566m Q5 replay', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'PC 1440 English and phone 390 Thai');
  test.setTimeout(180_000);
  const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en';
  const q5 = lessonById('posn-2566m-q5'); const t = copyFor(locale, q5);
  await openLesson(page, q5.id, phone ? 339 : 338, locale);
  for (const level of [1, 2]) await page.getByRole('button', { name: fill(t.revealHint, { n: level }) }).click();
  await page.getByRole('button', { name: t.showAnswer }).click();
  await page.locator('dialog.trace-confirm[open]').getByRole('button', { name: t.confirmYes }).click();
  await page.locator('.trace-worked').getByRole('button', { name: t.watchComputer }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await dialog.getByRole('button', { name: t.next, exact: true }).focus();
  await page.keyboard.press('End');
  if (phone) await dialog.locator('details.trace-computer summary').click();
  await expect(dialog.locator('.trace-ctable th[scope="rowgroup"]')).toHaveCount(5);
  // One check text per key in the index, so it describes both devices.
  await capture(page, info, { id: 'E05-2566m-q5-bands', title: '2566m Q5 replay at its end: the computer’s table in bands (English PC, ไทย phone)', fullPage: false,
    check: `PC 1440, English: the table sits in the replay’s right column, as it lands after End. Phone 390, Thai: the learner has tapped “${th3b.computerTable}” under the boxes, which scrolled the replay down to it (the only scroll before this shot). The rows are grouped by the outer loop: a tinted header row "y = 1" (dark text, a 2 px line above, spanning the whole row), then rounds 1-6, "y = 2" with rounds 7-12, and so on (the rest scrolls). Round numbers keep counting across groups. The header adds no width: nothing is cut or scrolls sideways. The learner’s own working space never shows these groups (how many rows each y has is part of the question).` });
});

// E13 exit column: 2560 Q4 with round 2's "sum when x<=20 is false" written one too small. After Hand in and hint 1
// ("See where your paper first differs"), "Watch to there" opens the replay at the cell's pause: just before the step
// that writes that sum (pauseAt, line 12 in round 2), a few steps before line 10's FALSE check shows it in the table.
test('batch 3b · 2560 Q4 exit column as the first difference', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'PC 1440 English and phone 390 Thai');
  test.setTimeout(180_000);
  const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en';
  const q4 = lessonById('posn-2560-q4'); const q4trace = traceFile(q4.id); const t = copyFor(locale, q4); const en = copyFor('en', q4);
  const q4rounds = deriveRounds(q4trace, q4.table, lessonLines(q4)); const memory = states(q4trace);
  const cell = q4rounds.rows[1].cells.sum; const pause = cell.pauseAt!;
  const right = cell.value; const wrong = String(Number(right) - 1);
  // From the player's own functions: the value sum holds at the pause, the line of the step that writes the exit value,
  // and the loop check shown there.
  const before = show(memory[pause - 1].sum); const writes = q4trace.steps[pause].line;
  const lampNow = checkLamp(q4, q4trace, q4rounds, pause, 'en', memory)!;
  await openLesson(page, q4.id, phone ? 341 : 340, locale);
  for (const [c, value] of [q4rounds.rows[1].cells.y.value, wrong, '', ''].entries()) await page.locator(`#${q4.id}-r1-c${c}`).fill(value);
  await page.getByRole('button', { name: t.more }).click();
  await page.locator(`#${q4.id}-answer`).fill(lines(q4trace.stdout, q4.spacing)[0]);
  await handIn(page);
  await page.getByRole('button', { name: t.diffUnlock }).click();
  await page.locator(`#${q4.id}-diff`).getByRole('button', { name: t.watchToThere }).click();
  const dialog = page.locator('dialog.trace-replay[open]');
  await expect(dialog).toBeVisible();
  // As the text says: the replay stands at the pause, and the sum box still holds the value before line 12's write.
  await expect(dialog.locator('.trace-replay-status')).toContainText(`${fill(t.stepN, { n: pause })} ·`);
  await expect(dialog.locator('.trace-boxes > div').filter({ has: page.locator('dt', { hasText: /^sum$/ }) }).locator('dd')).toHaveText(before);
  if (phone) await dialog.locator('details.trace-computer summary').click();
  await expect(dialog.locator('.trace-ctable td[data-flag]')).toHaveCount(1);
  const column = columnName(en, q4.table.columns[1]);
  // One check text per key in the index, so it describes both devices (with the English words).
  await capture(page, info, { id: 'E06-2560-q4-exit-column', title: `2560 Q4: the paper replay stops before line ${writes} writes the exit sum (English PC, ไทย phone)`, fullPage: false,
    check: `PC 1440, English, as the replay lands. Phone 390, Thai: the learner has tapped “${th3b.computerTable}” under the boxes, which scrolled the replay down to it (the only scroll before this shot). The paper said ${wrong} for round 2 in the column “${column}” (the computer: ${right}), and the difference card said the replay stops just before line ${writes}. It stands at step ${pause}: line 10’s check has just come out true (“${lampNow.text}”, the loop’s last pass), and the sum box still shows ${before}; no box, sentence or loop check shows ${right} yet. In the computer’s table that column shows ${q4rounds.rows[0].cells.sum.value} for round 1; round 2’s cell is still empty and carries the flag with “${fill(en.yours, { mine: wrong })}” (first difference). On the PC the loop check and “${fill(en.finishLoop, { line: 10 })}” sit under the boxes. Stepping on, line ${writes} puts ${right} in the sum box first; the table’s cell fills only when line 10’s check comes out false, ${cell.revealAt + 1 - pause} steps from here.` });
});

// 2566m Q5: 30 rounds on a sheet with room for 12. A full sheet and the right answer; Explain compares only the rounds
// the sheet holds and says how many the loop on line 10 ran.
test('batch 3b · 2566m Q5 recap: the first 12 rounds of 30', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'PC 1440 English and phone 390 Thai');
  test.setTimeout(180_000);
  const phone = info.project.name === 'phone'; const locale = phone ? 'th' : 'en';
  const q5 = lessonById('posn-2566m-q5'); const q5trace = traceFile(q5.id); const t = copyFor(locale, q5);
  const q5rounds = deriveRounds(q5trace, q5.table, lessonLines(q5));
  const q5grid = q5rounds.rows.map(round => q5.table.columns.map(column => round.cells[column.id].value));
  await openLesson(page, q5.id, phone ? 343 : 342, locale);
  await page.getByRole('button', { name: t.pass }).click();
  for (let round = q5.table.example; round < q5.table.maxRows; round++) {
    while (await page.locator(`#${q5.id}-r${round}-c0`).count() === 0) await page.locator(`#${q5.id}-add`).click();
    for (let col = 0; col < q5.table.columns.length; col++) await page.locator(`#${q5.id}-r${round}-c${col}`).fill(q5grid[round][col]);
  }
  await page.locator(`#${q5.id}-answer`).fill(lines(q5trace.stdout, q5.spacing).join('\n'));
  await handIn(page);
  await expect(page.locator('.lesson-celebration')).toContainText('+80 XP', { timeout: 30_000 });
  const recap = fill(t.paperVsComputerPart, { same: q5.table.maxRows, rows: q5.table.maxRows, total: q5rounds.rows.length });
  await expect(page.locator('.trace-explain')).toContainText(recap);
  await page.locator('.trace-explain').scrollIntoViewIfNeeded();
  // The +80 XP banner is checked above, not shown: the shot starts at Explain. One check text per key (English words).
  const enRecap = fill(copyFor('en', q5).paperVsComputerPart, { same: q5.table.maxRows, rows: q5.table.maxRows, total: q5rounds.rows.length });
  await capture(page, info, { id: 'E07-2566m-q5-recap', title: '2566m Q5: Explain after a pass with a full sheet (English PC, ไทย phone)', fullPage: false,
    check: `Scrolled down to Explain after the pass (the only scroll before this shot). "${enRecap}" (in Thai on the phone). The sheet holds 12 rounds, so Explain compares those 12 (never "12 of 30") and names the loop on line 10, not the outer loop.` });
});
