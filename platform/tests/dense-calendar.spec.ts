import { openSignIn } from './support/sign-in';
import { capture } from './review/support';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { calendarEn } from '../apps/web/src/i18n/calendar.en';
import { calendarTh } from '../apps/web/src/i18n/calendar.th';
import { denseCalendarEn } from '../apps/web/src/i18n/denseCalendar.en';
import { denseCalendarTh } from '../apps/web/src/i18n/denseCalendar.th';
import { opaqueCode } from '../apps/web/src/features/operations/dayLanesModel';
import { demoOrg, fixtureId, readLocalSql, runLocalSql, seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const branches = ['Samyan', 'Pinklao', 'Ekkamai'] as const;
// Only the 18 catalog rooms may be active (rooms_active_catalog, 14 Oct), so every variant borrows the same
// three and shares them for its meetings. One advisory lock orders create and cleanup across parallel workers.
const roomNames = ['SY1', 'PK1', 'EK1'];
const roomLock = "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('e2e:dense-calendar-rooms'));";
const branchCounts = [24, 23, 23];
type Locale = 'en' | 'th';

function denseFixture(info: TestInfo, locale: Locale) {
  const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name);
  expect(slot).toBeGreaterThanOrEqual(0);
  const variant = slot + (locale === 'th' ? 3 : 0);
  // All 70 meetings in a fixture overlap. Distinct fixed dates isolate projects
  // if a future test runner uses more than one worker against the local DB.
  const day = `2099-05-${18 + variant}`;
  const starts = `${day}T03:00:00Z`;
  const ends = `${day}T04:30:00Z`;
  const teachers = Array.from({ length: 70 }, (_, i) => fixtureId(`bde1000${variant}`, 900 + i));
  const classes = Array.from({ length: 70 }, (_, i) => fixtureId(`cde1000${variant}`, 900 + i));
  const sessions = Array.from({ length: 70 }, (_, i) => fixtureId(`5de1000${variant}`, 900 + i));
  const values = (ids: string[]) => ids.map(id => `'${id}'`).join(',');
  const rooms = readLocalSql(`select string_agg(id::text, ',' order by array_position(array[${values(roomNames)}], name))
    from public.rooms where org_id='${demoOrg}' and active and name in (${values(roomNames)});`).split(',');
  expect(rooms).toHaveLength(3);
  const classNames = classes.map((_, i) => `Synthetic dense class ${variant}-${String(i + 1).padStart(2, '0')}`);
  // shortcut: sharing goes back to the catalog default (private) once no shared booking remains in the room, so a
  // room an admin had shared locally ends up private; record and restore the old value if that ever matters.
  const cleanup = () => runLocalSql(`${roomLock}
    delete from public.teaching_logs where session_id in (${values(sessions)});
    delete from public.sessions where id in (${values(sessions)});
    delete from public.classes where id in (${values(classes)});
    update public.rooms r set allow_shared=false where r.id in (${values(rooms)}) and r.allow_shared
      and not exists(select 1 from public.sessions s where s.room_id=r.id and s.room_shared);
    delete from auth.refresh_tokens where user_id in (${values(teachers)});
    delete from auth.users where id in (${values(teachers)});
  `);
  const create = () => {
    // Metadata-only synthetic teachers never sign in. They need no passwords
    // or identities, and no existing student's membership is changed.
    const userRows = teachers.map(id => `('${id}','authenticated','authenticated','dense-${id}@example.test','{}','{}',now(),now(),now())`).join(',');
    const profileRows = teachers.map((id, i) => `('${id}','${demoOrg}','Synthetic dense teacher ${variant}-${i + 1}','active')`).join(',');
    const roleRows = teachers.map(id => `('${id}','${demoOrg}','teacher')`).join(',');
    const classRows = classes.map((id, i) => `('${id}','${demoOrg}','${classNames[i]}','${teachers[i]}')`).join(',');
    const sessionRows = sessions.map((id, i) => {
      const branch = i < 24 ? 0 : i < 47 ? 1 : 2;
      return `('${id}','${demoOrg}','${classes[i]}','${teachers[i]}','${rooms[branch]}','${starts}','${ends}')`;
    }).join(',');
    runLocalSql(`${roomLock}
      update public.rooms set allow_shared=true where id in (${values(rooms)}) and not allow_shared;
      insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,email_confirmed_at,created_at,updated_at) values ${userRows};
      insert into public.profiles(id,org_id,display_name,status) values ${profileRows};
      insert into public.user_roles(user_id,org_id,role) values ${roleRows};
      insert into public.classes(id,org_id,name,teacher_id) values ${classRows};
      insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at) values ${sessionRows};
    `);
  };
  return { day, starts, ends, teachers, classes, sessions, rooms, roomNames, classNames, create, cleanup };
}

