import { openSignIn } from './support/sign-in';
import { randomUUID } from 'node:crypto';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { readLocalSql, runLocalSql, runner, seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// W4 C4 live slot (Claude 30 Sep 23:50): the teacher is made through the actual admin UI, never by resetting a
// shared demo account. Card passwords stay in memory; neither automatic screenshots nor traces may retain them.
// Existing foundation.spec.ts covers the bilingual password form. This file closes the UI-provisioning/reset seam
// and the pending-list browser checks left by Relief's 18:36 review. Run only in the exclusive demo browser window.
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(90_000);

type TeacherFixture = { email: string; name: string; suffix: string };

function teacherFixture(kind: string, info: TestInfo): TeacherFixture {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 16);
  const project = info.project.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return {
    email: `w4.c4.${kind}.${runner}.${project}.${suffix}@example.test`,
    name: `W4 C4 ${kind} ${project} ${suffix}`,
    suffix,
  };
}

function removeTeacher(email: string) {
  // Lookup by the unique email also cleans a committed provision whose reply never reached the browser. Auth
  // deletion cascades to profile/role; the password audit rows remain append-only, with IDs only (C4 convention).
  runLocalSql(`delete from auth.refresh_tokens where user_id in (select id::text from auth.users where email='${email}');
    delete from auth.users where email='${email}';`);
  expect(readLocalSql(`select count(*) from auth.users where email='${email}';`)).toBe('0');
}

function mustChange(email: string) {
  return readLocalSql(`select p.must_change_password from public.profiles p join auth.users u on u.id=p.id where u.email='${email}';`);
}

async function signIn(page: Page, email: string, password: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.getByRole('button', { name: 'Parent, teacher or admin', exact: true }).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}

async function signOut(page: Page) {
  await page.locator('.account-signout').click();
  await expect(page).toHaveURL(/\/login$/);
}

async function staffPanel(page: Page) {
  const panel = page.locator('details.ops-panel').filter({ has: page.locator('summary').filter({ hasText: /^Teacher accounts$/ }) });
  await expect(panel).toBeVisible();
  if (await panel.getAttribute('open') === null) await panel.locator(':scope > summary').click();
  return panel;
}

async function createTeacher(page: Page, fixture: TeacherFixture) {
  await signIn(page, 'demo.admin.a@example.test', seedPassword);
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/classes');
  const accounts = page.locator('details.teacher-accounts');
  await accounts.locator(':scope > summary').click();
  await accounts.getByLabel('Teacher name', { exact: true }).fill(fixture.name);
  await accounts.getByLabel('Teacher email', { exact: true }).fill(fixture.email);
  await accounts.getByRole('button', { name: 'Create teacher', exact: true }).click();
  const card = accounts.locator('.staff-card');
  await expect(card.getByRole('heading', { name: 'Teacher account created' })).toBeFocused();
  const password = (await card.locator('code').textContent() ?? '').trim();
  // A boolean assertion avoids including a card password in a failed assertion's output.
  expect(/^[A-HJ-NP-Z2-9]{12}$/.test(password)).toBe(true);
  expect(mustChange(fixture.email)).toBe('t');
  await card.getByRole('button', { name: 'Clear login details', exact: true }).click();
  await expect(card).toHaveCount(0);
  return password;
}

async function fillPassword(page: Page, current: string, next: string) {
  await page.locator('#current-password').fill(current);
  await page.locator('#new-password').fill(next);
  await page.locator('#confirm-password').fill(next);
}

async function savePassword(page: Page) {
  await page.getByRole('button', { name: 'Save new password', exact: true }).click();
}

async function visibleFocusRing(target: Locator) {
  await expect(target).toBeFocused();
  const ring = await target.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
      visibleColor: style.outlineColor !== 'transparent' && style.outlineColor !== 'rgba(0, 0, 0, 0)',
    };
  });
  expect(ring.width).toBeGreaterThanOrEqual(2);
  expect(ring.style).not.toBe('none');
  expect(ring.visibleColor).toBe(true);
}

