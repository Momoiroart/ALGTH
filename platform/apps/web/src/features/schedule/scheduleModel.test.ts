import { describe, expect, it } from 'vitest';
import { buildScheduleWeek, moveScheduleWeek, scheduleListDays, scheduleWeekDays, sessionState, sessionTone,weekAnchor, weekReadRange, SCHEDULE_SCALE, type ScheduleRoom, type ScheduleSession } from './scheduleModel';

// The week timetable of a parent's child or a learner (Owner 5-6 Oct). Synthetic values only. October 2026: the 4th
// and the 11th are Sundays, the 10th is a Saturday. Every time below is written in Bangkok time (+07:00).
const meeting = (id: string, from: string, to: string, extra: Partial<ScheduleSession> = {}): ScheduleSession =>
  ({ id, class_id: 'class-a', starts_at: `${from}:00+07:00`, ends_at: `${to}:00+07:00`, status: 'scheduled', kind: 'weekly', room_id: null, ...extra });
const rooms: ScheduleRoom[] = [
  { id: 'room-sy', name: 'SY1', branch: 'Samyan' }, { id: 'room-pk', name: 'PK1', branch: 'pinklao' }, { id: 'room-ek', name: 'EK1', branch: 'Ekkamai' },
  { id: 'room-on', name: 'Online 1', branch: 'Online' }, { id: 'room-cm', name: 'CM1', branch: 'Chiang Mai' }, { id: 'room-none', name: 'Hall', branch: '' }, { id: 'room-null', name: 'Lab', branch: null },
];
const week = (sessions: ScheduleSession[], date = '2026-10-07') => buildScheduleWeek(sessions, rooms, date);
const day = (sessions: ScheduleSession[], date: string, anchor = '2026-10-07') => week(sessions, anchor).days.find(item => item.date === date)!;
const ids = (cards: { session: ScheduleSession }[]) => cards.map(card => card.session.id);

// Monday first since 13 Nov (Relief run-now C2: the Month grid already starts on Monday, as Thai schools do).
describe('the week: Monday to Sunday in Bangkok time', () => {
  it('holds the seven days from Monday, whichever day of it is asked for', () => {
    const days = ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11'];
    for (const date of days) expect(scheduleWeekDays(date), date).toEqual(days);
    expect(week([]).days.map(item => item.date)).toEqual(days);
  });
  it('Sunday is the last day of its week and the Monday after it starts the next one', () => {
    expect(scheduleWeekDays('2026-10-11')[6]).toBe('2026-10-11');
    expect(scheduleWeekDays('2026-10-12')[0]).toBe('2026-10-12');
    // 00:30 on Monday the 12th in Bangkok is still Sunday the 11th in UTC: it belongs to the next week.
    const early = meeting('early', '2026-10-12T00:30', '2026-10-12T01:30');
    expect(Date.parse(early.starts_at)).toBe(Date.parse('2026-10-11T17:30:00Z'));
    expect(week([early], '2026-10-11').count).toBe(0);
    expect(ids(day([early], '2026-10-12', '2026-10-12').cards)).toEqual(['early']);
    expect(day([early], '2026-10-12', '2026-10-12').cards[0]).toMatchObject({ start: 30, end: 90 });
    // 23:30 on Sunday the 11th stays in this week, on Sunday.
    const late = meeting('late', '2026-10-11T23:00', '2026-10-11T23:30');
    expect(ids(day([late], '2026-10-11').cards)).toEqual(['late']);
    expect(week([late], '2026-10-12').count).toBe(0);
  });
  it('moves a whole week, keeping the weekday, and stops at the edge of the calendar', () => {
    expect(moveScheduleWeek('2026-10-07', 1)).toBe('2026-10-14');
    expect(moveScheduleWeek('2026-10-07', -1)).toBe('2026-09-30');
    expect(moveScheduleWeek('2100-12-30', 1)).toBe('');
    expect(moveScheduleWeek('1970-01-01', -1)).toBe('');
  });
  it('reads from one day before the week (a class that began on Sunday night) up to the end of Sunday', () => {
    expect(weekReadRange('2026-10-07')).toEqual({ from: '2026-10-03T17:00:00.000Z', to: '2026-10-11T17:00:00.000Z' });
    expect(weekReadRange('2026-10-05')).toEqual(weekReadRange('2026-10-11'));
  });
  it('opens Week on today when coming from this month, else on the month’s first day', () => {
    expect(weekAnchor(2026, 9, '2026-10-07')).toBe('2026-10-07');
    expect(weekAnchor(2026, 10, '2026-10-07')).toBe('2026-11-01');
    expect(weekAnchor(2027, 0, '2026-10-07')).toBe('2027-01-01');
    // A month outside the supported calendar: stay on today.
    expect(weekAnchor(2101, 0, '2026-10-07')).toBe('2026-10-07');
  });
});

