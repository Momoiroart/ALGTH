import { describe, expect, it } from 'vitest';
import { buildWeekCalendar, calendarWeek, isCalendarDate, moveCalendarDay, moveCalendarWeek } from './weekCalendarModel';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const day = '2026-10-05';
const at = (clock: string, date = day) => `${date}T${clock}:00+07:00`;
const meeting = (n: number, from = '10:00', to = '11:00') => ({
  id: uuid(n), class_id: uuid(100 + n), teacher_id: uuid(200 + n), room_id: uuid(300),
  starts_at: at(from), ends_at: at(to), status: 'scheduled', room_shared: true,
});
type Meeting = ReturnType<typeof meeting>;
const fixture = (sessions: Meeting[] = [meeting(1)]) => ({
  selectedDate: day, sessions,
  classes: sessions.map(s => ({ id: s.class_id, code: `demo-${s.id.slice(-3)}`, course_name: 'Python' })),
  profiles: sessions.map(s => ({ id: s.teacher_id, display_name: `Demo Teacher ${s.teacher_id.slice(-3)}` })),
  rooms: [{ id: uuid(300), name: 'SY.1', branch: 'Samyan', allow_shared: true },
    { id: uuid(301), name: 'PK.1', branch: 'Pinklao', allow_shared: false }],
});
const monday = (input: ReturnType<typeof fixture>) => buildWeekCalendar(input).days[1];

describe('Bangkok week navigation and read windows', () => {
  it('moves Day navigation across month, year and leap boundaries and stops at supported bounds', () => {
    expect(moveCalendarDay('2026-10-31',1)).toBe('2026-11-01');
    expect(moveCalendarDay('2026-12-31',1)).toBe('2027-01-01');
    expect(moveCalendarDay('2024-03-01',-1)).toBe('2024-02-29');
    expect(moveCalendarDay('1970-01-01',-1)).toBe('');
    expect(moveCalendarDay('2100-12-31',1)).toBe('');
  });
  it('covers a complete Sunday-first week across month boundaries', () => {
    const week = calendarWeek('2026-10-01');
    expect(week.days.map(d => d.date)).toEqual(['2026-09-27', '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03']);
    expect(week.from).toBe('2026-09-26T17:00:00.000Z');
    expect(week.to).toBe('2026-10-03T17:00:00.000Z');
    expect(Date.parse(week.to) - Date.parse(week.from)).toBe(7 * 86_400_000);
  });
  it('keeps the same weekday across a year boundary and leap day', () => {
    expect(moveCalendarWeek('2026-12-29', 1)).toBe('2027-01-05');
    expect(moveCalendarWeek('2024-02-29', -1)).toBe('2024-02-22');
    expect(calendarWeek('2024-02-29').days.some(d => d.date === '2024-02-29')).toBe(true);
  });
  it.each(['2026-02-29', '2026-04-31', '2026-1-01', 'not-a-date', '1969-12-31', '2101-01-01'])('rejects an invalid or unsupported date %s', date => {
    expect(isCalendarDate(date)).toBe(false);
    expect(() => calendarWeek(date)).toThrow(RangeError);
    expect(moveCalendarWeek(date, 1)).toBe('');
  });
  it('disables unsupported edge days and never requests outside the date range', () => {
    const first = calendarWeek('1970-01-01'), last = calendarWeek('2100-12-31');
    expect(first.days.filter(d => d.available)).toHaveLength(3);
    expect(first.from).toBe('1969-12-31T17:00:00.000Z');
    expect(last.to).toBe('2100-12-31T17:00:00.000Z');
    expect(moveCalendarWeek('1970-01-01', -1)).toBe('');
    expect(moveCalendarWeek('2100-12-31', 1)).toBe('');
    expect(moveCalendarWeek('1970-01-04', -1)).toBe('1970-01-01');
  });
});

