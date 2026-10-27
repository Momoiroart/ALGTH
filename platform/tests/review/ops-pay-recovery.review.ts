import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { payrollEn } from '../../apps/web/src/i18n/payroll.en';
import { payrollTh } from '../../apps/web/src/i18n/payroll.th';
import { adminPayEn } from '../../apps/web/src/i18n/adminPay.en';
import { adminPayTh } from '../../apps/web/src/i18n/adminPay.th';
import { payCourseEn } from '../../apps/web/src/i18n/payCourse.en';
import { payCourseTh } from '../../apps/web/src/i18n/payCourse.th';
import { payCorrectionEn } from '../../apps/web/src/i18n/payCorrection.en';
import { payCorrectionTh } from '../../apps/web/src/i18n/payCorrection.th';
import { reportsEn } from '../../apps/web/src/i18n/reports.en';
import { reportsTh } from '../../apps/web/src/i18n/reports.th';
import { installPayrollReadMocks, loginPayroll, payrollFixture, setPayrollDates } from '../support/payroll-export';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack: GPT's operations batch at round 3 (gpt/ops-review-round2 98992c9): the admin pay scope (all, or
// narrowed to a class), the export blocked by an approved report with only a missing rate, the two repair dialogs
// (Set course for pay, Recalculate pay), a locked period that hides Set course for pay, and the teacher's "Schedule
// extra today" form. PC 1440, tablet 834 and phone 390, in English and Thai. The six migrations are not on the local
// demo database yet, so operations rows are the payroll QA fixture answered in the browser (support/payroll-export.ts),
// with the Recalculate preview answered here too; sign-in is the real local synthetic admin or teacher. Nothing is
// written: every other write is refused and counted. REVIEW_TOPIC=ops-pay-recovery PW_PORT=<free port> pnpm review ops-pay-recovery.review

type Locale = 'en' | 'th';
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const copies = (locale: Locale) => locale === 'en'
  ? { payroll: payrollEn, admin: adminPayEn, course: payCourseEn, fix: payCorrectionEn, reports: reportsEn }
  : { payroll: payrollTh, admin: adminPayTh, course: payCourseTh, fix: payCorrectionTh, reports: reportsTh };
const scope = 'Synthetic payroll QA rows answered in the browser; real local sign-in. Nothing is saved.';
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) => {
  expect(await noSideScroll(page), `${id}: no sideways scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} ${scope}`, fullPage: false });
};
const term = (page: Page, label: string) => page.locator('.admin-pay-summary div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd');