async function loginAdmin(page: Page, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
  // Finish dashboard loading before recording calendar requests: the dashboard
  // legitimately reads data that the month calendar must not download.
  await expect(page.locator('.admin-hub-groups > section')).toHaveCount(3);
}

async function fitsAndAccessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const smallTargets = await page.locator('.session-calendar button:visible, .dense-day-agenda button:visible, .dense-day-controls input:visible, .dense-day-controls select:visible').evaluateAll(elements => elements.flatMap(element => {
    const box = element.getBoundingClientRect();
    return box.width < 44 || box.height < 44 ? [{ name: element.getAttribute('aria-label') || element.textContent, width: box.width, height: box.height }] : [];
  }));
  expect(smallTargets).toEqual([]);
  expect((await new AxeBuilder({ page }).include('.ops-page').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} calendar discovers 70 simultaneous shared-room classes and protects room privacy changes`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const f = denseFixture(info, locale);
    const copy = locale === 'en' ? denseCalendarEn : denseCalendarTh;
    const monthCopy = locale === 'en' ? calendarEn : calendarTh;
    const requests: { path: string; method: string; search: string; body: Record<string, unknown> | null }[] = [];
    f.cleanup();
    try {
      f.create();
      await loginAdmin(page, locale);
      page.on('request', request => {
        const url = new URL(request.url());
        if (!url.pathname.startsWith('/rest/v1/')) return;
        requests.push({ path: url.pathname, method: request.method(), search: url.search, body: request.method() === 'POST' ? request.postDataJSON() as Record<string, unknown> : null });
      });
      await page.goto('/admin/calendar');
      const calendar = page.locator('.session-calendar');
      await expect(calendar).toHaveAttribute('data-summary-only', 'false');
      await expect(calendar).toHaveAttribute('data-month-board', 'true');
      await calendar.locator('input[type=month]').fill('2099-05');
      const day = calendar.locator('.calendar-date').filter({ has: page.locator(`time[datetime="${f.day}"]`) });
      await expect(day.locator('.calendar-date-count')).toHaveText('70');
      // The approved Month board shows three class blocks, with all 70 still
      // available through its overflow action and the complete Day agenda.
      const cell = calendar.locator(`.calendar-day:has(time[datetime="${f.day}"])`);
      await expect(cell.locator('.calendar-session')).toHaveCount(3);
      await expect(cell.locator('.calendar-more')).toContainText('70');
      await cell.locator('.calendar-more').click();
      const agenda = page.locator('.dense-day-agenda');
      await expect(agenda.locator('.dense-day-session')).toHaveCount(70);
      await expect(agenda.locator('.dense-day-total strong')).toHaveText('70');
      await expect(agenda.locator('.dense-day-group')).toHaveCount(3);
      for (let i = 0; i < branches.length; i++) {
        const group = agenda.locator('.dense-day-group').nth(i);
        await expect(group.locator('h3 > span')).toHaveText(copy.branchNames[`branch:${branches[i].toLowerCase()}`]);
        await expect(group.locator('.dense-day-session')).toHaveCount(branchCounts[i]);
      }
      await fitsAndAccessible(page);
      await page.screenshot({ path: info.outputPath(`${locale}-70-class-overview.png`), fullPage: true });
      if (process.env.REVIEW_DIR) await capture(page, info, { id: `11-dense-overview-${locale}`, title: `70 simultaneous classes in three branches (${locale})`, check: "One day contains 70 sessions: Samyan24, Pinklao23, Ekkamai23. Month shows three class blocks and View all 70; the complete Day agenda shows identities and branch groups. Phone uses a stacked layout.", fullPage: true });

      const branch = agenda.getByRole('combobox', { name: copy.branch, exact: true });
      for (let i = 0; i < branches.length; i++) {
        await branch.selectOption(`branch:${branches[i].toLowerCase()}`);
        await expect(agenda.locator('.dense-day-session')).toHaveCount(branchCounts[i]);
        await expect(agenda.locator('.dense-day-group')).toHaveCount(1);
      }
      await page.screenshot({ path: info.outputPath(`${locale}-filtered-eakamai-group.png`), fullPage: true });
      if (process.env.REVIEW_DIR) await capture(page, info, { id: `12-dense-branch-${locale}`, title: `Find classes in one branch (${locale})`, check: "The branch filter narrows the 70-class day while preserving the overall total. Search also accepts class IDs, teachers and rooms.", fullPage: true });
      // Search the full final class ID, including digits hidden by visual
      // shortening. The 70th meeting must remain discoverable.
      await agenda.getByRole('searchbox', { name: copy.search, exact: true }).fill(f.classes[69]);
      const last = agenda.locator('.dense-day-session');
      await expect(last).toHaveCount(1);
      // Day cards show the class code (63d24df6); fixture classes have none, so the opaque C-code stands in.
      await expect(last).toContainText(opaqueCode('C', f.classes[69]));
      // W9 dropped the long aria-label (the button's text is its name); the full-ID search above already found it.
      await last.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: f.classNames[69], exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(f.roomNames[2]);
      await expect(dialog).toContainText('Synthetic dense teacher');
      expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      await expect(dialog.getByRole('button', { name: monthCopy.close, exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(last).toBeFocused();
      await fitsAndAccessible(page);

      const monthRequests = requests.filter(request => request.path === '/rest/v1/rpc/get_calendar_sessions');
      expect(monthRequests.length).toBeGreaterThan(0);
      expect(monthRequests.some(request => request.body?.p_from === '2099-04-30T17:00:00.000Z' && request.body?.p_to === '2099-05-31T17:00:00.000Z')).toBe(true);
      const forbidden = new Set(['sessions', 'class_members', 'student_profiles', 'lessons', 'modules', 'class_lesson_access', 'lesson_progress', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log', 'code_snapshots', 'predictions', 'notebook_entries', 'activity_events', 'xp_ledger', 'inventory', 'world_placements', 'student_achievements']);
      // The opened meeting may read its own submitted/approved report status (admin cancellation guard, cf83444).
      // Every other raw-table read, including any broader teaching_logs read, still fails.
      const openedReportStatus = (request: typeof requests[number]) => {
        const query = new URLSearchParams(request.search);
        return request.path === '/rest/v1/teaching_logs' && request.method === 'GET'
          && query.get('select') === 'status' && query.get('session_id') === `eq.${f.sessions[69]}`
          && query.get('status') === 'in.(submitted,approved)' && query.get('limit') === '1';
      };
      expect(requests.filter(request => forbidden.has(request.path.slice('/rest/v1/'.length)) && !openedReportStatus(request))).toEqual([]);
      expect(requests.filter(request => request.path === '/rest/v1/rpc/get_teaching_context')).toEqual([]);

      const roomRow = `select r::text from public.rooms r where id='${f.rooms[0]}'`;
      const roomBefore = readLocalSql(roomRow);
      const manager = page.locator('.room-manager');
      await manager.locator('summary').click();
      await manager.getByRole('combobox', { name: copy.manageRoom, exact: true }).selectOption(f.roomNames[0]);
      await expect(manager.getByRole('checkbox', { name: copy.allowSharing, exact: true })).toBeChecked();
      await manager.getByRole('checkbox', { name: copy.allowSharing, exact: true }).uncheck();
      const response = page.waitForResponse(reply => reply.url().endsWith('/rest/v1/rpc/save_room_with_colour') && reply.request().method() === 'POST');
      await manager.getByRole('button', { name: copy.saveRoom, exact: true }).click();
      const rejected = await response;
      expect(rejected.ok()).toBe(false);
      expect((await rejected.json()).code).toBe('23P01');
      await expect(manager.getByRole('alert')).toHaveText(copy.sharingConflict);
      // The UI error must represent an atomic rejection, not a failed room
      // change that already rewrote any concurrent reservations.
      expect(readLocalSql(roomRow)).toBe(roomBefore);
      runLocalSql(`do $$ begin
        if (select count(*) from public.sessions where id in (${f.sessions.map(id => `'${id}'`).join(',')}) and room_shared and starts_at='${f.starts}'::timestamptz and ends_at='${f.ends}'::timestamptz) <> 70
        then raise exception 'Failed privacy change modified synthetic room or reservations'; end if;
      end $$;`);
      await page.screenshot({ path: info.outputPath(`${locale}-shared-room-conflict.png`), fullPage: true });
      if (process.env.REVIEW_DIR) await capture(page, info, { id: `13-shared-room-${locale}`, title: `Shared room protection (${locale})`, check: "Class details identify approved shared rooms. The admin cannot make a busy shared room private until overlapping bookings are resolved; teacher overlap remains blocked.", fullPage: false });
    } finally {
      // Real append-only audit rows remain; no audit grants are bypassed.
      f.cleanup();
    }
  });
}
