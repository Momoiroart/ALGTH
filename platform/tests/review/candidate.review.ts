import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, readLocalSql, runLocalSql } from '../support/local-db';
import { shot, signIn, noHorizontalScroll, revealInGrid, bangkokDay, type Locale } from './calendar-review-helpers';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { weekCalendarEn } from '../../apps/web/src/i18n/week-calendar.en';
import { weekCalendarTh } from '../../apps/web/src/i18n/week-calendar.th';
import { denseCalendarEn } from '../../apps/web/src/i18n/denseCalendar.en';
import { denseCalendarTh } from '../../apps/web/src/i18n/denseCalendar.th';
import { dayLanesEn } from '../../apps/web/src/i18n/day-lanes.en';
import { dayLanesTh } from '../../apps/web/src/i18n/day-lanes.th';
import { calendarEn } from '../../apps/web/src/i18n/calendar.en';
import { calendarTh } from '../../apps/web/src/i18n/calendar.th';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { classBrowserEn } from '../../apps/web/src/i18n/class-browser.en';
import { classBrowserTh } from '../../apps/web/src/i18n/class-browser.th';
import { classRegisterEn } from '../../apps/web/src/i18n/class-register.en';
import { classRegisterTh } from '../../apps/web/src/i18n/class-register.th';
import { reportsEn } from '../../apps/web/src/i18n/reports.en';
import { reportsTh } from '../../apps/web/src/i18n/reports.th';
import { irregularBookingEn } from '../../apps/web/src/i18n/irregular-booking.en';
import { irregularBookingTh } from '../../apps/web/src/i18n/irregular-booking.th';
import { sessionEditEn } from '../../apps/web/src/i18n/session-edit.en';
import { sessionEditTh } from '../../apps/web/src/i18n/session-edit.th';
import { rangeEn, rangeTh } from '../../apps/web/src/i18n/session-range';
import { familyEn } from '../../apps/web/src/i18n/family.en';
import { familyTh } from '../../apps/web/src/i18n/family.th';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack for the local candidate (b3a58d9a + CLAUDE's fix round through 76e04620): the staff Week/Day/Month
// calendars with the crowded-day room lanes, the shared pickers, mixed booking and the meeting edit dialogs, the parent and
// learner calendars, and the separated Classes tab with its class register. PC 1440 x 900, tablet 834 x 1112 and phone
// 390 x 844, in English and Thai.
// Run in a DB window only, after the candidate's migrations (through 20261009110000) are installed on the demo.
//   $env:REVIEW_TOPIC = 'candidate'; pnpm review candidate.review.ts
// then: node scripts/review/verify-candidate-deck.mjs --pack <YYYY-MM-DD_HHMM_candidate> --source <reviewed commit>
// Every test writes its own temporary synthetic rows and removes them by exact id in finally, pass or fail:
//   rooms "Review Cand ... <n>", classes rvcd-a ... rvcd-g (a-d with class_members rows for the demo's linked children
//   ...004 and ...005), 12 meetings in one far-future week (the week holding the 8th of the month 6-11 months ahead, one
//   week per project and language), and for the picker tests 2 meetings today (one scheduled at 00:00, one cancelled).
//   The grouped (mixed) pair is inserted with request.jwt.claim.sub set to Demo Admin A, since guard_mixed_booking and
//   derive_session_room_sharing require an admin. Append-only audit rows stay. Existing demo rows are never changed.
// No booking, edit, cancellation or report is saved through the browser: the booking and edit scenes stop at the
// server's preview ("Check ..."), and the test reads back the class's meeting count to show nothing was booked.
// The database refuses private-room overlaps (sessions_room_free), so the clash on the crowded day is the browser's copy
// of get_calendar_sessions moving one saved meeting (C6) into another room; nothing is written for it.
// Rule 27 ("no child's name goes in class, room or course names, calendars or .ics files"): every label below is an
// administrative code, a room label or a demo staff name.
const teacherA = '00000000-0000-4000-8000-000000000002';
const teacherOther = '00000000-0000-4000-8000-000000000003';
const adminA = '00000000-0000-4000-8000-000000000001';
const children = ['00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005'];
const evidence = 'Evidence scope: local demo backend, synthetic data.';
const skipText = 'Run with REVIEW_TOPIC=candidate and only this review file';
const DAY = 86_400_000;
// Not serial: each test seeds and removes its own rows, so one failure must not skip the rest (workers: 1).

const text = (l: Locale) => {
  const en = l === 'en';
  return {
    ops: en ? opsEn : opsTh, week: en ? weekCalendarEn : weekCalendarTh, dense: en ? denseCalendarEn : denseCalendarTh,
    lanes: en ? dayLanesEn : dayLanesTh, cal: en ? calendarEn : calendarTh, flow: en ? workflowEn : workflowTh,
    browse: en ? classBrowserEn : classBrowserTh, reg: en ? classRegisterEn : classRegisterTh, rep: en ? reportsEn : reportsTh,
    book: en ? irregularBookingEn : irregularBookingTh, edit: en ? sessionEditEn : sessionEditTh, range: en ? rangeEn : rangeTh,
    fam: en ? familyEn : familyTh, kid: (en ? studentEn : studentTh).schedule,
  };
};
type Copy = ReturnType<typeof text>;
const slotOf = (info: TestInfo, l: Locale) => ['desktop', 'tablet', 'phone'].indexOf(info.project.name) + (l === 'en' ? 0 : 3);
/** English weekday + date, for the check text only (the pictures show the app's own TH/EN formatting). */
const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const named = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// ---- Measurements (expect.soft: one run reports every failure) -------------------------------------------------------
type Colours = { bg: string; ink: string };
const colours = (loc: Locator) => loc.evaluate(el => { const style = getComputedStyle(el); return { bg: style.backgroundColor, ink: style.color }; });
/** A cancelled block: black (the --calendar-cancelled-bg token, #000000) with white text (--calendar-cancelled-ink). */
async function isBlack(loc: Locator, what: string): Promise<Colours> {
  await expect(loc).toHaveAttribute('data-cancelled', 'true');
  const measured = await colours(loc);
  expect.soft(measured.bg, `${what}: black background`).toBe('rgb(0, 0, 0)');
  expect.soft(measured.ink, `${what}: white text`).toBe('rgb(255, 255, 255)');
  return measured;
}
/** The legend's cancelled swatch is black too. */
async function swatchBlack(legend: Locator, what: string) {
  const swatch = legend.locator('li[data-cancelled="true"] i');
  await expect(swatch).toHaveCount(1);
  expect.soft((await colours(swatch)).bg, `${what}: cancelled swatch is black`).toBe('rgb(0, 0, 0)');
}
/** One visible legend per surface (the page, a dialog or a panel). */
async function legendOnce(scope: Page | Locator, what: string) {
  expect.soft(await scope.locator('.calendar-legend:visible').count(), `${what}: exactly one legend`).toBe(1);
}
/** Staff-only marks must never reach a parent's or learner's calendar. */
const staffSelectors = '.week-warning, .calendar-class-status, .week-status, .calendar-day-conflicts, .day-conflict, .day-conflict-total, .week-use-lane, .week-rooms-toggle, .calendar-booking-tag, .calendar-booking-notice, .session-edit, .irregular-booking';
async function noStaffMarks(page: Page, root: Locator, t: Copy, staffNames: string[], what: string) {
  expect.soft(await root.locator(staffSelectors).count(), `${what}: no staff clash/status/booking marks`).toBe(0);
  for (const name of [t.week.exportWeek, t.week.exportDay, t.dense.exportMonth])
    expect.soft(await page.getByRole('button', { name, exact: true }).count(), `${what}: no "${name}" button`).toBe(0);
  const body = await root.innerText();
  for (const name of staffNames) expect.soft(body.includes(name), `${what}: no teacher name "${name}"`).toBe(false);
}
const staffDisplayNames = () => readLocalSql(`select string_agg(display_name, '|' order by id) from public.profiles where id in ('${adminA}','${teacherA}','${teacherOther}');`).split('|').filter(Boolean);

// ---- The synthetic rows ----------------------------------------------------------------------------------------------
type RoomKey = 'sy1' | 'sy2' | 'sy3' | 'pk1' | 'pk2' | 'ek1';
type ClassKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g';
type Meeting = { key: string; day: number; cls: ClassKey; teacher: string; room: RoomKey | null; from: string; to: string; cancelled?: boolean; group?: string; share?: boolean };
/** Days 0-6 are Sunday-Saturday of the fixture week. */
const plan: Meeting[] = [
  // Monday, a normal day: a cancelled class first (it is also the Month board's first block), two branches and Online.
  { key: 'K1', day: 1, cls: 'a', teacher: teacherA, room: 'sy1', from: '08:00', to: '08:45', cancelled: true },
  { key: 'm1', day: 1, cls: 'a', teacher: teacherA, room: 'sy1', from: '09:00', to: '10:30' },
  { key: 'm2', day: 1, cls: 'b', teacher: teacherOther, room: 'pk1', from: '09:30', to: '11:00' },
  { key: 'On1', day: 1, cls: 'd', teacher: teacherA, room: null, from: '13:00', to: '14:00' },
  // Wednesday, a crowded day: five meetings side by side (WEEK_CROWDED_COLUMNS is 4). C1 and C2 are one mixed group of
  // Demo Teacher A (pay the highest once; C2 nested inside C1); C2 asks to share its room; C5 is cancelled; C6 is moved
  // into C1's room in the browser's copy only (a room clash the database would refuse).
  { key: 'C1', day: 3, cls: 'a', teacher: teacherA, room: 'sy1', from: '10:00', to: '12:00', group: 'C1' },
  { key: 'C2', day: 3, cls: 'f', teacher: teacherA, room: 'sy2', from: '10:00', to: '11:30', group: 'C1', share: true },
  { key: 'C3', day: 3, cls: 'b', teacher: teacherOther, room: 'pk1', from: '10:00', to: '11:00' },
  { key: 'C4', day: 3, cls: 'c', teacher: adminA, room: 'ek1', from: '10:30', to: '11:30' },
  { key: 'C5', day: 3, cls: 'e', teacher: teacherOther, room: 'sy3', from: '10:00', to: '11:00', cancelled: true },
  { key: 'C6', day: 3, cls: 'g', teacher: teacherOther, room: 'sy3', from: '11:00', to: '12:00' },
  // Thursday and Friday: Demo Teacher A's class f, the partners of the booking preview (nested Thursday, crossing Friday)
  // and the second meeting of the range edit.
  { key: 'F2', day: 4, cls: 'f', teacher: teacherA, room: 'sy2', from: '10:00', to: '11:00' },
  { key: 'X5', day: 5, cls: 'f', teacher: teacherA, room: 'sy2', from: '10:00', to: '11:00' },
];
/** Meetings of the classes the demo's children belong to (a-d): what the parent and the learner may see. */
const familyKeys = plan.filter(m => ['a', 'b', 'c', 'd'].includes(m.cls)).map(m => m.key);
const crowdedKeys = plan.filter(m => m.day === 3).map(m => m.key);
const ownKeys = plan.filter(m => m.teacher === teacherA).map(m => m.key);

function candidateFixture(info: TestInfo, locale: Locale, options: { currentMonth?: boolean } = {}) {
  const slot = slotOf(info, locale), n = slot + 1, suffix = 960 + slot;
  // The week holding the 8th of the month 6-11 months ahead: wholly inside that month, and one "Next week" after the
  // week of the 1st (where the parent's and learner's Week view opens after choosing that month).
  const [year, month] = bangkokDay(0).split('-').map(Number);
  const monthsAhead = 6 + slot;
  const eighth = Date.UTC(year, month - 1 + monthsAhead, 8);
  const sunday = eighth - new Date(eighth).getUTCDay() * DAY;
  const days = Array.from({ length: 7 }, (_, i) => new Date(sunday + i * DAY).toISOString().slice(0, 10));
  const fixtureMonth = days[0].slice(0, 7);
  const today = bangkokDay(0);
  const room = (i: number, label: string, branch: string) => ({ id: fixtureId(`cad0a00${i}`, suffix), name: `Review Cand ${label} ${n}`, branch });
  const rooms: Record<RoomKey, ReturnType<typeof room>> = {
    sy1: room(1, 'SY-1', 'Samyan'), sy2: room(2, 'SY-2', 'Samyan'), sy3: room(3, 'SY-3', 'Samyan'),
    pk1: room(4, 'PK-1', 'Pinklao'), pk2: room(5, 'PK-2', 'Pinklao'), ek1: room(6, 'EK-1', 'Eakamai'),
  };
  const cls = (i: number, x: ClassKey, teacher: string, branch: string, status: string, startsOn: string | null = null) =>
    ({ id: fixtureId(`cad0c00${i}`, suffix), code: `rvcd-${x}-${n}`, name: `Review Cand class ${x.toUpperCase()} ${n}`, teacher, branch, status, startsOn });
  const classes: Record<ClassKey, ReturnType<typeof cls>> = {
    a: cls(1, 'a', teacherA, 'Samyan', 'active'), b: cls(2, 'b', teacherOther, 'Pinklao', 'active'),
    c: cls(3, 'c', adminA, 'Eakamai', 'paused'), d: cls(4, 'd', teacherA, 'Online', 'active'),
    e: cls(5, 'e', teacherOther, 'Pinklao', 'archived'), f: cls(6, 'f', teacherA, 'Samyan', 'active'),
    // g starts in the fixture month, so the register lists it as Preplanned.
    g: cls(7, 'g', teacherA, 'Samyan', 'active', days[0]),
  };
  const ids = Object.fromEntries(plan.map((m, i) => [m.key, fixtureId(`cad05${String(i + 1).padStart(3, '0')}`, suffix)])) as Record<string, string>;
  const id = (key: string) => ids[key];
  const meeting = (key: string) => plan.find(m => m.key === key)!;
  const code = (key: string) => classes[meeting(key).cls].code;
  // Today's two meetings (picker tests only): one already started, so it is still to report; one cancelled.
  const current = { T0: fixtureId('cad06001', suffix), T1: fixtureId('cad06002', suffix) };
  const reason = `Synthetic review ${n}: room maintenance`;
  const at = (day: number, hhmm: string) => `${days[day]}T${hhmm}:00+07:00`;
  const quoted = (values: string[]) => values.map(value => `'${value}'`).join(',');
  const sessionIds = quoted([...Object.values(ids), ...Object.values(current)]), classIds = quoted(Object.values(classes).map(c => c.id)), roomIds = quoted(Object.values(rooms).map(r => r.id));
  const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where id in (${sessionIds}) or class_id in (${classIds}));
    delete from public.session_booking_batches where org_id='${demoOrg}' and (payload->>'class') in (${classIds});
    delete from public.class_members where class_id in (${classIds});
    delete from public.sessions where id in (${sessionIds}) or class_id in (${classIds});
    delete from public.classes where id in (${classIds});
    delete from public.rooms where id in (${roomIds});`);
  const value = (m: Meeting) => `('${id(m.key)}','${demoOrg}','${classes[m.cls].id}','${m.teacher}',${m.room ? `'${rooms[m.room].id}'` : 'null'},'${at(m.day, m.from)}','${at(m.day, m.to)}',`
    + `'${m.cancelled ? 'cancelled' : 'scheduled'}',${m.cancelled ? `'${reason}'` : 'null'},${m.group ? `'${id(m.group)}'` : 'null'},${m.group ? `'highest'` : 'null'},${m.share === true})`;
  const create = () => runLocalSql(`select set_config('request.jwt.claim.sub','${adminA}',true);
    insert into public.rooms(id,org_id,name,branch,capacity,active,allow_shared) values
    ${Object.values(rooms).map(r => `('${r.id}','${demoOrg}','${r.name}','${r.branch}',12,true,false)`).join(',\n')};
    insert into public.classes(id,org_id,name,code,teacher_id,branch,status,starts_on) values
    ${Object.values(classes).map(c => `('${c.id}','${demoOrg}','${c.name}','${c.code}','${c.teacher}','${c.branch}','${c.status}',${c.startsOn ? `'${c.startsOn}'` : 'null'})`).join(',\n')};
    insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at,status,cancel_reason,mixed_group_id,mixed_pay_mode,room_share_requested) values
    ${plan.map(value).join(',\n')};
    insert into public.class_members(org_id,class_id,student_id) values
    ${(['a', 'b', 'c', 'd'] as const).flatMap(x => children.map(child => `('${demoOrg}','${classes[x].id}','${child}')`)).join(',')};
    ${options.currentMonth ? `insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at,status,cancel_reason) values
    ('${current.T0}','${demoOrg}','${classes.a.id}','${teacherA}','${rooms.sy1.id}','${today}T00:00:00+07:00','${today}T00:45:00+07:00','scheduled',null),
    ('${current.T1}','${demoOrg}','${classes.a.id}','${teacherA}','${rooms.sy1.id}','${today}T01:00:00+07:00','${today}T01:45:00+07:00','cancelled','${reason}');` : ''}`);
  /** Browser-copy-only clash: C6 (Demo Teacher Other, class g, which Demo Teacher A teaches) moved into C1's room. */
  const patches: Record<string, Record<string, unknown>> = { [id('C6')]: { room_id: rooms.sy1.id, room_shared: false } };
  const patchNote = `The database refuses private-room overlaps (sessions_room_free), so for this picture only the browser's copy of the calendar read moves ${named(days[3])} 11:00–12:00 ${classes.g.code} (Demo Teacher Other) from ${rooms.sy3.name} into ${rooms.sy1.name}, beside ${classes.a.code} 10:00–12:00. Nothing is written.`;
  const rowsNote = `Temporary rows: 6 rooms "Review Cand … ${n}" (Samyan SY-1, SY-2, SY-3; Pinklao PK-1, PK-2; Eakamai EK-1), 7 classes ${Object.values(classes).map(c => c.code).join(', ')} (${classes.c.code} paused, ${classes.e.code} archived, ${classes.d.code} Online without a room, ${classes.g.code} starting ${days[0]}) and 12 meetings in the week of ${named(days[0])}: Monday ${classes.a.code} 08:00–08:45 cancelled, Wednesday 6 meetings at once (${classes.a.code} 10:00–12:00 and ${classes.f.code} 10:00–11:30 one mixed group, pay the highest once; ${classes.e.code} 10:00–11:00 cancelled), removed after the test.`;
  return { slot, n, days, fixtureMonth, monthsAhead, today, rooms, classes, id, meeting, code, current, reason, cleanup, create, patches, patchNote, rowsNote };
}
type Fixture = ReturnType<typeof candidateFixture>;
const sessionPrefix = 'cad05';

