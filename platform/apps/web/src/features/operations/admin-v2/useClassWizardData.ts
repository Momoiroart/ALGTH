/**
 * Loads what the class wizard needs and runs it through the rules (classWizardModel + classWizardChoices).
 * Reads only: the course catalog (courses, course teachers, teacher names, pay_rates) and the timetable for the
 * plan's own days. Classes and rooms come from the admin's OpsData already on the page. No service role.
 */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { useBookingRoomUse } from '../bookingRoomUse';
import { loadCourseCatalog } from '../CourseCatalogWorkspace';
import type { OpsData } from '../useOps';
import { meetingClashes, payPreview, stepProblems, wizardMeetings, type WizardDraft } from './classWizardModel';
import { allowedTeachers, campusChoices, courseChoices, roomChoices, roomUseDays, teacherChoices } from './classWizardChoices';
import type { SetupRoomUse } from './guidedSetupScheduleModel';
import { wizardDefaults } from './classWizardDefaults';
import { confirmedCourseRate, coursePayDraft } from '../coursePayDefaults';
import { bangkokToday } from './feeModel';
import { lessonCourseChoices } from './lessonCourseChoices';

export type ClassWizardData = ReturnType<typeof useClassWizardData>;

/** `active` is false while the wizard view is hidden: then nothing is read (P4 minor: no reads while hidden). */
export function useClassWizardData(data: Pick<OpsData, 'classes' | 'rooms' | 'sessions' | 'class_operational_courses'>, draft: WizardDraft, active = true) {
  const auth = useAuth();
  // Same key as the course catalog page, so both share one read.
  const catalog = useQuery({ queryKey: ['operational-course-catalog', auth.session?.user.id, auth.profile?.org_id],
    enabled: active && !!auth.profile && auth.roles.includes('admin'), queryFn: async () => loadCourseCatalog(await getSupabaseClient()) });
  const meetings = useMemo(() => wizardMeetings(draft.schedule), [draft.schedule]);
  const timetable = useBookingRoomUse(active ? roomUseDays(meetings) : []);
  const uses = timetable.data as SetupRoomUse[] | undefined;
  const ready = timetable.isSuccess && !timetable.isFetching, failed = timetable.isError;

  return useMemo(() => {
    const courses = courseChoices(catalog.data?.courses ?? null);
    const course = courses.find(c => c.id === draft.courseId);
    // P4·C step 1: the cards are lesson courses; draft.courseId stays the sold course behind the picked card.
    const today = bangkokToday();
    const lessonCourses = lessonCourseChoices(catalog.data?.lessonCourses ?? [], catalog.data?.lessons ?? [], courses, auth.locale)
      .map(choice => {
        if (!choice.sold) return { ...choice, rate: undefined, teacherCount: 0 };
        const rate = confirmedCourseRate(coursePayDraft(choice.sold), catalog.data?.rates ?? [], today);
        const allow = allowedTeachers(choice.sold, catalog.data?.links ?? []);
        const teacherCount = (catalog.data?.teachers ?? []).filter(t => t.available === true && (!allow || allow.includes(String(t.id)))).length;
        return { ...choice, rate, teacherCount };
      });
    const lessonCourse = lessonCourses.find(c => !!course && c.sold?.id === course.id);
    const allowed = allowedTeachers(course, catalog.data?.links ?? []);
    const clash = meetingClashes(uses, meetings, draft.teacherId, draft.roomId, ready, failed);
    const clashCount = clash.clashes.length, checked = clash.state === 'clear' || clash.state === 'clash';
    return {
      loading: catalog.isLoading, catalogFailed: catalog.isError, catalogReady: catalog.isSuccess, retryCatalog: () => void catalog.refetch(),
      retryTimetable: () => void timetable.refetch(), timetableReady: ready, timetableFailed: failed,
      /** First draft (rules in classWizardDefaults): campus, next Monday, Weekly, 90 min, the usual count, a free teacher. */
      defaults: (today: string, forCourse?: typeof course) => wizardDefaults({ today, classes: data.classes,
        classCourses: data.class_operational_courses ?? [], sessions: data.sessions ?? [], course: forCourse,
        courseLinks: catalog.data?.links ?? [], teachers: catalog.data?.teachers ?? [], uses, ready, failed }),
      ...campusChoices(data.classes), courses, course, lessonCourses, lessonCourse, meetings,
      teachers: teacherChoices(catalog.data?.teachers ?? [], allowed, uses, meetings, ready, failed),
      rooms: roomChoices(data.rooms, uses, meetings, ready),
      clash, pay: payPreview(course, catalog.data?.rates ?? [], meetings),
      /** Create stays blocked until the timetable check is done and clear. */
      problems: (step: WizardDraft['step']) => stepProblems(draft, step, { allowedTeachers: allowed, clashCount, checked }),
    };
  }, [catalog.data, catalog.isLoading, catalog.isError, catalog.isSuccess, data.classes, data.rooms, data.sessions, data.class_operational_courses, draft, meetings, uses, ready, failed, auth.locale]);
}
