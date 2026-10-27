import { openSignIn } from './support/sign-in';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test';
import { reportsEn } from '../apps/web/src/i18n/reports.en';
import { reportsTh } from '../apps/web/src/i18n/reports.th';
import { opsEn } from '../apps/web/src/i18n/ops.en';
import { opsTh } from '../apps/web/src/i18n/ops.th';
import { routeKeyset } from './support/keyset-mock';
import { customReportButton } from './support/report-buttons';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const existingClass = 'ed150000-0000-4000-8000-000000000001';
const newClass = 'ed150000-0000-4000-8000-000000000002';
const secondClass = 'ed150000-0000-4000-8000-000000000003';
const newSession = 'ed151000-0000-4000-8000-000000000001';
const scheduledAt = '2026-09-20T03:00:00Z';
type Locale = 'en' | 'th';
const noPay = { en: reportsEn.customNoPay, th: reportsTh.customNoPay };

function capture(page: Page, info: TestInfo, id: string, locale: Locale, check: string) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) return Promise.resolve();
  return (async () => {
    const file = `${info.project.name}/${id}-${locale}.png`;
    await page.screenshot({ path: join(dir, file), animations: 'disabled' });
    const manifest = join(dir, 'manifest.jsonl');
    const exists = existsSync(manifest) && readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean)
      .some(line => JSON.parse(line).file === file);
    if (!exists) appendFileSync(manifest, `${JSON.stringify({ id: `${id}-${locale}`, file, project: info.project.name,
      fullPage: false, title: 'Urgent report: create a new class', check })}\n`);
  })();
}

async function openFixture(page: Page, locale: Locale, assigned: boolean, actor: 'teacher' | 'admin' = 'teacher') {
  const state = {
    classes: assigned ? [{ id: existingClass, org_id: org, name: 'Synthetic current class', teacher_id: teacher, status: 'active', needs_admin_review: false }, { id: secondClass, org_id: org, name: 'Synthetic second class', teacher_id: teacher, status: 'active', needs_admin_review: false }] : [] as Record<string, unknown>[],
    sessions: [] as Record<string, unknown>[],
    logs: [] as Record<string, unknown>[],
    reviewFailure: false,
    reviews: [] as Record<string, unknown>[],
    attempts: [] as Record<string, unknown>[],
    rpcNames: [] as string[],
    blockedWrites: [] as string[],
    answer: 'success' as 'success' | 'failure' | 'pending',
    failure: { code: '23P01', message: 'Synthetic conflict' },
    release: undefined as undefined | (() => void),
  };
  await routeKeyset(page, '**/rest/v1/**', async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      if (path.endsWith('/classes')) return route.fulfill({ json: state.classes });
      if (path.endsWith('/sessions')) return route.fulfill({ json: state.sessions });
      if (path.endsWith('/teaching_logs')) return route.fulfill({ json: state.logs });
      if (path.endsWith('/class_members') || path.endsWith('/attendance')) return route.fulfill({ json: [] });
      return route.continue();
    }
    if (path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], profiles: [], class_members: [] } });
    if (path.endsWith('/rpc/staff_password_pending') && request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({});
      return route.fulfill({ json: [] });
    }
    if (path.endsWith('/rpc/teaching_log_evidence')) return route.fulfill({ json: { matches: true, flags: [] } });
    if (path.endsWith('/rpc/review_teaching_log') && state.reviewFailure) {
      state.reviews.push(request.postDataJSON());
      return route.fulfill({ status: 409, json: { code: 'synthetic_review_failure', message: 'Synthetic review failure' } });
    }
    if (path.endsWith('/rpc/create_unscheduled_class_session') || path.endsWith('/rpc/create_unscheduled_session')) {
      const newMode = path.endsWith('/rpc/create_unscheduled_class_session');
      state.rpcNames.push(path.split('/').at(-1)!);
      state.attempts.push(request.postDataJSON());
      if (state.answer === 'failure') return route.fulfill({ status: 409, json: state.failure });
      if (state.answer === 'pending') await new Promise<void>(resolve => { state.release = resolve; });
      if (newMode) state.classes = [...state.classes, { id: newClass, org_id: org, name: 'Synthetic new class', teacher_id: teacher, status: 'active', needs_admin_review: true }];
      const session = { id: newSession, org_id: org, class_id: newMode ? newClass : request.postDataJSON().p_class, teacher_id: teacher, status: 'scheduled',
        starts_at: scheduledAt, ends_at: '2026-09-20T04:30:00Z', unscheduled: true, created_by: teacher };
      state.sessions = [...state.sessions, session];
      return route.fulfill({ json: session });
    }
    if (request.method() === 'HEAD' || path.endsWith('/rpc/platform_health')) return route.continue();
    state.blockedWrites.push(path);
    return route.abort();
  });
  await page.route('**/functions/v1/**', route => { state.blockedWrites.push(new URL(route.request().url()).pathname); return route.abort(); });
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(actor === 'admin' ? 'demo.admin.a@example.test' : 'demo.teacher.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(actor === 'admin' ? /\/admin$/ : /\/teach$/);
  await page.goto(actor === 'admin' ? '/admin/logs' : '/teach/logs');
  const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
  if (actor === 'teacher') {
    await expect(customReportButton(page)).toBeVisible();
    await customReportButton(page).click();
    await expect(dialog).toBeVisible();
  }
  return { state, dialog };
}

