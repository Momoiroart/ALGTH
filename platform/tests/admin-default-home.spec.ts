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

// Phones hide the new look's top-bar switch; its Old look button is in the More sheet (GPT 30 Oct d3df4dc2).
async function pressOldLook(page: Page, name: RegExp) {
  const top = page.getByRole('button', { name });
  if (await top.isVisible()) return top.click();
  await page.locator('.admin-v2-menu-toggle').click();
  await page.locator('#admin-v2-links .admin-v2-sheet-look').click();
}

test('an admin with no stored choice lands on the new look, and the top-bar switch goes old and back', async ({ page }) => {
  await signInAdmin(page, 'en');
  await page.waitForURL(/\/admin\/today$/);
  await expect(page.locator('.admin-v2.school-today')).toBeVisible();

  await pressOldLook(page, /^Old look: return/);
  await expect(page.getByRole('status').filter({ hasText: 'Now showing the old admin workspace' })).toHaveCount(1);
  await expect(page.locator('.admin-hub')).toBeVisible();

  // The choice is kept for this admin in this browser.
  await page.reload();
  await expect(page.locator('.admin-hub')).toBeVisible();

  await page.getByRole('button', { name: /^New look: go back/ }).click();
  await page.waitForURL(/\/admin\/today$/);
  await expect(page.locator('.admin-v2.school-today')).toBeVisible();
});

test('the switch has Thai names', async ({ page }) => {
  await signInAdmin(page, 'th');
  await page.waitForURL(/\/admin\/today$/);
  await pressOldLook(page, /^แบบเดิม:/);
  await expect(page.locator('.admin-hub')).toBeVisible();
  await expect(page.getByRole('button', { name: /^แบบใหม่:/ })).toBeVisible();
});

// Relief's 17:57 P2 #1: on phones every top-bar control stays inside the bar and the screen, in both looks and both
// languages. Old look: the account buttons wrap to a second row inside the bar (two 44 px rows, Relief 27 Oct 14:16/14:41).
// New look (GPT 30 Oct d3df4dc2): one 56 px bar; the account links and the look switch move into the More sheet.
test('the phone top bar keeps every control inside the bar and the screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await signInAdmin(page, 'en');
  await page.waitForURL(/\/admin\/today$/);
  for (const look of ['new', 'old'] as const) {
    if (look === 'old') {
      await pressOldLook(page, /^Old look: return/);
      await expect(page.locator('.admin-hub')).toBeVisible();
    }
    for (const language of ['en', 'th'] as const) {
      await page.locator('.language-switch select').selectOption(language);
      for (const width of [360, 375, 390]) {
        await page.setViewportSize({ width, height: 780 });
        const where = `${look} look, ${language}, ${width} px`;
        const bar = (await page.locator('.app-topbar').boundingBox())!;
        expect(bar.height, where).toBeLessThanOrEqual(look === 'new' ? 57 : 114);
        const controls = page.locator('.app-topbar :is(a, button, select)');
        for (let i = 0; i < await controls.count(); i++) {
          const box = await controls.nth(i).boundingBox();
          if (!box || !await controls.nth(i).isVisible()) continue;
          expect(box.y, where).toBeGreaterThanOrEqual(bar.y - 0.5);
          expect(box.y + box.height, where).toBeLessThanOrEqual(bar.y + bar.height + 0.5);
          expect(box.x, where).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, where).toBeLessThanOrEqual(width);
        }
      }
    }
  }
});
