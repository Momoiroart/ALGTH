import type { FamilyCopy } from '../../i18n/family.en';
import type { SessionState } from './scheduleModel';

/** The words the class calendar needs. The family page passes its own copy; My schedule passes the learner's, written
 * for a child (studentEn.schedule and studentTh.schedule carry the same keys). */
export type ClassCalendarCopy = Pick<FamilyCopy,
  'calendar' | 'prevMonth' | 'nextMonth' | 'thisMonth' | 'monthList' | 'noSessionsMonth' | 'calendarUnavailable' | 'tryAgain'
  | 'calendarView' | 'viewWeek' | 'viewMonth' | 'prevWeek' | 'nextWeek' | 'today' | 'weekList' | 'noSessionsWeek'
  | 'calendarLoading' | 'weekNote' | 'todayBadge' | 'startedBefore' | 'endsAfter' | 'sessionOpen' | 'legend' | 'legendOther'
  | 'detailWhen' | 'detailLength' | 'detailMinutes' | 'detailRoom' | 'detailType' | 'detailStatus' | 'detailReason'
  | 'statusScheduled' | 'statusNow' | 'statusCancelled' | 'statusDone' | 'close' | 'kinds'>
  // Only the parent page shows why a class was cancelled, as a fixed category; the learner's copy has none.
  & Partial<Pick<FamilyCopy, 'cancelCategories'>>;

/** The words for a class's state (sessionState), the same in the week list, the month list and the details. */
export const statusText = (state: SessionState, t: ClassCalendarCopy) =>
  state === 'cancelled' ? t.statusCancelled : state === 'done' ? t.statusDone : state === 'now' ? t.statusNow : t.statusScheduled;
