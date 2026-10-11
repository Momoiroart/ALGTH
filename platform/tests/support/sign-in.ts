import type { Page } from '@playwright/test';

/** Shared form entry for functional suites. No credentials, storage, scene waits or auth bypass. */
export async function revealSignIn(page: Page) {
  const identifier = page.locator('#login-identifier');
  await identifier.waitFor({ state: 'attached' });
  // Works with the legacy inline form as well as the journey's native sign-in sheet.
  if (!await identifier.isVisible()) await page.locator('[data-journey-sign-in]').click();
  await identifier.waitFor({ state: 'visible' });
}

export async function openSignIn(page: Page) {
  await page.goto('/login');
  await revealSignIn(page);
}
