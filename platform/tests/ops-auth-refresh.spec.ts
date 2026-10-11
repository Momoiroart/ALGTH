import { openSignIn } from './support/sign-in';
import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from './support/local-db';

// These accounts, meetings and reports belong only to this runner/project.
// No seeded account's password, status or role is ever changed.
function fixture(info: TestInfo, offset: number) {
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  expect(slot).toBeGreaterThanOrEqual(0);
  const suffix = offset + slot;
  const teacher = fixtureId('bb100000', suffix);
  const classroom = fixtureId('ca100000', suffix);
  const session = fixtureId('5f100000', suffix);
  const email = `refresh-teacher-${teacher.slice(-12)}@example.test`;
  const title = `Synthetic refresh class ${suffix}`;
  const cleanup = () => runLocalSql(`
    delete from public.teaching_logs where session_id='${session}';
    delete from public.sessions where id='${session}';
    delete from public.classes where id='${classroom}';
    delete from auth.refresh_tokens where user_id='${teacher}';
    delete from auth.users where id='${teacher}';
  `);
  const create = () => runLocalSql(`
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000','${teacher}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
    insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
    values('${teacher}','${teacher}',jsonb_build_object('sub','${teacher}','email','${email}','email_verified',true),'email','${teacher}',now(),now(),now());
    insert into public.profiles(id,org_id,display_name,status) values('${teacher}','${demoOrg}','Synthetic refresh teacher','active');
    insert into public.user_roles(user_id,org_id,role) values('${teacher}','${demoOrg}','teacher');
    insert into public.classes(id,org_id,name,teacher_id) values('${classroom}','${demoOrg}','${title}','${teacher}');
    insert into public.class_members(org_id,class_id,student_id,joined_at)
    values('${demoOrg}','${classroom}','00000000-0000-4000-8000-000000000004','2026-01-01T00:00:00Z');
    insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels)
    values('${session}','${demoOrg}','${classroom}','${teacher}','2026-02-05T03:00:00Z','2026-02-05T04:30:00Z',array['coding-knight']);
  `);
  return { teacher, classroom, session, email, title, cleanup, create };
}

async function login(page: Page, email: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/teach$/);
}

// Hold only the real auth-profile response, after Postgres has answered it.
// This exposes a loading/unmount regression without inventing auth data or
// relying on a sleep to catch the transient state. All waits are bounded.
async function focusRefresh(page: Page, teacher: string, duringRefresh: () => Promise<void>) {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let intercepted = false;
  let status = 0;
  const matches = (url: string) => {
    const parsed = new URL(url);
    return parsed.pathname === '/rest/v1/profiles'
      && parsed.searchParams.get('id') === `eq.${teacher}`
      // C4 reads must_change_password too (and the older column list on a backend without it).
      && ['id,org_id,display_name,locale,status,must_change_password', 'id,org_id,display_name,locale,status'].includes(parsed.searchParams.get('select') ?? '');
  };
  const handler = async (route: Route) => {
    if (!matches(route.request().url())) { await route.continue(); return; }
    const response = await route.fetch();
    status = response.status();
    intercepted = true;
    await gate;
    await route.fulfill({ response });
  };
  await page.route('**/rest/v1/profiles?**', handler);
  const response = page.waitForResponse(r => matches(r.url()), { timeout: 15_000 });
  try {
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect.poll(() => intercepted, { timeout: 10_000 }).toBe(true);
    expect(status).toBe(200);
    await duringRefresh();
  } finally {
    release();
    // Consume the bounded waiter on both assertion success and failure.
    await response;
    await page.unroute('**/rest/v1/profiles?**', handler);
  }
}

test('returning to the app preserves typed report and a delayed real submission confirmation', async ({ page }, info) => {
  test.setTimeout(90_000);
  const f = fixture(info, 970);
  let releaseSubmit = () => {};
  f.cleanup();
  try {
    f.create();
    await login(page, f.email);
    await page.goto(`/teach/logs?class=${f.classroom}`);
    const form = page.locator('details.ops-panel').filter({ has: page.getByLabel('Lessons covered (lesson slug or ID)') });
    const note = `Synthetic refresh report ${info.project.name}`;
    await form.getByLabel('Note for the school', { exact: true }).fill(note);
    await form.getByLabel('Guests without an account').fill('2');
    await focusRefresh(page, f.teacher, async () => {
      await expect(form.getByLabel('Note for the school', { exact: true })).toHaveValue(note);
      await expect(form.getByLabel('Guests without an account')).toHaveValue('2');
    });
    await expect(form.getByLabel('Note for the school', { exact: true })).toHaveValue(note);
    await expect(form.getByLabel('Guests without an account')).toHaveValue('2');

    let submitted = false;
    let submitStatus = 0;
    const gate = new Promise<void>(resolve => { releaseSubmit = resolve; });
    await page.route('**/rest/v1/rpc/submit_teaching_log', async route => {
      const response = await route.fetch();
      submitStatus = response.status();
      submitted = true;
      await gate;
      await route.fulfill({ response });
    });
    await form.getByRole('button', { name: 'Submit for approval', exact: true }).click();
    await expect.poll(() => submitted, { timeout: 15_000 }).toBe(true);
    expect(submitStatus).toBe(200);
    await focusRefresh(page, f.teacher, async () => {
      await expect(page.getByRole('button', { name: 'Submit for approval', exact: true })).toBeDisabled();
      await expect(page.locator('.ops-message')).toHaveCount(0);
    });
    releaseSubmit();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    const report = page.locator('.ops-sessions li').filter({ hasText: f.title });
    await expect(report).toHaveAttribute('data-status', 'submitted');
    // Check the actual transaction, not just optimistic UI or mocked responses.
    runLocalSql(`do $$ begin
      if not exists(select 1 from public.teaching_logs where session_id='${f.session}' and author_id='${f.teacher}' and status='submitted' and note='${note}' and guests=2 and present=3 and total=3)
      then raise exception 'Refresh lost the persisted synthetic report'; end if;
    end $$;`);
    await page.screenshot({ path: info.outputPath('report-saved-after-focus-refresh.png'), fullPage: true });
  } finally {
    releaseSubmit();
    try {
      if (!page.isClosed()) await page.unroute('**/rest/v1/rpc/submit_teaching_log');
    } finally {
      // A timeout may already have closed the browser. Fixture removal must
      // still run even if route teardown fails, preserving the original test.
      f.cleanup();
    }
  }
});

test('returning to the app removes operations access when a disposable teacher is frozen', async ({ page }, info) => {
  test.setTimeout(90_000);
  const f = fixture(info, 980);
  f.cleanup();
  try {
    f.create();
    await login(page, f.email);
    await page.goto(`/teach/logs?class=${f.classroom}`);
    await expect(page.getByRole('button', { name: 'Submit for approval', exact: true })).toBeVisible();
    runLocalSql(`update public.profiles set status='frozen' where id='${f.teacher}';`);
    await focusRefresh(page, f.teacher, async () => {});
    // Frozen-profile RLS deliberately returns no profile/roles, so the current
    // guard shows unavailable-account copy rather than exposing school data.
    await expect(page.getByRole('heading', { name: 'Your account is not available yet', exact: true })).toBeVisible();
    await expect(page.locator('.ops-page')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit for approval', exact: true })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('teacher-frozen-after-focus-refresh.png'), fullPage: true });
  } finally {
    f.cleanup();
  }
});
