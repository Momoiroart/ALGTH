import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { freshLearner } from '../support/learner';
import { clearLearningSql, demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Review pack for the Owner's 28 Sep feedback: "Me" with the explorer first and any theme colour,
// and the parent page redesigned as a quick-glance summary.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });
const childA = '00000000-0000-4000-8000-000000000004';

async function signIn(page: Page, user: string, adult = false) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
}

test('me page', async ({ page }, info) => {
  const learner = freshLearner(98 + ['desktop', 'phone'].indexOf(info.project.name)); cleanups.push(learner.remove);
  await signIn(page, learner.username);
  await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/learn/me');
  await page.locator('.theme-custom input[type=color]').fill('#e0524a');
  await page.locator('h1').first().click();
  await capture(page, info, { id: '01-me', title: '"Me": my explorer on top, then colours with "Your own color"',
    check: 'The explorer editor (big preview + choices) is now at the TOP. Below it, "Your colors": the four colour buttons plus a new rainbow tile "Your own color" (here picked: a red, so that tile is outlined), and a preview strip showing how buttons will look in that colour ("Keep building"). Save colors keeps it; text stays readable on any colour.' });
});

test('parent at a glance', async ({ page }, info) => {
  // A realistic week for Demo Student A: one lesson finished two days ago, four code tries, one shared note.
  // Uses a lesson that is really open for their class, so the parent can see its title.
  const open = `(select a.lesson_id from public.class_lesson_access a join public.lessons l on l.id=a.lesson_id where a.class_id='c1000000-0000-4000-8000-000000000001' and a.state='open' and a.open_at is null order by l.sort_order limit 1)`;
  runLocalSql(`${clearLearningSql(childA)}
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,completed_at,time_spent_seconds)
select '${demoOrg}','${childA}',id,content_version,'completed',now()-interval '2 days',900 from public.lessons where id=${open};
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${childA}',${open},50;
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) select '${demoOrg}','${childA}',${open},'run',now()-interval '2 days 1 hour' from generate_series(1,4);
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) select '${demoOrg}','${childA}',${open},'lesson_completed',now()-interval '2 days';
insert into public.teacher_notes(org_id,student_id,author_id,body,share_with_parents) values('${demoOrg}','${childA}','00000000-0000-4000-8000-000000000002','Great focus today: built the whole route on their own and explained the loop to a friend.',true);`);
  cleanups.push(() => runLocalSql(`${clearLearningSql(childA)}`));
  await signIn(page, 'demo.parent.a@example.test', true);
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.locator('.family-status')).toBeVisible();
  await capture(page, info, { id: '02-parent', title: 'Parent: "Your child at a glance"',
    check: 'First screen answers the busy parent: Demo Student A with their explorer, class and level; a green line "Learning this week — 1 lesson finished and 4 code tries in the last 7 days"; four tiles: This week (1 lesson), Course progress (a %), Next class (day + time + class), From the teacher (the latest note). Below: Course status (bar + "Now on: <lesson>"), Teacher reports, Schedule (next classes), Badges, and Recent activity with repeats folded ("Tried their code ×4"). "Link another child" is at the very bottom. Phone: tiles in two columns, sections stacked.' });
});
