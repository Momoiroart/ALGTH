import { test, expect, type Page } from '@playwright/test';
import { capture } from './support';

// Actual built candidate only; no proposal HTML, intercepted reads, or fixture mutations.
// This is bounded before-evidence, NOT full tranche acceptance or animation coverage.
const lesson = '/learn/lesson/f1600000-0000-4000-8000-000000000101';
const accounts = { student: 'demo.student.ready', admin: 'demo.admin.a@example.test' };
async function login(page: Page, role: keyof typeof accounts) {
  await page.goto('/login');
  const entry = page.locator('[data-journey-sign-in]');
  if (await entry.isVisible()) await entry.click();
  if (role !== 'student') await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(accounts[role]);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('.auth-primary').click();
  await page.waitForURL(role === 'student' ? '**/learn' : '**/admin/**');
}
for (const locale of ['en', 'th'] as const) {
  test(`actual student optional practice ${locale}`, async ({ page }, info) => {
    await page.addInitScript(lang => { try { localStorage.setItem('algorithmics.language', lang); } catch {} }, locale);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));
    await login(page, 'student');
    await page.goto(lesson);
    const disclosure = page.locator('section[aria-label="Optional practice"],section[aria-label="แบบฝึกเสริม"]');
    await expect(disclosure).toBeVisible();
    await expect(page.locator('.py-player.trace-player')).toHaveCount(1);
    await capture(page, info, { id: `01-${locale}-practice-disclosure`, title: `${locale.toUpperCase()} · Optional authored practice — closed`, check: 'Student → open HKICO lesson. Expect an explicit authored/not-verified-exam, device-only, no-XP notice and a disclosure above the unchanged assessed player. Actual synthetic account, no learning writes. Full curriculum acceptance remains HOLD.', fullPage: false });
    await disclosure.locator('button').click();
    await expect(page.locator('.hkico-exam-runner')).toBeVisible();
    await expect(page.locator('.contextual-stepper-topbar')).toContainText(locale === 'en' ? 'No XP' : 'ไม่ให้ XP');
    await capture(page, info, { id: `02-${locale}-practice-open`, title: `${locale.toUpperCase()} · Optional trace walkthrough — open`, check: 'Student → Open trace walkthrough. Inspect topbar, mission, trace and stage at this viewport; assessed player remains mounted. Still capture only, animations disabled; no trace verification, XP, completion, native-speed motion or persistence acceptance.', fullPage: false });
    expect(errors).toEqual([]);
  });
  test(`actual admin batch and pay ${locale}`, async ({ page }, info) => {
    await page.addInitScript(lang => { try { localStorage.setItem('algorithmics.language', lang); } catch {} }, locale);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));
    await login(page, 'admin');
    await page.goto('/admin/calendar');
    const batch = page.locator('.admin-calendar-batch-btn');
    await expect(batch).toBeVisible();
    await batch.click();
    const dialog = page.locator('.batch-ops-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('fieldset')).toHaveAttribute('disabled', '');
    await expect(dialog.locator('#batch-default-status')).toBeDisabled();
    await capture(page, info, { id: `03-${locale}-batch-unavailable`, title: `${locale.toUpperCase()} · Admin New-look batch — unavailable`, check: 'Admin → Calendar → Batch Ops, default New look. Expect assigned-teacher-only scope, disabled saving in this preview, and explicit unavailable durable unlock notice. No writes performed. This does not certify own-teacher draft persistence or reschedule/audit integration.', fullPage: false });
    await page.goto('/admin/pay');
    const payroll = page.locator('.payroll-preview');
    await expect(payroll).toBeVisible();
    await payroll.scrollIntoViewIfNeeded();
    await capture(page, info, { id: `04-${locale}-payroll-preview`, title: `${locale.toUpperCase()} · Admin payroll draft preview`, check: 'Admin → Pay → New-look Payroll Preview. Inspect actual synthetic-data empty/populated state and filters. Draft estimates only; no bank export, file bytes, approved ledger, financial reconciliation or payslip acceptance claimed.', fullPage: false });
    expect(errors).toEqual([]);
  });
}
