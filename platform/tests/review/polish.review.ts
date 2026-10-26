import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { freshLearner } from '../support/learner';
import { demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Review pack for the Owner's 27 Sep feedback: planet around the sun, fuller student home,
// real parent page, and the teacher/admin menu going to real pages.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, user: string, password: string, adult = false) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}

test('sun orbit', async ({ page }, info) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-orbit-a', title: 'Sign-in: the planet orbits the sun button', fullPage: false,
    check: 'The dashed oval now sits around the SUN itself (the round button in the sky), with the sun exactly in its middle. The small pink planet is on the oval.' });
  await page.waitForTimeout(3500);
  await capture(page, info, { id: '02-orbit-b', title: 'Same place 3.5 seconds later', fullPage: false,
    check: 'The oval and the sun have not moved; only the pink planet has travelled about a quarter of the way round the sun.' });
});

test('student home with some progress', async ({ page }, info) => {
  const learner = freshLearner(94 + ['desktop', 'phone'].indexOf(info.project.name)); cleanups.push(learner.remove);
  // Two finished lessons (one mastered, one finished with the answer shown) and the badge the platform awards for the first one.
  runLocalSql(`insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,answer_revealed,completed_at,time_spent_seconds)
select '${demoOrg}','${learner.id}',l.id,l.content_version,'completed',l.slug='use-a-variable',now(),600 from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${learner.id}',l.id,50 from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.student_achievements(org_id,student_id,achievement_id) values('${demoOrg}','${learner.id}','first-lesson');`);
  await signIn(page, learner.username, seedPassword);
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.locator('.path-card')).toBeVisible();
  await capture(page, info, { id: '03-student-home', title: 'Student home: the bottom is no longer empty',
    check: 'Below "Your units" there are two new boxes. "Your path": the next lessons in order — the first has a filled circle and a "Now" tag, each says "Lesson N of M", and lessons the teacher has not opened show a lock and "Your teacher will open this soon". "My discoveries": the badge "First discovery" with its date, and "Finished lessons" (a gold star = mastered on your own, a tick = finished). Every row is a real lesson you can click. Phone: the two boxes stack one under the other.' });
});

test('parent page', async ({ page }, info) => {
  await signIn(page, 'demo.parent.a@example.test', seedPassword, true);
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.locator('.family-status')).toBeVisible();
  await expect(page.locator('.family-course').first()).toBeVisible();
  await capture(page, info, { id: '04-parent', title: 'Parent: a real family page instead of only a dashboard',
    check: 'Heading "Small steps. Wonderful discoveries.", then Demo Student A with their explorer (only the verified child — Demo Student Ready is not shown). Level, lessons completed and learning minutes; a "The last 7 days" box; course cards for THIS child\'s class only (Luau with a progress bar, the robot demo saying no lessons are open yet); Achievements, Coming up (class times), A word from the teacher, and Learning moments. A fold-out "Link a child with an invitation" at the top.' });
});

for (const adult of [{ user: 'demo.teacher.a@example.test', base: '/teach', id: '05-teacher-accounts', who: 'Teacher' }, { user: 'demo.admin.a@example.test', base: '/admin', id: '06-admin-accounts', who: 'Admin' }]) {
  test(`${adult.who} student accounts`, async ({ page }, info) => {
    await signIn(page, adult.user, seedPassword, true);
    await expect(page).toHaveURL(new RegExp(`${adult.base}$`));
    await page.locator('.app-navigation').getByRole('link', { name: 'Student accounts' }).click();
    await expect(page.locator('#accounts')).toBeInViewport();
    await capture(page, info, { id: adult.id, title: `${adult.who}: menu "Student accounts" opens the class roster`, fullPage: false,
      check: `In the menu, "Student accounts" (key icon) is highlighted, "Classes" is not. The page scrolled straight to the class roster table (student names, account status, lesson progress). KNOWN GAP: the per-student buttons (Reset password, Parent invite${adult.who === 'Admin' ? ', Freeze' : ''}) are in the table's LAST column, so you must scroll the table sideways to reach them — GPT has been asked to move them next to the student name. The menu also has Overview, Classes and Calendar — all real pages now. Clicking the Algorithmics logo returns to ${adult.base}, not to a "not available" page.` });
  });
}
