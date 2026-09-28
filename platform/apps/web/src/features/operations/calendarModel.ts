import type { Row } from './useOps';

/** Stable Gregorian keys regardless of the viewer's computer timezone. */
export function bangkokDay(value: string | number | Date): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export const bangkokMonth = (value: string | number | Date) => bangkokDay(value).slice(0, 7);
export function shiftMonth(month: string, amount: number): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7);
}
export function monthDays(month: string): (string | null)[] {
  const [year, number] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, number - 1, 1));
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const days: (string | null)[] = Array(first.getUTCDay()).fill(null);
  for (let day = 1; day <= count; day++) days.push(`${month}-${String(day).padStart(2, '0')}`);
  while (days.length % 7) days.push(null);
  return days;
}
export function groupSessionsByDay(sessions: Row[], month: string): Map<string, Row[]> {
  const grouped = new Map<string, Row[]>();
  for (const session of [...sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || String(a.id).localeCompare(String(b.id)))) {
    const day = bangkokDay(session.starts_at);
    if (!day.startsWith(`${month}-`)) continue;
    grouped.set(day, [...(grouped.get(day) ?? []), session]);
  }
  return grouped;
}
export interface CalendarFilters { classId: string; courseId: string; teacherId: string; sessionStatus: string; classStatus: string }
export function filterCalendarSessions(sessions: Row[], classes: Row[], classCourses: Row[], filters: CalendarFilters): Row[] {
  return sessions.filter((s) => (!filters.classId || s.class_id === filters.classId)
    && (!filters.teacherId || s.teacher_id === filters.teacherId)
    && (!filters.sessionStatus || s.status === filters.sessionStatus)
    && (!filters.classStatus || classes.some((c) => c.id === s.class_id && c.status === filters.classStatus))
    && (!filters.courseId || classCourses.some((c) => c.class_id === s.class_id && c.course_id === filters.courseId)));
}
