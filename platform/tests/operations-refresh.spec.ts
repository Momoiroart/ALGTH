import { openSignIn } from './support/sign-in';
import { expect, test } from '@playwright/test';
import { routeKeyset } from './support/keyset-mock';
import { customReportButton } from './support/report-buttons';

// All operation reads/writes here are intercepted. Authentication uses only the
// seeded local teacher; this test never creates a class in the shared database.
for (const { simulateReadFailure, newClass } of [
  { simulateReadFailure: false, newClass: false },
  { simulateReadFailure: true, newClass: false },
  { simulateReadFailure: true, newClass: true },
]) test(`a committed urgent ${newClass ? 'new class with missing metadata' : 'booking'} opens its report${simulateReadFailure ? ' after a failed refresh without duplicate creation' : ' after a successful refresh'}`, async ({ page }) => {
  const me = '00000000-0000-4000-8000-000000000002';
  const org = '11111111-1111-4111-8111-111111111111';
  const classId = newClass ? 'ed150000-0000-4000-8000-000000000002' : 'ed150000-0000-4000-8000-000000000001';
  const className = newClass ? 'Synthetic new refresh class' : 'Synthetic refresh class';
  const savedClass = { id: classId, org_id: org, name: className, teacher_id: me, status: 'active', needs_admin_review: newClass };
  const classes = newClass ? [] as typeof savedClass[] : [savedClass];
  const sessions: Record<string, unknown>[] = [];
  let failRead = false;
  let readsFailed = 0;
  let creates = 0;
  let rejectNextCreate = false;
  const attempts: { rpc: string; args: Record<string, unknown> }[] = [];
  const blockedWrites: string[] = [];
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (req.method() === 'GET') {
      if (path.endsWith('/classes')) {
        if (failRead) { readsFailed++; return route.fulfill({ status: 503, json: { message: 'Synthetic refresh failure' } }); }
        return route.fulfill({ json: classes });
      }
      if (path.endsWith('/sessions')) return route.fulfill({ json: sessions });
      if (['/class_members', '/attendance', '/teaching_logs'].some(p => path.endsWith(p))) return route.fulfill({ json: [] });
      return route.continue();
    }
    if (path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes, profiles: [], class_members: [] } });
    if (path.endsWith('/rpc/create_unscheduled_session') || path.endsWith('/rpc/create_unscheduled_class_session')) {
      const args = req.postDataJSON();
      attempts.push({ rpc: path.split('/').at(-1)!, args });
      if (rejectNextCreate) { rejectNextCreate = false; return route.fulfill({ status: 403, json: { code: '42501', message: 'Synthetic write denial' } }); }
      creates++;
      if (newClass) classes.push(savedClass);
      const session = { id: 'ed151000-0000-4000-8000-000000000001', class_id: classId, org_id: org,
        teacher_id: me, created_by: me, status: 'scheduled', unscheduled: true,
        starts_at: args.p_starts_at, ends_at: new Date(Date.parse(args.p_starts_at) + args.p_minutes * 60_000).toISOString(),
        kind: 'group', pay_kind: 'regular', course_levels: [], room_id: null };
      sessions.push(session);
      failRead = simulateReadFailure;
      return route.fulfill({ json: session });
    }
    if (req.method() === 'HEAD' || path.endsWith('/rpc/platform_health')) return route.continue();
    blockedWrites.push(path);
    return route.abort();
  });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/logs');
  if (newClass) await expect(page.locator('.report-picker').first().locator(`option[value="${classId}"]`)).toHaveCount(0);
  await customReportButton(page).click();
  const dialog = page.locator('.report-dialog[open]');
  if (newClass) {
    await expect(dialog.locator('input[name="class-mode"][value="new"]')).toBeChecked();
    await dialog.locator('input[name="class-name"]').fill(className);
  }
  await dialog.locator('input[name="date"]').fill('2018-05-04');
  await dialog.locator('input[name="time"]').fill('10:00');
  await dialog.locator('button.primary').click();
  if (simulateReadFailure) {
    await expect.poll(() => readsFailed).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await expect(page.locator('.ops-refresh-error')).toContainText('Could not refresh the list');
    await expect(page.locator('.ops-page')).not.toContainText('Nothing partial was saved');
    await expect(page.locator('.report-picker').first()).toBeVisible();
    await expect(customReportButton(page)).toBeDisabled();
    await expect(page.locator('.report-picker').first().locator('select')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeEnabled();
    if (newClass) {
      // The commit succeeded but neither new class nor meeting is in the last
      // successful query. Recovery must preserve the returned IDs until Retry.
      await expect(page.locator('.report-picker').first().locator(`option[value="${classId}"]`)).toHaveCount(0);
      await expect(page.locator('.report-picked details')).toHaveCount(0);
      await expect(dialog).not.toBeVisible();
    }
    expect(creates).toBe(1);
    failRead = false;
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
  }
  await expect(page.locator('.report-picked textarea[name="note"]')).toBeVisible();
  await expect(page.locator('.report-picked')).toContainText(className);
  await expect(page.locator('.ops-message')).toHaveText('Saved');
  await expect(page.locator('.ops-page')).not.toContainText('Nothing partial was saved');
  expect(creates).toBe(1);
  await expect(customReportButton(page)).toBeEnabled();
  await expect(page.locator('.report-picker').first().locator('select')).toBeEnabled();
  if (newClass) {
    await expect(page.locator('.report-picker').first().locator('select')).toHaveValue(classId);
    const recoveredReport = page.locator('.report-picked details[data-session-id="ed151000-0000-4000-8000-000000000001"]');
    await expect(recoveredReport).toHaveCount(1);
    await expect(recoveredReport).toHaveAttribute('open', '');
    await expect(recoveredReport.locator('.report-class-pending')).toBeVisible();
    expect(attempts).toEqual([{ rpc: 'create_unscheduled_class_session', args: {
      p_name: className, p_starts_at: '2018-05-04T03:00:00.000Z', p_minutes: 90, p_room: null,
    } }]);
    await recoveredReport.locator('textarea[name="note"]').fill('Recovered without creating a second class');
    await expect(recoveredReport.locator('textarea[name="note"]')).toHaveValue('Recovered without creating a second class');
  }
  if (!simulateReadFailure) {
    rejectNextCreate = true;
    await customReportButton(page).click();
    const failedDialog = page.locator('.report-dialog[open]');
    await failedDialog.locator('input[name="date"]').fill('2018-05-05');
    await failedDialog.locator('input[name="time"]').fill('10:00');
    await failedDialog.locator('button.primary').click();
    await expect(failedDialog.locator('[role="alert"]')).toBeVisible();
    await expect(failedDialog.locator('[role="alert"]')).toContainText('Your entries are still in the form');
    await expect(page.locator('.ops-message')).toHaveCount(0);
    await failedDialog.locator('.report-dialog-close').click();
    await expect(page.locator('.ops-message')).toHaveCount(0);
    expect(creates).toBe(1);
  }
  expect(blockedWrites).toEqual([]);
});

