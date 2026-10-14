export const denseCalendarEn = {
  title: 'Classes on this day', sessions: 'sessions', classes: 'classes', cancelled: 'Cancelled',
  search: 'Find a class', searchPlaceholder: 'Class name, ID, teacher or room',
  branch: 'Branch', allBranches: 'All branches', unassigned: 'Unassigned branch',
  branchNames: { 'branch:samyan': 'Samyan', 'branch:pinklao': 'Pinklao', 'branch:ekkamai': 'Ekkamai', 'branch:eakamai': 'Ekkamai', 'branch:online': 'Online' } as Record<string, string>,
  showing: 'Showing', of: 'of', classId: 'Class ID', classCode: 'Class code',
  teacher: 'Teacher', room: 'Room', course: 'Course', sharedRoom: 'Shared room',
  missingClass: 'Class details unavailable', missingTeacher: 'Teacher details unavailable',
  missingRoom: 'No room assigned', scheduled: 'Scheduled', details: 'Open session details',
  noSessions: 'No sessions on this day.', noMatches: 'No meetings match these filters.', clearFilters: 'Show all classes',
  timezone: 'Bangkok time · UTC+7',
  previousDay: 'Previous day', laterDay: 'Next day',
  manageRoom: 'Choose a room to manage', saveRoom: 'Save room',
  exportMonth: 'Export this month',
  allowSharing: 'Allow classes to share this room',
  sharingHelp: 'Different teachers can use a shared room at the same time. A teacher can only teach one class at a time.',
  sharingConflict: 'Move or cancel overlapping classes before turning sharing off. Your room has not changed.',
};
export type DenseCalendarCopy = typeof denseCalendarEn;
