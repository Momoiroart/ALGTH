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
import { sessionEditEn } from '../../apps/web/src/i18n/session-edit.en';
import { sessionEditTh } from '../../apps/web/src/i18n/session-edit.th';
import { buildDayLanes, buildSafeDay, dayPeak, dayRelations, overlapGroups, type DayLane } from '../../apps/web/src/features/operations/dayLanesModel';
import { WEEK_CROWDED_COLUMNS } from '../../apps/web/src/features/operations/weekCalendarModel';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack for the crowded day on phones (Owner, 9 Oct 05:54: "for view the class related and connection for
// easy view on how class behave on the day"; CLAUDE's claude/crowded-day-phone 79d9b4e2, then 281cc1eb and 0b235472). Phone 390 x 844
// is the main device: the "Linked meetings" lines under each meeting card (Day → List, Rooms, Teachers and the Week list;
// only for a room or teacher clash, mixed, shared room or branch travel), a tap on a named partner moving focus to its
// card, the Day view "Same time" with its group headers and span bars, the crowded List's callout, the Week list's
// "Open Day view", Same time falling back to List at 768 px and wider, and a teacher who sees "Other meetings not in this
// calendar" only where a flag already shows it. PC 1440 x 900 and tablet 834 x 1112 show the same day unchanged (no
// panels, no Same time), so the 768 px boundary is pictured. English and Thai.
// Every Same time group, header, span bar, callout and Linked-meetings kind below is computed with the app's own model
// (dayLanesModel.ts: buildSafeDay, dayPeak, overlapGroups, buildDayLanes, dayRelations) on the rows the browser sees, and
// every count is checked against a plain count of the scheduled rows running at that minute (Relief 08:35 B5).
// Run in a DB window only, on the candidate with the crowded-day branch merged:
//   $env:REVIEW_TOPIC = 'crowded-phone'; pnpm review crowded-phone.review.ts
// then: node scripts/review/verify-crowded-phone-deck.mjs --pack <YYYY-MM-DD_HHMM_crowded-phone> --source <reviewed commit>
// Every test writes its own temporary synthetic rows and removes them by exact id in finally, pass or fail:
//   rooms "Review CPhone ... <n>" (one of them allows sharing), classes rvcp-a ... rvcp-k, and 8 meetings on the Wednesday
//   of one far-future week (the week holding the 8th of the month 12-17 months ahead, one week per project and language,
//   so never the candidate deck's weeks 6-11 months ahead). The mixed pair is inserted with request.jwt.claim.sub set to
//   Demo Admin A, since guard_mixed_booking requires an admin. Append-only audit rows stay. Existing demo rows are never
//   changed; the test first checks that no other meeting of the demo school falls on that day.
// The database refuses private-room and teacher overlaps (sessions_room_free, sessions_teacher_free), so the room clash
// and the teacher clash are the browser's copy of get_calendar_sessions: P3 is moved into P1's room, X is given to Demo
// Admin A. Nothing is written for them. No booking, edit or cancellation is saved; the meeting dialog is never opened.
// Rule 27 ("no child's name goes in class, room or course names, calendars or .ics files"): every label below is an
// administrative code, a room label or a demo staff name.
const teacherA = '00000000-0000-4000-8000-000000000002';
const teacherOther = '00000000-0000-4000-8000-000000000003';
const adminA = '00000000-0000-4000-8000-000000000001';
const evidence = 'Evidence scope: local demo backend, synthetic data.';
const skipText = 'Run with REVIEW_TOPIC=crowded-phone and only this review file';
const DAY = 86_400_000;
// Not serial: each test seeds and removes its own rows, so one failure must not skip the rest (workers: 1).

const text = (l: Locale) => {
  const en = l === 'en';
  return {
    ops: en ? opsEn : opsTh, week: en ? weekCalendarEn : weekCalendarTh, dense: en ? denseCalendarEn : denseCalendarTh,
    lanes: en ? dayLanesEn : dayLanesTh, edit: en ? sessionEditEn : sessionEditTh,
  };
};
type Copy = ReturnType<typeof text>;
const slotOf = (info: TestInfo, l: Locale) => ['desktop', 'tablet', 'phone'].indexOf(info.project.name) + (l === 'en' ? 0 : 3);
/** English weekday + date, for the check text only (the pictures show the app's own TH/EN formatting). */
const named = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// ---- The synthetic crowded Wednesday ---------------------------------------------------------------------------------
type RoomKey = 'sy1' | 'sy2' | 'sy3' | 'syS' | 'pk1' | 'ek1';
type ClassKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'k';
type Key = 'P4' | 'K' | 'P5' | 'P1' | 'P2' | 'X' | 'P3' | 'T';
type Meeting = { key: Key; cls: ClassKey; teacher: string; room: RoomKey; from: string; to: string; cancelled?: boolean; group?: Key };
/** All on the Wednesday of the fixture week. What the browser sees (after the two patches below):
 *  P4 09:00–10:00 Demo Teacher Other, SY-shared  ─┐ shared room (the room allows sharing)
 *  P5 09:30–10:30 Demo Admin A, SY-shared         ─┘ and a teacher clash with X
 *  K  09:00–09:45 Demo Teacher Other, SY-3, cancelled (never a partner, never counted)
 *  P1 10:00–12:00 Demo Teacher A, SY-1  ─┐ one mixed group, pay the highest once
 *  P2 10:00–11:30 Demo Teacher A, SY-2  ─┘
 *  X  10:00–11:00 Demo Admin A (patched from Demo Teacher Other), EK-1 (Eakamai): teacher clash with P5
 *  P3 11:00–12:00 Demo Teacher Other, SY-1 (patched from SY-3): room clash with P1; class g is Demo Teacher A's class
 *  T  12:30–13:30 Demo Teacher Other, PK-1 (Pinklao): branch travel from P3 (Samyan), 30 minutes apart
 * Four meetings run at once 10:00–10:30 (P5, X, P2, P1), so the List shows the crowded callout (dayPeak on 0b235472:
 * "Crowded: 4 meetings at once at 10:00."). Same time's waves (overlapGroups) give four groups: 09:00–10:30 (P4, P5; K
 * drawn, not counted) "09:30 · 2 meetings running"; 10:00–12:00 (X, P2, P1) "10:00 · 4 meetings running", "3 start here,
 * 1 from 09:00–10:30"; 11:00–12:00 (P3) "11:00 · 3 meetings running", "1 starts here, 2 from 10:00–12:00"; and 12:30–13:30
 * (T) "12:30 · 1 meeting running". The deck takes every one from the model, not from this note. */
const plan: Meeting[] = [
  { key: 'P4', cls: 'b', teacher: teacherOther, room: 'syS', from: '09:00', to: '10:00' },
  { key: 'K', cls: 'k', teacher: teacherOther, room: 'sy3', from: '09:00', to: '09:45', cancelled: true },
  { key: 'P5', cls: 'c', teacher: adminA, room: 'syS', from: '09:30', to: '10:30' },
  { key: 'P1', cls: 'a', teacher: teacherA, room: 'sy1', from: '10:00', to: '12:00', group: 'P1' },
  { key: 'P2', cls: 'f', teacher: teacherA, room: 'sy2', from: '10:00', to: '11:30', group: 'P1' },
  { key: 'X', cls: 'd', teacher: teacherOther, room: 'ek1', from: '10:00', to: '11:00' },
  { key: 'P3', cls: 'g', teacher: teacherOther, room: 'sy3', from: '11:00', to: '12:00' },
  { key: 'T', cls: 'e', teacher: teacherOther, room: 'pk1', from: '12:30', to: '13:30' },
];
const sessionPrefix = 'c9a05';
/** Demo Teacher A's own meetings (what the teacher's calendar draws); P3 is read only as clash context. */
const ownKeys: Key[] = ['P1', 'P2'];
/** Classes Demo Teacher A neither teaches nor has a meeting in: their codes must never reach the teacher's page. */
const foreignClasses: ClassKey[] = ['b', 'c', 'd', 'e', 'k'];

function crowdedFixture(info: TestInfo, locale: Locale) {
  const slot = slotOf(info, locale), n = slot + 1, suffix = 970 + slot;
  const [year, month] = bangkokDay(0).split('-').map(Number);
  const eighth = Date.UTC(year, month - 1 + 12 + slot, 8);
  const sunday = eighth - new Date(eighth).getUTCDay() * DAY;
  const days = Array.from({ length: 7 }, (_, i) => new Date(sunday + i * DAY).toISOString().slice(0, 10));
  const day = days[3];
  const room = (i: number, label: string, branch: string, shared = false) => ({ id: fixtureId(`c9a0a00${i}`, suffix), name: `Review CPhone ${label} ${n}`, branch, shared });
  const rooms: Record<RoomKey, ReturnType<typeof room>> = {
    sy1: room(1, 'SY-1', 'Samyan'), sy2: room(2, 'SY-2', 'Samyan'), sy3: room(3, 'SY-3', 'Samyan'), syS: room(4, 'SY-shared', 'Samyan', true),
    pk1: room(5, 'PK-1', 'Pinklao'), ek1: room(6, 'EK-1', 'Eakamai'),
  };
  const cls = (i: number, x: ClassKey, teacher: string, branch: string) =>
    ({ id: fixtureId(`c9a0c00${i}`, suffix), code: `rvcp-${x}-${n}`, name: `Review CPhone class ${x.toUpperCase()} ${n}`, teacher, branch });
  const classes: Record<ClassKey, ReturnType<typeof cls>> = {
    a: cls(1, 'a', teacherA, 'Samyan'), f: cls(2, 'f', teacherA, 'Samyan'), g: cls(3, 'g', teacherA, 'Samyan'),
    b: cls(4, 'b', teacherOther, 'Samyan'), c: cls(5, 'c', adminA, 'Samyan'), d: cls(6, 'd', teacherOther, 'Eakamai'),
    e: cls(7, 'e', teacherOther, 'Pinklao'), k: cls(8, 'k', teacherOther, 'Samyan'),
  };
  const ids = Object.fromEntries(plan.map((m, i) => [m.key, fixtureId(`${sessionPrefix}${String(i + 1).padStart(3, '0')}`, suffix)])) as Record<Key, string>;
  const id = (key: Key) => ids[key];
  const meeting = (key: Key) => plan.find(m => m.key === key)!;
  const code = (key: Key) => classes[meeting(key).cls].code;
  const time = (key: Key) => `${meeting(key).from}–${meeting(key).to}`;
  const at = (hhmm: string) => `${day}T${hhmm}:00+07:00`;
  const quoted = (values: string[]) => values.map(value => `'${value}'`).join(',');
  const sessionIds = quoted(Object.values(ids)), classIds = quoted(Object.values(classes).map(c => c.id)), roomIds = quoted(Object.values(rooms).map(r => r.id));
  const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where id in (${sessionIds}) or class_id in (${classIds}));
    delete from public.session_booking_batches where org_id='${demoOrg}' and (payload->>'class') in (${classIds});
    delete from public.class_members where class_id in (${classIds});
    delete from public.sessions where id in (${sessionIds}) or class_id in (${classIds});
    delete from public.classes where id in (${classIds});
    delete from public.rooms where id in (${roomIds});`);
  const value = (m: Meeting) => `('${id(m.key)}','${demoOrg}','${classes[m.cls].id}','${m.teacher}','${rooms[m.room].id}','${at(m.from)}','${at(m.to)}',`
    + `'${m.cancelled ? 'cancelled' : 'scheduled'}',${m.cancelled ? `'Synthetic review ${n}: room maintenance'` : 'null'},${m.group ? `'${id(m.group)}'` : 'null'},${m.group ? `'highest'` : 'null'})`;
  const create = () => runLocalSql(`select set_config('request.jwt.claim.sub','${adminA}',true);
    insert into public.rooms(id,org_id,name,branch,capacity,active,allow_shared) values
    ${Object.values(rooms).map(r => `('${r.id}','${demoOrg}','${r.name}','${r.branch}',12,true,${r.shared})`).join(',\n')};
    insert into public.classes(id,org_id,name,code,teacher_id,branch,status) values
    ${Object.values(classes).map(c => `('${c.id}','${demoOrg}','${c.name}','${c.code}','${c.teacher}','${c.branch}','active')`).join(',\n')};
    insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at,status,cancel_reason,mixed_group_id,mixed_pay_mode) values
    ${plan.map(value).join(',\n')};`);
  /** Meetings of the demo school on that day that are not this fixture's: must be 0, or the counts below would be off. */
  const foreignRows = () => readLocalSql(`select count(*) from public.sessions where org_id='${demoOrg}' and id not in (${sessionIds})
    and tstzrange(starts_at,ends_at,'[)') && tstzrange('${day}T00:00:00+07:00'::timestamptz,'${days[4]}T00:00:00+07:00'::timestamptz,'[)');`);
  /** Browser-copy-only clashes (the database refuses both). */
  const patches: Record<string, Record<string, unknown>> = {
    [id('P3')]: { room_id: rooms.sy1.id, room_shared: false },
    [id('X')]: { teacher_id: adminA },
  };
  const patchNote = `The database refuses private-room and teacher overlaps, so for these pictures only the browser's copy of the calendar read moves ${code('P3')} 11:00–12:00 (Demo Teacher Other) from ${rooms.sy3.name} into ${rooms.sy1.name}, and gives ${code('X')} 10:00–11:00 in ${rooms.ek1.name} to Demo Admin A. Nothing is written.`;
  const rowsNote = `Temporary rows: 6 rooms "Review CPhone … ${n}" (Samyan SY-1, SY-2, SY-3, SY-shared (sharing allowed); Pinklao PK-1; Eakamai EK-1), 8 classes ${Object.values(classes).map(c => c.code).join(', ')} and 8 meetings on ${named(day)} (${plan.map(m => `${classes[m.cls].code} ${m.from}–${m.to}${m.cancelled ? ' cancelled' : ''}`).join('; ')}; ${code('P1')} and ${code('P2')} one mixed group, pay the highest once), removed after the test.`;
  return { slot, n, days, day, rooms, classes, id, meeting, code, time, at, cleanup, create, foreignRows, patches, patchNote, rowsNote };
}
type Fixture = ReturnType<typeof crowdedFixture>;

