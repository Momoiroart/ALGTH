import { test } from '@playwright/test';
import { capture } from './support';

// Review pack for the Owner's live-login feedback: full-window background and the orbit.
test('login full-window scene', async ({ page }, info) => {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption('en');
  await capture(page, info, { id: '01-login-full-window', title: 'Sign-in page: scene fills the whole window', fullPage: false,
    check: 'The sky reaches all four edges of the browser, including behind the see-through header (logo, language, no white band). No grey margin on the left or right. The sign-in card stays on the right (desktop) or on the first screen (phone), easy to read.' });
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/login');
    await capture(page, info, { id: '02-login-1920', title: 'Sign-in page on a wide 1920px screen', fullPage: false,
      check: 'Still edge to edge at 1920px wide: no empty margins at the sides.' });
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await page.goto('/login');
  await capture(page, info, { id: '03-orbit-a', title: 'Orbit, first moment', fullPage: false,
    check: 'Near the sun: a dashed oval that stays flat and still, with a small pink planet on it.' });
  await page.waitForTimeout(4500);
  await capture(page, info, { id: '04-orbit-b', title: 'Orbit, 4.5 seconds later', fullPage: false,
    check: 'The dashed oval has exactly the same shape and place as in the previous picture; only the pink planet has moved along it (about a quarter of the way round).' });
});
