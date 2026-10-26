import { test, expect, type Page } from '@playwright/test';
import { openSignIn } from './support/sign-in';
import { seedPassword } from './support/local-db';

// Y3: the new admin look is the default, and the one Old look / New look switch sits in the top bar. No look is pinned
// here: these tests press the switch. Synthetic seeded admin only.

async function signInAdmin(page: Page, language: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(language);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
}

test('an admin with no stored choice lands on the new look, and the top-bar switch goes old and back', async ({ page }) => {
  await signInAdmin(page, 'en');
  await page.waitForURL(/\/admin\/today$/);
  await expect(page.locator('.admin-v2.school-today')).toBeVisible();

  await page.getByRole('button', { name: /^Old look: return/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Now showing the old admin workspace' })).toHaveCount(1);
  await expect(page.locator('.admin-hub')).toBeVisible();

  // The choice is kept for this admin in this browser.
  await page.reload();
  await expect(page.locator('.admin-hub')).toBeVisible();

  await page.getByRole('button', { name: /^New look: try/ }).click();
  await page.waitForURL(/\/admin\/today$/);
  await expect(page.locator('.admin-v2.school-today')).toBeVisible();
});

test('the switch has Thai names', async ({ page }) => {
  await signInAdmin(page, 'th');
  await page.waitForURL(/\/admin\/today$/);
  await page.getByRole('button', { name: /^แบบเดิม:/ }).click();
  await expect(page.locator('.admin-hub')).toBeVisible();
  await expect(page.getByRole('button', { name: /^แบบใหม่:/ })).toBeVisible();
});
