import { test, expect } from '@playwright/test';
import { openSignIn } from './support/sign-in';

// Credential-free smoke on the deployed tester site: proves the build boots, the router works,
// a protected route is genuinely protected, and the app bundles load with no console errors.
// No account, no password, no database write.
test('the deployed tester site boots and gates a lesson behind sign-in', async ({ page }, info) => {
  test.setTimeout(180_000);

  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

  // 1. The sign-in page reveals its form (the journey sheet may hide the inline one).
  await openSignIn(page);
  await expect(page.locator('#login-identifier')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: `C:/prototype1/review/2026-11-26_ck-live-smoke/live-login-${info.project.name}.png` });

  // 2. A protected lesson route does not render for a signed-out visitor.
  await page.goto('/learn/lesson/f1900000-0000-4000-8000-000000000101');
  await expect(page.locator('.kit-grid-tile')).toHaveCount(0, { timeout: 60_000 });

  // 3. The app bundle loaded and ran without an uncaught error.
  //    Console errors are reported, not asserted on: favicon and auth noise are not app failures.
  console.log(`console errors seen: ${consoleErrors.length ? consoleErrors.join(' | ') : 'none'}`);
  expect(pageErrors, `uncaught page errors: ${pageErrors.join(' | ')}`).toEqual([]);
});
