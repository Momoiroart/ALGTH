import type { OpsData, Row } from './useOps';

export function workspaceSessions(sessions: Row[], userId: string | undefined, admin: boolean) {
  return sessions.filter(session => admin || session.teacher_id === userId);
}
/** Occupancy is a snapshot of scheduled session intervals, not a staffing promise. */
export function liveSchool(data: OpsData, now: number) {
  const live = data.sessions.filter(s => s.status === 'scheduled' && Date.parse(s.starts_at) <= now && now < Date.parse(s.ends_at));
  const classIds = new Set(live.map(s => s.class_id));
  const teacherIds = new Set(live.map(s => s.teacher_id));
  const students = new Set(data.class_members.filter(m => classIds.has(m.class_id)).map(m => m.student_id));
  const available = data.profiles.filter(p => p.status === 'active' && !teacherIds.has(p.id) && data.user_roles.some(r => r.user_id === p.id && r.role === 'teacher'));
  return { classes: classIds.size, students: students.size, available: available.length };
}
export function reportsToWrite(sessions: Row[], logs: Row[], userId: string | undefined, now: number) {
  return workspaceSessions(sessions, userId, false).filter(s => s.status === 'scheduled' && Date.parse(s.ends_at) <= now && !logs.some(l => l.session_id === s.id && l.author_id === userId));
}
