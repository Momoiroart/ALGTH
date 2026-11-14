/**
 * P4 defaults (Owner 13 Nov Q10 "Use all these answers"): one rules function fills the wizard's first draft.
 * Where each value comes from (Relief 00:54 asked for the source of each):
 *  - Campus: no account stores its campus, so it is the campus most active classes use (ties: by name), else empty.
 *  - Start, mode, length: rules — the next Monday, Weekly, 90 minutes (defaultWizardDraft).
 *  - Number of meetings: no course stores it, so it is the round size this course's past classes used most
 *    (sessions.round_number, cancelled left out; ties: the most recent round), else the standard DEFAULT_MEETINGS.
 *  - Teacher: the first teacher (by name) who may teach the course and is free at every one of these meetings;
 *    nobody while the timetable is loading or failed, so the wizard never claims a teacher is free unchecked.
 * The admin can change every value before Create. `from` says where each one came from, for the screen's words.
 */
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';
import { allowedTeachers, campusChoices, defaultTeacher, teacherChoices } from './classWizardChoices';
import { DEFAULT_MEETINGS, MAX_WIZARD_MEETINGS, defaultWizardDraft, wizardMeetings, type WizardDraft } from './classWizardModel';
import type { SetupRoomUse } from './guidedSetupScheduleModel';

export interface WizardDefaultsInput {
  /** Bangkok date (bangkokToday). */
  today: string;
  /** OpsData.classes, class_operational_courses and sessions. */
  classes: readonly Row[];
  classCourses: readonly Row[];
  sessions: readonly Row[];
  /** The chosen course, once there is one. */
  course?: OperationalCourse;
  /** Course catalog: course-teacher links and teachers (with `available`). */
  courseLinks: readonly Row[];
  teachers: readonly Row[];
  /** Timetable for the default meetings' days (useBookingRoomUse). */
  uses: readonly SetupRoomUse[] | undefined;
  ready: boolean;
  failed: boolean;
}
export interface WizardDefaults {
  draft: WizardDraft;
  from: {
    campus: 'mostUsed' | 'none';
    count: 'pastClasses' | 'standard';
    teacher: 'free' | 'checking' | 'notChecked' | 'noneFree' | 'pickCourse';
  };
  /** How many past rounds the meeting count was read from (0 = standard). */
  pastRounds: number;
}

/** The round size this course's past classes used most; ties go to the most recent round. null = no past rounds. */
export function usualMeetingCount(courseId: string, classCourses: readonly Row[], sessions: readonly Row[]): { count: number; rounds: number } | null {
  const classIds = new Set(classCourses.filter(link => link.course_id === courseId).map(link => String(link.class_id)));
  const rounds = new Map<string, { size: number; first: string }>();
  for (const s of sessions) {
    if (!classIds.has(String(s.class_id)) || s.status === 'cancelled' || !Number.isInteger(s.round_number) || (s.round_number as number) < 1) continue;
    const key = `${s.class_id}|${s.round_number}`, at = String(s.starts_at ?? '');
    const round = rounds.get(key);
    if (round) { round.size++; if (at < round.first) round.first = at; } else rounds.set(key, { size: 1, first: at });
  }
  const bySize = new Map<number, { times: number; latest: string }>();
  for (const { size, first } of rounds.values()) {
    if (size > MAX_WIZARD_MEETINGS) continue;
    const seen = bySize.get(size);
    if (seen) { seen.times++; if (first > seen.latest) seen.latest = first; } else bySize.set(size, { times: 1, latest: first });
  }
  const best = [...bySize].sort((a, b) => b[1].times - a[1].times || b[1].latest.localeCompare(a[1].latest))[0];
  return best ? { count: best[0], rounds: [...bySize.values()].reduce((n, v) => n + v.times, 0) } : null;
}

export function wizardDefaults(input: WizardDefaultsInput): WizardDefaults {
  const { activeBranches } = campusChoices(input.classes);
  const start = defaultWizardDraft(input.today, activeBranches);
  const usual = input.course ? usualMeetingCount(input.course.id, input.classCourses, input.sessions) : null;
  const schedule = { ...start.schedule, count: usual?.count ?? DEFAULT_MEETINGS };
  const draft: WizardDraft = { ...start, courseId: input.course?.id ?? '', schedule };

  let teacher: WizardDefaults['from']['teacher'] = 'pickCourse';
  if (input.course) {
    const choices = teacherChoices(input.teachers, allowedTeachers(input.course, input.courseLinks), input.uses, wizardMeetings(schedule), input.ready, input.failed);
    draft.teacherId = defaultTeacher(choices);
    teacher = draft.teacherId ? 'free' : input.failed ? 'notChecked' : choices.some(t => t.busy === null) || !input.ready ? 'checking' : 'noneFree';
  }
  return { draft, from: { campus: draft.campus ? 'mostUsed' : 'none', count: usual ? 'pastClasses' : 'standard', teacher }, pastRounds: usual?.rounds ?? 0 };
}
