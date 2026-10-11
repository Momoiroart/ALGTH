import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { posn2564q7 } from '../../courses/posn/src/lessons/theory2564';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: POSN P3.1 stage 1 (Claude's claude/posn-p3 6136995, Relief's review): 2564 Q7 joins the Loops
// unit as its tenth lesson. PC 1440, tablet 834 and phone 390, in English and Thai. The local demo database has neither
// the P2 units nor Q7, so the reads below are answered from fixtures/posn-p3-student-reads.json: what a preview student
// reads after content.sql (420692a), P2's add-on (681cf0a), this add-on (6136995) and a rerun of preview-learning.sql,
// made by Relief on a scratch database (the student's own reads under row-level security), with progress left empty.
// The lesson itself (code, trace, hints) is this commit's bundle. Sign-in and every other read are live, as a fresh
// synthetic learner removed after each test; the lesson's saves are answered in the browser, so nothing is stored.
// Run in a DB window only: REVIEW_TOPIC=posn-p3-lessons PW_PORT=<free port> pnpm review posn-p3-lessons.review

type Locale = 'en' | 'th';
type MapRow = { id: string; course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; sort_order: number; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[]; lessons: { id: string }[] } & Record<string, unknown[]>;
const loops = reads.modules.find(unit => unit.id === 'e1310000-0000-4000-8000-000000000004')!;
const loopRows = reads.get_my_course_map.filter(row => row.course_slug === 'posn' && row.module_id === loops.id).sort((a, b) => a.sort_order - b.sort_order);
const q7 = reads.get_my_course_map.find(row => row.slug === posn2564q7.id)!;
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  // Q7's own row, and no saved prediction or note yet.
  await page.route(`**/rest/v1/lessons?**id=eq.${q7.id}**`, route => route.fulfill({ json: reads.lessons }));
  for (const table of ['predictions', 'notebook_entries']) await page.route(`**/rest/v1/${table}?**`, route => route.fulfill({ json: [] }));
  // The lesson's background saves are answered here, so the local database is never written for Q7.
  for (const name of ['save_lesson_draft', 'save_notebook', 'record_learning_time']) {
    await page.route(`**/rest/v1/rpc/${name}`, route => route.fulfill({ json: { ok: true } }));
  }
}
async function signIn(page: Page, user: string, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) =>
  capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });

for (const locale of ['en', 'th'] as const) {
  test(`${locale} 2564 Q7 in the Loops unit, and its lesson`, async ({ page }, info) => {
    test.setTimeout(150_000);
    expect(loopRows.map(row => row.slug).at(-1), 'Q7 is the last Loops lesson').toBe(posn2564q7.id);
    expect(loopRows).toHaveLength(10);
    const made = freshLearner(50 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serve(page);
    await signIn(page, made.username, locale);

    // 01. The Loops unit: ten lessons, Q7 tenth and open.
    await page.goto(`/learn/courses?unit=${loops.id}`);
    const tiles = page.locator('.lesson-grid .lesson-tile');
    await expect(tiles.locator('h3')).toHaveText(loopRows.map(row => row.title[locale] || row.slug));
    const last = tiles.nth(9);
    await expect(last.locator('.lesson-number')).toHaveText('10');
    await expect(last).toHaveAttribute('href', new RegExp(`/learn/lesson/${q7.id}`));
    await last.scrollIntoViewIfNeeded();
    expect(await noSideScroll(page)).toBe(true);
    await shot(page, info, locale, '01-loops-q7-last', 'Course map: Loops, with 2564 Q7 tenth',
      `Location: /learn/courses with the unit "${loops.title[locale]}" picked. Inspect: the last tile. Expected: tile 10 "${q7.title[locale]}", open (a Start button), after "${loopRows[8].title[locale]}"; the unit has 10 lessons.`);

    // 02. The Q7 lesson opens: its title, the program and the trace table, ready to start.
    await last.click();
    await expect(page).toHaveURL(new RegExp(`/learn/lesson/${q7.id}`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(q7.title[locale]);
    await expect(page.locator(`#${posn2564q7.id}-answer`)).toBeAttached({ timeout: 30_000 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    expect(await noSideScroll(page)).toBe(true);
    await shot(page, info, locale, '02-q7-lesson-top', 'Lesson 2564 Q7: the first screen',
      `Location: /learn/lesson/${q7.id} from tile 10. Inspect: the title, the program and the trace table. Expected: "${q7.title[locale]}", the printed program with its indentation, and the table ready to step through; nothing runs off the screen sideways.`);

    // 03. The answer box at the end of the lesson.
    const answer = page.locator(`#${posn2564q7.id}-answer`);
    await answer.scrollIntoViewIfNeeded();
    await expect(answer).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    await shot(page, info, locale, '03-q7-answer', 'Lesson 2564 Q7: where the learner writes the output',
      `Location: the same lesson, scrolled to the answer. Inspect: the answer box and its button. Expected: an empty box for the printed output and the hand-in button, in ${lang(locale)}.`);
  });
}
