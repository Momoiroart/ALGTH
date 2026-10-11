import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../../courses/luau/src/lessons';
import { freshFirstLoginStudent } from '../support/first-login-student';
import { freshLearner } from '../support/learner';
import { runLocalSql, seedPassword } from '../support/local-db';
import { typeAndRun } from '../support/lesson';
import { capture } from './support';

// Owner review pack for the Thai display-name change (Luau lessons + student shell): Thai learner text is
// pronoun-free and uses the learner's display name only where it speaks to them. Synthetic names only.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, user: string, password: string) {
  // Start signed out (the previous learner's session lives in local storage).
  await openSignIn(page); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await openSignIn(page);
  await page.locator('.language-switch select').selectOption('th');
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}
const rename = (id: string, name: string) => runLocalSql(`update public.profiles set display_name='${name}' where id='${id}';`);

test('Thai learner text: display name where it speaks to the learner, no pronoun elsewhere', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'desktop and phone');
  test.setTimeout(240_000);
  const index = ['desktop', 'phone'].indexOf(info.project.name);
  const first = freshFirstLoginStudent(45 + index); cleanups.push(first.remove);
  const learner = freshLearner(360 + index); cleanups.push(learner.remove);
  runLocalSql(`update public.profiles set display_name='น้องฟ้า' where id in (select user_id from public.student_profiles where username='${first.username}');`);
  rename(learner.id, 'น้องมิว');

  // First sign-in → onboarding: step titles no longer say "ของเธอ".
  await signIn(page, first.username, seedPassword);
  await expect(page).toHaveURL(/\/first-password$/);
  await page.locator('#new-password').fill('Explorer-garden'); await page.locator('#confirm-password').fill('Explorer-garden');
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await capture(page, info, { id: 'T1-onboarding', title: 'Thai onboarding, step 1',
    check: 'Step title "เลือกนักสำรวจ" (not "เลือกนักสำรวจของเธอ"), the small line above it "พื้นที่ของฉัน". No คุณ/เธอ/นักเรียน as a way to address the child.' });

  // Home for a ready learner called น้องมิว.
  await signIn(page, learner.username, seedPassword);
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('น้องมิว');
  await capture(page, info, { id: 'T2-home', title: 'Thai home: greeting by name',
    check: 'Greeting "สวัสดี น้องมิว". The explorer label says "นักสำรวจของฉัน". The highlights strip is labelled "ไฮไลต์ของฉัน". (The three encouragement lines in the strip still show the old wording in this local database until the small data update is approved.)' });

  await page.goto('/learn/courses');
  await capture(page, info, { id: 'T3-course-map', title: 'Thai: my lessons',
    check: 'Lesson cards and headings read naturally with no pronoun.' });

  // A Luau lesson in Thai, then the success banner that speaks to the learner by name.
  const lesson = lessons.find(item => item.id === 'find-the-platform')!;
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000001');
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 60_000 });
  await capture(page, info, { id: 'T4-lesson', title: 'Thai lesson guide', fullPage: false,
    check: 'Guide text without "ของคุณ" (e.g. "ทุกอย่างในเกมอยู่ใน Workspace"). The notebook box hint names the learner: "น้องมิว เห็นอะไรเปลี่ยนไปบ้าง แล้วเปลี่ยนเพราะอะไร?".' });
  await typeAndRun(page, lesson.solution);
  await expect(page.locator('.lesson-celebration')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.lesson-celebration')).not.toContainText('{learner}');
  await expect(page.locator('.lesson-celebration .learner-name')).toHaveText('น้องมิว');
  await capture(page, info, { id: 'T5-lesson-done', title: 'Thai success banner speaks to the learner', fullPage: false,
    check: 'Banner "ทำได้แล้ว น้องมิว!" with the XP. The checks line reads "โค้ดผ่านเงื่อนไขเหล่านี้แล้ว" (no "ของคุณ").' });

  // English is unchanged: no name in the banner, "You did it!".
  await page.locator('.language-switch select').selectOption('en');
  await expect(page.locator('.lesson-celebration')).toContainText('You did it');
  await capture(page, info, { id: 'T6-lesson-done-en', title: 'English banner unchanged', fullPage: false,
    check: 'English still says "You did it!" with no name added.' });
});
