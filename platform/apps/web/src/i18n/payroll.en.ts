export const payrollEn = {
  title: 'Payroll export', scope: 'All classes · approved reports only · Thai time',
  from: 'Teaching dates: from', to: 'Teaching dates: to', period: 'Pay period', payday: 'Payday',
  // Kept until Relief updates the older browser assertions; no unpriced summary is rendered.
  reports: 'Approved reports', notPayable: 'Not payable', unpriced: 'Unpriced', amount: 'Payable total',
  download: 'Download payroll CSV',
  datesHelp: 'Choose dates within 1–15 or 16–month end. For a split period, start on the actual cutover day. Report filters below do not change this export.',
  invalid: 'Choose valid dates within one pay period, with the start before or on the end date.',
  empty: 'No approved reports in these teaching dates. Nothing to export.',
  issues: '{count} approved reports are repeated or have missing or invalid meeting/payment data. Reload and check them before exporting.',
  unpricedBlocked: '{count} approved reports had no confirmed rate when approved. Export is blocked. Open Reports by class below and check the recorded reasons.',
  unpricedMeetings: 'Meetings blocking this export',
  missingCourseHelp: 'Use “Set course for pay”, then “Recalculate pay”.',
  rateHelp: 'Check the course for pay and confirmed rate for the teaching date, then use “Recalculate pay”.',
  snapshot: 'Uses recorded approved amounts, including audited recalculations. Not-payable amounts are excluded from the total; check their reasons before payroll.',
  shadow: 'Export does not lock a period or confirm payment.',
  handling: 'Save in the Owner-approved payroll folder. Send only by the approved channel; delete the file after the period closes.',
} as const;
export type PayrollCopy = { [K in keyof typeof payrollEn]: string };
