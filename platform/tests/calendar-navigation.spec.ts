import { openSignIn } from './support/sign-in';
import { capture } from './review/support';
import { expect, test } from '@playwright/test';
import { seedPassword } from './support/local-db';
import { routeKeyset } from './support/keyset-mock';
import { opaqueCode } from '../apps/web/src/features/operations/dayLanesModel';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Response-only fixture: no DB rows are created, so the month never depends
// on the seed's current Saturday schedule or local clock.
const fixtureMonth = '2034-05';
const fixtureDay = '2034-05-06';
const fixtureClass = 'c1000000-0000-4000-8000-000000000001';
const fixtureTeacher = '00000000-0000-4000-8000-000000000002';
// Day cards show the class code (63d24df6); the seed class has none, so the opaque C-code stands in.
const fixtureCard = { hasText: opaqueCode('C', fixtureClass) };
const fixtureSession = { id: '5fca0000-0000-4000-8000-000000000001', class_id: fixtureClass,
  teacher_id: fixtureTeacher, room_id: null, starts_at: `${fixtureDay}T03:00:00Z`, ends_at: `${fixtureDay}T04:30:00Z`, status: 'scheduled', course_levels: [] };
const respondMonth = (route: import('@playwright/test').Route) => route.fulfill({ status: 200,
  headers: { 'content-range': '0-0/1' }, contentType: 'application/json', body: JSON.stringify([fixtureSession]) });

test('text fallback month box accepts sequential partial typing without committing invalid dates', async ({ page }) => {
  await page.addInitScript(() => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type')!;
    Object.defineProperty(HTMLInputElement.prototype, 'type', {
      configurable: true, enumerable: descriptor.enumerable,
      get() { return descriptor.get!.call(this); },
      set(value: string) { descriptor.set!.call(this, value === 'month' ? 'text' : value); },
    });
  });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  await page.goto('/admin/calendar');
  const month = page.getByLabel('Calendar month', { exact: true });
  const committedHeading = await page.locator('.session-calendar h2').innerText();
  // Simulate an engine without native month input support before app startup.
  await expect(month).toHaveAttribute('type', 'text');
  await month.fill('');
  await month.pressSequentially('2034-0');
  await expect(month).toHaveValue('2034-0');
  await expect(page.locator('.session-calendar h2')).toHaveText(committedHeading);
  await month.pressSequentially('5');
  await expect(month).toHaveValue(fixtureMonth);
  await expect(page.locator('.session-calendar h2')).toContainText('May 2034');
  await month.fill('2034-1');
  await expect(month).toHaveValue('2034-1');
  await month.blur();
  await expect(month).toHaveValue(fixtureMonth);
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(month).toHaveValue('2034-06');
  let failJuly = true;
  await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
    if (route.request().postDataJSON()?.p_from !== '2034-06-30T17:00:00.000Z') return route.continue();
    if (failJuly) return route.fulfill({ status: 503, json: { code: 'temporary_failure', message: 'Synthetic unavailable month' } });
    return route.fulfill({ json: [] });
  });
  await month.fill('2034-07');
  const retry = page.getByRole('button', { name: 'Try again', exact: true });
  await expect(retry).toBeVisible();
  failJuly = false;
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(month).toHaveAttribute('type', 'text');
  await expect(month).toBeFocused();
  await expect(page.locator('.ops-calendar-recovered')).toContainText('Calendar updated');
});

test('first-load calendar Retry restores focus only after data mounts, including a second failed attempt', async ({ page }) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  let failMetadata = true;
  await page.route('**/rest/v1/classes**', async route => {
    if (route.request().method() === 'GET' && failMetadata)
      return route.fulfill({ status: 503, json: { code: 'temporary_failure', message: 'Synthetic initial metadata failure' } });
    return route.continue();
  });
  await page.goto('/admin/calendar');
  const retry = page.getByRole('button', { name: 'Try again', exact: true });
  await expect(retry).toBeVisible();
  await expect(retry).toBeFocused();
  await retry.click();
  await expect(retry).toBeVisible();
  await expect(retry).toBeFocused();
  failMetadata = false;
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(page.getByLabel('Calendar month', { exact: true })).toBeFocused();
  await expect(page.locator('.ops-calendar-recovered')).toContainText('Calendar updated');
});

