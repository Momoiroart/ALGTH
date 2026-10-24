import type { MeetingDraft } from './irregularBookingModel';
import { MAX_SETUP_MEETINGS } from './admin-v2/guidedSetupScheduleModel';

export function chosenDateBookingUrl(classId: string): string {
  return `/admin/calendar?class=${encodeURIComponent(classId)}&booking=chosen-dates`;
}

export type SetupBookingPlan = { classId: string; meetings: MeetingDraft[] };
/** Navigation state survives reloads and history, so it is re-checked before it becomes a booking draft. */
export function setupBookingPlan(state: unknown, classId: string, teacherIds: readonly string[], roomIds: readonly string[]): MeetingDraft[] | null {
  const plan = (state as { setupPlan?: SetupBookingPlan } | null)?.setupPlan;
  if (!plan || plan.classId !== classId || !Array.isArray(plan.meetings) || !plan.meetings.length || plan.meetings.length > MAX_SETUP_MEETINGS) return null;
  const days = new Set<string>();
  const valid = plan.meetings.every(m => m && typeof m === 'object' && typeof m.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.day) && !days.has(m.day) && !!days.add(m.day) &&
    typeof m.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(m.time) && Number.isInteger(m.minutes) && m.minutes >= 15 && m.minutes <= 480 &&
    teacherIds.includes(m.teacher) && (m.room === '' || roomIds.includes(m.room)));
  return valid ? plan.meetings.map(({ day, time, minutes, teacher, room }) => ({ day, time, minutes, teacher, room })) : null;
}