for (const locale of ['en', 'th'] as const) {
  test(`urgent validation has one field label and create failures stay in the dialog (${locale})`, async ({ page }) => {
    const { state, dialog } = await openFixture(page, locale, false);
    const copy = locale === 'en' ? reportsEn : reportsTh;
    const existing = dialog.locator('input[name="class-mode"][value="existing"]');
    await expect(existing).toBeDisabled();
    await expect.soft(existing).toHaveAccessibleDescription(locale === 'en' ? 'No current class is assigned to you. Use New class, or ask an admin to assign one.' : 'คุณยังไม่มีชั้นเรียนที่ได้รับมอบหมาย เลือกชั้นเรียนใหม่ หรือขอให้ผู้ดูแลมอบหมายชั้นเรียนให้', { timeout: 1000 });
    await expect.soft(dialog.locator('#report-no-current-classes')).toBeVisible({ timeout: 1000 });
    const name = dialog.locator('input[name="class-name"]');
    await name.fill('   ');
    await dialog.locator('button.primary').click();
    await expect(name).toBeFocused();
    await expect.soft(name).toHaveAccessibleName(copy.customName, { timeout: 1000 });
    await expect(name).toHaveAccessibleDescription(copy.customNameError);
    await expect.soft(dialog.getByRole('alert')).toHaveCount(0, { timeout: 1000 });
    expect(state.attempts).toHaveLength(0);
    await name.fill('Synthetic retained draft');
    await dialog.locator('input[name="date"]').fill('2026-09-20');
    await dialog.locator('input[name="time"]').fill('10:00');
    state.answer = 'failure';
    state.failure = { code: 'XX000', message: 'Synthetic unknown failure' };
    await dialog.locator('button.primary').click();
    const error = dialog.getByRole('alert');
    await expect(error).toBeVisible();
    await expect(error).toBeFocused();
    await expect.soft(error).toHaveText(locale === 'en'
      ? 'Could not create the meeting. Your entries are still in the form. Try again or ask an admin for help.'
      : copy.customError, { timeout: 1000 });
    await expect.soft(page.locator('.ops-message')).toHaveCount(0, { timeout: 1000 });
    await dialog.locator('.report-dialog-close').click();
    await expect.soft(page.locator('.ops-message')).toHaveCount(0, { timeout: 1000 });
    await customReportButton(page).click();
    await expect(name).toHaveValue('Synthetic retained draft');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    expect(state.attempts).toHaveLength(1);
    expect(state.blockedWrites).toEqual([]);
  });
}

