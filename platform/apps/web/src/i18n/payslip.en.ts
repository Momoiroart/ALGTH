// T2 P12 payslip words (GPT). Rules: packages/pay/src/payslip.ts; server: payslip_for, issue_payslips,
// open/review/resolve/withdraw_pay_dispute, payslip_line_tiers, payroll_bank_rows (migration 20261114120000_payroll.sql).
// No screen yet; the P12 screens use these words. Schedule modes reuse pay-breakdown `modes`.
// Every refusal says what happened, then the fix, so a teacher or admin never has to ask what to do next.
import type { BANK_HEADERS } from '../../../../packages/pay/src/breakdown';
import type { DisputeKind, DisputeStatus, PayrollHint, PayslipBucket } from '../../../../packages/pay/src/payslip';

export interface PayslipCopy {
  title: string;
  period: string;
  payday: string;
  issuedOn: string;
  notIssued: { open: string; locked: string };
  tiles: { hours: string; meetings: string; routine: string; camp: string; adjustments: string; net: string; netHelp: string };
  buckets: Record<PayslipBucket, string>;
  lineKinds: { meeting: string; adjustment: string };
  columns: { date: string; className: string; mode: string; hours: string; rate: string; present: string; amount: string; question: string };
  rate: string;
  fixFrom: string;
  fixChange: string;
  facts: { english: string; ta: string };
  tiers: { title: string; help: string; used: string; notUsed: string; validFrom: string };
  question: {
    kinds: Record<DisputeKind, string>;
    statuses: Record<DisputeStatus, string>;
    steps: { sent: string; checking: string; answered: string };
    ask: string; askMissing: string; askOther: string;
    noteLabel: string; noteHelp: string; meetingLabel: string;
    send: string; sent: string; withdraw: string; withdrawn: string;
    answerLabel: string; fixAdded: string; keptHelp: string; none: string;
  };
  admin: {
    review: string; reviewing: string; fix: string; keep: string;
    answerLabel: string; answerHelp: string;
    factsLabel: string; minutes: string; present: string;
    fixHelp: string; fixed: string; kept: string; ownQuestion: string; openCount: string;
  };
  run: { button: string; help: string; done: string; nothing: string };
  exports: {
    csvButton: string; csvHelp: string; pdfButton: string; fileName: string;
    bankColumns: Record<typeof BANK_HEADERS[number], string>;
    pdf: { title: string; teacher: string; meetings: string; fixes: string; questions: string; net: string; footer: string };
  };
  refused: Record<PayrollHint | 'other', string>;
  loadError: string;
  unreadable: string;
}

