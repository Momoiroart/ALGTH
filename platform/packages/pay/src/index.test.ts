import { describe, expect, it } from 'vitest';
import { bangkokToday, computeSessionPay, payPeriodFor, periodTotal, type PayInput } from './index';

// Synthetic sessions only. Expected values come from docs/AUDIT.md section 5.1.
const base: PayInput = {
  kind: 'regular',
  courses: ['python-start'],
  minutes: 90,
  present: 1,
  english: false,
  ta: false,
  status: 'taught',
  date: '2026-09-20',
  today: '2026-09-26',
};

describe('course rates', () => {
  it('pays 500 per 90 minutes for Coding Knight and Mars Academy', () => {
    expect(computeSessionPay({ ...base, courses: ['coding-knight'] }).amount).toBe(500);
    expect(computeSessionPay({ ...base, courses: ['mars-academy'] }).amount).toBe(500);
  });
  it('pays 600 per 90 minutes for the other regular courses', () => {
    for (const c of ['game-design', 'unity-game-design', 'python-start', 'python-pro', 'front-end'] as const)
      expect(computeSessionPay({ ...base, courses: [c] }).amount).toBe(600);
  });
  it('uses the highest rate for mixed courses, not the sum', () => {
    expect(computeSessionPay({ ...base, courses: ['coding-knight', 'python-pro'] }).amount).toBe(600);
  });
});

describe('bonuses, duration and TA', () => {
  it('adds 100 only when at least 3 students are present', () => {
    expect(computeSessionPay({ ...base, present: 2 }).amount).toBe(600);
    expect(computeSessionPay({ ...base, present: 3 }).amount).toBe(700);
    expect(computeSessionPay({ ...base, present: 8 }).amount).toBe(700);
  });
  it('adds 100 for English and scales everything by duration', () => {
    expect(computeSessionPay({ ...base, english: true }).amount).toBe(700);
    expect(computeSessionPay({ ...base, minutes: 180, present: 3, english: true }).amount).toBe(1600);
  });
  it('halves the whole amount for TA (published example: 600+100+100 → 400)', () => {
    expect(computeSessionPay({ ...base, present: 3, english: true, ta: true }).amount).toBe(400);
  });
  it('rounds each session to two decimals', () => {
    expect(computeSessionPay({ ...base, minutes: 100, ta: true }).amount).toBe(333.33);
  });
});

describe('CUD and IL', () => {
  it('CUD is 900 per 90 minutes with no bonuses, TA still applies', () => {
    expect(computeSessionPay({ ...base, kind: 'CUD', present: 4, english: true }).amount).toBe(900);
    expect(computeSessionPay({ ...base, kind: 'CUD', present: 4, english: true, ta: true }).amount).toBe(450);
  });
  it('IL is 300 per 60 minutes, with bonuses and TA', () => {
    expect(computeSessionPay({ ...base, kind: 'IL', minutes: 60 }).amount).toBe(300);
    expect(computeSessionPay({ ...base, kind: 'IL', minutes: 60, present: 3, english: true, ta: true }).amount).toBe(250);
  });
  it('IL other than exactly 60 minutes needs review', () => {
    const r = computeSessionPay({ ...base, kind: 'IL', minutes: 90 });
    expect(r.eligible).toBe(false);
    expect(r.reasons).toContain('il-duration');
  });
});

describe('eligibility', () => {
  it('a taught session with attendance is eligible', () => {
    expect(computeSessionPay(base)).toEqual({ amount: 600, eligible: true, reasons: [] });
  });
  it('zero attendance needs review, including CUD', () => {
    expect(computeSessionPay({ ...base, present: 0 }).reasons).toEqual(['no-attendance']);
    expect(computeSessionPay({ ...base, kind: 'CUD', present: 0 }).eligible).toBe(false);
  });
  it('scheduled, cancelled, review and imported sessions are not payable', () => {
    expect(computeSessionPay({ ...base, status: 'scheduled' }).reasons).toEqual(['not-taught']);
    expect(computeSessionPay({ ...base, status: 'cancelled' }).reasons).toEqual(['not-taught']);
    expect(computeSessionPay({ ...base, status: 'review' }).reasons).toEqual(['needs-review']);
    expect(computeSessionPay({ ...base, status: 'imported' }).reasons).toEqual(['imported-history']);
  });
  it('a taught session dated after today is not payable', () => {
    expect(computeSessionPay({ ...base, date: '2026-09-27' }).reasons).toEqual(['future-date']);
    expect(computeSessionPay({ ...base, date: '2026-09-26' }).eligible).toBe(true);
  });
  it('a regular session without a course needs review', () => {
    expect(computeSessionPay({ ...base, courses: [] })).toEqual({ amount: 0, eligible: false, reasons: ['no-course'] });
  });
  it('period total sums only eligible, individually rounded amounts', () => {
    const rows = [
      computeSessionPay({ ...base, minutes: 100, ta: true }),
      computeSessionPay({ ...base, minutes: 100, ta: true }),
      computeSessionPay({ ...base, status: 'scheduled' }),
    ];
    expect(periodTotal(rows)).toBe(666.66);
  });
});

describe('pay periods', () => {
  it('days 1-15 are paid on the 16th', () => {
    expect(payPeriodFor('2026-09-01')).toEqual({ start: '2026-09-01', end: '2026-09-15', payday: '2026-09-16' });
    expect(payPeriodFor('2026-09-15').payday).toBe('2026-09-16');
  });
  it('days 16-end are paid on the 1st of next month, across years and leap Februaries', () => {
    expect(payPeriodFor('2026-09-16')).toEqual({ start: '2026-09-16', end: '2026-09-30', payday: '2026-10-01' });
    expect(payPeriodFor('2026-12-31')).toEqual({ start: '2026-12-16', end: '2026-12-31', payday: '2027-01-01' });
    expect(payPeriodFor('2024-02-20').end).toBe('2024-02-29');
    expect(payPeriodFor('2026-02-20').end).toBe('2026-02-28');
  });
  it('uses the Bangkok date', () => {
    expect(bangkokToday(new Date('2026-09-25T17:30:00Z'))).toBe('2026-09-26');
    expect(bangkokToday(new Date('2026-09-25T16:59:00Z'))).toBe('2026-09-25');
  });
});