test('a selected session removed by a successful refresh closes details and returns focus to its date', async ({ page, context }) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  let removeSession = false;
  let refreshed = 0;
  await routeKeyset(page, '**/rest/v1/rpc/get_calendar_sessions**', async route => {
    if (route.request().postDataJSON()?.p_from !== '2034-04-30T17:00:00.000Z') return route.continue();
    if (removeSession) { refreshed++; return route.fulfill({ json: [] }); }
    return respondMonth(route);
  });
  await page.goto('/admin/calendar');
  await page.getByLabel('Calendar month', { exact: true }).fill(fixtureMonth);
  const date = page.locator(`.calendar-day:has(time[datetime="${fixtureDay}"]) .calendar-date`);
  await date.click();
  await page.locator('.dense-day-session').filter(fixtureCard).first().click();
  const dialog = page.locator('dialog[aria-labelledby="calendar-session-title"]');
  await expect(dialog).toBeVisible();
  removeSession = true;
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => refreshed).toBeGreaterThan(0);
    await expect(dialog).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again', exact: true })).toHaveCount(0);
    await expect(page.locator('.calendar-day-controls input')).toBeFocused();
  } finally { await context.setOffline(false); }
});

test('metadata refresh failure explains disabled Manage controls inside an open session dialog', async ({ page, context }) => {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  await routeKeyset(page, '**/rest/v1/rpc/get_calendar_sessions**', async route => {
    if (route.request().postDataJSON()?.p_from === '2034-04-30T17:00:00.000Z') return respondMonth(route);
    return route.continue();
  });
  await page.goto('/admin/calendar');
  await page.getByLabel('Calendar month', { exact: true }).fill(fixtureMonth);
  await page.locator(`.calendar-day:has(time[datetime="${fixtureDay}"]) .calendar-date`).click();
  await page.locator('.dense-day-session').filter(fixtureCard).first().click();
  const dialog = page.locator('dialog[aria-labelledby="calendar-session-title"]');
  await expect(dialog).toBeVisible();
  const start = dialog.locator('input[name="start"]');
  await start.fill('2034-05-06T10:30');
  let failMetadata = true;
  let failures = 0;
  await routeKeyset(page, '**/rest/v1/classes**', async route => {
    if (route.request().method() === 'GET' && failMetadata) { failures++; return route.fulfill({ status: 503, json: { code: 'temporary_failure', message: 'Synthetic metadata failure' } }); }
    return route.continue();
  });
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => failures).toBeGreaterThan(0);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.ops-calendar-dialog-unavailable')).toContainText('Operations are unavailable');
    await expect(dialog.getByRole('button', { name: 'Check changes and conflicts', exact: true })).toBeDisabled();
    await expect(start).toHaveValue('2034-05-06T10:30');
    await expect(dialog.getByRole('button', { name: 'Close details', exact: true })).toBeEnabled();
    failMetadata = false;
    await dialog.getByRole('button', { name: 'Close details', exact: true }).click();
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(page.locator('.ops-calendar-recovered')).toContainText('Calendar updated');
  } finally { await context.setOffline(false); }
});

