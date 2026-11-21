/**
 * T1 P4·C class page: the status band (Lessons, Pupils, Parents, Class details) with ONE Next button, on Claude's
 * StatusBand kit piece (P4-k). Target picture: .impeccable/critique/P4C-target/out-en/P4C class page EN.png
 * (AUTO-APPROVED 20 Nov 12:05).
 */
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, CircleAlert } from 'lucide-react';
import { StatusBand, WizardButton, type BandStep } from '@algorithmics/ui';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { loadClassDetails } from '../classDetails';
import { classPageEn, classPageTh } from './class-page.i18n';
import { classSetup, classSetupFacts, setupPupils, setupTarget, type ClassSetup, type SetupPupil, type SetupStep, type SetupStepKey } from './classSetupModel';
import { classLessons } from '../lessonChipsModel';
import type { OpsData } from '../useOps';
import { useClassOpenInvites, useClassParentLinks } from './useClassParentLinks';

const icon = (Icon: typeof Check) => <Icon size={18} strokeWidth={2.25} aria-hidden="true" />;

export function ClassSetupBand({ setup, locale, onNext, quiet = false, hasRoom = true, hasWeekly = true }: {
  setup: ClassSetup; locale: 'en' | 'th';
  onNext?: () => void;
  /** The page head already shows a more urgent main button (course or pay problem): keep one main button, the parts only. */
  quiet?: boolean;
  /** Whether the class has a default room and a saved weekly time, so the band never claims "room, times" when missing. */
  hasRoom?: boolean; hasWeekly?: boolean;
}) {
  const pc = locale === 'en' ? classPageEn : classPageTh, s = pc.setup;
  const subOf = (step: SetupStep) => {
    if (step.key === 'lessons') return s.lessons(step.done, step.total);
    if (step.key === 'pupils') return s.pupils(step.done);
    if (step.key === 'parents') return step.note === 'noLogin' ? s.parentsNoLogin : s.parents(step.done, step.total);
    if (step.state !== 'done') return s.detailsMissing;
    return hasRoom && hasWeekly ? s.details : s.detailsPartial(step.done, hasRoom, hasWeekly);
  };
  const steps: BandStep[] = setup.steps.map(step => ({
    key: step.key,
    name: s.steps[step.key],
    sub: subOf(step),
    // The kit has three looks: done, to do, and "now" = the one the Next button leads to. "Waiting" (parents before any
    // pupil) reads as to do, its line says why.
    state: step.state === 'done' ? 'done' : step.key === setup.next ? 'now' : 'todo',
    stateLabel: s.state[step.state],
  }));
  return <div className="admin-class-setup kit-staff">
    {/* The kit draws `left` in the to-do amber, so "Class is ready" is not passed there (REQUEST to Claude for a done
        tone); when all is done the four ticks say it, and a screen reader hears it from the status line. */}
    {!setup.next && <p className="kit-sr" role="status">{s.allDone}</p>}
    <StatusBand label={s.label} steps={steps} left={setup.next ? s.left(setup.left) : undefined}
      doneIcon={icon(Check)} todoIcon={icon(CircleAlert)}
      next={setup.next && !quiet ? <WizardButton variant="primary" big iconAfter={<ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" />} onClick={onNext}>
        {s.next[setup.next]}
      </WizardButton> : undefined} />
  </div>;
}

export type SetupTarget = NonNullable<ReturnType<typeof setupTarget>>;
export interface ClassSetupState {
  setup: ClassSetup;
  /** The class's pupils by name with sign-in state and linked parents' names (the Overview's pupil rows). */
  pupils: SetupPupil[];
  hasRoom: boolean; hasWeekly: boolean;
  targetOf: (key: SetupStepKey | null) => SetupTarget | null;
}

/**
 * The setup state of one class: reads its pupils' parent links and counts the steps from the page's rows. `loading`
 * while the parent links are read (the Parents step must never claim "0 linked" before they are in); null when off.
 * A hook, so the class page calls it before its early return.
 */
export function useClassSetup({ data, classId, algonova, teacherId, weeklyPattern, active }: {
  data: Pick<OpsData, 'class_members' | 'student_profiles' | 'profiles' | 'lessons' | 'class_courses' | 'courses' | 'modules' | 'class_lesson_access' | 'sessions'>;
  classId: string | undefined; algonova: boolean; teacherId: unknown; weeklyPattern?: unknown; active: boolean;
}): ClassSetupState | 'loading' | null {
  const auth = useAuth();
  const members = classId ? data.class_members.filter(m => m.class_id === classId).map(m => String(m.student_id)) : [];
  const links = useClassParentLinks(classId, members, active);
  const invites = useClassOpenInvites(classId, members, active);
  // Same cache key as DetailsCard / ClassDetailsPanel, so no extra read.
  const details = useQuery({ queryKey: ['class-details', auth.profile?.org_id, auth.session?.user.id, classId],
    enabled: active && !!classId && !!auth.session?.user.id, retry: false,
    queryFn: async () => loadClassDetails(await getSupabaseClient(), classId!) });
  if (!active || !classId) return null;
  if (members.length && !links.data && !links.isError) return 'loading';
  const pupils = setupPupils(classId, data, links.data ?? [], invites.data ?? []);
  const lessons = algonova ? [] : classLessons(data as OpsData, classId);
  const meetings = data.sessions.filter(s => s.class_id === classId && s.status !== 'cancelled').length;
  const setup = classSetup(classSetupFacts(classId, { algonova, lessons, access: data.class_lesson_access, pupils, teacher: teacherId, meetings }));
  const hasRoom = !!(details.data?.available && details.data.details?.default_room_id);
  const hasWeekly = Array.isArray(weeklyPattern) && weeklyPattern.length > 0;
  return { setup, pupils, hasRoom, hasWeekly, targetOf: key => setupTarget(key, pupils) };
}
