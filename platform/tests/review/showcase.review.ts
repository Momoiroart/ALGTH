import { openSignIn } from '../support/sign-in';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { freshLearner } from '../support/learner';
import { clearLearningSql, demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Full-platform showcase for the Owner's presentation (28 Sep): every role's main screens on
// PC 1440×900, tablet 834×1112 and phone 390×844, in English and Thai.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });
const childA = '00000000-0000-4000-8000-000000000004';
const devices = ['desktop', 'tablet', 'phone'];
type Locale = 'en' | 'th';
const settle = async (page: Page) => { await page.waitForLoadState('networkidle'); await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined)))); };

async function signIn(page: Page, locale: Locale, user: string, adult = false) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
}
/** One screen: whole page on PC and tablet, the first screen on a phone. */
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await settle(page);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${locale === 'en' ? 'English' : 'ไทย'})`, check, fullPage: info.project.name !== 'phone' });
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} login`, async ({ page }, info) => {
    await openSignIn(page); await page.locator('.language-switch select').selectOption(locale);
    await page.waitForTimeout(600);
    await capture(page, info, { id: `01-login-${locale}`, title: `Sign-in with the rescue story (${locale === 'en' ? 'English' : 'ไทย'})`, fullPage: false,
      check: 'The story world (islands, bridge, explorers, Beep asking for help) is the main attraction; the mission card with three runnable code lines; the sign-in card with Student / Parent, teacher or admin. Phone: the sign-in form on the first screen.' });
  });

  test(`${locale} student`, async ({ page }, info) => {
    const learner = freshLearner(110 + devices.indexOf(info.project.name) * 2 + (locale === 'en' ? 0 : 1)); cleanups.push(learner.remove);
    runLocalSql(`insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,answer_revealed,completed_at)
select '${demoOrg}','${learner.id}',l.id,l.content_version,'completed',false,now() from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${learner.id}',l.id,50 from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.student_achievements(org_id,student_id,achievement_id) values('${demoOrg}','${learner.id}','first-lesson');`);
    await signIn(page, locale, learner.username); await expect(page).toHaveURL(/\/learn$/);
    await shot(page, info, locale, '02-student-home', 'Student home', 'Welcome banner with the explorer, level and XP; highlights ticker; Next up and progress ring; a colour per unit; Your path and My discoveries.');
    await page.goto('/learn/courses'); await expect(page.locator('.unit-tabs')).toBeVisible();
    await shot(page, info, locale, '03-student-lessons', 'My lessons', 'Units on the left (chips on phone), lessons in the middle with their state and one action each.');
    await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000003'); await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '04-student-lesson', 'A Luau lesson', 'Instructions, the code editor and the 3D world side by side (stacked on phone); Run checks the code in the browser.');
    await page.goto('/learn/me'); await expect(page.locator('.onboarding-intro')).toBeVisible();
    await shot(page, info, locale, '05-student-me', 'Me: my explorer and colours', 'A big explorer on the left, explorer choices and colours on the right (stacked on tablet and phone).');
  });

  test(`${locale} parent`, async ({ page }, info) => {
    const open = `(select a.lesson_id from public.class_lesson_access a join public.lessons l on l.id=a.lesson_id where a.class_id='c1000000-0000-4000-8000-000000000001' and a.state='open' and a.open_at is null order by l.sort_order limit 1)`;
    runLocalSql(`${clearLearningSql(childA)}
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,completed_at,time_spent_seconds)
select '${demoOrg}','${childA}',id,content_version,'completed',now()-interval '2 days',900 from public.lessons where id=${open};
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${childA}',${open},50;
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) select '${demoOrg}','${childA}',${open},'run',now()-interval '2 days 1 hour' from generate_series(1,4);
insert into public.teacher_notes(org_id,student_id,author_id,body,share_with_parents) values('${demoOrg}','${childA}','00000000-0000-4000-8000-000000000002','${locale === 'en' ? 'Great focus today: built the whole route on their own and explained the loop to a friend.' : 'วันนี้ตั้งใจมาก สร้างเส้นทางได้เองทั้งหมดและอธิบายลูปให้เพื่อนฟังได้'}',true);`);
    cleanups.push(() => runLocalSql(clearLearningSql(childA)));
    await signIn(page, locale, 'demo.parent.a@example.test', true); await expect(page).toHaveURL(/\/family$/);
    await expect(page.locator('.family-status')).toBeVisible();
    await shot(page, info, locale, '06-parent', 'Parent: your child at a glance', 'Status line, four shortcut tiles, teacher reports above course status, and the class calendar with the month list.');
    const calendar = page.locator('.family-calendar');
    for (let i = 0; i < 3 && !(await calendar.locator('.fam-calendar-list button').count()); i++) { await calendar.getByRole('button', { name: locale === 'en' ? 'Next month' : 'เดือนถัดไป' }).click(); await page.waitForLoadState('networkidle'); }
    await calendar.locator('.fam-calendar-list button').first().click(); await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await capture(page, info, { id: `07-parent-class-${locale}`, title: `Parent: class details (${locale === 'en' ? 'English' : 'ไทย'})`, fullPage: false, check: 'The class pop-up: when, length, room, type and status.' });
  });

  for (const role of [{ who: 'teacher', user: 'demo.teacher.a@example.test', base: '/teach', pages: [['', '08', 'Teacher home'], ['/classes', '09', 'Teacher classes and roster'], ['/calendar', '10', 'Teacher calendar'], ['/logs', '11', 'Teacher class logs'], ['/income', '12', 'Teacher income']] },
                     { who: 'admin', user: 'demo.admin.a@example.test', base: '/admin', pages: [['', '13', 'Admin home'], ['/classes', '14', 'Admin classes and accounts'], ['/calendar', '15', 'Admin calendar'], ['/logs', '16', 'Admin log approvals'], ['/pay', '17', 'Admin pay'], ['/audit', '18', 'Admin audit log']] }] as const) {
    test(`${locale} ${role.who}`, async ({ page }, info) => {
      test.setTimeout(150_000);
      await signIn(page, locale, role.user, true); await expect(page).toHaveURL(new RegExp(`${role.base}$`));
      for (const [path, nn, title] of role.pages) {
        await page.goto(`${role.base}${path}`);
        await shot(page, info, locale, `${nn}-${role.who}${path.replaceAll('/', '-') || '-home'}`, title, 'GPT\'s teacher/admin workflow on master: real data from the demo school.');
      }
    });
  }
}
