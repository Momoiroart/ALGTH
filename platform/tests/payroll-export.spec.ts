import { test, expect, type Page } from '@playwright/test';
import { payrollEn } from '../apps/web/src/i18n/payroll.en';
import { payrollTh } from '../apps/web/src/i18n/payroll.th';
import { opsEn } from '../apps/web/src/i18n/ops.en';
import { opsTh } from '../apps/web/src/i18n/ops.th';
import { reportsEn } from '../apps/web/src/i18n/reports.en';
import { assertPayrollGeometry, installPayrollReadMocks, loginPayroll, payrollDemo, payrollFixture,
  readPayrollDownload, setPayrollDates, type PayrollLocale } from './support/payroll-export';

// Real synthetic demo sign-in, locally mocked read-only operation rows. These checks prove
// date/CSV/UI behavior, not live RLS, real reconciliation, payment acceptance or capacity.
const panel = (page: Page) => page.locator('.payroll-export');
const copyFor = (locale: PayrollLocale) => locale === 'en' ? payrollEn : payrollTh;
async function openPayroll(page: Page, locale: PayrollLocale = 'en') {
  await loginPayroll(page, locale);
  await page.goto('/admin/pay');
  await expect(panel(page).getByRole('heading', { name: copyFor(locale).title, exact: true })).toBeVisible();
}
async function downloadPayroll(page: Page, locale: PayrollLocale = 'en') {
  const [download] = await Promise.all([page.waitForEvent('download'),
    panel(page).getByRole('button', { name: copyFor(locale).download, exact: true }).click()]);
  return { download, ...(await readPayrollDownload(download)) };
}

for (const locale of ['th', 'en'] as const) test(`payroll CSV keeps approval snapshots and Bangkok date boundaries: ${locale}`, async ({ page }, info) => {
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
  try {
    await openPayroll(page, locale);
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    const [year, month, day] = today.split('-').map(Number);
    const prefix = today.slice(0, 7), lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    await expect(page.locator('#payroll-start')).toHaveValue(`${prefix}-${day <= 15 ? '01' : '16'}`);
    await expect(page.locator('#payroll-end')).toHaveValue(`${prefix}-${day <= 15 ? '15' : String(lastDay)}`);
    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    const copy = copyFor(locale), summary = panel(page).locator('.payroll-export-summary');
    await expect(summary.locator('div').filter({ has: page.getByText(copy.reports, { exact: true }) }).locator('dd')).toHaveText('3');
    await expect(summary.locator('div').filter({ has: page.getByText(copy.notPayable, { exact: true }) }).locator('dd')).toHaveText('2');
    await expect(summary).toContainText(`${copy.unpriced}: 1`);
    await expect(summary.locator('div').filter({ has: page.getByText(copy.amount, { exact: true }) }).locator('dd')).toContainText('125.35');
    await expect(panel(page)).toContainText(copy.shadow);
    await expect(page.getByText(locale === 'en' ? opsEn.lockPeriod : opsTh.lockPeriod, { exact: true })).toHaveCount(0);
    const result = await downloadPayroll(page, locale);
    expect(result.download.suggestedFilename()).toBe('payroll-2026-10-01_to_2026-10-15.csv');
    expect(result.rows).toHaveLength(3);
    expect(result.rows.map(row => row.report_id).sort()).toEqual(fixture.expectedCsvRows.map(row => row.report_id).sort());
    for (const expected of fixture.expectedCsvRows) {
      const row = result.rows.find(item => item.report_id === expected.report_id)!;
      expect(row.session_id).toBe(expected.session_id);
      expect(row.teaching_date).toBe(expected.teaching_date);
      expect(row.duration_minutes).toBe(expected.duration_minutes);
      expect(row.payable).toBe(expected.payable);
      expect(Number(row.amount_thb)).toBe(expected.amount);
      expect([row.period_start, row.period_end, row.payday]).toEqual(['2026-10-01', '2026-10-15', '2026-10-16']);
    }
    const paid = result.rows.find(row => row.report_id === fixture.ids.paid)!;
    expect(paid).toEqual({ period_start: '2026-10-01', period_end: '2026-10-15', payday: '2026-10-16',
      teaching_date: '2026-10-01', starts_at: '2026-09-30T17:00:00.000Z', ends_at: '2026-09-30T18:30:00.000Z',
      duration_minutes: '90', report_id: fixture.ids.paid, session_id: fixture.expectedCsvRows[0].session_id,
      teacher_id: payrollDemo.teacher, teacher: "'=Payroll \"Teacher\", ไทย", class_id: fixture.ids.classA,
      class_code: 'sy-payroll-qa', class: "'+Payroll \"Group\", ไทย", branch: 'Samyan', kind: 'group',
      pay_kind: 'regular', course: 'basic', present: '2', total: '3', english: 'true', ta: 'false',
      session_status: 'scheduled', payable: 'true', amount_thb: '125.35', reasons: '', approved_at: '2026-11-01T00:00:00.000Z' });
    expect(result.rows.find(row => row.report_id === fixture.ids.unrated)).toMatchObject({
      starts_at: '2026-10-15T16:30:00.000Z', ends_at: '2026-10-15T18:00:00.000Z', english: 'false', ta: 'true' });
    expect(result.rows.find(row => row.report_id === fixture.ids.cancelled)!.session_status).toBe('cancelled');
    expect(result.rows.find(row => row.report_id === fixture.ids.unrated)!.reasons).toBe('no-rate');
    expect(result.rows.find(row => row.report_id === fixture.ids.cancelled)!.reasons).toBe('not-taught');
    expect(result.text).not.toContain('99999.99');
    expect(result.text).not.toContain(payrollDemo.pupil);
    expect(result.text).not.toMatch(/@example\.test|PRIVATE_|PUPIL_/);
    expect(result.rows.filter(row => row.payable === 'true').reduce((amount, row) => amount + Number(row.amount_thb), 0)).toBe(125.35);
    await assertPayrollGeometry(page);
    if (info.project.name === 'phone') {
      await page.setViewportSize({ width: 375, height: 812 }); await assertPayrollGeometry(page);
      await page.setViewportSize({ width: 844, height: 390 }); await assertPayrollGeometry(page);
    }
  } finally { guard.assertNoWrites(); }
});

