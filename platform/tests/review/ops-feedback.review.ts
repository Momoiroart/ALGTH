import { openSignIn } from '../support/sign-in';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { customReportButton } from '../support/report-buttons';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner feedback 28 Sep (one-time build in GPT's area): visual income/pay tops and the new class-log
// workflow (open calendar, busy-day pop-up, several days at once, class not on the calendar).
type Locale = 'en' | 'th';
const teacher = '00000000-0000-4000-8000-000000000002';
const settle = async (page: Page) => { await page.waitForLoadState('networkidle'); await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined)))); };
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin)$/);
}
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string, fullPage = info.project.name !== 'phone') {
  await settle(page);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage });
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} pay visuals`, async ({ page }, info) => {
    await signIn(page, locale, 'demo.teacher.a@example.test');
    await page.goto('/teach/income'); await expect(page.locator('.pay-visual')).toBeVisible();
    await shot(page, info, locale, '01-teacher-income', 'Teacher income: pay at a glance', 'Top of the page is now visual: big confirmed amount with a confirmed / waiting-for-approval bar, a ring for classes reported out of scheduled, and days to payday with the pay-period bar. Phone: all three fit the first screen.', false);
    await page.locator('.account-signout').click();
    await signIn(page, locale, 'demo.admin.a@example.test');
    await page.goto('/admin/pay'); await expect(page.locator('.pay-visual-admin')).toBeVisible();
    await shot(page, info, locale, '02-admin-pay', 'Admin pay: reports at a glance', 'Approved pay in large type and every report in one status bar (approved, waiting, sent back, draft) with counts. The admin\'s own teacher pay is no longer mixed in here.', false);
  });

  test(`${locale} class log workflow`, async ({ page }, info) => {
    test.setTimeout(150_000);
    const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name) + (locale === 'en' ? 0 : 3);
    const c = fixtureId('ca100000', 960 + slot);
    const [busy, single, urgent] = [1, 2, 3].map(d => `2026-01-${String(d + slot * 4).padStart(2, '0')}`);
    const title = locale === 'en' ? `Robotics Saturday ${slot + 1}` : `หุ่นยนต์วันเสาร์ ${slot + 1}`;
    const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${c}');
      delete from public.sessions where class_id='${c}'; delete from public.classes where id='${c}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacher}');
        insert into public.class_members(org_id,class_id,student_id,joined_at) values('${demoOrg}','${c}','00000000-0000-4000-8000-000000000004','2025-12-01T00:00:00Z');
        insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
        ('${demoOrg}','${c}','${teacher}','${busy}T01:00:00Z','${busy}T02:30:00Z',array['coding-knight']),
        ('${demoOrg}','${c}','${teacher}','${busy}T06:00:00Z','${busy}T07:30:00Z',array['coding-knight']),
        ('${demoOrg}','${c}','${teacher}','${single}T01:00:00Z','${single}T02:30:00Z',array['coding-knight']);`);
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto('/teach/logs'); await expect(page.locator('.report-workspace .session-calendar')).toBeVisible();
      await shot(page, info, locale, '03-logs-open', 'Class logs: calendar open from the start', 'No need to choose a class first: the calendar shows every class still to report, with a number on each day. "Choose a class" stays as a filter; "Class not on the calendar?" is next to it.');
      await page.locator('.report-picker select').first().selectOption(c);
      const calendar = page.locator('.report-workspace .session-calendar');
      await calendar.locator(`.calendar-date:has(time[datetime="${busy}"])`).click();
      await expect(page.locator('.report-dialog').first()).toBeVisible();
      await shot(page, info, locale, '04-logs-busy-day', 'Class logs: a day with two classes', 'Tapping a day with more than one class opens this pop-up to choose which to report; several can be ticked.', false);
      await page.locator('.report-dialog').first().locator('input[type=checkbox]').nth(1).check();
      await page.locator('.report-dialog').first().locator('.ops-toolbar .primary').click();
      await calendar.locator(`.calendar-date:has(time[datetime="${single}"])`).click();
      await expect(page.locator('.report-picked details.ops-panel')).toHaveCount(3);
      await shot(page, info, locale, '05-logs-several-days', 'Class logs: several days in one list', 'The same class picked on two days (three sessions): the days turn solid on the calendar and each session has its own report form on the right (below on phone). "Select every class this month" does this in one tap.');
      await customReportButton(page).click();
      const custom = page.locator('.report-dialog').nth(1);
      await expect(custom).toBeVisible();
      await custom.locator('select[name=class]').selectOption(c);
      await custom.locator('input[name=date]').fill(urgent);
      await custom.locator('input[name=time]').fill('16:00');
      await shot(page, info, locale, '06-logs-custom', 'Class logs: class not on the calendar', 'For an urgent class the admin has not scheduled: pick class, date, time, length and room. It is marked "Not on calendar" and only counts for pay after the admin approves it.', false);
      await custom.locator('.ops-toolbar .primary').click();
      await expect(custom).not.toBeVisible();
      const urgentForm = page.locator('.report-picked details.ops-panel').filter({ has: page.locator('.report-unscheduled') });
      await urgentForm.locator('textarea[name=note]').fill(locale === 'en' ? 'Extra class before the competition' : 'คาบเสริมก่อนแข่งขัน');
      await urgentForm.locator('button[value=submit]').click();
      await expect(page.locator('.ops-message')).toBeVisible();
      await page.locator('.account-signout').click();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/logs');
      const report = page.locator('.ops-review').filter({ hasText: title });
      await expect(report.locator('.ops-evidence')).not.toContainText(locale === 'en' ? 'Loading' : 'กำลังโหลด');
      await report.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '07-admin-review', 'Admin: reviewing a class not on the calendar', 'The report carries the "Not on calendar" badge and the evidence check says the teacher created it. Approve (pay from the confirmed rules) or Send back with a reason.', false);
    } finally { cleanup(); }
  });
}
