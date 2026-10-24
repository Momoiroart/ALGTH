import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { buildDayLanes, buildSafeDay, dayConflicts, dayPeak, dayRelations, overlapGroups } from './dayLanesModel';
import { DayRelationList, goToMeeting, type DayRelationContext } from './DayRelations';
import { DayLanes } from './DayLanes';
import { DenseDayAgenda } from './DenseDayAgenda';
import { WeekCalendar } from './WeekCalendar';

// Crowded day on phones (Owner, 9 Oct 05:54): synthetic day 2027-06-09, all names invented.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const day = '2027-06-09';
const at = (clock: string) => `${day}T${clock}:00+07:00`;
const rooms = [
  { id: uuid(301), name: 'SY-1', branch: 'Samyan', active: true }, { id: uuid(302), name: 'SY-2', branch: 'Samyan', active: true, allow_shared: true },
  { id: uuid(303), name: 'SY-3', branch: 'Samyan', active: true }, { id: uuid(311), name: 'PK-1', branch: 'Pinklao', active: true },
  { id: uuid(321), name: 'EK-1', branch: 'Eakamai', active: true },
];
const teacherA = uuid(201), other = uuid(202), admin = uuid(203);
const profiles = [{ id: teacherA, display_name: 'Teacher A' }, { id: other, display_name: 'Teacher Other' }, { id: admin, display_name: 'Admin A' }];
const meeting = (n: number, code: string, teacher: string, room: number, from: string, to: string, extra: Record<string, unknown> = {}) =>
  ({ id: uuid(n), class_id: uuid(100 + n), teacher_id: teacher, room_id: uuid(room), starts_at: at(from), ends_at: at(to), status: 'scheduled', code, ...extra });
const rows = [
  meeting(1, 'a-3', teacherA, 301, '10:00', '12:00', { mixed_group_id: 'G', mixed_pay_mode: 'highest' }),
  meeting(2, 'f-3', teacherA, 302, '10:00', '11:30', { mixed_group_id: 'G', mixed_pay_mode: 'highest' }),
  meeting(3, 'g-3', other, 301, '11:00', '12:00'),
  meeting(4, 'b-3', other, 311, '10:00', '11:00'),
  meeting(5, 'c-3', admin, 321, '10:30', '11:30'),
  meeting(6, 'e-3', other, 303, '10:00', '11:00', { status: 'cancelled' }),
];
const sessions = rows.map(({ code: _, ...row }) => row);
const classes = rows.map(row => ({ id: row.class_id, code: row.code, name: 'CHILD_CANARY' }));
const input = { sessions, classes, profiles, rooms, selectedDate: day, locale: 'en' as const };
const entries = buildSafeDay(input);
const id = (code: string) => entries.find(entry => entry.classCode === code)!.session.id;
const relations = dayRelations(entries);
const rel = (code: string) => relations.get(id(code))!;

