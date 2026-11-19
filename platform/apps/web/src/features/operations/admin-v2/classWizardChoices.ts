/**
 * What the class wizard offers on each step: campus chips, course cards, teachers (free first) and rooms.
 * Pure: the data hook loads rows and the screen shows these lists.
 */
import { busyRooms, meetingSpan } from '../bookingRoomUse';
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';
import { meetingClashes, type WizardMeeting } from './classWizardModel';
import type { SetupRoomUse } from './guidedSetupScheduleModel';

const byName = (a: string, b: string) => a.localeCompare(b);
const branchOf = (row: Row) => typeof row.branch === 'string' ? row.branch.trim() : '';

/** Campus chips: campuses of current (not archived) classes, most used first, ties by name.
 * activeBranches feeds defaultWizardDraft (the campus most active classes use). */
export function campusChoices(classes: readonly Row[]): { campuses: string[]; activeBranches: string[] } {
  const counts = new Map<string, number>();
  for (const row of classes) {
    const branch = branchOf(row);
    if (branch && row.status !== 'archived') counts.set(branch, (counts.get(branch) ?? 0) + 1);
  }
  return {
    campuses: [...counts].sort((a, b) => b[1] - a[1] || byName(a[0], b[0])).map(([branch]) => branch),
    activeBranches: classes.filter(row => row.status === 'active').map(branchOf).filter(Boolean),
  };
}

/** Course cards: active courses by name. null = the catalog is not there. */
export const courseChoices = (courses: readonly OperationalCourse[] | null): OperationalCourse[] =>
  (courses ?? []).filter(course => course.status === 'active').sort((a, b) => byName(a.name, b.name));

/** null = any teacher may teach it; otherwise only the linked teachers. No course = nobody yet. */
export function allowedTeachers(course: OperationalCourse | undefined, links: readonly Row[]): string[] | null {
  if (!course) return [];
  return course.restrict_teachers ? links.filter(link => link.course_id === course.id).map(link => String(link.teacher_id)) : null;
}

/** busy: meetings this teacher already teaches at; null while the timetables are loading or failed. */
/** admin: this teacher is also a school admin, so never the wizard's starting pick (they may still be chosen by hand). */
export interface TeacherChoice { id: string; name: string; busy: number | null; admin?: true }
export function teacherChoices(teachers: readonly Row[], allowed: readonly string[] | null, uses: readonly SetupRoomUse[] | undefined,
  meetings: readonly WizardMeeting[], ready: boolean, failed: boolean): TeacherChoice[] {
  const rank = (t: TeacherChoice) => t.busy === 0 ? 0 : t.busy === null ? 1 : 2;
  return teachers.filter(t => t.available === true && (!allowed || allowed.includes(String(t.id))))
    .map(t => {
      const found = meetingClashes(uses, meetings, String(t.id), '', ready, failed);
      const busy = found.state === 'checking' || found.state === 'unavailable' ? null : found.clashes.filter(c => c.teacher).length;
      return { id: String(t.id), name: String(t.display_name ?? ''), busy, ...(t.admin === true ? { admin: true as const } : {}) };
    })
    .sort((a, b) => rank(a) - rank(b) || (a.busy ?? 0) - (b.busy ?? 0) || byName(a.name, b.name));
}

/** The wizard's starting teacher: the first one free at every meeting who is not also an admin, or none. */
export const defaultTeacher = (choices: readonly TeacherChoice[]) => choices.find(t => t.busy === 0 && !t.admin)?.id ?? '';

/** busy: in use at one or more meetings; null while loading. */
export interface RoomChoice { id: string; name: string; busy: boolean | null }
export function roomChoices(rooms: readonly Row[], uses: readonly SetupRoomUse[] | undefined, meetings: readonly WizardMeeting[], ready: boolean): RoomChoice[] {
  return rooms.filter(room => room.active !== false)
    .map(room => ({ id: String(room.id), name: String(room.name ?? ''),
      busy: ready && uses ? meetings.some(m => busyRooms(uses, meetingSpan(m)).has(String(room.id))) : null }))
    .sort((a, b) => byName(a.name, b.name));
}

/** Days to read timetables for: each meeting day once, plus the day after the last (as the setup schedule does). */
export function roomUseDays(meetings: readonly WizardMeeting[]): string[] {
  const days = [...new Set(meetings.map(m => m.day))].sort();
  return days.length ? [...days, new Date(Date.parse(`${days.at(-1)}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)] : [];
}
