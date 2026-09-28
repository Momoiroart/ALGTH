import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { bangkokDay, bangkokMonth, bangkokMonthBounds, filterCalendarSessions, groupSessionsByDay, isValidCalendarMonth, monthDays, shiftMonth } from './calendarModel';
import { SessionCalendar } from './SessionCalendar';

describe('Bangkok calendar', () => {
  it('accepts only complete Gregorian month keys before navigating or querying', () => {
    for (const valid of ['2026-01','2028-02','9999-12']) expect(isValidCalendarMonth(valid)).toBe(true);
    for (const invalid of ['','0000-01','2026-0','2026-00','2026-13','2026-1','2026-01-02','abcd-09']) expect(isValidCalendarMonth(invalid)).toBe(false);
  });
  it('places UTC evening across the Bangkok month boundary', () => {
    expect(bangkokDay('2026-09-30T18:00:00Z')).toBe('2026-10-01');
    expect(bangkokMonth('2026-09-30T18:00:00Z')).toBe('2026-10');
    expect(bangkokDay('2026-09-30T16:59:59Z')).toBe('2026-09-30');
  });
  it('navigates both directions across year boundaries', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
  it('returns the exact Bangkok month window, including leap month and year rollover', () => {
    expect(bangkokMonthBounds('2026-09')).toEqual({ start: '2026-08-31T17:00:00.000Z', end: '2026-09-30T17:00:00.000Z' });
    expect(bangkokMonthBounds('2028-02')).toEqual({ start: '2028-01-31T17:00:00.000Z', end: '2028-02-29T17:00:00.000Z' });
    expect(bangkokMonthBounds('2026-12').end).toBe('2026-12-31T17:00:00.000Z');
  });
  it('renders leap February and correct leading weekday gaps', () => {
    const days = monthDays('2028-02');
    expect(days.filter(Boolean)).toHaveLength(29);
    expect(days[0]).toBeNull();
    expect(days[1]).toBeNull();
    expect(days[2]).toBe('2028-02-01');
    expect(days.length % 7).toBe(0);
  });
  const rows = [
    { id: 'a', starts_at: '2026-09-01T09:00:00Z', ends_at: '2026-09-01T10:00:00Z', class_id: 'active', teacher_id: 'me', status: 'scheduled' },
    { id: 'b', starts_at: '2026-09-01T08:00:00Z', ends_at: '2026-09-01T09:00:00Z', class_id: 'archived', teacher_id: 'other', status: 'cancelled' },
    { id: 'c', starts_at: '2026-09-30T18:00:00Z', ends_at: '2026-09-30T19:00:00Z', class_id: 'active', teacher_id: 'me', status: 'scheduled' },
  ];
  it('keeps concurrent sessions and excludes a Bangkok next-month session', () => {
    const days = groupSessionsByDay(rows, '2026-09');
    expect(days.get('2026-09-01')?.map((r) => r.id)).toEqual(['b', 'a']);
    expect(days.has('2026-10-01')).toBe(false);
  });
  it('combines course, teacher, session and class filters independently', () => {
    const classes = [{ id: 'active', status: 'active' }, { id: 'archived', status: 'archived' }];
    const courses = [{ class_id: 'active', course_id: 'luau' }, { class_id: 'archived', course_id: 'robotics' }];
    const filter = { classId: '', courseId: 'luau', teacherId: 'me', sessionStatus: 'scheduled', classStatus: 'active' };
    expect(filterCalendarSessions(rows, classes, courses, filter).map((s) => s.id)).toEqual(['a', 'c']);
    expect(filterCalendarSessions(rows, classes, courses, { ...filter, teacherId: 'other' })).toEqual([]);
    expect(filterCalendarSessions(rows, classes, courses, { ...filter, classId: 'archived' })).toEqual([]);
  });
  it('keeps every concurrent event actionable without the old 40-session cap', () => {
    const concurrent = Array.from({ length: 70 }, (_, id) => ({ ...rows[0], id: `session-${id}` }));
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: concurrent, month: '2026-09', onMonthChange: () => {}, selectedDate: '2026-09-02', onSelectDate: () => {}, onSelectSession: () => {}, locale: 'en', titleForSession: (s) => `Class ${s.id}` }));
    expect((html.match(/class="calendar-session"/g) ?? []).length).toBe(70);
    expect(html).toContain('Class session-69');
    expect(html).toContain('Choose day:');
    expect(html).toContain('70 sessions');
  });
  it('shows a 70-meeting day count without duplicated cell or phone session controls in summary mode', () => {
    const concurrent = Array.from({ length: 70 }, (_, id) => ({ ...rows[0], id: `session-${id}` }));
    const html = renderToStaticMarkup(createElement(SessionCalendar, { summaryOnly: true, sessions: concurrent, month: '2026-09', onMonthChange: () => {}, selectedDate: '2026-09-01', onSelectDate: () => {}, locale: 'en', titleForSession: (session) => `Class ${session.id}` }));
    expect(html).toContain('data-summary-only="true"');
    expect(html).toContain('70 sessions');
    expect(html).toContain('calendar-date-count');
    expect(html).not.toContain('calendar-day-sessions');
    expect(html).not.toContain('calendar-mobile-agenda');
    expect(html).not.toContain('Class session-69');
  });
  it('counts overnight sessions on both overlapping days while excluding exact-midnight adjacent dates', () => {
    const meetings = [
      { ...rows[0], id: 'from-august', starts_at: '2026-08-31T16:00:00Z', ends_at: '2026-08-31T18:00:00Z' },
      { ...rows[0], id: 'ends-before-month', starts_at: '2026-08-31T15:00:00Z', ends_at: '2026-08-31T17:00:00Z' },
      { ...rows[0], id: 'overnight', starts_at: '2026-09-01T16:00:00Z', ends_at: '2026-09-01T18:00:00Z' },
      { ...rows[0], id: 'ends-at-midnight', starts_at: '2026-09-01T15:00:00Z', ends_at: '2026-09-01T17:00:00Z' },
      { ...rows[0], id: 'to-october', starts_at: '2026-09-30T16:00:00Z', ends_at: '2026-09-30T18:00:00Z' },
      { ...rows[0], id: 'starts-after-month', starts_at: '2026-09-30T17:00:00Z', ends_at: '2026-09-30T18:00:00Z' },
    ];
    const september = groupSessionsByDay(meetings, '2026-09');
    expect(september.get('2026-09-01')?.map((session) => session.id)).toEqual(['from-august', 'ends-at-midnight', 'overnight']);
    expect(september.get('2026-09-02')?.map((session) => session.id)).toEqual(['overnight']);
    expect(september.get('2026-09-30')?.map((session) => session.id)).toEqual(['to-october']);
    expect([...september.keys()].every((key) => key.startsWith('2026-09-'))).toBe(true);
    expect(groupSessionsByDay(meetings, '2026-10').get('2026-10-01')?.map((session) => session.id)).toEqual(['to-october', 'starts-after-month']);
  });
  it('deduplicates IDs and orders actual instants across differing timezone offsets', () => {
    const first = { ...rows[0], id: 'first', starts_at: '2026-09-01T02:00:00Z', ends_at: '2026-09-01T03:00:00Z' };
    const second = { ...rows[0], id: 'second', starts_at: '2026-09-01T10:00:00+07:00', ends_at: '2026-09-01T11:00:00+07:00' };
    expect(groupSessionsByDay([second, first, first], '2026-09').get('2026-09-01')?.map((session) => session.id)).toEqual(['first', 'second']);
  });
});
