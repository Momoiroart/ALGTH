import type { OpsData, Row } from '../useOps';
import {
  buildConflictFreeRoster,
  formatStoredComment,
  type AttendanceStatus,
  type ConflictFreeStudent,
} from './teacherStudioAttendanceModel';
export type { AttendanceStatus };
import { detectScheduleMode, type ScheduleMode } from './payrollPreviewModel';

export interface UnsubmittedSessionInfo {
  sessionId: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  startsAt: string;
  endsAt: string;
  branch: string;
  scheduleMode: ScheduleMode;
  enrolledStudents: ConflictFreeStudent[];
  hasDraftLog: boolean;
  recordedStudentIds?: string[];
  isLocked: boolean;
}

export interface BatchSessionStudentResult {
  studentId: string;
  displayName: string;
  status: AttendanceStatus;
  present: boolean;
  comment: string;
}

export interface BatchSessionPayload {
  sessionId: string;
  classId: string;
  className: string;
  teacherId: string;
  students: BatchSessionStudentResult[];
}

export interface BatchAttendanceSummary {
  totalSessions: number;
  totalStudentsMarked: number;
  byStatus: Record<AttendanceStatus, number>;
  eligibleSessionIds: string[];
  skippedSessionIds: string[];
}

export interface BatchAttendancePayloadResult {
  sessions: BatchSessionPayload[];
  summary: BatchAttendanceSummary;
}

export interface BatchAttendanceFilterOptions {
  beforeDate?: string; // ISO date string 'YYYY-MM-DD'
  classId?: string;
  teacherId?: string;
  branch?: string;
  now?: string; // override for deterministic testing
  requirePeriodMetadata?: boolean;
}

/**
 * Finds all past sessions that do not have an approved teaching log or where attendance is unrecorded.
 * Respects class enrollment cutoff: students who joined after session.ends_at are excluded.
 */