// ---- The app's own model on the fixture --------------------------------------------------------------------------------
type Bar = { start: number; size: number };
/**
 * A Same time group's header, as DayLanes.tsx's sameTimeHead writes it from the model's lane (0b235472): `now` (the bold
 * first line, .day-lane-now) is the true number running at the group's time across all groups; `more` (the small second
 * line) is the span, how many start in the group and which earlier groups the rest come from.
 */
const sameTimeHead = (t: Copy, lane: DayLane) => {
  const s = lane.sameTime;
  if (!s || !s.running) return { now: t.lanes.noneRunning, more: lane.label };
  const rest = s.running - s.here;
  return { now: t.lanes.runningAt(s.atTime, s.running), more: rest ? `${lane.label} · ${t.lanes.startHere(s.here)}${t.lanes.restFrom(rest, s.earlier.join(t.lanes.and))}` : lane.label };
};
/** Bangkok clock time (HH:MM) of an instant. */
const clockOf = (ms: number) => new Date(ms + 7 * 3_600_000).toISOString().slice(11, 16);
const relationKinds = ['room', 'teacher', 'travel', 'mixed', 'shared'] as const;
/**
 * dayLanesModel.ts on the rows the browser sees (the patches applied; `keys` = the meetings the page passes in): the
 * Same time groups in order with their headers, cards and span bars (DayLanes.tsx draws a bar only when a group has more
 * than one scheduled meeting starting in it), the crowded callout (DenseDayAgenda.tsx: dayPeak, the most scheduled
 * meetings running at once and its first minute, shown at WEEK_CROWDED_COLUMNS or more), and each meeting's linked kinds
 * with their partners (dayRelations). Relief's B5 is checked here against a plain count of the rows (a meeting runs at T
 * when from <= T < to): the callout's number and time, and every header's running, here and earlier groups.
 */
