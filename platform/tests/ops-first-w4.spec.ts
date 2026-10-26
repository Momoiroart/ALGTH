import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { demoOrg, fixtureId, readLocalSql, removeFixtureSql, runLocalSql, runner, seedPassword, studentAccountSql } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// W4/W7 gate (Relief; MIGRATION_PLAN 7.4 and 7.6): the interaction wiring the SSR tests cannot reach. Claude's 04:25
// R9 P3 #5 and #8 ('zz' keeps focus, Clear refocuses), the 05:07 web P3s (the named pause confirm and a reload after a
// pause), R10 (per-pupil comments reach the admin, never a parent), R-M (a teacher moves their own meeting) and what
// each Print prints: a teacher's card alone with its password, the pupils' cards without a teacher's card (08:39 P2,
// 09:59 P3 #5).
// Synthetic fixtures only, removed after each test. Tests that need a W4 migration skip until it is installed.
// Add this file to playwright.config.ts testMatch at W4, after the migrations are in.
const teacherA = '00000000-0000-4000-8000-000000000002';
const slotOf = (name: string) => Math.max(0, ['desktop', 'tablet', 'phone'].indexOf(name));
const installed = (sql: string) => readLocalSql(sql) === 't';

/** Opens a meeting's dialog in the calendar: its month, its day, then the meeting (as workflow.spec.ts does). */
async function openMeeting(page: Page, base: string, classId: string, sessionId: string) {
  const day = readLocalSql(`select to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD') from public.sessions where id='${sessionId}';`);
  await page.goto(`${base}/calendar?class=${classId}`);
  await page.locator('input[type=month]').fill(day.slice(0, 7));
  await page.locator(`.calendar-date time[datetime="${day}"]`).click();
  // Day cards show the class code (or an opaque one), never the class name (cd6b3eae), so the card is found by its session.
  await page.locator(`.dense-day-session[data-session-id="${sessionId}"]:visible`).click();
  await expect(page.locator('.calendar-dialog')).toBeVisible();
  return page.locator('.calendar-dialog');
}

async function login(page: Page, email: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin|family)$/);
}

test('classes: typing in the search keeps focus, and Clear the search returns it (R9 P2, 04:25 #5)', async ({ page }, info) => {
  const c = fixtureId('ca200000', 910 + slotOf(info.project.name));
  const cleanup = () => runLocalSql(`delete from public.classes where id='${c}';`);
  cleanup();
  try {
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','W4 search ${info.project.name}','${teacherA}');`);
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/classes');
    const search = page.getByRole('search').getByLabel('Find a class by code, name, course, teacher or branch');
    await search.click();
    for (const key of ['z', 'z']) {
      await page.keyboard.type(key);
      await expect(search).toBeFocused();
    }
    await expect(page.getByText('No class matches this search.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear the search' }).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
  } finally {
    cleanup();
  }
});

