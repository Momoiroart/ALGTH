import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../courses/luau/src/lessons';
import { clearLearningSql, runLocalSql, seedPassword } from './support/local-db';
import { freshLearner } from './support/learner';

// Fixture accounts are removed after every test, pass or fail, so the seeded demo school
// (and the database tests that count its rows) stay exactly as the seed made them.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

// Phase 2 gate: a seeded student finishes Foundations and progress survives logout.
const foundations = ['find-the-platform', 'use-a-variable', 'make-it-solid', 'call-a-function', 'build-the-route'];
const copy = {
  en: { keep: 'Keep building', unit: 'Unit', completed: 'Completed', total: 'Total', locked: 'Locked', mastered: 'Mastered', notOpen: 'This lesson is not open for your class yet.', saved: 'Saved' },
  th: { keep: 'สร้างต่อกันเลย', unit: 'หน่วยการเรียน', completed: 'เรียนจบแล้ว', total: 'ทั้งหมด', locked: 'ยังล็อกอยู่', mastered: 'ทำได้เองแล้ว', notOpen: 'บทเรียนนี้ยังไม่เปิดสำหรับชั้นเรียนของเธอ', saved: 'บันทึกแล้ว' },
};

async function signIn(page: Page, user: string, locale: 'th' | 'en') {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function writeCode(page: Page, code: string) {
  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
}
const runButton = (page: Page) => page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').filter({ visible: true }).first();
const count = (page: Page, label: string) => page.locator('.course-map-counts div').filter({ has: page.locator('dt', { hasText: label }) }).locator('dd');

test('student finishes Foundations and the progress survives logout', async ({ page }, info) => {
  test.setTimeout(180_000);
  const project = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  // Own practice student per screen size and repeat (slots 0-23), so parallel runs never share one.
  const slot = project * 8 + info.repeatEachIndex;
  const locale = project === 1 ? 'th' : 'en';
  const t = copy[locale];
  const learner = freshLearner(slot);
  removeFixture = learner.remove;
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));

  await signIn(page, learner.username, locale);
  await page.getByRole('link', { name: t.keep }).click();
  await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001$/);

  for (const [index, slug] of foundations.entries()) {
    const lesson = lessons.find(item => item.id === slug)!;
    await page.goto(`/learn/lesson/f1100000-0000-4000-8000-00000000000${index + 1}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    await writeCode(page, lesson.solution);
    // A code change cancels a run in progress, so wait until the page has taken the new code
    // (the draft reads "Saved") before pressing Run; under load the change can land late.
    await expect(page.locator('.save-notice')).toHaveText(t.saved, { timeout: 15_000 });
    await runButton(page).click();
    await expect(page.locator('.lesson-celebration')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.lesson-celebration')).toContainText('XP');
  }
  await page.screenshot({ path: info.outputPath(`${locale}-foundations-done.png`), fullPage: true, animations: 'disabled' });

  await page.goto('/learn/courses');
  const unit = page.locator('.course-map-filters select').nth(1);
  await unit.selectOption({ index: 1 });
  await expect(count(page, t.total)).toHaveText('5');
  await expect(count(page, t.completed)).toHaveText('5');
  await expect(page.locator('.lesson-tile[data-state=mastered]')).toHaveCount(5);
  await page.screenshot({ path: info.outputPath(`${locale}-course-map.png`), fullPage: true, animations: 'disabled' });

  // A locked lesson stays closed even by direct URL.
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000006');
  await expect(page.getByText(t.notOpen)).toBeVisible();

  // Sign out, forget everything this browser stored, and come back.
  await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.context().clearCookies();
  await signIn(page, learner.username, locale);
  await page.goto('/learn/courses');
  await page.locator('.course-map-filters select').nth(1).selectOption({ index: 1 });
  await expect(count(page, t.completed)).toHaveText('5');
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000005');
  await expect(page.locator('.cm-content')).toContainText(lessons.find(item => item.id === 'build-the-route')!.solution.split('\n')[0].trim());
  expect(errors).toEqual([]);
});

test('ordinary seeded student: Keep building opens a playable lesson, no dead studio links', async ({ page }) => {
  // demo.student.ready writes a draft when the lesson opens; clear it so the seed stays as it was.
  removeFixture = () => runLocalSql(clearLearningSql('00000000-0000-4000-8000-000000000005'));
  await signIn(page, 'demo.student.ready', 'en');
  await page.getByRole('link', { name: copy.en.keep }).click();
  await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001$/);
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(copy.en.notOpen)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open full studio' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'My experiment' })).toHaveCount(0);
  await page.goto('/learn/courses');
  // Exactly the 18 real Luau lessons; the seed's placeholder lessons are not offered.
  await expect(page.locator('.lesson-tile')).toHaveCount(18);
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
  await expect(page).toHaveURL(/\/learn\/courses$/);
  // Come back the way a child does: tap the lesson card (no page reload).
  await page.locator('a.lesson-tile[href$="f1100000-0000-4000-8000-000000000001"]').click(); await openNote();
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
  await expect(page.locator('.save-notice')).toHaveText('Not saved yet — your code is kept on this device.', { timeout: 10_000 });
  await page.unroute('**/rest/v1/rpc/save_notebook');
  await page.getByRole('button', { name: 'Try saving again' }).click();
  await expect(page.locator('.save-notice')).toHaveText('Saved', { timeout: 10_000 });
  await page.reload(); await openNote();
  await expect(note).toHaveValue('third idea');
});
