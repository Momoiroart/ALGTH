import { test, expect, type Page } from '@playwright/test';
import { freshLearner } from '../support/learner';
import { clearLearningSql, demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Review pack for the Owner's 28 Sep night feedback: bigger centred login world with free-standing
// characters, and a livelier (less plain, less static) student home and parent page.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });
const childA = '00000000-0000-4000-8000-000000000004';
const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined))));

async function signIn(page: Page, user: string, adult = false) {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption('en');
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
}

test('login world', async ({ page }, info) => {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-login-world', title: 'Sign-in: bigger story world in the middle, characters without circles', fullPage: false,
    check: 'The two islands with the bridge now sit bigger, near the middle-bottom of the screen (desktop), between the mission card and the sign-in card. The human, alien and Beep stand on the islands as real characters — no round badge behind them, just a soft shadow. They gently breathe up and down; Beep wobbles worriedly while stuck; clouds drift in the sky. Phone: the islands in the strip at the top, characters without circles.' });
  for (const code of ['bridge.Transparency = 0', 'beep:MoveTo(home)']) await page.getByRole('button', { name: `Run: ${code}` }).click();
  await page.waitForTimeout(2200);
  await capture(page, info, { id: '02-login-home', title: 'Beep walked home across the bridge', fullPage: false,
    check: 'Beep has walked over the solid bridge and stands with his friends on the near island.' });
});

test('student home', async ({ page }, info) => {
  const learner = freshLearner(90 + ['desktop', 'phone'].indexOf(info.project.name)); cleanups.push(learner.remove);
  runLocalSql(`insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,answer_revealed,completed_at)
select '${demoOrg}','${learner.id}',l.id,l.content_version,'completed',false,now() from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${learner.id}',l.id,50 from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';
insert into public.student_achievements(org_id,student_id,achievement_id) values('${demoOrg}','${learner.id}','first-lesson');`);
  await signIn(page, learner.username);
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.locator('.path-card')).toBeVisible(); await settle(page);
  await capture(page, info, { id: '03-student-home', title: 'Student home: more colour and life',
    check: 'Welcome banner: the explorer stands free (no badge) and gently bobs, with little twinkling stars; the banner fades from purple to warm yellow. "Next up" has a big faint rocket (it lifts when you point at the card). The progress ring and XP bar fill up when the page opens. Each unit card has its own colour stripe (purple, teal, orange, green, pink) and lifts when pointed at. Cards slide up one after another on arrival. With "reduce motion" on in the device, nothing moves.' });
});

test('parent page', async ({ page }, info) => {
  const open = `(select a.lesson_id from public.class_lesson_access a join public.lessons l on l.id=a.lesson_id where a.class_id='c1000000-0000-4000-8000-000000000001' and a.state='open' and a.open_at is null order by l.sort_order limit 1)`;
  runLocalSql(`${clearLearningSql(childA)}
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,completed_at,time_spent_seconds)
select '${demoOrg}','${childA}',id,content_version,'completed',now()-interval '2 days',900 from public.lessons where id=${open};
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${childA}',${open},50;
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) select '${demoOrg}','${childA}',${open},'run',now()-interval '2 days 1 hour' from generate_series(1,4);
insert into public.teacher_notes(org_id,student_id,author_id,body,share_with_parents) values('${demoOrg}','${childA}','00000000-0000-4000-8000-000000000002','Great focus today: built the whole route on their own and explained the loop to a friend.',true);`);
  cleanups.push(() => runLocalSql(clearLearningSql(childA)));
  await signIn(page, 'demo.parent.a@example.test', true);
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.locator('.family-status')).toBeVisible(); await settle(page);
  await capture(page, info, { id: '04-parent', title: 'Parent: same content, more life',
    check: 'The child\'s explorer stands free and bobs. The green status line has its icon in a white tile that pops in, with a small burst of confetti when the child learned this week. The four tiles each have their own colour (blue, green, amber, pink) and lift when pointed at; the course bar fills up on arrival; sections slide in one after another.' });
});