test('calendar keeps filters and an unsaved room through month loading, failure and retry', async ({ page }, info) => {
  test.setTimeout(90_000);
  // Read-only synthetic demo account. No fixture creation or school-data writes.
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  await page.goto('/admin/calendar');

  const month = page.getByLabel('Calendar month', { exact: true });
  const filters = page.locator('.calendar-filters');
  const classFilter = filters.getByRole('combobox', { name: 'Class', exact: true });
  const teacherFilter = filters.getByRole('combobox', { name: 'Teacher', exact: true });
  const search = page.getByRole('searchbox', { name: 'Find a class' });
  const roomManager = page.locator('.room-manager');
  // The room manager edits catalogue rooms; an unsaved capacity is the draft that must survive.
  const roomDraft = roomManager.locator('input[name="capacity"]');
  const roomSave = roomManager.locator('button[type="submit"]');
  const exportMonth = page.getByRole('button', { name: 'Export this month', exact: true });
  const classId = fixtureClass;
  const teacherId = fixtureTeacher;
  await expect(month).toBeEnabled();
  if (info.project.name === 'phone') expect((await month.boundingBox())!.width).toBeGreaterThanOrEqual(180);
  await classFilter.selectOption(classId);
  await teacherFilter.selectOption(teacherId);
  await search.fill('Keep this class search');
  await roomManager.locator('summary').click();
  await roomDraft.fill('37');

  const assertRetained = async () => {
    await expect(classFilter).toHaveValue(classId);
    await expect(teacherFilter).toHaveValue(teacherId);
    await expect(search).toHaveValue('Keep this class search');
    await expect(roomManager).toHaveAttribute('open', '');
    await expect(roomDraft).toHaveValue('37');
  };
  let releaseDelay!: () => void;
  const delay = new Promise<void>(resolve => { releaseDelay = resolve; });
  let notifyRequest!: () => void;
  const requested = new Promise<void>(resolve => { notifyRequest = resolve; });
  let failNextMonth = true;
  const endpoint = '**/rest/v1/rpc/get_calendar_sessions**';
  await routeKeyset(page, endpoint, async route => {
    const from = route.request().postDataJSON()?.p_from;
    if (from === '2034-04-30T17:00:00.000Z') {
      notifyRequest();
      await delay;
      await respondMonth(route);
    } else if (from === '2034-05-31T17:00:00.000Z' && failNextMonth) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'temporary_failure', message: 'Synthetic calendar read failure' }) });
    } else {
      await route.continue();
    }
  });

  try {
    // A genuinely uncached month must retain the existing component tree while it loads.
    await month.fill('2034-05');
    await requested;
    await expect(month).toHaveValue('2034-05');
    await expect(exportMonth).toBeDisabled();
    await expect(page.locator('.dense-day-total')).not.toContainText('0 sessions');
    await expect(page.locator('.dense-day-empty')).toHaveCount(0);
    await expect(roomSave).toBeDisabled();
    await expect(month).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Next month' })).toBeEnabled();
    await expect(month).toBeFocused();
    await expect(page.locator('.dense-day-result-line')).toContainText('Loading school operations');
    await assertRetained();
    releaseDelay();
    await expect(exportMonth).toBeEnabled();
    await expect(page.locator(`.calendar-date time[datetime="${fixtureDay}"]`)).toBeVisible();
    await assertRetained();

    // A failed month stays disabled until an explicit retry succeeds; no stale export or save.
    await month.fill('2034-06');
    const error = page.locator('.ops-page [role="alert"]').filter({ has: page.getByRole('button', { name: 'Try again', exact: true }) });
    await expect(error).toBeVisible({ timeout: 20_000 });
    await expect(month).toHaveValue('2034-06');
    await expect(exportMonth).toBeDisabled();
    await expect(page.locator('.dense-day-total')).not.toContainText('0 sessions');
    await expect(page.locator('.dense-day-empty')).toHaveCount(0);
    await expect(page.locator('.dense-day-result-line')).toContainText('Operations are unavailable');
    await expect(month).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeEnabled();
    await expect(roomSave).toBeDisabled();
    await assertRetained();
    await page.screenshot({ path: info.outputPath('calendar-month-failure-retains-draft.png'), fullPage: true });
    if (process.env.REVIEW_DIR) await capture(page, info, { id: "08-month-unavailable", title: "Calendar: failed month keeps your work", check: "The failed month says unavailable. Class/teacher filters, search and the unsaved room remain. Retry is visible; unknown totals are not shown as zero." });
    failNextMonth = false;
    await error.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(error).toHaveCount(0);
    await expect(exportMonth).toBeEnabled();
    await expect(roomDraft).toBeEnabled();
    await expect(roomSave).toBeEnabled();
    await expect(month).toBeFocused();
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeEnabled();
    await assertRetained();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('calendar-month-retry-preserves-draft.png'), fullPage: true });
    if (process.env.REVIEW_DIR) await capture(page, info, { id: "09-month-retry", title: "Calendar: retry keeps the same draft", check: "After Retry, the form is usable again and its unsaved name, filters and search remain. Empty June is a verified result for the intercepted test month." });
  } finally {
    releaseDelay();
    await page.unroute(endpoint).catch(() => {});
  }
});

test('calendar details release the modal when a reconnect read fails so retry stays reachable', async ({ page, context }, info) => {
  test.setTimeout(90_000);
  // Read-only synthetic demo account. Offline/reconnect uses the app's actual
  // query lifecycle; window focus deliberately does not refetch in this app.
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  const endpoint = '**/rest/v1/rpc/get_calendar_sessions**';
  let failRead = false;
  let failedRequests = 0;
  await routeKeyset(page, endpoint, async route => {
    const from = route.request().postDataJSON()?.p_from;
    if (from === '2034-04-30T17:00:00.000Z') {
      if (failRead) {
        failedRequests++;
        await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'temporary_failure', message: 'Synthetic calendar read failure' }) });
      } else await respondMonth(route);
    } else await route.continue();
  });
  await page.goto('/admin/calendar?class=c1000000-0000-4000-8000-000000000001');
  const month = page.getByLabel('Calendar month', { exact: true });
  await expect(month).toBeEnabled();
  await month.fill(fixtureMonth);
  await page.locator(`.calendar-date:has(time[datetime="${fixtureDay}"])`).click();
  await page.locator('.dense-day-session').filter(fixtureCard).first().click();
  const dialog = page.locator('.calendar-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close details', exact: true })).toBeVisible();

  failRead = true;
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => failedRequests).toBeGreaterThan(0);
    const error = page.locator('.ops-page [role="alert"]').filter({ has: page.getByRole('button', { name: 'Try again', exact: true, includeHidden: true }) });
    await expect(error).toBeVisible();
    // Reproduced before the fix: the native modal stayed open with no text or
    // Close button, making the underlying retry impossible to tap on a phone.
    await expect(dialog).not.toBeVisible();
    await expect(error.getByRole('button', { name: 'Try again' })).toBeFocused();
    await expect(page.locator('.dense-day-result-line')).toContainText('Operations are unavailable');
    await page.screenshot({ path: info.outputPath('calendar-reconnect-failure-reachable-retry.png'), fullPage: true });
    failRead = false;
    await error.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(error).toHaveCount(0);
    await expect(page.locator('.calendar-day-controls input')).toBeEnabled();
    await page.locator('.dense-day-session').filter(fixtureCard).first().click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close details', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close details', exact: true }).click();
    await expect(dialog).not.toBeVisible();
  } finally {
    await context.setOffline(false).catch(() => {});
    await page.unroute(endpoint).catch(() => {});
  }
});