describe('blocks as long as the class', () => {
  it('keeps the true start and end in minutes, with no minimum length', () => {
    const cards = day([meeting('long', '2026-10-05T17:00', '2026-10-05T18:30'), meeting('short', '2026-10-05T09:15', '2026-10-05T09:35')], '2026-10-05').cards;
    expect(cards.map(card => [card.session.id, card.start, card.end])).toEqual([['short', 555, 575], ['long', 1020, 1110]]);
    expect(cards.map(card => (card.end - card.start) * SCHEDULE_SCALE)).toEqual([30, 135]);
  });
  it('a class across midnight is on both days, cut at midnight, and says which way it continues', () => {
    const night = meeting('night', '2026-10-06T23:00', '2026-10-07T01:00');
    expect(day([night], '2026-10-06').cards[0]).toMatchObject({ start: 1380, end: 1440, startedBefore: false, endsAfter: true });
    expect(day([night], '2026-10-07').cards[0]).toMatchObject({ start: 0, end: 60, startedBefore: true, endsAfter: false });
    expect(week([night]).count).toBe(2);
  });
  it('across the week’s edge: Sunday night ends in the next week’s Monday, and that Monday shows its part', () => {
    const edge = meeting('edge', '2026-10-11T23:00', '2026-10-12T01:00');
    expect(week([edge]).days.map(item => item.cards.length)).toEqual([0, 0, 0, 0, 0, 0, 1]);
    expect(day([edge], '2026-10-11').cards[0]).toMatchObject({ start: 1380, end: 1440, endsAfter: true });
    const next = week([edge], '2026-10-12');
    expect(next.days.map(item => item.cards.length)).toEqual([1, 0, 0, 0, 0, 0, 0]);
    expect(next.days[0].cards[0]).toMatchObject({ start: 0, end: 60, startedBefore: true });
    // The read window of the next week opens early enough to fetch it by its start.
    expect(Date.parse(edge.starts_at)).toBeGreaterThanOrEqual(Date.parse(weekReadRange('2026-10-12').from));
  });
  it('a class that ends exactly at midnight is not carried into the next day', () => {
    const untilMidnight = meeting('until', '2026-10-06T22:00', '2026-10-07T00:00');
    expect(week([untilMidnight]).days.map(item => item.cards.length)).toEqual([0, 1, 0, 0, 0, 0, 0]);
    expect(day([untilMidnight], '2026-10-06').cards[0]).toMatchObject({ start: 1320, end: 1440, endsAfter: false });
  });
  it('draws whole hours around the week’s classes, an hour of air on each side', () => {
    expect(week([meeting('a', '2026-10-05T17:00', '2026-10-05T18:30'), meeting('b', '2026-10-08T10:20', '2026-10-08T11:00')])).toMatchObject({ from: 9 * 60, to: 20 * 60, count: 2 });
    expect(week([meeting('night', '2026-10-06T23:00', '2026-10-07T01:00')])).toMatchObject({ from: 0, to: 1440 });
    expect(week([])).toMatchObject({ from: 8 * 60, to: 18 * 60, count: 0 });
  });
  it('leaves out rows whose times cannot be read', () => {
    const broken = [meeting('nan', '2026-10-05Tnope', '2026-10-05T18:00'), meeting('backwards', '2026-10-05T18:00', '2026-10-05T17:00'), meeting('good', '2026-10-05T17:00', '2026-10-05T18:00')];
    expect(ids(day(broken, '2026-10-05').cards)).toEqual(['good']);
  });
});

