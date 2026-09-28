export const calendarEn = {
  recovered: 'Calendar updated.',
  month: 'Calendar month', previous: 'Previous month', next: 'Next month', today: 'This month',
  timezone: 'Bangkok time · UTC+7', weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  linkedClass: 'Class from link',
  all: 'All', course: 'Course', classStatus: 'Class status', sessionStatus: 'Session status', accountStatus: 'Teacher account status', activeAccount: 'Active',
  statuses: { scheduled: 'Scheduled', cancelled: 'Cancelled' } as Record<string, string>,
  classStatuses: { active: 'Active', paused: 'Paused', archived: 'Archived' } as Record<string, string>,
  selectedDay: 'Selected day', noDaySessions: 'No sessions on this day.', details: 'Session details', close: 'Close details',
  sessionCount: 'sessions', chooseDay: 'Choose day', cancellation: 'Cancellation reason', reasonRequired: 'Enter a reason before cancelling.',
  manage: 'Change this session', start: 'Starts (Bangkok)', end: 'Ends (Bangkok)', save: 'Save changes',
  checkingReports: 'Checking whether this meeting has a report…', reportCheckError: 'Could not check its reports. Try again before cancelling.',
  submittedCannotCancel: 'A report has been submitted for this meeting. Review or return it before cancelling.',
  approvedCannotCancel: 'An approved report belongs to this meeting, so it cannot be cancelled here.', openReports: 'Open class logs',
  periodLocked: 'This pay period is locked. The meeting cannot be cancelled.',
  reportChanged: 'A report was submitted while you were viewing this meeting. Review it before cancelling.',
  sessionChanged: 'This meeting has changed. Refresh the calendar before trying again.',
};
export type CalendarCopy = typeof calendarEn;
