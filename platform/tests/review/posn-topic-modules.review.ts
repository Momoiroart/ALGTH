import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: the POSN topic units (Claude's claude/posn-p2 681cf0a, Relief's review). PC 1440, tablet 834
// and phone 390, in English and Thai. The local demo database still holds the seven paper units (the seed applies on
// a reset only, and the hosted add-on refuses a database with two schools), so the six course-map reads are answered
// from fixtures/posn-p2-student-reads.json: what a preview student reads after the add-on. Relief made it on a
// scratch database (the release's school, admin, content and preview-learning scripts at 420692a, then
// posn-topic-modules.sql at 681cf0a; the student's own reads under row-level security), with progress left empty.
// Sign-in and every other read are live, as a fresh synthetic learner removed after each test.
// Run in a DB window only: REVIEW_TOPIC=posn-topic-modules PW_PORT=<free port> pnpm review posn-topic-modules.review

type Locale = 'en' | 'th';
type MapRow = { course_slug: string; module_id: string; sort_order: number; slug: string; title: Record<string, string> };
type Unit = { id: string; course_id: string; sort_order: number; title: Record<string, string> };
const copy = { en: studentEn, th: studentTh } as const;
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p2-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; modules: Unit[] } & Record<string, unknown[]>;
const posn = reads.get_my_course_map.filter(row => row.course_slug === 'posn');
const units = reads.modules.filter(unit => posn.some(row => row.module_id === unit.id)).sort((a, b) => a.sort_order - b.sort_order);
const unitTitle = (unit: Unit, locale: Locale) => unit.title[locale] || unit.title.en;
const lessonTitles = (unit: Unit, locale: Locale) => posn.filter(row => row.module_id === unit.id)
  .sort((a, b) => a.sort_order - b.sort_order).map(row => row.title[locale] || row.slug); // as LessonTile shows it
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

/** The course map's own reads, answered as the preview database answers a student after the add-on. */
async function serveReads(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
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
  const t = copy[locale];
  test(`${locale} POSN topic units on the home page and the course map`, async ({ page }, info) => {
    test.setTimeout(150_000);
    expect(units.map(unit => unit.id.slice(-1)), 'three topic units in order').toEqual(['4', '5', '6']);
    const made = freshLearner(40 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
    cleanups.push(made.remove);
    await serveReads(page);
    await signIn(page, made.username, locale);

    // 01. The home page's units: the three POSN topic units follow Luau's units, in order.
    const heading = page.getByRole('heading', { name: t.yourUnits });
    await heading.scrollIntoViewIfNeeded();
    const cards = page.locator('.unit-card h3');
    const titles = await cards.allTextContents();
    expect(titles.slice(-3)).toEqual(units.map(unit => unitTitle(unit, locale)));
    expect(titles.filter(title => title.includes(locale === 'en' ? 'POSN' : 'สอวน.'))).toHaveLength(3);
    // By its link: in Thai the Loops title is the start of the Nested loops title.
    await page.locator(`.unit-card[href$="unit=${units[0].id}"]`).scrollIntoViewIfNeeded();
    expect(await noSideScroll(page)).toBe(true);
    await shot(page, info, locale, '01-home-units', 'Home: the units, with POSN in three topic units',
      `Location: /learn as a student of a class with Luau and POSN, the "${t.yourUnits}" cards. Inspect: the POSN cards. Expected: "${units.map(unit => unitTitle(unit, locale)).join('", "')}" in that order after Luau's units; no paper-year units (2560, 2562 …) remain.`);

    // 02-04. Each topic unit on the course map: its lessons in the P1 ledger's order (course-wide 1-20).
    const steps = [['02-map-loops', 9], ['03-map-nested', 10], ['04-map-arrays', 1]] as const;
    for (const [index, [id, count]] of steps.entries()) {
      const unit = units[index];
      await page.goto(`/learn/courses?unit=${unit.id}`);
      const tab = page.locator('.unit-tab[aria-current="page"]');
      await expect(tab).toContainText(unitTitle(unit, locale));
      const tiles = page.locator('.lesson-grid .lesson-tile h3');
      await expect(tiles).toHaveText(lessonTitles(unit, locale));
      expect(count).toBe(lessonTitles(unit, locale).length);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      if ((page.viewportSize()?.width ?? 0) < 700) await page.locator('.course-map-main').scrollIntoViewIfNeeded();
      expect(await noSideScroll(page)).toBe(true);
      const list = lessonTitles(unit, locale);
      await shot(page, info, locale, id, `Course map: ${unitTitle(unit, locale)} (${count} ${count === 1 ? 'lesson' : 'lessons'})`,
        `Location: /learn/courses with the unit "${unitTitle(unit, locale)}" picked. Inspect: the selected unit tab and the lesson tiles. Expected: ${count} ${count === 1 ? 'lesson' : 'lessons'}, numbered from 01, in this order: ${list.join(' · ')}. The lessons keep their ids, so earlier progress, drafts and XP stay (checked on the scratch database).`);
    }
  });
}