export const payslipEn: PayslipCopy = {
  title: 'Payslip',
  period: 'Pay period {start} to {end}',
  payday: 'Paid on {date}',
  issuedOn: 'Issued on {date}',
  notIssued: {
    open: 'This pay period is still open. Your payslip comes after the pay period is closed.',
    locked: 'This pay period is closed. Your payslip is ready once the admin issues it.',
  },
  tiles: {
    hours: 'Hours taught', meetings: 'Meetings', routine: 'Routine classes (THB)', camp: 'Camps (THB)',
    adjustments: 'Fixes from earlier payslips (THB)', net: 'Net pay (THB)',
    netHelp: 'Net pay = routine classes + camps + fixes. Every amount comes from the school’s confirmed pay rates.',
  },
  buckets: { routine: 'Routine class', camp: 'Camp', adjustment: 'Fix' },
  lineKinds: { meeting: 'Meeting taught', adjustment: 'Fix from an earlier payslip' },
  columns: {
    date: 'Date', className: 'Class', mode: 'Schedule', hours: 'Hours', rate: 'Rate', present: 'Pupils present',
    amount: 'Amount (THB)', question: 'Question',
  },
  rate: '{rate} THB per {minutes} min',
  fixFrom: 'Fix for the meeting on {date}',
  fixChange: '{oldMinutes} → {newMinutes} min, {oldAmount} → {newAmount} THB',
  facts: { english: 'Taught in English', ta: 'Teaching assistant' },
  tiers: {
    title: 'Pay rates for this meeting',
    help: 'These are the confirmed rates on the meeting day. When a class mixes course levels, the highest rate is used.',
    used: 'Used for this meeting',
    notUsed: 'Not used',
    validFrom: 'From {date}',
  },
  question: {
    kinds: {
      'wrong-hours': 'Wrong hours',
      'wrong-attendance': 'Wrong number of pupils',
      'wrong-rate': 'Wrong rate',
      'missing-meeting': 'A meeting is missing',
      other: 'Something else',
    },
    statuses: { open: 'Sent', reviewing: 'Being checked', corrected: 'Fixed', kept: 'Kept as it was', withdrawn: 'Taken back' },
    steps: { sent: 'Sent', checking: 'Being checked', answered: 'Answered' },
    ask: 'Ask about this line',
    askMissing: 'A meeting is missing',
    askOther: 'Ask about something else',
    noteLabel: 'What is wrong',
    noteHelp: 'Write it in your own words, 3 to 500 letters. An admin reads it and answers here.',
    meetingLabel: 'Which meeting is missing',
    send: 'Send question',
    sent: 'Your question was sent. An admin will check it and answer here.',
    withdraw: 'Take back the question',
    withdrawn: 'The question was taken back. You can ask again.',
    answerLabel: 'Admin answer',
    fixAdded: '{amount} THB is added to your next payslip.',
    keptHelp: 'The pay stays as it was. Read the admin answer for the reason.',
    none: 'No questions on this payslip.',
  },
  admin: {
    review: 'Start checking',
    reviewing: 'You are checking this question. The teacher sees “Being checked”.',
    fix: 'Fix the pay',
    keep: 'Keep the pay',
    answerLabel: 'Answer for the teacher',
    answerHelp: '3 to 500 letters. The teacher sees this answer on the payslip.',
    factsLabel: 'Corrected numbers (leave blank to keep the payslip’s numbers)',
    minutes: 'Minutes taught',
    present: 'Pupils present',
    fixHelp: 'The new pay is worked out from the confirmed rates. Only the extra amount is added, once, to the teacher’s next payslip. This payslip stays as it was issued.',
    fixed: 'Fixed. {amount} THB goes on the teacher’s next payslip.',
    kept: 'Answered. The pay stays as it was.',
    ownQuestion: 'This is your own question. Another admin answers it.',
    openCount: '{count} questions waiting for an answer',
  },
  run: {
    button: 'Issue payslips',
    help: 'Only for a closed pay period. Each teacher gets one payslip, and it never changes after this. Fixes go on the next payslip.',
    done: '{count} payslips issued, {total} THB in all',
    nothing: 'No teacher had meetings or reports in this pay period, so no payslip was issued.',
  },
  exports: {
    csvButton: 'Download bank file (CSV)',
    csvHelp: 'One line per teacher with pay above 0. Open it in a spreadsheet to check it before sending it to the bank.',
    pdfButton: 'Download payslip (PDF)',
    fileName: 'payslip-{start}-{teacher}',
    bankColumns: {
      payday: 'Payday', period_start: 'Period start', period_end: 'Period end', teacher_id: 'Teacher ID',
      teacher: 'Teacher', paid_meetings: 'Paid meetings', amount_thb: 'Amount (THB)',
    },
    pdf: {
      title: 'Teaching payslip',
      teacher: 'Teacher',
      meetings: 'Meetings taught',
      fixes: 'Fixes from earlier payslips',
      questions: 'Questions on this payslip',
      net: 'Net pay',
      footer: 'Amounts come only from the school’s confirmed pay rates. Ask about any line from your payslip page.',
    },
  },
  refused: {
    'no-access': 'This needs an admin account, or the teacher this payslip belongs to. Ask an admin if you should see it.',
    'bad-date': 'That date is not in a pay period. Pick a date in the pay period you want.',
    'period-open': 'This pay period is still open, so payslips cannot be issued yet. Come back after the pay period is closed.',
    'already-issued': 'Payslips for this pay period were already issued, and they never change. Use a question on the line to fix it.',
    'no-rate-source': 'An approved meeting has pay that matches no confirmed rate, so nothing was issued. Check the pay rates, then try again.',
    'payout-mismatch': 'The payslips do not match the closed pay totals, so nothing was issued. Ask the owner to check the pay period close.',
    'not-issued': 'No payslips are issued for this pay period yet. Use “Issue payslips” first, then download the bank file.',
    'bad-kind': 'Pick what is wrong with this line, then send the question.',
    'note-missing': 'Write what is wrong in 3 to 500 letters, then send the question.',
    'not-on-payslip': 'That line is not a meeting on this payslip. Pick a meeting line, or choose “A meeting is missing”.',
    'not-in-period': 'That meeting is not yours in this pay period. Pick a meeting you taught in this pay period.',
    cancelled: 'That meeting was cancelled, so it is not paid. Ask an admin if it did take place.',
    'already-paid': 'That meeting is already on this payslip. Pick its line and ask about it there.',
    'already-disputed': 'This line already has a question. Look at the question list to see its answer.',
    'own-dispute': 'This is your own pay question, so another admin must answer it. Ask another admin to take it.',
    'not-open': 'This question is already answered or taken back. Refresh the page to see where it is now.',
    'bad-outcome': 'Pick “Fix the pay” or “Keep the pay”, then send the answer.',
    'answer-missing': 'Write a short answer for the teacher (3 to 500 letters), then send it.',
    'no-line': 'This question names no meeting, so there is nothing to work out again. Choose “Keep the pay” and explain in the answer.',
    'mixed-group': 'This meeting is in a highest-pay group, which is paid as one group. Ask the owner to fix the group pay.',
    'bad-facts': 'Some corrected numbers are not possible. Check them: minutes 1 to 600, pupils present 0 to 200.',
    'no-rate': 'No confirmed pay rate covers this meeting, so it cannot be priced. Ask the owner to confirm the rate first.',
    'not-payable': 'With these numbers the meeting is not paid (for example, no pupil present). Check the numbers, or keep the pay and explain.',
    'no-raise': 'This fix does not raise the pay, and a fix can only add pay. Choose “Keep the pay” and explain, or check the numbers.',
    other: 'This could not be saved. Refresh the page and try again, or tell an admin.',
  },
  loadError: 'The payslip could not be loaded. Refresh the page. If it still fails, tell an admin.',
  unreadable: 'This payslip does not add up, so it is not shown. Tell an admin so they can check it.',
};