test('an unresolved class link stays visible and choosing All clears its calendar filter', async ({ page }, info) => {
  test.setTimeout(90_000);
  // The unknown UUID is only a URL filter. No class or fixture is created.
  const linkedClass = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  const endpoint = '**/rest/v1/rpc/get_calendar_sessions**';
  await routeKeyset(page, endpoint, async route => {
    if (route.request().postDataJSON()?.p_from === '2034-04-30T17:00:00.000Z') await respondMonth(route);
    else await route.continue();
  });
  await page.goto(`/admin/calendar?class=${linkedClass}`);
  await expect(page.getByLabel('Calendar month', { exact: true })).toBeEnabled();
  await page.getByLabel('Calendar month', { exact: true }).fill(fixtureMonth);
  const classFilter = page.locator('.calendar-filters').getByRole('combobox', { name: 'Class', exact: true });
  await expect(classFilter).toHaveValue(linkedClass);
  await expect(classFilter.locator('option:checked')).toHaveText('Class from link');
  await expect(page.locator('.calendar-date-count')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('calendar-unresolved-class-link-visible.png'), fullPage: true });

  await classFilter.selectOption({ label: 'All' });
  await expect(classFilter).toHaveValue('');
  await expect(classFilter.locator('option:checked')).toHaveText('All');
  await page.locator(`.calendar-date:has(time[datetime="${fixtureDay}"])`).click();
  await expect(page.locator('.dense-day-session').filter(fixtureCard).first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('calendar-cleared-class-link-shows-seeded-classes.png'), fullPage: true });
  await page.unroute(endpoint);
});

test('failed metadata refresh retains month, filters and an unsaved room draft', async ({ page, context }, info) => {
  test.setTimeout(90_000);
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  const sessionEndpoint = '**/rest/v1/rpc/get_calendar_sessions**';
  await routeKeyset(page, sessionEndpoint, async route => {
    if (route.request().postDataJSON()?.p_from === '2034-04-30T17:00:00.000Z') await respondMonth(route);
    else await route.continue();
  });
  await page.goto('/admin/calendar');
  const month = page.getByLabel('Calendar month', { exact: true });
  await month.fill(fixtureMonth);
  await expect(page.locator(`.calendar-date-count`)).toHaveCount(1);
  const classFilter = page.locator('.calendar-filters').getByRole('combobox', { name: 'Class', exact: true });
  await classFilter.selectOption(fixtureClass);
  const roomManager = page.locator('.room-manager');
  await roomManager.locator('summary').click();
  const roomDraft = roomManager.locator('input[name="capacity"]');
  await roomDraft.fill('37');
  let failMetadata = true;
  let failures = 0;
  const metadataEndpoint = '**/rest/v1/classes**';
  await routeKeyset(page, metadataEndpoint, async route => {
    if (failMetadata) {
      failures++;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'temporary_failure', message: 'Synthetic metadata failure' }) });
    } else await route.continue();
  });
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => failures).toBeGreaterThan(0);
    const retry = page.getByRole('button', { name: 'Try again', exact: true });
    await expect(retry).toBeVisible();
    await expect(month).toHaveValue(fixtureMonth);
    await expect(month).toBeEnabled();
    await expect(classFilter).toHaveValue(fixtureClass);
    await expect(roomDraft).toHaveValue('37');
    await expect(roomDraft).toBeDisabled();
    await expect(page.locator('.dense-day-result-line')).toContainText('Operations are unavailable');
    if (process.env.REVIEW_DIR) await capture(page, info, { id: '10-metadata-unavailable', title: 'Metadata retry keeps the draft', check: 'After a school-metadata refresh fails, the month and filters remain, the unsaved room capacity is retained but cannot be submitted, and Retry is available. Month navigation still works.' });
    failMetadata = false;
    await retry.click();
    await expect(retry).toHaveCount(0);
    await expect(roomDraft).toBeEnabled();
    await expect(roomDraft).toHaveValue('37');
    await expect(classFilter).toHaveValue(fixtureClass);
    await expect(month).toBeFocused();
  } finally {
    await context.setOffline(false).catch(() => {});
    await page.unroute(metadataEndpoint).catch(() => {});
    await page.unroute(sessionEndpoint).catch(() => {});
  }
});