/** Apply the browser-copy-only patches to every calendar read; remember which meeting ids the read returned. */
async function patchCalendarRead(page: Page, patches: Record<string, Record<string, unknown>>, seen: Set<string>) {
  await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
    const response = await route.fetch();
    const rows: unknown = await response.json();
    await route.fulfill({ response, json: Array.isArray(rows) ? rows.map(row => {
      if (!row || typeof row !== 'object' || typeof (row as { id?: unknown }).id !== 'string') return row;
      const id = (row as { id: string }).id;
      seen.add(id);
      return patches[id] ? { ...row, ...patches[id] } : row;
    }) : rows });
  });
}

/** Staff calendar helpers for one test. */
function calendarPage(page: Page, t: Copy, f: Fixture) {
  const wide = () => (page.viewportSize()?.width ?? 0) >= 768;
  const viewButton = (name: string) => page.locator('.calendar-view-options').getByRole('button', { name, exact: true });
  const weekDate = page.locator('.week-filters input[type=date]');
  const block = (key: string) => page.locator(`.week-calendar:not([data-day-only]) .week-block[data-session-id="${f.id(key)}"]`);
  const fixtureBlocks = page.locator(`.week-calendar:not([data-day-only]) .week-block[data-session-id^="${sessionPrefix}"]`);
  const heading = (day: number) => page.locator('.week-grid-head .week-day-heading').nth(day);
  const column = (day: number) => page.locator('.week-calendar:not([data-day-only]) .week-grid-body .week-day-column').nth(day);
  const strip = page.locator('.week-day-strip .week-day-shortcut');
  const list = page.locator('.week-day-list');
  const listHeader = list.locator('> header');
  /** A readable list row, found by its class code and exact time range. */
  const row = (key: string) => list.locator('.week-list-meeting').filter({ hasText: f.code(key) }).filter({ hasText: `${f.meeting(key).from}–${f.meeting(key).to}` });
  const chooseDate = async (date: string) => { await weekDate.fill(date); await expect(weekDate).toHaveValue(date); };
  const openWeek = async (base: '/admin' | '/teach', date: string, blocks: number) => {
    await page.goto(`${base}/calendar`);
    await viewButton(t.week.week).click();
    await expect(viewButton(t.week.week)).toHaveAttribute('aria-pressed', 'true');
    await chooseDate(date);
    await expect(fixtureBlocks).toHaveCount(blocks);
  };
  const agenda = page.locator('.dense-day-agenda');
  /** A Day list row, by class code and time range. */
  const dayRow = (key: string) => agenda.locator('.dense-day-session').filter({ hasText: f.code(key) }).filter({ hasText: `${f.meeting(key).from}–${f.meeting(key).to}` });
  return { wide, viewButton, weekDate, block, fixtureBlocks, heading, column, strip, list, listHeader, row, chooseDate, openWeek, agenda, dayRow };
}

