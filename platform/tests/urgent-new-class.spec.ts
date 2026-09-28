import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test';

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const existingClass = 'ed150000-0000-4000-8000-000000000001';
const newClass = 'ed150000-0000-4000-8000-000000000002';
const newSession = 'ed151000-0000-4000-8000-000000000001';
const scheduledAt = '2026-09-20T03:00:00Z';
type Locale = 'en' | 'th';
const noPay = {
  en: 'No pay rate is set for this meeting. Approval records no pay. Pay setup for this meeting cannot be edited here yet.',
  th: 'คาบนี้ยังไม่มีอัตราค่าสอน การอนุมัติจะบันทึกว่าไม่มีค่าสอน และยังแก้ไขการตั้งค่าค่าสอนของคาบนี้ที่นี่ไม่ได้',
};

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

async function openFixture(page: Page, locale: Locale, assigned: boolean) {
  const state = {
    classes: assigned ? [{ id: existingClass, org_id: org, name: 'Synthetic current class', teacher_id: teacher, status: 'active', needs_admin_review: false }] : [] as Record<string, unknown>[],
    sessions: [] as Record<string, unknown>[],
    attempts: [] as Record<string, unknown>[],
    rpcNames: [] as string[],
    blockedWrites: [] as string[],
    answer: 'success' as 'success' | 'failure' | 'pending',
    release: undefined as undefined | (() => void),
  };
  await page.route('**/rest/v1/**', async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      if (path.endsWith('/classes')) return route.fulfill({ json: state.classes });
      if (path.endsWith('/sessions')) return route.fulfill({ json: state.sessions });
      if (path.endsWith('/teaching_logs') || path.endsWith('/class_members') || path.endsWith('/attendance')) return route.fulfill({ json: [] });
      return route.continue();
    }
    if (path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], profiles: [], class_members: [] } });
    if (path.endsWith('/rpc/create_unscheduled_class_session') || path.endsWith('/rpc/create_unscheduled_session')) {
      const newMode = path.endsWith('/rpc/create_unscheduled_class_session');
      state.rpcNames.push(path.split('/').at(-1)!);
      state.attempts.push(request.postDataJSON());
      if (state.answer === 'failure') return route.fulfill({ status: 409, json: { code: '23P01', message: 'Synthetic conflict' } });
      if (state.answer === 'pending') await new Promise<void>(resolve => { state.release = resolve; });
      if (newMode) state.classes = [...state.classes, { id: newClass, org_id: org, name: 'Synthetic new class', teacher_id: teacher, status: 'active', needs_admin_review: true }];
      const session = { id: newSession, org_id: org, class_id: newMode ? newClass : existingClass, teacher_id: teacher, status: 'scheduled',
        starts_at: scheduledAt, ends_at: '2026-09-20T04:30:00Z', unscheduled: true, created_by: teacher };
      state.sessions = [...state.sessions, session];
      return route.fulfill({ json: session });
    }
    if (request.method() === 'HEAD' || path.endsWith('/rpc/platform_health')) return route.continue();
    state.blockedWrites.push(path);
    return route.abort();
  });
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/logs');
  await expect(page.locator('.report-custom-open')).toBeVisible();
  await page.locator('.report-custom-open').click();
  const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
  await expect(dialog).toBeVisible();
  return { state, dialog };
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
    await expect(dialog.locator('[role="alert"]')).toHaveText(locale === 'en' ? 'Enter a start time.' : 'กรอกเวลาเริ่ม');
    expect(state.attempts).toHaveLength(0);
    await dialog.locator('input[name="time"]').fill('10:00');
    await expect(dialog.locator('[role="alert"]')).toHaveCount(0);
    for (const invalidDate of ['1969-12-31', '2101-01-01']) {
      await dialog.locator('input[name="date"]').fill(invalidDate);
      await dialog.locator('button.primary').click();
      await expect(dialog.locator('input[name="date"]')).toBeFocused();
      await expect(dialog.locator('input[name="date"]')).toHaveAttribute('aria-invalid', 'true');
      await expect(dialog.locator('[role="alert"]')).toContainText(locale === 'en' ? '1970 and 31 December 2100' : '1970 ถึง 31 ธันวาคม 2100');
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
    await page.locator('.report-custom-open').click();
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
    await expect(pending).toContainText(locale === 'en' ? 'Class waiting for admin confirmation' : 'ชั้นเรียนรอผู้ดูแลยืนยัน');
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
  await expect(dialog.locator('select[name="class"]')).toHaveValue(existingClass);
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
  expect(state.attempts[0]).toEqual({ p_class: existingClass, p_starts_at: '2026-09-20T03:00:00.000Z', p_minutes: 90, p_room: null });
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
    await page.route('**/rest/v1/teaching_logs*', route => {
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
    await attendance.scrollIntoViewIfNeeded();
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
