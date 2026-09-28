export const reportsEn = {
  selectClass: '1. Choose a class', selectDay: '2. Pick a teaching day', selectSession: '3. Write your report',
  classPrompt: 'Choose a class to start', allClasses: 'All classes', historyClass: 'Historical report',
  pastHelp: 'Pick any past scheduled session assigned to you. Drafts and returned reports can be edited and submitted again.',
  noDay: 'No reportable session on this day. Pick a marked day or another month.', noReports: 'No reports yet.',
  reports: 'Reports by class', reportsCount: 'Reports', waiting: 'Waiting for approval', changes: 'Returned for changes',
  recordedAmount: 'Recorded pay', pendingAmount: 'Calculated during approval', historyAmount: 'Historical record — excluded from current pay',
  resubmitHelp: 'Update a returned report in Class logs, then submit again.',
  detail: 'Report details', duration: 'Minutes', guests: 'Guests', submittedAt: 'Submitted', author: 'Teacher',
  noNote: 'No note', noLessons: 'No lessons recorded', reviewError: 'Evidence could not be loaded. Try again.',
  retryEvidence: 'Retry evidence', reportStatus: 'Report status', allStatuses: 'All statuses',
  approvedAmount: 'Approved recorded pay', awaiting: 'Submitted reports', payScope: 'Pay period amounts come from school calculations. The reports below include all visible dates.',
} as const;
type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };
export type ReportsCopy = Widen<typeof reportsEn>;