describe('side by side when the viewer’s own classes overlap', () => {
  it('two overlapping classes share the day’s width; a later one alone takes it all', () => {
    const cards = day([meeting('a', '2026-10-05T17:00', '2026-10-05T18:30'), meeting('b', '2026-10-05T18:00', '2026-10-05T19:00', { class_id: 'class-b' }), meeting('c', '2026-10-05T19:00', '2026-10-05T20:00')], '2026-10-05').cards;
    expect(cards.map(card => [card.session.id, card.column, card.columns])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 1]]);
  });
  it('a chain of overlaps keeps one column count, and a freed column is used again', () => {
    const cards = day([meeting('a', '2026-10-05T09:00', '2026-10-05T10:00'), meeting('b', '2026-10-05T09:30', '2026-10-05T11:00'), meeting('c', '2026-10-05T10:00', '2026-10-05T10:45'), meeting('d', '2026-10-05T09:45', '2026-10-05T10:15')], '2026-10-05').cards;
    expect(cards.map(card => [card.session.id, card.column, card.columns])).toEqual([['a', 0, 3], ['b', 1, 3], ['d', 2, 3], ['c', 0, 3]]);
  });
  it('the same times on different days never share a column', () => {
    const built = week([meeting('mon', '2026-10-05T17:00', '2026-10-05T18:00'), meeting('tue', '2026-10-06T17:00', '2026-10-06T18:00')]);
    expect(built.days.flatMap(item => item.cards).map(card => card.columns)).toEqual([1, 1]);
  });
});

describe('cancelled classes and branch colours', () => {
  it('never drops a cancelled class: it stays in its place, marked', () => {
    const cards = day([meeting('on', '2026-10-07T17:00', '2026-10-07T18:00'), meeting('off', '2026-10-07T17:00', '2026-10-07T18:00', { status: 'cancelled' })], '2026-10-07').cards;
    expect(cards.map(card => [card.session.id, card.cancelled, card.columns])).toEqual([['off', true, 2], ['on', false, 2]]);
    expect(week([meeting('only', '2026-10-07T17:00', '2026-10-07T18:00', { status: 'cancelled' })]).count).toBe(1);
  });
  it('takes the colour from the meeting’s room branch, as the staff calendar does; anything else is "other"', () => {
    const byId = new Map(rooms.map(room => [room.id, room]));
    const tone = (room_id: string | null) => sessionTone({ room_id, class_id: 'class-a' }, byId);
    expect(['room-sy', 'room-pk', 'room-ek', 'room-on'].map(tone)).toEqual(['samyan', 'pinklao', 'eakamai', 'online']);
    // A branch outside the four, a room with no branch, a room that could not be read, and no room at all.
    expect(['room-cm', 'room-none', 'room-null', 'room-unreadable', null].map(tone)).toEqual(['other', 'other', 'other', 'other', 'other']);
    expect(day([meeting('a', '2026-10-05T17:00', '2026-10-05T18:00', { room_id: 'room-on' })], '2026-10-05').cards[0].tone).toBe('online');
    // A cancelled class keeps its branch: the black is drawn by data-cancelled, not by losing the tone.
    expect(day([meeting('a', '2026-10-05T17:00', '2026-10-05T18:00', { room_id: 'room-sy', status: 'cancelled' })], '2026-10-05').cards[0]).toMatchObject({ tone: 'samyan', cancelled: true });
  });
});