for (const locale of ['en', 'th'] as const) {
  test(`teacher without assigned classes can create a new urgent class, recover from error, then open its report (${locale})`, async ({ page }, info) => {
    const { state, dialog } = await openFixture(page, locale, false);
    await expect(dialog.locator('input[name="class-mode"][value="new"]')).toBeChecked();
    await expect(dialog.locator('select[name="class"]')).toHaveCount(0);
    const help = dialog.locator('#report-custom-help');
    await expect(help).toBeVisible();
    await expect(help).toHaveText(locale === 'en'
      ? 'Enter pupils as a count for this report. An admin adds their accounts and confirms the class before you can reset passwords or invite parents.'
      : 'กรอกจำนวนนักเรียนในรายงานนี้ได้ ผู้ดูแลจะเพิ่มบัญชีและยืนยันชั้นเรียนก่อนที่คุณจะรีเซ็ตรหัสผ่านหรือเชิญผู้ปกครองได้');
    await expect(dialog.locator('.report-no-pay')).toHaveText(noPay[locale]);
    await dialog.locator('.report-no-pay').scrollIntoViewIfNeeded();
    await expect(dialog.locator('.report-no-pay')).toBeInViewport({ ratio: 1 });
    await dialog.locator('input[name="class-name"]').fill('Synthetic new class');
    await dialog.locator('input[name="date"]').fill('2026-09-20');
    await dialog.locator('input[name="time"]').fill('10:00');
    await dialog.locator('input[name="minutes"]').fill('90');
    await help.scrollIntoViewIfNeeded();
    await expect(help).toBeInViewport({ ratio: 1 });
    await capture(page, info, '15-new-class-form', locale,
      'No assigned class: New class is selected. Admins create accounts; class confirmation unlocks teacher reset/invite. The separate notice explains this meeting records no pay and has no editable pay setup. Synthetic intercepted data only.');
    await dialog.locator('input[name="class-name"]').fill('   ');
    await dialog.locator('button.primary').click();
    await expect(dialog.locator('input[name="class-name"]')).toBeFocused();
    await expect(dialog.locator('input[name="class-name"]')).toHaveAttribute('aria-invalid', 'true');
    expect(state.attempts).toHaveLength(0);
    await dialog.locator('input[name="class-name"]').fill('  Synthetic new class  ');
    await expect(dialog.locator('input[name="class-name"]')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
    await dialog.locator('input[name="time"]').fill('');
    await dialog.locator('button.primary').click();
    await expect(dialog.locator('input[name="time"]')).toBeFocused();
    await expect(dialog.locator('input[name="time"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.locator('#report-custom-error')).toHaveText(locale === 'en' ? 'Enter a start time.' : 'กรอกเวลาเริ่ม');
    expect(state.attempts).toHaveLength(0);
    await dialog.locator('input[name="time"]').fill('10:00');
    await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
    for (const invalidDate of ['1969-12-31', '2101-01-01']) {
      await dialog.locator('input[name="date"]').fill(invalidDate);
      await dialog.locator('button.primary').click();
      await expect(dialog.locator('input[name="date"]')).toBeFocused();
      await expect(dialog.locator('input[name="date"]')).toHaveAttribute('aria-invalid', 'true');
      await expect(dialog.locator('#report-custom-error')).toContainText(locale === 'en' ? '1970 and 31 December 2100' : '1970 ถึง 31 ธันวาคม 2100');
      expect(state.attempts).toHaveLength(0);
    }
    await dialog.locator('input[name="date"]').fill('2026-09-20');
    await expect(dialog.locator('input[name="date"]')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
    await dialog.locator('select[name="room"]').scrollIntoViewIfNeeded();
    await expect(dialog.locator('select[name="room"]')).toBeInViewport({ ratio: 1 });
    state.answer = 'failure';
    await dialog.locator('button.primary').click();
    await expect(dialog.locator('[role="alert"]')).toBeVisible();
    await expect(dialog.locator('[role="alert"]')).toBeFocused();
    await expect(dialog.locator('[role="alert"]')).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator('input[name="class-name"]')).toHaveValue('  Synthetic new class  ');
    await expect(dialog.locator('input[name="date"]')).toHaveValue('2026-09-20');
    await expect(dialog.locator('input[name="time"]')).toHaveValue('10:00');
    await expect(dialog.locator('input[name="minutes"]')).toHaveValue('90');
    await capture(page, info, '16-new-class-error', locale,
      'A failed intercepted RPC leaves the dialog and all entered values visible, with one in-place error.');
    await dialog.locator('.report-dialog-close').click();
    await expect(dialog).not.toBeVisible();
    await customReportButton(page).click();
    await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
    await expect(dialog.locator('input[name="class-name"]')).toHaveValue('  Synthetic new class  ');
    await expect(dialog.locator('input[name="time"]')).toHaveValue('10:00');
    state.answer = 'success';
    await dialog.locator('button.primary').click();
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('.report-picker select').first()).toHaveValue(newClass);
    await expect(page.locator('.report-picked details[data-session-id="' + newSession + '"]')).toBeVisible();
    await expect(page.locator('.report-picked textarea[name="note"]')).toBeVisible();
    const pending = page.locator('.report-picked .report-class-pending');
    await expect(pending).toContainText(locale === 'en' ? 'Waiting for admin confirmation' : 'รอผู้ดูแลยืนยัน');
    await expect(pending).toContainText(locale === 'en' ? 'You can submit this report.' : 'ส่งรายงานนี้ได้');
    await expect(pending).toContainText(locale === 'en' ? 'Only admins create accounts or change the roster.' : 'เฉพาะผู้ดูแลเท่านั้นที่สร้างบัญชีหรือแก้ไขรายชื่อ');
    await pending.scrollIntoViewIfNeeded();
    await expect(pending).toBeInViewport({ ratio: 1 });
    await capture(page, info, '17-new-class-report', locale,
      'Successful intercepted composite-session RPC opens its editable report. Only admins create accounts/change rosters; teacher reset/invite wait for confirmation. Report submission stays available.');
    expect(state.attempts).toHaveLength(2);
    expect(state.rpcNames).toEqual(['create_unscheduled_class_session', 'create_unscheduled_class_session']);
    for (const attempt of state.attempts) expect(attempt).toEqual({ p_name: 'Synthetic new class', p_starts_at: '2026-09-20T03:00:00.000Z', p_minutes: 90, p_room: null });
    expect(state.blockedWrites).toEqual([]);
  });
}

for (const locale of ['en', 'th'] as const) {
test(`switching class modes keeps both drafts and submits only once while the request is in flight (${locale})`, async ({ page }, info) => {
  const { state, dialog } = await openFixture(page, locale, true);
  await expect(dialog.locator('input[name="class-mode"][value="existing"]')).toBeChecked();
  await expect(dialog.locator('select[name="class"]')).toHaveValue(existingClass);
  await dialog.locator('select[name="class"]').selectOption(secondClass);
  await expect(dialog.locator('.report-no-pay')).toHaveText(noPay[locale]);
  await dialog.locator('.report-no-pay').scrollIntoViewIfNeeded();
  await expect(dialog.locator('.report-no-pay')).toBeInViewport({ ratio: 1 });
  await capture(page, info, '18-existing-class-form', locale,
    'Existing-class urgent report remains available, with the current teacher class selected and a New class choice beside it. Intercepted data only.');
  await dialog.locator('input[name="class-mode"][value="new"]').check();
  await dialog.locator('input[name="class-name"]').fill('Synthetic new class');
  await dialog.locator('input[name="date"]').fill('2026-09-20');
  await dialog.locator('input[name="time"]').fill('10:00');
  await dialog.locator('input[name="class-mode"][value="existing"]').check();
  await expect(dialog.locator('select[name="class"]')).toHaveValue(secondClass);
  await dialog.locator('input[name="class-mode"][value="new"]').check();
  await expect(dialog.locator('input[name="class-name"]')).toHaveValue('Synthetic new class');
  await expect(dialog.locator('input[name="date"]')).toHaveValue('2026-09-20');
  await dialog.locator('input[name="class-mode"][value="existing"]').check();
  state.answer = 'pending';
  await dialog.locator('button.primary').click();
  await expect.poll(() => state.attempts.length).toBe(1);
  await expect(dialog.locator('button.primary')).toBeDisabled();
  // requestSubmit dispatches the actual form submit even while its submit
  // button is disabled, exercising the synchronous in-flight handler guard.
  await dialog.locator('form').evaluate(form => (form as HTMLFormElement).requestSubmit());
  expect(state.attempts).toHaveLength(1);
  state.release?.();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.report-picked details[data-session-id="' + newSession + '"]')).toBeVisible();
  expect(state.rpcNames).toEqual(['create_unscheduled_session']);
  expect(state.attempts[0]).toEqual({ p_class: secondClass, p_starts_at: '2026-09-20T03:00:00.000Z', p_minutes: 90, p_room: null });
  expect(state.blockedWrites).toEqual([]);
});
}

for (const locale of ['en', 'th'] as const) {
  test(`income attendance explains that guests are included in the total (${locale})`, async ({ page }, info) => {
    const { state, dialog } = await openFixture(page, locale, true);
    await dialog.locator('.report-dialog-close').click();
    await expect(dialog).not.toBeVisible();
    state.sessions = [{ id: newSession, org_id: org, class_id: existingClass, teacher_id: teacher,
      status: 'scheduled', starts_at: scheduledAt, ends_at: '2026-09-20T04:30:00Z',
      unscheduled: true, created_by: teacher, kind: 'group', pay_kind: 'regular', course_levels: [] }];
    const log = { id: 'ed152000-0000-4000-8000-000000000001', org_id: org, session_id: newSession,
      author_id: teacher, status: 'approved', present: 3, total: 3, guests: 3, lessons: [],
      english: false, is_ta: false, note: 'Synthetic guest-only attendance', payable: false, pay_amount: 0,
      pay_detail: { reasons: ['no-rate'] }, created_at: scheduledAt, updated_at: scheduledAt,
      submitted_at: scheduledAt, reviewed_at: scheduledAt };
    await routeKeyset(page, '**/rest/v1/teaching_logs*', route => {
      if (route.request().method() === 'GET') return route.fulfill({ json: [log] });
      state.blockedWrites.push(new URL(route.request().url()).pathname);
      return route.abort();
    });
    await page.route('**/rest/v1/rpc/my_pay_summary', route => route.fulfill({ json: {
      start: '2026-09-16', end: '2026-09-30', payday: '2026-10-01', estimated: 0, confirmed: 0, taught: 1, scheduled: 1,
    } }));
    await page.goto('/teach/income');
    const group = page.locator('.report-group');
    await expect(group).toHaveCount(1);
    await group.locator('summary').click();
    const attendance = group.locator('.report-detail > div').filter({
      has: page.locator('dt', { hasText: locale === 'en' ? /^Present$/ : /^มาเรียน$/ }),
    }).locator('dd');
    await expect(attendance).toHaveText(locale === 'en' ? '3/3 (includes 3 guests)' : '3/3 (รวมผู้เรียนรับเชิญ 3 คน)');
    await expect(attendance).not.toContainText('+3');
    // Centre it: scrollIntoViewIfNeeded can stop on a fractional pixel at the edge (tablet th ratio 0.993).
    await attendance.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect(attendance).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await capture(page, info, '36-pay-includes-guests', locale,
      'Intercepted approved report: attendance is 3/3 including all three guests, not three pupils plus three more. This is rendering evidence; no report or pay mutation is sent.');
    log.present = 1; log.total = 1; log.guests = 1;
    await page.reload();
    await group.locator('summary').click();
    await expect(attendance).toHaveText(locale === 'en' ? '1/1 (includes 1 guest)' : '1/1 (รวมผู้เรียนรับเชิญ 1 คน)');
    await expect(attendance).not.toContainText('1 guests');
    expect(state.attempts).toEqual([]);
    expect(state.blockedWrites).toEqual([]);
  });
}

for (const locale of ['en', 'th'] as const) {
  test(`admin report links to the correct pending class and other actions retain failure feedback (${locale})`, async ({ page }) => {
    const { state } = await openFixture(page, locale, true, 'admin');
    const copy = locale === 'en' ? reportsEn : reportsTh;
    const ops = locale === 'en' ? opsEn : opsTh;
    const logId = 'ed152000-0000-4000-8000-000000000002';
    state.classes[1].needs_admin_review = true;
    state.sessions = [{ id: newSession, org_id: org, class_id: secondClass, teacher_id: teacher,
      starts_at: scheduledAt, ends_at: '2026-09-20T04:30:00Z', status: 'scheduled', unscheduled: true, created_by: teacher }];
    state.logs = [{ id: logId, org_id: org, session_id: newSession, author_id: teacher,
      status: 'submitted', present: 1, total: 1, guests: 1, lessons: [], note: '', created_at: scheduledAt, updated_at: scheduledAt }];
    await page.goto('/admin/logs');
    const card = page.locator('.ops-review');
    await expect(card).toBeVisible();
    await expect(card.locator('.report-class-pending')).toContainText(copy.classPending);
    state.reviewFailure = true;
    await card.locator('button.primary').click();
    await expect(card.getByRole('alert')).toHaveText(ops.saveError);
    expect(state.reviews).toEqual([{ p_log: logId, p_approve: true }]);
    const review = card.getByRole('link', { name: copy.confirmOrDeclineClass, exact: true });
    await expect(review).toHaveAttribute('href', `/admin/classes?class=${secondClass}`);
    await review.click();
    await expect(page).toHaveURL(new RegExp(`/admin/classes[?]class=${secondClass}$`));
    await expect(page.getByRole('button', { name: locale === 'en' ? 'Back to class list' : 'กลับไปที่รายการชั้นเรียน', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Synthetic second class', exact: true })).toBeVisible();
    expect(state.blockedWrites).toEqual([]);
  });
}
