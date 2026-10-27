import { test, expect } from '@playwright/test';
import { payrollEn } from '../../apps/web/src/i18n/payroll.en';
import { payrollTh } from '../../apps/web/src/i18n/payroll.th';
import { assertPayrollGeometry, installPayrollReadMocks, loginPayroll, payrollFixture,
  readPayrollDownload, setPayrollDates } from '../support/payroll-export';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// REVIEW_TOPIC=payroll-export pnpm review payroll-export.review.ts
// Four viewport images × Thai/English × desktop/tablet/phone = 24 images, never stitched.
// Real local synthetic demo sign-in; operations are browser-only read mocks. No fixtures or
// operations-data writes. The pack proves date/CSV/UI behavior, not RLS or actual payroll acceptance.
// Test server: http://127.0.0.1:5176/login (PW_PORT can change it).
// Student choice demo.student.ready; email choice demo.parent.a@example.test,
// demo.teacher.a@example.test or demo.admin.a@example.test; all LocalDemo!2026.
// Inspect admin Pay export dates, summary, errors and the verified download annotation.
// Student/parent flows are outside this pack; teacher exclusion is in payroll-export.spec.ts.
const evidenceScope = 'Real local synthetic admin sign-in; operation rows are read-only browser mocks. '
  + 'No operations-data writes. Does not establish live RLS, real-data reconciliation, production payroll or physical-device behavior.';

for (const locale of ['th', 'en'] as const) test(`payroll export review: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'payroll-export', 'Only run the payroll-export review pack');
  const fixture = payrollFixture(), guard = await installPayrollReadMocks(page, fixture);
  const copy = locale === 'en' ? payrollEn : payrollTh, panel = page.locator('.payroll-export');
  try {
    await loginPayroll(page, locale);
    await page.goto('/admin/pay');
    await expect(panel.getByRole('heading', { name: copy.title, exact: true })).toBeVisible();
    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    await expect(panel.getByRole('button', { name: copy.download, exact: true })).toBeEnabled();
    await assertPayrollGeometry(page);
    await panel.getByRole('heading').scrollIntoViewIfNeeded();
    await capture(page, info, { id: `01-payroll-dates-${locale}`, title: `${copy.title} — ${copy.from} / ${copy.to}`,
      check: `Check date labels, one-period guidance and all-class/approved-report scope. Selected 1–15 October 2026; dates use Bangkok teaching days. ${evidenceScope}`, fullPage: false });

    const summary = panel.locator('.payroll-export-summary');
    await expect(summary.locator('div').filter({ has: page.getByText(copy.reports, { exact: true }) }).locator('dd')).toHaveText('3');
    await expect(summary.locator('div').filter({ has: page.getByText(copy.notPayable, { exact: true }) }).locator('dd')).toHaveText('2');
    await expect(summary).toContainText(`${copy.unpriced}: 1`);
    await expect(summary.locator('div').filter({ has: page.getByText(copy.amount, { exact: true }) }).locator('dd')).toContainText('125.35');
    await summary.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect.poll(() => summary.locator('dd').evaluateAll(elements => {
      const nav = document.querySelector('.app-navigation');
      const navTop = nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight;
      return elements.length === 3 && elements.every(element => {
        const box = element.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= Math.min(innerHeight, navTop) - 8;
      });
    }), { message: 'All three payroll metrics must be visible above fixed navigation' }).toBe(true);
    await capture(page, info, { id: `02-payroll-populated-${locale}`, title: `${copy.title} — 3 / ฿125.35`,
      check: `Three approved export rows, two not payable, one unpriced. Stored payable total is 125.35; the cancelled stored amount 42 is excluded. The pane is a summary; class-group reports remain below it. Check readable Thai/English amounts and shadow-pay wording. ${evidenceScope}`, fullPage: false });

    await setPayrollDates(page, '2026-09-01', '2026-09-15');
    await expect(panel.getByText(copy.empty, { exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: copy.download, exact: true })).toBeDisabled();
    await setPayrollDates(page, '2026-10-15', '2026-10-16');
    await expect(panel.getByRole('alert')).toHaveText(copy.invalid);
    await expect(page.locator('#payroll-start')).toHaveAttribute('aria-invalid', 'true');
    await expect(panel.getByRole('button', { name: copy.download, exact: true })).toBeDisabled();
    await panel.getByRole('alert').scrollIntoViewIfNeeded();
    await capture(page, info, { id: `03-payroll-invalid-${locale}`, title: `${copy.title} — ${copy.invalid}`,
      check: `Pictured: 15–16 October crosses two periods, shows an accessible date error and disables download. Before this shot the empty September range also showed its empty explanation and disabled download. Check wrapping and touch targets; this picture records the invalid state. ${evidenceScope}`, fullPage: false });

    await setPayrollDates(page, '2026-10-01', '2026-10-15');
    const [download] = await Promise.all([page.waitForEvent('download'),
      panel.getByRole('button', { name: copy.download, exact: true }).click()]);
    const result = await readPayrollDownload(download);
    expect(download.suggestedFilename()).toBe('payroll-2026-10-01_to_2026-10-15.csv');
    expect(result.rows.map(row => row.report_id).sort()).toEqual(fixture.expectedCsvRows.map(row => row.report_id).sort());
    expect(result.rows.filter(row => row.payable === 'true').reduce((sum, row) => sum + Number(row.amount_thb), 0)).toBe(125.35);
    expect(result.text).not.toContain('99999.99');
    // Browser download has no product toast. This explicitly marked, test-only annotation
    // exposes assertions on the actual downloaded bytes; it is not a shipped UI state.
    const verified = locale === 'en' ? 'Review-only evidence: actual CSV download verified' : 'หลักฐานเฉพาะการตรวจ: ตรวจไฟล์ CSV ที่ดาวน์โหลดจริงแล้ว';
    const readonly = locale === 'en' ? 'Synthetic read-only rows; no operations-data writes; not proof of RLS or real payroll.'
      : 'ข้อมูลจำลองแบบอ่านอย่างเดียว ไม่มีการเขียนข้อมูลการดำเนินงาน ไม่ใช่หลักฐานของ RLS หรือการจ่ายค่าแรงจริง';
    await page.evaluate(({ verified, readonly, filename }) => {
      const note = document.createElement('aside');
      note.id = 'payroll-review-evidence'; note.setAttribute('aria-label', verified);
      note.style.cssText = 'border:2px dashed #64748b;border-radius:12px;padding:16px;margin:16px 0;background:#f8fafc;color:#0f172a;font:14px/1.6 sans-serif;overflow-wrap:anywhere';
      const heading = document.createElement('strong'); heading.textContent = verified;
      const details = document.createElement('p'); details.textContent = `${filename} · UTF-8 BOM · 27 columns · 3 rows · 125.35 THB`;
      const scope = document.createElement('p'); scope.textContent = readonly;
      note.append(heading, details, scope);
      document.querySelector('.payroll-export')!.after(note);
    }, { verified, readonly, filename: download.suggestedFilename() });
    await assertPayrollGeometry(page);
    await page.locator('#payroll-review-evidence').scrollIntoViewIfNeeded();
    await capture(page, info, { id: `04-payroll-downloaded-${locale}`, title: verified,
      check: `The dashed box is an explicitly marked review-only annotation, not product UI. Actual browser-downloaded bytes passed the UTF-8 BOM, exact 27 columns, three IDs, 125.35 payable sum and omission of synthetic pupil/contact/note sentinels. File payroll-2026-10-01_to_2026-10-15.csv; no saved payment or pay-period lock. ${evidenceScope}`, fullPage: false });
  } finally { guard.assertNoWrites(); }
});