describe('the class’s own branch when the room gives none (Relief P2-1), as the staff calendar', () => {
  const byId = new Map(rooms.map(room => [room.id, room]));
  const classBranch = (id: string) => ({ 'class-online': 'Online', 'class-pk': 'pinklao', 'class-blank': '' } as Record<string, string>)[id];
  it('a meeting with no room, or a room with no branch, takes its class’s branch', () => {
    expect(sessionTone({ room_id: null, class_id: 'class-online' }, byId, classBranch)).toBe('online');
    expect(sessionTone({ room_id: 'room-none', class_id: 'class-pk' }, byId, classBranch)).toBe('pinklao');
    expect(sessionTone({ room_id: 'room-unreadable', class_id: 'class-online' }, byId, classBranch)).toBe('online');
    expect(day([meeting('a', '2026-10-05T17:00', '2026-10-05T18:00', { class_id: 'class-online' })], '2026-10-05').cards[0].tone).toBe('other');
    expect(buildScheduleWeek([meeting('a', '2026-10-05T17:00', '2026-10-05T18:00', { class_id: 'class-online' })], rooms, '2026-10-07', classBranch).days[0].cards[0].tone).toBe('online');
  });
  it('a room’s branch still wins; with neither, or no class branch read, the colour is "other"', () => {
    expect(sessionTone({ room_id: 'room-sy', class_id: 'class-online' }, byId, classBranch)).toBe('samyan');
    expect(sessionTone({ room_id: 'room-cm', class_id: 'class-online' }, byId, classBranch)).toBe('other');
    expect(sessionTone({ room_id: null, class_id: 'class-blank' }, byId, classBranch)).toBe('other');
    expect(sessionTone({ room_id: null, class_id: 'class-unknown' }, byId, classBranch)).toBe('other');
    expect(sessionTone({ room_id: null, class_id: 'class-online' }, byId)).toBe('other');
  });
});

describe('what a class is now (Relief P3-c)', () => {
  const now = Date.parse('2026-10-07T10:00:00+07:00');
  const state = (from: string, to: string, status = 'scheduled') => sessionState(meeting('x', from, to, { status }), now);
  it('happening now between its start and its end; finished by its end, not its start; else coming up', () => {
    expect(state('2026-10-07T09:30', '2026-10-07T11:00')).toBe('now');
    expect(state('2026-10-07T10:00', '2026-10-07T11:00')).toBe('now');
    expect(state('2026-10-07T08:00', '2026-10-07T09:59')).toBe('done');
    expect(state('2026-10-07T10:01', '2026-10-07T11:00')).toBe('scheduled');
    // Started yesterday, ends tomorrow: in progress, though its start has long passed.
    expect(state('2026-10-06T23:00', '2026-10-08T01:00')).toBe('now');
    expect(state('2026-10-07T09:30', '2026-10-07T11:00', 'cancelled')).toBe('cancelled');
    expect(state('2026-10-07T08:00', '2026-10-07T09:00', 'cancelled')).toBe('cancelled');
  });
  it('takes the clock when no time is given', () => {
    expect(sessionState(meeting('x', '2000-01-01T09:00', '2000-01-01T10:00'))).toBe('done');
    expect(sessionState(meeting('x', '2999-01-01T09:00', '2999-01-01T10:00'))).toBe('scheduled');
  });
});

describe('the phone’s day-by-day list', () => {
  it('lists only the days with a class, in week order, each day’s classes by start time', () => {
    const built = week([meeting('wed-late', '2026-10-07T18:00', '2026-10-07T19:00'), meeting('mon', '2026-10-05T17:00', '2026-10-05T18:00'),
      meeting('wed-early', '2026-10-07T09:00', '2026-10-07T10:00', { status: 'cancelled' }), meeting('sat', '2026-10-10T10:00', '2026-10-10T11:00')]);
    expect(scheduleListDays(built.days).map(item => [item.date, ids(item.cards)])).toEqual([['2026-10-05', ['mon']], ['2026-10-07', ['wed-early', 'wed-late']], ['2026-10-10', ['sat']]]);
  });
  it('a class across midnight is listed on both of its days; an empty week lists nothing', () => {
    const built = week([meeting('night', '2026-10-06T23:00', '2026-10-07T01:00')]);
    expect(scheduleListDays(built.days).map(item => [item.date, ids(item.cards)])).toEqual([['2026-10-06', ['night']], ['2026-10-07', ['night']]]);
    expect(scheduleListDays(week([]).days)).toEqual([]);
  });
});