describe('dayRelations: who is linked to whom', () => {
  it('names each relation once, clashes first', () => {
    expect(rel('a-3')).toMatchObject({ room: [id('g-3')], mixed: [id('f-3')], teacher: [], travel: [] });
    expect(rel('a-3').overlap.sort()).toEqual([id('b-3'), id('c-3')].sort());
    expect(rel('f-3').mixed).toEqual([id('a-3')]);
    expect(rel('g-3')).toMatchObject({ room: [id('a-3')], travel: [{ id: id('b-3'), minutes: 0 }] });
    expect(rel('b-3').travel).toEqual([{ id: id('g-3'), minutes: 0 }]);
    // A cancelled meeting has no links and is nobody's partner.
    expect(Object.values(rel('e-3')).every(list => list.length === 0)).toBe(true);
    for (const r of relations.values()) for (const list of Object.values(r)) expect(JSON.stringify(list)).not.toContain(id('e-3'));
    for (const [, r] of relations) {
      const ids = [...r.room, ...r.teacher, ...r.mixed, ...r.shared, ...r.overlap];
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('agrees with the conflict flags on every card', () => {
    const flags = dayConflicts(entries);
    for (const entry of entries) {
      const r = relations.get(entry.session.id)!, f = flags.get(entry.session.id)!;
      expect(r.room.length > 0, entry.classCode).toBe(f.room);
      expect(r.teacher.length > 0 || r.room.some(partner => entries.find(e => e.session.id === partner)!.teacherId === entry.teacherId), entry.classCode).toBe(f.teacher);
    }
  });
  it('travel: same teacher, two physical branches, 0 to 120 minutes apart; never online or a different teacher', () => {
    const pair = (gap: number, branchB = 311, teacher = teacherA) => {
      const end = 720, start = end + gap, clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const list = buildSafeDay({ ...input, sessions: [{ ...sessions[0], mixed_group_id: null }, { ...sessions[3], id: uuid(90), teacher_id: teacher, room_id: uuid(branchB), starts_at: at(clock(start)), ends_at: at(clock(start + 60)) }] });
      return dayRelations(list).get(sessions[0].id)!.travel;
    };
    expect(pair(60).map(t => t.minutes)).toEqual([60]);
    expect(pair(120).map(t => t.minutes)).toEqual([120]);
    expect(pair(121)).toEqual([]);
    expect(pair(30, 302)).toEqual([]); // the same branch
    expect(pair(30, 311, other)).toEqual([]);
  });
  it('one pair with the same room and the same teacher is said once, under the room; a shared room with the same teacher, under the teacher', () => {
    const both = buildSafeDay({ ...input, sessions: [{ ...sessions[3], id: uuid(94) }, { ...sessions[4], id: uuid(95), teacher_id: other, room_id: uuid(311) }] });
    const r = dayRelations(both);
    expect(r.get(uuid(94))).toMatchObject({ room: [uuid(95)], teacher: [] });
    const shared = buildSafeDay({ ...input, sessions: [{ ...sessions[3], id: uuid(96), room_id: uuid(302) }, { ...sessions[4], id: uuid(97), teacher_id: other, room_id: uuid(302) }] });
    const rs = dayRelations(shared);
    expect(rs.get(uuid(96))).toMatchObject({ teacher: [uuid(97)], shared: [] });
    const flags = dayConflicts(shared);
    expect(flags.get(uuid(96))).toMatchObject({ teacher: true, shared: true });
  });
  it('a shared room is a link, not a clash', () => {
    const list = buildSafeDay({ ...input, sessions: [{ ...sessions[3], id: uuid(91), room_id: uuid(302) }, { ...sessions[4], id: uuid(92), room_id: uuid(302) }] });
    const r = dayRelations(list);
    expect(r.get(uuid(91))!.shared).toEqual([uuid(92)]);
    expect(r.get(uuid(91))!.room).toEqual([]);
  });
});

describe('Same time groups', () => {
  const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  // Synthetic meetings from minutes after midnight, each in its own room and with its own teacher.
  const day_ = (spans: [number, number][]) => buildSafeDay({ ...input, sessions: spans.map(([from, to], n) =>
    ({ ...sessions[3], id: uuid(700 + n), class_id: uuid(800 + n), room_id: uuid(900 + n), teacher_id: uuid(1000 + n), starts_at: at(clock(from)), ends_at: at(clock(to)) })) });
  // The true number running at a minute, counted the slow way.
  const runningAt = (list: ReturnType<typeof buildSafeDay>, time: string) => list.filter(e => e.session.status === 'scheduled'
    && Date.parse(e.session.starts_at) <= Date.parse(at(time)) && Date.parse(at(time)) < Date.parse(e.session.ends_at)).length;

  it('groups meetings that all run at one moment, gives the true number running then, and keeps a cancelled one inside', () => {
    const { groups, byId } = overlapGroups(entries, day);
    // b, f, a and c all run at 10:30; g starts at 11:00, when b has ended, so it opens the next group.
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ startTime: '10:00', endTime: '12:00', atTime: '10:30', running: 4, here: 4, earlier: [] });
    // At 11:00, a, f and c of the first group are still on: 4 running, 1 starts in this group.
    expect(groups[1]).toMatchObject({ startTime: '11:00', endTime: '12:00', ids: [id('g-3')], atTime: '11:00', running: 4, here: 1, earlier: ['10:00–12:00'] });
    // The cancelled e (10:00–11:00) contains the first group's time, 10:30.
    expect(byId.get(id('e-3'))).toBe(groups[0].key);
  });
  // Relief 9 Oct 07:33 B1: chaining every overlap made a busy Saturday one group from 09:00 to 19:15.
  it('splits a long chained day into groups whose meetings all run at the group’s time', () => {
    const chain = day_(Array.from({ length: 12 }, (_, n) => [9 * 60 + n * 45, 9 * 60 + n * 45 + 90]));
    const { groups } = overlapGroups(chain, day);
    expect(groups.length).toBeGreaterThan(1);
    expect(groups.reduce((n, g) => n + g.ids.length, 0)).toBe(12);
    for (const g of groups) {
      const moment = Date.parse(at(g.atTime));
      for (const gid of g.ids) {
        const e = chain.find(entry => entry.session.id === gid)!;
        expect(Date.parse(e.session.starts_at) <= moment && moment < Date.parse(e.session.ends_at), `${g.key} ${gid}`).toBe(true);
      }
      expect(g.here).toBe(g.ids.length);
      expect(g.running).toBe(runningAt(chain, g.atTime));
    }
  });
  // Relief 08:35 B5: the callout is the day's real peak, never a group's size.
  it('the busiest minute: 5 meetings from 10:00 to 10:50 give "4 at 10:50"', () => {
    const five = day_([[600, 630], [600, 660], [620, 680], [640, 700], [650, 710]]);
    expect(dayPeak(five, day)).toMatchObject({ peak: 4, atTime: '10:50' });
    // The groups are 3 and 2, so a group's size would have said 3 and shown no callout.
    expect(overlapGroups(five, day).groups.map(g => g.ids.length)).toEqual([3, 2]);
    const html = renderToStaticMarkup(createElement(DenseDayAgenda, { ...input, sessions: five.map(e => e.session), allSessions: five.map(e => e.session), onSelectSession: vi.fn() }));
    expect(html).toContain('Crowded: 4 meetings at once at 10:50.');
  });
  it('15 staggered meetings: 9 at once at 10:30, and every header gives the true number at its time', () => {
    const fifteen = day_(Array.from({ length: 15 }, (_, n) => [9 * 60 + 10 + n * 10, 9 * 60 + 10 + n * 10 + 90]));
    expect(dayPeak(fifteen, day)).toMatchObject({ peak: 9, atTime: '10:30' });
    const { groups } = overlapGroups(fifteen, day);
    for (const g of groups) {
      expect(g.running, g.key).toBe(runningAt(fifteen, g.atTime));
      expect(g.here + (g.running - g.here)).toBe(g.running);
    }
    expect(groups[1]).toMatchObject({ atTime: '11:30', running: 9, here: 6, earlier: ['09:10–12:00'] });
    const html = renderToStaticMarkup(createElement(DayLanes, { entries: fifteen, day, mode: 'times', scale: 2, locale: 'en', conflicts: dayConflicts(fifteen), onSelect: vi.fn(), report: () => null }));
    expect(html).toContain('<strong class="day-lane-now">10:30 · 9 meetings running</strong><small>09:10–12:00</small>');
    expect(html).toContain('<strong class="day-lane-now">11:30 · 9 meetings running</strong><small>10:40–13:00 · 6 start here, 3 from 09:10–12:00</small>');
  });
  it('a long meeting under short ones is named by its group in every later header', () => {
    const long = day_([[540, 1080], [540, 600], [600, 660], [660, 720]]);
    const { groups } = overlapGroups(long, day);
    expect(groups.map(g => [g.atTime, g.running, g.here, g.earlier.join(',')])).toEqual([['09:00', 2, 2, ''], ['10:00', 2, 1, '09:00–18:00'], ['11:00', 2, 1, '09:00–18:00']]);
  });
  it('a cancelled meeting joins the group whose time it contains, or else the nearest', () => {
    const list = day_([[540, 600], [545, 600], [720, 780], [725, 780], [700, 710], [550, 560]]);
    const cancelled = list.map(e => (e.session.id === uuid(704) || e.session.id === uuid(705) ? { ...e, session: { ...e.session, status: 'cancelled' } } : e));
    const { groups, byId } = overlapGroups(cancelled, day);
    expect(groups.map(g => g.atTime)).toEqual(['09:05', '12:05']);
    // 11:40–11:50 contains neither time; 12:05 is nearer than 09:05. 09:10–09:20 contains neither; 09:05 is nearer.
    expect(byId.get(uuid(704))).toBe(groups[1].key);
    expect(byId.get(uuid(705))).toBe(groups[0].key);
  });
  it('splits meetings that only touch, and lanes come in time order, with the time and count first', () => {
    const list = buildSafeDay({ ...input, sessions: [sessions[3], { ...sessions[4], id: uuid(93), starts_at: at('11:00'), ends_at: at('12:00') }] });
    expect(overlapGroups(list, day).groups.map(g => `${g.startTime}-${g.endTime}`)).toEqual(['10:00-11:00', '11:00-12:00']);
    const lanes = buildDayLanes(entries, day, 'times').lanes;
    expect(lanes[0]).toMatchObject({ label: '10:00–12:00', sameTime: { atTime: '10:30', running: 4, here: 4 } });
    const heads = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(DayLanes, { entries, day, mode: 'times', scale: 2, locale, conflicts: dayConflicts(entries), onSelect: vi.fn(), report: () => null }));
    expect(heads('en')).toContain('<strong class="day-lane-now">10:30 · 4 meetings running</strong><small>10:00–12:00</small>');
    expect(heads('en')).toContain('<strong class="day-lane-now">11:00 · 4 meetings running</strong><small>11:00–12:00 · 1 starts here, 3 from 10:00–12:00</small>');
    expect(heads('th')).toContain('<strong class="day-lane-now">11:00 น. · เรียนพร้อมกัน 4 คาบ</strong><small>11:00–12:00 · เริ่มในกลุ่มนี้ 1 คาบ อีก 3 คาบจากกลุ่ม 10:00–12:00</small>');
    const css = readFileSync(new URL('./day-lanes.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.day-lane-label \.day-lane-now \{[^}]*font-size:1rem/);
  });
});

const context = (extra: Partial<DayRelationContext> = {}): DayRelationContext => ({
  relations, byId: new Map(entries.map(e => [e.session.id, e])), shown: new Set(entries.map(e => e.session.id)), onGoTo: vi.fn(), onOpen: vi.fn(), ...extra,
});
const panel = (code: string, extra: Partial<DayRelationContext> = {}, locale: 'en' | 'th' = 'en') =>
  renderToStaticMarkup(createElement(DayRelationList, { entry: entries.find(e => e.classCode === code)!, context: context(extra), locale }));

describe('the Linked meetings panel', () => {
  it('names the other class, its time and its room or teacher', () => {
    const html = panel('a-3');
    expect(html).toContain('Room overlap in SY-1 with');
    expect(html).toContain('g-3 · 11:00–12:00 · Teacher Other');
    expect(html).toContain('Mixed · highest once, together with');
    expect(html).toContain('f-3 · 10:00–11:30');
    expect(html).toContain('aria-label="Go to g-3 · 11:00–12:00 · Teacher Other"');
    expect(panel('g-3')).toContain('Branch travel: Teacher Other, Samyan ↔ Pinklao, 0 min apart');
    expect(panel('e-3')).toBe('');
    // Classes that only run at the same time are the Same time view's: no row, count or button here (Relief 07:33 B3).
    expect(html).not.toContain('b-3 ·');
    expect(html).not.toContain('<button type="button" class="day-relations-partner">See');
    expect(html).not.toContain('CHILD_CANARY');
  });
  it('a partner hidden by filters opens it; one outside the role scope is never named', () => {
    const hidden = panel('a-3', { shown: new Set([id('a-3')]), openable: new Set([id('g-3')]) });
    expect(hidden).toContain('Open g-3');
    expect(hidden).toMatch(/<em><span aria-hidden="true"> · <\/span>hidden by filters<\/em>/);
    const outside = panel('a-3', { shown: new Set([id('a-3')]), scope: new Set([id('a-3'), id('f-3')]) });
    expect(outside).toContain('Other meetings not in this calendar');
    expect(outside).not.toContain('g-3');
    expect(outside).not.toContain('Teacher Other');
    expect(outside).not.toContain('b-3');
  });
  // Relief 07:33 P3: one static row per kind, whatever the number of hidden meetings, so their count is not shown either.
  it('two clashes outside the role scope are one row', () => {
    const second = { ...sessions[2], id: uuid(98), class_id: uuid(198), starts_at: at('10:30'), ends_at: at('11:30') };
    const list = buildSafeDay({ ...input, sessions: [...sessions, second], classes: [...classes, { id: uuid(198), code: 'h-3', name: 'CHILD_CANARY' }] });
    const mine = list.find(e => e.classCode === 'a-3')!;
    const r = dayRelations(list);
    expect(r.get(mine.session.id)!.room.length).toBe(2);
    const html = renderToStaticMarkup(createElement(DayRelationList, { entry: mine, locale: 'en',
      context: { ...context(), relations: r, byId: new Map(list.map(e => [e.session.id, e])), scope: new Set([mine.session.id]), shown: new Set([mine.session.id]) } }));
    expect(html.match(/Other meetings not in this calendar/g)).toHaveLength(1);
    expect(html).not.toContain('h-3');
  });
  it('a teacher learns nothing about another teacher’s meeting that only overlaps in time', () => {
    const mine = meeting(10, 'k-1', teacherA, 301, '10:00', '11:00');
    const theirs = [meeting(11, 'x-1', other, 311, '10:00', '11:00'), meeting(12, 'x-2', admin, 321, '10:15', '11:15'), meeting(13, 'x-3', other, 303, '10:30', '11:30')];
    const list = buildSafeDay({ ...input, sessions: [mine, ...theirs].map(({ code: _, ...row }) => row), classes: [mine, ...theirs].map(row => ({ id: row.class_id, code: row.code })) });
    const html = renderToStaticMarkup(createElement(DayRelationList, { entry: list.find(e => e.classCode === 'k-1')!, locale: 'en',
      context: { ...context(), relations: dayRelations(list), byId: new Map(list.map(e => [e.session.id, e])), scope: new Set([mine.id]), shown: new Set([mine.id]) } }));
    expect(html).toBe('');
  });
  it('shows no panel for meetings that only run at the same time', () => {
    const many = buildSafeDay({ ...input, sessions: Array.from({ length: 6 }, (_, n) => ({ ...sessions[3], id: uuid(400 + n), class_id: uuid(100 + n), teacher_id: uuid(500 + n), room_id: uuid(600 + n) })) });
    const base = { ...context(), relations: dayRelations(many), byId: new Map(many.map(e => [e.session.id, e])), shown: new Set<string>() };
    expect(renderToStaticMarkup(createElement(DayRelationList, { entry: many[0], context: base, locale: 'en' }))).toBe('');
  });
  it('speaks Thai', () => {
    const html = panel('a-3', {}, 'th');
    expect(html).toContain('ซ้อนเวลากับ');
    expect(html).toContain('คลาสผสม · จ่ายสูงสุดครั้งเดียว ร่วมกับ');
  });
  it('jumps to a card: scrolls it to the centre, focuses it and marks it for a moment', () => {
    const card = { scrollIntoView: vi.fn(), focus: vi.fn(), dataset: {} as Record<string, string> };
    const asked: string[] = [];
    expect(goToMeeting({ querySelector: (selector: string) => { asked.push(selector); return card; } }, 'x', true)).toBe(true);
    // Only a card that carries Linked meetings: Day view's timeline above the list has the same ids (review of 9bddeb3d).
    expect(asked).toEqual(['[data-link-card][data-session-id="x"]']);
    expect(card.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'auto' });
    expect(card.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(card.dataset.linkTarget).toBe('true');
    expect(goToMeeting(null, 'x')).toBe(false);
  });
});

describe('on the Day and Week views', () => {
  const agenda = (extra: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(DenseDayAgenda, { ...input, allSessions: sessions, onSelectSession: vi.fn(), ...extra }));
  it('Day: a fourth, phone-only Same time view; every list row has its panel; a crowded day points to Same time', () => {
    const html = agenda();
    expect(html).toMatch(/<button type="button" class="day-view-phone" aria-pressed="false">Same time<\/button>/);
    for (const entry of entries) expect(html).toContain(`data-link-card="true" data-session-id="${entry.session.id}"`);
    expect(html).toContain('class="day-relations"');
    expect(html).toContain('Crowded: 4 meetings at once at 10:30.');
    expect(html).toContain(dayLanesEn.teacherScope);
    expect(agenda({ admin: false })).toContain(dayLanesEn.teacherScope);
  });
  it('Week: the list names partners and offers Day view', () => {
    const html = renderToStaticMarkup(createElement(WeekCalendar, { ...input, filters: {}, onFilters: vi.fn(), onDate: vi.fn(), onOpenDay: vi.fn(), onSelect: vi.fn() }));
    expect(html).toContain('class="week-open-day"');
    expect(html).toMatch(/<\/button><div class="day-relations">/);
    expect(html).toContain('g-3 · 11:00–12:00');
  });
  it('phones only: the new parts are hidden at 768 px and wider, and every partner row is a full touch target', () => {
    const lanes = readFileSync(new URL('./day-lanes.css', import.meta.url), 'utf8');
    const rel = readFileSync(new URL('./day-relations.css', import.meta.url), 'utf8');
    expect(lanes).not.toContain('639px');
    expect(lanes).toContain('@media(max-width:767px)');
    expect(lanes).toMatch(/\.day-view-switch > \.day-view-phone:not\(\[aria-pressed=true\]\), \.day-help-phone, \.day-crowded-callout, \.day-teacher-scope \{ display:none; \}/);
    expect(rel.split('@media')[0]).toContain('.day-relations { display:none; }');
    // The phone rule must match the hiding rule's specificity, or Same time never shows (found in the harness).
    expect(lanes.slice(lanes.lastIndexOf('@media(max-width:767px)'))).toContain('.day-view-switch > .day-view-phone:not([aria-pressed=true]) { display:inline-block; }');
    expect(rel).toMatch(/\.ops-page \.day-relations-partner, \.day-relations-partner \{[^}]*min-block-size:44px/);
    const week = readFileSync(new URL('./week-calendar.css', import.meta.url), 'utf8');
    // Hidden at 768 px and wider: the rule must beat .week-controls button (display:inline-flex).
    expect(week).toContain('.week-controls .week-open-day { display:none; }');
  });
  it('copy: the same keys in English and Thai', () => {
    expect(Object.keys(dayLanesTh).sort()).toEqual(Object.keys(dayLanesEn).sort());
  });
});