function dayModel(t: Copy, f: Fixture, s: Names, locale: Locale, keys: Key[] = plan.map(m => m.key)) {
  const sessions = plan.filter(m => keys.includes(m.key)).map(m => ({ id: f.id(m.key), class_id: f.classes[m.cls].id, teacher_id: m.teacher,
    room_id: f.rooms[m.room].id, starts_at: f.at(m.from), ends_at: f.at(m.to), status: m.cancelled ? 'cancelled' : 'scheduled',
    mixed_group_id: m.group ? f.id(m.group) : null, mixed_pay_mode: m.group ? 'highest' : null, ...f.patches[f.id(m.key)] }));
  const entries = buildSafeDay({ sessions, selectedDate: f.day, locale,
    classes: Object.values(f.classes).map(c => ({ id: c.id, code: c.code, name: c.name, branch: c.branch })),
    rooms: Object.values(f.rooms).map(r => ({ id: r.id, name: r.name, branch: r.branch, allow_shared: r.shared })),
    profiles: [[teacherA, s.A], [teacherOther, s.O], [adminA, s.M]].map(([id, display_name]) => ({ id, display_name })) });
  const keyOf = new Map(plan.map(m => [f.id(m.key), m.key]));
  const key = (id: string) => keyOf.get(id)!;
  const groups = overlapGroups(entries, f.day).groups;
  const busiest = dayPeak(entries, f.day);
  const crowded = busiest && busiest.peak >= WEEK_CROWDED_COLUMNS ? t.lanes.crowded(busiest.peak, busiest.atTime) : null;
  /** The plain count: the scheduled rows running at an instant (from <= T < to), across the whole day. */
  const live = entries.filter(e => e.session.status === 'scheduled').map(e => ({ id: e.session.id, from: Date.parse(e.session.starts_at), to: Date.parse(e.session.ends_at) }));
  const runningAt = (ms: number) => live.filter(x => x.from <= ms && ms < x.to);
  // The busiest moment is at a start; the first start with the most running is its minute.
  const starts = [...new Set(live.map(x => x.from))].sort((a, b) => a - b);
  const most = Math.max(0, ...starts.map(ms => runningAt(ms).length));
  const mostAt = starts.find(ms => runningAt(ms).length === most);
  expect.soft(busiest?.peak ?? 0, 'dayPeak: the most scheduled meetings running at once').toBe(most);
  expect.soft(busiest?.atTime, 'dayPeak: the first minute with that many').toBe(mostAt === undefined ? undefined : clockOf(mostAt));
  const dayLanes = buildDayLanes(entries, f.day, 'times').lanes;
  const times = dayLanes.map(lane => {
    const from = lane.spanFrom ?? 0, span = Math.max(1, (lane.spanTo ?? 0) - from);
    const bars: Partial<Record<Key, Bar>> = (lane.scheduled ?? 0) > 1
      ? Object.fromEntries(lane.cards.map(c => [key(c.entry.session.id), { start: (c.start - from) / span, size: Math.max(0.02, (c.end - c.start) / span) }])) : {};
    const s = lane.sameTime;
    if (s) {
      const on = runningAt(Date.parse(f.at(s.atTime))), mine = new Set(lane.cards.map(c => c.entry.session.id));
      expect.soft(s.running, `group ${lane.label}: running at ${s.atTime}, across all groups`).toBe(on.length);
      expect.soft(s.here, `group ${lane.label}: running at ${s.atTime} and starting in it`).toBe(on.filter(x => mine.has(x.id)).length);
      expect.soft(s.earlier, `group ${lane.label}: the groups the rest come from`).toEqual(dayLanes.filter(l => l !== lane && l.cards.some(c => on.some(x => x.id === c.entry.session.id))).map(l => l.label));
    }
    const head = sameTimeHead(t, lane);
    return { label: lane.label, now: head.now, more: head.more, running: s?.running ?? 0, atTime: s?.atTime ?? '', keys: lane.cards.map(c => key(c.entry.session.id)), bars };
  });
  const relations = dayRelations(entries);
  const linked = (k: Key) => {
    const r = relations.get(f.id(k));
    return r ? relationKinds.flatMap(kind => { const ids = kind === 'travel' ? r.travel.map(x => x.id) : r[kind]; return ids.length ? [{ kind, keys: ids.map(key) }] : []; }) : [];
  };
  return { groups, busiest, crowded, times, linked };
}
type Model = ReturnType<typeof dayModel>;
const headText = (l: Model['times'][number]) => `"${l.now}" / "${l.more}"`;
const groupsText = (f: Fixture, m: Model) => m.times.map(l => `${headText(l)} (${l.keys.map(k => f.code(k)).join(', ')})`).join('; ');
const calloutText = (t: Copy, m: Model) => m.crowded ? `the callout says "${m.crowded}" (every scheduled meeting shown that runs at that minute, checked against a count of the rows) with "${t.lanes.seeTimes}"`
  : `no crowded callout (counted 0): at most ${m.busiest?.peak ?? 0} meetings run at once${m.busiest ? ` (at ${m.busiest.atTime})` : ''} and the callout needs ${WEEK_CROWDED_COLUMNS}`;

/** Assert the Same time view group by group against the model: span, header, cards in order, span bars. */
async function expectTimes(agenda: Locator, f: Fixture, m: Model, what: string) {
  const rows = agenda.locator('.day-lane-row');
  await expect(rows).toHaveCount(m.times.length);
  for (const [i, lane] of m.times.entries()) {
    const row = rows.nth(i), name = `${what} group ${i + 1} (${lane.label})`;
    await expect.soft(row.locator('h3'), `${name}: span`).toContainText(lane.label);
    await expect.soft(row.locator('h3 .day-lane-now'), `${name}: running now`).toHaveText(lane.now);
    await expect.soft(row.locator('h3 small'), `${name}: span and where they start`).toHaveText(lane.more);
    expect.soft(await row.locator('.day-lane-card').evaluateAll(els => els.map(el => el.getAttribute('data-session-id'))), `${name}: cards in order`).toEqual(lane.keys.map(k => f.id(k)));
    await expect.soft(row.locator('.day-lane-span'), `${name}: span bars`).toHaveCount(Object.keys(lane.bars).length);
  }
  return rows;
}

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

type Names = { A: string; O: string; M: string };
const staffNames = (): Names => {
  const name = (id: string) => readLocalSql(`select display_name from public.profiles where id='${id}';`);
  return { A: name(teacherA), O: name(teacherOther), M: name(adminA) };
};

// ---- What each card's "Linked meetings" must say -----------------------------------------------------------------------
type Kind = { kind: typeof relationKinds[number]; heading: string; keys: Key[]; rows: string[] };
/** A Linked meetings panel: only a room or teacher clash, mixed, shared room or branch travel gives one (281cc1eb). */
type Panel = { kinds: Kind[] };
/**
 * The exact lines built from the fixture: a partner row is "<class code> · <start>–<end> · <room or teacher>"
 * (DayRelations.tsx). `hidden` lists partners filtered out of the screen (they carry " · hidden by filters").
 * Which kinds and partners each card has is checked against dayRelations before the browser runs (modelLinks).
 */
function adminPanels(t: Copy, f: Fixture, s: Names, hidden: Key[] = []): Partial<Record<Key, Panel>> {
  const room = (key: RoomKey) => f.rooms[key].name;
  const row = (key: Key, extra: string) => `${f.code(key)} · ${f.time(key)} · ${extra}${hidden.includes(key) ? ` · ${t.lanes.hiddenByFilters}` : ''}`;
  const kind = (k: Kind['kind'], heading: string, partners: [Key, string][]): Kind => ({ kind: k, heading, keys: partners.map(([key]) => key), rows: partners.map(([key, extra]) => row(key, extra)) });
  const branch = (key: string) => t.dense.branchNames[`branch:${key}`];
  const mixed = t.lanes.mixedWith(t.edit.highestBadge);
  return {
    P4: { kinds: [kind('shared', t.lanes.sharedWith(room('syS')), [['P5', s.M]])] },
    P5: { kinds: [kind('teacher', t.lanes.teacherWith(s.M), [['X', room('ek1')]]), kind('shared', t.lanes.sharedWith(room('syS')), [['P4', s.O]])] },
    P1: { kinds: [kind('room', t.lanes.roomWith(room('sy1')), [['P3', s.O]]), kind('mixed', mixed, [['P2', room('sy2')]])] },
    P2: { kinds: [kind('mixed', mixed, [['P1', room('sy1')]])] },
    X: { kinds: [kind('teacher', t.lanes.teacherWith(s.M), [['P5', room('syS')]])] },
    P3: { kinds: [kind('room', t.lanes.roomWith(room('sy1')), [['P1', s.A]]), kind('travel', t.lanes.travelWith(s.O, branch('samyan'), branch('pinklao'), 30), [['T', room('pk1')]])] },
    T: { kinds: [kind('travel', t.lanes.travelWith(s.O, branch('pinklao'), branch('samyan'), 30), [['P3', room('sy1')]])] },
  };
}
/** The written panels name the same kinds and partners, in the same order, as the app's dayRelations (admin: no scope). */
function modelLinks(panels: Partial<Record<Key, Panel>>, m: Model) {
  for (const { key } of plan) expect.soft((panels[key]?.kinds ?? []).map(k => ({ kind: k.kind, keys: k.keys })), `the model links ${key} the same way`).toEqual(m.linked(key));
}
/** Short words for the check text: each kind's heading → its partner rows. */
const say = (p?: Panel) => p ? p.kinds.map(k => `"${k.heading}" → ${k.rows.map(r => `"${r}"`).join(', ')}`).join('; ') : 'none';