for (const locale of ['en', 'th'] as const) {
  const c = copies(locale);

  test(`${locale} admin pay: all classes, then one class`, async ({ page }, info) => {
    const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
    try {
      await loginPayroll(page, locale);
      await page.goto('/admin/pay');
      await setPayrollDates(page, '2026-10-01', '2026-10-15');
      await expect(term(page, c.admin.approvedPayable)).toContainText('125.35');
      await expect(page.locator('.payroll-export').getByRole('button', { name: c.payroll.download, exact: true })).toBeEnabled();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await shot(page, info, locale, '01-pay-all', 'Admin pay: all teachers and classes, 1-15 Oct',
        `Location: /admin/pay as the admin, Teaching dates 1-15 Oct, all branches, teachers and classes. Inspect: the filters, the three totals and the export. Expected: approved payable 125.35, 1 awaiting approval, 3 excluded; "${c.payroll.download}" enabled.`);
      await page.locator('#admin-pay-class').selectOption(fixture.ids.classB);
      await expect(term(page, c.admin.approvedPayable)).toContainText('0.00');
      await expect(term(page, c.admin.excluded)).toHaveText('1');
      await page.locator('#admin-pay-class').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '02-pay-one-class', 'Admin pay: one class',
        `Location: the same page with Class "Payroll QA without a rate". Inspect: the totals, the export line and Reports by class. Expected: the totals, the reports and the CSV cover only that class (0.00 payable, 1 excluded).`);
      guard.assertNoWrites();
    } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); }
  });

  test(`${locale} admin pay: a missing rate blocks the export, and the two repairs`, async ({ page }, info) => {
    const fixture = payrollFixture({ unrated: 'blocking' }), guard = await installPayrollReadMocks(page, fixture);
    const previews: unknown[] = [];
    await page.route('**/rest/v1/rpc/preview_teaching_pay', async route => {
      previews.push(route.request().postDataJSON());
      await route.fulfill({ json: { log_id: fixture.ids.unrated, changed: true, token: '0123456789abcdef0123456789abcdef',
        before: { payable: false, amount: 0, detail: { reasons: ['no-rate'] } },
        after: { payable: true, amount: '500.00', detail: { reasons: [] } },
        context: { reviewed_at: '2026-10-20T00:00:00.000Z', starts_at: '2026-10-15T16:30:00.000Z', ends_at: '2026-10-15T18:00:00.000Z' } } });
    });
    try {
      await loginPayroll(page, locale);
      await page.goto('/admin/pay');
      await setPayrollDates(page, '2026-10-01', '2026-10-15');
      const panel = page.locator('.payroll-export');
      await expect(panel.getByRole('alert')).toHaveText(c.payroll.unpricedBlocked.replace('{count}', '1'));
      const blocking = panel.getByRole('list', { name: c.payroll.unpricedMeetings });
      await blocking.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '03-export-blocked', 'Export blocked by a missing rate',
        `Location: /admin/pay, 1-15 Oct, with one approved report recorded with no confirmed rate. Inspect: the export. Expected: "${c.payroll.download}" disabled, the alert "${c.payroll.unpricedBlocked.replace('{count}', '1')}", and the meeting listed with a link and "${c.payroll.rateHelp}".`);

      await blocking.getByRole('link').click();
      const card = page.locator(`#pay-report-${fixture.ids.unrated}`);
      await expect(card).toBeVisible();
      await expect(card.getByRole('button', { name: c.course.action, exact: true })).toBeVisible();
      await expect(card.getByRole('button', { name: c.fix.action, exact: true })).toBeVisible();
      await card.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '04-report-repairs', 'The blocking report, with its two repairs',
        `Location: the link from the blocked export (its pay period and class). Inspect: the opened report. Expected: "Not payable: no confirmed rate" style reason, and the buttons "${c.course.action}" and "${c.fix.action}".`);

      await card.getByRole('button', { name: c.course.action, exact: true }).click();
      const courseDialog = page.locator('dialog.pay-course[open]');
      await expect(courseDialog.getByRole('heading', { name: c.course.title })).toBeVisible();
      await shot(page, info, locale, '05-set-course-dialog', `${c.course.title}`,
        `Location: "${c.course.action}" on that report. Inspect: the dialog. Expected: "${c.course.title}", the recorded courses, the course choices (1-4) and a required reason; nothing is saved in this pack.`);
      await page.keyboard.press('Escape');
      await expect(courseDialog).toHaveCount(0);

      await card.getByRole('button', { name: c.fix.action, exact: true }).click();
      const fixDialog = page.locator('dialog.pay-correction:not(.pay-course)[open]');
      await expect(fixDialog.getByRole('heading', { name: c.fix.title })).toBeVisible();
      await expect(fixDialog).toContainText('500');
      // React's development double effect may ask twice; every preview is for this report.
      expect(previews.length).toBeGreaterThan(0);
      expect(previews.every(body => (body as { p_log?: string }).p_log === fixture.ids.unrated)).toBe(true);
      await shot(page, info, locale, '06-recalculate-preview', `${c.fix.title}`,
        `Location: "${c.fix.action}" on that report after a course is set. Inspect: the preview. Expected: before "not payable, no rate", after "payable 500.00", a required reason, and the confirm step; the preview is answered in the browser.`);
      await page.keyboard.press('Escape');
      guard.assertNoWrites();
    } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); }
  });

  test(`${locale} admin pay: a locked period hides Set course for pay`, async ({ page }, info) => {
    const fixture = payrollFixture({ unrated: 'blocking' });
    fixture.rows.pay_periods = [{ org_id: fixture.rows.ops_settings[0].org_id, start_date: '2026-10-01', end_date: '2026-10-15',
      payday: '2026-10-16', locked_at: '2026-10-16T02:00:00.000Z', locked_by: fixture.ids.admin }];
    const guard = await installPayrollReadMocks(page, fixture);
    try {
      await loginPayroll(page, locale);
      await page.goto(`/admin/pay?from=2026-10-01&to=2026-10-15&class=${fixture.ids.classB}&report=${fixture.ids.unrated}#pay-report-${fixture.ids.unrated}`);
      const card = page.locator(`#pay-report-${fixture.ids.unrated}`);
      await expect(card).toBeVisible();
      await expect(card.getByRole('button', { name: c.course.action, exact: true })).toHaveCount(0);
      await card.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '07-locked-no-course-button', 'A locked period: no Set course for pay',
        `Location: the same report when 1-15 Oct is locked. Inspect: the report's buttons. Expected: no "${c.course.action}" (the server refuses a locked period); "${c.fix.action}" may stay, and refuses with a clear message.`);
      guard.assertNoWrites();
    } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); }
  });

  test(`${locale} teacher: Schedule extra today`, async ({ page }, info) => {
    const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture, 'teacher');
    try {
      await loginPayroll(page, locale, 'teacher');
      await page.goto('/teach/logs');
      const open = page.getByRole('button', { name: c.reports.extraOpen, exact: true });
      await expect(open).toBeVisible();
      await open.click();
      const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('input[name="date"]')).toHaveValue(new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10));
      await shot(page, info, locale, '08-teacher-extra-today', `${c.reports.extraOpen}`,
        `Location: /teach/logs as the teacher, "${c.reports.extraOpen}". Inspect: the form. Expected: today's date fixed, a start time later today (also after an earlier class has ended), the class choice, length and room; the pay note asks an admin to set the course when none is set.`);
      await page.keyboard.press('Escape');
      guard.assertNoWrites();
    } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); }
  });
}
