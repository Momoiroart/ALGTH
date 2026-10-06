import type { FamilyCopy } from '../../i18n/family.en';

/** The words the class calendar needs. The family page passes its own copy; My schedule passes the learner's, written
 * for a child (studentEn.schedule and studentTh.schedule carry the same keys). */
export type ClassCalendarCopy = Pick<FamilyCopy,
  'calendar' | 'prevMonth' | 'nextMonth' | 'thisMonth' | 'monthList' | 'noSessionsMonth' | 'calendarUnavailable' | 'tryAgain'
  | 'calendarView' | 'viewWeek' | 'viewMonth' | 'prevWeek' | 'nextWeek' | 'today' | 'weekGrid' | 'weekList' | 'noSessionsWeek'
  | 'calendarLoading' | 'weekNote' | 'todayBadge' | 'startedBefore' | 'endsAfter' | 'sessionOpen'
  | 'detailWhen' | 'detailLength' | 'detailMinutes' | 'detailRoom' | 'detailType' | 'detailStatus' | 'detailReason'
  | 'statusScheduled' | 'statusCancelled' | 'statusDone' | 'close' | 'kinds'>;
