import { openSignIn } from './support/sign-in';
import { expect, test, type Page } from '@playwright/test';
import { routeKeyset } from './support/keyset-mock';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const classId = 'ed240000-0000-4000-8000-000000000001';
const sessionId = 'ed241000-0000-4000-8000-000000000001';
const syntheticClass = { id: classId, org_id: org, teacher_id: teacher, name: 'Synthetic focus class', status: 'active' };
const syntheticSession = { id: sessionId, org_id: org, class_id: classId, teacher_id: teacher,
  starts_at: '2018-05-04T03:00:00Z', ends_at: '2018-05-04T04:00:00Z', status: 'scheduled', unscheduled: false, room_id: null };

async function login(page: Page, email: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(email.includes('admin') ? /\/admin$/ : /\/teach$/);
}

test('recovering a selected report focuses its note instead of the unrelated class filter', async ({ page, context }, info) => {
  await login(page, 'demo.teacher.a@example.test');
  const blockedWrites: string[] = [];
  let failMetadata = false;
  let failures = 0;
  const rows: Record<string, Record<string, unknown>[]> = {
    classes: [syntheticClass], sessions: [syntheticSession], profiles: [], user_roles: [], class_members: [],
    student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
    class_lesson_access: [], lesson_progress: [], rooms: [], teaching_logs: [], attendance: [],
    pay_rates: [], payouts: [], audit_log: [],
  };
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const req = route.request();
    const url = new URL(req.url());
    const table = url.pathname.split('/').pop() ?? '';
    if (table === 'get_teaching_context') return route.fulfill({ json: { classes: [syntheticClass], profiles: [], class_members: [] } });
    // Only paged operations reads: Auth also selects profiles/roles, and empty
    // fixture tables must not replace its single-row account reads on navigation.
    // Sessions use named columns to exclude private cancellation reasons.
    if (req.method() === 'GET' && url.searchParams.has('select') && url.searchParams.has('order') && url.searchParams.has('limit')) {
      if (table === 'classes' && failMetadata) {
        failures++;
        return route.fulfill({ status: 503, json: { code: 'synthetic_failure', message: 'Synthetic metadata failure' } });
      }
      if (table in rows) return route.fulfill({ json: rows[table] });
    }
    if (req.method() === 'GET' || req.method() === 'HEAD' || table === 'platform_health') return route.continue();
    blockedWrites.push(url.pathname);
    return route.abort();
  });
  await page.route('**/functions/v1/**', route => { blockedWrites.push(new URL(route.request().url()).pathname); return route.abort(); });
  await page.goto(`/teach/logs?class=${classId}`);
  const note = page.locator('.report-picked textarea[name="note"]');
  await expect(note).toBeVisible();
  failMetadata = true;
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => failures).toBeGreaterThan(0);
    const retry = page.getByRole('button', { name: 'Try again', exact: true });
    await expect(retry).toBeVisible();
    await expect(page.locator('.ops-refresh-error')).toHaveCSS('border-left-style', 'solid');
    if (info.project.name === 'phone') await page.screenshot({ path: info.outputPath('ops-refresh-error-phone.png'), fullPage: true });
    failMetadata = false;
    await retry.click();
    await expect(retry).toHaveCount(0);
    await expect(note).toBeFocused();
    expect(blockedWrites).toEqual([]);
  } finally { await context.setOffline(false); }
});

