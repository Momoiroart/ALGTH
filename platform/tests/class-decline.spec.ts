import { openSignIn } from './support/sign-in';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { workflowEn } from '../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../apps/web/src/i18n/workflow.th';
import { reportsEn } from '../apps/web/src/i18n/reports.en';
import { reportsTh } from '../apps/web/src/i18n/reports.th';
import { routeKeyset } from './support/keyset-mock';
import { opsEn } from '../apps/web/src/i18n/ops.en';
import { opsTh } from '../apps/web/src/i18n/ops.th';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const otherTeacher = '00000000-0000-4000-8000-000000000003';
const pupil = '00000000-0000-4000-8000-000000000004';
const classId = 'ed830000-0000-4000-8000-000000000001';
const className = 'Synthetic decline class';
const sessions = ['ed831000-0000-4000-8000-000000000001', 'ed831000-0000-4000-8000-000000000002'];
const reason = 'Synthetic class no longer needed';
type Locale = 'en' | 'th';
type Actor = 'teacher' | 'admin';
type Failure = { code: string; message: string };

async function fixture(page: Page, locale: Locale, actor: Actor) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.' + actor + '.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(actor === 'admin' ? /\/admin$/ : /\/teach$/);
  const state = {
    supported: true, declined: false, failure: null as Failure | null,
    protectedReturned: false,
    hold: false, release: undefined as (() => void) | undefined,
    failReadAfterCommit: false, failedReads: 0,
    calls: [] as Record<string, unknown>[], blocked: [] as string[],
  };
  const classRow = () => ({
    id: classId, org_id: org, name: className, teacher_id: teacher,
    status: state.declined ? 'archived' : 'active', needs_admin_review: true,
    ...(state.supported ? { declined_at: state.declined ? '2026-09-28T10:00:00Z' : null,
      decline_reason: state.declined ? reason : null, declined_by: state.declined ? '00000000-0000-4000-8000-000000000001' : null } : {}),
  });
  const meetings = () => sessions.map((id, index) => ({
    id, org_id: org, class_id: classId, teacher_id: teacher, room_id: null,
    starts_at: '2026-09-' + (20 + index) + 'T03:00:00Z', ends_at: '2026-09-' + (20 + index) + 'T04:00:00Z',
    status: state.declined && index === 0 ? 'cancelled' : 'scheduled',
    unscheduled: true, created_by: teacher, course_levels: [], pay_kind: 'regular',
  }));
  const reports = () => [
    { id: 'ed832000-0000-4000-8000-000000000001', session_id: sessions[0], author_id: teacher,
      status: state.declined ? 'rejected' : 'submitted', review_reason: state.declined ? reason : null },
    // Approved TA history protects this whole meeting, including the teacher's
    // submitted report, which the admin must still be able to review.
    { id: 'ed832000-0000-4000-8000-000000000002', session_id: sessions[1], author_id: teacher,
      status: state.protectedReturned ? 'rejected' : 'submitted', review_reason: state.protectedReturned ? 'Synthetic correction requested' : null },
    { id: 'ed832000-0000-4000-8000-000000000003', session_id: sessions[1], author_id: otherTeacher, status: 'approved', is_ta: true },
  ].map(row => ({ org_id: org, lessons: [], present: 1, total: 1, guests: 0, english: false, is_ta: false,
    created_at: '2026-09-22T03:00:00Z', updated_at: '2026-09-22T03:00:00Z', note: '', ...row }));
  const rows: Record<string, unknown[]> = {
    profiles: [{ id: teacher, org_id: org, display_name: 'Synthetic teacher', status: 'active' },
      { id: pupil, org_id: org, display_name: 'Synthetic pupil', status: 'active' }],
    user_roles: [{ user_id: teacher, org_id: org, role: 'teacher' }],
    student_profiles: [{ user_id: pupil, org_id: org, username: 'synthetic.pupil', must_change_password: false }],
    courses: [], course_versions: [], modules: [], lessons: [], class_courses: [],
    class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  };
  await page.route('**/functions/v1/**', route => {
    state.blocked.push(route.request().method() + ' ' + new URL(route.request().url()).pathname);
    return route.abort();
  });
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const table = url.pathname.split('/').at(-1)!;
    if (table === 'platform_health') return route.continue();
    // C4's named read-only RPC is a POST too (the admin's pending card passwords); every actual write stays blocked.
    if (table === 'staff_password_pending' && request.method() === 'POST') return route.fulfill({ json: [] });
    if (table === 'get_teaching_context') return route.fulfill({ json: { classes: [classRow()], profiles: [], class_members: [] } });
    if (table === 'teaching_log_evidence') return route.fulfill({ json: { matches: true, flags: [] } });
    if (request.method() === 'GET') {
      if (table === 'classes') {
        if (state.declined && state.failReadAfterCommit) {
          state.failedReads++;
          return route.fulfill({ status: 503, json: { message: 'Synthetic committed decline refresh failure' } });
        }
        return route.fulfill({ json: [classRow()] });
      }
      if (table === 'sessions') return route.fulfill({ json: meetings() });
      if (table === 'teaching_logs') return route.fulfill({ json: reports() });
      if (table === 'class_members') return route.fulfill({ json: actor === 'teacher' && state.declined ? []
        : [{ org_id: org, class_id: classId, student_id: pupil, joined_at: '2026-01-01T00:00:00Z' }] });
      // AuthProvider's narrow profile/role reads keep the real local demo actor.
      if ((table === 'profiles' || table === 'user_roles') && url.searchParams.get('select') !== '*') return route.continue();
      if (table in rows) return route.fulfill({ json: rows[table] });
      return route.continue();
    }
    if (table === 'decline_urgent_class') {
      const args = request.postDataJSON();
      state.calls.push(args);
      expect(args.p_class).toBe(classId);
      if (state.hold) await new Promise<void>(resolve => { state.release = resolve; });
      if (state.failure) return route.fulfill({ status: 409, json: state.failure });
      state.declined = true;
      return route.fulfill({ json: { class_id: classId, cancelled_count: 1, rejected_count: 1, preserved_count: 1 } });
    }
    if (request.method() === 'HEAD') return route.continue();
    state.blocked.push(request.method() + ' ' + url.pathname);
    return route.abort();
  });
  return state;
}

