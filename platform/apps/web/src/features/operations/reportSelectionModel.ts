import { groupSessionsByDay } from './calendarModel';
import type { Row } from './useOps';

/** One selection model for day choices, month bulk selection and selected-day marks. */
export function reportSelection(sessions: Row[], month: string, pickedIds: string[]) {
  // Use the calendar's half-open interval rule: a class crossing midnight appears
  // on both days, and a class ending exactly at midnight stays on its first day.
  const sessionsByDay = groupSessionsByDay(sessions, month);
  const monthSessions = [...new Map([...sessionsByDay.values()].flat().map(session => [session.id, session])).values()];
  const picked = new Set(pickedIds);
  const markedDays = new Set([...sessionsByDay].filter(([, rows]) => rows.some(session => picked.has(session.id))).map(([day]) => day));
  return { sessionsByDay, monthSessions, markedDays };
}

/** Choosing a day again keeps the existing form and its unsaved fields in place. */
export function addReportSelection(previous: string[], ids: string[]) {
  return [...new Set([...previous, ...ids])];
}
