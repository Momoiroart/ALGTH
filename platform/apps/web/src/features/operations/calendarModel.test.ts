import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { bangkokDay, bangkokMonth, filterCalendarSessions, groupSessionsByDay, monthDays, shiftMonth } from './calendarModel';
import { SessionCalendar } from './SessionCalendar';

describe('Bangkok calendar', () => {
  it('places UTC evening across the Bangkok month boundary', () => {
    expect(bangkokDay('2026-09-30T18:00:00Z')).toBe('2026-10-01');
    expect(bangkokMonth('2026-09-30T18:00:00Z')).toBe('2026-10');
    expect(bangkokDay('2026-09-30T16:59:59Z')).toBe('2026-09-30');
  });
  it('navigates both directions across year boundaries', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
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
    const concurrent = Array.from({ length: 45 }, (_, id) => ({ ...rows[0], id: `session-${id}` }));
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: concurrent, month: '2026-09', onMonthChange: () => {}, selectedDate: '2026-09-02', onSelectDate: () => {}, onSelectSession: () => {}, locale: 'en', titleForSession: (s) => `Class ${s.id}` }));
    expect((html.match(/class="calendar-session"/g) ?? []).length).toBe(45);
    expect(html).toContain('Class session-44');
    expect(html).toContain('Choose day:');
    expect(html).toContain('45 sessions');
  });
});