test('partial cutover dates keep canonical period metadata; the next half starts at Bangkok midnight', async ({ page }) => {
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
  try {
    await openPayroll(page);
    await setPayrollDates(page, '2026-10-08', '2026-10-15');
    const partial = await downloadPayroll(page);
    expect(partial.download.suggestedFilename()).toBe('payroll-2026-10-08_to_2026-10-15.csv');
    expect(partial.rows.map(row => row.report_id).sort()).toEqual([fixture.ids.cancelled, fixture.ids.unrated].sort());
    for (const row of partial.rows) expect([row.period_start, row.period_end, row.payday]).toEqual(['2026-10-01', '2026-10-15', '2026-10-16']);
    await setPayrollDates(page, '2026-10-16', '2026-10-31');
    const next = await downloadPayroll(page);
    expect(next.download.suggestedFilename()).toBe('payroll-2026-10-16_to_2026-10-31.csv');
    expect(next.rows).toHaveLength(1);
    expect(next.rows[0].report_id).toBe(fixture.ids.next);
    expect(next.rows[0].teaching_date).toBe('2026-10-16');
    expect([next.rows[0].period_start, next.rows[0].period_end, next.rows[0].payday]).toEqual(['2026-10-16', '2026-10-31', '2026-11-01']);
  } finally { guard.assertNoWrites(); }
});

test('empty, cross-period, reversed and missing dates disable download with an accessible explanation', async ({ page }) => {
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
  try {
    await openPayroll(page);
    const button = panel(page).getByRole('button', { name: payrollEn.download, exact: true });
    await setPayrollDates(page, '2026-09-01', '2026-09-15');
    await expect(panel(page).getByText(payrollEn.empty, { exact: true })).toBeVisible();
    await expect(button).toBeDisabled();
    for (const [start, end] of [['2026-10-15', '2026-10-16'], ['2026-10-10', '2026-10-09'], ['', '2026-10-15']]) {
      await setPayrollDates(page, start, end);
      await expect(panel(page).getByRole('alert')).toHaveText(payrollEn.invalid);
      await expect(page.locator('#payroll-start')).toHaveAttribute('aria-invalid', 'true');
      await expect(button).toBeDisabled();
    }
    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    await expect(button).toBeEnabled();
  } finally { guard.assertNoWrites(); }
});

test('report class/status filters do not narrow the all-class payroll download', async ({ page }) => {
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
  try {
    await openPayroll(page);
    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    await page.getByRole('combobox', { name: opsEn.classLabel, exact: true }).selectOption(fixture.ids.classB);
    await page.getByRole('combobox', { name: reportsEn.reportStatus, exact: true }).selectOption('imported');
    await expect(page.locator('.report-groups .report-item')).toHaveCount(0);
    const result = await downloadPayroll(page);
    expect(result.rows.map(row => row.report_id).sort()).toEqual([fixture.ids.paid, fixture.ids.unrated, fixture.ids.cancelled].sort());
  } finally { guard.assertNoWrites(); }
});

test('non-payable missing amount stays blank; malformed approved data prevents a file', async ({ page }) => {
  const fixture = payrollFixture();
  fixture.rows.teaching_logs.find(row => row.id === fixture.ids.unrated)!.pay_amount = null;
  const guard = await installPayrollReadMocks(page, fixture);
  try {
    await openPayroll(page); await setPayrollDates(page, '2026-10-01', '2026-10-15');
    const result = await downloadPayroll(page);
    expect(result.rows.find(row => row.report_id === fixture.ids.unrated)!.amount_thb).toBe('');
    fixture.rows.teaching_logs.find(row => row.id === fixture.ids.paid)!.pay_amount = null;
    await page.reload();
    await expect(panel(page).getByRole('heading', { name: payrollEn.title, exact: true })).toBeVisible();
    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    await expect(panel(page).getByRole('alert')).toHaveText(payrollEn.issues.replace('{count}', '1'));
    await expect(panel(page).getByRole('button', { name: payrollEn.download, exact: true })).toBeDisabled();
  } finally { guard.assertNoWrites(); }
});

test('a real synthetic teacher keeps the income page without the admin export panel', async ({ page }) => {
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture, 'teacher');
  try {
    await loginPayroll(page, 'en', 'teacher'); await page.goto('/teach/income');
    await expect(page.getByRole('heading', { name: reportsEn.reports, exact: true })).toBeVisible();
    await expect(page.locator('.report-groups')).toBeVisible();
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: payrollEn.download, exact: true })).toHaveCount(0);
  } finally { guard.assertNoWrites(); }
});
