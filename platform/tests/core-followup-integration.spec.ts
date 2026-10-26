import { openSignIn } from './support/sign-in';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { familyEn } from '../apps/web/src/i18n/family.en';
import { familyTh } from '../apps/web/src/i18n/family.th';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// This suite never sends an invitation mutation to the real backend. Auth and
// ordinary SELECTs use the local synthetic accounts; expected Edge calls are
// fulfilled here. Database/Edge authorization is verified by separate gates.
type Locale = 'en' | 'th';
type Actor = 'teacher' | 'admin' | 'parent';
const token = 'a1'.repeat(24);
const password = 'LocalDemo!2026';

async function readOnlyFixture(page: Page, locale: Locale, actor: Actor) {
  const state = {
    blocked: [] as string[], calls: [] as Record<string, unknown>[],
    response: null as null | { status: number; json: Record<string, unknown> },
    hold: false, release: undefined as undefined | (() => void), profileReads: 0, adminOnlyRoleReads: 0,
  };
  await page.route('**/rest/v1/**', async route => {
    const request = route.request(); const url = new URL(request.url());
    if (actor === 'admin' && request.method() === 'GET' && url.pathname.endsWith('/user_roles')) {
      state.adminOnlyRoleReads++;
      // The seeded admin also teaches. Supply the actual PostgREST row shape
      // with only admin so this case cannot pass through the teacher role.
      return route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify([{ role: 'admin', org_id: '11111111-1111-4111-8111-111111111111' }]) });
    }
    if (request.method() === 'GET' || request.method() === 'HEAD') {
      if (url.pathname.endsWith('/profiles')) state.profileReads++;
      return route.continue();
    }
    // Both RPCs are SQL STABLE read functions despite PostgREST using POST.
    if (url.pathname.endsWith('/rpc/platform_health') || url.pathname.endsWith('/rpc/get_teaching_context')) return route.continue();
    state.blocked.push(request.method() + ' ' + url.pathname);
    return route.abort();
  });
  await page.route('**/functions/v1/**', async route => {
    const request = route.request(); const path = new URL(request.url()).pathname;
    if (request.method() === 'POST' && path.endsWith('/accept-parent-invite') && state.response) {
      state.calls.push(request.postDataJSON());
      if (state.hold) await new Promise<void>(resolve => { state.release = resolve; });
      return route.fulfill(state.response);
    }
    state.blocked.push(request.method() + ' ' + path);
    return route.abort();
  });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(`demo.${actor}.a@example.test`);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(actor === 'teacher' ? /\/teach$/ : actor === 'admin' ? /\/admin$/ : /\/family$/);
  await page.goto('/invite');
  await expect(page.locator('.account-signout')).toBeVisible();
  await expect(page.locator('.family-accept h1')).toHaveText(locale === 'en' ? familyEn.acceptTitle : familyTh.acceptTitle);
  return state;
}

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
  const result = await new AxeBuilder({ page }).include('.family-accept')
    .withRules(['label', 'button-name', 'link-name', 'color-contrast']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.family-accept :is(input,button,a)').all()) {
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
  const t = locale === 'en' ? familyEn : familyTh;
  for (const actor of ['teacher', 'admin'] as const) {
    test(`${actor} is told to use a separate parent account before any invite attempt (${locale})`, async ({ page }, info) => {
      const state = await readOnlyFixture(page, locale, actor);
      await expect(page.locator('.family-staff-note')).toHaveText(t.staffAccount);
      await expect(page.locator('.family-accept form')).toHaveCount(0);
      await expect(page.getByRole('button', { name: t.acceptButton, exact: true })).toHaveCount(0);
      if (actor === 'admin') expect(state.adminOnlyRoleReads).toBeGreaterThan(0);
      await surfaceCheck(page);
      // The explained recovery action is present and keyboard reachable.
      await page.locator('.language-switch select').focus();
      for (let step = 0; step < 5 && !(await page.locator('.account-signout').evaluate(el => el === document.activeElement)); step++) {
        await page.keyboard.press('Tab');
      }
      await expect(page.locator('.account-signout')).toBeFocused();
      await expect(page.locator('.account-signout')).toBeInViewport();
      await capture(page, info, actor === 'teacher' ? '01-teacher-refusal' : '02-admin-refusal', locale,
        actor === 'admin'
          ? 'Actual local synthetic admin login; user_roles GET intercepted with an admin-only row. No invitation API call or database mutation.'
          : 'Actual local synthetic teacher login and role reads; no invitation API call or database mutation.');
      expect(state.calls).toEqual([]); expect(state.blocked).toEqual([]);
    });
  }

  test(`parent validates the code, waits for acceptance and can return to the verified family (${locale})`, async ({ page }, info) => {
    const state = await readOnlyFixture(page, locale, 'parent');
    const form = page.locator('.family-accept form'); const input = page.getByLabel(t.inviteCode, { exact: true });
    const accept = form.getByRole('button', { name: t.acceptButton, exact: true });
    await expect(input).toBeVisible(); await expect(page.locator('.family-staff-note')).toHaveCount(0);
    await input.fill('not-an-invitation'); await accept.click();
    await expect(input).toBeFocused();
    expect(await input.evaluate(el => (el as HTMLInputElement).validity.patternMismatch)).toBe(true);
    expect(state.calls).toEqual([]);
    await input.fill(token); await surfaceCheck(page);
    state.response = { status: 200, json: { ok: true } }; state.hold = true;
    const readsBeforeSubmit = state.profileReads;
    await accept.click();
    try {
      await expect.poll(() => state.calls.length).toBe(1);
      await expect(form.getByRole('button', { name: t.linking, exact: true })).toBeDisabled();
      expect(state.calls).toEqual([{ token }]);
    } finally { state.release?.(); }
    await expect(page.locator('.family-accept [role=status]')).toContainText(t.acceptLinked);
    await expect(form).toHaveCount(0);
    await expect.poll(() => state.profileReads).toBeGreaterThan(readsBeforeSubmit);
    await surfaceCheck(page);
    await capture(page, info, '04-parent-simulated-success', locale,
      'Actual local synthetic parent login; accept-parent-invite success intercepted, not a real link mutation; auth refresh reads are real.');
    await page.getByRole('link', { name: t.openFamily, exact: true }).click();
    await expect(page).toHaveURL(/\/family$/);
    await expect(page.locator('.family-child-hero h2')).toHaveText('Demo Student A');
    await expect(page.getByText('Demo Student Ready', { exact: true })).toHaveCount(0);
    expect(state.calls).toEqual([{ token }]); expect(state.blocked).toEqual([]);
  });

  test(`server staff refusal is actionable and generic failures keep the invitation for retry (${locale})`, async ({ page }, info) => {
    const state = await readOnlyFixture(page, locale, 'parent');
    const input = page.getByLabel(t.inviteCode, { exact: true });
    const accept = page.getByRole('button', { name: t.acceptButton, exact: true });
    await input.fill(token);
    // Simulate a server role decision newer than the client's profile snapshot.
    state.response = { status: 403, json: { error: 'staff_account' } };
    await accept.click();
    await expect(page.locator('.family-accept [role=alert]')).toHaveText(t.staffAccount);
    await expect(input).toHaveValue(token); await expect(accept).toBeEnabled();
    await surfaceCheck(page);
    await capture(page, info, '05-server-staff-refusal', locale,
      'Actual local synthetic parent login; intercepted staff_account403 simulates newer server roles. No real role change or invitation mutation.');
    state.response = { status: 409, json: { error: 'operation_failed' } };
    await accept.click();
    await expect(page.locator('.family-accept [role=alert]')).toHaveText(t.inviteFailed);
    await expect(input).toHaveValue(token); await expect(accept).toBeEnabled();
    await expect(page.getByText(t.acceptLinked, { exact: true })).toHaveCount(0);
    await surfaceCheck(page);
    expect(state.calls).toEqual([{ token }, { token }]); expect(state.blocked).toEqual([]);
  });
}
