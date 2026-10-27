import { openSignIn } from './support/sign-in';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { routeKeyset } from './support/keyset-mock';
import { customReportButton } from './support/report-buttons';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const historicalClass = 'ed140000-0000-4000-8000-000000000001';
const currentClass = 'ed140000-0000-4000-8000-000000000002';
const archivedClass = 'ed140000-0000-4000-8000-000000000003';
const oldSession = 'ed141000-0000-4000-8000-000000000001';
const pendingSession = 'ed141000-0000-4000-8000-000000000002';
const org = '11111111-1111-4111-8111-111111111111';

async function openReadFixture(page: Page, role: 'teacher' | 'admin', assigned = false) {
  const me = `00000000-0000-4000-8000-00000000000${role === 'teacher' ? 2 : 1}`;
  const otherTeacher = '00000000-0000-4000-8000-000000000003';
  const state = { assigned, classReads: 0, blockedWrites: [] as string[] };
  const classes = () => [
    { id: historicalClass, org_id: org, name: 'Synthetic historical class', teacher_id: otherTeacher, status: 'active' },
    { id: archivedClass, org_id: org, name: 'Synthetic archived class', teacher_id: me, status: 'archived' },
    ...(assigned ? [{ id: currentClass, org_id: org, name: 'Synthetic current class', teacher_id: state.assigned ? me : otherTeacher, status: 'active' }] : []),
  ];
  const sessions = [oldSession, pendingSession].map((id, index) => ({
    id, org_id: org, class_id: historicalClass, teacher_id: me, status: 'scheduled',
    starts_at: `2018-05-0${index + 4}T03:00:00Z`, ends_at: `2018-05-0${index + 4}T04:00:00Z`,
    unscheduled: false,
  }));
  const logs = [{
    id: 'ed142000-0000-4000-8000-000000000001', org_id: org, session_id: oldSession, author_id: me,
    status: 'approved', created_at: '2018-05-04T05:00:00Z', present: 0, total: 0, lessons: [], note: 'Synthetic historical report',
  }];
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      if (path.endsWith('/classes')) { state.classReads++; return route.fulfill({ json: classes() }); }
      if (path.endsWith('/sessions')) return route.fulfill({ json: sessions });
      if (path.endsWith('/teaching_logs')) return route.fulfill({ json: logs });
      if (path.endsWith('/class_members') || path.endsWith('/attendance')) return route.fulfill({ json: [] });
      return route.continue();
    }
    if (path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: classes(), profiles: [], class_members: [] } });
    if (request.method() === 'HEAD' || path.endsWith('/rpc/platform_health')) return route.continue();
    state.blockedWrites.push(path);
    await route.abort();
  });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(`demo.${role}.a@example.test`);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(role === 'admin' ? /\/admin$/ : /\/teach$/);
  await page.goto(role === 'admin' ? '/admin/logs' : '/teach/logs');
  await expect(page.locator('.report-picker select').first()).toBeVisible();
  return state;
}

async function captureNoClasses(page: Page, info: TestInfo, locale: 'en' | 'th') {
  const dir = process.env.REVIEW_DIR;
  if (!dir) return;
  const id = `14-urgent-new-class-default-${locale}`;
  const file = `${info.project.name}/${id}.png`;
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({ path: join(dir, file), animations: 'disabled' });
  const manifest = join(dir, 'manifest.jsonl');
  const recorded = existsSync(manifest) && readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean)
    .some(line => JSON.parse(line).file === file);
  if (!recorded) appendFileSync(manifest, `${JSON.stringify({ id, file, project: info.project.name, fullPage: false,
    title: 'Urgent reports: new class with no current assignment',
    check: 'A teacher with no assigned class can open the urgent form in New class mode. Historical reports remain available; these classes are synthetic intercepted read data only.' })}\n`);
}

for (const role of ['teacher', 'admin'] as const) {
  test(`${role} with only historical or archived classes can start a new urgent class and report history`, async ({ page }, info) => {
    const state = await openReadFixture(page, role);
    for (const locale of ['en', 'th'] as const) {
      await page.locator('.language-switch select').selectOption(locale);
      await customReportButton(page).click();
      const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('input[name="class-mode"][value="new"]')).toBeChecked();
      await expect(dialog.locator('input[name="class-mode"][value="existing"]')).toBeDisabled();
      await expect(dialog.locator('input[name="class-name"]')).toBeVisible();
      await expect(page.locator('.ops-sessions li[data-status="approved"]')).toContainText('Synthetic historical class');
      if (role === 'teacher') await captureNoClasses(page, info, locale);
      await dialog.locator('.report-dialog-close').click();
      await expect(dialog).not.toBeVisible();
    }
    // A historical session remains reportable even though it cannot be used to
    // create a new urgent session. Fixed past dates cannot rot with the month.
    await page.locator('.report-picker select').first().selectOption(historicalClass);
    const day = page.locator('.calendar-date:has(time[datetime="2018-05-05"])');
    await expect(day.locator('.calendar-date-count')).toHaveText('1');
    await day.click();
    await expect(page.locator('.report-picked details.ops-panel')).toContainText('Synthetic historical class');
    await expect(page.locator('.report-picked textarea[name="note"]')).toBeVisible();
    expect(state.blockedWrites).toEqual([]);
  });
}

test('reassigned last current class switches an open urgent chooser to New mode while keeping historical reports', async ({ page, context }) => {
  const state = await openReadFixture(page, 'teacher', true);
  await page.getByRole('button', { name: 'Class not on the calendar?', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Report a class that is not on the calendar', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('select[name="class"] option')).toHaveCount(2);
  await expect(dialog.locator('select[name="class"]')).toHaveValue(currentClass);
  const reads = state.classReads;
  try {
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    state.assigned = false;
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    await expect.poll(() => state.classReads).toBeGreaterThan(reads);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input[name="class-mode"][value="new"]')).toBeChecked();
    await expect(dialog.locator('input[name="class-mode"][value="existing"]')).toBeDisabled();
    await expect(dialog.locator('input[name="class-name"]')).toBeVisible();
    await expect(page.locator('.ops-sessions li[data-status="approved"]')).toContainText('Synthetic historical class');
    await dialog.locator('.report-dialog-close').click();
    expect(state.blockedWrites).toEqual([]);
  } finally { await context.setOffline(false); }
});
