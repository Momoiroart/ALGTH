export const calendarEn = {
  recovered: 'Calendar updated.',
  month: 'Calendar month', previous: 'Previous month', next: 'Next month', today: 'This month',
  timezone: 'Bangkok time · UTC+7', weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  linkedClass: 'Class from link',
  all: 'All', course: 'Course', classStatus: 'Class status', sessionStatus: 'Session status', accountStatus: 'Teacher account status', activeAccount: 'Active',
  statuses: { scheduled: 'Scheduled', cancelled: 'Cancelled' } as Record<string, string>,
  classStatuses: { active: 'Active', paused: 'Paused', archived: 'Archived' } as Record<string, string>,
  selectedDay: 'Selected day', noDaySessions: 'No sessions on this day.', details: 'Session details', close: 'Close details',
  sessionCount: 'sessions', chooseDay: 'Choose day', cancellation: 'Cancellation reason',
  manage: 'Change this session', start: 'Starts (Bangkok)', end: 'Ends (Bangkok)', save: 'Save changes',
};
export type CalendarCopy = typeof calendarEn;
