import { test, expect, type Page } from '@playwright/test';
import { capture } from './support';

// Candidate HEAD 907ba9c0: contains Claude's embedded practice containment fix (a2933291)
// and GPT's own-teacher studio attendance repair (daf7c940).
const lesson = '/learn/lesson/f1600000-0000-4000-8000-000000000101';
const accounts = {
  student: 'demo.student.ready',
  teacher: 'demo.teacher.a@example.test',
  admin: 'demo.admin.a@example.test',
};

async function login(page: Page, role: keyof typeof accounts) {
  await page.goto('/login');
  const entry = page.locator('[data-journey-sign-in]');
  if (await entry.isVisible()) await entry.click();
  if (role !== 'student') await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(accounts[role]);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('.auth-primary').click();
  await page.waitForURL(role === 'student' ? '**/learn' : role === 'teacher' ? '**/teach*' : '**/admin/**');
}

for (const locale of ['en', 'th'] as const) {
  test(`after student practice containment ${locale}`, async ({ page }, info) => {
    await page.addInitScript(lang => { try { localStorage.setItem('algorithmics.language', lang); } catch {} }, locale);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));

    await login(page, 'student');
    await page.goto(lesson);
    for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }

    // 01: Practice disclosure closed
    const disclosure = page.locator('section[aria-label="Optional practice"],section[aria-label="แบบฝึกเสริม"]');
    await expect(disclosure).toBeVisible();
    await expect(page.locator('.py-player.trace-player')).toHaveCount(1);
    await capture(page, info, {
      id: `01-${locale}-practice-disclosure`,
      title: `${locale.toUpperCase()} · Optional authored practice — closed`,
      check: 'Student → open HKICO lesson. Expect an explicit authored/not-verified-exam, device-only, no-XP notice and a disclosure above the unchanged assessed player. Actual synthetic account, no learning writes.',
      fullPage: false,
    });

    // 02: Open practice walkthrough
    await disclosure.locator('button').click();
    const runner = page.locator('.hkico-exam-runner');
    await expect(runner).toBeVisible();
    await expect(runner).toHaveClass(/hkico-exam-runner-embedded/);
    await expect(page.locator('.contextual-stepper-topbar')).toContainText(locale === 'en' ? 'No XP' : 'ไม่ให้ XP');

    // Check embedded containment
    const practiceEntry = page.locator('.practice-entry');
    await expect(practiceEntry).toBeVisible();

    await capture(page, info, {
      id: `02-${locale}-practice-open`,
      title: `${locale.toUpperCase()} · Optional trace walkthrough — open (contained)`,
      check: 'Student → Open trace walkthrough. Inspect topbar containment: steppers wrap/scroll, identity does not overlap stage, Thai title wraps cleanly without clipping verify/close controls. Assessed player remains mounted.',
      fullPage: false,
    });

    expect(errors).toEqual([]);
  });

  test(`after teacher studio attendance ${locale}`, async ({ page }, info) => {
    await page.addInitScript(lang => { try { localStorage.setItem('algorithmics.language', lang); } catch {} }, locale);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));

    await login(page, 'teacher');
    await page.goto('/teach/logs');
    await page.waitForLoadState('networkidle');

    // Click open button for first pending session to reveal own-teacher LogForm
    const openBtn = page.locator('main button').filter({ hasText: /เปิด|Open/i }).first();
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    // First retained synthetic session has no roster. Capture that honestly.
    const empty = page.locator('details[data-session-id="5e100000-0000-4000-8000-000000000001"] .teacher-studio-attendance');
    await expect(empty.locator('.teacher-studio-empty')).toBeVisible();
    await expect(empty.locator('.teacher-studio-tools button').first()).toBeDisabled();
    await empty.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await capture(page, info, {
      id: `03-${locale}-teacher-empty`,
      title: `${locale.toUpperCase()} · Own-teacher attendance — empty roster`,
      check: 'Teacher → Reports → first pending session → attendance section. Expect zero counts, explicit empty-roster text and disabled bulk actions. Actual retained synthetic data; no save performed.',
      fullPage: false,
    });

    // Existing fifth pending session has one eligible synthetic pupil; no fixture writes.
    await page.locator('.school-today-issue[data-kind="write"] button').nth(4).click();
    const form = page.locator('details[data-session-id="5e100000-0000-4000-8000-000000000005"] form');
    const studio = form.locator('.teacher-studio-attendance');
    const card = studio.locator('.teacher-studio-card').first();
    await expect(studio.locator('.teacher-studio-card')).toHaveCount(1);
    await studio.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await capture(page, info, {
      id: `06-${locale}-teacher-populated`,
      title: `${locale.toUpperCase()} · Own-teacher attendance — populated roster`,
      check: 'Teacher → fifth pending session → attendance. Expect one roster card and enabled status actions. Actual retained synthetic data; no persistence or authorization acceptance inferred.',
      fullPage: false,
    });

    await card.locator('[data-status="late"]').click();
    await card.locator('.teacher-studio-mastery-btn').first().click();
    await card.locator('.teacher-studio-star-btn').nth(3).click();
    await card.locator('textarea').fill(locale === 'en' ? 'Synthetic QA local edit only' : 'ข้อความทดสอบสังเคราะห์ ยังไม่บันทึก');
    // Native form change recounts in parent. Edits must survive that parent rerender.
    await form.locator('[name="guests"]').fill('1');
    await form.locator('[name="guests"]').blur();
    await expect(card.locator('[data-status="late"]')).toHaveAttribute('aria-checked', 'true');
    await expect(card.locator('.teacher-studio-mastery-btn').first()).toHaveAttribute('aria-checked', 'true');
    await expect(card.locator('.teacher-studio-star-btn.active')).toHaveCount(4);
    await expect(card.locator('textarea')).toHaveValue(locale === 'en' ? 'Synthetic QA local edit only' : 'ข้อความทดสอบสังเคราะห์ ยังไม่บันทึก');
    await card.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await capture(page, info, {
      id: `07-${locale}-teacher-local-edits`,
      title: `${locale.toUpperCase()} · Attendance edits survive parent recount — NOT SAVED`,
      check: 'Inspect Late selected, first mastery selected, four stars and feedback after changing guest count. Browser-only edit-retention check, no draft save/reload. Phone may need the separate header screenshot for summary counts.',
      fullPage: false,
    });
    expect(errors).toEqual([]);
  });

  test(`after admin batch and pay ${locale}`, async ({ page }, info) => {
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
    await capture(page, info, {
      id: `04-${locale}-batch-unavailable`,
      title: `${locale.toUpperCase()} · Admin New-look batch — unavailable`,
      check: 'Admin → Calendar → Batch Ops, default New look. Expect assigned-teacher-only scope, disabled saving in this preview, and explicit unavailable durable unlock notice. No writes performed.',
      fullPage: false,
    });

    await page.goto('/admin/pay');
    const payroll = page.locator('.payroll-preview');
    await expect(payroll).toBeVisible();
    await payroll.scrollIntoViewIfNeeded();
    await capture(page, info, {
      id: `05-${locale}-payroll-preview`,
      title: `${locale.toUpperCase()} · Admin payroll draft preview`,
      check: 'Admin → Pay → New-look Payroll Preview. Inspect actual synthetic-data empty/populated state and filters. Draft estimates only; no bank export or file bytes acceptance claimed.',
      fullPage: false,
    });

    expect(errors).toEqual([]);
  });
}
