import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { posn2562q3 as lesson } from '../../courses/posn/src/lessons/theory2562';
import { traceCopy } from '../../courses/posn/src/copy';
import type { TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN 2562 Q3 (Claude's claude/posn-p3-3d 4ca5b53, Relief's review): E21, three boxes that set
// variables (char ch = □; m = □; j = □;), marked by two rules (ch makes the first letter; j − m = 1) with the Owner's
// two decisions (07:08: j − m = 1 only, a wrap-around pair is "not yet" with a note; the replay hides ch, m and j until
// the answer is right or shown). PC 1440, tablet 834 and phone 390, in English and Thai. The local demo does not have
// this lesson yet, so the course map and its row come from fixtures/posn-p3-3d-student-reads.json: what a preview
// student reads after content.sql (420692a), P2's add-on (681cf0a), this add-on (4ca5b53) and a rerun of
// preview-learning.sql, made by Relief on a scratch database (row-level security as the student), progress empty.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-3d PW_PORT=<free port> pnpm review posn-p3-3d.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3d-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const nested = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000005')!;
const nestedRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === nested.id).sort((a, b) => a.sort_order - b.sort_order);
const row = (item: TraceLesson) => reads.get_my_course_map.find(entry => entry.slug === item.id)!;
const box = (k: number) => (k ? `#${lesson.id}-answer-${k}` : `#${lesson.id}-answer`);
/** What each picture's evidence is (REVIEW_DECK_STANDARD: every step names its evidence scope). */
const SCOPE = "the course map and this lesson's row are browser-mocked from the scratch-database fixture; sign-in is live, as a synthetic learner removed afterwards; every lesson write is answered in the browser, so nothing is stored.";
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  for (const item of reads.lessons) await page.route(`**/rest/v1/lessons?**id=eq.${item.id}**`, route => route.fulfill({ json: [item] }));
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
async function answer(page: Page, values: string[]) {
  for (const [k, value] of values.entries()) await page.locator(box(k)).fill(value);
}
/** A memory box's shown value in the replay (its dt is the variable's name). */
const boxValue = (page: Page, name: string) =>
  page.locator('dialog.trace-replay .trace-boxes > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${name}$`) }) }).locator('dd');
/** Steps the open replay forward until the narration starts with the given line. */
async function stepToLine(page: Page, t: (typeof traceCopy)[Locale], locale: Locale, line: number) {
  const dialog = page.locator('dialog.trace-replay');
  const narration = dialog.locator('.trace-narration');
  const start = locale === 'en' ? `Line ${line}:` : `บรรทัด ${line}:`;
  const next = dialog.getByRole('button', { name: t.next, exact: true });
  for (let k = 0; k < 40 && !((await narration.textContent()) ?? '').trim().startsWith(start); k++) {
    // The replay's gate ends the steps: fail at once rather than wait for a disabled button.
    if ((await next.getAttribute('aria-disabled')) === 'true') throw new Error(`the replay's gate ends before line ${line}`);
    await next.click();
  }
  await expect(narration).toContainText(start);
  return dialog;
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence scope: ${SCOPE}`, fullPage: false });
};

for (const locale of ['en', 'th'] as const) {
  const t = traceCopy[locale];
  test(`${locale} POSN 2562 Q3: three boxes that set variables (E21)`, async ({ page }, info) => {
    test.setTimeout(420_000);
    const made = freshLearner(110 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);
    expect(lesson.boxes?.map(item => item.var)).toEqual(['ch', 'm', 'j']);

    // 01. The Nested unit with 2562 Q3 in the ledger's order.
    await page.goto(`/learn/courses?unit=${nested.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(nestedRows.map(item => item.title[locale] || item.slug));
    const at = nestedRows.findIndex(item => item.slug === lesson.id);
    expect(at).toBeGreaterThanOrEqual(0);
    await tiles.nth(at).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '01-nested-unit', `Course map: Nested loops (${nestedRows.length} lessons)`,
      `Location: /learn/courses with "${nested.title[locale]}" picked. Inspect: tile ${at + 1}. Expected: "${row(lesson).title[locale]}" in the ledger's order (course lesson 21), between "${nestedRows[at - 1]?.title[locale]}" and "${nestedRows[at + 1]?.title[locale]}".`);

    // 02. The first screen: the output the program must print, under the prompt, and the code with its three boxes.
    await page.goto(`/learn/lesson/${row(lesson).id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(row(lesson).title[locale]);
    const goal = page.locator('.trace-goal');
    await expect(goal).toContainText(t.goalTitle);
    await expect(goal.locator('pre')).toContainText('Q R S T U V');
    await expect(page.locator('.trace-code .trace-box')).toHaveCount(3);
    await goal.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '02-first-screen', '2562 Q3: the output to print, and the code with three boxes',
      `Location: /learn/lesson/${row(lesson).id}. Inspect: the prompt, the output under it and the code. Expected: "${t.goalTitle}" with the triangle B / C D / … / Q R S T U V as printed, and the code with a box on each of lines 6, 7 and 8 (char ch = □, m = □, j = □).`);

    // 03. The three answer boxes, labelled like the paper's lines; the char's box starts a phone in capitals.
    const fields = page.locator('.trace-sets input');
    await expect(fields).toHaveCount(3);
    await expect(page.locator(box(0))).toHaveAttribute('autocapitalize', 'characters');
    for (let k = 0; k < 3; k++) await expect(page.locator(box(k))).toHaveAttribute('inputmode', 'text');
    await page.locator('.trace-sets').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-answer-boxes', '2562 Q3: one answer box per box in the code',
      `Location: the same lesson, the answer box. Inspect: the three fields. Expected: "${t.answerLabelBoxes}", "${t.answerHelpBoxes}", then one labelled field each for ch, m and j (text keyboard; the ch field starts in capitals on a phone).`);

    // 04-05. A replay before a pass: ch, m and j show as boxes with the note, and lines 7 and 14 never say a value.
    await page.locator('.trace-work').getByRole('button', { name: /\((free|ฟรี)\)/ }).click();
    let dialog = await stepToLine(page, t, locale, 7);
    for (const name of ['ch', 'm', 'j']) await expect(boxValue(page, name)).not.toContainText(/\d|'B'/);
    await expect(dialog.locator('.trace-replay-state')).toContainText(locale === 'en' ? 'until your answer is right or shown' : 'จนกว่าคำตอบจะถูก');
    await expect(dialog.locator('.trace-narration')).not.toContainText(/\b0\b/);
    await dialog.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-replay-line-7', '2562 Q3: the replay at line 7, values hidden',
      `Location: the free replay, stepped to line 7 (m = □). Inspect: the memory boxes, the note under them and the narration. Expected: ch, m and j drawn as boxes, the note "${t.hiddenNote.replace('{names}', 'ch, m, j')}" (or its Thai), and the narration saying m changes without its value.`);
    // Line 14 makes the next row's letter, so the free replay stops before it; hint 1's replay covers row 2.
    await dialog.getByRole('button', { name: t.close, exact: true }).click();
    await page.getByRole('button', { name: t.revealHint.replace('{n}', '1') }).click();
    await page.locator('.trace-hint .trace-btn').first().click();
    dialog = page.locator('dialog.trace-replay');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: t.start, exact: true }).click();
    dialog = await stepToLine(page, t, locale, 14);
    await expect(dialog.locator('.trace-narration')).not.toContainText(/'[A-Z]'/);
    await dialog.locator('.trace-say').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '05-replay-line-14', '2562 Q3: the replay at line 14, values hidden',
      `Location: "${t.revealHint.replace('{n}', '1')}", its replay from the start, stepped to line 14 (ch = ch+(j-m)). Inspect: the narration, the boxes and the screen. Expected: the narration says ch changes and that its value stays hidden like the boxes; ch, m and j stay boxes; the screen shows only what the question already gives (" B").`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 06. 'A' 0 1: the first letter is wrong, the step is right (two checks, marked one by one).
    await answer(page, ["'A'", '0', '1']);
    let result = await handIn(page, 1);
    const checks = result.locator('.trace-checks li');
    await expect(checks).toHaveCount(2);
    await expect(checks.nth(0)).not.toHaveAttribute('data-passed');
    await expect(checks.nth(1)).toHaveAttribute('data-passed');
    await shot(page, info, locale, '06-hand-in-a01', "2562 Q3: 'A' 0 1, marked rule by rule",
      `Location: the same lesson after answering 'A', 0 and 1 and "Hand in". Inspect: the result card. Expected: the three values echoed (ch = 'A', m = 0, j = 1), then "${t.checkBoxesFirst.replace('{var}', 'ch')}" not yet and "${t.checkBoxesStep.replace('{a}', 'j').replace('{b}', 'm')}" right; 0 of the points.`);

    // 07. 'B' 0 257: a step that only wraps around (j − m = 257 ≡ 1 mod 256) is not yet, with a note that does not give
    // the step.
    await answer(page, ["'B'", '0', '257']);
    result = await handIn(page, 2);
    await expect(result.locator('.trace-checks li').nth(0)).toHaveAttribute('data-passed');
    await expect(result.locator('.trace-checks li').nth(1)).not.toHaveAttribute('data-passed');
    const wrap = result.locator('.trace-wrap');
    await expect(wrap).toBeVisible();
    await expect(wrap).toContainText('257');
    await wrap.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '07-hand-in-wrap', "2562 Q3: 'B' 0 257 and the wrap-around note",
      `Location: the same lesson after answering 'B', 0 and 257 and "Hand in". Inspect: the result card and its note. Expected: the first-letter rule right, the step rule not yet, and a note that j − m = 257 only prints the same letters because a char wraps around at 256 on this compiler; it does not say what the step should be.`);

    // 08. 'B' 5 6: one of the many right pairs.
    await answer(page, ["'B'", '5', '6']);
    result = await handIn(page, 3);
    await expect(result).toHaveAttribute('data-passed');
    await shot(page, info, locale, '08-right', "2562 Q3: 'B' 5 6, right",
      `Location: the same lesson after answering 'B', 5 and 6 and "Hand in". Inspect: the result card. Expected: "${t.exact.replace(' {learner}', '')}", both rules right, full points (any pair with j − m = 1 is right).`);

    // 09. After the pass, the replay shows the values the compiled program used.
    await result.getByRole('button', { name: t.watchComputer }).click();
    dialog = await stepToLine(page, t, locale, 14);
    await expect(boxValue(page, 'm')).toContainText('0');
    await expect(boxValue(page, 'j')).toContainText('1');
    await expect(dialog.locator('.trace-replay-state')).not.toContainText(locale === 'en' ? 'until your answer is right or shown' : 'จนกว่าคำตอบจะถูก');
    await dialog.locator('.trace-boxes').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '09-replay-after-pass', '2562 Q3: after the pass, the replay shows the values',
      `Location: the result card's "${t.watchComputer}", stepped to line 14. Inspect: the memory boxes and the narration. Expected: ch, m and j with the compiled program's values (m = 0, j = 1; ch changing letter by letter), no hidden note, and the narration giving the values.`);
    await dialog.getByRole('button', { name: t.close, exact: true }).click();

    // 10. Show one answer: each boxed line filled in.
    await page.getByRole('button', { name: t.revealHint.replace('{n}', '2') }).click();
    await page.getByRole('button', { name: t.showAnswer }).click();
    await page.getByRole('button', { name: t.confirmYes }).click();
    const card = page.locator('.trace-worked');
    await expect(card.getByRole('heading', { name: t.workedTitle })).toBeVisible();
    await expect(card).toContainText(t.workedBoxes);
    await expect(card).toContainText("char ch = 'B';");
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '10-worked', '2562 Q3: the worked answer with the lines filled in',
      `Location: the same lesson after hint 2, "${t.showAnswer}" and "${t.confirmYes}". Inspect: the worked answer. Expected: the reasoning (ch starts the letters; each pass adds j − m, which must be 1), then "${t.workedBoxes}" with char ch = 'B';, m = 0; and j = 1;.`);
  });
}
