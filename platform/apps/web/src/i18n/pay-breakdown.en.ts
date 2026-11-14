// T2 P8 pay breakdown words (GPT). Rules: packages/pay/src/breakdown.ts; server: public.pay_breakdown.
// No screen yet; the P8 screen uses these words. Every state, schedule mode, reason and bank blocker has a line.
import type { BankBlockReason, PayReason, PayState, ScheduleMode } from '../../../../packages/pay/src/breakdown';

export interface PayBreakdownCopy {
  title: string;
  period: string;
  payday: string;
  totals: { confirmed: string; pending: string; estimated: string; confirmedHelp: string; pendingHelp: string };
  columns: { date: string; className: string; mode: string; hours: string; tier: string; rateSource: string; state: string; amount: string; estimate: string };
  tier: string;
  states: Record<PayState, string>;
  modes: Record<ScheduleMode, string>;
  reasons: Record<PayReason, string>;
  otherReason: string;
  unpriced: { title: string; body: string; none: string };
  bank: { ready: string; blocked: string; blockers: Record<BankBlockReason, string> };
  loadError: string;
}

export const payBreakdownEn: PayBreakdownCopy = {
  title: 'Pay breakdown',
  period: 'Pay period {start} to {end}',
  payday: 'Paid on {date}',
  totals: {
    confirmed: 'Confirmed pay',
    pending: 'Waiting',
    estimated: 'Confirmed + estimates so far',
    confirmedHelp: 'Approved meetings with a confirmed pay rate. This is what will be paid.',
    pendingHelp: 'An estimate for reports that are not approved yet. It is not paid until an admin approves it.',
  },
  columns: {
    date: 'Date', className: 'Class', mode: 'Schedule', hours: 'Hours', tier: 'Pay rate',
    rateSource: 'Rate record', state: 'Status', amount: 'Amount (THB)', estimate: 'Estimate (THB)',
  },
  tier: '{rate} THB per {minutes} min',
  states: { confirmed: 'Confirmed', pending: 'Waiting', unpriced: 'No pay rate', notPaid: 'Not paid' },
  modes: {
    weekly: 'Weekly', group: 'Group', intensive: 'Intensive', private: 'Private',
    intro: 'Trial class', makeup: 'Make-up class', catchup: 'Catch-up class',
  },
  reasons: {
    'no-rate': 'There is no confirmed pay rate for this course on this date.',
    'no-rate-source': 'The approved amount cannot be traced to a confirmed pay rate. An admin needs to check it.',
    'no-report': 'The teacher has not sent the class report yet.',
    'waiting-approval': 'The report is waiting for an admin to approve it.',
    'report-sent-back': 'The report was sent back to the teacher to fix.',
    cancelled: 'The meeting was cancelled.',
    'not-taught': 'The meeting was not taught.',
    'needs-review': 'An admin needs to review this meeting.',
    'imported-history': 'Old history from before this system. It is not paid again here.',
    'future-date': 'The meeting date has not come yet.',
    'no-attendance': 'No students were marked present.',
    'il-duration': 'An IL meeting must be 60 minutes long.',
    'invalid-duration': 'The meeting length is not valid.',
    'mixed-pending': 'Part of a shared group: paid once, after every class in the group is approved.',
    'mixed-covered': 'Part of a shared group: another meeting in the group is paid instead.',
    'period-closed': 'This pay period is closed. Meetings without an approved report are not paid in it.',
  },
  otherReason: 'Not paid for another reason. An admin can see the details.',
  unpriced: {
    title: '{count} meetings have no pay rate',
    body: 'These meetings count 0 until an admin confirms a pay rate. No amount is guessed.',
    none: 'Every meeting has a confirmed pay rate.',
  },
  bank: {
    ready: 'Bank file is ready: one line per teacher.',
    blocked: 'The bank file cannot be made yet.',
    blockers: {
      unpriced: '{count} meetings have no pay rate.',
      pending: '{count} meetings are still waiting for a report or approval.',
      'other-period': 'This teacher is from a different pay period.',
      'duplicate-teacher': 'This teacher appears twice.',
    },
  },
  loadError: 'The pay breakdown could not be read. Reload the page. If it happens again, tell an admin.',
};