/** Assert one Linked meetings panel line by line (expect.soft: one run reports every difference). */
async function expectPanel(panel: Locator, expected: Panel | undefined, t: Copy, what: string) {
  if (!expected) { expect.soft(await panel.count(), `${what}: no Linked meetings`).toBe(0); return; }
  await expect(panel).toHaveCount(1);
  await expect.soft(panel.locator(':scope > .day-relations-title > [aria-hidden="true"]'), `${what}: title`).toHaveText(t.lanes.related);
  expect.soft(await panel.locator(':scope > .day-relations-kind').evaluateAll(els => els.map(el => el.getAttribute('data-kind'))), `${what}: kinds in order (no same-time line)`).toEqual(expected.kinds.map(k => k.kind));
  for (const k of expected.kinds) {
    const group = panel.locator(`:scope > .day-relations-kind[data-kind="${k.kind}"]`);
    await expect.soft(group.locator(':scope > p'), `${what}: ${k.kind} heading`).toHaveText(k.heading);
    await expect.soft(group.locator(':scope > ul > li'), `${what}: ${k.kind} partners`).toHaveText(k.rows);
  }
  expect.soft(await panel.locator(':scope > .day-relations-kind > button').count(), `${what}: no button outside the partner lists`).toBe(0);
}

/** The page width, and the right edge of every shown Linked meetings panel (none on PC and tablet). */
type Width = { view: string; scroll: number; width: number; panels: number; right: number };
async function measure(page: Page, view: string, widths: Width[]) {
  const m = await page.evaluate(() => {
    const panels = [...document.querySelectorAll<HTMLElement>('.day-relations')].filter(el => el.getClientRects().length > 0);
    return { scroll: document.documentElement.scrollWidth, width: innerWidth, panels: panels.length, right: Math.round(Math.max(0, ...panels.map(el => el.getBoundingClientRect().right))) };
  });
  widths.push({ view, ...m });
  expect.soft(m.scroll, `${view}: no sideways page scroll (scrollWidth ${m.scroll}, width ${m.width})`).toBeLessThanOrEqual(m.width + 1);
  expect.soft(m.right, `${view}: every Linked meetings panel ends inside the screen`).toBeLessThanOrEqual(m.width + 1);
  return m;
}
const widthsText = (widths: Width[]) => widths.map(w => `${w.view} ${w.scroll}/${w.width} px${w.panels ? `, ${w.panels} panels ending by ${w.right} px` : ''}`).join('; ');

/** A span bar's place inside its Same time group's span, as fractions of the span (measured from the drawn boxes). */
const barOf = (card: Locator) => card.locator('.day-lane-span').evaluate(span => {
  const s = span.getBoundingClientRect(), i = span.querySelector('i')!.getBoundingClientRect();
  return { start: (i.left - s.left) / s.width, size: i.width / s.width };
});
const near = (value: number, target: number, what: string) => expect.soft(Math.abs(value - target), `${what}: ${value.toFixed(3)} ≈ ${target.toFixed(3)}`).toBeLessThan(0.02);
const pct = (value: number) => `${Math.round(value * 100)}%`;

/** Staff calendar helpers for one test. */
function calendarPage(page: Page, t: Copy, f: Fixture) {
  const wide = () => (page.viewportSize()?.width ?? 0) >= 768;
  const viewButton = (name: string) => page.locator('.calendar-view-options').getByRole('button', { name, exact: true });
  const weekDate = page.locator('.week-filters input[type=date]');
  const dayDate = page.locator('.calendar-day-controls input[type=date]');
  const block = (key: Key) => page.locator(`.week-calendar:not([data-day-only]) .week-block[data-session-id="${f.id(key)}"]`);
  const fixtureBlocks = page.locator(`.week-calendar:not([data-day-only]) .week-block[data-session-id^="${sessionPrefix}"]`);
  const heading = (day: number) => page.locator('.week-grid-head .week-day-heading').nth(day);
  const list = page.locator('.week-day-list');
  const listHeader = list.locator('> header');
  const weekRow = (key: Key) => list.locator(`.week-list-meeting[data-session-id="${f.id(key)}"]`);
  const weekPanel = (key: Key) => list.locator(`.week-list-meeting[data-session-id="${f.id(key)}"] + .day-relations`);
  const agenda = page.locator('.dense-day-agenda');
  const dayRow = (key: Key) => agenda.locator(`.dense-day-session[data-session-id="${f.id(key)}"]`);
  const dayPanel = (key: Key) => agenda.locator(`.dense-day-session[data-session-id="${f.id(key)}"] + .day-relations`);
  const laneCard = (key: Key) => agenda.locator(`.day-lane-card[data-session-id="${f.id(key)}"]`);
  const lanePanel = (key: Key) => agenda.locator(`.day-lane-card[data-session-id="${f.id(key)}"] + .day-relations`);
  const switchView = (name: string) => agenda.locator('.day-view-switch').getByRole('button', { name, exact: true });
  const openWeek = async (base: '/admin' | '/teach', blocks: number) => {
    await page.goto(`${base}/calendar`);
    await viewButton(t.week.week).click();
    await expect(viewButton(t.week.week)).toHaveAttribute('aria-pressed', 'true');
    await weekDate.fill(f.day);
    await expect(weekDate).toHaveValue(f.day);
    await expect(fixtureBlocks).toHaveCount(blocks);
  };
  return { wide, viewButton, weekDate, dayDate, block, fixtureBlocks, heading, list, listHeader, weekRow, weekPanel, agenda, dayRow, dayPanel, laneCard, lanePanel, switchView, openWeek };
}

