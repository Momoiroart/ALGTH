export const adminPayEn = {
  title: 'Pay filters',
  scopeHelp: 'Totals, reports and approved-report CSV use these filters.',
  allBranches: 'All branches', allTeachers: 'All teachers', allClasses: 'All classes',
  unassigned: 'Unassigned branch', branch: 'Branch', teacher: 'Teacher', classLabel: 'Class',
  from: 'Teaching dates: from', to: 'Teaching dates: to', reset: 'Reset filters',
  datesHelp: 'Choose dates within 1–15 or 16–month end. For a split period, start on the actual cutover day.',
  invalidFilter: 'A selected branch, teacher or class is unavailable. Choose another option or reset the filters.',
  unavailable: 'Unavailable', empty: 'No reports match these filters.',
  scopedReports: 'Reports in this selection', approvedPayable: 'Approved payable total', awaiting: 'Awaiting approval',
  excluded: 'Excluded from pay',
  excludedHelp: 'Drafts, returned, historical and approved nonpayable reports are excluded from payable totals.',
  undatedHelp: '{count} reports have no reliable teaching date. Check them before using the totals or exporting.',
  unavailableTotal: 'Total unavailable',
  payoutScope: 'Payouts cover a whole school pay period. Select the full period and all branches, classes and teachers to view them.',
  lockScope: 'To close a period, select the full period and all branches, classes and teachers.',
  lockUnpriced: 'Resolve the unpriced reports before closing this period.',
} as const;

export type AdminPayCopy = { [K in keyof typeof adminPayEn]: string };
