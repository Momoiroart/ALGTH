import type { Row } from '../useOps';
import type { ClassReplacements, PupilLeave } from './replacementModel';

/**
 * 15c (card 2, Owner 07:00 "charge N now, track the make-up separately"): one pupil's leave from a class lesson. The
 * calendar shows the Pupil leave section only for a lesson record_pupil_leave accepts (migration 20261110090000): booked,
 * timetabled, a class lesson with a round, and not itself a make-up or catch-up.
 */
export function canHaveLeave(session: Row | undefined): boolean {
  if (!session || session.status !== 'scheduled' || session.unscheduled === true || ['makeup', 'catchup'].includes(session.kind)) return false;
  return typeof session.class_id === 'string' && !!session.class_id && Number.isInteger(session.round_number);
}

/** This lesson's leaves, in the server's order (display name, then ID). */
export function leavesFor(session: Row, replacements: ClassReplacements): PupilLeave[] {
  return replacements.leaves.filter(leave => leave.original_id === session.id);
}

/** The class's pupils who can still take leave from this lesson: members, minus those already on leave from it. */
export function leaveCandidates(session: Row, members: Row[], leaves: PupilLeave[]): string[] {
  const onLeave = new Set(leaves.map(leave => leave.student_id));
  return [...new Set(members.filter(m => m.class_id === session.class_id && typeof m.student_id === 'string')
    .map(m => String(m.student_id)))].filter(id => !onLeave.has(id));
}

/**
 * The meetings book_pupil_makeup would accept as this pupil's make-up (migration 20261110090000): booked, timetabled, of
 * a class, not a catch-up, private or intro meeting, and not the missed lesson. In the pupil's own class only a make-up
 * that is not in a replacement link; in another class only one the pupil is not a member of. The finance-decision check
 * stays the server's (its refusal is worded). Meetings that have ended are not offered, nor the current host.
 * Own class first, then by start.
 */
export function hostCandidates(leave: PupilLeave, original: Row, sessions: Row[], members: Row[], replacements: ClassReplacements, now: number): Row[] {
  const linked = new Set(replacements.links.flatMap(link => [link.original_id, link.successor_id]));
  const pupilClasses = new Set(members.filter(m => m.student_id === leave.student_id).map(m => m.class_id));
  return sessions.filter(s => s.id !== original.id && s.id !== leave.host_id && s.status === 'scheduled' && s.unscheduled !== true
    && typeof s.class_id === 'string' && !!s.class_id && !['catchup', 'private', 'intro'].includes(s.kind)
    && Number.isFinite(Date.parse(s.ends_at)) && Date.parse(s.ends_at) > now
    && (s.class_id === original.class_id ? s.kind === 'makeup' && !linked.has(s.id) : !pupilClasses.has(s.class_id)))
    .sort((a, b) => Number(b.class_id === original.class_id) - Number(a.class_id === original.class_id)
      || Date.parse(a.starts_at) - Date.parse(b.starts_at) || String(a.id).localeCompare(String(b.id)));
}

/** Groups the candidates by class for the host select's optgroups, keeping their order. */
export function groupByClass(meetings: Row[]): { classId: string; meetings: Row[] }[] {
  const groups: { classId: string; meetings: Row[] }[] = [];
  for (const meeting of meetings) {
    const last = groups.at(-1);
    if (last && last.classId === meeting.class_id) last.meetings.push(meeting);
    else groups.push({ classId: String(meeting.class_id), meetings: [meeting] });
  }
  return groups;
}

export const leaveErrors = {
  'Only a booked class lesson can take a pupil\'s leave': 'notLesson',
  'This pupil is not in this class': 'notMember',
  'This pupil already has leave for this lesson': 'duplicate',
  'Marked present in this lesson': 'present',
  'This leave is closed. Reopen it first.': 'closedFirst',
  'This meeting cannot host a make-up': 'notHost',
  'This lesson was cancelled for the whole class': 'cancelled',
  'Already booked in this meeting': 'sameHost',
  'In the pupil\'s own class, only a make-up meeting can host': 'ownClass',
  'This meeting already replaces another lesson. Unlink it first.': 'linked',
  'Confirmed as a separate paid class. Withdraw that first.': 'decided',
  'This pupil is already in that class': 'member',
  'No make-up is booked': 'notBooked',
  'This leave is already closed': 'alreadyClosed',
  'Unbook the make-up first': 'unbookFirst',
  'This leave is not closed': 'notClosed',
  'Leave unavailable': 'changed',
  'Session unavailable': 'changed',
} as const;
export type LeaveErrorKey = (typeof leaveErrors)[keyof typeof leaveErrors];

/** The refusal's key by the server's message (its text is never shown); undefined falls back to friendlyError. */
export function leaveErrorKey(error: unknown): LeaveErrorKey | undefined {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && Object.hasOwn(leaveErrors, message) ? leaveErrors[message as keyof typeof leaveErrors] : undefined;
}

/** list_session_visitors' answer, read tolerantly: pupil ID and display name only. */
export function readVisitors(value: unknown): { student_id: string; display_name: string | null }[] {
  return Array.isArray(value) ? value.filter((v): v is { student_id: string; display_name: unknown } => !!v && typeof v.student_id === 'string')
    .map(v => ({ student_id: v.student_id, display_name: typeof v.display_name === 'string' ? v.display_name : null })) : [];
}