for (const locale of ['en', 'th'] as const) {
  // ---- 01-05, 08: admin on a phone ---------------------------------------------------------------------------------
  test(`${locale} admin phone: Linked meetings, partner focus, Same time, lanes and the Week list`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'crowded-phone', skipText);
    test.skip(info.project.name !== 'phone', 'Phone-only scenes (below 768 px); PC and tablet are step 07');
    test.setTimeout(300_000);
    const t = text(locale), f = crowdedFixture(info, locale), w = calendarPage(page, t, f), seen = new Set<string>(), widths: Width[] = [];
    const where = `admin (phone) → ${t.ops.tabs.calendar}`;
    f.cleanup();
    try {
      expect(f.foreignRows(), `no other demo meeting on ${f.day}`).toBe('0');
      f.create();
      const s = staffNames();
      const panels = adminPanels(t, f, s);
      const model = dayModel(t, f, s, locale);
      modelLinks(panels, model);
      const withPanel = plan.filter(m => panels[m.key]).length;
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.patches, seen);
      await w.openWeek('/admin', plan.length);
      expect(w.wide(), 'this test runs below 768 px').toBe(false);

      // 05 Week list: "Open Day view" in the list header; Linked meetings under each row with a clash or a link only.
      await expect(w.list.locator('.week-list-meeting').filter({ hasText: 'rvcp-' })).toHaveCount(plan.length);
      const openDay = w.listHeader.locator('.week-open-day');
      await expect(openDay).toBeVisible();
      await expect(openDay).toHaveText(t.week.openDay);
      for (const key of plan.map(m => m.key)) await expectPanel(w.weekPanel(key), panels[key], t, `05 Week list ${key}`);
      expect.soft(await w.list.locator('.day-relations').count(), `05 Week list: ${withPanel} Linked meetings boxes`).toBe(withPanel);
      expect.soft(await w.list.locator('.day-relations-kind[data-kind="same"]').count(), '05 Week list: no per-card same-time line').toBe(0);
      await measure(page, 'Week list', widths);
      await shot(page, info, locale, '05-week-open-day', 'Phone Week list: Linked meetings and "Open Day view"',
        `Location: ${where} → "${t.week.week}" → "${t.week.date}" ${f.day} (${named(f.day)}). Inspect: the list header "${t.week.list}" and the rows under it. Expected: the header carries the button "${t.week.openDay}" (shown below 768 px only); all ${plan.length} meetings are listed (counted); under ${f.code('P1')} ${f.time('P1')}, "${t.lanes.related}" says ${say(panels.P1)}; under ${f.code('P5')}: ${say(panels.P5)} (every line asserted); no card has a line counting the meetings at the same time or a button to them (counted 0); ${withPanel} boxes, and the cancelled ${f.code('K')} has none; no sideways scrolling (measured). ${evidence} ${f.patchNote}`,
        [{ loc: w.listHeader, label: `"${t.week.list}" with "${t.week.openDay}"` }, { loc: w.weekRow('P5'), label: `${f.code('P5')} ${f.time('P5')}` },
          { loc: w.weekPanel('P5'), label: `${f.code('P5')}: teacher overlap and shared room` }, { loc: w.weekRow('P1'), label: `${f.code('P1')} ${f.time('P1')}` },
          { loc: w.weekPanel('P1'), label: `${f.code('P1')}: room overlap, mixed` }]);
      await openDay.click();
      await expect(w.viewButton(t.week.day)).toHaveAttribute('aria-pressed', 'true');
      await expect(w.dayDate).toHaveValue(f.day);
      await expect.soft(w.dayDate, '"Open Day view" moves focus to the Day date').toBeFocused();

      // 01 Day → List: the crowded callout (by the model), the conflict count, and the exact lines under every card.
      const agenda = w.agenda;
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcp-' })).toHaveCount(plan.length);
      await expect(w.switchView(t.lanes.list)).toHaveAttribute('aria-pressed', 'true');
      // The fixture runs 4 at once (P5, X, P2, P1 at 10:00), so dayPeak must reach WEEK_CROWDED_COLUMNS and the callout shows.
      const callout = agenda.locator('.day-crowded-callout');
      expect(model.crowded, 'the model shows the crowded callout for the fixture day').toBeTruthy();
      const crowded = model.crowded!;
      await expect(callout).toBeVisible();
      await expect(callout.locator('p')).toHaveText(crowded);
      await expect(callout.locator('button')).toHaveText(t.lanes.seeTimes);
      await expect.soft(agenda.locator('.day-conflict-total'), 'Day counts P1, P3, P5 and X').toHaveText(t.lanes.conflicts(4));
      for (const key of plan.map(m => m.key)) await expectPanel(w.dayPanel(key), panels[key], t, `01 Day list ${key}`);
      expect.soft(await agenda.locator('.day-relations').count(), `01 Day list: ${withPanel} Linked meetings boxes`).toBe(withPanel);
      const roomPartner = w.dayPanel('P1').locator('[data-kind="room"] button.day-relations-partner');
      await expect.soft(roomPartner, 'the named partner is a button that says where it goes').toHaveAttribute('aria-label', `${t.lanes.goTo(f.code('P3'))} · ${f.time('P3')} · ${s.O}`);
      await measure(page, 'Day → List', widths);
      await shot(page, info, locale, '01-day-list-links', 'Phone Day list: Linked meetings name the other classes',
        `Location: same page → "${t.week.openDay}" → "${t.week.day}" ${f.day}, "${t.lanes.list}". Inspect: the space above the list and the "${t.lanes.related}" box under each card. Expected: ${calloutText(t, model)}; "${t.lanes.conflicts(4)}"; under each card, word for word (asserted): ${f.code('P4')}: ${say(panels.P4)}. ${f.code('P5')}: ${say(panels.P5)}. ${f.code('P1')}: ${say(panels.P1)}. ${f.code('P2')}: ${say(panels.P2)}. ${f.code('X')}: ${say(panels.X)}. ${f.code('P3')}: ${say(panels.P3)}. ${f.code('T')}: ${say(panels.T)}. No card counts the meetings at the same time or carries a button to them; the cancelled ${f.code('K')} has no box; no sideways scrolling (measured). ${evidence} ${f.patchNote}`,
        [{ loc: callout, label: `"${crowded}"` }, { loc: w.dayPanel('P4'), label: `${f.code('P4')}: shared room` },
          { loc: w.dayPanel('P5'), label: `${f.code('P5')}: teacher overlap, shared room` },
          { loc: w.dayPanel('P1'), label: `${f.code('P1')}: room overlap with ${f.code('P3')}, mixed with ${f.code('P2')}` },
          { loc: w.dayPanel('P2'), label: `${f.code('P2')}: mixed only` },
          { loc: w.dayPanel('P3'), label: `${f.code('P3')}: room overlap, branch travel 30 min` }, { loc: w.dayPanel('T'), label: `${f.code('T')}: branch travel` }]);

      // 02 Tap a named partner: focus moves to that partner's own card in the list (not the timeline block above it).
      await roomPartner.click();
      await expect.soft(w.dayRow('P3'), 'the partner\'s list card takes the focus').toBeFocused();
      const focus = await page.evaluate(() => { const el = document.activeElement; return { id: el?.getAttribute('data-session-id') ?? '', card: !!el?.matches('.dense-day-session[data-link-card]'), inAgenda: !!el?.closest('.dense-day-agenda') }; });
      expect.soft(focus, 'document.activeElement is P3\'s list card inside the Day agenda').toEqual({ id: f.id('P3'), card: true, inAgenda: true });
      await expect.soft(w.dayRow('P3'), 'the card is ringed for a moment').toHaveAttribute('data-link-target', 'true', { timeout: 1_000 });
      await shot(page, info, locale, '02-partner-focus', 'Phone Day list: a tap on a partner goes to its card',
        `Location: same list → under ${f.code('P1')}, "${t.lanes.roomWith(f.rooms.sy1.name)}" → tap "${f.code('P3')} · ${f.time('P3')} · ${s.O}". Inspect: the focused card. Expected: the page scrolls to ${f.code('P3')} ${f.time('P3')} and its list card has the keyboard focus (document.activeElement is the card with data-session-id ${f.id('P3')}, inside the Day agenda, checked); the card is ringed for 1.5 s (data-link-target, checked right after the tap; the ring may have faded in the picture, the focus outline stays); its own box names ${f.code('P1')} back. ${evidence} ${f.patchNote}`,
        [{ loc: w.dayRow('P3'), label: `${f.code('P3')} ${f.time('P3')}, focused` }, { loc: w.dayPanel('P3'), label: `${f.code('P3')}: room overlap with ${f.code('P1')}` }]);

      // 03 Same time (from the callout's button): the groups, headers and bars.
      await callout.locator('button').click();
      await expect(w.switchView(t.lanes.times)).toHaveAttribute('aria-pressed', 'true');
      await expect.soft(w.switchView(t.lanes.times), 'focus is on the Same time switch').toBeFocused();
      const lanes = await expectTimes(agenda, f, model, '03 Same time');
      const bars: { key: Key; got: Bar }[] = [];
      for (const lane of model.times) for (const [key, want] of Object.entries(lane.bars) as [Key, Bar][]) {
        const got = await barOf(w.laneCard(key));
        near(got.start, want.start, `${key} bar start`); near(got.size, want.size, `${key} bar size`);
        bars.push({ key, got });
      }
      expect.soft(await agenda.locator('.day-relations-kind[data-kind="same"]').count(), 'Same time has no same-time count lines').toBe(0);
      for (const key of ['P1', 'P3'] as const) await expectPanel(w.lanePanel(key), panels[key], t, `03 Same time ${key}`);
      await measure(page, 'Day → Same time', widths);
      // The group whose time is the day's busiest minute: its header says the callout's number.
      const first = model.times[0], busiestLane = model.times.findIndex(l => model.busiest && l.running === model.busiest.peak && l.atTime === model.busiest.atTime);
      expect.soft(busiestLane, `a Same time group sits at the callout's minute (${model.busiest?.atTime}) with its number`).toBeGreaterThanOrEqual(0);
      await shot(page, info, locale, '03-same-time', `Phone Day "${t.lanes.times}": meetings running at the same time, grouped, with span bars`,
        `Location: same Day → the callout's "${t.lanes.seeTimes}" (the same as "${t.lanes.times}"). Inspect: the view switch, the group headings and the bars. Expected: "${t.lanes.times}" is pressed and has the focus (checked); ${model.times.length} groups in this order, each heading (bold first line / second line) and its cards checked: ${groupsText(f, model)} (the cancelled ${f.code('K')} is drawn in its group but not counted); each first line counts every scheduled meeting running at that time across all groups (a meeting ending at that minute is not running), and the second line says how many start in the group and which earlier group the rest come from (checked against a count of the rows); the group at ${model.busiest?.atTime} says the callout's number ${model.busiest?.peak}; every card of a group with two or more scheduled meetings starting in it has a bar showing where it sits in the group's span (measured: ${bars.map(b => `${f.code(b.key)} from ${pct(b.got.start)} for ${pct(b.got.size)}`).join(', ')}); a group of one has no bar; the Linked meetings stay (room, mixed, travel) and no card counts the meetings at the same time (counted 0). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.times}" pressed` }, { loc: lanes.nth(0).locator('h3'), label: headText(first) },
          ...(busiestLane > 0 ? [{ loc: lanes.nth(busiestLane).locator('h3'), label: headText(model.times[busiestLane]) }] : []),
          ...bars.filter(b => b.key !== 'K').slice(0, 3).map(b => ({ loc: w.laneCard(b.key), label: `${f.code(b.key)} with its bar from ${pct(b.got.start)}` }))]);

      // 04 Rooms and 04b Teachers (Samyan): Linked meetings under the stacked lane cards; partners in other branches are
      // named with "hidden by filters" and open the meeting.
      await w.switchView(t.lanes.rooms).click();
      await expect(w.switchView(t.lanes.rooms)).toHaveAttribute('aria-pressed', 'true');
      await agenda.locator('.dense-day-controls select').first().selectOption('branch:samyan');
      const samyan = adminPanels(t, f, s, ['T', 'X']);
      await expect(w.laneCard('P1')).toBeVisible();
      await expect(w.laneCard('T')).toHaveCount(0);
      for (const key of ['P4', 'P5', 'P1', 'P2', 'P3'] as const) await expectPanel(w.lanePanel(key), samyan[key], t, `04 Rooms ${key}`);
      const travelHidden = w.lanePanel('P3').locator('[data-kind="travel"] button.day-relations-partner');
      await expect.soft(travelHidden, 'a partner hidden by the branch filter opens the meeting').toHaveAttribute('aria-label', `${t.lanes.openPartner(f.code('T'))} · ${f.time('T')} · ${f.rooms.pk1.name} · ${t.lanes.hiddenByFilters}`);
      const roomLane = agenda.locator('.day-lane-row').filter({ has: page.locator(`.day-lane-card[data-session-id="${f.id('P1')}"]`) });
      await expect(roomLane.locator('h3')).toContainText(f.rooms.sy1.name);
      await expect(roomLane.locator('h3 small')).toHaveText(t.lanes.sessionCount(2));
      await measure(page, 'Day → Rooms', widths);
      await shot(page, info, locale, '04-day-rooms', 'Phone Day "Rooms": stacked lanes with Linked meetings',
        `Location: same Day → "${t.lanes.rooms}" → "${t.dense.branch}" ${t.dense.branchNames['branch:samyan']}. Inspect: the ${f.rooms.sy1.name} lane. Expected: "${t.lanes.rooms}" pressed; the lane "${f.rooms.sy1.name}" says "${t.lanes.sessionCount(2)}" and holds ${f.code('P1')} and ${f.code('P3')} as cards one under another; under ${f.code('P1')}: ${say(samyan.P1)}; under ${f.code('P3')}: ${say(samyan.P3)}: ${f.code('T')} is in ${t.dense.branchNames['branch:pinklao']}, outside the filter, so its line says "${t.lanes.hiddenByFilters}" and opens the meeting (label "${t.lanes.openPartner(f.code('T'))} …", checked). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.rooms}" pressed` }, { loc: roomLane.locator('h3'), label: `"${f.rooms.sy1.name}" · "${t.lanes.sessionCount(2)}"` },
          { loc: w.lanePanel('P1'), label: `${f.code('P1')}: room overlap, mixed` }, { loc: w.lanePanel('P3'), label: `${f.code('P3')}: travel to ${f.code('T')}, "${t.lanes.hiddenByFilters}"` }]);

      await w.switchView(t.lanes.teachers).click();
      await expect(w.switchView(t.lanes.teachers)).toHaveAttribute('aria-pressed', 'true');
      await expect(w.laneCard('P5')).toBeVisible();
      for (const key of ['P4', 'P5', 'P1', 'P2', 'P3'] as const) await expectPanel(w.lanePanel(key), samyan[key], t, `04b Teachers ${key}`);
      const teacherLane = agenda.locator('.day-lane-row').filter({ has: page.locator(`.day-lane-card[data-session-id="${f.id('P5')}"]`) });
      await expect(teacherLane.locator('h3')).toContainText(s.M);
      await measure(page, 'Day → Teachers', widths);
      await shot(page, info, locale, '04b-day-teachers', 'Phone Day "Teachers": a teacher clash named across branches',
        `Location: same Day → "${t.lanes.teachers}" (${t.dense.branchNames['branch:samyan']} still chosen). Inspect: ${s.M}'s lane. Expected: "${t.lanes.teachers}" pressed; ${f.code('P5')} ${f.time('P5')} sits in ${s.M}'s lane; under it: ${say(samyan.P5)} (${f.code('X')} is in ${t.dense.branchNames['branch:eakamai']}, outside the filter). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.teachers}" pressed` }, { loc: teacherLane.locator('h3'), label: `${s.M}'s lane` },
          { loc: w.lanePanel('P5'), label: `${f.code('P5')}: teacher overlap with ${f.code('X')} ("${t.lanes.hiddenByFilters}"), shared room with ${f.code('P4')}` }]);

      // 08 No sideways scroll at 390 on every view: back to all branches, Same time once more, the lone 12:30 meeting;
      // and Same time falls back to List at 768 px or wider, with the focus on its switch moving to List.
      await agenda.locator('.dense-day-controls select').first().selectOption('');
      await w.switchView(t.lanes.list).click();
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcp-' })).toHaveCount(plan.length);
      await measure(page, 'Day → List (all branches)', widths);
      await w.switchView(t.lanes.times).click();
      await expectTimes(agenda, f, model, '08 Same time');
      await measure(page, 'Day → Same time (all branches)', widths);
      expect.soft(widths.length, 'every phone view measured').toBe(7);
      const phone = page.viewportSize()!;
      await w.switchView(t.lanes.times).focus();
      await page.setViewportSize({ width: 1024, height: phone.height });
      await expect.soft(w.switchView(t.lanes.list), 'at 1024 px Same time falls back to List').toHaveAttribute('aria-pressed', 'true');
      await expect.soft(w.switchView(t.lanes.list), 'the focus on the Same time switch moves to List').toBeFocused();
      await expect.soft(w.switchView(t.lanes.times), 'the Same time switch is hidden at 1024 px').toBeHidden();
      await page.setViewportSize(phone);
      await w.switchView(t.lanes.times).click();
      await expect(w.switchView(t.lanes.times)).toHaveAttribute('aria-pressed', 'true');
      const loneIndex = model.times.findIndex(l => l.keys.includes('T'));
      const lone = model.times[loneIndex];
      expect(lone?.keys, 'the model puts T in a group of its own').toEqual(['T']);
      await expectTimes(agenda, f, model, '08 Same time again');
      await expectPanel(w.lanePanel('T'), panels.T, t, '08 Same time T');
      await noHorizontalScroll(page, '08');
      const loneRow = agenda.locator('.day-lane-row').nth(loneIndex);
      await shot(page, info, locale, '08-no-sideways', 'Phone: no view scrolls sideways at 390 px',
        `Location: same Day → "${t.dense.branch}" ${t.dense.allBranches} → "${t.lanes.list}", then "${t.lanes.times}"; the window widened to 1024 px and back. Inspect: the group "${lone.label}" and the page edges. Expected: the group "${lone.label}" says ${headText(lone)} and has no bar; under ${f.code('T')}: ${say(panels.T)}; at 1024 px wide "${t.lanes.times}" falls back to "${t.lanes.list}", the focus moves from the "${t.lanes.times}" switch to "${t.lanes.list}" and "${t.lanes.times}" is hidden (checked, not pictured); on every view of this pack the page is no wider than the screen and every Linked meetings box ends inside it (measured page width / screen width: ${widthsText(widths)}). ${evidence} ${f.patchNote}`,
        [{ loc: loneRow.locator('h3'), label: headText(lone) }, { loc: w.laneCard('T'), label: `${f.code('T')} ${f.time('T')}` }, { loc: w.lanePanel('T'), label: `${f.code('T')}: branch travel` }]);
      expect.soft(seen.has(f.id('P3')) && seen.has(f.id('X')), 'the patched meetings came through the calendar read').toBe(true);
    } finally { f.cleanup(); }
  });

  // ---- 06: a teacher on a phone ------------------------------------------------------------------------------------
  test(`${locale} teacher phone: another teacher's meeting stays anonymous`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'crowded-phone', skipText);
    test.skip(info.project.name !== 'phone', 'Phone-only scenes (below 768 px)');
    test.setTimeout(240_000);
    const t = text(locale), f = crowdedFixture(info, locale), w = calendarPage(page, t, f), seen = new Set<string>();
    f.cleanup();
    try {
      expect(f.foreignRows(), `no other demo meeting on ${f.day}`).toBe('0');
      f.create();
      const s = staffNames();
      const mixed = t.lanes.mixedWith(t.edit.highestBadge);
      // Out-of-scope partners: one static "Other meetings not in this calendar" row per kind, after the named ones.
      const teacherPanels: Partial<Record<Key, Panel>> = {
        P1: { kinds: [{ kind: 'room', heading: t.lanes.roomWith(f.rooms.sy1.name), keys: [], rows: [t.lanes.otherMeeting] },
          { kind: 'mixed', heading: mixed, keys: ['P2'], rows: [`${f.code('P2')} · ${f.time('P2')} · ${f.rooms.sy2.name}`] }] },
        P2: { kinds: [{ kind: 'mixed', heading: mixed, keys: ['P1'], rows: [`${f.code('P1')} · ${f.time('P1')} · ${f.rooms.sy1.name}`] }] },
      };
      // Same time draws only the meetings the page passes in (the teacher's own); P3 is read only as clash context.
      const model = dayModel(t, f, s, locale, ownKeys);
      const ifCounted = dayModel(t, f, s, locale, [...ownKeys, 'P3']).times.find(l => l.keys.includes('P1'))!;
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await patchCalendarRead(page, f.patches, seen);
      await w.openWeek('/teach', ownKeys.length);
      expect.soft(seen.has(f.id('P3')), 'the RLS-scoped read returned P3 (class g, which Demo Teacher A teaches) as clash context').toBe(true);
      for (const key of plan.map(m => m.key).filter(key => !ownKeys.includes(key))) expect.soft(await w.weekRow(key).count(), `${key} is not listed`).toBe(0);
      /** Nothing of P3 but the one anonymous row inside a scope; and no code of a class the teacher has no part in, anywhere. */
      const privacy = async (scope: Locator, what: string) => {
        // The Room filter lists every room of the school (unchanged, not private), so its options are left out; the
        // teacher's note quotes the anonymous row's words, so it is left out of the count (its text is checked on its own).
        const shown = await scope.evaluate(el => { const copy = el.cloneNode(true) as HTMLElement; copy.querySelectorAll('select, .day-teacher-scope').forEach(s => s.remove()); return copy.textContent ?? ''; });
        expect.soft(shown.includes(f.code('P3')), `${what}: no ${f.code('P3')}`).toBe(false);
        expect.soft(shown.includes(f.time('P3')), `${what}: no ${f.time('P3')}`).toBe(false);
        expect.soft(shown.includes(f.rooms.sy3.name), `${what}: no ${f.rooms.sy3.name}`).toBe(false);
        expect.soft(shown.includes(s.O), `${what}: no "${s.O}"`).toBe(false);
        expect.soft(shown.split(t.lanes.otherMeeting).length - 1, `${what}: "${t.lanes.otherMeeting}" exactly once`).toBe(1);
        const html = await page.evaluate(() => document.body.innerHTML);
        for (const x of foreignClasses) expect.soft(html.includes(f.classes[x].code), `${what}: page HTML holds no ${f.classes[x].code}`).toBe(false);
      };

      // 06b Week list.
      for (const key of ownKeys) await expectPanel(w.weekPanel(key), teacherPanels[key], t, `06b Week list ${key}`);
      await expect(w.weekPanel('P1').locator('[data-kind="room"] .day-relations-partner[data-static="true"]')).toHaveText(t.lanes.otherMeeting);
      expect.soft(await w.weekPanel('P1').locator('[data-kind="room"] button').count(), 'the anonymous row is not a button').toBe(0);
      await expect(w.weekRow('P1').locator('.week-warning')).toHaveText(t.week.roomConflict);
      await privacy(w.list, '06b Week list');
      await noHorizontalScroll(page, '06b');
      await shot(page, info, locale, '06b-teacher-week', `Teacher phone Week list: "${t.lanes.otherMeeting}" only on the flagged card`,
        `Location: teacher demo.teacher.a@example.test (phone) → ${t.ops.tabs.calendar} → "${t.week.week}" → "${t.week.date}" ${f.day}. Inspect: the two rows and their Linked meetings. Expected: only ${s.A}'s ${ownKeys.length} meetings are listed (checked by id); ${f.code('P1')} carries "${t.week.roomConflict}" and under it: ${say(teacherPanels.P1)} (one plain-text row, not a button); ${f.code('P2')}: ${say(teacherPanels.P2)}; the list holds no ${f.code('P3')}, no ${f.time('P3')}, no ${f.rooms.sy3.name} and no "${s.O}", and "${t.lanes.otherMeeting}" appears once (checked); the page HTML holds none of ${foreignClasses.map(x => f.classes[x].code).join(', ')} (checked). ${evidence} ${f.patchNote}`,
        [{ loc: w.listHeader, label: `"${t.week.list}"` }, { loc: w.weekRow('P1'), label: `${f.code('P1')} "${t.week.roomConflict}"` },
          { loc: w.weekPanel('P1'), label: `"${t.lanes.otherMeeting}" and the mixed partner` }, { loc: w.weekPanel('P2'), label: `${f.code('P2')}: mixed only` }]);

      // 06 Day → List: the teacher's note under the scope line, the same lines, one conflict.
      await w.viewButton(t.week.day).click();
      await expect(w.dayDate).toHaveValue(f.day);
      const agenda = w.agenda;
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcp-' })).toHaveCount(ownKeys.length);
      const note = agenda.locator('.day-teacher-scope');
      await expect(note).toBeVisible();
      await expect(note).toHaveText(t.lanes.teacherScope);
      await expect(agenda.locator('.day-conflict-total')).toHaveText(t.lanes.conflicts(1));
      await expect(w.dayRow('P1').locator('.day-conflict')).toHaveText(t.lanes.roomConflict);
      for (const key of ownKeys) await expectPanel(w.dayPanel(key), teacherPanels[key], t, `06 Day list ${key}`);
      expect.soft(await agenda.locator('.day-crowded-callout').count(), 'the crowded callout follows the model on the teacher\'s own meetings').toBe(model.crowded ? 1 : 0);
      await privacy(agenda, '06 Day list');
      await noHorizontalScroll(page, '06');
      await shot(page, info, locale, '06-teacher-day', `Teacher phone Day list: the clash is "${t.lanes.otherMeeting}", nothing more`,
        `Location: same teacher → "${t.week.day}" ${f.day}, "${t.lanes.list}". Inspect: the note under the scope line, the conflict line and the Linked meetings. Expected: the note "${t.lanes.teacherScope}"; "${t.lanes.conflicts(1)}" and ${f.code('P1')} flagged "${t.lanes.roomConflict}"; under ${f.code('P1')}: ${say(teacherPanels.P1)}; under ${f.code('P2')}: ${say(teacherPanels.P2)}; ${calloutText(t, model)}; the Day agenda holds no ${f.code('P3')}, ${f.time('P3')}, ${f.rooms.sy3.name} or "${s.O}", and "${t.lanes.otherMeeting}" appears once outside the note (checked; ${f.code('P3')}'s branch is the same Samyan, so the branch cannot leak it); the page HTML holds none of ${foreignClasses.map(x => f.classes[x].code).join(', ')} (checked). ${evidence} ${f.patchNote}`,
        [{ loc: note, label: `"${t.lanes.teacherScope}"` }, { loc: agenda.locator('.day-conflict-total'), label: `"${t.lanes.conflicts(1)}"` },
          { loc: w.dayRow('P1'), label: `${f.code('P1')} "${t.lanes.roomConflict}"` }, { loc: w.dayPanel('P1'), label: `"${t.lanes.otherMeeting}"` }, { loc: w.dayPanel('P2'), label: `${f.code('P2')}: mixed only` }]);

      // 06c Same time: the groups count only the teacher's own meetings, never the other teacher's P3.
      await w.switchView(t.lanes.times).click();
      await expect(w.switchView(t.lanes.times)).toHaveAttribute('aria-pressed', 'true');
      const lanes = await expectTimes(agenda, f, model, '06c Same time');
      await privacy(agenda, '06c Same time');
      await noHorizontalScroll(page, '06c');
      await shot(page, info, locale, '06c-teacher-same-time', `Teacher phone "${t.lanes.times}": counts only the teacher's own meetings`,
        `Location: same Day → "${t.lanes.times}". Inspect: the group heading. Expected: ${model.times.length === 1 ? 'one group' : `${model.times.length} groups`} (counted): ${groupsText(f, model)}; the other teacher's ${f.code('P3')} 11:00–12:00 is not drawn and not counted (it would make "${ifCounted.label}" say ${headText(ifCounted)}); "${t.lanes.otherMeeting}" still appears once, under ${f.code('P1')}. ${evidence} ${f.patchNote}`,
        [{ loc: lanes.first().locator('h3'), label: headText(model.times[0]) }, { loc: w.laneCard('P1'), label: `${f.code('P1')}` }, { loc: w.lanePanel('P1'), label: `"${t.lanes.otherMeeting}"` }]);
    } finally { f.cleanup(); }
  });

  // ---- 07: the same day on PC and tablet, unchanged ----------------------------------------------------------------
  test(`${locale} PC and tablet: the same day without phone panels`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'crowded-phone', skipText);
    test.skip(info.project.name === 'phone', 'PC and tablet only (768 px and wider)');
    test.setTimeout(240_000);
    const t = text(locale), f = crowdedFixture(info, locale), w = calendarPage(page, t, f), seen = new Set<string>(), widths: Width[] = [];
    const device = info.project.name === 'tablet' ? 'tablet 834 px' : 'PC 1440 px';
    f.cleanup();
    try {
      expect(f.foreignRows(), `no other demo meeting on ${f.day}`).toBe('0');
      f.create();
      const s = staffNames();
      const panels = adminPanels(t, f, s);
      modelLinks(panels, dayModel(t, f, s, locale));
      const withPanel = plan.filter(m => panels[m.key]).length;
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.patches, seen);
      await w.openWeek('/admin', plan.length);
      expect(w.wide(), 'this test runs at 768 px or wider').toBe(true);

      // 07b Week: the grid; the list's "Open Day view" and its Linked meetings are rendered but not shown.
      await expect(page.locator('.week-time-grid')).toBeVisible();
      await expect(w.listHeader.locator('.week-open-day')).toHaveCount(1);
      await expect(w.listHeader.locator('.week-open-day')).toBeHidden();
      const weekPanels = await w.list.locator('.day-relations').count();
      expect.soft(weekPanels, `the Week list renders Linked meetings for the ${withPanel} meetings with a clash or a link`).toBe(withPanel);
      const weekWidth = await measure(page, 'Week', widths);
      expect.soft(weekWidth.panels, 'no Linked meetings shown on the Week').toBe(0);
      await revealInGrid([w.block('P4'), w.block('P1')]);
      await shot(page, info, locale, '07b-wide-week', `${info.project.name === 'tablet' ? 'Tablet' : 'PC'} Week: the crowded day as before`,
        `Location: admin (${device}) → ${t.ops.tabs.calendar} → "${t.week.week}" → "${t.week.date}" ${f.day}. Inspect: the Wednesday column and the list header below the grid. Expected: the Week grid as before; the list header has no "${t.week.openDay}" button (present in the page but hidden, checked) and none of the ${weekPanels} "${t.lanes.related}" boxes is shown (counted 0 visible); no sideways page scrolling (measured ${weekWidth.scroll}/${weekWidth.width} px). ${evidence} ${f.patchNote}`,
        [{ loc: w.heading(3), label: 'the Wednesday heading' }, { loc: w.block('P1'), label: `${f.code('P1')} ${f.time('P1')}` }, { loc: w.block('P5'), label: `${f.code('P5')} ${f.time('P5')}` }]);

      // 07 Day → List: three view buttons, no Same time, no callout, no panels.
      await w.viewButton(t.week.day).click();
      await expect(w.dayDate).toHaveValue(f.day);
      const agenda = w.agenda;
      await expect(agenda.locator('.dense-day-session').filter({ hasText: 'rvcp-' })).toHaveCount(plan.length);
      const switches = agenda.locator('.day-view-switch button');
      await expect(switches).toHaveCount(4);
      expect.soft(await agenda.locator('.day-view-switch button:visible').allInnerTexts(), 'three view buttons shown').toEqual([t.lanes.list, t.lanes.rooms, t.lanes.teachers]);
      await expect(w.switchView(t.lanes.times)).toBeHidden();
      await expect(agenda.locator('.day-crowded-callout')).toBeHidden();
      await expect.soft(agenda.locator('.day-conflict-total')).toHaveText(t.lanes.conflicts(4));
      const dayPanels = await agenda.locator('.day-relations').count();
      expect.soft(dayPanels, `the Day list renders Linked meetings for the ${withPanel} meetings with a clash or a link`).toBe(withPanel);
      const dayWidth = await measure(page, 'Day → List', widths);
      expect.soft(dayWidth.panels, 'no Linked meetings shown in Day').toBe(0);
      await shot(page, info, locale, '07-wide-day', `${info.project.name === 'tablet' ? 'Tablet' : 'PC'} Day list: no phone panels, no "${t.lanes.times}"`,
        `Location: same page → "${t.week.day}" ${f.day}, "${t.lanes.list}". Inspect: the view switch, the space above the list and the cards. Expected: the switch shows "${t.lanes.list}", "${t.lanes.rooms}", "${t.lanes.teachers}" only ("${t.lanes.times}" is hidden at 768 px and wider, checked); no crowded callout (hidden, checked); "${t.lanes.conflicts(4)}" as on the phone; the cards look as before, with none of the ${dayPanels} "${t.lanes.related}" boxes shown (counted 0 visible); no sideways page scrolling (measured ${dayWidth.scroll}/${dayWidth.width} px). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.list}" · "${t.lanes.rooms}" · "${t.lanes.teachers}"` }, { loc: agenda.locator('.day-conflict-total'), label: `"${t.lanes.conflicts(4)}"` },
          { loc: w.dayRow('P1'), label: `${f.code('P1')} ${f.time('P1')}` }, { loc: w.dayRow('P3'), label: `${f.code('P3')} ${f.time('P3')}` }]);

      // 07c Rooms: the side-by-side lanes, no panels.
      await w.switchView(t.lanes.rooms).click();
      await expect(w.switchView(t.lanes.rooms)).toHaveAttribute('aria-pressed', 'true');
      await agenda.locator('.dense-day-controls select').first().selectOption('branch:samyan');
      await expect(w.laneCard('P1')).toBeVisible();
      await expect(agenda.locator('.day-lanes-axis')).toBeVisible();
      const roomsWidth = await measure(page, 'Day → Rooms', widths);
      expect.soft(roomsWidth.panels, 'no Linked meetings shown in Rooms').toBe(0);
      await w.laneCard('P1').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '07c-wide-rooms', `${info.project.name === 'tablet' ? 'Tablet' : 'PC'} Day "Rooms": the time-axis lanes as before`,
        `Location: same Day → "${t.lanes.rooms}" → "${t.dense.branch}" ${t.dense.branchNames['branch:samyan']}. Inspect: the lanes. Expected: the time axis and side-by-side room lanes as before (the axis is shown, checked); no "${t.lanes.related}" box is shown (counted 0 visible); no sideways page scrolling (measured ${roomsWidth.scroll}/${roomsWidth.width} px; the lanes scroll inside their own box). ${evidence} ${f.patchNote}`,
        [{ loc: agenda.locator('.day-view-switch'), label: `"${t.lanes.rooms}" pressed` }, { loc: w.laneCard('P1'), label: `${f.code('P1')} in ${f.rooms.sy1.name}` }]);
    } finally { f.cleanup(); }
  });
}