for (const locale of ['en', 'th'] as const) {
  // ---- 01, 02, 04, 05: admin Week, Day and Month ------------------------------------------------------------------
  test(`${locale} admin Week, crowded day, Day lanes and Month board`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(300_000);
    const t = text(locale), f = candidateFixture(info, locale), d = f.days, w = calendarPage(page, t, f), seen = new Set<string>();
    const where = `admin → ${t.ops.tabs.calendar}`;
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.patches, seen);
      await w.openWeek('/admin', d[1], plan.length);
      const wide = w.wide();

      // 01 A normal week: the legend with its black cancelled swatch, a black cancelled block with its word, branch bands,
      // the cancelled count beside the day's meeting count.
      const legend = page.locator('.week-calendar .calendar-legend');
      await expect(legend.locator('li')).toHaveCount(6);
      await legendOnce(page, '01 Week');
      await swatchBlack(legend, '01 Week legend');
      await expect(w.block('m1').locator('.calendar-branch-label')).toHaveText(t.dense.branchNames['branch:samyan']);
      await expect(w.block('m2').locator('.calendar-branch-label')).toHaveText(t.dense.branchNames['branch:pinklao']);
      await expect(w.block('On1').locator('.calendar-branch-label')).toHaveText(t.dense.branchNames['branch:online']);
      await expect(w.block('K1').locator('.calendar-branch-label')).toHaveText(t.week.cancelled);
      await expect(w.block('K1').locator('.week-cancelled')).toHaveText(t.week.cancelled);
      await expect(w.row('K1').locator('.week-cancelled')).toHaveText(t.week.cancelled);
      const cancelledText = `${(1).toLocaleString(locale)} ${t.week.cancelled}`;
      await expect(w.listHeader.locator('.calendar-cancelled-count')).toHaveText(cancelledText);
      const mondayCount = wide ? w.heading(1).locator('.calendar-cancelled-count') : w.strip.nth(1).locator('.calendar-cancelled-count');
      await expect(mondayCount).toHaveText(cancelledText);
      const blockBlack = await isBlack(w.block('K1'), '01 cancelled Week block');
      await isBlack(w.row('K1'), '01 cancelled list row');
      await noHorizontalScroll(page, '01');
      if (wide) await revealInGrid([w.block('K1'), w.block('m1')]);
      const legendText = `${['samyan', 'pinklao', 'eakamai', 'online'].map(b => t.dense.branchNames[`branch:${b}`]).join(', ')}, ${t.week.other}, ${t.week.cancelled}`;
      await shot(page, info, locale, '01-normal-week', 'Admin Week: legend, branch bands and a black cancelled class',
        `Location: ${where} → "${t.week.week}" → "${t.week.date}" ${d[1]} (${named(d[1])}). Inspect: the legend "${t.week.colourLegend}", the Monday ${wide ? 'heading and column' : 'date in the strip and the day list'}. Expected: one legend on the page (counted) with six items, ${legendText}, the "${t.week.cancelled}" swatch black (measured); ${wide ? `the Monday heading says "${t.week.count(4)}" with "${cancelledText}"; ` : `Monday in the strip carries "${cancelledText}"; `}${f.classes.a.code} 08:00–08:45 is a black block with white text (measured ${blockBlack.bg} / ${blockBlack.ink}) whose band and line say "${t.week.cancelled}" with the crossed-circle icon; the other blocks carry a solid branch band naming ${t.dense.branchNames['branch:samyan']}, ${t.dense.branchNames['branch:pinklao']} and ${t.dense.branchNames['branch:online']}; the day list heading also says "${cancelledText}"; no sideways scrolling. ${evidence} ${f.rowsNote}`,
        wide ? [{ loc: legend, label: `the legend: ${legendText}` }, { loc: w.heading(1), label: `the Monday heading "${t.week.count(4)}" · "${cancelledText}"` },
          { loc: w.block('K1'), label: `${f.classes.a.code} 08:00–08:45, black, "${t.week.cancelled}"` }, { loc: w.block('m1'), label: `${f.classes.a.code} 09:00–10:30, ${t.dense.branchNames['branch:samyan']} band` },
          { loc: w.block('m2'), label: `${f.classes.b.code} 09:30–11:00, ${t.dense.branchNames['branch:pinklao']} band` }]
          : [{ loc: legend, label: `the legend: ${legendText}` }, { loc: w.strip.nth(1), label: `Monday in the strip with "${cancelledText}"` },
            { loc: w.row('K1'), label: `${f.classes.a.code} 08:00–08:45, black, "${t.week.cancelled}"` }, { loc: w.row('m1'), label: `${f.classes.a.code} 09:00–10:30` }]);

      // 02 The crowded Wednesday: rooms lanes only when chosen, lane labels, Rooms used, then back to the normal week.
      // On a phone the grid is replaced by the strip and the list (02b).
      const crowdedCount = crowdedKeys.length;
      if (wide) {
        await w.chooseDate(d[3]);
        const toggle = w.heading(3).locator('.week-rooms-toggle');
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(toggle).toHaveText(t.week.showRooms);
        expect.soft(await page.locator('.week-rooms-toggle').count(), 'only the crowded day offers rooms').toBe(1);
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(toggle).toHaveText(t.week.hideRooms);
        const lanes = w.heading(3).locator('.week-lane-label');
        await expect(lanes.first()).toBeVisible();
        const laneNames = await lanes.allTextContents();
        expect.soft(laneNames, 'one lane per booked room, Samyan first').toEqual([f.rooms.sy1.name, f.rooms.sy2.name, f.rooms.sy3.name, f.rooms.pk1.name, f.rooms.ek1.name]);
        await expect(page.locator('.week-use-title')).toHaveText(t.week.roomsUsed);
        await expect(page.locator('.week-day-column[data-crowded]')).toHaveCount(1);
        const useChip = page.locator('.week-use-chip').filter({ hasText: t.dense.branchNames['branch:samyan'] }).first();
        await expect(useChip).toBeVisible();
        const useText = (await useChip.textContent())?.trim() ?? '';
        await expect(page.locator('.week-scroll-tools .week-scroll-hint')).toBeVisible();
        await revealInGrid([w.block('C1')]);
        await noHorizontalScroll(page, '02');
        await shot(page, info, locale, '02-crowded-rooms', 'Admin Week: a crowded day opened into room lanes',
          `Location: same Week → "${t.week.date}" ${d[3]} (${named(d[3])}) → "${t.week.showRooms}" in the Wednesday heading. Inspect: the Wednesday heading, the lane labels, the "${t.week.roomsUsed}" column and the blocks. Expected: before the click the button said "${t.week.showRooms}" with aria-expanded="false" and only this day offered it (checked); after it, aria-expanded="true" and "${t.week.hideRooms}"; the hint "${t.week.scrollHint}" with left/right buttons sits above the grid; Wednesday widens into one lane per booked room, labelled ${[f.rooms.sy1, f.rooms.sy2, f.rooms.sy3, f.rooms.pk1, f.rooms.ek1].map(r => r.name).join(', ')} (read from the page: ${laneNames.join(', ')}); the "${t.week.roomsUsed}" column shows per-hour chips such as "${useText}" (rooms needed / rooms the branch has); each meeting is a readable card in its room's lane; the page itself does not scroll sideways. ${evidence} ${f.patchNote}`,
          [{ loc: toggle, label: `"${t.week.hideRooms}" (aria-expanded true)` }, { loc: lanes.first(), label: `the first lane label "${laneNames[0] ?? ''}"` },
            { loc: page.locator('.week-use-title'), label: `"${t.week.roomsUsed}"` }, { loc: useChip, label: `the 10:00 chip "${useText}"` },
            { loc: w.block('C1'), label: `${f.classes.a.code} 10:00–12:00 in ${f.rooms.sy1.name}` }]);

        await page.locator('.week-scroll-tools .week-rooms-toggle').click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('.week-lane-label')).toHaveCount(0);
        await expect(page.locator('.week-use-lane')).toHaveCount(0);
        await expect(page.locator('.week-day-column[data-crowded]')).toHaveCount(0);
        await isBlack(w.block('C5'), '02c squeezed cancelled block');
        await revealInGrid([w.block('C1')]);
        await shot(page, info, locale, '02c-back-to-week', 'Admin Week: back to the normal week',
          `Location: same Week → "${t.week.hideRooms}" above the grid. Inspect: the Wednesday heading and column. Expected: the lanes and the "${t.week.roomsUsed}" column are gone (counted 0); the heading button reads "${t.week.showRooms}" again with aria-expanded="false"; the six Wednesday meetings are back side by side in the squeezed day, ${f.classes.e.code} still black. ${evidence} ${f.patchNote}`,
          [{ loc: toggle, label: `"${t.week.showRooms}" (aria-expanded false)` }, { loc: w.block('C1'), label: `${f.classes.a.code} 10:00–12:00` }, { loc: w.block('C5'), label: `${f.classes.e.code} 10:00–11:00, cancelled` }]);
      } else {
        await w.strip.nth(3).click();
        await expect(w.weekDate).toHaveValue(d[3]);
        await expect(page.locator('.week-time-grid')).toBeHidden();
        expect.soft(await page.locator('.week-rooms-toggle:visible').count(), 'no rooms toggle on a phone').toBe(0);
        await expect(w.list.locator('.week-list-meeting').filter({ hasText: 'rvcd-' })).toHaveCount(crowdedCount);
        await isBlack(w.row('C5'), '02b cancelled list row');
        await noHorizontalScroll(page, '02b');
        await shot(page, info, locale, '02b-crowded-phone', 'Phone Week: a crowded day as the strip and the list',
          `Location: admin (phone) → ${t.ops.tabs.calendar} → "${t.week.week}" → tap Wednesday ${d[3]} in "${t.week.dayOverview}". Inspect: the strip and the day list. Expected: no timetable grid and no "${t.week.showRooms}" button below 768 px (checked); the strip shows each day's count; the list "${t.week.list}" shows all ${crowdedCount} Wednesday meetings as readable rows, ${f.classes.e.code} 10:00–11:00 black with "${t.week.cancelled}"; no sideways scrolling. ${evidence} ${f.patchNote}`,
          [{ loc: page.locator('.week-day-strip'), label: 'the seven-day strip' }, { loc: w.listHeader, label: `"${t.week.list}" for Wednesday` },
            { loc: w.row('C1'), label: `${f.classes.a.code} 10:00–12:00` }, { loc: w.row('C5'), label: `${f.classes.e.code} 10:00–11:00, black` }]);
      }

      // 04 Day: the list with a black cancelled row and one legend; then the Rooms and Teachers lanes.
      await w.viewButton(t.week.day).click();
      await expect(page.locator('.calendar-day-controls input[type=date]')).toHaveValue(d[3]);
      const agenda = w.agenda;
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcd-' })).toHaveCount(crowdedCount);
      const cancelledRow = w.dayRow('C5');
      const rowBlack = await isBlack(cancelledRow, '04 Day list row');
      await legendOnce(page, '04 Day list');
      await swatchBlack(agenda.locator('.calendar-legend'), '04 Day legend');
      expect.soft(await page.locator('[data-day-only] .week-use-lane').count(), 'admin Day keeps "Rooms used" beside the crowded day').toBeGreaterThan(0);
      await expect.soft(agenda.locator('.day-conflict-total'), 'Day counts the visible meetings with a conflict').toHaveText(t.lanes.conflicts(2));
      await noHorizontalScroll(page, '04');
      await shot(page, info, locale, '04-day-list', 'Admin Day: the list, one legend, a black cancelled row',
        `Location: same page → "${t.week.day}" (${d[3]}). Inspect: the Day header, the legend and the list. Expected: "${t.week.day}" is pressed and the date is ${d[3]}; one legend on the page (counted); the list holds the ${crowdedCount} Wednesday meetings, ${f.classes.e.code} 10:00–11:00 black with white text (measured ${rowBlack.bg} / ${rowBlack.ink}) and "${t.dense.cancelled}"; the line "${t.lanes.conflicts(2)}" counts ${f.classes.a.code} and ${f.classes.g.code}; above the list, Day's timetable keeps the room lanes with "${t.week.roomsUsed}". ${evidence} ${f.patchNote}`,
        [{ loc: page.locator('.calendar-day-controls'), label: `"${t.week.date}" ${d[3]}` }, { loc: agenda.locator('.dense-day-total'), label: 'the day total with its cancelled count' },
          { loc: agenda.locator('.calendar-legend'), label: 'the one legend' }, { loc: cancelledRow, label: `${f.classes.e.code} 10:00–11:00, black` }]);

      const switchView = (name: string) => agenda.locator('.day-view-switch').getByRole('button', { name, exact: true });
      await switchView(t.lanes.rooms).click();
      await expect(switchView(t.lanes.rooms)).toHaveAttribute('aria-pressed', 'true');
      await agenda.locator('.dense-day-controls select').first().selectOption('branch:samyan');
      const laneCard = agenda.locator(`.day-lane-card[data-session-id="${f.id('C5')}"]`);
      await expect(laneCard).toBeVisible();
      await expect(laneCard.locator('.day-lane-status')).toHaveText(t.lanes.cancelled);
      const laneBlack = await isBlack(laneCard, '04b Rooms lane card');
      await legendOnce(page, '04b Rooms lanes');
      await laneCard.scrollIntoViewIfNeeded();
      await noHorizontalScroll(page, '04b');
      await shot(page, info, locale, '04b-day-rooms', 'Admin Day: Rooms lanes with a black cancelled card',
        `Location: same Day → "${t.lanes.rooms}" → "${t.dense.branch}" ${t.dense.branchNames['branch:samyan']}. Inspect: the ${f.rooms.sy3.name} lane. Expected: "${t.lanes.rooms}" is pressed; ${f.classes.e.code} 10:00–11:00 is a black card with white text (measured ${laneBlack.bg} / ${laneBlack.ink}) saying "${t.lanes.cancelled}"; still one legend on the page (counted). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.rooms}" pressed` }, { loc: laneCard, label: `${f.classes.e.code} 10:00–11:00, black, "${t.lanes.cancelled}"` }]);

      await switchView(t.lanes.teachers).click();
      await expect(switchView(t.lanes.teachers)).toHaveAttribute('aria-pressed', 'true');
      await expect(laneCard).toBeVisible();
      await isBlack(laneCard, '04c Teachers lane card');
      await legendOnce(page, '04c Teachers lanes');
      await laneCard.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '04c-day-teachers', 'Admin Day: Teachers lanes with a black cancelled card',
        `Location: same Day → "${t.lanes.teachers}" (${t.dense.branchNames['branch:samyan']} still chosen). Inspect: Demo Teacher Other's lane. Expected: "${t.lanes.teachers}" is pressed; ${f.classes.e.code} 10:00–11:00 stays a black card with "${t.lanes.cancelled}"; one legend on the page (counted). ${evidence}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.teachers}" pressed` }, { loc: laneCard, label: `${f.classes.e.code} 10:00–11:00, black` }]);
      await switchView(t.lanes.list).click();
      const clear = agenda.getByRole('button', { name: t.dense.clearFilters, exact: true });
      if (await clear.isVisible()) await clear.click();

      // 05 Month board: three blocks per day plus "View all", a black cancelled block, the per-day conflict mark.
      await w.viewButton(t.week.month).click();
      const board = page.locator('.session-calendar[data-month-board]');
      await board.locator('.calendar-month-control input').fill(f.fixtureMonth);
      const cell = (date: string) => board.locator('.calendar-day').filter({ has: page.locator(`time[datetime="${date}"]`) });
      const monday = cell(d[1]), wednesday = cell(d[3]);
      await expect(wednesday.locator('.calendar-session')).toHaveCount(3);
      await expect(wednesday.locator('.calendar-more')).toContainText(t.cal.viewAll);
      await expect(wednesday.locator('.calendar-more')).toContainText(String(crowdedCount));
      await expect(monday.locator('.calendar-session')).toHaveCount(3);
      await expect(monday.locator('.calendar-more')).toContainText('4');
      const monthCancelled = monday.locator('.calendar-session[data-cancelled="true"]');
      await expect(monthCancelled).toHaveCount(1);
      const monthBlack = await isBlack(monthCancelled, '05 Month block');
      const conflictMark = wednesday.locator('.calendar-day-conflicts');
      await expect.soft(conflictMark, 'the per-day conflict mark on the crowded day').toHaveText((2).toLocaleString(locale));
      await legendOnce(page, '05 Month');
      await noHorizontalScroll(page, '05');
      const phone = info.project.name === 'phone';
      await shot(page, info, locale, '05-month-board', 'Admin Month: the board with "View all" and a black cancelled block',
        `Location: same page → "${t.week.month}" → month ${f.fixtureMonth}. Inspect: ${phone ? 'the Monday cell (the board scrolls inside its own box on a phone, step 05b)' : 'the Monday and Wednesday cells'}. Expected: one legend (counted); each day shows at most three blocks, then "${t.cal.viewAll} … ${t.cal.sessionCount}" (Monday 4, Wednesday ${crowdedCount}); Monday's first block ${f.classes.a.code} 08:00 is black with white text (measured ${monthBlack.bg} / ${monthBlack.ink}) and "${t.week.cancelled}"; ${phone ? '' : `Wednesday's date shows the conflict mark with 2; `}the page does not scroll sideways (checked). ${evidence} ${f.patchNote}`,
        phone ? [{ loc: board.locator('.calendar-heading'), label: 'the month heading' }, { loc: monthCancelled, label: `${f.classes.a.code} 08:00, black` }, { loc: monday.locator('.calendar-more'), label: `"${t.cal.viewAll}" 4` }]
          : [{ loc: board.locator('.calendar-heading'), label: 'the month heading' }, { loc: monthCancelled, label: `${f.classes.a.code} 08:00, black` },
            { loc: wednesday.locator('.calendar-date'), label: 'Wednesday with the conflict mark' }, { loc: wednesday.locator('.calendar-more'), label: `"${t.cal.viewAll}" ${crowdedCount}` }]);

      if (phone) {
        const viewport = board.locator('.calendar-grid-viewport');
        const sizes = await viewport.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }));
        expect.soft(sizes.scroll, 'the Month board is wider than its box on a phone').toBeGreaterThan(sizes.client);
        await wednesday.evaluate(el => { const box = el.closest<HTMLElement>('.calendar-grid-viewport')!; box.scrollLeft += el.getBoundingClientRect().left - box.getBoundingClientRect().left - 8; });
        const scrolled = await viewport.evaluate(el => el.scrollLeft);
        expect.soft(scrolled, 'the board scrolled inside its own box').toBeGreaterThan(0);
        await noHorizontalScroll(page, '05b');
        await shot(page, info, locale, '05b-month-phone-scroll', 'Phone Month: the board scrolls inside its box',
          `Location: same Month board on the phone, scrolled sideways inside the board. Inspect: the Wednesday cell and the page edges. Expected: the board (${sizes.scroll} px wide in a ${sizes.client} px box, measured) moved ${Math.round(scrolled)} px inside its own box; the page itself does not scroll sideways (checked); Wednesday shows three blocks, "${t.cal.viewAll} ${crowdedCount} ${t.cal.sessionCount}" and the conflict mark. ${evidence} ${f.patchNote}`,
          [{ loc: wednesday.locator('.calendar-date'), label: 'Wednesday with the conflict mark' }, { loc: wednesday.locator('.calendar-more'), label: `"${t.cal.viewAll}" ${crowdedCount}` }]);
      }
    } finally { f.cleanup(); }
  });

  // ---- 03: teacher Week and Day on the same crowded day ------------------------------------------------------------
  test(`${locale} teacher Week and Day on the crowded day`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(240_000);
    const t = text(locale), f = candidateFixture(info, locale), d = f.days, w = calendarPage(page, t, f), seen = new Set<string>();
    f.cleanup();
    try {
      f.create();
      const names = staffDisplayNames();
      const teacherName = readLocalSql(`select display_name from public.profiles where id='${teacherA}';`);
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await patchCalendarRead(page, f.patches, seen);
      await w.openWeek('/teach', d[3], ownKeys.length);
      const wide = w.wide();
      for (const key of ownKeys) await expect(w.block(key)).toHaveCount(1);
      for (const key of plan.map(m => m.key).filter(key => !ownKeys.includes(key))) await expect(w.block(key)).toHaveCount(0);
      expect.soft(seen.has(f.id('C6')), 'the RLS-scoped read returned C6 (a class Demo Teacher A teaches) as clash context').toBe(true);
      const labels = await w.fixtureBlocks.evaluateAll(els => els.map(el => el.getAttribute('aria-label') ?? ''));
      expect.soft(labels.filter(label => !label.includes(teacherName)), `every drawn meeting is ${teacherName}'s`).toEqual([]);
      expect.soft(await page.locator('.week-use-lane').count(), 'no "Rooms used" for a teacher').toBe(0);
      expect.soft(await page.locator('.week-rooms-toggle').count(), 'the teacher\'s own day is not crowded').toBe(0);
      // Clash count = visible flagged meetings, in the heading or strip and in the list.
      const listFlagged = await w.list.locator('.week-list-meeting').filter({ has: page.locator('.week-warning') }).count();
      await expect(w.list.locator('> p.week-warning')).toHaveText(t.week.conflicts(listFlagged));
      expect.soft(listFlagged, 'one visible meeting with a conflict (C1 and the moved C6)').toBe(1);
      await expect(w.row('C1').locator('.week-warning')).toHaveText(t.week.roomConflict);
      let headingCount = '';
      if (wide) {
        const flaggedBlocks = await w.column(3).locator('.week-block[data-warning="true"]').count();
        headingCount = (await w.heading(3).locator('small.week-warning').textContent()) ?? '';
        expect.soft(headingCount, 'the heading count equals the flagged blocks').toBe(t.week.conflicts(flaggedBlocks));
        await revealInGrid([w.block('C1')]);
      } else await expect(w.strip.nth(3).locator('.week-warning')).toHaveText((listFlagged).toLocaleString(locale));
      await noHorizontalScroll(page, '03');
      await shot(page, info, locale, '03-teacher-week', 'Teacher Week: own meetings, clash count equals flagged blocks',
        `Location: teacher demo.teacher.a@example.test → ${t.ops.tabs.calendar} → "${t.week.week}" → "${t.week.date}" ${d[3]} (${named(d[3])}). Inspect: the Wednesday ${wide ? 'heading and blocks' : 'date in the strip'} and the list. Expected: only ${teacherName}'s ${ownKeys.length} meetings of the week are drawn (checked by id and spoken name); no "${t.week.showRooms}" button and no "${t.week.roomsUsed}" column for a teacher (counted 0); ${f.classes.a.code} 10:00–12:00 says "${t.week.roomConflict}" and the ${wide ? 'heading' : 'strip'} and list say "${t.week.conflicts(1)}", the same number as the flagged blocks (counted${headingCount ? `: "${headingCount}"` : ''}); the clashing ${f.classes.g.code} meeting is read as context but not drawn; ${f.classes.f.code} 10:00–11:30 is in the same mixed group, so it is not a teacher clash. ${evidence} ${f.patchNote}`,
        [...(wide ? [{ loc: w.heading(3), label: `Wednesday "${t.week.conflicts(1)}"` }, { loc: w.block('C1'), label: `${f.classes.a.code} 10:00–12:00, flagged` }, { loc: w.block('C2'), label: `${f.classes.f.code} 10:00–11:30, mixed` }]
          : [{ loc: w.strip.nth(3), label: 'Wednesday in the strip with the warning' }]),
          { loc: w.list.locator('> p.week-warning'), label: `"${t.week.conflicts(1)}"` }, { loc: w.row('C1'), label: `${f.classes.a.code} "${t.week.roomConflict}"` }]);

      await w.viewButton(t.week.day).click();
      await expect(page.locator('.calendar-day-controls input[type=date]')).toHaveValue(d[3]);
      const agenda = w.agenda;
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcd-' })).toHaveCount(ownKeys.filter(key => f.meeting(key).day === 3).length);
      expect.soft(await page.locator('.week-use-lane').count(), 'no "Rooms used" in the teacher\'s Day').toBe(0);
      const dayFlagged = await agenda.locator('.dense-day-session').filter({ has: page.locator('.day-conflict') }).count();
      await expect(agenda.locator('.day-conflict-total')).toHaveText(t.lanes.conflicts(dayFlagged));
      expect.soft(dayFlagged, 'one visible meeting with a conflict in Day').toBe(1);
      const canvasFlagged = await page.locator('[data-day-only] .week-block[data-warning="true"]').count();
      expect.soft(canvasFlagged, 'Day\'s timetable flags the same number of blocks').toBe(dayFlagged);
      await noHorizontalScroll(page, '03b');
      await shot(page, info, locale, '03b-teacher-day', 'Teacher Day: the same day, the same count',
        `Location: same page → "${t.week.day}" (${d[3]}). Inspect: the conflict line and the list. Expected: only the teacher's two Wednesday meetings; no "${t.week.roomsUsed}" column (counted 0); "${t.lanes.conflicts(1)}" equals the rows flagged "${t.lanes.roomConflict}" (${dayFlagged}) and the flagged timetable blocks (${canvasFlagged}). ${evidence} ${f.patchNote}`,
        [{ loc: page.locator('.calendar-day-controls'), label: `"${t.week.date}" ${d[3]}` }, { loc: agenda.locator('.day-conflict-total'), label: `"${t.lanes.conflicts(1)}"` },
          { loc: w.dayRow('C1'), label: `${f.classes.a.code} 10:00–12:00 "${t.lanes.roomConflict}"` }, { loc: w.dayRow('C2'), label: `${f.classes.f.code} 10:00–11:30` }]);
      expect.soft(names.length, 'three staff display names read').toBe(3);
    } finally { f.cleanup(); }
  });

  // ---- 06, 06b: teacher pickers (Logs "Select days" and the urgent-class date picker) --------------------------------
  test(`${locale} teacher Logs picker and urgent-class picker`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(180_000);
    const t = text(locale), f = candidateFixture(info, locale, { currentMonth: true }), today = f.today;
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto('/teach/logs');
      const days = page.locator('section.report-days');
      const picker = days.locator('.session-calendar');
      await expect(picker).toBeVisible();
      await legendOnce(days, '06 Select days');
      await expect(days.locator('.calendar-legend li')).toHaveCount(6);
      await swatchBlack(days.locator('.calendar-legend'), '06 Select days legend');
      const todayCell = picker.locator('.calendar-day').filter({ has: page.locator(`time[datetime="${today}"]`) });
      const samyanChip = todayCell.locator('.calendar-day-summary > [data-branch="samyan"]:not([data-cancelled="true"])');
      await expect(samyanChip).toBeVisible();
      // "Select days" lists only meetings still to report (reportableSessions: scheduled and already started), so a
      // cancelled meeting cannot appear in this picker; the black chip is measured in the urgent picker below.
      const logsCancelled = await picker.locator('.calendar-day-summary > [data-cancelled="true"]').count();
      await noHorizontalScroll(page, '06');
      await shot(page, info, locale, '06-logs-picker', 'Teacher Logs: "Select days" with branch chips and the legend',
        `Location: teacher → ${t.ops.tabs.logs} → "${t.rep.selectDays}". Inspect: the legend and today's date ${today}. Expected: one legend in this section (counted) with six items, its "${t.week.cancelled}" swatch black (measured); today's date carries a ${t.dense.branchNames['branch:samyan']} chip "1" for ${f.classes.a.code} 00:00–00:45 (a meeting still to report). This picker lists only meetings still to report, so cancelled meetings are never in it (cancelled chips here: ${logsCancelled}); the black cancelled chip is shown in the urgent-class picker, step 06b. ${evidence} Temporary rows today: ${f.classes.a.code} 00:00–00:45 scheduled and 01:00–01:45 cancelled, removed after the test.`,
        [{ loc: days.locator(':scope > h2'), label:`"${t.rep.selectDays}"` }, { loc: days.locator('.calendar-legend'), label: 'the legend with the black cancelled swatch' }, { loc: samyanChip, label: `today's ${t.dense.branchNames['branch:samyan']} chip` }]);

      await page.goto('/teach/logs?extra=today');
      const dialog = page.locator('dialog[open]');
      await expect(dialog.locator('#report-custom-class')).toBeVisible();
      await dialog.locator('#report-custom-class').selectOption(f.classes.a.id);
      await dialog.locator('.report-date-picker > summary').click();
      const urgent = dialog.locator('.report-date-picker .session-calendar');
      await expect(urgent).toBeVisible();
      await legendOnce(dialog, '06b urgent picker');
      const urgentToday = urgent.locator('.calendar-day').filter({ has: page.locator(`time[datetime="${today}"]`) });
      const cancelledChip = urgentToday.locator('.calendar-day-summary > [data-cancelled="true"]');
      await expect(cancelledChip).toBeVisible();
      const chipBlack = await isBlack(cancelledChip, '06b cancelled chip');
      const todayButton = urgentToday.locator('.calendar-date');
      await expect(todayButton).toBeEnabled();
      const disabled = await urgent.locator('.calendar-date[disabled]').count();
      expect.soft(disabled, 'other dates of the month are disabled (an extra meeting is for today only)').toBeGreaterThan(0);
      await todayButton.focus();
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => { const el = document.activeElement as HTMLElement | null; return { id: el?.id ?? '', date: !!el?.matches('.calendar-date'), disabled: !!el?.matches(':disabled') }; });
      expect.soft(focus.date, 'Tab from today skips every disabled date').toBe(false);
      expect.soft(focus.id, 'Tab from today lands on the start time').toBe('report-custom-time');
      await shot(page, info, locale, '06b-urgent-picker', 'Teacher: the urgent-class picker skips disabled dates',
        `Location: teacher → ${t.ops.tabs.logs} → "${t.rep.extraOpen}" (/teach/logs?extra=today) → "${t.rep.customClass}" ${f.classes.a.name} → "${t.rep.customDate}". Inspect: the small calendar, today ${today} and the focus. Expected: one legend in the dialog (counted); today carries a ${t.dense.branchNames['branch:samyan']} chip and a black "${t.week.cancelled}" chip with white text (measured ${chipBlack.bg} / ${chipBlack.ink}); every other date is disabled (${disabled} counted) because an extra meeting is for today only; Tab from today goes straight to "${t.rep.customTime}" (focus ${focus.id ? `#${focus.id}` : 'not on a date'}, checked), not to a disabled date. Nothing is created. ${evidence}`,
        [{ loc: urgent.locator('.calendar-heading'), label: 'the picker month' }, { loc: dialog.locator('.calendar-legend'), label: 'the legend' },
          { loc: cancelledChip, label: `today's black "${t.week.cancelled}" chip` }, { loc: dialog.locator('#report-custom-time'), label: `"${t.rep.customTime}" with the focus` }]);
    } finally { f.cleanup(); }
  });

  // ---- 06c, 07, 07b, 08, 08b, 08c: admin booking picker, mixed preview and the meeting edit dialogs ----------------
  test(`${locale} admin booking picker, mixed preview and meeting edits`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(300_000);
    const t = text(locale), f = candidateFixture(info, locale, { currentMonth: true }), d = f.days, w = calendarPage(page, t, f), today = f.today;
    const meetingsOfA = () => readLocalSql(`select count(*) from public.sessions where class_id='${f.classes.a.id}';`);
    f.cleanup();
    try {
      f.create();
      const before = meetingsOfA();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/calendar');
      const panel = page.locator('.irregular-booking');
      await panel.locator('summary').click();
      await panel.locator(':scope > label select').selectOption(f.classes.a.id);
      const def = (name: string) => panel.locator(`[data-booking-default="${name}"]`);
      await expect(def('time')).toBeEnabled();
      const picker = panel.locator('.irregular-booking-layout .session-calendar');
      await legendOnce(panel, '06c booking picker');
      const todayCell = picker.locator('.calendar-day').filter({ has: page.locator(`time[datetime="${today}"]`) });
      const cancelledChip = todayCell.locator('.calendar-day-summary > [data-cancelled="true"]');
      await expect(cancelledChip).toBeVisible();
      await isBlack(cancelledChip, '06c cancelled chip');
      const todayButton = todayCell.locator('.calendar-date');
      await expect(todayButton).toHaveAttribute('aria-pressed', 'false');
      await todayButton.click();
      await expect(todayButton).toHaveAttribute('aria-pressed', 'true');
      await expect(panel.locator('.irregular-meetings > li')).toHaveCount(1);
      await noHorizontalScroll(page, '06c');
      await shot(page, info, locale, '06c-irregular-picker', 'Admin: the booking multi-date picker',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.book.title}" → class ${f.classes.a.name} → today ${today}. Inspect: the small calendar and the selected list. Expected: one legend in the panel (counted); today carries a black "${t.week.cancelled}" chip (measured); choosing today marks it with a check and aria-pressed="true" and adds "${t.book.item(1)}" to "${t.book.selected(1)}"; choosing it again removes it (aria-pressed="false", checked after this picture). Nothing is booked. ${evidence}`,
        [{ loc: picker.locator('.calendar-heading'), label: 'the picker month' }, { loc: panel.locator('.calendar-legend'), label: 'the legend' },
          { loc: todayButton, label: 'today, pressed' }, { loc: panel.locator('.irregular-meetings > li').first(), label: `"${t.book.item(1)}"` }]);
      await todayButton.click();
      await expect.soft(todayButton, 'choosing the date again removes it').toHaveAttribute('aria-pressed', 'false');
      await expect(panel.locator('.irregular-meetings > li')).toHaveCount(0);

      // 07 A same-time (nested) pair with "pay the highest once" and a crossing pair: one clear issue for the crossing.
      await def('room').selectOption(f.rooms.sy1.id);
      await def('time').fill('10:00');
      await def('minutes').fill('45');
      await def('mixedPay').selectOption('highest');
      await picker.locator('.calendar-month-control input').fill(f.fixtureMonth);
      for (const day of [d[4], d[5]]) await picker.locator('.calendar-date').filter({ has: page.locator(`time[datetime="${day}"]`) }).click();
      const rows = panel.locator('.irregular-meetings > li');
      await expect(rows).toHaveCount(2);
      await rows.nth(1).locator('input[type=time]').fill('10:30');
      await rows.nth(1).locator('input[type=number]').fill('60');
      for (const n of [0, 1]) await expect(rows.nth(n).locator('select[name=meetingMixedPay]')).toHaveValue('highest');
      await panel.getByRole('button', { name: t.book.check, exact: true }).click();
      const feedback = panel.locator('.irregular-feedback');
      const issues = feedback.locator(':scope > ul > li');
      await expect(issues).toHaveCount(1);
      await expect(issues.first()).toContainText(t.book.item(2));
      await expect(issues.first()).toContainText(t.book.issues['mix-not-same-time']);
      const section = (n: number) => feedback.locator('section').filter({ has: page.locator('h3', { hasText: new RegExp(`^${escapeRe(t.book.item(n))}$`) }) });
      await expect(section(1)).toContainText(t.book.mixedSummary(1, t.book.mixedHighest));
      await expect(section(1).locator('li')).toContainText(f.classes.f.code);
      await expect(section(2)).toHaveCount(0);
      await expect(panel.getByRole('button', { name: t.book.book(2), exact: true })).toHaveCount(0);
      await shot(page, info, locale, '07-mixed-preview', 'Admin booking: same-time pair pays the highest; a crossing pair gets one clear issue',
        `Location: same panel → "${t.ops.room}" ${f.rooms.sy1.name}, "${t.book.time}" 10:00, 45 minutes, "${t.book.mixedTitle}" "${t.book.mixedOptions.highest}" → dates ${d[4]} and ${d[5]}; ${t.book.item(2)} changed to 10:30 for 60 minutes → "${t.book.check}". Inspect: the review below the dates. Expected: ${t.book.item(1)} (${named(d[4])} 10:00–10:45, wholly inside ${f.classes.f.code} 10:00–11:00) previews "${t.book.mixedSummary(1, t.book.mixedHighest)}" with the member list linking ${f.classes.f.code}; ${t.book.item(2)} (10:30–11:30 crossing ${f.classes.f.code} 10:00–11:00 on ${named(d[5])}) shows exactly one issue (counted): "${t.book.issues['mix-not-same-time']}"; with an issue there is no Book button (checked). Nothing is booked. ${evidence}`,
        [{ loc: issues.first(), label: `"${t.book.item(2)}: ${t.book.issues['mix-not-same-time']}"` }, { loc: section(1), label: `${t.book.item(1)}: "${t.book.mixedSummary(1, t.book.mixedHighest)}" and its member` }]);

      await panel.getByRole('button', { name: t.book.edit, exact: true }).click();
      await rows.nth(1).locator('select[name=meetingMixedPay]').selectOption('separate');
      await panel.getByRole('button', { name: t.book.check, exact: true }).click();
      await expect(feedback).toContainText(t.book.ready);
      await expect(issues).toHaveCount(0);
      await expect(section(1)).toContainText(t.book.mixedSummary(1, t.book.mixedHighest));
      await expect(section(2)).toContainText(t.book.mixedSummary(1, t.book.mixedSeparate));
      await expect(section(2).locator('li')).toContainText(f.classes.f.code);
      await shot(page, info, locale, '07b-mixed-separate', 'Admin booking: the crossing pair as "pay each separately"',
        `Location: same panel → "${t.book.edit}" → ${t.book.item(2)}: "${t.book.mixedOptions.separate}" → "${t.book.check}". Inspect: the review. Expected: "${t.book.ready}"; ${t.book.item(1)} still "${t.book.mixedSummary(1, t.book.mixedHighest)}"; ${t.book.item(2)} "${t.book.mixedSummary(1, t.book.mixedSeparate)}" with ${f.classes.f.code} listed; no issue (counted 0). The test stops here: nothing is booked (the class's meeting count is read back unchanged). ${evidence}`,
        [{ loc: feedback.locator('p').filter({ hasText: t.book.ready }), label: `"${t.book.ready}"` }, { loc: section(1), label: `${t.book.item(1)}: highest once` }, { loc: section(2), label: `${t.book.item(2)}: each separately` }]);
      expect(meetingsOfA(), 'no meeting was booked').toBe(before);

      // 08 The single edit of a grouped meeting: the real Before pay mode; a room change clears sharing.
      await page.goto('/admin/calendar');
      await w.viewButton(t.week.week).click();
      await w.chooseDate(d[3]);
      await expect(w.fixtureBlocks).toHaveCount(plan.length);
      await w.row('C2').click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.locator('.session-change-scope')).toBeVisible();
      const single = dialog.locator('section.session-edit').first();
      await expect(single.locator('input[name=shareRoom]')).toBeChecked();
      await expect(single.locator('select[name=mixedPay]')).toHaveValue('highest');
      await single.getByRole('button', { name: t.edit.check, exact: true }).click();
      const comparison = single.locator('.session-edit-comparison');
      await expect(comparison).toBeVisible();
      const compareRow = (label: string) => comparison.locator('tbody tr').filter({ has: page.locator('th', { hasText: label }) });
      await expect(compareRow(t.book.mixedTitle).locator('td').first()).toHaveText(t.book.mixedOptions.highest);
      await expect(compareRow(t.book.shareRoom).locator('td').first()).toHaveText(t.book.shareOn);
      await shot(page, info, locale, '08-edit-before', 'Edit a grouped meeting: the real Before pay mode',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.week.week}" ${d[3]} → ${f.classes.f.code} 10:00–11:30 → "${t.edit.title}" ("${t.range.single}") → "${t.edit.check}" without changes. Inspect: the table "${t.edit.reviewTitle}". Expected: the row "${t.book.mixedTitle}" says "${t.book.mixedOptions.highest}" under "${t.edit.before}" (the group's saved choice, not "${t.book.mixedOptions['']}"); "${t.book.shareRoom}" says "${t.book.shareOn}" under "${t.edit.before}". Nothing is saved. ${evidence}`,
        [{ loc: compareRow(t.book.shareRoom), label: `"${t.book.shareRoom}": "${t.book.shareOn}"` }, { loc: compareRow(t.book.mixedTitle), label: `"${t.book.mixedTitle}": "${t.book.mixedOptions.highest}"` }]);

      await single.getByRole('button', { name: t.edit.edit, exact: true }).click();
      await single.locator('select[name=room]').selectOption(f.rooms.sy3.id);
      await expect(single.locator('input[name=shareRoom]')).not.toBeChecked();
      await shot(page, info, locale, '08b-edit-room-share', 'Edit: changing the room clears room sharing',
        `Location: same dialog → "${t.edit.edit}" → "${t.ops.room}" ${f.rooms.sy3.name}. Inspect: the room and "${t.book.shareRoom}". Expected: after the room change the "${t.book.shareRoom}" box is cleared (checked): sharing approved for ${f.rooms.sy2.name} does not carry over to another room. Nothing is saved. ${evidence}`,
        [{ loc: single.locator('select[name=room]'), label: `"${t.ops.room}" ${f.rooms.sy3.name}` }, { loc: single.locator('.session-edit-options label.ops-check'), label: `"${t.book.shareRoom}" cleared` }]);
      await single.getByRole('button', { name: t.edit.reset, exact: true }).click();
      await expect.soft(single.locator('input[name=shareRoom]'), 'Reset restores the saved sharing').toBeChecked();

      // 08c The range edit: per-row sharing and pay mode.
      await dialog.locator('.session-change-scope input[name=editScope]').nth(1).check();
      const rangeEdit = dialog.locator('section.session-edit').filter({ has: page.locator('input[name=rangeFrom]') });
      await expect(rangeEdit.locator('input[name=rangeFrom]')).toHaveValue(d[3]);
      await rangeEdit.locator('input[name=rangeTo]').fill(d[4]);
      await rangeEdit.getByRole('button', { name: t.range.load, exact: true }).click();
      await expect(rangeEdit.locator('.session-range-list > li')).toHaveCount(2);
      await expect(rangeEdit.locator('.session-range-list > li').first()).toContainText(t.range.grouped);
      const option = (key: string) => rangeEdit.locator('.session-range-option').filter({ has: page.locator(`input[name=apply-${key}]`) });
      await option('share').locator(`input[name=apply-share]`).check();
      await option('share').locator('input[type=checkbox]').nth(1).check();
      await option('mode').locator('input[name=apply-mode]').check();
      await option('mode').locator('select').selectOption('highest');
      await rangeEdit.getByRole('button', { name: t.range.check, exact: true }).click();
      await expect(rangeEdit.locator('h4')).toHaveText(t.range.count(2));
      const plans = rangeEdit.locator('[aria-live="polite"] > ul > li');
      await expect(plans).toHaveCount(2);
      for (const n of [0, 1]) await expect(plans.nth(n)).toContainText(`${t.book.shareRoom}:`);
      // Each row shows the meeting's own pay mode, before → after (22f76522, Relief 8 Oct 23:33 S). The d[3] meeting is in
      // a's pay-the-highest group; the d[4] meeting overlaps nothing of Demo Teacher A, and a pay choice alone never mixes it.
      await expect(plans.nth(0)).toContainText(`${t.book.mixedTitle}: ${t.book.mixedOptions.highest} → ${t.book.mixedOptions.highest}`);
      await expect(plans.nth(1)).toContainText(`${t.book.mixedTitle}: ${t.range.notMixed} → ${t.range.notMixed}`);
      const planTexts = (await plans.allInnerTexts()).map(value => value.replace(/\s+/g, ' ').trim());
      await shot(page, info, locale, '08c-range-edit', 'Range edit: each meeting shows its sharing and pay mode',
        `Location: same dialog → "${t.range.range}" → "${t.range.from}" ${d[3]}, "${t.range.to}" ${d[4]} → "${t.range.load}" → copy "${t.book.shareRoom}" (on) and "${t.book.mixedTitle}" "${t.book.mixedOptions.highest}" → "${t.range.check}". Inspect: the review list. Expected: "${t.range.count(2)}"; the list showed ${f.classes.f.code} 10:00–11:30 with "${t.range.grouped}"; each of the two meetings has its own lines "${t.book.shareRoom}: before → after" and "${t.book.mixedTitle}: before → after": the ${named(d[3])} meeting, mixed with ${f.classes.a.code}, "${t.book.mixedOptions.highest} → ${t.book.mixedOptions.highest}"; the ${named(d[4])} meeting overlaps nothing, so "${t.range.notMixed} → ${t.range.notMixed}" (a pay choice never mixes a meeting on its own; both checked) (read: ${planTexts.map(value => `"${value.slice(0, 160)}"`).join('; ')}). Nothing is saved. ${evidence}`,
        [{ loc: rangeEdit.locator('h4'), label: `"${t.range.count(2)}"` }, { loc: plans.nth(0), label: `${named(d[3])} 10:00–11:30: share and "${t.book.mixedOptions.highest}"` }, { loc: plans.nth(1), label: `${named(d[4])} 10:00–11:00: share and "${t.range.notMixed}"` }]);
      expect(meetingsOfA(), 'no meeting was booked or moved into class a').toBe(before);
    } finally { f.cleanup(); }
  });

  // ---- 09: parent /family ------------------------------------------------------------------------------------------
  test(`${locale} parent family calendar`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(240_000);
    const t = text(locale), f = candidateFixture(info, locale);
    const read = new Set<string>(), columns: string[] = [];
    page.on('response', async response => {
      const url = new URL(response.url());
      if (!url.pathname.endsWith('/rest/v1/sessions')) return;
      columns.push(url.searchParams.get('select') ?? '');
      try { const rows: unknown = await response.json(); if (Array.isArray(rows)) for (const row of rows) if (row && typeof row.id === 'string') read.add(row.id); } catch { /* not JSON */ }
    });
    f.cleanup();
    try {
      f.create();
      const names = staffDisplayNames();
      await signIn(page, locale, 'demo.parent.a@example.test');
      const cal = page.locator('#family-calendar');
      await expect(cal).toBeVisible();
      const modes = cal.locator('.sched-view button');
      await expect(modes.nth(1)).toHaveAttribute('aria-pressed', 'true');
      await expect(modes.nth(0)).toHaveAttribute('aria-pressed', 'false');
      for (let i = 0; i < f.monthsAhead; i++) await cal.locator('.fam-calendar-bar .fam-calendar-nav').nth(1).click();
      const monthList = cal.locator('.fam-calendar-list button').filter({ hasText: 'Review Cand' });
      await expect(monthList).toHaveCount(familyKeys.length);
      const monthCancelled = cal.locator('.fam-calendar-list button[data-cancelled="true"]').filter({ hasText: f.classes.a.name });
      const monthBlack = await isBlack(monthCancelled, '09 Month list');
      await legendOnce(cal, '09 Month');
      await swatchBlack(cal.locator('.calendar-legend'), '09 legend');
      await noStaffMarks(page, cal, t, names, '09 Month');
      await noHorizontalScroll(page, '09');
      await shot(page, info, locale, '09-family-month', 'Parent: the class calendar opens on Month',
        `Location: parent demo.parent.a@example.test → /family → "${t.fam.calendar}" → "${t.fam.nextMonth}" ×${f.monthsAhead} (${f.fixtureMonth}). Inspect: the view buttons, the legend and "${t.fam.monthList}". Expected: "${t.fam.viewMonth}" is pressed on arrival and "${t.fam.viewWeek}" is not (checked); one legend (counted) with the black "${t.fam.statusCancelled}" swatch; the child's ${familyKeys.length} classes of that week are listed; ${f.classes.a.name} 08:00 is black with white text (measured ${monthBlack.bg} / ${monthBlack.ink}) and "${t.fam.statusCancelled}"; no teacher names, clash marks, class-status badges, booking tags or export buttons anywhere in the calendar (counted 0). ${evidence} ${f.rowsNote} The children's class_members rows are added to ${(['a', 'b', 'c', 'd'] as const).map(x => f.classes[x].code).join(', ')} only.`,
        [{ loc: cal.locator('.sched-view'), label: `"${t.fam.viewMonth}" pressed` }, { loc: cal.locator('.calendar-legend'), label: 'the legend' }, { loc: monthCancelled, label: `${f.classes.a.name}, black, "${t.fam.statusCancelled}"` }]);

      await modes.nth(0).click();
      await expect(modes.nth(0)).toHaveAttribute('aria-pressed', 'true');
      await cal.locator('.fam-calendar-bar .fam-calendar-nav').nth(1).click();
      const weekList = cal.locator('.sched-list button').filter({ hasText: 'Review Cand' });
      await expect(weekList).toHaveCount(familyKeys.length);
      const weekCancelled = cal.locator('.sched-list button[data-cancelled="true"]').filter({ hasText: f.classes.a.name });
      await isBlack(weekCancelled, '09b Week list');
      const online = weekList.filter({ hasText: f.classes.d.name });
      await expect(online).toHaveAttribute('data-branch', 'online');
      await legendOnce(cal, '09b Week');
      await noStaffMarks(page, cal, t, names, '09b Week');
      await noHorizontalScroll(page, '09b');
      await shot(page, info, locale, '09b-family-week', 'Parent: the Week view',
        `Location: same calendar → "${t.fam.viewWeek}" → "${t.fam.nextWeek}" (week of ${named(f.days[0])}). Inspect: "${t.fam.weekList}". Expected: the same ${familyKeys.length} classes by day with their times; ${f.classes.a.name} 08:00–08:45 black with "${t.fam.statusCancelled}"; ${f.classes.d.name} in the Online colour with its band; one legend (counted); no teacher names, clash marks or status badges (counted 0). ${evidence}`,
        [{ loc: cal.locator('.sched-view'), label: `"${t.fam.viewWeek}" pressed` }, { loc: weekCancelled, label: `${f.classes.a.name}, black` }, { loc: online, label: `${f.classes.d.name}, Online` }]);

      await weekCancelled.click();
      const dialog = page.locator('.fam-calendar-dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('dd[data-status="cancelled"]')).toHaveText(t.fam.statusCancelled);
      const terms = (await dialog.locator('dt').allInnerTexts()).map(value => value.trim());
      expect.soft(terms, `no "${t.fam.detailReason}" row`).not.toContain(t.fam.detailReason);
      expect.soft(await dialog.innerText(), 'the staff\'s reason is not shown').not.toContain(f.reason);
      expect.soft(columns.filter(value => value.includes('cancel_reason')), 'the reason column is never read').toEqual([]);
      for (const key of plan.map(m => m.key).filter(key => !familyKeys.includes(key))) expect.soft(read.has(f.id(key)), `RLS: ${key} (a class the children are not in) is not returned`).toBe(false);
      await noStaffMarks(page, dialog, t, names, '09c dialog');
      await shot(page, info, locale, '09c-family-details', 'Parent: a cancelled class has no reason row',
        `Location: same Week → ${f.classes.a.name} 08:00–08:45. Inspect: the details pop-up. Expected: "${t.fam.detailWhen}", "${t.fam.detailLength}" (45), "${t.fam.detailRoom}", "${t.fam.detailType}" and "${t.fam.detailStatus}: ${t.fam.statusCancelled}"; no "${t.fam.detailReason}" row and not the staff's reason text (checked; the sessions read never asks for cancel_reason); no teacher name. Classes the children are not in were never returned (checked by id). ${evidence}`,
        [{ loc: dialog.locator('header'), label: f.classes.a.name }, { loc: dialog.locator('dd[data-status="cancelled"]'), label: `"${t.fam.statusCancelled}"` }]);
    } finally { f.cleanup(); }
  });

  // ---- 10: learner /learn/schedule ---------------------------------------------------------------------------------
  test(`${locale} learner My schedule`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(240_000);
    const t = text(locale), f = candidateFixture(info, locale);
    const read = new Set<string>(), columns: string[] = [];
    page.on('response', async response => {
      const url = new URL(response.url());
      if (!url.pathname.endsWith('/rest/v1/sessions')) return;
      columns.push(url.searchParams.get('select') ?? '');
      try { const rows: unknown = await response.json(); if (Array.isArray(rows)) for (const row of rows) if (row && typeof row.id === 'string') read.add(row.id); } catch { /* not JSON */ }
    });
    f.cleanup();
    try {
      f.create();
      const names = staffDisplayNames();
      await signIn(page, locale, 'demo.student.ready');
      await page.goto('/learn/schedule');
      const cal = page.locator('#family-calendar');
      await expect(cal).toBeVisible();
      await expect(page.locator('.sched-heading h1')).toContainText(t.kid.title);
      const modes = cal.locator('.sched-view button');
      await expect(modes.nth(0)).toHaveAttribute('aria-pressed', 'true');
      // Reach the fixture week: Month → the fixture month → Week (opens on the week of the 1st) → next week.
      await modes.nth(1).click();
      for (let i = 0; i < f.monthsAhead; i++) await cal.locator('.fam-calendar-bar .fam-calendar-nav').nth(1).click();
      await modes.nth(0).click();
      await cal.locator('.fam-calendar-bar .fam-calendar-nav').nth(1).click();
      const weekList = cal.locator('.sched-list button').filter({ hasText: 'Review Cand' });
      await expect(weekList).toHaveCount(familyKeys.length);
      const cancelled = cal.locator('.sched-list button[data-cancelled="true"]').filter({ hasText: f.classes.a.name });
      const black = await isBlack(cancelled, '10 Week list');
      for (const key of plan.map(m => m.key).filter(key => !familyKeys.includes(key))) expect.soft(read.has(f.id(key)), `RLS: ${key} (not the learner's class) is not returned`).toBe(false);
      await legendOnce(cal, '10 Week');
      await noStaffMarks(page, cal, t, names, '10 Week');
      await noHorizontalScroll(page, '10');
      await shot(page, info, locale, '10-learner-week', 'Learner: My schedule opens on Week, own classes only',
        `Location: learner demo.student.ready → /learn/schedule ("${t.kid.title}"); it opened on "${t.kid.viewWeek}" (checked), then "${t.kid.viewMonth}" → ${f.fixtureMonth} → "${t.kid.viewWeek}" → "${t.kid.nextWeek}". Inspect: "${t.kid.weekList}". Expected: only the learner's own ${familyKeys.length} classes of the week (classes the learner is not in were never returned, checked by id); ${f.classes.a.name} 08:00–08:45 black with white text (measured ${black.bg} / ${black.ink}) and "${t.kid.statusCancelled}"; child-friendly words ("${t.kid.intro}", "${t.kid.statusScheduled}"); one legend (counted); no teacher names, clash marks or status badges (counted 0). ${evidence} ${f.rowsNote}`,
        [{ loc: page.locator('.sched-heading'), label: `"${t.kid.title}"` }, { loc: cal.locator('.sched-view'), label: `"${t.kid.viewWeek}" pressed` }, { loc: cancelled, label: `${f.classes.a.name}, black` }]);

      await cancelled.click();
      const dialog = page.locator('.fam-calendar-dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(t.kid.detailLength);
      await expect(dialog.locator('dd[data-status="cancelled"]')).toHaveText(t.kid.statusCancelled);
      const terms = (await dialog.locator('dt').allInnerTexts()).map(value => value.trim());
      expect.soft(terms, `no "${t.kid.detailReason}" row`).not.toContain(t.kid.detailReason);
      expect.soft(await dialog.innerText(), 'the staff\'s reason is not shown').not.toContain(f.reason);
      expect.soft(columns.filter(value => value.includes('cancel_reason')), 'the learner never asks for cancel_reason').toEqual([]);
      await noStaffMarks(page, dialog, t, names, '10b dialog');
      await shot(page, info, locale, '10b-learner-details', 'Learner: a cancelled class, no reason row',
        `Location: same week → ${f.classes.a.name} 08:00–08:45. Inspect: the details pop-up. Expected: the learner's words "${t.kid.detailWhen}", "${t.kid.detailLength}" (45 minutes) and "${t.kid.detailStatus}: ${t.kid.statusCancelled}"; no "${t.kid.detailReason}" row and no reason text (checked; cancel_reason is never requested); no teacher name. ${evidence}`,
        [{ loc: dialog.locator('header'), label: f.classes.a.name }, { loc: dialog.locator('dd[data-status="cancelled"]'), label: `"${t.kid.statusCancelled}"` }]);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      const html = page.locator('html');
      const original = await html.getAttribute('data-theme');
      try {
        await html.evaluate(el => el.setAttribute('data-theme', 'dark'));
        const dark = await isBlack(cancelled, '10c dark Week list');
        await noHorizontalScroll(page, '10c');
        await shot(page, info, locale, '10c-learner-dark', 'Learner: My schedule in the dark theme',
          `Location: same week with the page switched to the dark theme. Inspect: the list and the legend. Expected: dark surfaces; the branch bands stay readable; ${f.classes.a.name} stays black with white text (measured ${dark.bg} / ${dark.ink}) and "${t.kid.statusCancelled}". Review-only: this picture sets data-theme="dark" on the page; no profile setting is changed. ${evidence}`,
          [{ loc: cal.locator('.calendar-legend'), label: 'the legend' }, { loc: cancelled, label: `${f.classes.a.name}, black` }, { loc: weekList.filter({ hasText: f.classes.d.name }), label: `${f.classes.d.name}, Online` }]);
      } finally { await html.evaluate((el, value) => value === null ? el.removeAttribute('data-theme') : el.setAttribute('data-theme', value), original); }
    } finally { f.cleanup(); }
  });

  // ---- 11, 12: admin Classes areas, managed class page and the class register --------------------------------------
  test(`${locale} admin Classes areas, class page and class register`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(240_000);
    const t = text(locale), f = candidateFixture(info, locale);
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/classes');
      const areas = page.locator('.ops-class-areas');
      await expect(areas).toBeVisible();
      await expect(areas.locator('.ops-class-area')).toHaveCount(3);
      const area = (key: string) => areas.locator(`.ops-class-area[data-area="${key}"]`);
      const areaTitle = (key: string) => area(key).locator(':scope > h2');
      await expect(areaTitle('classes')).toHaveText(t.flow.areaClasses);
      await expect(areaTitle('new')).toHaveText(t.flow.areaNew);
      await expect(areaTitle('accounts')).toHaveText(t.flow.areaAccounts);
      const viewTabs = page.locator('.ops-class-view-tabs');
      await expect(viewTabs.locator('a[aria-current="page"]')).toHaveText(t.ops.tabs.classes);
      await noHorizontalScroll(page, '11');
      await shot(page, info, locale, '11-classes-areas', 'Admin Classes: three separate areas',
        `Location: admin → ${t.ops.tabs.classes} (/admin/classes). Inspect: the page. Expected: the switch "${t.ops.tabs.classes}" / "${t.reg.tab}" with "${t.ops.tabs.classes}" current; three areas, each with its own heading and one-line help: "${t.flow.areaClasses}" (${t.flow.areaClassesHelp}), "${t.flow.areaNew}" and "${t.flow.areaAccounts}"; no sideways scroll. ${evidence}`,
        [{ loc: viewTabs, label: `"${t.ops.tabs.classes}" / "${t.reg.tab}"` }, { loc: areaTitle('classes'), label: `"${t.flow.areaClasses}"` },
          { loc: areaTitle('new'), label: `"${t.flow.areaNew}"` }, { loc: areaTitle('accounts'), label: `"${t.flow.areaAccounts}"` }]);

      await page.goto(`/admin/classes?class=${f.classes.a.id}`);
      const crumb = page.locator('.ops-class-crumb');
      await expect(crumb.getByRole('button', { name: t.browse.back })).toBeVisible();
      await expect(crumb.locator('.ops-class-kicker')).toHaveText(t.flow.managing);
      await expect(page.locator('.ops-class-heading h2')).toHaveText(f.classes.a.name);
      expect.soft(await page.locator('.ops-class-areas:visible').count(), 'the areas are hidden on a class page').toBe(0);
      const jump = page.locator('.ops-class-jump');
      const jumps = await jump.locator('button').allInnerTexts();
      expect.soft(jumps.length, 'at least "setup" and "teacher and pupils" jump links').toBeGreaterThanOrEqual(2);
      await noHorizontalScroll(page, '11b');
      await shot(page, info, locale, '11b-class-page', 'Admin: a managed class page with its crumb and jump links',
        `Location: admin → ${t.ops.tabs.classes} → open ${f.classes.a.name} (/admin/classes?class=…). Inspect: the top of the class page. Expected: "${t.browse.back}" with "${t.flow.managing}" above the class name; "${t.flow.jump}" links ${jumps.map(value => `"${value.replace(/\s+/g, ' ').trim()}"`).join(', ')} (numbered 1, 2, 3 like the section headings below); the three areas of the list page are hidden (counted 0). ${evidence}`,
        [{ loc: crumb, label: `"${t.browse.back}" · "${t.flow.managing}"` }, { loc: page.locator('.ops-class-heading h2'), label: f.classes.a.name }, { loc: jump, label: `"${t.flow.jump}" links` }]);
      await jump.getByRole('button', { name: t.flow.groupPeople }).click();
      await expect.soft(page.locator('h3.ops-class-group').filter({ hasText: t.flow.groupPeople }), 'the jump link brings its section into view').toBeInViewport({ timeout: 5_000 });

      await page.goto('/admin/class-database');
      await expect(page).toHaveURL(/\/admin\/classes\?view=register$/);
      const register = page.locator('.class-register');
      await expect(register).toBeVisible();
      await expect(viewTabs.locator('a[aria-current="page"]')).toHaveText(t.reg.tab);
      await expect(register.locator('.register-lifecycle button')).toHaveCount(Object.keys(t.reg.life).length);
      await register.locator('.register-lifecycle [data-life="planned"]').click();
      await expect(register.locator('.register-lifecycle [data-life="planned"]')).toHaveAttribute('aria-pressed', 'true');
      await register.locator('input[type=search]').fill('rvcd');
      const planned = register.locator(`[data-record-id="${f.classes.g.id}"]`);
      await expect(planned).toBeVisible();
      await expect(register.locator(`[data-record-id="${f.classes.a.id}"]`)).toHaveCount(0);
      // filter({ has }) looks inside each row, so its locator is rooted at the page, as everywhere else in this file.
      await expect(register.locator('.register-list > li').filter({ has: page.locator(`[data-record-id="${f.classes.g.id}"]`) }).locator('.register-badge')).toHaveText(t.reg.life.planned);
      await noHorizontalScroll(page, '12');
      await shot(page, info, locale, '12-register', 'Admin class register: lifecycle filters',
        `Location: admin → /admin/class-database (redirects to ${t.ops.tabs.classes} → "${t.reg.tab}", checked) → "${t.reg.life.planned}" → search "rvcd". Inspect: the filters and the result. Expected: "${t.reg.tab}" is current; ${Object.keys(t.reg.life).length} lifecycle buttons with counts (${Object.values(t.reg.life).join(', ')}); "${t.reg.life.planned}" pressed lists ${f.classes.g.code} (starting ${f.days[0]}) with the badge "${t.reg.life.planned}", while the active ${f.classes.a.code} is filtered out (checked). ${evidence}`,
        [{ loc: viewTabs, label: `"${t.reg.tab}" current` }, { loc: register.locator('.register-lifecycle'), label: `"${t.reg.life.planned}" pressed` }, { loc: planned, label: f.classes.g.code }]);

      await register.locator('.register-lifecycle [data-life="all"]').click();
      await register.locator('input[type=search]').fill(f.classes.a.code);
      await register.locator(`[data-record-id="${f.classes.a.id}"]`).click();
      const dossier = register.locator('.register-dossier');
      await expect.soft(dossier.locator('h2'), 'focus moves to the record heading').toBeFocused();
      const meetingRecord = dossier.locator('.register-meeting[data-cancelled]').first();
      await expect(meetingRecord).toBeVisible();
      await expect(meetingRecord.locator('.register-badge')).toHaveText(t.reg.cancelled);
      await expect(meetingRecord).toContainText(`${t.reg.cancellation}: ${f.reason}`);
      const badge = await colours(meetingRecord.locator('.register-badge'));
      // The register draws its own near-black (#101827) rather than the calendar token (#000000).
      expect.soft(['rgb(0, 0, 0)', 'rgb(16, 24, 39)'], `cancelled badge is black or the register's near-black (measured ${badge.bg})`).toContain(badge.bg);
      expect.soft(badge.ink, 'cancelled badge text is white').toBe('rgb(255, 255, 255)');
      await noHorizontalScroll(page, '12b');
      await shot(page, info, locale, '12b-dossier', 'Admin class register: a class record with a cancelled meeting',
        `Location: same register → "${t.reg.life.all}" → search ${f.classes.a.code} → open it. Inspect: the record. Expected: the heading "${f.classes.a.code} · ${t.reg.record}" takes the focus (checked); the facts list; under "${t.reg.sessions}" the cancelled ${named(f.days[1])} 08:00 meeting has a dark left edge and a dark "${t.reg.cancelled}" badge with white text (measured ${badge.bg} / ${badge.ink}; the register uses its own #101827, not the calendar's #000000) and "${t.reg.cancellation}: ${f.reason}" (staff only). ${evidence}`,
        [{ loc: dossier.locator('h2'), label: `"${f.classes.a.code} · ${t.reg.record}"` }, { loc: meetingRecord, label: `the cancelled meeting with "${t.reg.cancelled}"` }]);
    } finally { f.cleanup(); }
  });

  // ---- 11c, 12c: a teacher sees no Classes areas and no class register ---------------------------------------------
  test(`${locale} teacher: no class areas, no register`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'candidate', skipText);
    test.setTimeout(180_000);
    const t = text(locale), f = candidateFixture(info, locale);
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto('/teach/classes');
      const tabs = page.locator('.app-navigation').first(); // teachers have the school look: the side menu holds their pages
      await expect(tabs).toBeVisible();
      expect.soft(await page.locator('.ops-class-areas').count(), 'no areas for a teacher').toBe(0);
      expect.soft(await page.locator('.ops-class-crumb').count(), 'no admin crumb for a teacher').toBe(0);
      expect.soft(await page.locator('.ops-class-jump').count(), 'no jump links for a teacher').toBe(0);
      expect.soft(await page.locator('.ops-class-view-tabs').count(), 'no Classes / Class database switch for a teacher').toBe(0);
      const tabNames = (await tabs.locator('a').allInnerTexts()).map(value => value.trim());
      expect.soft(tabNames, `no "${t.reg.tab}" tab for a teacher`).not.toContain(t.reg.tab);
      // A teacher with classes opens on the first one (ClassesTab: shownClasses[0]); the fixture gives Demo Teacher A five.
      const heading = page.locator('.ops-class-heading h2');
      await expect(heading).toBeVisible();
      await noHorizontalScroll(page, '11c');
      await shot(page, info, locale, '11c-teacher-classes', 'Teacher Classes: no admin areas',
        `Location: teacher demo.teacher.a@example.test → ${t.ops.tabs.classes} (/teach/classes). Inspect: the tabs and the page. Expected: tabs ${tabNames.map(value => `"${value}"`).join(', ')} without "${t.reg.tab}"; none of the admin areas ("${t.flow.areaClasses}", "${t.flow.areaNew}", "${t.flow.areaAccounts}"), no "${t.flow.managing}" crumb and no "${t.flow.jump}" links (all counted 0); the teacher's own class picker and class page as before. ${evidence}`,
        [{ loc: tabs, label: 'the teacher tabs' }, { loc: heading, label: 'the teacher\'s class heading' }]);

      await page.goto('/teach/class-database');
      await expect(page).toHaveURL(/\/teach$/);
      expect.soft(await page.locator('.class-register').count(), 'no register for a teacher').toBe(0);
      // /teach is the teacher Overview (OperationsHome): it never had a tab strip.
      const home = page.locator('.ops-home h1');
      await expect(home).toBeVisible();
      expect.soft(await page.locator('.ops-tabs').count(), 'the teacher Overview has no tab strip').toBe(0);
      await shot(page, info, locale, '12c-teacher-redirect', 'Teacher: /teach/class-database goes back to /teach',
        `Location: teacher → type /teach/class-database in the address bar. Inspect: the address and the page. Expected: the app replaces it with /teach (checked) and shows the teacher Overview "${(await home.innerText()).trim()}" with its task links; no class register is mounted or read (counted 0). ${evidence}`,
        [{ loc: home, label: 'the teacher Overview at /teach' }]);
    } finally { f.cleanup(); }
  });
}
