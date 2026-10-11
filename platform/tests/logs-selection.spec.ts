import { openSignIn } from './support/sign-in';
import { capture } from './review/support';
import { test, expect } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from './support/local-db';

test('report day counts, overnight choices and repeated picks preserve typed reports', async ({ page }, info) => {
  test.setTimeout(120_000);
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  const classId = fixtureId('ca710000', 940 + slot);
  const historicalId = fixtureId('ca720000', 940 + slot);
  const teacher = '00000000-0000-4000-8000-000000000002';
  const otherTeacher = '00000000-0000-4000-8000-000000000003';
  // Separate years prevent teacher-exclusion collisions across parallel device projects.
  const year = 2020 + slot;
  const month = `${year}-02`;
  const overnightDay = `${year}-01-31`;
  const firstDay = `${month}-01`;
  const singleDay = `${month}-02`;
  const cleanup = () => runLocalSql(`
    delete from public.teaching_logs where session_id in (select id from public.sessions where class_id in ('${classId}','${historicalId}'));
    delete from public.sessions where class_id in ('${classId}','${historicalId}');
    delete from public.classes where id in ('${classId}','${historicalId}');
  `);
  cleanup();
  try {
    runLocalSql(`
      insert into public.classes(id,org_id,name,teacher_id) values
        ('${classId}','${demoOrg}','Report selection fixture ${info.project.name}','${teacher}'),
        ('${historicalId}','${demoOrg}','Historical reporting fixture ${info.project.name}','${otherTeacher}');
      insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at) values
        ('${demoOrg}','${classId}','${teacher}','${overnightDay}T23:30:00+07:00','${firstDay}T00:30:00+07:00'),
        ('${demoOrg}','${classId}','${teacher}','${firstDay}T09:00:00+07:00','${firstDay}T10:00:00+07:00'),
        ('${demoOrg}','${classId}','${teacher}','${singleDay}T09:00:00+07:00','${singleDay}T10:00:00+07:00'),
        ('${demoOrg}','${historicalId}','${teacher}','${month}-03T09:00:00+07:00','${month}-03T10:00:00+07:00');
    `);
    await openSignIn(page);
    await page.locator('.language-switch select').selectOption('en');
    await page.locator('.auth-kind button').nth(1).click();
    await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
    await page.locator('#login-password').fill(seedPassword);
    await page.locator('form .auth-primary').click();
    await page.waitForURL(/\/teach$/);
    await page.goto('/teach/logs');
    const classFilter = page.locator('.report-picker select').first();
    await classFilter.selectOption(classId);
    const calendar = page.locator('.report-workspace .session-calendar');
    if (info.project.name === 'phone') expect((await calendar.locator('input[type=month]').boundingBox())!.width).toBeGreaterThanOrEqual(180);
    const day = (value: string) => calendar.locator(`.calendar-date:has(time[datetime="${value}"])`);
    await expect(day(firstDay).locator('.calendar-date-count')).toHaveText('2');
    await day(firstDay).click();
    const choice = page.getByRole('dialog', { name: 'Which class do you want to report?' });
    await expect(choice).toBeVisible();
    await expect(choice.getByRole('checkbox')).toHaveCount(2);
    await choice.getByRole('button', { name: 'Add to my list' }).click();
    const forms = page.locator('.report-picked details.ops-panel');
    await expect(forms).toHaveCount(1);
    await forms.first().getByLabel('Note for the school', { exact: true }).fill('Overnight draft stays in the form');
    await day(singleDay).click();
    await expect(forms).toHaveCount(2);
    await forms.last().getByLabel('Note for the school', { exact: true }).fill('Do not lose this typed report');
    await day(singleDay).click();
    await expect(forms).toHaveCount(2);
    await expect(forms.last().getByLabel('Note for the school', { exact: true })).toHaveValue('Do not lose this typed report');
    await page.getByRole('button', { name: 'Select every class this month (3)', exact: true }).click();
    await expect(forms).toHaveCount(3);
    await expect(forms.first().getByLabel('Note for the school', { exact: true })).toHaveValue('Overnight draft stays in the form');
    await expect(forms.last().getByLabel('Note for the school', { exact: true })).toHaveValue('Do not lose this typed report');
    await expect(calendar.locator(`.calendar-day[data-marked] time[datetime="${firstDay}"]`)).toHaveCount(1);
    await page.screenshot({ path: info.outputPath('report-selection-preserved.png'), fullPage: true });
    if (process.env.REVIEW_DIR) await capture(page, info, { id: "10-overnight-reports", title: "Class logs: overnight dates and typed reports", check: "The first date includes an overnight class from the previous month. Selecting all adds each session once. Repeated date picks retain both notes; separate forms stay attached to their sessions." });

    // Former teachers can still report their real past session, but cannot claim new sessions there.
    await classFilter.selectOption(historicalId);
    await expect(day(`${month}-03`).locator('.calendar-date-count')).toHaveText('1');
    await page.getByRole('button', { name: 'Class not on the calendar?' }).click();
    const custom = page.getByRole('dialog', { name: 'Report a class that is not on the calendar', exact: true });
    await expect(custom).toBeVisible();
    await expect(custom.locator(`select[name="class"] option[value="${classId}"]`)).toHaveCount(1);
    await expect(custom.locator(`select[name="class"] option[value="${historicalId}"]`)).toHaveCount(0);
    await custom.getByRole('button', { name: 'Cancel', exact: true }).click();
  } finally {
    cleanup();
  }
});
