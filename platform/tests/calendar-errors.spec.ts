import { openSignIn } from './support/sign-in';
import { expect, test, type Page } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const teacher = '00000000-0000-4000-8000-000000000002';
const otherTeacher = '00000000-0000-4000-8000-000000000003';

async function loginAdmin(page: Page) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
}

test('calendar conflict stays visible inside the open details dialog', async ({ page }, info) => {
  test.setTimeout(90_000);
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  expect(slot).toBeGreaterThanOrEqual(0);
  const classId = fixtureId('ca100000', 940 + slot);
  const occupiedClassId = fixtureId('ca100000', 950 + slot);
  const sessionId = fixtureId('5f100000', 940 + slot);
  const occupiedSessionId = fixtureId('5f100000', 950 + slot);
  const title = `Synthetic conflict target ${info.project.name}`;
  // Always future, with a separate day for each project and no seeded slots.
  const month = `${new Date().getUTCFullYear() + 2}-01`;
  const date = `${month}-${String(10 + slot).padStart(2, '0')}`;
  const startsAt = `${date}T03:00:00Z`;
  const endsAt = `${date}T04:30:00Z`;
  const cleanup = () => runLocalSql(`
    delete from public.teaching_logs where session_id in ('${sessionId}','${occupiedSessionId}');
    delete from public.sessions where id in ('${sessionId}','${occupiedSessionId}');
    delete from public.classes where id in ('${classId}','${occupiedClassId}');
  `);

  cleanup();
  try {
    runLocalSql(`
      insert into public.classes(id,org_id,name,teacher_id) values
      ('${classId}','${demoOrg}','${title}','${teacher}'),
      ('${occupiedClassId}','${demoOrg}','Synthetic occupied class ${info.project.name}','${otherTeacher}');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
      ('${sessionId}','${demoOrg}','${classId}','${teacher}','${startsAt}','${endsAt}'),
      ('${occupiedSessionId}','${demoOrg}','${occupiedClassId}','${otherTeacher}','${startsAt}','${endsAt}');
    `);
    await loginAdmin(page);
    await page.goto(`/admin/calendar?class=${classId}`);
    await page.locator('input[type=month]').fill(month);
    await page.locator(`.calendar-date time[datetime="${date}"]`).click();
    // Day cards show the class code (or an opaque one), never the class name (cd6b3eae), so the card is found by its session.
    const session = page.locator(`.dense-day-session[data-session-id="${sessionId}"]:visible`);
    await session.click();
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    await dialog.locator('select[name=teacher]').selectOption(otherTeacher);
    await dialog.getByRole('button', { name: 'Check changes and conflicts', exact: true }).click();

    // The global status behind a native modal is inaccessible to its user.
    // This assertion therefore requires the failure to appear INSIDE it.
    await expect(dialog.locator('.session-edit-feedback')).toContainText('The teacher already has an overlapping meeting.');
    await expect(dialog.getByRole('button', { name: 'Save checked changes', exact: true })).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('select[name=teacher]')).toHaveValue(otherTeacher);
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('calendar-conflict-in-dialog.png'), fullPage: true });

    // Falsify a misleading UI-only preview: the rejected change must not
    // have changed either teacher assignment or the target's timing.
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.sessions where id='${sessionId}' and teacher_id='${teacher}' and starts_at='${startsAt}'::timestamptz and ends_at='${endsAt}'::timestamptz)
        or not exists(select 1 from public.sessions where id='${occupiedSessionId}' and teacher_id='${otherTeacher}')
      then raise exception 'Synthetic conflict changed persisted session'; end if;
    end $$;`);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(session).toBeFocused();
  } finally {
    cleanup();
  }
});