test('teacher accounts: the pause confirm names the teacher, and the row then offers Resume and Pause again (05:07)', async ({ page }, info) => {
  const id = fixtureId('7e200000', 910 + slotOf(info.project.name)), name = `W4 Teacher ${info.project.name}`;
  const email = `w4.teacher.${info.project.name}@example.test`;
  const cleanup = () => runLocalSql(`delete from auth.refresh_tokens where user_id='${id}'; delete from auth.users where id='${id}';`);
  cleanup();
  try {
    runLocalSql(`insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
      values('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',now(),now(),'','','','');
      insert into public.profiles(id,org_id,display_name,status) values('${id}','${demoOrg}','${name}','active');
      insert into public.user_roles(user_id,org_id,role) values('${id}','${demoOrg}','teacher');`);
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/classes');
    const panel = page.locator('details.ops-panel').filter({ has: page.getByText('Teacher accounts', { exact: true }) });
    await panel.locator('summary').click();
    const row = panel.locator('li').filter({ hasText: name });
    const confirms: string[] = [];
    page.on('dialog', (dialog) => { confirms.push(dialog.message()); void dialog.accept(); });
    await row.getByRole('button', { name: 'Pause account' }).click();
    await expect(row.getByRole('button', { name: 'Resume account' })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Pause again' })).toBeVisible();
    await row.getByRole('button', { name: 'Resume account' }).click();
    await expect(row.getByRole('button', { name: 'Pause account' })).toBeVisible();
    expect(confirms).toEqual([`Pause ${name}’s account? They cannot sign in until it is resumed.`, `Resume ${name}’s account?`]);
  } finally {
    cleanup();
  }
});

test("R10: a teacher's comment on a pupil reaches the admin's review card, and never the parent's page", async ({ page }, info) => {
  const slot = slotOf(info.project.name);
  // Yesterday at 00:00/01:00/02:00 Bangkok: already ended, away from the seeded
  // Saturday 10:30-12:00 class, and separate for concurrent viewport projects.
  const startsAt = `((date_trunc('day', now() at time zone 'Asia/Bangkok') - interval '1 day' + interval '${slot} hours') at time zone 'Asia/Bangkok')`;
  const c = fixtureId('ca200000', 920 + slot), s = fixtureId('5f200000', 920 + slot), pupil = fixtureId('5d200000', 920 + slot);
  const title = `W4 comments ${info.project.name}`, comment = `Synthetic comment ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id='${s}'; delete from public.sessions where id='${s}';
    ${removeFixtureSql(pupil, c)}`);
  cleanup();
  try {
    runLocalSql(`${studentAccountSql(pupil, `w4.pupil.${info.project.name}`, 'W4 Pupil', false)}
      insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacherA}');
      insert into public.class_members(org_id,class_id,student_id,joined_at) values('${demoOrg}','${c}','${pupil}','2026-01-01T00:00:00Z');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('${s}','${demoOrg}','${c}','${teacherA}',${startsAt},${startsAt}+interval '1 hour');`);
    await login(page, 'demo.teacher.a@example.test');
    await page.goto(`/teach/logs?class=${c}`);
    const form = page.locator('details.ops-panel').filter({ hasText: title }).first();
    await expect(form).toBeVisible();
    await form.locator('details.report-comments summary').click();
    // The box is 'Comment on {name}', apart from the pupil's attendance box (Claude 07:10 R10 P3).
    await form.getByLabel('Comment on W4 Pupil').fill(comment);
    await form.getByRole('button', { name: 'Submit for approval' }).click();
    await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.locator('.account-signout').click();
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/logs');
    const review = page.locator('.ops-review').filter({ hasText: title });
    await review.locator('.report-comments-review summary').click();
    await expect(review).toContainText(`W4 Pupil: ${comment}`);
    await page.locator('.account-signout').click();
    await login(page, 'demo.parent.a@example.test');
    await expect(page.locator('body')).not.toContainText(comment);
  } finally {
    cleanup();
  }
});

test('R-M: a teacher moves their own meeting to the time it really took place', async ({ page }, info) => {
  test.skip(!installed(`select to_regprocedure('public.move_my_session(uuid,timestamptz)') is not null;`), 'move_my_session (100000) is not installed yet');
  const slot = slotOf(info.project.name);
  // Move history is append-only and keyed by session ID. A reused fixture ID
  // would inherit a previous run's original planned time and fail the 7-day rule.
  const c = fixtureId('ca200000', 930 + slot), s = randomUUID(), title = `W4 move ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from public.sessions where id='${s}'; delete from public.classes where id='${c}';`);
  cleanup();
  try {
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacherA}');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('${s}','${demoOrg}','${c}','${teacherA}',date_trunc('hour',now())+interval '1 day 3 hours',date_trunc('hour',now())+interval '1 day 4 hours');`);
    const planned = readLocalSql(`select to_char(starts_at at time zone 'Asia/Bangkok' + interval '1 day','YYYY-MM-DD"T"HH24:MI') from public.sessions where id='${s}';`);
    await login(page, 'demo.teacher.a@example.test');
    const dialog = await openMeeting(page, '/teach', c, s);
    await dialog.locator('summary').filter({ hasText: 'Move this session' }).click();
    // The start only: no length field, and the meeting keeps its 60 minutes (Claude 07:10 P2 #1).
    await expect(dialog.locator('input[name="minutes"]')).toHaveCount(0);
    await dialog.getByLabel('Starts (Bangkok)').fill(planned);
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog).not.toBeVisible();
    expect(readLocalSql(`select to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD"T"HH24:MI') from public.sessions where id='${s}';`)).toBe(planned);
    expect(readLocalSql(`select extract(epoch from ends_at-starts_at)::integer/60 from public.sessions where id='${s}';`)).toBe('60');
  } finally {
    cleanup();
  }
});

