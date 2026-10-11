import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../../courses/luau/src/lessons';
import { freshFirstLoginStudent } from '../support/first-login-student';
import { freshLearner } from '../support/learner';
import { typeAndRun } from '../support/lesson';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Review pack for the Owner's 27 Sep feedback: login scene, explorer types, calmer dashboard.
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, user: string, password: string, locale: 'en' | 'th' = 'en') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}
const choose = (page: Page, name: string) => page.locator('.avatar-choice', { hasText: name }).click();

test('student UI redesign', async ({ page }, info) => {
  const index = ['desktop', 'phone'].indexOf(info.project.name);
  const first = freshFirstLoginStudent(42 + index); cleanups.push(first.remove);
  const learner = freshLearner(92 + index); cleanups.push(learner.remove);

  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-login-scene', title: 'Login with the new scene (daytime)',
    check: 'The scene now fills the whole page BEHIND the sign-in card: sky, sun, hills, two islands with a faint pink bridge, three explorers (human, robot, alien) and a dark code window "Try some code — watch the world change" with three lines, each with its own ▶ Run button. Desktop: card on the right, scene on the left. Phone: a short strip of the scene on top (sun, explorers, islands), the sign-in card with the Username box on the FIRST screen, and the code window below the card (scroll down to it).' });

  const runLine = (index: number) => page.locator('.login-scene-line button').nth(index).click();
  await runLine(0);
  await capture(page, info, { id: '01b-login-bridge', title: 'Login: ran "bridge.Transparency = 0"', fullPage: false,
    check: 'The first code line turned green with a tick, and the bridge in the picture is now solid brown.' });
  await runLine(1);
  await runLine(2);
  await expect(page.locator('.login-scene-bubble')).toBeVisible();
  await capture(page, info, { id: '02-login-played', title: 'Login scene after playing with it',
    check: 'After running all three lines: "Lighting.ClockTime = 20" made it night (dark sky, stars, moon), "robot:Jump()" made the robot jump with "Beep boop, hello!", and all three lines show a tick. A "Reset" button puts everything back. (Tapping the sun or an explorer works too.)' });

  await signIn(page, first.username, seedPassword);
  await expect(page).toHaveURL(/\/first-password$/);
  await page.locator('#new-password').fill('Explorer-garden'); await page.locator('#confirm-password').fill('Explorer-garden');
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await capture(page, info, { id: '03-explorer-type', title: 'Step 1: choose your explorer',
    check: 'Heading "Choose your explorer". Under "Explorer type": three pictures — Human, Robot, Alien (Human is selected). Below: Shape and Skin tone for the human. No boy/girl labels anywhere.' });

  await choose(page, 'Robot');
  await capture(page, info, { id: '04-robot', title: 'Step 1 with Robot chosen',
    check: 'The big preview is now a robot (metal head, dark screen face, antenna). The colour row changed to "Robot color" (five metal colours).' });

  await page.locator('.onboarding-actions .primary-button').click();
  await choose(page, 'Visor');
  await choose(page, 'Dish');
  await capture(page, info, { id: '05-robot-head', title: 'Step 2 for a robot: screen face and antenna',
    check: 'Heading "Face and head". Choices "Screen face" (Smile, Visor, Pixel) and "Antenna" (One antenna, Two antennas, Dish). The preview shows the Visor face and the Dish antenna.' });

  await page.locator('.onboarding-actions button').first().click();
  await choose(page, 'Alien');
  await page.locator('.onboarding-actions .primary-button').click();
  await choose(page, 'Three eyes');
  await choose(page, 'Fins');
  await capture(page, info, { id: '06-alien-head', title: 'Step 2 for an alien: eyes and ears',
    check: 'The preview is an alien with three eyes and fins on the sides. Choices "Eyes" (Two, One, Three) and "Ears" (Feelers, Fins, Round ears).' });

  await page.locator('.onboarding-actions button').first().click();
  await choose(page, 'Human');
  await page.locator('.onboarding-actions .primary-button').click();
  await choose(page, 'Long');
  await page.locator('.onboarding-actions .primary-button').click();
  await choose(page, 'Skirt');
  await capture(page, info, { id: '07-human-outfit', title: 'Step 3 for a human: outfit',
    check: 'Heading "Pick an outfit": outfit colours, and "Bottoms" with Trousers or Skirt. The preview is a human with long hair and a skirt (hair and skirt are free choices, not tied to a gender).' });
  await page.locator('.onboarding-actions .primary-button').click();
  await page.locator('.onboarding-actions .primary-button').click();
  await page.locator('.world-name-label input').fill('Wonder Garden');
  await page.locator('.onboarding-actions .primary-button').click();
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.locator('.next-card')).toBeVisible();
  await capture(page, info, { id: '08-home-new', title: 'Home right after the first sign-in',
    check: 'Greeting card with "Level 1" and an empty gold XP bar "0 / 200 XP". Under it a moving line of highlights with a Pause button ("Your first discovery is waiting!", "Next up: …", "200 XP more to reach Level 2", a kind message). Then a big "Next up" card with the lesson name and a large purple "Keep building" button; beside it a ring "0/18" with "0 of 18 done" and "0 stars". Then "Your units": Module 1 with a bar and "0 of 5 done", Modules 2–5 greyed with a lock and "Opens soon". No long lesson list.' });
  await page.locator('.account-signout').click();

  await signIn(page, learner.username, seedPassword);
  await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/learn/lesson/f1100000-0000-4000-8000-000000000001');
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
  await typeAndRun(page, lessons.find(item => item.id === 'find-the-platform')!.solution);
  await expect(page.locator('.lesson-celebration')).toBeVisible({ timeout: 60_000 });
  await page.goto('/learn');
  await expect(page.locator('.unit-card').first()).toBeVisible();
  await capture(page, info, { id: '09-home-progress', title: 'Home after solving one lesson',
    check: 'Greeting card: "Level 1", gold XP bar about a third full, "70 / 200 XP". The moving line now includes "Next up: Give your variable a job", "130 XP more to reach Level 2", "1 star collected", "Badge earned: First discovery", "Mastered: Find the missing platform" and a kind message. "Next up" card shows lesson 2. The ring shows "1/18" on one line, with "1 of 18 done" (all 18 lessons, including locked ones) and "1 star". The Module 1 card has a short bar, "1 of 5 done" and a gold star chip "1".' });

  await page.locator('.unit-card').first().click();
  await expect(page).toHaveURL(/\/learn\/courses\?unit=/);
  await capture(page, info, { id: '10-learn-unit', title: 'Tapping a unit opens Learn on that unit',
    check: 'Title "My lessons", Unit selector already on "Module 1". Each card ends with one button: lesson 1 "Review" (star, Mastered), lessons 2–5 "Start". No repeated "teacher will open this soon" text.' });

  await page.locator('.unit-tabs .unit-tab').first().click();
  await capture(page, info, { id: '11-learn-all', title: 'Learn page, all units',
    check: 'One line above the cards: a lock and "Locked lessons open when your teacher is ready." Locked cards show only a lock, "Locked", and a grey "Locked" button — the long sentence is not repeated on every card.' });

  await page.locator('.language-switch select').selectOption('th');
  await page.goto('/learn');
  await expect(page.locator('.unit-card').first()).toBeVisible();
  await capture(page, info, { id: '12-thai-home', title: 'Thai home: unit names',
    check: 'Units are named "หน่วยที่ 1" … "หน่วยที่ 5". Other Thai text: "บทต่อไป", "สร้างต่อกันเลย", "ทำแล้ว 1 จาก 5", "หน่วยการเรียนของฉัน", "เปิดเร็ว ๆ นี้". (Needs a database reset to show หน่วยที่ — this pack was made after one.)' });
});
