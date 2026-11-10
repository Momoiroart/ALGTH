import { payPeriodFor } from '../../../../../../packages/pay/src/index';
import { bangkokDay } from '../calendarModel';
import { reportDisplayStatus } from '../reportModel';
import type { OpsData, Row } from '../useOps';

/** Step 1 (Owner deck a1): one filter for the admin Reports groups. No period or teacher means all of them. */
export type ReportFilter = { period?: { start: string; end: string }; teacherId?: string };

export const inReportFilter = (filter: ReportFilter, teacherId: unknown, startsAt: unknown) => {
  if (filter.teacherId && teacherId !== filter.teacherId) return false;
  if (!filter.period) return true;
  const day = typeof startsAt === 'string' ? bangkokDay(startsAt) : '';
  return day >= filter.period.start && day <= filter.period.end;
};

/** The pay period before (-1) or after (1) the given one: 1-15, then 16 to the month's end. */
export function shiftPeriod(period: { start: string; end: string }, step: -1 | 1) {
  const edge = new Date(`${step < 0 ? period.start : period.end}T12:00:00Z`);
  edge.setUTCDate(edge.getUTCDate() + step);
  const p = payPeriodFor(edge.toISOString().slice(0, 10));
  return { start: p.start, end: p.end };
}

/**
 * Not written: a started, scheduled meeting whose own teacher has no report beyond a plain draft.
 * Sent back: a report the admin returned that the teacher has not sent again (a cancelled meeting's is history).
 */
export function adminReportGroups(data: OpsData, now: number) {
  const sessionOf = (id: unknown) => data.sessions.find(s => s.id === id);
  const back = data.teaching_logs.filter(l => !!l.review_reason && ['rejected', 'draft'].includes(reportDisplayStatus(l, sessionOf(l.session_id))));
  const missing = data.sessions.filter(s => s.teacher_id && s.status === 'scheduled' && new Date(s.starts_at).getTime() <= now
    && !data.teaching_logs.some(l => l.session_id === s.id && l.author_id === s.teacher_id && (l.status !== 'draft' || !!l.review_reason)));
  return { back, missing };
}

/** One row per teacher, oldest meeting first, teachers with the oldest gap first. */
export function missingByTeacher(missing: Row[]) {
  const byTeacher = new Map<string, Row[]>();
  for (const s of [...missing].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) byTeacher.set(s.teacher_id, [...byTeacher.get(s.teacher_id) ?? [], s]);
  return [...byTeacher].map(([teacherId, sessions]) => ({ teacherId, sessions }));
}

/**
 * G9 minor 3: the number on each teacher's filter button is the rows the list shows once that teacher is chosen:
 * the waiting reports listed (`listed`: the group chosen, less a report opened above the list), one "not written" row
 * however many meetings it holds, and the sent-back reports. A teacher with waiting reports only in the other group keeps
 * the button at 0, so nothing hides behind a missing button.
 */
export function teacherRowCounts(waiting: Row[], listed: (log: Row) => boolean, missing: Row[], back: Row[]) {
  const counts = new Map<string, number>();
  const add = (id: string, rows = 1) => counts.set(id, (counts.get(id) ?? 0) + rows);
  for (const l of waiting) add(l.author_id, listed(l) ? 1 : 0);
  for (const { teacherId } of missingByTeacher(missing)) add(teacherId);
  for (const l of back) add(l.author_id);
  return counts;
}

export const daysSince =(at: unknown, now: number) => {
  const time = typeof at === 'string' ? Date.parse(at) : NaN;
  return Number.isFinite(time) ? Math.max(0, Math.floor((now - time) / 86_400_000)) : null;
};

/** DATA_RULES 27: days a leaver has left to fix a sent-back report (3 after the last day, Bangkok days; below 0 is over).
 * Null when no last day is set or it has not come yet. */
export const fixDaysLeft = (lastDay: unknown, now: number) => {
  if (typeof lastDay !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(lastDay)) return null;
  const past = (Date.parse(`${bangkokDay(now)}T00:00:00Z`) - Date.parse(`${lastDay}T00:00:00Z`)) / 86_400_000;
  return past >= 0 ? 3 - past : null;
};