test("calendar: Starts takes the cutover minimum only once changed (05:07 web P3)", async ({ page }, info) => {
  test.skip(!installed(`select to_regclass('public.ops_settings') is not null;`), 'ops_settings (020000) is not installed yet');
  const slot = slotOf(info.project.name);
  const c = fixtureId('ca200000', 940 + slot), s = fixtureId('5f200000', 940 + slot), title = `W4 cutover ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from public.sessions where id='${s}'; delete from public.classes where id='${c}';`);
  cleanup();
  const cutover = readLocalSql(`select coalesce(to_char(cutover_at at time zone 'Asia/Bangkok','YYYY-MM-DD"T"HH24:MI'),'') from public.ops_settings where org_id='${demoOrg}';`);
  test.skip(!cutover, 'the demo school has no cutover line set');
  try {
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacherA}');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('${s}','${demoOrg}','${c}','${teacherA}',date_trunc('hour',now())+interval '1 day',date_trunc('hour',now())+interval '1 day 1 hour');`);
    await login(page, 'demo.admin.a@example.test');
    const dialog = await openMeeting(page, '/admin', c, s);
    const starts = dialog.getByLabel('Starts (Bangkok)', { exact: true });
    await expect(starts).not.toHaveAttribute('min', /.+/);
    await starts.fill(cutover.replace(/T\d\d:\d\d$/, 'T00:00'));
    await expect(starts).toHaveAttribute('min', cutover);
  } finally {
    cleanup();
  }
});

test("calendar: a paused teacher's meeting shows Paused on its Teacher row, and the select puts the marker first (Claude 09:04 P3 #10)", async ({ page }, info) => {
  const slot = slotOf(info.project.name);
  const t = fixtureId('7e200000', 950 + slot), c = fixtureId('ca200000', 950 + slot), s = fixtureId('5f200000', 950 + slot);
  const name = `W4 Paused ${info.project.name}`, title = `W4 paused meeting ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from public.sessions where id='${s}'; delete from public.classes where id='${c}';
    delete from auth.refresh_tokens where user_id='${t}'; delete from auth.users where id='${t}';`);
  cleanup();
  try {
    // The meeting is made while the teacher is active, then the teacher is paused (as an admin's pause leaves it).
    runLocalSql(`insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
      values('00000000-0000-0000-0000-000000000000','${t}','authenticated','authenticated','w4.paused.${info.project.name}@example.test',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',now(),now(),'','','','');
      insert into public.profiles(id,org_id,display_name,status) values('${t}','${demoOrg}','${name}','active');
      insert into public.user_roles(user_id,org_id,role) values('${t}','${demoOrg}','teacher');
      insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${t}');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('${s}','${demoOrg}','${c}','${t}',date_trunc('hour',now())+interval '1 day',date_trunc('hour',now())+interval '1 day 1 hour');
      update public.profiles set status='frozen' where id='${t}';`);
    await login(page, 'demo.admin.a@example.test');
    const dialog = await openMeeting(page, '/admin', c, s);
    const teacherRow = dialog.locator('dt', { hasText: /^Teacher$/ }).locator('xpath=following-sibling::dd[1]');
    await expect(teacherRow).toContainText(name);
    await expect(teacherRow.locator('.ops-badge[data-status="paused"]')).toHaveText('Paused');
    await expect(dialog.locator('select[name="teacher"] option:checked')).toHaveText(`Paused · ${name}`);
  } finally {
    cleanup();
  }
});

test('New card: Print prints only its own card, never the other card or the page (C4; Claude 08:39 P2)', async ({ page }, info) => {
  test.skip(!installed(`select to_regprocedure('public.staff_password_pending()') is not null;`), 'C4 (050000) is not installed yet');
  // A teacher made with 'Create a teacher account', never a shared demo teacher: New card replaces the password.
  const email = `w4.newcard.${info.project.name}@example.test`, name = `W4 New Card ${info.project.name}`;
  const cleanup = () => runLocalSql(`delete from auth.users where email='${email}';`);
  cleanup();
  try {
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/classes');
    const accounts = page.locator('details.teacher-accounts');
    await accounts.locator('summary').click();
    await accounts.getByLabel('Teacher name').fill(name);
    await accounts.getByLabel('Teacher email').fill(email);
    await accounts.getByRole('button', { name: 'Create teacher' }).click();
    const first = accounts.locator('.staff-card');
    await expect(first).toBeVisible();
    const panel = page.locator('details.ops-panel').filter({ has: page.getByText('Teacher accounts', { exact: true }) });
    await panel.locator('summary').click();
    page.on('dialog', (dialog) => { void dialog.accept(); });
    await panel.locator('li').filter({ hasText: name }).getByRole('button', { name: 'New card' }).click();
    const second = panel.locator('.staff-card');
    await expect(second).toBeVisible();
    // Printing is stubbed so the mark stays; the print media then shows only the marked card.
    await page.evaluate(() => { window.print = () => undefined; });
    await second.getByRole('button', { name: 'Print card' }).click();
    await page.emulateMedia({ media: 'print' });
    await expect(second).toBeVisible();
    // The password itself prints, not only the card around it (Claude 09:59 P3 #5).
    await expect(second.locator('code')).toBeVisible();
    await expect(first).toBeHidden();
    await expect(page.locator('.ops-tabs:visible')).toHaveCount(0);
    // When printing ends the mark goes, and the page prints as before: no teacher card in it.
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(second).toBeHidden();
    await expect(first).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
  } finally {
    cleanup();
  }
});

