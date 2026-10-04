export const coursePayEn = {
  title: 'Course pay defaults', edit: 'Pay defaults', editNamed: (name: string) => `Pay defaults for ${name}`,
  help: 'New meetings inherit these pay inputs. Existing meetings and approved pay stay as recorded.',
  kind: 'Pay rule', unmapped: 'Pending rate · not mapped', pending: 'Pending rate', levels: 'SalaryRevision course keys',
  levelHelp: 'Choose 1–4 existing keys. Mixed courses use the highest confirmed base rate, not a sum.',
  invalid: 'Choose 1–4 different course keys.', date: 'Check rate on date (Bangkok)',
  base: 'Confirmed base rate', effective: 'Effective from', per: (amount: string, minutes: number) => `${amount} / ${minutes} min`,
  source: 'Rates come from confirmed Income & pay entries. Attendance, English and assistant adjustments apply when a report is approved.',
  noRate: 'No confirmed rate for this date. Meetings can still be booked; unresolved pay cannot be exported or paid.',
  il: 'IL meetings must be 60 minutes.', cud: 'CUD follows its existing pay rule and has no attendance or English bonus.',
  save: 'Save pay defaults', saved: 'Pay defaults saved. Existing meetings were not changed.',
  inherited: 'Pay comes from the class course', inheritedHelp: 'Change the course defaults in Course catalog. Existing per-meeting corrections remain available.',
  sourceAtBooking: 'Course defaults used at booking', revision: (n: number) => `revision ${n}`,
  keyNames: { 'coding-knight': 'Coding Knight', 'mars-academy': 'Mars Academy', 'game-design': 'Game Design',
    'unity-game-design': 'Unity Game Design', 'python-start': 'Python Start', 'python-pro': 'Python Pro', 'front-end': 'Front End' },
};
export type CoursePayCopy = typeof coursePayEn;
