/**
 * T1 P4·C class page after Create: the status band (Lessons, Pupils, Parents, Class details) with ONE Next button, and
 * each pupil's row state. Pure: rows in, plain facts out (no React, no reads). Target picture:
 * .impeccable/critique/P4C-target/out-en/P4C class page EN.png (AUTO-APPROVED 20 Nov 12:05).
 */
import type { Row } from '../useOps';

export type SetupStepKey = 'lessons' | 'pupils' | 'parents' | 'details';
/** done = nothing to do; todo = the admin should do it; waiting = it needs an earlier step first (parents need pupils). */
export type SetupStepState = 'done' | 'todo' | 'waiting';
export interface SetupStep { key: SetupStepKey; state: SetupStepState; done: number; total: number }
export interface ClassSetup { steps: SetupStep[]; next: SetupStepKey | null; left: number }

/** The facts the band needs, counted by the caller from the class's own rows (see classSetupFacts). */
export interface ClassSetupFacts {
  /** An Algonova class keeps its lessons on Algonova: no Lessons step here. */
  algonova: boolean;
  lessons: number; lessonsOpen: number;
  pupils: number; pupilsWithParent: number;
  teacher: boolean; meetings: number;
}

export function classSetup(f: ClassSetupFacts): ClassSetup {
  const steps: SetupStep[] = [];
  if (!f.algonova) steps.push({ key: 'lessons', state: f.lessonsOpen > 0 ? 'done' : 'todo', done: f.lessonsOpen, total: f.lessons });
  steps.push({ key: 'pupils', state: f.pupils > 0 ? 'done' : 'todo', done: f.pupils, total: f.pupils });
  steps.push({ key: 'parents', state: !f.pupils ? 'waiting' : f.pupilsWithParent >= f.pupils ? 'done' : 'todo', done: f.pupilsWithParent, total: f.pupils });
  steps.push({ key: 'details', state: f.teacher && f.meetings > 0 ? 'done' : 'todo', done: f.meetings, total: f.meetings });
  const open = steps.filter(s => s.state !== 'done');
  return { steps, next: open.find(s => s.state === 'todo')?.key ?? null, left: open.length };
}

export type PupilLogin = 'signedIn' | 'firstPassword' | 'noLogin';
export interface SetupPupil { id: string; name: string; username: string | null; login: PupilLogin; parents: string[] }

/** The class's pupils by name (Thai order), each with its sign-in state and linked parents' names. */
export function setupPupils(classId: string, rows: { class_members: Row[]; student_profiles: Row[]; profiles: Row[] }, links: readonly Row[]): SetupPupil[] {
  const name = (id: unknown) => String(rows.profiles.find(p => p.id === id)?.display_name ?? '');
  return rows.class_members.filter(m => m.class_id === classId).map(m => {
    const student = rows.student_profiles.find(s => s.user_id === m.student_id);
    const profile = rows.profiles.find(p => p.id === m.student_id);
    // roster_only = recorded with no login (bulk-people); no student profile = the same for this page.
    const login: PupilLogin = !student || profile?.status === 'roster_only' ? 'noLogin' : student.must_change_password ? 'firstPassword' : 'signedIn';
    const parents = links.filter(l => l.student_id === m.student_id).map(l => name(l.guardian_id)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'th'));
    return { id: String(m.student_id), name: name(m.student_id), username: student ? String(student.username) : null, login, parents };
  }).sort((a, b) => a.name.localeCompare(b.name, 'th') || a.id.localeCompare(b.id));
}

/** Counts for classSetup from the class's rows: lessons in its lesson courses and how many are open, pupils and parents. */
export function classSetupFacts(classId: string, input: {
  algonova: boolean; lessons: readonly Row[]; access: readonly Row[]; pupils: readonly SetupPupil[]; teacher: unknown; meetings: number;
}): ClassSetupFacts {
  const open = input.lessons.filter(l => input.access.some(a => a.class_id === classId && a.lesson_id === l.id && a.state === 'open')).length;
  return {
    algonova: input.algonova, lessons: input.lessons.length, lessonsOpen: open,
    pupils: input.pupils.length, pupilsWithParent: input.pupils.filter(p => p.parents.length).length,
    teacher: !!input.teacher, meetings: input.meetings,
  };
}

/**
 * Where the one Next button goes: the class page section that does the step (the same hashes the page already
 * deep-links: #lesson-access, #accounts), and for parents the first pupil with none linked, so the admin lands on it.
 */
export function setupTarget(next: SetupStepKey | null, pupils: readonly SetupPupil[]): { hash: string; pupil?: string } | null {
  if (next === 'lessons') return { hash: '#lesson-access' };
  if (next === 'pupils') return { hash: '#accounts' };
  if (next === 'parents') { const pupil = pupils.find(p => !p.parents.length); return pupil ? { hash: '#accounts', pupil: pupil.id } : { hash: '#accounts' }; }
  if (next === 'details') return { hash: '#class-details' };
  return null;
}
