export const adminRefinementEn = {
  steps: 'Pay steps', downloadUnlocked: '2. Download',
  review: '1. Review reports', lock: '2. Lock pay period', download: '3. Download',
  reviewHelp: 'Review the reports and approved total before locking this school-wide period.',
  confirm: 'Confirm and lock period', cancel: 'Keep reviewing',
  warning: 'This cannot be undone. Locking freezes the approved payouts for this period.',
  total: 'Approved total to lock', payday: 'Payday', locked: 'This period is locked.',
  saved: 'Pay period locked. You can now download the report.',
  awaiting: 'Reports are still awaiting approval. Review them before locking.',
  pending: 'Locking…', edit: 'Edit', changed: 'Changed', done: 'Done editing',
  courses: 'Courses', coursesHelp: 'Manage the school’s course catalog.',
  imports: 'Imports', importsHelp: 'Check imported records and their history.',
  audit: 'Audit history', auditHelp: 'See who changed school records and when.',
} as const;
export type AdminRefinementCopy = { [K in keyof typeof adminRefinementEn]: string };
