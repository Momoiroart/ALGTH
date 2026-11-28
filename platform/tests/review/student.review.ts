import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../../courses/luau/src/lessons';
import { freshFirstLoginStudent } from '../support/first-login-student';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { typeAndRun } from '../support/lesson';
import { capture } from './support';

// Review pack: the student side as it is now (Phase 1 + Phase 2).
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, user: string, password: string, locale: 'en' | 'th' = 'en') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}

test('student screens', async ({ page }, info) => {
  const index = ['desktop', 'phone'].indexOf(info.project.name);
  const first = freshFirstLoginStudent(40 + index); cleanups.push(first.remove);
  const learner = freshLearner(90 + index); cleanups.push(learner.remove);

  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-login', title: 'Student sign-in page',
    check: 'The "Student" tab is selected. There is a "Username" box (not an email box), a password box with a "Show password" button, and a purple "Sign in" button. Top right: language switch.' });

  await signIn(page, first.username, seedPassword);
  await expect(page).toHaveURL(/\/first-password$/);
  await page.locator('#new-password').fill('Explorer-garden');
  await capture(page, info, { id: '02-first-password', title: 'First sign-in: choose your own password',
    check: 'Heading "Make this password yours". Under the first box, a strength bar (amber) and the words "Long enough" (the password is 15 characters; 10 is the minimum). A second box "Type it again". Button "Save my password".' });
  await page.locator('#confirm-password').fill('Explorer-garden');
  await page.locator('form .auth-primary').click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await capture(page, info, { id: '03-onboarding', title: 'Make your explorer (step 1 of 5)',
    check: 'Heading "Make your explorer", five small dots showing step 1 of 5, a big avatar preview, choices for Shape and Skin tone, and "Back" / "Next" buttons at the bottom.' });
  for (let step = 0; step < 4; step++) await page.locator('.onboarding-actions .primary-button').click();
  await page.locator('.world-name-label input').fill('Wonder Garden');
  await page.locator('.onboarding-actions .primary-button').click();

  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.locator('.lesson-tile').first()).toBeVisible();
  await capture(page, info, { id: '04-dashboard', title: 'Dashboard after the first sign-in',
    check: 'Top card: the avatar, "Hello, First Login 40" (phone: 41), the world name "Wonder Garden", and three buttons: a filled purple "Keep building", then "Let’s learn" and "My world". Below: "My lessons" with Class/Unit selectors, four count boxes and the lesson cards.' });
  await page.locator('.account-signout').click();

  await signIn(page, learner.username, seedPassword);
  await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/learn/courses');
  await page.locator('.unit-tabs .unit-tab').nth(1).click();
  await expect(page.locator('.lesson-tile')).toHaveCount(5);
  await capture(page, info, { id: '05-course-map', title: 'My lessons, unit "Module 1"',
    check: 'Counts: Total 5, Learning 0, Completed 0, Locked 0. Five cards numbered 01–05, each saying "Ready to start" with an arrow. (Units 2–5 are locked for this class; choose "All units" to see them with a lock and "Your teacher will open this soon.")' });

  const lesson = lessons.find(item => item.id === 'find-the-platform')!;
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000001');
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
  // The 3D world is its own tab on a phone; on desktop wait for it to draw.
  if (info.project.name === 'desktop') await expect(page.locator('.luau-world-pane canvas')).toBeVisible({ timeout: 30_000 });
  await capture(page, info, { id: '06-lesson', title: 'Lesson workspace: "Find the missing platform"', fullPage: false,
    check: 'Desktop: three columns — code editor on the left with "Run code", the 3D bridge world in the middle with Explorer/Properties, the lesson guide on the right. Phone: tabs "Code / World / Lesson / Output" and one floating purple "Run code" button at the bottom right. No "Open full studio" button.' });

  await typeAndRun(page, lesson.solution);
  await expect(page.locator('.lesson-celebration')).toBeVisible({ timeout: 60_000 });
  await capture(page, info, { id: '07-lesson-done', title: 'Lesson solved', fullPage: false,
    check: 'Below the lesson title, a soft purple banner: a tick, "You did it! +70 XP · Level 1", and a white "Visit my world →" button on the right. The output panel says "Your code ran. Look at the world to see what changed."' });

  await page.goto('/learn/courses');
  await page.locator('.unit-tabs .unit-tab').nth(1).click();
  await expect(page.locator('.lesson-tile[data-state=mastered]')).toHaveCount(1);
  await capture(page, info, { id: '08-course-map-after', title: 'My lessons after solving lesson 1',
    check: 'Counts: Total 5, Completed 1. Card 01 now has a purple border and a star with "Mastered" (solved without the answer). Cards 02–05 still "Ready to start".' });

  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000006');
  await capture(page, info, { id: '09-locked-lesson', title: 'Typing the address of a locked lesson',
    check: 'No code editor. A "← My lessons" link and the message "This lesson is not open for your class yet." (Module 2 is locked for this class.)' });

  await page.goto('/learn/world');
  await expect(page.locator('.world-places')).toBeVisible({ timeout: 30_000 });
  await capture(page, info, { id: '10-my-world', title: 'My world: the places the XP opens',
    check: 'A card with the avatar, "My world", the world name "Lantern Garden", the sentence "Your world grows with the XP you earn. Every place you unlock appears in the world of your Luau lessons." and a "Back to my lessons" button. Below it, "Places in my world" with the learner’s XP total and three cards: Garden island (100 XP), Blossom pond (200 XP) and Stargazer tower (400 XP), each "Unlocked" with a tick, "Next: N XP to go" with a bar (the first not reached), or "Opens at N XP" with a lock.' });

  await page.locator('.language-switch select').selectOption('th');
  await page.goto('/learn/courses');
  await page.locator('.unit-tabs .unit-tab').nth(1).click();
  await capture(page, info, { id: '11-thai-course-map', title: 'Thai: My lessons (บทเรียนของฉัน)',
    check: 'Please check the Thai wording: selectors "ชั้นเรียน / หน่วยการเรียน", counts "ทั้งหมด / กำลังเรียน / เรียนจบแล้ว / ยังล็อกอยู่", card states "ทำได้เองแล้ว" and "พร้อมเริ่ม".' });
});
