import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../courses/luau/src/lessons';
import { clearLearningSql, runLocalSql, seedPassword } from './support/local-db';
import { freshLearner } from './support/learner';
import { typeAndRun } from './support/lesson';

// Fixture accounts are removed after every test, pass or fail, so the seeded demo school
// (and the database tests that count its rows) stay exactly as the seed made them.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

// Phase 2 gate: a seeded student finishes Foundations and progress survives logout.
const foundations = ['find-the-platform', 'use-a-variable', 'make-it-solid', 'call-a-function', 'build-the-route'];
const copy = {
  en: { keep: 'Continue', unit: 'Unit', completed: 'Completed', total: 'Total', locked: 'Locked', mastered: 'Mastered', notOpen: 'This lesson is not open for your class yet.' },
  th: { keep: 'ไปต่อ', unit: 'หน่วยการเรียน', completed: 'เรียนจบแล้ว', total: 'ทั้งหมด', locked: 'ยังล็อกอยู่', mastered: 'ทำได้เองแล้ว', notOpen: 'บทเรียนนี้ยังไม่เปิดสำหรับชั้นเรียน' },
};

async function signIn(page: Page, user: string, locale: 'th' | 'en') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
const count = (page: Page, label: string) => page.locator('.course-map-counts div').filter({ has: page.locator('dt', { hasText: label }) }).locator('dd');
// The sea map (no unit tabs any more): a unit's lesson journey opens straight from its link (courseMapModel mapLink:
// ?course=&unit=), which skips the 3D course and island charts. Foundations is Luau Lab's first module (seed 20_learning.sql).
const foundationsUnit = '/learn/courses?course=d1000000-0000-4000-8000-000000000001&unit=e1000000-0000-4000-8000-000000000001';

