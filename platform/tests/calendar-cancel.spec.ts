import { openSignIn } from './support/sign-in';
import { expect, test, type Page, type Route } from '@playwright/test';
import { calendarEn } from '../apps/web/src/i18n/calendar.en';
import { calendarTh } from '../apps/web/src/i18n/calendar.th';
import { routeKeyset } from './support/keyset-mock';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const classId = 'ed980000-0000-4000-8000-000000000001';
const otherClassId = 'ed980000-0000-4000-8000-000000000002';
const className = 'Synthetic urgent meeting controls';
const dates = { past: '2026-09-20', submitted: '2026-09-21', approved: '2026-09-22', locked: '2026-09-23', race: '2026-09-24', future: '2026-09-30' } as const;
const sessions = Object.entries(dates).map(([key, day], index) => ({
  id: `ed981000-0000-4000-8000-00000000000${index + 1}`,
  org_id: org, class_id: classId, teacher_id: teacher, room_id: null,
  starts_at: `${day}T03:00:00Z`, ends_at: `${day}T04:30:00Z`, status: 'scheduled',
  unscheduled: true, pay_kind: 'regular', course_levels: [], key,
}));

async function login(page: Page, locale: 'en' | 'th', role: 'admin' | 'teacher' = 'admin') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(`demo.${role}.a@example.test`);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(role === 'admin' ? /\/admin$/ : /\/teach$/);
  await page.clock.install({ time: new Date('2026-09-28T08:00:00Z') });
}

async function openDay(page: Page, day: string) {
  // Full Month dates now open the Day timetable; return to Month before another date.
  await page.locator('.calendar-view-options button').nth(2).click();
  await page.locator(`.calendar-date time[datetime="${day}"]`).click();
  // Day cards show the class code, never the class name (cd6b3eae): find the day's meeting by its session.
  const id = sessions.find(session => session.starts_at.startsWith(day))!.id;
  const entry = page.locator(`.dense-day-session[data-session-id="${id}"]:visible`);
  await expect(entry).toBeVisible();
  await entry.click();
  const dialog = page.getByRole('dialog', { name: className });
  await expect(dialog).toBeVisible();
  return dialog;
}

