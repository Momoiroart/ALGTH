export const weekCalendarEn = {
  view: 'Calendar view', day: 'Day', week: 'Week', month: 'Month',
  previous: 'Previous week', next: 'Next week', today: 'Today', date: 'Choose a date',
  exportWeek: 'Export this week', exportDay: 'Export this day',
  title: 'Week timetable', list: 'Meetings on the selected day', skip: 'Go to the readable day list',
  help: 'Blocks show real meeting times. Choose a day heading for Day view. Use the list below for small or crowded blocks.',
  scope: 'Warnings cover meetings you can view. Booking checks still apply.',
  allRooms: 'All rooms', branchColours: 'Branch colours', other: 'Other / unassigned',
  status: 'Class status', unknownStatus: 'Status unavailable', review: 'Awaiting review', declined: 'Declined',
  previousDay: 'Previous day', nextDay: 'Next day', openDay: 'Open Day view',
  noSessions: 'No meetings this week.', noMatches: 'No meetings match these filters.',
  count: (n: number) => `${n} ${n === 1 ? 'meeting' : 'meetings'}`,
  conflicts: (n: number) => `${n} ${n === 1 ? 'meeting with a conflict' : 'meetings with conflicts'}`,
  before: 'Continues from the previous day', after: 'Continues into the next day',
  earlier: 'Started earlier', later: 'Ends later', unavailableDay: 'Outside calendar range',
  open: 'Open meeting', shared: 'Shared room', cancelled: 'Cancelled',
  teacherConflict: 'Teacher overlap', roomConflict: 'Room overlap',
};
export type WeekCalendarCopy = typeof weekCalendarEn;
