import type { Row } from './useOps';
import { bangkokDay } from './calendarModel';

export type MonitorState = 'none' | 'draft' | 'submitted' | 'rejected' | 'approved' | 'upcoming';
export type MonitorCell = { session: Row; log: Row | undefined; state: MonitorState };
export const MONITOR_STATES: MonitorState[] = ['none', 'draft', 'submitted', 'rejected', 'approved', 'upcoming'];

/** One state per meeting; imported history counts as approved, a meeting not yet started is upcoming. */
export function monitorState(session: Row, log: Row | undefined, now = Date.now()): MonitorState {
  if (log) return log.status === 'imported' ? 'approved' : log.status as MonitorState;
  return new Date(session.starts_at).getTime() > now ? 'upcoming' : 'none';
}

/** Classes × this month's scheduled meetings with the report of the meeting's own teacher. */
export function classMonitorRows(classes: Row[], sessions: Row[], logs: Row[], month: string, now = Date.now()) {
  return classes.filter(c => c.status !== 'archived').map(c => {
    const cells: MonitorCell[] = sessions
      .filter(s => s.class_id === c.id && s.status !== 'cancelled' && bangkokDay(s.starts_at).startsWith(month))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      .map(s => {
        const log = logs.find(l => l.session_id === s.id && l.author_id === s.teacher_id) ?? logs.find(l => l.session_id === s.id);
        return { session: s, log, state: monitorState(s, log, now) };
      });
    return { cls: c, cells };
  }).filter(r => r.cells.length > 0);
}

export function monitorCounts(cells: MonitorCell[]) {
  const counts = Object.fromEntries(MONITOR_STATES.map(s => [s, 0])) as Record<MonitorState, number>;
  for (const c of cells) counts[c.state]++;
  return counts;
}

type Seen = { lessons?: string[]; present?: number; total?: number; guests?: number; note?: string; parent_feedback?: string };
export type ReviewChange = { field: 'lessons' | 'attendance' | 'guests' | 'note' | 'parent_feedback'; before: string; after: string };

/** What the teacher changed since the admin sent the report back. */
export function reviewChanges(seen: Seen | null | undefined, log: Row): ReviewChange[] {
  if (!seen || !('present' in seen)) return [];
  const pairs: ReviewChange[] = [
    { field: 'lessons', before: (seen.lessons ?? []).join(', '), after: (log.lessons ?? []).join(', ') },
    { field: 'attendance', before: `${seen.present}/${seen.total}`, after: `${log.present}/${log.total}` },
    { field: 'guests', before: String(seen.guests ?? 0), after: String(log.guests ?? 0) },
    { field: 'note', before: seen.note ?? '', after: log.note ?? '' },
    // Rounds kept before step 1 have no parent box; it was empty then.
    { field: 'parent_feedback', before: seen.parent_feedback ?? '', after: log.parent_feedback ?? '' },
  ];
  return pairs.filter(p => p.before !== p.after);
}
