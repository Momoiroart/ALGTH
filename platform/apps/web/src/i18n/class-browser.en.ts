export const classBrowserEn = {
  title: 'Class overview', help: 'Choose a branch, find a class, then open its roster and tools.',
  results: 'Class results', status: 'Status', teacher: 'Teacher', allTeachers: 'All teachers',
  statuses: { all: 'All statuses', active: 'Active', paused: 'Paused', archived: 'Archived', review: 'Needs review', declined: 'Declined' },
  open: (name: string) => `Open ${name}`, back: 'Back to class list',
  choose: 'Choose a class to manage', selected: 'Selected class',
  searchPlaceholder: 'Class code, name or teacher', noTeacher: 'No teacher assigned',
  pupils: (count: number) => count === 1 ? '1 pupil' : `${count} pupils`, branches: 'Browse by branch',
  previous: 'Previous page', next: 'Next page', page: (page: number, pages: number) => `Page ${page} of ${pages}`,
  range: (start: number, end: number, total: number) => `${start}–${end} of ${total} classes`,
  emptyHelp: 'Try another branch or clear the filters.', clear: 'Clear filters',
  schedule: 'Weekly time', class: 'Class', noCode: 'No code',
  moreFilters: (active: number) => active ? `More filters (${active} on)` : 'More filters',
};
export type ClassBrowserCopy = typeof classBrowserEn;