test("Create a teacher account: Print prints that card alone, with its password (Claude 09:59 P3 #5)", async ({ page }, info) => {
  // No C4 needed: the card is provision-teacher's, from 'Create a teacher account', never a shared demo teacher's.
  const email = `w4.printcard.${runner}.${info.project.name}@example.test`;
  const cleanup = () => runLocalSql(`delete from auth.users where email='${email}';`);
  cleanup();
  try {
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/classes');
    const accounts = page.locator('details.teacher-accounts');
    await accounts.locator('summary').click();
    await accounts.getByLabel('Teacher name').fill(`W4 Print Card ${info.project.name}`);
    await accounts.getByLabel('Teacher email').fill(email);
    await accounts.getByRole('button', { name: 'Create teacher' }).click();
    const card = accounts.locator('.staff-card');
    await expect(card).toBeVisible();
    await page.evaluate(() => { window.print = () => undefined; });
    await card.getByRole('button', { name: 'Print card' }).click();
    await page.emulateMedia({ media: 'print' });
    await expect(card).toBeVisible();
    await expect(card.locator('code')).toBeVisible();
    await expect(page.locator('.ops-tabs:visible')).toHaveCount(0);
    // When printing ends the mark goes, and the page prints as before: no teacher card in it.
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(card).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
  } finally {
    cleanup();
  }
});

test("Print cards prints the pupils' cards with their passwords, never a teacher's card beside them (Claude 09:59 P3 #5)", async ({ page }, info) => {
  const slot = slotOf(info.project.name);
  const c = fixtureId('ca200000', 960 + slot), title = `W4 cards ${info.project.name}`;
  const email = `w4.pupilcards.${runner}.${info.project.name}@example.test`, pupil = `w4.card.${runner}.${slot}`;
  const cleanup = () => runLocalSql(`delete from auth.users where email='${email}';
    delete from auth.users where id in (select user_id from public.student_profiles where username='${pupil}');
    delete from public.classes where id='${c}';`);
  cleanup();
  try {
    // A class that learns here (the pupils' cards panel is not shown for learn.algonova.id).
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacherA}');`);
    await login(page, 'demo.admin.a@example.test');
    await page.goto('/admin/classes');
    // A teacher's card is on screen first, from 'Create a teacher account'.
    const accounts = page.locator('details.teacher-accounts');
    await accounts.locator('summary').click();
    await accounts.getByLabel('Teacher name').fill(`W4 Pupil Cards ${info.project.name}`);
    await accounts.getByLabel('Teacher email').fill(email);
    await accounts.getByRole('button', { name: 'Create teacher' }).click();
    const teacherCard = accounts.locator('.staff-card');
    await expect(teacherCard).toBeVisible();
    // Open class setup through the current class browser. The existing card
    // stays mounted in its hidden account area; navigation must not discard it.
    await page.getByRole('searchbox', { name: 'Find a class by code, name, course, teacher or branch' }).fill(title);
    await page.getByRole('button', { name: `Open ${title}`, exact: true }).click();
    await expect(teacherCard).toHaveCount(1);
    // Then one pupil's card, from 'Create students and print login cards'.
    const create = page.locator('details.ops-panel').filter({ has: page.locator('summary', { hasText: 'Create students and print login cards' }) });
    await create.locator('summary').click();
    await create.locator('textarea[name="students"]').fill(`${pupil},W4 Card Pupil`);
    await create.getByRole('button', { name: 'Create accounts' }).click();
    const pupilCards = page.locator('section.ops-cards:not(.staff-card)');
    await expect(pupilCards).toContainText(pupil);
    // Stress print isolation with the retained teacher card visible too. The
    // browser normally hides the accounts area in class setup; relying on that
    // hidden ancestor would make the print privacy assertion vacuous.
    await teacherCard.evaluate(card => { card.closest<HTMLElement>('.ops-class-areas')!.hidden = false; });
    await expect(teacherCard).toBeVisible();
    await expect(teacherCard.locator('code')).toBeVisible();
    await expect(pupilCards).toBeVisible();
    await page.evaluate(() => { window.print = () => undefined; });
    await pupilCards.getByRole('button', { name: 'Print cards' }).click();
    await page.emulateMedia({ media: 'print' });
    await expect(pupilCards).toBeVisible();
    await expect(pupilCards.locator('code')).toBeVisible();
    await expect(teacherCard).toBeHidden();
    await expect(page.locator('.ops-tabs:visible')).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(pupilCards).not.toHaveAttribute('data-print');
    await page.emulateMedia({ media: 'screen' });
    await expect(teacherCard).toBeVisible();
  } finally {
    cleanup();
  }
});