test('a failed background refresh releases the urgent dialog and keeps its draft for reopening', async ({ page, context }) => {
  let failed = false;
  let reads = 0;
  let writes = 0;
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (req.method() === 'GET') {
      if (path.endsWith('/classes')) {
        reads++;
        return failed ? route.fulfill({ status: 503, json: { message: 'Synthetic read failure' } }) : route.fulfill({ json: [] });
      }
      if (['/sessions', '/teaching_logs', '/class_members', '/attendance'].some(p => path.endsWith(p))) return route.fulfill({ json: [] });
      return route.continue();
    }
    if (path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], profiles: [], class_members: [] } });
    if (req.method() === 'HEAD' || path.endsWith('/rpc/platform_health')) return route.continue();
    writes++;
    return route.abort();
  });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/logs');
  await customReportButton(page).click();
  const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
  await dialog.locator('input[name="class-name"]').fill('Synthetic draft to keep');
  await dialog.locator('input[name="date"]').fill('2018-05-04');
  const before = reads;
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    failed = true;
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => reads).toBeGreaterThan(before);
    const retry = page.getByRole('button', { name: 'Try again', exact: true });
    await expect(retry).toBeVisible({ timeout: 20_000 });
    await expect(dialog).not.toBeVisible();
    await expect(retry).toBeFocused();
    failed = false;
    await retry.click();
    await expect(customReportButton(page)).toBeEnabled();
    await customReportButton(page).click();
    await expect(dialog.locator('input[name="class-name"]')).toHaveValue('Synthetic draft to keep');
    await expect(dialog.locator('input[name="date"]')).toHaveValue('2018-05-04');
    expect(writes).toBe(0);
  } finally { await context.setOffline(false); }
});