export function findUnsubmittedSessions(
  data: OpsData,
  options: BatchAttendanceFilterOptions = {},
): UnsubmittedSessionInfo[] {
  const cutoffTime = options.beforeDate
    ? new Date(`${options.beforeDate}T23:59:59Z`).getTime()
    : options.now
      ? new Date(options.now).getTime()
      : Date.now();

  const sessions = data.sessions || [];
  const classes = data.classes || [];
  const profiles = data.profiles || [];
  const studentProfiles = data.student_profiles || [];
  const allProfiles = [...profiles, ...studentProfiles];
  const classMembers = data.class_members || [];
  const teachingLogs = data.teaching_logs || [];
  const attendance = data.attendance || [];

  const classMap = new Map<string, Row>(classes.map((c) => [c.id, c]));
  const profileMap = new Map<string, Row>(profiles.map((p) => [p.id, p]));

  // Index approved teaching logs by session_id
  const approvedLogSessionIds = new Set<string>();
  const draftLogsBySessionId = new Map<string, Row>();

  for (const log of teachingLogs) {
    if (!log.session_id) continue;
    if (log.approved_at || log.status === 'approved') {
      approvedLogSessionIds.add(log.session_id);
    } else if (!options.teacherId || log.author_id === options.teacherId) {
      draftLogsBySessionId.set(log.session_id, log);
    }
  }

  const results: UnsubmittedSessionInfo[] = [];

  for (const session of sessions) {
    // Only non-cancelled sessions
    if (session.status === 'cancelled') continue;

    // Must have start time and must be in the past relative to cutoff
    const startsAtMs = session.starts_at ? new Date(session.starts_at).getTime() : 0;
    if (!startsAtMs || startsAtMs > cutoffTime) continue;

    // Filter by classId if provided
    if (options.classId && session.class_id !== options.classId) continue;

    // Filter by teacherId if provided
    if (options.teacherId && session.teacher_id !== options.teacherId) continue;

    const classRow = classMap.get(session.class_id);
    const branch = classRow?.branch || '';

    // Filter by branch if provided
    if (options.branch && branch.toLowerCase() !== options.branch.toLowerCase()) continue;

    // Skip if session already has an approved teaching log
    if (approvedLogSessionIds.has(session.id)) continue;

    const ownLog = draftLogsBySessionId.get(session.id);
    const day = new Date(session.starts_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
    // Missing period metadata fails closed in this draft-saving surface.
    const periodLocked = (options.requirePeriodMetadata && !Array.isArray(data.pay_periods)) || (data.pay_periods ?? []).some(period =>
      period.locked_at && period.start_date <= day && period.end_date >= day);
    const isLocked = Boolean(session.locked_at || session.is_locked || periodLocked
      || (ownLog && !['draft', 'rejected'].includes(ownLog.status)));

    const teacher = profileMap.get(session.teacher_id);
    const teacherName = teacher?.display_name || session.teacher_id || 'Unknown';
    const className = classRow?.name || 'Class';

    const sessionsOfClass = sessions.filter((s) => s.class_id === session.class_id);
    const scheduleMode = detectScheduleMode(classRow, sessionsOfClass);

    // Build conflict-free roster up to session.ends_at
    const sessionClassMembers = classMembers.filter((m) => m.class_id === session.class_id);
    const sessionAttendance = attendance.filter((a) => ownLog && a.log_id === ownLog.id);
    const enrolledStudents = buildConflictFreeRoster(
      sessionClassMembers,
      allProfiles,
      session.ends_at,
      sessionAttendance,
    );

    results.push({
      sessionId: session.id,
      classId: session.class_id,
      className,
      teacherId: session.teacher_id,
      teacherName,
      startsAt: session.starts_at,
      endsAt: session.ends_at,
      branch,
      scheduleMode,
      enrolledStudents,
      hasDraftLog: draftLogsBySessionId.has(session.id),
      recordedStudentIds: sessionAttendance.map(row => row.student_id),
      isLocked,
    });
  }

  // Sort chronologically: oldest first
  return results.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/**
 * Generates batch attendance confirmation payload for selected sessions.
 * Automatically marks default status (typically 'present') while preserving any pre-existing
 * explicit student attendance status (such as 'absent' or 'excused' recorded in drafts).
 */
export function buildBatchAttendancePayload(
  sessions: readonly UnsubmittedSessionInfo[],
  selectedSessionIds: readonly string[],
  defaultStatus: AttendanceStatus = 'present',
): BatchAttendancePayloadResult {
  const selectedSet = new Set(selectedSessionIds);
  const eligibleSessions: BatchSessionPayload[] = [];
  const eligibleSessionIds: string[] = [];
  const skippedSessionIds: string[] = [];

  const byStatus: Record<AttendanceStatus, number> = {
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
  };

  let totalStudentsMarked = 0;

  for (const session of sessions) {
    if (!selectedSet.has(session.sessionId)) continue;

    // Skip locked sessions or sessions with 0 enrolled students
    if (session.isLocked || session.enrolledStudents.length === 0) {
      skippedSessionIds.push(session.sessionId);
      continue;
    }

    eligibleSessionIds.push(session.sessionId);

    const studentResults: BatchSessionStudentResult[] = session.enrolledStudents.map((student) => {
      // If student already had a specific status recorded other than default 'present', keep it;
      // otherwise use the requested defaultStatus
      const finalStatus: AttendanceStatus =
        session.recordedStudentIds?.includes(student.id) || (student.status && student.status !== 'present') ? student.status : defaultStatus;

      byStatus[finalStatus] = (byStatus[finalStatus] || 0) + 1;
      totalStudentsMarked += 1;

      const isPresentBool = finalStatus === 'present' || finalStatus === 'late';

      return {
        studentId: student.id,
        displayName: student.displayName,
        status: finalStatus,
        present: isPresentBool,
        comment: formatStoredComment(finalStatus, student.comment || '', student.mastery, student.stars),
      };
    });

    eligibleSessions.push({
      sessionId: session.sessionId,
      classId: session.classId,
      className: session.className,
      teacherId: session.teacherId,
      students: studentResults,
    });
  }

  return {
    sessions: eligibleSessions,
    summary: {
      totalSessions: eligibleSessions.length,
      totalStudentsMarked,
      byStatus,
      eligibleSessionIds,
      skippedSessionIds,
    },
  };
}
