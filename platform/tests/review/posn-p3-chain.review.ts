import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { posn2566mq4 as setsLesson } from '../../courses/posn/src/lessons/theory2566m';
import { posn2567mq3 as boxLesson } from '../../courses/posn/src/lessons/theory2567m';
import { posn2561q5 as misprintLesson } from '../../courses/posn/src/lessons/theory2561';
import { expectedSets, setText } from '../../courses/posn/src/sets';
import { traceCopy } from '../../courses/posn/src/copy';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 player changes up to stage 3a (Claude's claude/posn-p3 51da273, Relief's review), for the
// Owner's look: E16 sets answers (2566m Q4), E17 a box in the code (2567m Q3) and E18 a declared misprint (2561 Q5). PC
// 1440, tablet 834 and phone 390, in English and Thai. The local demo has stage 1 only, so the course map and these
// lessons' rows come from fixtures/posn-p3-chain-student-reads.json: what a preview student reads after content.sql
// (420692a), P2's add-on (681cf0a), this chain's add-on (51da273) and a rerun of preview-learning.sql, made by Relief on
// a scratch database (row-level security as the student), progress empty. The lessons are this commit's bundle, and
// the sets typed are computed from the compiled run. Sign-in is live, as a fresh synthetic learner removed after each
// test; every lesson write (draft, note, prediction, run, completion) is answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-chain PW_PORT=<free port> pnpm review posn-p3-chain.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-chain-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const loops = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000004')!;
const loopRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === loops.id).sort((a, b) => a.sort_order - b.sort_order);
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  for (const lesson of reads.lessons) await page.route(`**/rest/v1/lessons?**id=eq.${lesson.id}**`, route => route.fulfill({ json: [lesson] }));
  for (const table of ['predictions', 'notebook_entries']) await page.route(`**/rest/v1/${table}?**`, route => route.fulfill({ json: [] }));
  for (const name of ['save_lesson_draft', 'save_notebook', 'record_learning_time', 'use_lesson_hint', 'record_prediction']) {
    await page.route(`**/rest/v1/rpc/${name}`, route => route.fulfill({ json: { ok: true } }));
  }
  await page.route('**/rest/v1/rpc/record_lesson_run', route => route.fulfill({ json: { attempts: 1 } }));
  await page.route('**/rest/v1/rpc/complete_lesson', route => route.fulfill({ json: { completed: true, alreadyCompleted: false, xpAwarded: 70, totalXp: 70, level: 1 } }));
}
async function signIn(page: Page, user: string, locale: Locale) {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function open(page: Page, lesson: TraceLesson, locale: Locale) {
  await page.goto(`/learn/lesson/${row(lesson).id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(row(lesson).title[locale]);
  await expect(page.locator(`#${lesson.id}-answer`)).toBeAttached({ timeout: 30_000 });
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
};

for (const locale of ['en', 'th'] as const) {
  const t = traceCopy[locale];
  test(`${locale} P3.1 player changes: sets, a box in the code, a declared misprint`, async ({ page }, info) => {
    test.setTimeout(240_000);
    const made = freshLearner(70 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 01. The Loops unit with this chain's lessons in the ledger's order.
    await page.goto(`/learn/courses?unit=${loops.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(loopRows.map(item => item.title[locale] || item.slug));
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await shot(page, info, locale, '01-loops-unit', `Course map: Loops (${loopRows.length} lessons)`,
      `Location: /learn/courses with "${loops.title[locale]}" picked. Inspect: the tiles. Expected: ${loopRows.length} lessons in the ledger's order, including the sets questions (2566m Q4, 2567m Q6) and the box questions (2566m Q3, 2567m Q3, 2567m Q4).`);

    // 02-03. E16: one box per part, read back as a set, then the result card echoing each part.
    await open(page, setsLesson, locale);
    const sets = expectedSets(setsLesson.answer as Parameters<typeof expectedSets>[0], traceOf(setsLesson));
    for (const [k, set] of sets.entries()) await page.locator(k ? `#${setsLesson.id}-answer-${k}` : `#${setsLesson.id}-answer`).fill(setText(set));
    const fieldset = page.locator('.trace-sets');
    await fieldset.scrollIntoViewIfNeeded();
    await expect(fieldset.locator('.trace-set-read').first()).not.toBeEmpty();
    await shot(page, info, locale, '02-sets-answer', '2566m Q4: one box per part, read back as a set',
      `Location: /learn/lesson/${row(setsLesson).id}, the answer box. Inspect: the parts. Expected: one labelled box per part (the paper's expression, then "="), each read back under it as a set, typed here as the right sets computed from the compiled run.`);
    const handIn = page.locator('.trace-answer .trace-btn[data-primary]');
    await handIn.click();
    if (!(await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false))) await handIn.click();
    const result = page.locator('.trace-result');
    await expect(result).toBeVisible({ timeout: 15_000 });
    await result.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-sets-result', '2566m Q4: the result card',
      `Location: the same lesson after "Hand in" with the right sets (the run and the completion are answered in the browser). Inspect: the result card. Expected: each part named and echoed with its set, marked right; order and repeats do not matter.`);

    // 04-05. E17: the box stays a box in the code, the working space and the narration, and the answer is one number.
    await open(page, boxLesson, locale);
    const code = page.locator('.trace-code, pre').filter({ has: page.locator('.trace-box') }).first();
    await expect(page.locator('.trace-box').first()).toBeVisible();
    await code.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-box-in-code', '2567m Q3: the box in the code',
      `Location: /learn/lesson/${row(boxLesson).id}. Inspect: the code and the working space. Expected: the paper's box drawn as a bordered box where the compiled program has its value (read as "${t.box}"); no view names the value before the answer is right.`);
    const number = page.locator(`#${boxLesson.id}-answer`);
    await number.scrollIntoViewIfNeeded();
    await expect(number).toBeVisible();
    await shot(page, info, locale, '05-box-answer', '2567m Q3: the box\'s value as one number',
      `Location: the same lesson, the answer box. Inspect: the field. Expected: one short number field with a visible label for the box's value.`);

    // 06. E18: the code stays as printed, and the note under it says how the program reads the misprint.
    await open(page, misprintLesson, locale);
    const note = page.locator('.trace-misprint[role="note"]');
    await expect(note).toHaveCount(1);
    await note.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '06-misprint-note', '2561 Q5: a misprint on the paper, declared',
      `Location: /learn/lesson/${row(misprintLesson).id}. Inspect: the code and the note under it. Expected: the code as printed (with "= =", which is not C) and the note saying the program reads it as "==".`);
  });
}
