/**
 * T1 P4·C class page: the status band (Lessons, Pupils, Parents, Class details) with ONE Next button, composed from
 * existing Lantern Isles kit pieces (@algorithmics/ui StepRail + WizardButton) per Relief ANSWER 13:36. Target picture:
 * .impeccable/critique/P4C-target/out-en/P4C class page EN.png (AUTO-APPROVED 20 Nov 12:05).
 * Swapped for Claude's dedicated StatusBand when it lands (queued after CK L1).
 */
import { ArrowRight, Check } from 'lucide-react';
import { StepRail, WizardButton, type WizardStep } from '@algorithmics/ui';
import { classPageEn, classPageTh } from './class-page.i18n';
import { classSetup, classSetupFacts, setupPupils, setupTarget, type ClassSetup, type SetupStepKey } from './classSetupModel';
import { classLessons } from '../lessonChipsModel';
import type { OpsData } from '../useOps';
import { useClassParentLinks } from './useClassParentLinks';

export function ClassSetupBand({ setup, locale, onGo, onNext, quiet = false }: {
  setup: ClassSetup; locale: 'en' | 'th';
  onGo?: (key: SetupStepKey) => void;
  onNext?: () => void;
  /** The page head already shows a more urgent main button (course or pay problem): keep one main button, the rail only. */
  quiet?: boolean;
}) {
  const pc = locale === 'en' ? classPageEn : classPageTh, s = pc.setup;
  const subOf = (key: SetupStepKey, done: number, total: number) => {
    if (key === 'lessons') return s.lessons(done, total);
    if (key === 'pupils') return s.pupils(done);
    if (key === 'parents') return s.parents(done, total);
    return done === 0 ? s.detailsMissing : s.details;
  };
  const steps: WizardStep[] = setup.steps.map(step => ({
    key: step.key,
    name: s.steps[step.key],
    sub: subOf(step.key, step.done, step.total),
    state: step.state === 'done' ? 'done' : step.key === setup.next ? 'now' : 'ahead',
    stateLabel: s.state[step.state],
  }));
  return <div className="admin-class-setup-band kit-staff" role="region" aria-label={s.label}>
    <div className="admin-class-setup-rail">
      <StepRail label={s.label} steps={steps} count={s.left(setup.left)}
        doneIcon={<Check size={16} strokeWidth={2.25} aria-hidden="true" />}
        onGo={onGo as ((key: string) => void) | undefined} />
    </div>
    <div className="admin-class-setup-next">
      {setup.next ? <>
        {!quiet && <WizardButton variant="primary" big iconAfter={<ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />} onClick={onNext}>
          {s.next[setup.next]}
        </WizardButton>}
      </> : <p className="admin-class-setup-ready" role="status"><Check size={20} strokeWidth={1.75} aria-hidden="true" />{s.allDone}</p>}
    </div>
  </div>;
}

export type SetupTarget = NonNullable<ReturnType<typeof setupTarget>>;

/**
 * The setup state of one class: reads its pupils' parent links and counts the steps from the page's rows. Returns
 * null while it must not be shown (off, or the parent links are still being read: the Parents step must never claim
 * "0 linked" before they are in). A hook, so the class page calls it before its early return.
 */
export function useClassSetup({ data, classId, algonova, teacherId, active }: {
  data: Pick<OpsData, 'class_members' | 'student_profiles' | 'profiles' | 'lessons' | 'class_courses' | 'courses' | 'modules' | 'class_lesson_access' | 'sessions'>;
  classId: string | undefined; algonova: boolean; teacherId: unknown; active: boolean;
}): { setup: ClassSetup; targetOf: (key: SetupStepKey | null) => SetupTarget | null } | null {
  const members = classId ? data.class_members.filter(m => m.class_id === classId).map(m => String(m.student_id)) : [];
  const links = useClassParentLinks(classId, members, active);
  if (!active || !classId) return null;
  if (members.length && !links.data && !links.isError) return null;
  const pupils = setupPupils(classId, data, links.data ?? []);
  const lessons = algonova ? [] : classLessons(data as OpsData, classId);
  const meetings = data.sessions.filter(s => s.class_id === classId && s.status !== 'cancelled').length;
  const setup = classSetup(classSetupFacts(classId, { algonova, lessons, access: data.class_lesson_access, pupils, teacher: teacherId, meetings }));
  return { setup, targetOf: key => setupTarget(key, pupils) };
}
