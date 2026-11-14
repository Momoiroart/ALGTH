import type { OpsData, Row } from '../useOps';
import type { BatchAttendancePayloadResult } from './batchAttendanceModel';

export type SaveAttendanceRpc = (name: string, args: Record<string, unknown>) => PromiseLike<{
  data?: unknown; error: unknown;
}>;

/** Earlier drafts may have saved before a later RPC failed; never describe a batch as atomic. */
export class BatchAttendanceSaveError extends Error {
  constructor(public readonly savedSessionIds: string[]) {
    super('batch_attendance_save_failed');
  }
}

/** Save drafts only, through the teacher-owned RPC. Never impersonates a session's teacher. */
export async function persistBatchAttendance(
  payload: BatchAttendancePayloadResult,
  data: OpsData,
  actor: { id: string; roles: readonly string[] },
  save: SaveAttendanceRpc,
): Promise<void> {
  const savedSessionIds: string[] = [];
  try {
    if (!actor.id || !actor.roles.includes('teacher') || payload.sessions.length === 0 || !Array.isArray(data.pay_periods)) throw new Error('unavailable');
    const seen = new Set<string>();
    // Validate every row before starting writes. Server checks remain authoritative for races/locks.
    const requests = payload.sessions.map(item => {
      const session = data.sessions.find(row => row.id === item.sessionId);
      const logs = data.teaching_logs.filter(log => log.session_id === item.sessionId);
      const ownLog = logs.find(log => log.author_id === actor.id);
      if (!session || seen.has(session.id) || session.teacher_id !== actor.id || item.teacherId !== actor.id
        || session.class_id !== item.classId || session.status !== 'scheduled' || session.is_locked || session.locked_at
        || !Number.isFinite(Date.parse(session.ends_at)) || Date.parse(session.ends_at) > Date.now()
        || logs.some(log => log.status === 'approved' || log.approved_at)
        || (ownLog && !['draft', 'rejected'].includes(ownLog.status))) throw new Error('unavailable');
      const day = new Date(session.starts_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
      if (data.pay_periods!.some(period => period.locked_at && period.start_date <= day && period.end_date >= day)) throw new Error('period_locked');
      seen.add(session.id);
      const roster = data.class_members.filter(member => member.class_id === session.class_id
        && member.org_id === session.org_id && Date.parse(member.joined_at) <= Date.parse(session.ends_at));
      const members = new Set(roster.map(member => member.student_id));
      if (item.students.length !== members.size || new Set(item.students.map(student => student.studentId)).size !== members.size
        || item.students.some(student => !members.has(student.studentId))) throw new Error('roster_changed');
      // save_teaching_log replaces these fields, so retain the existing report verbatim.
      return {
        p_session: session.id,
        p_lessons: ownLog?.lessons ?? [],
        p_attendance: item.students.map(student => ({ student_id: student.studentId, present: student.present, comment: student.comment })),
        p_guests: ownLog?.guests ?? 0, p_note: ownLog?.note ?? '',
        p_english: ownLog?.english ?? false, p_is_ta: ownLog?.is_ta ?? false,
      };
    });
    for (const args of requests) {
      const result = await save('save_teaching_log', args);
      if (result.error || !(result.data as Row | null)?.id) throw new Error('save_refused');
      savedSessionIds.push(args.p_session);
    }
  } catch {
    throw new BatchAttendanceSaveError(savedSessionIds);
  }
}

/** A missing callback is never success, including callers outside CalendarTab. */
export async function confirmPersistedBatch(
  payload: BatchAttendancePayloadResult,
  persist?: (payload: BatchAttendancePayloadResult) => Promise<void>,
): Promise<void> {
  if (!persist || payload.sessions.length === 0) throw new BatchAttendanceSaveError([]);
  await persist(payload);
}
