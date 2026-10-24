import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { freshLearner } from '../support/learner';
import { demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Review pack for the Owner's 28 Sep feedback: a login scene with a story, and My lessons with
// units down the side (LuauLabs-style). Also shows GPT's roster fix (account buttons by each name).
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, user: string, adult = false) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
}
const run = (page: Page, code: string) => page.getByRole('button', { name: `Run: ${code}` }).click();

test('login story', async ({ page }, info) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-story-start', title: 'Sign-in: the rescue story begins',
    check: 'Two islands. Near island (left): the human and the alien. Far island (right, by the red flag): Beep the robot with a bubble "Help! I can\'t cross!". The bridge between them is a faint dashed ghost. The code window is now "Mission: bring Beep home" with three empty stars; each line has a grey comment saying WHY (e.g. "-- Beep can\'t cross: the bridge is invisible!") and a "Run" button — the first Run button softly pulses. Under the lines: "Beep the robot is stuck on the far island. Run the code to help!" Phone: islands in the strip on top, sign-in card on the first screen, mission card below it.' });
  await run(page, 'beep:MoveTo(home)');
  await capture(page, info, { id: '02-story-wrong-order', title: 'Trying to walk Beep home before fixing the bridge', fullPage: false,
    check: 'Beep stays put and his bubble says "The bridge is not there!" (red outline). The MoveTo line turns reddish with an orange warning button; the message says "Oops! Beep can\'t walk on an invisible bridge. Make it solid first." — the child learns that order matters.' });
  await run(page, 'bridge.Transparency = 0');
  await run(page, 'beep:MoveTo(home)');
  await page.waitForTimeout(2200);
  await capture(page, info, { id: '03-story-home', title: 'Bridge solid, Beep walked home', fullPage: false,
    check: 'The bridge is solid brown and Beep has walked across to stand next to his friends ("Thanks, friends!"). Two stars are gold; the next line (Lighting.ClockTime = 20) pulses; the message says one more line for a star party.' });
  await run(page, 'Lighting.ClockTime = 20');
  await page.waitForTimeout(800);
  await capture(page, info, { id: '04-story-complete', title: 'Mission complete: star party', fullPage: false,
    check: 'Night sky with stars and the moon, all three explorers together jumping, three gold stars, and a yellow message "Mission complete! Sign in to start your own adventure." — pointing the child to the sign-in card. "Reset" starts the story again.' });
});

test('my lessons with side units', async ({ page }, info) => {
  const learner = freshLearner(96 + ['desktop', 'phone'].indexOf(info.project.name)); cleanups.push(learner.remove);
  runLocalSql(`insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,answer_revealed,completed_at)
select '${demoOrg}','${learner.id}',l.id,l.content_version,'completed',false,now() from public.lessons l where l.slug in ('find-the-platform','use-a-variable') and l.course_id='d1000000-0000-4000-8000-000000000001';`);
  await signIn(page, learner.username);
  await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/learn/courses');
  await page.locator('.unit-tabs .unit-tab').nth(1).click();
  await expect(page.locator('.lesson-tile')).toHaveCount(5);
  await capture(page, info, { id: '05-my-lessons', title: 'My lessons: units down the side, lessons in the middle',
    check: 'No dropdowns any more. Left: a list of units — "All units", then Module 1 (highlighted, "2 of 5 done" with a small bar), Modules 2–5 each with a lock and "Opens soon". Middle: the heading "Module 1", the four counts, and five lesson cards (two mastered with a star, three ready). Phone: the units become a sideways-scrolling row of chips above the lessons.' });
});

test('teacher roster buttons', async ({ page }, info) => {
  await signIn(page, 'demo.teacher.a@example.test', true);
  await expect(page).toHaveURL(/\/teach$/);
  await page.locator('.app-navigation').getByRole('link', { name: 'Student accounts' }).click();
  await expect(page.locator('#accounts')).toBeInViewport();
  await capture(page, info, { id: '06-roster-buttons', title: 'Teacher: Student accounts shows the buttons right away (GPT\'s fix)', fullPage: false,
    check: 'In the roster, under each student\'s name: "Reset password" and "Parent invite" buttons — visible without scrolling the table sideways.' });
});
