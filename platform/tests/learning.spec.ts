import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../courses/luau/src/lessons';
import { seedPassword } from './support/local-db';
import { freshLearner } from './support/learner';

// Phase 2 gate: a seeded student finishes Foundations and progress survives logout.
const foundations = ['find-the-platform', 'use-a-variable', 'make-it-solid', 'call-a-function', 'build-the-route'];
const copy = {
  en: { keep: 'Keep building', unit: 'Unit', completed: 'Completed', total: 'Total', locked: 'Locked', mastered: 'Mastered', notOpen: 'This lesson is not open for your class yet.' },
  th: { keep: 'สร้างต่อกันเลย', unit: 'หน่วยการเรียน', completed: 'เรียนจบแล้ว', total: 'ทั้งหมด', locked: 'ยังล็อกอยู่', mastered: 'ทำได้เองแล้ว', notOpen: 'บทเรียนนี้ยังไม่เปิดสำหรับชั้นเรียนของเธอ' },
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
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  const locale = slot === 1 ? 'th' : 'en';
  const t = copy[locale];
  const learner = freshLearner(slot);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));

  await signIn(page, learner.username, locale);
  await page.getByRole('link', { name: t.keep }).click();
  await expect(page).toHaveURL(/\/learn\/lesson\/f1100000-0000-4000-8000-000000000001$/);

  for (const [index, slug] of foundations.entries()) {
    const lesson = lessons.find(item => item.id === slug)!;
    await page.goto(`/learn/lesson/f1100000-0000-4000-8000-00000000000${index + 1}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    await writeCode(page, lesson.solution);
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