async function capture(page: Page, info: TestInfo, id: string, locale: Locale, fullPage = false) {
  if (!process.env.REVIEW_DIR) return;
  const dir = join(process.env.REVIEW_DIR, info.project.name);
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, id + '-' + locale + '.png'), fullPage, animations: 'disabled' });
}

for (const locale of ['en', 'th'] as const) {
  const t = locale === 'en' ? workflowEn : workflowTh;
  const reportCopy = locale === 'en' ? reportsEn : reportsTh;
  test('decline is capability-gated and admin sees closed history without class mutation tools (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'admin');
    state.supported = false;
    await page.goto('/admin/classes?class=' + classId);
    await expect(page.getByRole('heading', { name: className, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t.confirmClass, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toHaveCount(0);
    state.supported = true;
    await page.reload();
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toBeVisible();
    state.declined = true;
    await page.reload();
    await expect(page.locator('.ops-class-declined')).toContainText(reason);
    await expect(page.locator('.ops-badge[data-status="declined"]')).toHaveText(t.classDeclined);
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: t.confirmClass, exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toHaveCount(0);
    // A global New class form remains available; selected-class tools do not.
    // The global Teacher accounts panel reuses .ops-student-actions for its own Pause buttons; only the selected class's tools count.
    await expect.poll(() => page.locator('select[name="status"], select[name="student"], textarea[name="students"], .ops-student-actions, .ops-lesson-access')
      .evaluateAll((els, staff) => els.filter(e => e.closest('details')?.querySelector(':scope > summary')?.textContent !== staff).length, (locale === 'en' ? opsEn : opsTh).staffAccounts)).toBe(0);
    await expect(page.getByRole('link', { name: t.openReports, exact: true })).toHaveAttribute('href', '/admin/logs?class=' + classId);
    await capture(page, info, '43-declined-admin-history', locale, true);
    expect(state.calls).toEqual([]);
    expect(state.blocked).toEqual([]);
  });

  test('teacher cannot decline and can read own declined class history without pupil tools (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'teacher');
    await page.goto('/teach/classes?class=' + classId);
    await expect(page.getByRole('heading', { name: className, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toHaveCount(0);
    state.declined = true;
    await page.reload();
    await expect(page.getByRole('heading', { name: className, exact: true })).toBeVisible();
    await expect(page.locator('.ops-class-declined')).toContainText(reason);
    await expect(page.locator('.ops-badge[data-status="declined"]')).toHaveText(t.classDeclined);
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toHaveCount(0);
    await expect(page.locator('select[name="status"], select[name="teacher"], select[name="student"], textarea[name="students"], .ops-student-actions, .ops-lesson-access')).toHaveCount(0);
    await expect(page.getByRole('button', { name: t.confirmClass, exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: t.openReports, exact: true })).toHaveAttribute('href', '/teach/logs?class=' + classId);
    await capture(page, info, '44-declined-teacher-history', locale, true);
    expect(state.calls).toEqual([]);
    expect(state.blocked).toEqual([]);
  });

  test('decline reason survives server errors and one successful retry closes the class (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'admin');
    await page.goto('/admin/classes?class=' + classId);
    const launcher = page.getByRole('button', { name: t.declineClass, exact: true });
    await launcher.click();
    const dialog = page.getByRole('dialog', { name: t.declineClass, exact: true });
    const input = dialog.getByRole('textbox', { name: t.declineReason, exact: true });
    const submit = dialog.getByRole('button', { name: t.declineClass, exact: true });
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('maxlength', '500');
    await input.fill(' \t ');
    await submit.click();
    await expect(input).toBeFocused();
    await expect(input).toHaveAccessibleName(t.declineReason);
    await expect(input).toHaveAccessibleDescription(t.declineReasonRequired);
    await expect(input).toHaveCSS('border-top-width', '2px');
    await expect(dialog.locator('.ops-field-error')).toHaveCSS('font-weight', '600');
    await expect(submit).toHaveClass('danger');
    await capture(page, info, '48-decline-inline-validation', locale);
    const originalTheme = await page.locator('html').getAttribute('data-theme');
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((element, value) => element.setAttribute('data-theme', value), theme);
      const contrasts = await dialog.evaluate(element => {
        const luminance = (color: string) => {
          const values = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => {
            const srgb = value / 255;
            return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
          });
          return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
        };
        const ratio = (foreground: string, background: string) => {
          const values = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
          return (values[1] + 0.05) / (values[0] + 0.05);
        };
        const button = getComputedStyle(element.querySelector('button.danger')!);
        const error = getComputedStyle(element.querySelector('.ops-field-error')!);
        return { button: ratio(button.color, button.backgroundColor), error: ratio(error.color, getComputedStyle(element).backgroundColor) };
      });
      expect(contrasts.button).toBeGreaterThanOrEqual(4.5);
      expect(contrasts.error).toBeGreaterThanOrEqual(4.5);
      if (theme === 'dark') await capture(page, info, '50-decline-dark-validation', locale);
    }
    await page.locator('html').evaluate((element, value) => value === null ? element.removeAttribute('data-theme') : element.setAttribute('data-theme', value), originalTheme);
    expect(state.calls).toEqual([]);
    await input.fill('  ' + reason + '  ');
    const failures = [
      { failure: { code: '55P03', message: 'Synthetic busy row' }, text: t.declineBusy },
      { failure: { code: '42501', message: 'Pay period is locked' }, text: t.declineLocked },
      { failure: { code: '55000', message: 'Class already declined' }, text: t.declineUnavailable },
      { failure: { code: '22023', message: 'Invalid decline reason' }, text: t.declineReasonInvalid },
      { failure: { code: 'XX000', message: 'Synthetic unknown error' }, text: t.declineFailed },
    ];
    for (const { failure, text } of failures) {
      state.failure = failure;
      await submit.click();
      await expect(dialog.getByRole('alert')).toHaveText(text);
      await expect(input).toHaveValue('  ' + reason + '  ');
      await expect(page.locator('.ops-message')).toHaveCount(0);
      await expect(submit).toBeEnabled();
      await expect(input).toBeFocused();
      if (failure.code === '22023') {
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await expect(input).toHaveAccessibleDescription(t.declineReasonInvalid);
        await capture(page, info, '49-decline-server-validation', locale);
      }
    }
    await capture(page, info, '42-decline-retry-error', locale);
    await dialog.getByRole('button', { name: t.keepClass, exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(launcher).toBeFocused();
    await expect(page.locator('.ops-message')).toHaveCount(0);
    await launcher.click();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await expect(input).toHaveValue('');
    await input.fill('  ' + reason + '  ');
    await capture(page, info, '41-decline-reason', locale);
    state.failure = null;
    state.hold = true;
    await submit.click();
    await expect.poll(() => state.calls.length).toBe(failures.length + 1);
    await expect(input).toBeDisabled();
    await expect(dialog.getByRole('button', { name: t.keepClass, exact: true })).toBeDisabled();
    await dialog.locator('form').evaluate(form => (form as HTMLFormElement).requestSubmit());
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    expect(state.calls).toHaveLength(failures.length + 1);
    // A busy browser can run a frame before React commits the refreshed class, so run
    // first-level frame callbacks as early microtasks. Nested calls (animation loops) keep
    // the real scheduler and cannot spin in microtasks.
    const restoreFrames = await page.evaluateHandle(() => {
      const frame = window.requestAnimationFrame;
      let early = false;
      window.requestAnimationFrame = callback => {
        if (early) return frame.call(window, callback);
        queueMicrotask(() => { early = true; try { callback(performance.now()); } finally { early = false; } });
        return 0;
      };
      return () => { window.requestAnimationFrame = frame; };
    });
    state.release?.();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.ops-class-declined')).toContainText(reason);
    await expect(page.locator('.ops-message')).toHaveText(t.declineSaved);
    await expect(page.getByRole('heading', { name: className, exact: true })).toBeFocused();
    await restoreFrames.evaluate(restore => restore());
    expect(state.calls).toEqual(Array.from({ length: failures.length + 1 }, () => ({ p_class: classId, p_reason: reason })));
    expect(state.blocked).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('a submitted report protected by approved history remains reviewable without a pending-class banner (' + locale + ')', async ({ page }) => {
    const state = await fixture(page, locale, 'admin');
    state.declined = true;
    await page.goto('/admin/logs?class=' + classId);
    await expect(page.locator('.ops-review')).toHaveCount(1);
    await expect(page.locator('.ops-review')).toContainText(className);
    await expect(page.locator('.ops-review .report-class-pending')).toHaveCount(0);
    await expect(page.locator('.ops-review .ops-toolbar button')).toHaveCount(2);
    await expect(page.locator('.ops-review .ops-toolbar button').first()).toBeEnabled();
    expect(state.calls).toEqual([]);
    expect(state.blocked).toEqual([]);
  });

  test('a committed decline recovers a failed refresh without repeating the decline (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'admin');
    await page.goto('/admin/classes?class=' + classId);
    await page.getByRole('button', { name: t.declineClass, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: t.declineClass, exact: true });
    await dialog.getByRole('textbox', { name: t.declineReason, exact: true }).fill(reason);
    state.failReadAfterCommit = true;
    await dialog.getByRole('button', { name: t.declineClass, exact: true }).click();
    await expect.poll(() => state.failedReads).toBeGreaterThan(0);
    const warning = page.locator('.ops-page > .ops-refresh-error');
    await expect(warning).toBeVisible({ timeout: 20_000 });
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.ops-message')).toHaveText(t.declineSaved);
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toBeVisible();
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: t.confirmClass, exact: true })).toBeDisabled();
    const retry = warning.getByRole('button');
    await expect(retry).toBeEnabled();
    await expect(retry).toBeFocused();
    expect(state.calls).toEqual([{ p_class: classId, p_reason: reason }]);
    await capture(page, info, '45-decline-refresh-failed', locale);
    state.failReadAfterCommit = false;
    await retry.click();
    await expect(warning).toHaveCount(0);
    await expect(page.locator('.ops-class-declined')).toContainText(reason);
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: t.declineClass, exact: true })).toHaveCount(0);
    // ClassesTab's committed-decline recovery effect restores the class heading after Retry removes the warning.
    await expect(page.getByRole('heading', { level: 2, name: className, exact: true })).toBeFocused();
    await capture(page, info, '46-decline-refresh-recovered', locale, true);
    expect(state.calls).toEqual([{ p_class: classId, p_reason: reason }]);
    expect(state.blocked).toEqual([]);
  });

  test('cancelled report history explains closure while a protected meeting can still be corrected (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'admin');
    state.declined = true;
    state.protectedReturned = true;
    // The pay page opens on today's period; the class link opens the period of its latest report.
    await page.goto(`/admin/pay?class=${classId}`);
    const group = page.locator('.report-group').filter({ hasText: className });
    await group.locator('summary').click();
    const cancelled = group.locator('.report-item').filter({ hasText: reason });
    const protectedReport = group.locator('.report-item').filter({ hasText: 'Synthetic correction requested' });
    const closedHelp = locale === 'en'
      ? 'This meeting was cancelled. Its report is kept as history and cannot be edited or submitted again.'
      : 'คาบนี้ถูกยกเลิกแล้ว รายงานเก็บไว้เป็นประวัติ และไม่สามารถแก้ไขหรือส่งอีกครั้งได้';
    const resubmitHelp = locale === 'en'
      ? 'Update a returned report in Class logs, then submit again.'
      : 'แก้ไขรายงานที่ส่งกลับในบันทึกการสอน แล้วส่งอีกครั้ง';
    await expect(cancelled).toContainText(reason);
    await expect(cancelled).toContainText(closedHelp);
    await expect(cancelled.locator('.ops-badge[data-status="cancelled-history"]')).toHaveText(reportCopy.cancelledHistory);
    await expect(cancelled).toContainText(reportCopy.cancelledAmount);
    await expect(cancelled).not.toContainText(reportCopy.changes);
    await expect(cancelled.locator('.ops-badge[data-status="rejected"]')).toHaveCount(0);
    await expect(cancelled).not.toContainText(resubmitHelp);
    await expect(protectedReport).toContainText(resubmitHelp);
    await expect(protectedReport).not.toContainText(closedHelp);
    // Wide report cards keep their full layout, while prose stays readable.
    const proseWidths = await group.locator('.report-item p').evaluateAll((paragraphs) => paragraphs.map((paragraph) => {
      const style = getComputedStyle(paragraph);
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      context.font = style.font;
      return { width: paragraph.getBoundingClientRect().width, readableWidth: context.measureText('0').width * 70 };
    }));
    expect(proseWidths.length).toBeGreaterThan(0);
    for (const prose of proseWidths) expect(prose.width).toBeLessThanOrEqual(prose.readableWidth + 1);
    await cancelled.getByText(closedHelp, { exact: true }).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await capture(page, info, '47-cancelled-report-history', locale);
    expect(state.calls).toEqual([]);
    expect(state.blocked).toEqual([]);
  });
  test('teacher sees cancelled report as retained history without an edit action (' + locale + ')', async ({ page }, info) => {
    const state = await fixture(page, locale, 'teacher');
    state.declined = true;
    state.protectedReturned = true;
    await page.goto('/teach/logs?class=' + classId);
    const cancelled = page.locator('.ops-sessions > li[data-status="cancelled-history"]').filter({ hasText: reason });
    await expect(cancelled).toBeVisible();
    await expect(cancelled.locator('.ops-badge')).toHaveText(reportCopy.cancelledHistory);
    await expect(cancelled).toContainText(reportCopy.cancelledReportHelp);
    await expect(cancelled).not.toContainText(reportCopy.changes);
    await expect(cancelled.getByRole('button')).toHaveCount(0);
    // A different, protected meeting remains a returned report rather than being
    // relabelled solely because its class was declined.
    const protectedReport = page.locator('.ops-sessions > li[data-status="rejected"]');
    await expect(protectedReport).toContainText('Synthetic correction requested');
    // The teacher's status filter is counted segments (M5).
    const status = page.getByRole('group', { name: reportCopy.reportStatus, exact: true });
    await status.getByRole('button').filter({ hasText: reportCopy.cancelledHistory }).click();
    await expect(page.locator('.ops-sessions > li')).toHaveCount(1);
    await cancelled.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await capture(page, info, '51-teacher-cancelled-report-history', locale);
    expect(state.calls).toEqual([]);
    expect(state.blocked).toEqual([]);
  });

}