test('C4: a UI-created teacher chooses a first password, then rejects a wrong current password and changes it', async ({ page }, info) => {
  const teacher = teacherFixture('first', info);
  const chosen = `W4-${teacher.suffix}-river-lamp`;
  const later = `W4-${teacher.suffix}-cloud-tree`;
  try {
    const cardPassword = await createTeacher(page, teacher);
    await signOut(page);
    await signIn(page, teacher.email, cardPassword);
    await expect(page).toHaveURL(/\/account\/password$/);
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toHaveText('Choose a new password');
    await expect(title).toBeFocused();
    await expect(page.getByLabel('Password on the card', { exact: true })).toBeVisible();
    await expect(page.locator('.app-navigation')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Change my password', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Cancel', exact: true })).toHaveCount(0);
    await page.goto('/teach');
    await expect(page).toHaveURL(/\/account\/password$/);
    await fillPassword(page, cardPassword, chosen);
    await savePassword(page);
    await expect(page.locator('.staff-password-done[role=status]')).toBeVisible();
    await expect(title).toHaveText('New password saved. Please destroy the card now.');
    await expect(title).toBeFocused();
    expect(mustChange(teacher.email)).toBe('f');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/teach$/);

    const change = page.getByRole('link', { name: 'Change my password', exact: true });
    await expect(change).toBeVisible();
    const box = await change.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await change.click();
    await expect(title).toHaveText('Change my password');
    await expect(page.getByLabel('Current password', { exact: true })).toBeVisible();
    await fillPassword(page, 'W4-this-is-not-current', later);
    await savePassword(page);
    await expect(page.getByRole('alert')).toHaveText('This is not the current password. Check it and try again.');
    await expect(page.locator('#current-password')).toBeFocused();
    await expect(page.locator('#current-password')).toHaveAttribute('aria-invalid', 'true');
    expect(mustChange(teacher.email)).toBe('f');
    await fillPassword(page, chosen, later);
    await savePassword(page);
    await expect(title).toHaveText(/^Password changed\./);
    await expect(title).toBeFocused();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/\/teach$/);
    await signOut(page);
    await signIn(page, teacher.email, chosen);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await signIn(page, teacher.email, later);
    await expect(page).toHaveURL(/\/teach$/);
  } finally {
    removeTeacher(teacher.email);
  }
});

