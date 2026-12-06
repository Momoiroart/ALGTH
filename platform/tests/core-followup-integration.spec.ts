import { openSignIn } from './support/sign-in';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Uses synthetic local sign-in and blocks Edge calls. Database writes for the direct-link flow are covered separately.
type Locale = 'en' | 'th';
const password = 'LocalDemo!2026';

test('student demo still signs in to its own home without a data mutation', async ({ page }) => {
  const blocked: string[] = [];
  await page.route('**/rest/v1/**', route => {
    const request = route.request(); const path = new URL(request.url()).pathname;
    // Both RPCs are SQL STABLE SELECT-only reads, despite PostgREST using POST.
    if (['GET', 'HEAD'].includes(request.method()) || ['/rest/v1/rpc/platform_health', '/rest/v1/rpc/get_my_course_map'].includes(path)) return route.continue();
    blocked.push(request.method() + ' ' + path); return route.abort();
  });
  await page.route('**/functions/v1/**', route => {
    blocked.push(route.request().method() + ' ' + new URL(route.request().url()).pathname); return route.abort();
  });
  await openSignIn(page); await page.locator('.language-switch select').selectOption('en');
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill(password); await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
  // The learner home is the lobby now: greeting in the HUD, tiles under it (Relief 24 Oct 13:55).
  await expect(page.locator('.student-home .student-lobby h1.lobby-greeting')).toContainText('Demo Student Ready');
  await expect(page.locator('.student-home .lobby-tiles')).toBeVisible();
  await expect(page.locator('.student-home [role=alert]')).toHaveCount(0);
  await expect(page.locator('.account-signout')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(blocked).toEqual([]);
});

async function surfaceCheck(page: Page) {
  // family.css fades each new .family-page child in (fam-rise, 0.45 s from opacity 0). Measure the settled
  // page: mid-fade, axe reads the success message as low-contrast text.
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).include('.pi-retired')
    .withRules(['label', 'button-name', 'link-name', 'color-contrast']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.pi-retired :is(input,button,a)').all()) {
    if (await control.isVisible()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
}

async function capture(page: Page, info: TestInfo, id: string, locale: Locale, provenance: string) {
  if (!process.env.REVIEW_DIR) return;
  const dir = join(process.env.REVIEW_DIR, info.project.name);
  await mkdir(dir, { recursive: true });
  const name = `${id}-${locale}`;
  await page.screenshot({ path: join(dir, name + '.png'), fullPage: false, animations: 'disabled' });
  await writeFile(join(dir, name + '.json'), JSON.stringify({
    file: `${info.project.name}/${name}.png`, locale, viewport: page.viewportSize(),
    fullPage: false, provenance, actualDatabaseMutation: false,
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`retired /invite points to sign-in without a code form (${locale})`, async ({ page }, info) => {
    const calls: string[] = [];
    await page.route('**/functions/v1/**', route => { calls.push(new URL(route.request().url()).pathname); return route.abort(); });
    await page.addInitScript(lang => localStorage.setItem('algorithmics.language', lang), locale);
    await page.goto('/invite?code=' + 'a'.repeat(48));
    await expect(page.locator('.pi-retired h1')).toHaveText(locale === 'en' ? 'Invite codes are no longer used' : 'ไม่ใช้รหัสเชิญแล้ว');
    await expect(page.locator('.pi-retired form, .pi-retired input')).toHaveCount(0);
    await surfaceCheck(page);
    await capture(page, info, 'invite-retired', locale, 'Retired invite route; no account or database mutation.');
    await page.locator('.pi-retired a').click();
    await expect(page).toHaveURL(/\/login$/);
    expect(calls).toEqual([]);
  });
}
