import type { Row } from '../useOps';

/** Card o28-changes: what changed in the teacher's own meetings, for Teacher Today. */
export type ScheduleChangeKind = 'cancelled' | 'moved' | 'room' | 'new' | 'given';
export type ScheduleChange = {
  id: string; kind: ScheduleChangeKind; className: string; start: string;
  oldStart?: string; oldRoom?: string | null; newRoom?: string | null;
};
const LOOKED_UP = new Set<string>(['moved', 'room', 'new', 'given']);
const DAY = 86400000;

/** Rows of my_schedule_changes(), newest change first as sent; a malformed row is dropped. */
export function lookedUpChanges(raw: unknown): ScheduleChange[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r: Row) => r && typeof r.session_id === 'string' && LOOKED_UP.has(r.kind) && typeof r.new_starts_at === 'string'
    ? [{ id: r.session_id, kind: r.kind, className: String(r.class_name ?? ''), start: r.new_starts_at,
      oldStart: typeof r.old_starts_at === 'string' ? r.old_starts_at : undefined, oldRoom: r.old_room ?? null, newRoom: r.new_room ?? null }]
    : []);
}

/** The looked-up lines first, then the teacher's own cancelled meetings of the next 14 days, soonest first. The page
 *  has no cancel time, so cancelled lines cannot join the newest-first order. */
export function scheduleChanges(sessions: Row[], classes: Row[], me: string | undefined, now: number, looked: ScheduleChange[] = []): ScheduleChange[] {
  const cancelled = sessions.filter(s => me && s.teacher_id === me && s.status === 'cancelled'
    && Date.parse(s.starts_at) >= now && Date.parse(s.starts_at) < now + 14 * DAY)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map((s): ScheduleChange => ({ id: s.id, kind: 'cancelled', className: classes.find(c => c.id === s.class_id)?.name ?? '', start: s.starts_at }));
  const cancelledIds = new Set(cancelled.map(c => c.id));
  return [...looked.filter(c => !cancelledIds.has(c.id)), ...cancelled];
}