test('changing month during an older retry leaves the new month retry usable', async ({ page }) => {
  await login(page, 'demo.admin.a@example.test');
  let juneCalls = 0;
  let julyCalls = 0;
  let allowJuly = false;
  let releaseJune = () => {};
  const heldJune = new Promise<void>(resolve => { releaseJune = resolve; });
  await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
    const from = route.request().postDataJSON()?.p_from;
    if (from === '2034-05-31T17:00:00.000Z') {
      juneCalls++;
      if (juneCalls === 1) return route.fulfill({ status: 503, json: { code: 'synthetic_failure', message: 'June unavailable' } });
      await heldJune;
      return route.fulfill({ json: [] });
    }
    if (from === '2034-06-30T17:00:00.000Z') {
      julyCalls++;
      return allowJuly ? route.fulfill({ json: [] }) : route.fulfill({ status: 503, json: { code: 'synthetic_failure', message: 'July unavailable' } });
    }
    return route.continue();
  });
  try {
    await page.goto('/admin/calendar');
    const month = page.getByLabel('Calendar month', { exact: true });
    await expect(month).toBeEnabled();
    await month.fill('2034-06');
    const retry = page.getByRole('button', { name: 'Try again', exact: true });
    await expect(retry).toBeVisible();
    await retry.click();
    await expect.poll(() => juneCalls).toBe(2);
    await month.fill('2034-07');
    await expect.poll(() => julyCalls).toBe(1);
    await expect(retry).toBeVisible();
    // The previous month's held request must not disable Retry for this month.
    await expect(retry).toBeEnabled();
    allowJuly = true;
    await retry.click();
    await expect.poll(() => julyCalls).toBe(2);
    await expect(retry).toHaveCount(0);
    await expect(month).toHaveValue('2034-07');
    releaseJune();
  } finally { releaseJune(); }
});

test('initial calendar month stays inside the supported range when the device clock is outside it', async ({ page }) => {
  await login(page, 'demo.admin.a@example.test');
  await page.route('**/rest/v1/rpc/get_calendar_sessions**', route => route.fulfill({ json: [] }));
  await page.evaluate(() => { Date.now = () => Date.UTC(2150, 0, 15); });
  await page.locator('a[href="/admin/calendar"]').first().click();
  await expect(page.getByLabel('Calendar month', { exact: true })).toHaveValue('2100-12');
  await page.locator('a[href="/admin/classes"]').first().click();
  await page.evaluate(() => { Date.now = () => Date.UTC(1960, 0, 15); });
  await page.locator('a[href="/admin/calendar"]').first().click();
  await expect(page.getByLabel('Calendar month', { exact: true })).toHaveValue('1970-01');
});

test('an open session dialog announces a metadata outage inside the modal', async ({ page, context }) => {
  await login(page, 'demo.admin.a@example.test');
  const meeting = { id: 'ed241000-0000-4000-8000-000000000002', org_id: org,
    class_id: 'c1000000-0000-4000-8000-000000000001', teacher_id: teacher,
    starts_at: '2034-05-12T03:00:00Z', ends_at: '2034-05-12T04:00:00Z',
    status: 'scheduled', room_id: null };
  await routeKeyset(page, '**/rest/v1/rpc/get_calendar_sessions**', route => {
    const from = route.request().postDataJSON()?.p_from;
    return from === '2034-04-30T17:00:00.000Z' ? route.fulfill({ json: [meeting] }) : route.continue();
  });
  await page.goto('/admin/calendar');
  await page.getByLabel('Calendar month', { exact: true }).fill('2034-05');
  await page.locator('.calendar-date:has(time[datetime="2034-05-12"])').click();
  await page.locator('.dense-day-session').first().click();
  const dialog = page.locator('.calendar-dialog');
  await expect(dialog).toBeVisible();
  let failures = 0;
  await routeKeyset(page, '**/rest/v1/classes**', route => {
    failures++;
    return route.fulfill({ status: 503, json: { code: 'synthetic_failure', message: 'Synthetic metadata outage' } });
  });
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => failures).toBeGreaterThan(0);
    const metadataAlert = dialog.locator('.ops-calendar-dialog-unavailable');
    await expect(metadataAlert).toBeVisible();
    await expect(metadataAlert).toHaveAttribute('role', 'alert');
    await expect(metadataAlert).toContainText('Operations are unavailable right now.');
  } finally { await context.setOffline(false); }
});
