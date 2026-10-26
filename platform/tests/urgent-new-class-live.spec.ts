import { openSignIn } from './support/sign-in';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from './support/local-db';
import { customReportButton } from './support/report-buttons';
import { reportsEn } from '../apps/web/src/i18n/reports.en';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Real local Supabase integration: no response fixtures or intercepted writes.
// This suite is a DB writer and must run only inside the coordinated writer window.
const adminEmail = 'demo.admin.a@example.test';
const adminId = '00000000-0000-4000-8000-000000000001';
const existingPupil = '00000000-0000-4000-8000-000000000004';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fixture(info: TestInfo) {
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  expect(slot).toBeGreaterThanOrEqual(0);
  const teacher = fixtureId('bc150000', 990 + slot);
  const email = `urgent-new-${teacher.slice(-12)}@example.test`;
  const title = `Live urgent ${teacher.slice(-12)} ${info.project.name}`;
  const day = `2025-04-${String(8 + slot).padStart(2, '0')}`;
  const cleanup = () => runLocalSql(`
    delete from public.teaching_logs where author_id='${teacher}'
      or session_id in (select id from public.sessions where teacher_id='${teacher}');
    delete from public.sessions where teacher_id='${teacher}';
    delete from public.class_members where class_id in (select id from public.classes where teacher_id='${teacher}');
    delete from public.classes where teacher_id='${teacher}';
    delete from auth.refresh_tokens where user_id='${teacher}';
    delete from auth.users where id='${teacher}';
  `);
  const createTeacher = () => runLocalSql(`
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000','${teacher}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
    insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
    values('${teacher}','${teacher}',jsonb_build_object('sub','${teacher}','email','${email}','email_verified',true),'email','${teacher}',now(),now(),now());
    insert into public.profiles(id,org_id,display_name,status)
    values('${teacher}','${demoOrg}','Synthetic urgent teacher ${info.project.name}','active');
    insert into public.user_roles(user_id,org_id,role) values('${teacher}','${demoOrg}','teacher');
    do $$ begin
      if exists(select 1 from public.classes where teacher_id='${teacher}') then
        raise exception 'The urgent test must begin with no assigned class';
      end if;
      if exists(select 1 from public.pay_periods where org_id='${demoOrg}' and '${day}'::date between start_date and end_date and locked_at is not null) then
        raise exception 'The isolated urgent fixture date must have an open pay period';
      end if;
    end $$;
  `);
  return { teacher, email, title, day, cleanup, createTeacher };
}

async function login(page: Page, email: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin)$/);
}

