import { getSupabaseClient } from '../../../lib/backend-client';
import type { AdminSlip } from '../../slips/api';
import type { RegistrationRow } from '../registrations/api';
import type { OpsData } from '../useOps';

export type UnplacedPupil = { studentId: string; name: string; courseId: string | null; course: string | null };

/** Pupils from linked sign-ups who are in no active class yet, once each (a pupil can appear in several sign-ups). */
export function unplacedPupils(linked: RegistrationRow[], data: Pick<OpsData, 'classes' | 'class_members' | 'profiles'>): UnplacedPupil[] {
  const active = new Set(data.classes.filter(c => c.status === 'active').map(c => c.id));
  const placed = new Set(data.class_members.filter(m => active.has(m.class_id)).map(m => m.student_id));
  const seen = new Map<string, UnplacedPupil>();
  for (const row of linked) for (const child of row.children) {
    const id = child.linked_student_id;
    if (!id || placed.has(id) || seen.has(id)) continue;
    seen.set(id, { studentId: id, name: data.profiles.find(p => p.id === id)?.display_name ?? child.nickname, courseId: row.course_id, course: row.course });
  }
  return [...seen.values()];
}

/** Active classes, those teaching the requested course first. */
export function classChoices(courseId: string | null, data: Pick<OpsData, 'classes' | 'class_courses'>) {
  const teaches = (classId: string) => !!courseId && data.class_courses.some(link => link.class_id === classId && link.course_id === courseId);
  return data.classes.filter(c => c.status === 'active')
    .map(c => ({ id: c.id as string, label: `${c.code || c.name}${c.branch ? ` · ${c.branch}` : ''}`, match: teaches(c.id) }))
    .sort((a, b) => Number(b.match) - Number(a.match) || a.label.localeCompare(b.label));
}

/** Slips still waiting for a decision across the given classes, oldest upload first.
 * shortcut: one list_payment_slips call (and one audit row) per class; switch to Claude's school-wide RPC when it reaches master. */
export async function listWaitingSlips(classIds: string[]): Promise<AdminSlip[]> {
  const client = await getSupabaseClient();
  const lists = await Promise.all(classIds.map(async id => {
    const { data, error } = await client.rpc('list_payment_slips', { p_session: null, p_class: id });
    if (error) throw error;
    return (data ?? []) as AdminSlip[];
  }));
  return waitingFirst(lists.flat());
}

export const waitingFirst = (rows: AdminSlip[]) => rows.filter(row => row.status === 'submitted').sort((a, b) => Date.parse(a.uploaded_at) - Date.parse(b.uploaded_at));
