import { openSignIn } from './support/sign-in';
import { execFileSync } from 'node:child_process';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { assertDemoTarget } from '../scripts/demo-target.mjs';
import { demoOrg, fixtureId, fixtureUsername, runLocalSql, seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Real local Supabase regression. Run only in the coordinated DB writer window.
// IDs are reserved for this suite; never reset an unknown account or Owner class.
const admin = '00000000-0000-4000-8000-000000000001';
const readSql = (sql: string) => {
  assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database: 'postgres' });
  const env = { ...process.env };
  if (process.platform === 'win32') env.PATH = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${env.PATH ?? ''}`;
  return execFileSync('docker', ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'],
    { input: sql, encoding: 'utf8', env }).trim();
};

function fixture(info: TestInfo) {
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  expect(slot).toBeGreaterThanOrEqual(0);
  const teacher = fixtureId('bb84cafe', 900 + slot);
  const classId = fixtureId('ca84cafe', 900 + slot);
  const sessions = Object.fromEntries(['draft', 'submitted', 'approved'].map((kind, index) =>
    [kind, fixtureId('5e84cafe', 900 + slot * 10 + index)])) as Record<'draft' | 'submitted' | 'approved', string>;
  const logs = Object.fromEntries(['draft', 'submitted', 'approved'].map((kind, index) =>
    [kind, fixtureId('1e84cafe', 900 + slot * 10 + index)])) as Record<'draft' | 'submitted' | 'approved', string>;
  const email = `${fixtureUsername('decline-live', slot)}@example.test`;
  const title = `Synthetic decline ${info.project.name}`;
  const reason = `Synthetic review declined ${info.project.name}`;

  const preflight = () => runLocalSql(`do $$ begin
    if exists(select 1 from auth.users where id='${teacher}' or email='${email}')
      or exists(select 1 from public.profiles where id='${teacher}')
      or exists(select 1 from public.classes where id='${classId}')
      or exists(select 1 from public.sessions where id in ('${sessions.draft}','${sessions.submitted}','${sessions.approved}'))
      or exists(select 1 from public.teaching_logs where id in ('${logs.draft}','${logs.submitted}','${logs.approved}')) then
      raise exception 'Reserved decline fixture identity is occupied; stop rather than overwrite it';
    end if;
    if exists(select 1 from public.pay_periods where org_id='${demoOrg}' and start_date='1994-01-01' and locked_at is not null) then
      raise exception 'Synthetic January 1994 pay period is locked';
    end if;
  end $$;`);
  const create = () => runLocalSql(`
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000','${teacher}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
    insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
    values('${teacher}','${teacher}',jsonb_build_object('sub','${teacher}','email','${email}','email_verified',true),'email','${teacher}',now(),now(),now());
    insert into public.profiles(id,org_id,display_name,status) values('${teacher}','${demoOrg}','Synthetic decline teacher ${slot}','active');
    insert into public.user_roles(user_id,org_id,role) values('${teacher}','${demoOrg}','teacher');
    insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review)
      values('${classId}','${demoOrg}','${title}','${teacher}','active',true);
    insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind)
      values
      ('${sessions.draft}','${demoOrg}','${classId}','${teacher}','1994-01-05T03:00:00Z','1994-01-05T04:00:00Z','group','regular'),
      ('${sessions.submitted}','${demoOrg}','${classId}','${teacher}','1994-01-06T03:00:00Z','1994-01-06T04:00:00Z','group','regular'),
      ('${sessions.approved}','${demoOrg}','${classId}','${teacher}','1994-01-07T03:00:00Z','1994-01-07T04:00:00Z','group','regular');
    insert into public.teaching_logs(id,org_id,session_id,author_id,status,note,submitted_at,reviewed_by,reviewed_at,payable,pay_amount,pay_detail)
      values
      ('${logs.draft}','${demoOrg}','${sessions.draft}','${teacher}','draft','Synthetic draft',null,null,null,false,null,null),
      ('${logs.submitted}','${demoOrg}','${sessions.submitted}','${teacher}','submitted','Synthetic submitted',now(),null,null,false,null,null),
      ('${logs.approved}','${demoOrg}','${sessions.approved}','${teacher}','approved','Synthetic protected approval',now(),'${admin}',now(),true,123.45,'{"fixture":"approved-pay-preservation","amount":"123.45"}'::jsonb);
  `);
  const cleanup = () => runLocalSql(`
    delete from public.attendance where log_id in ('${logs.draft}','${logs.submitted}','${logs.approved}');
    delete from public.teaching_logs where id in ('${logs.draft}','${logs.submitted}','${logs.approved}');
    delete from public.sessions where id in ('${sessions.draft}','${sessions.submitted}','${sessions.approved}');
    delete from public.classes where id='${classId}';
    delete from auth.refresh_tokens where user_id='${teacher}';
    delete from auth.sessions where user_id='${teacher}';
    delete from auth.users where id='${teacher}';
  `);
  return { teacher, classId, sessions, logs, email, title, reason, preflight, create, cleanup };
}

async function signIn(page: Page, email: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(email.startsWith('demo.admin.') ? /\/admin$/ : /\/teach$/);
}

test('declining a pending class atomically cancels unapproved meetings and preserves approved pay', async ({ page }, info) => {
  test.skip(process.env.CLASS_DECLINE_DB_WINDOW !== '1', 'Requires an explicitly coordinated local DB writer window.');
  test.setTimeout(240_000);
  const f = fixture(info);
  const locale = info.project.name === 'desktop' ? 'en' : 'th';
  let created = false;
  try {
    f.preflight();
    f.create();
    created = true;
    const approvedBefore = readSql(`select encode(convert_to(row_to_json(l)::text,'UTF8'),'hex') from public.teaching_logs l where id='${f.logs.approved}';`);
    const meetingBefore = readSql(`select encode(convert_to(row_to_json(s)::text,'UTF8'),'hex') from public.sessions s where id='${f.sessions.approved}';`);
    const auditBefore = Number(readSql(`select count(*) from public.audit_log where entity='classes' and entity_id='${f.classId}' and action='class.urgent_declined';`));
    const falseConfirmBefore = Number(readSql(`select count(*) from public.audit_log where entity='classes' and entity_id='${f.classId}' and action='class.urgent_confirmed';`));
    await signIn(page, 'demo.admin.a@example.test', locale);
    await page.goto(`/admin/classes?class=${f.classId}`);
    const review = page.locator('.ops-class-review').filter({ hasText: locale === 'en' ? 'Waiting for admin confirmation' : 'รอผู้ดูแลยืนยัน' });
    await expect(review).toBeVisible();
    await review.getByRole('button', { name: locale === 'en' ? 'Decline class' : 'ปฏิเสธชั้นเรียน' }).click();
    const dialog = page.getByRole('dialog', { name: locale === 'en' ? 'Decline class' : 'ปฏิเสธชั้นเรียน' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(f.title);
    await page.screenshot({ path: info.outputPath('live-decline-before.png'), fullPage: false });

    // Keep leaves every database row alone; whitespace does not issue an RPC.
    await dialog.getByRole('button', { name: locale === 'en' ? 'Keep class' : 'เก็บชั้นเรียนไว้' }).click();
    await expect(dialog).not.toBeVisible();
    expect(readSql(`select status||':'||needs_admin_review from public.classes where id='${f.classId}';`)).toBe('active:true');
    await review.getByRole('button', { name: locale === 'en' ? 'Decline class' : 'ปฏิเสธชั้นเรียน' }).click();
    await dialog.locator('textarea[name="reason"]').fill('   ');
    await dialog.locator('button.danger').click();
    await expect(dialog.locator('textarea[name="reason"]')).toBeFocused();
    await expect(dialog.locator('textarea[name="reason"]')).toHaveAttribute('aria-invalid', 'true');
    expect(Number(readSql(`select count(*) from public.audit_log where entity='classes' and entity_id='${f.classId}' and action='class.urgent_declined';`))).toBe(auditBefore);

    await dialog.locator('textarea[name="reason"]').fill(`  ${f.reason}  `);
    const request = page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/rpc/decline_urgent_class'));
    await dialog.locator('button.danger').click();
    const response = await request;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toEqual({ p_class: f.classId, p_reason: f.reason });
    expect(await response.json()).toMatchObject({ class_id: f.classId, cancelled_count: 2, rejected_count: 1, preserved_count: 1 });
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('.ops-class-declined')).toContainText(f.reason);
    await page.waitForTimeout(350); // Let the post-mutation metadata refetch settle before auditing focus.
    await expect(page.locator('.ops-class-heading h2')).toBeFocused();
    await expect(page.locator('.skip-link')).not.toBeFocused();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath('live-decline-admin-history.png'), fullPage: false });
    await expect(page.locator('.ops-class-heading h2')).toBeFocused();
    await expect(page.locator('.skip-link')).not.toBeFocused();

    runLocalSql(`do $$ begin
      if not exists(select 1 from public.classes where id='${f.classId}' and status='archived' and needs_admin_review and declined_at is not null and declined_by='${admin}' and decline_reason='${f.reason}') then
        raise exception 'Class decline state/reason/actor missing'; end if;
      if (select count(*) from public.sessions where id in ('${f.sessions.draft}','${f.sessions.submitted}') and status='cancelled' and cancel_reason='${f.reason}')<>2 then
        raise exception 'Unapproved meetings were not both cancelled'; end if;
      if not exists(select 1 from public.teaching_logs where id='${f.logs.draft}' and status='draft')
        or not exists(select 1 from public.teaching_logs where id='${f.logs.submitted}' and status='rejected' and review_reason='${f.reason}' and reviewed_by='${admin}') then
        raise exception 'Draft history or submitted report outcome changed incorrectly'; end if;
      if (select count(*) from public.audit_log where entity='classes' and entity_id='${f.classId}' and action='class.urgent_declined')<>${auditBefore + 1}
        or (select count(*) from public.audit_log where entity='classes' and entity_id='${f.classId}' and action='class.urgent_confirmed')<>${falseConfirmBefore} then
        raise exception 'Class must have one new decline audit and no false confirmation'; end if;
    end $$;`);
    expect(readSql(`select encode(convert_to(row_to_json(l)::text,'UTF8'),'hex') from public.teaching_logs l where id='${f.logs.approved}';`)).toBe(approvedBefore);
    expect(readSql(`select encode(convert_to(row_to_json(s)::text,'UTF8'),'hex') from public.sessions s where id='${f.sessions.approved}';`)).toBe(meetingBefore);
    await page.reload();
    await expect(page.locator('.ops-class-declined')).toContainText(f.reason);
    await expect(page.locator('.ops-class-review').getByRole('button', { name: locale === 'en' ? 'Confirm class' : 'ยืนยันชั้นเรียน' })).toHaveCount(0);

    await page.locator('.account-signout').click();
    await signIn(page, f.email, locale);
    await page.goto(`/teach/classes?class=${f.classId}`);
    await expect(page.locator('.ops-class-heading h2')).toHaveText(f.title);
    await expect(page.locator('.ops-class-declined')).toContainText(f.reason);
    await expect(page.locator('.skip-link')).not.toBeFocused();
    await expect(page.getByRole('heading', { name: locale === 'en' ? 'Lesson access' : 'การเข้าถึงบทเรียน' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: locale === 'en' ? 'Decline class' : 'ปฏิเสธชั้นเรียน' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: locale === 'en' ? 'Reset password' : 'รีเซ็ตรหัสผ่าน' })).toHaveCount(0);
    await page.locator('.ops-class-heading h2').focus();
    await expect(page.locator('.ops-class-heading h2')).toBeFocused();
    await page.screenshot({ path: info.outputPath('live-decline-teacher-history.png'), fullPage: true });
  } finally {
    // Class/log/session rows and the dedicated auth identity are removed. Append-only
    // audit rows remain as synthetic evidence; assertions use per-run deltas.
    if (created) f.cleanup();
  }
});
