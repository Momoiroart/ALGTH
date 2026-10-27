import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoOrg, fixtureId, runLocalSql } from './support/local-db';
import { reportsEn } from '../apps/web/src/i18n/reports.en';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Synthetic seed accounts only (supabase/seed.sql). Nothing here touches a hosted project.
async function signIn(page: Page, user: string, locale: 'th' | 'en' = 'en') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
}
async function fitsAndAccessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).include('.ops-page').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.ops-tabs a, .admin-v2-navigation a:visible, .ops-workspace button:visible').all()) {
    const box = await control.boundingBox();
    if (box) expect(box.height).toBeGreaterThanOrEqual(44);
  }
}

const pages = [
  { user: 'demo.teacher.a@example.test', path: '/teach/classes', tab: { en: 'Classes', th: 'ชั้นเรียน' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/calendar', tab: { en: 'Schedule', th: 'ตารางเวลา' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/logs', tab: { en: 'Class logs', th: 'บันทึกการสอน' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/income', tab: { en: 'Income & pay', th: 'รายได้และค่าสอน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/calendar', tab: { en: 'Calendar', th: 'ตารางเรียน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/pay', tab: { en: 'Income & pay', th: 'รายได้และค่าสอน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/audit', tab: { en: 'Audit history', th: 'ประวัติการเปลี่ยนแปลง' } },
] as const;

for (const locale of ['th', 'en'] as const) for (const p of pages) {
  test(`${locale} ${p.path} loads, fits the screen and is accessible`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await signIn(page, p.user, locale);
    await page.waitForURL(/\/(teach|admin)$/);
    await page.goto(p.path);
    // Teachers have the school look: the side menu holds what the admin tab strip holds.
    await expect(page.locator(`${p.path.startsWith('/teach') ? '.app-navigation' : '.ops-tabs'} a[aria-current=page]`)).toHaveText(p.tab[locale]);
    await expect(page.locator('.ops-page [role=alert]')).toHaveCount(0);
    await fitsAndAccessible(page);
    expect(errors).toEqual([]);
    await page.screenshot({ path: info.outputPath(`${locale}-${p.path.replaceAll('/', '-').slice(1)}.png`), fullPage: true, animations: 'disabled' });
  });
}

test('students and parents cannot open teacher or admin operations', async ({ page }) => {
  await signIn(page, 'demo.parent.a@example.test');
  await page.waitForURL(/\/family$/);
  await page.goto('/teach/income');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This space is not available');
  await expect(page.locator('.ops-page')).toHaveCount(0);
});

test('a teacher sees only their own pay and cannot confirm rates', async ({ page }) => {
  await signIn(page, 'demo.teacher.a@example.test');
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/income');
  const visual = page.locator('.pay-visual');
  await expect(visual.locator('article')).toHaveCount(3);
  await expect(visual.locator('.pay-amount')).toContainText('฿'); // shared baht formatter (narrowSymbol) since the UI polish
  await expect(visual.locator('.pay-ring')).toHaveAttribute('aria-label', /classes reported/);
  await expect(page.getByRole('button', { name: 'Confirm', exact: true })).toHaveCount(0);
  await expect(page.locator('.app-navigation a')).toHaveCount(6);
});

test('teacher reports open on the day calendar; the class picker stays as a filter', async ({ page }) => {
  await signIn(page, 'demo.teacher.a@example.test');
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/logs');
  await expect(page.getByRole('heading', { name: 'My logs' })).toBeVisible();
  await expect(page.locator('.report-picker select').first()).toHaveValue('');
  await expect(page.locator('.report-workspace .session-calendar')).toBeVisible();
  await page.locator('.report-picker select').first().selectOption('c1000000-0000-4000-8000-000000000001');
  await expect(page.locator('.report-workspace .session-calendar')).toBeVisible();
});

test('teacher picks several days, reports an unscheduled class, and the admin sends it back', async ({ page }, info) => {
  test.setTimeout(120000);
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  const teacher = '00000000-0000-4000-8000-000000000002';
  const c = fixtureId('ca100000', 950 + slot);
  const [busy, single, urgent] = [2, 3, 4].map(d => `2026-02-${String(d + slot * 7).padStart(2, '0')}`);
  const title = `Urgent fixture ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${c}');
    delete from public.sessions where class_id='${c}'; delete from public.classes where id='${c}';`);
  cleanup();
  try {
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacher}');
      insert into public.class_members(org_id,class_id,student_id,joined_at) values('${demoOrg}','${c}','00000000-0000-4000-8000-000000000004','2026-01-01T00:00:00Z');
      insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
      ('${demoOrg}','${c}','${teacher}','${busy}T01:00:00Z','${busy}T02:00:00Z',array['coding-knight']),
      ('${demoOrg}','${c}','${teacher}','${busy}T06:00:00Z','${busy}T07:00:00Z',array['coding-knight']),
      ('${demoOrg}','${c}','${teacher}','${single}T01:00:00Z','${single}T02:00:00Z',array['coding-knight']);`);
    await signIn(page, 'demo.teacher.a@example.test');
    await page.waitForURL(/\/teach$/);
    await page.goto('/teach/logs');
    await page.locator('.report-picker select').first().selectOption(c);
    const calendar = page.locator('.report-workspace .session-calendar');
    await expect(calendar.locator(`.calendar-date:has(time[datetime="${busy}"]) .calendar-date-count`)).toHaveText('2');
    // A day with two classes asks which one; picking both and a second day builds one list.
    await calendar.locator(`.calendar-date:has(time[datetime="${busy}"])`).click();
    const choose = page.locator('.report-dialog').first();
    await expect(choose).toBeVisible();
    await choose.locator('input[type=checkbox]').nth(1).check();
    await choose.getByRole('button', { name: 'Add to my list' }).click();
    await calendar.locator(`.calendar-date:has(time[datetime="${single}"])`).click();
    // One form per picked meeting (each also holds a pupil-comments panel of the same class).
    // Since W6 a removed meeting's form stays mounted but hidden, so its draft survives re-picking: count visible forms.
    const forms = page.locator('.report-picked details.ops-panel[data-session-id]:visible');
    await expect(forms).toHaveCount(3);
    await expect(calendar.locator(`.calendar-day[data-marked] time[datetime="${single}"]`)).toHaveCount(1);
    await forms.nth(2).getByRole('button', { name: 'Remove from list' }).click();
    await expect(forms).toHaveCount(2);
    await page.screenshot({ path: info.outputPath('teacher-multi-day.png'), fullPage: true });
    // Urgent class that is not on the calendar.
    await page.getByRole('button', { name: 'Class not on the calendar?' }).click();
    const custom = page.locator('.report-dialog').filter({ hasText: 'Report a class that is not on the calendar' });
    await expect(custom).toBeVisible();
    await custom.getByRole('combobox', { name: 'Class', exact: true }).selectOption(c);
    await custom.getByLabel('Date').fill(urgent);
    await custom.getByLabel('Start time (Thai time)').fill('10:00');
    await custom.getByLabel('Length (minutes)').fill('60');
    await page.screenshot({ path: info.outputPath('teacher-unscheduled-dialog.png') });
    await custom.getByRole('button', { name: 'Create and report' }).click();
    await expect(custom).not.toBeVisible();
    const urgentForm = forms.filter({ hasText: reportsEn.plannedExtra });
    await expect(urgentForm).toHaveCount(1);
    await urgentForm.getByLabel('Note').fill('Urgent class before the calendar was updated');
    await urgentForm.getByRole('button', { name: 'Submit for approval' }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.locator('.account-signout').click();
    await signIn(page, 'demo.admin.a@example.test');
    await page.waitForURL(/\/admin$/);
    await page.goto('/admin/logs');
    const report = page.locator('.ops-review').filter({ hasText: title });
    await expect(report).toHaveCount(1);
    await expect(report.locator('.report-unscheduled')).toHaveText(reportsEn.plannedExtra);
    await expect(report.locator('.ops-evidence')).toContainText('Not on the calendar');
    await page.screenshot({ path: info.outputPath('admin-unscheduled-review.png'), fullPage: true });
    // Rework row 4: the reason is an inline form now, not a browser prompt.
    await report.getByRole('button', { name: 'Send back', exact: true }).click();
    await report.getByLabel('Reason (the teacher sees this)').fill('Please add the lessons covered');
    await report.getByRole('button', { name: reportsEn.sendBackConfirm, exact: true }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.locator('.account-signout').click();
    await signIn(page, 'demo.teacher.a@example.test');
    await page.waitForURL(/\/teach$/);
    await page.goto('/teach/logs');
    const returned = page.locator('.ops-sessions li').filter({ hasText: title }).filter({ hasText: 'Needs changes' });
    await expect(returned.locator('.report-unscheduled')).toHaveText(reportsEn.plannedExtra);
    await returned.getByRole('button', { name: 'Write log' }).click();
    const again = page.locator('.report-picked details.ops-panel').filter({ hasText: reportsEn.plannedExtra });
    // Since GPT's same-day extras the withdrawal is ExtraWithdrawal's two steps.
    await again.getByRole('button', { name: reportsEn.withdraw }).click();
    await again.getByRole('button', { name: reportsEn.withdrawConfirm }).click();
    await expect(page.locator('.ops-message')).toHaveText(reportsEn.withdrawDone);
    await expect(page.locator('.report-picked details.ops-panel').filter({ hasText: reportsEn.plannedExtra })).toHaveCount(0);
  } finally { cleanup(); }
});
