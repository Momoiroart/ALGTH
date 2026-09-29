import { decide, type TabSpec, type Validator } from './workbook.ts';

/**
 * The review workbook (MIGRATION_PLAN 7.7): one CSV per tab, keyed by row_id, decision columns last. `project`
 * writes these tabs; `apply` reads back only their decision columns, with these validators.
 */
export const TABS = {
  running: { name: '01-running-classes', columns: ['row_id', 'code', 'course', 'branch', 'room', 'teacher', 'days', 'start', 'minutes', 'starts_on', 'ends_on', 'last_report', 'reports_since', 'status_hint', 'suggested', 'problems', 'diff', 'decision'], decisions: ['decision'] },
  codes: { name: '02-codes', columns: ['row_id', 'code', 'problems', 'course', 'branch', 'teacher', 'days', 'start', 'starts_on', 'ends_on', 'suggested', 'diff', 'decision', 'code_fix'], decisions: ['decision', 'code_fix'] },
  teachers: { name: '03-teachers', columns: ['row_id', 'label', 'email', 'classes', 'problems', 'diff', 'decision'], decisions: ['decision'] },
  rooms: { name: '04-rooms', columns: ['row_id', 'label', 'branch', 'classes', 'codes', 'problems', 'diff', 'room', 'shared'], decisions: ['room', 'shared'] },
  branches: { name: '05-branches', columns: ['row_id', 'label', 'classes', 'codes', 'problems', 'diff', 'branch'], decisions: ['branch'] },
  courses: { name: '06-courses', columns: ['row_id', 'label', 'classes', 'codes', 'suggested_level', 'suggested_kind', 'problems', 'diff', 'course', 'pay_level', 'kind'], decisions: ['course', 'pay_level', 'kind'] },
  schedule: { name: '07-schedule', columns: ['row_id', 'code', 'days', 'start', 'minutes', 'starts_on', 'ends_on', 'problems', 'drift_days', 'drift_start', 'drift_share', 'diff', 'days_fix', 'start_fix', 'minutes_fix', 'end_date'], decisions: ['days_fix', 'start_fix', 'minutes_fix', 'end_date'] },
  clashes: { name: '08-clashes', columns: ['row_id', 'type', 'code_a', 'code_b', 'day', 'start_a', 'end_a', 'start_b', 'end_b', 'diff'], decisions: [] },
  roster: { name: '09-roster', columns: ['row_id', 'display_name', 'classes', 'problems', 'diff', 'decision', 'nickname'], decisions: ['decision', 'nickname'] },
} as const satisfies Record<string, TabSpec>;

export type TabKey = keyof typeof TABS;

export const VALIDATORS: Readonly<Record<TabKey, Readonly<Record<string, Validator>>>> = {
  running: { decision: decide.choice('run', 'skip') },
  codes: { decision: decide.choice('run', 'skip'), code_fix: decide.code },
  teachers: { decision: decide.choice('load', 'skip') },
  rooms: { room: decide.canonicalName, shared: decide.choice('yes', 'no') },
  branches: { branch: decide.branch },
  courses: { course: decide.canonicalName, pay_level: decide.payLevel, kind: decide.kind },
  schedule: { days_fix: decide.days, start_fix: decide.time, minutes_fix: decide.minutes, end_date: decide.choice('keep', 'clear') },
  clashes: {},
  roster: { decision: decide.choice('load', 'skip'), nickname: decide.nickname },
};