test('student finishes Foundations and the progress survives logout', async ({ page }, info) => {
  test.setTimeout(240_000);
  const project = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  // Own practice student per screen size and repeat (slots 0-23), so parallel runs never share one.
  const slot = project * 8 + info.repeatEachIndex;
  const locale = project === 1 ? 'th' : 'en';
  const t = copy[locale];
  const learner = freshLearner(slot);
  removeFixture = learner.remove;
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));

  await signIn(page, learner.username, locale);
  // The lobby's quest card (Continue) opens the next lesson with its map context (lessonLink: ?class=&course=&unit=).
  await page.getByRole('link', { name: t.keep, exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001(\?|$)/);

  for (const [index, slug] of foundations.entries()) {
    const lesson = lessons.find(item => item.id === slug)!;
    await page.goto(`/learn/lesson/f1100000-0000-4000-8000-00000000000${index + 1}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    await typeAndRun(page, lesson.solution);
    // Extra margin for the first run on a fresh test server. The real cause of the old first-desktop failure was
    // Vite discovering the lazily loaded Luau libraries and reloading the page mid-run; vite.config.ts now
    // pre-bundles them (optimizeDeps), so this margin is only a safety net.
    await expect(page.locator('.lesson-celebration')).toBeVisible({ timeout: index === 0 ? 90_000 : 30_000 });
    await expect(page.locator('.lesson-celebration')).toContainText('XP');
    // The praise goes through LearnerText: never the raw slot; in Thai the display name as untranslated text.
    await expect(page.locator('.lesson-celebration')).not.toContainText('{learner}');
    const praisedName = page.locator('.lesson-celebration .learner-name[translate="no"]');
    if (locale === 'th') await expect(praisedName).toHaveText(learner.displayName); else await expect(praisedName).toHaveCount(0);
  }
  await page.screenshot({ path: info.outputPath(`${locale}-foundations-done.png`), fullPage: true, animations: 'disabled' });

  await page.goto(foundationsUnit);
  await expect(count(page, t.total)).toHaveText('5');
  await expect(count(page, t.completed)).toHaveText('5');
  await expect(page.locator('.lesson-journey .lesson-tile[data-state=mastered]')).toHaveCount(5);
  await page.screenshot({ path: info.outputPath(`${locale}-course-map.png`), fullPage: true, animations: 'disabled' });

  // A locked lesson stays closed even by direct URL.
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000006');
  await expect(page.getByText(t.notOpen)).toBeVisible();

  // Sign out, forget everything this browser stored, and come back.
  await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.context().clearCookies();
  await signIn(page, learner.username, locale);
  await page.goto(foundationsUnit);
  await expect(count(page, t.completed)).toHaveText('5');
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000005');
  await expect(page.locator('.cm-content')).toContainText(lessons.find(item => item.id === 'build-the-route')!.solution.split('\n')[0].trim());
  expect(errors).toEqual([]);
});

test('ordinary seeded student: Continue opens a playable lesson, no dead studio links', async ({ page }) => {
  // demo.student.ready writes a draft when the lesson opens; clear it so the seed stays as it was. Clear it first too:
  // the local demo (port 5175) shares this database, and a started lesson left by a hands-on visit as this student
  // becomes Continue's target (POSN 2560 Q1 on 3 Oct, twice; Relief's note keep-building-flake).
  const clearDemoStudent = () => runLocalSql(clearLearningSql('00000000-0000-4000-8000-000000000005'));
  clearDemoStudent();
  removeFixture = clearDemoStudent;
  await signIn(page, 'demo.student.ready', 'en');
  await page.getByRole('link', { name: copy.en.keep, exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001(\?|$)/);
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(copy.en.notOpen)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open full studio' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'My experiment' })).toHaveCount(0);
  // Exactly the 18 real Luau lessons, the 37 POSN written-test lessons, the 41 POSN Python lessons and the 29 HKICO Python lessons (Demo Other Class, seed
  // 20_learning.sql); the seed's placeholder lessons are not offered. The course list holds every course's count in one
  // place: ?look=classic shows it as the quest board (CourseDestinations, no 3D, the cel look's own fallback), one card per course.
  await page.goto('/learn/courses?look=classic');
  const destinations = page.locator('a.course-destination');
  await expect(destinations).toHaveCount(4);
  for (const [title, total] of [['Luau Lab', 18], ['POSN code tracing', 37], ['POSN Python', 41], ['HKICO Python', 29]] as const) {
    const card = destinations.filter({ has: page.locator('.course-destination-title', { hasText: new RegExp(`^${title}$`) }) });
    await expect(card.locator('.course-destination-details')).toContainText(`${total} lessons`);
  }
});

test('notebook edits survive leaving at once, signing out at once, and a failed save', async ({ page }, info) => {
  test.setTimeout(120_000);
  const learner = freshLearner(24 + ['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 8 + info.repeatEachIndex);
  removeFixture = learner.remove;
  const lesson = '/learn/lesson/f1100000-0000-4000-8000-000000000001';
  const note = page.locator('.luau-notebook textarea');
  const openNote = async () => {
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    if (!(await note.isVisible())) await page.locator('.luau-tabs button').nth(2).click();
    await expect(note).toBeVisible();
  };
  await signIn(page, learner.username, 'en');

  // 1. Type, then leave straight away (well inside the 0.7 s pause).
  await page.goto(lesson); await openNote();
  // Hold the note save for 1.5 s, so the student leaves while it is still on its way.
  await page.route('**/rest/v1/rpc/save_notebook', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
  const firstSave = page.waitForResponse(response => response.url().includes('/rpc/save_notebook'), { timeout: 30_000 });
  await note.fill('first idea');
  await expect(page.locator('.save-notice')).toHaveText('Saving…');
  await page.getByRole('link', { name: 'My lessons' }).first().click();
  // Back returns to the lesson's own unit on the map (backLink: ?course=&unit=).
  await expect(page).toHaveURL(/\/learn\/courses(\?|$)/);
  // Come back without a page reload (the lesson tile now sits behind the sea map's 3D charts, whose links wait for the
  // camera; the browser's Back is the same in-app navigation, so the page's cached copy is what shows).
  await page.goBack(); await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001$/); await openNote();
  await expect(note).toHaveValue('first idea');
  expect((await firstSave).ok()).toBe(true);
  await page.unroute('**/rest/v1/rpc/save_notebook');
  // And the server really has it: a full reload ignores the page's cached copy.
  await page.reload(); await openNote();
  await expect(note).toHaveValue('first idea');

  // 2. Type, then sign out straight away.
  await note.fill('second idea');
  await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);
  await signIn(page, learner.username, 'en');
  await page.goto(lesson); await openNote();
  await expect(note).toHaveValue('second idea');

  // 3. The save fails: the page says so, and "Try saving again" sends the note once the network is back.
  await page.route('**/rest/v1/rpc/save_notebook', route => route.abort());
  await note.fill('third idea');
  await expect(page.locator('.save-notice')).toHaveText('Not saved yet — your work is kept on this device.', { timeout: 10_000 });
  await page.unroute('**/rest/v1/rpc/save_notebook');
  await page.getByRole('button', { name: 'Try saving again' }).click();
  await expect(page.locator('.save-notice')).toHaveText('Saved', { timeout: 10_000 });
  await page.reload(); await openNote();
  await expect(note).toHaveValue('third idea');
});