test('a teacher with no class creates an urgent class, persists its report and receives an honest no-rate approval', async ({ page }, info) => {
  test.setTimeout(240_000);
  const f = fixture(info);
  const note = `Guest-only urgent report ${info.project.name}`;
  f.cleanup();
  try {
    f.createTeacher();
    await login(page, f.email);
    await page.goto('/teach/classes');
    await expect(page.locator('.ops-class-heading')).toHaveCount(0);
    await page.goto('/teach/logs');
    await customReportButton(page).click();
    const dialog = page.locator('dialog[aria-labelledby="report-custom-title"]');
    await expect(dialog.locator('input[name="class-mode"][value="new"]')).toBeChecked();
    await expect(dialog.locator('input[name="class-mode"][value="existing"]')).toBeDisabled();
    await dialog.locator('input[name="class-name"]').fill(`  ${f.title}  `);
    await dialog.locator('input[name="date"]').fill(f.day);
    await dialog.locator('input[name="time"]').fill('10:00');
    await dialog.locator('input[name="minutes"]').fill('60');

    const creating = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/rpc/create_unscheduled_class_session'));
    await dialog.locator('button.primary').click();
    const createdResponse = await creating;
    expect(createdResponse.status()).toBe(200);
    const expectedStart = `${f.day}T03:00:00.000Z`;
    const expectedEnd = `${f.day}T04:00:00.000Z`;
    expect(createdResponse.request().postDataJSON()).toEqual({ p_name: f.title, p_starts_at: expectedStart, p_minutes: 60, p_room: null });
    const created = await createdResponse.json() as { id: string; class_id: string; teacher_id: string; unscheduled: boolean; starts_at: string; ends_at: string };
    expect(created.id).toMatch(uuid);
    expect(created.class_id).toMatch(uuid);
    expect(created).toMatchObject({ teacher_id: f.teacher, unscheduled: true });
    expect(new Date(created.starts_at).toISOString()).toBe(expectedStart);
    expect(new Date(created.ends_at).toISOString()).toBe(expectedEnd);
    await expect(dialog).not.toBeVisible();
    const report = page.locator(`.report-picked details[data-session-id="${created.id}"]`);
    await expect(report).toBeVisible();
    await expect(report.locator('summary')).toContainText(f.title);
    await expect(report.locator('input[name="present"]')).toHaveCount(0);
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.classes where id='${created.class_id}' and teacher_id='${f.teacher}' and org_id='${demoOrg}' and name='${f.title}' and status='active' and needs_admin_review) then
        raise exception 'Created class is missing, untrimmed, wrongly assigned or not pending admin review';
      end if;
      if exists(select 1 from public.class_members where class_id='${created.class_id}')
        or exists(select 1 from public.class_courses where class_id='${created.class_id}')
        or exists(select 1 from public.class_lesson_access where class_id='${created.class_id}') then
        raise exception 'A new urgent class must not copy a roster or course';
      end if;
      if not exists(select 1 from public.sessions where id='${created.id}' and class_id='${created.class_id}' and teacher_id='${f.teacher}' and created_by='${f.teacher}' and unscheduled and cardinality(course_levels)=0) then
        raise exception 'Created urgent session does not have the expected empty pay template';
      end if;
      if not exists(select 1 from public.sessions where id='${created.id}' and starts_at='${expectedStart}'::timestamptz and ends_at='${expectedEnd}'::timestamptz) then
        raise exception 'Bangkok 10:00 and the entered duration did not persist as the exact UTC start and end';
      end if;
    end $$;`);

    // A second new class at the same teaching time must roll back atomically.
    await customReportButton(page).click();
    await dialog.locator('input[name="class-mode"][value="new"]').check();
    await dialog.locator('input[name="class-name"]').fill(`Conflict ${f.title}`);
    await dialog.locator('input[name="date"]').fill(f.day);
    await dialog.locator('input[name="time"]').fill('10:00');
    await dialog.locator('input[name="minutes"]').fill('60');
    const conflicting = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/rpc/create_unscheduled_class_session'));
    await dialog.locator('button.primary').click();
    const conflictResponse = await conflicting;
    expect(conflictResponse.ok()).toBe(false);
    expect(await conflictResponse.json()).toMatchObject({ code: '23P01' });
    await expect(dialog.locator('[role="alert"]')).toBeFocused();
    await expect(dialog.locator('input[name="class-name"]')).toHaveValue(`Conflict ${f.title}`);
    runLocalSql(`do $$ begin
      if (select count(*) from public.classes where teacher_id='${f.teacher}')<>1
        or (select count(*) from public.sessions where teacher_id='${f.teacher}')<>1 then
        raise exception 'Conflict left an extra class or session';
      end if;
      if (select count(*) from public.audit_log where action='class.urgent_created' and entity_id='${created.class_id}' and actor_id='${f.teacher}' and detail->>'session_id'='${created.id}')<>1 then
        raise exception 'The successful class/session must have exactly one linked audit event';
      end if;
    end $$;`);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

    // Fresh reads prove persistence rather than relying on optimistic form state.
    await page.goto(`/teach/classes?class=${created.class_id}`);
    await page.reload();
    await expect(page.locator('.ops-class-heading h2')).toHaveText(f.title);
    await expect(page.locator('.ops-class-review')).toContainText('Waiting for admin confirmation');
    await expect(page.locator('.ops-class-facts')).toContainText('0 students');
    await expect(page.locator('.ops-student-actions button')).toHaveCount(0);
    await expect(page.getByText('Create students and print login cards')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Lesson access' })).toHaveCount(0);
    await page.goto(`/teach/logs?class=${created.class_id}`);
    await page.reload();
    await expect(report).toBeVisible();
    await report.locator('input[name="guests"]').fill('3');
    await report.locator('textarea[name="note"]').fill(note);
    await report.getByRole('button', { name: 'Submit for approval', exact: true }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.reload();
    await expect(page.locator('.ops-sessions li').filter({ hasText: f.title })).toHaveAttribute('data-status', 'submitted');
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.teaching_logs where session_id='${created.id}' and author_id='${f.teacher}' and status='submitted' and guests=3 and present=3 and total=3 and note='${note}') then
        raise exception 'Guest-only urgent report did not persist';
      end if;
    end $$;`);
    await page.screenshot({ path: info.outputPath('live-urgent-report-submitted.png'), fullPage: true });

    await page.locator('.account-signout').click();
    await login(page, adminEmail);
    await page.goto(`/admin/classes?class=${created.class_id}`);
    const pendingReview = page.locator('.ops-class-review');
    await expect(pendingReview).toContainText('Waiting for admin confirmation');
    await expect(pendingReview).toContainText('does not approve reports or pay');
    // The teacher-accounts help text names this panel too, so match the panel by its own summary.
    const assignments = page.locator('details.ops-panel').filter({ has: page.locator(':scope > summary', { hasText: /^Teacher and student assignments$/ }) });
    await assignments.locator(':scope > summary').click();
    await assignments.locator('select[name="student"]').selectOption(existingPupil);
    await assignments.getByRole('button', { name: 'Add to class' }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.class_members where org_id='${demoOrg}' and class_id='${created.class_id}' and student_id='${existingPupil}')
        or not exists(select 1 from public.classes where id='${created.class_id}' and needs_admin_review) then
        raise exception 'Admin must be able to add a pupil without implicitly confirming the urgent class';
      end if;
    end $$;`);

    // An admin-added pupil must not grant the pending teacher account controls.
    await page.locator('.account-signout').click();
    await login(page, f.email);
    await page.goto(`/teach/classes?class=${created.class_id}`);
    await expect(page.locator('.ops-class-facts')).toContainText('1 student');
    await expect(page.locator('.ops-class-review')).toContainText('Waiting for admin confirmation');
    await expect(page.locator('.ops-student-actions button')).toHaveCount(0);
    await expect(page.getByText('Create students and print login cards')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Lesson access' })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('live-urgent-pending-teacher.png'), fullPage: true });

    await page.locator('.account-signout').click();
    await login(page, adminEmail);
    await page.goto(`/admin/classes?class=${created.class_id}`);
    const confirmation = page.waitForResponse(r => r.request().method() === 'PATCH' && new URL(r.url()).pathname.endsWith('/classes'));
    await page.locator('.ops-class-review').getByRole('button', { name: 'Confirm class' }).click();
    expect((await confirmation).status()).toBe(200);
    await expect(page.locator('.ops-message')).toHaveText('Class confirmed. Teacher password resets, parent invites and lesson access controls are now available.');
    await expect(page.locator('.ops-class-review')).toHaveCount(0);
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.classes where id='${created.class_id}' and org_id='${demoOrg}' and needs_admin_review=false) then
        raise exception 'Admin confirmation did not clear the review flag';
      end if;
      if (select count(*) from public.audit_log where action='class.urgent_confirmed' and entity='classes' and entity_id='${created.class_id}' and actor_id='${adminId}')<>1 then
        raise exception 'Admin confirmation must write exactly one attributed audit event';
      end if;
      if not exists(select 1 from public.teaching_logs where session_id='${created.id}' and status='submitted') then
        raise exception 'Confirming the class must not approve its teaching report or pay';
      end if;
    end $$;`);
    await page.screenshot({ path: info.outputPath('live-urgent-admin-confirmed.png'), fullPage: true });

    await page.goto('/admin/logs');
    const review = page.locator('.ops-review').filter({ hasText: f.title });
    await expect(review).toHaveCount(1);
    await expect(review.locator('.report-unscheduled')).toHaveText(reportsEn.plannedExtra);
    await expect(review.locator('.ops-evidence')).toContainText('Not on the calendar');
    await expect(review).toContainText(note);
    await expect(review.locator('.report-no-pay')).toContainText(reportsEn.reviewNoPayCourse); // then its Set course for pay button
    await page.screenshot({ path: info.outputPath('live-urgent-admin-review.png'), fullPage: true });
    await review.getByRole('button', { name: 'Approve', exact: true }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await expect(review).toHaveCount(0);
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.teaching_logs where session_id='${created.id}' and author_id='${f.teacher}' and status='approved' and payable=false and pay_amount=0 and pay_detail->'reasons' @> '["no-rate"]'::jsonb) then
        raise exception 'Approval invented pay for a class without a course rate';
      end if;
    end $$;`);
    // The pay page opens on today's period; the class link opens the period of its latest report.
    await page.goto(`/admin/pay?class=${created.class_id}`);
    const group = page.locator('.report-group').filter({ hasText: f.title });
    await group.locator('summary').click();
    await expect(group.locator('.ops-badge')).toHaveAttribute('data-status', 'approved');
    await expect(group).toContainText(note);
    await expect(group).toContainText('Not payable: No confirmed rate');
    await page.screenshot({ path: info.outputPath('live-urgent-approved-no-rate.png'), fullPage: true });

    await page.locator('.account-signout').click();
    await login(page, f.email);
    await page.goto(`/teach/classes?class=${created.class_id}`);
    await expect(page.locator('.ops-class-review')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reset password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Parent invite' })).toBeVisible();
    await expect(page.getByText('Create students and print login cards')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Lesson access' })).toBeVisible();
    await page.screenshot({ path: info.outputPath('live-urgent-confirmed-teacher.png'), fullPage: true });
  } finally {
    // The append-only audit records remain as synthetic test evidence. Do not
    // disable audit protections merely to make a browser fixture disappear.
    f.cleanup();
  }
});