test('C4 lost-phone order: Pause, then New card keeps the teacher paused and the new card cannot sign in', async ({ page }, info) => {
  const teacher = teacherFixture('paused', info);
  try {
    const firstCard = await createTeacher(page, teacher);
    // Start with a teacher who already chose a password, so New card must raise a cleared flag rather than merely
    // leave the first-sign-in flag true. No shared teacher password is changed.
    await signOut(page);
    await signIn(page, teacher.email, firstCard);
    await expect(page).toHaveURL(/\/account\/password$/);
    await fillPassword(page, firstCard, `W4-${teacher.suffix}-phone-password`);
    await savePassword(page);
    await expect(page.locator('.staff-password-done[role=status]')).toBeVisible();
    expect(mustChange(teacher.email)).toBe('f');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/teach$/);
    await signOut(page);
    await signIn(page, 'demo.admin.a@example.test', seedPassword);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/classes');
    const panel = await staffPanel(page);
    await expect(panel).toContainText('Keep it paused until this account has a new password, and for at least an hour after that');
    const row = panel.locator('.ops-staff-list > li').filter({ hasText: teacher.name });
    await expect(row.getByRole('button', { name: 'New card', exact: true })).toBeVisible();
    const confirms: string[] = [];
    page.on('dialog', dialog => { confirms.push(dialog.message()); void dialog.accept(); });
    await row.getByRole('button', { name: 'Pause account', exact: true }).click();
    await expect(row.locator('[data-status=paused]')).toBeVisible();
    await expect(row.getByRole('button', { name: 'Resume account', exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Pause again', exact: true })).toBeVisible();
    const ban = readLocalSql(`select extract(epoch from banned_until)::text from auth.users where email='${teacher.email}';`);
    expect(ban.length > 0).toBe(true);
    expect(readLocalSql(`select banned_until>now() from auth.users where email='${teacher.email}';`)).toBe('t');
    await row.getByRole('button', { name: 'New card', exact: true }).click();
    const card = panel.locator('.staff-card');
    await expect(card.getByRole('heading', { name: `New card for ${teacher.name}`, exact: true })).toBeFocused();
    const newCard = (await card.locator('code').textContent() ?? '').trim();
    expect(/^[A-HJ-NP-Z2-9]{12}$/.test(newCard) && newCard !== firstCard).toBe(true);
    await expect(row.locator('[data-status=paused]')).toBeVisible();
    expect(readLocalSql(`select extract(epoch from banned_until)::text from auth.users where email='${teacher.email}';`)).toBe(ban);
    expect(mustChange(teacher.email)).toBe('t');
    expect(confirms).toEqual([
      `Pause ${teacher.name}’s account? They cannot sign in until it is resumed.`,
      `Give ${teacher.name} a new card? The old password stops working and ${teacher.name} is signed out on every device.`,
    ]);
    await card.getByRole('button', { name: 'Clear card', exact: true }).click();
    await expect(card).toHaveCount(0);
    await signOut(page);
    await signIn(page, teacher.email, newCard);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    // The hour is a staff procedure, not an app timer. Do not model a real lost phone by resuming immediately:
    // this disposable teacher stays paused until cleanup. Resume/forced-change is covered by the local Edge gate.
  } finally {
    removeTeacher(teacher.email);
  }
});

test('pending card-password list: Retry is busy and disabled, then focuses the failed alert or successful heading with a ring', async ({ page }) => {
  const rpcPath = '**/rest/v1/rpc/staff_password_pending';
  let mode: 'fail' | 'held-failure' | 'held-success' = 'fail';
  let gate: { promise: Promise<void>; release: () => void } | undefined;
  const hold = () => {
    let release!: () => void;
    const promise = new Promise<void>(resolve => { release = resolve; });
    gate = { promise, release };
  };
  await page.route(rpcPath, async route => {
    const requestMode = mode;
    const requestGate = gate;
    if (requestMode !== 'fail') await requestGate!.promise;
    if (requestMode === 'held-success') await route.continue(); // the successful list comes from the real demo RPC
    else await route.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"W4_SYNTHETIC_READ_FAILURE","message":"Synthetic pending-list read failure"}' });
  });
  try {
    await signIn(page, 'demo.admin.a@example.test', seedPassword);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/classes');
    const panel = await staffPanel(page);
    const failure = panel.locator('.ops-staff-pending[role=alert]');
    const retry = failure.getByRole('button', { name: 'Try again', exact: true });
    await expect(failure).toContainText('Could not check who still has a card password.');
    await expect(retry).toBeEnabled();

    // With no cached list, Query refetch is pending: the initial error block is replaced by loading.
    // Once a list has loaded, a failed refresh keeps that cache and can retain a disabled Retry button.
    mode = 'held-failure'; hold();
    await retry.focus();
    await retry.press('Enter');
    await expect(failure).toHaveCount(0);
    await expect(panel.getByText('Checking who still has a card password…', { exact: true })).toBeVisible();
    gate!.release();
    await expect(retry).toBeEnabled();
    await visibleFocusRing(failure);
    mode = 'held-success'; hold();
    await retry.focus();
    await retry.press('Enter');
    await expect(failure).toHaveCount(0);
    gate!.release();
    await visibleFocusRing(panel.locator('.ops-staff-pending h3'));

    // Router navigation preserves the successful cached list. Its failed refresh takes the warm Retry path.
    mode = 'fail';
    const tabs = page.getByRole('navigation', { name: 'Operations pages', exact: true });
    await tabs.getByRole('link', { name: 'Calendar', exact: true }).click();
    await tabs.getByRole('link', { name: 'Classes', exact: true }).click();
    await staffPanel(page);
    await expect(retry).toBeEnabled();

    mode = 'held-failure'; hold();
    await retry.focus();
    await retry.press('Enter');
    await expect(retry).toBeDisabled();
    await expect(failure).toHaveAttribute('aria-busy', 'true');
    await expect(panel.getByText('Checking who still has a card password…', { exact: true })).toBeVisible();
    expect(await retry.evaluate(element => Number(getComputedStyle(element).opacity) < 1)).toBe(true);
    expect(await retry.evaluate(element => getComputedStyle(element).cursor)).toBe('progress');
    gate!.release();
    await expect(retry).toBeEnabled();
    await expect(failure).not.toHaveAttribute('aria-busy', 'true');
    await visibleFocusRing(failure);

    mode = 'held-success'; hold();
    await retry.focus();
    await retry.press('Enter');
    await expect(retry).toBeDisabled();
    await expect(failure).toHaveAttribute('aria-busy', 'true');
    gate!.release();
    const heading = panel.locator('.ops-staff-pending h3');
    await expect(heading).toHaveText(/^Still to change the card password \(\d+\)$/);
    await expect(failure).toHaveCount(0);
    await visibleFocusRing(heading);
    await expect(panel.getByText('Checking who still has a card password…', { exact: true })).toHaveCount(0);
  } finally {
    gate?.release();
    await page.unroute(rpcPath);
  }
});