describe('true-duration week blocks', () => {
  it('puts touching meetings in one column and keeps five minutes as five minutes', () => {
    const cards = monday(fixture([meeting(1, '10:00', '10:05'), meeting(2, '10:05', '10:10')])).cards;
    expect(cards.map(c => [c.start, c.end, c.column, c.columns])).toEqual([[600, 605, 0, 1], [605, 610, 0, 1]]);
  });
  it('partitions overlapping clusters and releases width for isolated meetings', () => {
    const cards = monday(fixture([meeting(1, '10:00', '12:00'), meeting(2, '10:30', '11:00'),
      meeting(3, '11:00', '11:30'), meeting(4, '12:00', '13:00')])).cards;
    expect(cards.map(c => [c.column, c.columns])).toEqual([[0, 2], [1, 2], [1, 2], [0, 1]]);
  });
  it('has no geometrically overlapping blocks for 70 concurrent sessions, regardless of input order', () => {
    const input = fixture(Array.from({ length: 70 }, (_, n) => meeting(n + 1)));
    const result = monday(input).cards;
    expect(result).toHaveLength(70);
    expect(new Set(result.map(c => c.column)).size).toBe(70);
    expect(result.every(c => c.columns === 70 && c.end - c.start === 60)).toBe(true);
    expect(monday({ ...input, sessions: [...input.sessions].reverse() }).cards).toEqual(result);
  });
  it('clips overnight parts exactly without zooming the entire week for a one-minute tail', () => {
    const input = fixture([{ ...meeting(1), starts_at: at('23:59', '2026-10-04'), ends_at: at('00:01') }]);
    const week = buildWeekCalendar(input);
    expect(week.days[0].cards.map(c => [c.start, c.end])).toEqual([[1439, 1440]]);
    expect(week.days[1].cards.map(c => [c.start, c.end])).toEqual([[0, 1]]);
    expect([week.from, week.to]).toEqual([0, 1440]);
  });
  it('does not add a next-day block when a meeting ends exactly at midnight', () => {
    const week = buildWeekCalendar(fixture([{ ...meeting(1), starts_at: at('23:00', '2026-10-04'), ends_at: at('00:00') }]));
    expect(week.days[0].cards).toHaveLength(1);
    expect(week.days[1].cards).toHaveLength(0);
  });
  it('ignores malformed intervals, deduplicates sessions and does not mutate the source', () => {
    const input = fixture([meeting(1), meeting(1), meeting(2, '11:00', '10:00'), { ...meeting(3), starts_at: 'invalid' }]);
    const before = JSON.stringify(input);
    expect(monday(input).cards).toHaveLength(1);
    expect(JSON.stringify(input)).toBe(before);
  });
});

describe('warning scope and safe labels', () => {
  it('recognizes an explicitly Online class without a room and keeps a known physical room branch authoritative', () => {
    const input = fixture([{ ...meeting(1), room_id: '' }, meeting(2)]);
    input.classes.forEach(row => Object.assign(row, { branch: 'Online' }));
    const cards = monday(input).cards;
    expect(cards[0].entry.branchKey).toBe('branch:online');
    expect(cards[1].entry.branchKey).toBe('branch:samyan');
    expect(buildWeekCalendar(input, { branchKey: 'branch:online' }).days[1].cards).toHaveLength(1);
  });
  it('preserves sub-minute intervals without rounding to a fake length', () => {
    const input = fixture([{ ...meeting(1), starts_at: '2026-10-05T10:00:30+07:00', ends_at: '2026-10-05T10:01:00+07:00' }]);
    const card = monday(input).cards[0];
    expect([card.start, card.end]).toEqual([600.5, 601]);
  });
  it('preserves a teacher conflict when another branch or room is filtered away', () => {
    const input = fixture([meeting(1), { ...meeting(2), teacher_id: meeting(1).teacher_id, room_id: uuid(301) }]);
    const week = buildWeekCalendar(input, { branchKey: 'branch:samyan', roomId: uuid(300) });
    expect(week.days[1].cards).toHaveLength(1);
    expect(week.days[1].cards[0].conflict).toEqual({ teacher: true, room: false, shared: false });
    expect(week.days[1].conflictCount).toBe(1);
  });
  it('applies teacher, search and existing calendar filters after computing conflicts', () => {
    const input = fixture([meeting(1), { ...meeting(2), teacher_id: meeting(1).teacher_id }]);
    const cards = buildWeekCalendar(input, { teacherId: uuid(201), query: 'demo-001', visibleIds: new Set([uuid(1)]) }).days[1].cards;
    expect(cards).toHaveLength(1);
    expect(cards[0].conflict.teacher).toBe(true);
    expect(buildWeekCalendar(input, { visibleIds: new Set() }).days[1].cards).toHaveLength(0);
  });
  it('uses calm shared-room flags and distinct affected-session counts for prohibited overlaps', () => {
    expect(monday(fixture([meeting(1), meeting(2)])).conflictCount).toBe(0);
    expect(monday(fixture([meeting(1), meeting(2)])).cards.every(c => c.conflict.shared)).toBe(true);
    const prohibited = monday(fixture([{ ...meeting(1), room_shared: false }, { ...meeting(2), room_shared: false }]));
    expect(prohibited.conflictCount).toBe(2);
    expect(prohibited.cards.every(c => c.conflict.room && !c.conflict.shared)).toBe(true);
  });
  it('keeps cancellations visible but excludes them from warning counts', () => {
    const result = monday(fixture([meeting(1), { ...meeting(2), status: 'cancelled', teacher_id: meeting(1).teacher_id }]));
    expect(result.cards).toHaveLength(2);
    expect(result.conflictCount).toBe(0);
  });
  it('projects administrative labels only and drops pupil and comment canaries', () => {
    const input = fixture();
    Object.assign(input.sessions[0], { pupil_name: 'PRIVATE_CANARY', note: 'PRIVATE_CANARY', attendance: ['PRIVATE_CANARY'] });
    const cards = monday(input).cards;
    expect(cards[0].entry.classCode).toBe('demo-001');
    expect(cards[0].entry.teacherName).toBe('Demo Teacher 201');
    expect(cards[0].entry.roomName).toBe('SY.1');
    expect(JSON.stringify(cards)).not.toContain('PRIVATE_CANARY');
  });
});