for (const locale of ['en', 'th'] as const) {
  test(`admin can cancel a past unreported meeting while reports and period locks explain blocks (${locale})`, async ({ page }, info) => {
    test.setTimeout(90_000); // This case opens six dialogs and exercises two failed RPCs.
    const rows: Array<Omit<(typeof sessions)[number], 'key'> & { cancel_reason?: string }> = sessions.map(({ key: _key, ...row }) => ({ ...row }));
    const ids = Object.fromEntries(sessions.map(row => [row.key, row.id]));
    const blockedWrites: string[] = [];
    const cancelCalls: Record<string, unknown>[] = [];
    const newlyReported = new Set<string>();
    let futureStatusReads = 0;
    const slipReads: Record<string, number> = {};
    await login(page, locale);
    await page.route('**/functions/v1/**', route => {
      blockedWrites.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
      return route.abort();
    });
    await routeKeyset(page, '**/rest/v1/**', async (route: Route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      if (path.endsWith('/rpc/platform_health')) return route.continue();
      // W8's read-only report summaries (a POST RPC): no reports for these synthetic meetings.
      if (path.endsWith('/rpc/meeting_report_summaries')) return route.fulfill({ json: ((route.request().postDataJSON() as { p_sessions?: string[] })?.p_sessions ?? []).map(session_id => ({ session_id, reports: [] })) });
      if (path.endsWith('/rpc/get_calendar_sessions')) return route.fulfill({ json: rows });
      if (path.endsWith('/rpc/get_teaching_calendar_context') || path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], class_members: [], profiles: [] } });
      // The day card's slip panel (read-only POST RPCs): no slips. Counted so the gate log shows reads per dialog open.
      if (path.endsWith('/rpc/list_payment_slips')) { slipReads[request.method()] = (slipReads[request.method()] ?? 0) + 1; return route.fulfill({ json: [] }); }
      if (path.endsWith('/rpc/payment_slip_qr_enabled')) return route.fulfill({ json: false });
      if (request.method() === 'GET') {
        if (path.endsWith('/classes') && url.searchParams.get('select') === '*') return route.fulfill({ json: [
          { id: classId, org_id: org, name: className, teacher_id: teacher, status: 'active', needs_admin_review: true },
          { id: otherClassId, org_id: org, name: 'Synthetic other class', teacher_id: teacher, status: 'active' },
        ] });
        if (path.endsWith('/teaching_logs') && url.searchParams.get('select') === 'status') {
          const requestedId = url.searchParams.get('session_id')?.replace('eq.', '');
          if (requestedId === ids.future) futureStatusReads += 1;
          const status = requestedId === ids.submitted || newlyReported.has(requestedId ?? '') ? 'submitted' : requestedId === ids.approved ? 'approved' : undefined;
          return route.fulfill({ json: status ? [{ status }] : [] });
        }
        if (path.endsWith('/sessions')) return route.fulfill({ json: [...rows, {
          ...rows[0], id: 'ed981000-0000-4000-8000-000000000009', class_id: otherClassId,
        }] });
        if (path.endsWith('/teaching_logs')) return route.fulfill({ json: [{
          id: 'ed982000-0000-4000-8000-000000000001', org_id: org, session_id: ids.approved,
          author_id: teacher, status: 'approved', lessons: [], present: 1, total: 1, guests: 0,
          note: 'Synthetic approved report reached from calendar', payable: true, pay_amount: 500,
          created_at: '2026-09-22T05:00:00Z', updated_at: '2026-09-22T05:00:00Z',
        }, {
          id: 'ed982000-0000-4000-8000-000000000002', org_id: org, session_id: ids.submitted,
          author_id: teacher, status: 'submitted', lessons: ['Synthetic lesson'], present: 1, total: 1, guests: 0,
          note: 'Synthetic submitted report for selected class', payable: false, pay_amount: 0,
          created_at: '2026-09-21T05:00:00Z', updated_at: '2026-09-21T05:00:00Z',
        }, {
          id: 'ed982000-0000-4000-8000-000000000003', org_id: org, session_id: 'ed981000-0000-4000-8000-000000000009',
          author_id: teacher, status: 'submitted', lessons: ['Other lesson'], present: 1, total: 1, guests: 0,
          note: 'Synthetic other class report', payable: false, pay_amount: 0,
          created_at: '2026-09-21T05:00:00Z', updated_at: '2026-09-21T05:00:00Z',
        }, {
          id: 'ed982000-0000-4000-8000-000000000004', org_id: org, session_id: ids.past,
          author_id: teacher, status: 'draft', lessons: [], present: 0, total: 1, guests: 0,
          note: 'Synthetic cancelled draft history', payable: false, pay_amount: 0,
          created_at: '2026-09-20T05:00:00Z', updated_at: '2026-09-20T05:00:00Z',
        }] });
        return route.continue();
      }
      if (path.endsWith('/rpc/cancel_session')) {
        const args = request.postDataJSON();
        cancelCalls.push(args);
        if (args.p_id === ids.locked) return route.fulfill({ status: 403, json: { code: '42501', message: 'Pay period is locked' } });
        if (args.p_id === ids.race) return route.fulfill({ status: 403, json: { code: '42501', message: 'Session has a submitted log' } });
        const index = rows.findIndex(row => row.id === args.p_id);
        if (index < 0) return route.abort();
        rows[index] = { ...rows[index], status: 'cancelled', cancel_reason: args.p_reason };
        return route.fulfill({ json: rows[index] });
      }
      if (path.endsWith('/rpc/teaching_log_evidence')) return route.fulfill({ json: { matches: true, flags: [] } });
      if (request.method() === 'HEAD') return route.continue();
      blockedWrites.push(`${request.method()} ${path}`);
      return route.abort();
    });
    await page.goto(`/admin/calendar?class=${classId}`);
    await expect(page.locator('.session-calendar')).toBeVisible();

    const past = await openDay(page, dates.past);
    // Since R9/R-T (30 Sep) a past unreported meeting can also be edited; cancellation stays outside those panels.
    await expect(past.locator('details input[name="reason"]')).toHaveCount(0);
    await expect(past.locator('input[name="reason"]')).toBeVisible();
    await expect(past.locator('input[name="reason"]')).toHaveAttribute('maxlength', '500');
    await past.screenshot({ path: info.outputPath(`${locale}-past-cancel.png`) });
    await past.locator('form:has(input[name="reason"]) button[type="submit"]').click();
    expect(cancelCalls).toHaveLength(0);
    await expect(past.locator('input[name="reason"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(past.locator('#calendar-cancel-error')).toHaveText(locale === 'en' ? 'Enter a reason before cancelling.' : 'กรุณาระบุเหตุผลก่อนยกเลิก');
    await past.locator('input[name="reason"]').fill('   ');
    await past.locator('form:has(input[name="reason"]) button[type="submit"]').click();
    await expect(past.locator('input[name="reason"]')).toBeFocused();
    // The description also carries the help and privacy notes; the error must be part of it.
    await expect(past.locator('input[name="reason"]')).toHaveAccessibleDescription(locale === 'en'
      ? /Enter a reason before cancelling\./ : /กรุณาระบุเหตุผลก่อนยกเลิก/);
    await expect(past.locator('form').filter({ has: page.locator('input[name="reason"]') })).toHaveAttribute('novalidate', '');
    await expect(past.locator('input[name="reason"]')).toHaveCSS('border-top-width', '2px');
    await expect(past.locator('input[name="reason"]')).toHaveCSS('border-top-color', 'rgb(161, 39, 39)');
    await expect(past.locator('input[name="reason"]')).toHaveCSS('outline-style', 'solid');
    await expect(past.locator('input[name="reason"]')).toHaveCSS('outline-width', '3px');
    await expect(past.locator('input[name="reason"]')).toHaveCSS('outline-offset', '2px');
    await past.screenshot({ path: info.outputPath(`${locale}-cancel-inline-error.png`) });
    expect(cancelCalls).toHaveLength(0);
    await past.locator('input[name="reason"]').fill('Synthetic cancellation reason');
    await expect(past.locator('#calendar-cancel-help')).toHaveAttribute('role', 'status');
    await past.locator('form:has(input[name="reason"]) button[type="submit"]').click();
    expect(cancelCalls).toHaveLength(0);
    await expect(past.getByRole('button', { name: locale === 'en' ? 'Confirm cancellation' : 'ยืนยันการยกเลิก', exact: true })).toBeVisible();
    await expect(past.locator('#calendar-cancel-help')).toHaveAttribute('role', 'status');
    // Changing the reason resets the confirmation; the first tap cannot write.
    await past.locator('input[name="reason"]').fill('Synthetic revised cancellation reason');
    await expect(past.getByRole('button', { name: locale === 'en' ? 'Cancel session' : 'ยกเลิกคาบเรียน', exact: true })).toBeVisible();
    await past.locator('input[name="reason"]').fill('Synthetic cancellation reason');
    await past.locator('form:has(input[name="reason"]) button[type="submit"]').click();
    expect(cancelCalls).toHaveLength(0);
    await past.screenshot({ path: info.outputPath(`${locale}-cancel-confirm.png`) });
    await past.getByRole('button', { name: locale === 'en' ? 'Confirm cancellation' : 'ยืนยันการยกเลิก', exact: true }).click();
    await expect(past).not.toBeVisible();
    expect(cancelCalls).toEqual([{ p_id: ids.past, p_reason: 'Synthetic cancellation reason' }]);

    const future = await openDay(page, dates.future);
    await expect(future.locator('details input[name="reason"]')).toHaveCount(0);
    await expect(future.locator('input[name="reason"]')).toBeVisible();
    await page.keyboard.press('Escape');
    newlyReported.add(ids.future);
    const newlyBlocked = await openDay(page, dates.future);
    await expect(newlyBlocked).toContainText(locale === 'en' ? 'A report has been submitted' : 'มีรายงานที่ส่งแล้ว');
    await expect(newlyBlocked.locator('input[name="reason"]')).toHaveCount(0);
    expect(futureStatusReads).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Escape');

    for (const key of ['submitted', 'approved'] as const) {
      const dialog = await openDay(page, dates[key]);
      const notice = locale === 'en'
        ? key === 'submitted' ? 'A report has been submitted' : 'An approved report belongs to this meeting'
        : key === 'submitted' ? 'มีรายงานที่ส่งแล้ว' : 'มีรายงานที่อนุมัติแล้ว';
      await expect(dialog).toContainText(notice);
      await expect(dialog.locator('input[name="reason"]')).toHaveCount(0);
      const reportLink = dialog.getByRole('link', { name: key === 'submitted'
        ? (locale === 'en' ? calendarEn : calendarTh).reviewSubmittedReport
        : (locale === 'en' ? calendarEn : calendarTh).classReports });
      await expect(reportLink).toHaveAttribute('href', `/admin/${key === 'submitted' ? 'logs' : 'pay'}?class=${classId}`);
      await expect(reportLink).toHaveCSS('text-decoration-line', 'underline');
      await dialog.screenshot({ path: info.outputPath(`${locale}-${key}-blocked.png`) });
      await page.keyboard.press('Escape');
    }

    const submitted = await openDay(page, dates.submitted);
    await submitted.getByRole('link', { name: (locale === 'en' ? calendarEn : calendarTh).reviewSubmittedReport }).click();
    await expect(page).toHaveURL(`/admin/logs?class=${classId}`);
    const review = page.locator('.ops-review').filter({ hasText: 'Synthetic submitted report for selected class' });
    const context = page.locator('.report-review-context');
    await expect(context).toContainText(className);
    await expect(context).toContainText(locale === 'en' ? 'Reviewing submitted reports for' : 'กำลังตรวจรายงานที่ส่งแล้วของ');
    expect(await context.getByRole('link').evaluate(link => getComputedStyle(link).color))
      .toBe(await context.evaluate(element => getComputedStyle(element).color));
    const linkContrast = await context.getByRole('link').evaluate(link => {
      const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (color: number[]) => color.slice(0, 3).map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
      let background = [255, 255, 255];
      for (let element: Element | null = link; element; element = element.parentElement) {
        const paint = getComputedStyle(element).backgroundColor;
        if (paint !== 'transparent' && !paint.startsWith('rgba(0, 0, 0, 0)')) { background = rgb(paint); break; }
      }
      const light = luminance(rgb(getComputedStyle(link).color));
      const surface = luminance(background);
      return (Math.max(light, surface) + 0.05) / (Math.min(light, surface) + 0.05);
    });
    expect(linkContrast).toBeGreaterThanOrEqual(4.5);
    await expect(review).toBeVisible();
    await expect(review.getByRole('button', { name: locale === 'en' ? 'Approve' : 'อนุมัติ' })).toBeVisible();
    await expect(review.getByRole('button', { name: locale === 'en' ? 'Send back' : 'ส่งกลับให้แก้' })).toBeVisible();
    await expect(page.locator('.ops-review').filter({ hasText: 'Synthetic other class report' })).toHaveCount(0);
    await context.screenshot({ path: info.outputPath(`${locale}-submitted-context.png`) });
    await review.screenshot({ path: info.outputPath(`${locale}-submitted-review.png`) });
    const showAll = context.getByRole('link', { name: locale === 'en' ? 'Show all submitted reports' : 'แสดงรายงานที่ส่งแล้วทั้งหมด' });
    await showAll.focus();
    await expect(showAll).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/admin/logs');
    await expect(page.locator('.report-review-context')).toHaveCount(0);
    await expect(page.locator('.ops-review').filter({ hasText: 'Synthetic other class report' })).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${locale}-show-all-focus.png`) });
    await expect(page.getByRole('heading', { name: locale === 'en' ? 'Waiting for review' : 'รอตรวจ', exact: true })).toBeFocused();
    await page.goto(`/admin/calendar?class=${classId}`);
    await expect(page.locator('.session-calendar')).toBeVisible();

    for (const key of ['locked', 'race'] as const) {
      const dialog = await openDay(page, dates[key]);
      await dialog.locator('input[name="reason"]').fill('Synthetic request');
      await dialog.locator('form:has(input[name="reason"]) button[type="submit"]').click();
      await dialog.getByRole('button', { name: locale === 'en' ? 'Confirm cancellation' : 'ยืนยันการยกเลิก', exact: true }).click();
      // Since W8 the dialog also carries the report summary's own alert; this is the cancellation's (.ops-flag).
      const error = dialog.locator('[role=alert].ops-flag');
      await expect(error).toBeVisible();
      await expect(error).toBeFocused();
      await expect(error).toHaveText(key === 'locked'
        ? (locale === 'en' ? calendarEn : calendarTh).periodLocked
        : (locale === 'en' ? calendarEn : calendarTh).reportChanged);
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
    }
    const approved = await openDay(page, dates.approved);
    await approved.getByRole('link', { name: (locale === 'en' ? calendarEn : calendarTh).classReports }).click();
    await expect(page).toHaveURL(`/admin/pay?class=${classId}`);
    // Since GPT's admin pay scope (38d1907) the class link sets the scope's class filter.
    await expect(page.locator('#admin-pay-class')).toHaveValue(classId);
    const reportGroup = page.locator('.report-group').filter({ hasText: className });
    await expect(reportGroup).toBeVisible();
    await reportGroup.locator('summary').click();
    await expect(reportGroup.locator('.ops-badge[data-status="approved"]')).toBeVisible();
    await expect(reportGroup).toContainText('Synthetic approved report reached from calendar');
    const cancelledDraft = reportGroup.locator('.report-item').filter({ hasText: 'Synthetic cancelled draft history' });
    await expect(cancelledDraft.locator('.ops-badge[data-status="cancelled-history"]')).toBeVisible();
    await expect(cancelledDraft).toContainText((locale === 'en' ? 'No pay — cancelled meeting, history only' : 'ไม่มีค่าสอน คาบถูกยกเลิกและเก็บไว้เป็นประวัติ'));
    await expect(cancelledDraft).toContainText((locale === 'en' ? 'This meeting was cancelled.' : 'คาบนี้ถูกยกเลิกแล้ว'));
    await cancelledDraft.screenshot({ path: info.outputPath(`${locale}-cancelled-draft.png`) });
    info.annotations.push({ type: 'slip-list-reads', description: `${JSON.stringify(slipReads)} over 9 dialog opens (by method; reads under 30 s old are reused)` });
    expect(blockedWrites).toEqual([]);
  });

  test(`report lookup failure keeps cancellation hidden until Retry succeeds (${locale})`, async ({ page }) => {
    const blockedWrites: string[] = [];
    let recover = false;
    let statusReads = 0;
    await login(page, locale);
    await page.route('**/functions/v1/**', route => {
      blockedWrites.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
      return route.abort();
    });
    await routeKeyset(page, '**/rest/v1/**', route => {
      const request = route.request(); const url = new URL(request.url()); const path = url.pathname;
      if (path.endsWith('/rpc/platform_health')) return route.continue();
      // W8's read-only report summaries (a POST RPC): no reports for these synthetic meetings.
      if (path.endsWith('/rpc/meeting_report_summaries')) return route.fulfill({ json: ((route.request().postDataJSON() as { p_sessions?: string[] })?.p_sessions ?? []).map(session_id => ({ session_id, reports: [] })) });
      if (path.endsWith('/rpc/get_calendar_sessions')) return route.fulfill({ json: sessions.slice(0, 1) });
      if (path.endsWith('/rpc/get_teaching_calendar_context') || path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], class_members: [], profiles: [] } });
      // The day card's slip panel (read-only POST RPCs): no slips, so its own Retry never shows.
      if (path.endsWith('/rpc/list_payment_slips')) return route.fulfill({ json: [] });
      if (path.endsWith('/rpc/payment_slip_qr_enabled')) return route.fulfill({ json: false });
      if (request.method() === 'GET') {
        if (path.endsWith('/classes') && url.searchParams.get('select') === '*') return route.fulfill({ json: [{ id: classId, org_id: org, name: className, teacher_id: teacher, status: 'active' }] });
        if (path.endsWith('/teaching_logs') && url.searchParams.get('select') === 'status') {
          statusReads += 1;
          return recover ? route.fulfill({ json: [] }) : route.fulfill({ status: 503, json: { code: 'PGRST500', message: 'Synthetic report lookup unavailable' } });
        }
        return route.continue();
      }
      if (request.method() === 'HEAD') return route.continue();
      blockedWrites.push(`${request.method()} ${path}`);
      return route.abort();
    });
    await page.goto(`/admin/calendar?class=${classId}`);
    const dialog = await openDay(page, dates.past);
    await expect(dialog.locator('[role=alert].ops-flag')).toContainText(locale === 'en' ? 'Could not check its reports' : 'ตรวจสอบรายงานไม่ได้');
    await expect(dialog.locator('input[name="reason"]')).toHaveCount(0);
    const readsBeforeRetry = statusReads;
    expect(readsBeforeRetry).toBeGreaterThanOrEqual(1);
    recover = true;
    await dialog.locator('[role=alert].ops-flag').getByRole('button', { name: locale === 'en' ? 'Try again' : 'ลองอีกครั้ง' }).click();
    await expect(dialog.locator('input[name="reason"]')).toBeVisible();
    await expect(dialog.locator('[role=alert].ops-flag')).toHaveCount(0);
    expect(statusReads).toBeGreaterThan(readsBeforeRetry);
    expect(blockedWrites).toEqual([]);
  });

  test(`teacher sees the meeting but no admin cancellation controls (${locale})`, async ({ page }) => {
    const blockedWrites: string[] = [];
    let statusReads = 0;
    await login(page, locale, 'teacher');
    await page.route('**/functions/v1/**', route => {
      blockedWrites.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
      return route.abort();
    });
    await routeKeyset(page, '**/rest/v1/**', route => {
      const request = route.request(); const url = new URL(request.url()); const path = url.pathname;
      if (path.endsWith('/rpc/platform_health')) return route.continue();
      // W8's read-only report summaries (a POST RPC): no reports for these synthetic meetings.
      if (path.endsWith('/rpc/meeting_report_summaries')) return route.fulfill({ json: ((route.request().postDataJSON() as { p_sessions?: string[] })?.p_sessions ?? []).map(session_id => ({ session_id, reports: [] })) });
      if (path.endsWith('/rpc/get_calendar_sessions')) return route.fulfill({ json: sessions.slice(0, 1) });
      if (path.endsWith('/rpc/get_teaching_calendar_context') || path.endsWith('/rpc/get_teaching_context')) return route.fulfill({ json: { classes: [], class_members: [], profiles: [] } });
      if (request.method() === 'GET') {
        if (path.endsWith('/classes') && url.searchParams.get('select') === '*') return route.fulfill({ json: [{ id: classId, org_id: org, name: className, teacher_id: teacher, status: 'active' }] });
        if (path.endsWith('/teaching_logs') && url.searchParams.get('select') === 'status') { statusReads += 1; return route.fulfill({ json: [] }); }
        return route.continue();
      }
      if (request.method() === 'HEAD') return route.continue();
      blockedWrites.push(`${request.method()} ${path}`);
      return route.abort();
    });
    await page.goto(`/teach/calendar?class=${classId}`);
    const dialog = await openDay(page, dates.past);
    await expect(dialog.locator('input[name="reason"]')).toHaveCount(0);
    await expect(dialog.locator('summary')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: locale === 'en' ? 'Cancel session' : 'ยกเลิกคาบเรียน' })).toHaveCount(0);
    // R-M (30 Sep): the teacher's own meeting reads its report status once, to decide whether it may move.
    expect(statusReads).toBeLessThanOrEqual(1);
    expect(blockedWrites).toEqual([]);
  });
}
