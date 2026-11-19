// Teacher pay rules copied from D:/SalaryRevision (src/pay.js), as recorded in
// docs/AUDIT.md section 5.1. These are the observed, provisional rules: do not
// add rates, bands or premiums that are not in that table.
//
// The database function public.compute_session_pay applies the same rules at
// approval time; supabase/tests/database/operations.test.sql checks both agree.

export type SessionKind = 'regular' | 'IL' | 'CUD';
export type SessionStatus = 'scheduled' | 'taught' | 'review' | 'cancelled' | 'imported';

// THB per 90 minutes for regular sessions (src/pay.js:2-4).
export const COURSE_RATES = {
  'coding-knight': 500,
  'mars-academy': 500,
  'game-design': 600,
  'unity-game-design': 600,
  'python-start': 600,
  'python-pro': 600,
  'front-end': 600,
} as const satisfies Record<string, number>;
export type CourseLevel = keyof typeof COURSE_RATES;

export const CUD_RATE = 900; // per 90 minutes
export const IL_RATE = 300; // per 60 minutes
export const ATTENDANCE_BONUS = 100; // when at least 3 students are present
export const ATTENDANCE_BONUS_MIN = 3;
export const ENGLISH_BONUS = 100; // not for CUD
export const TA_MULTIPLIER = 0.5; // applies to the whole amount

export type PayInput = {
  kind: SessionKind;
  /** Course levels taught in the session. Mixed regular sessions use the highest rate. */
  courses: CourseLevel[];
  minutes: number;
  present: number;
  english: boolean;
  ta: boolean;
  status: SessionStatus;
  /** Teaching date (YYYY-MM-DD, Bangkok). */
  date: string;
  /** Today's date (YYYY-MM-DD, Bangkok). Taught sessions after today are not payable. */
  today: string;
};

export type ReviewReason =
  | 'not-taught'
  | 'needs-review'
  | 'imported-history'
  | 'future-date'
  | 'no-attendance'
  | 'il-duration'
  | 'no-course'
  | 'invalid-duration'
  | 'invalid-attendance'
  | 'invalid-kind'
  | 'invalid-date';

export type PayResult = {
  /** Rounded amount in THB, computed even when not eligible so reviewers can see it. */
  amount: number;
  eligible: boolean;
  reasons: ReviewReason[];
};

const round2 = (value: number) => Math.round(value * 100) / 100;

export function baseRate(kind: SessionKind, courses: CourseLevel[]): number | null {
  if (kind === 'CUD') return CUD_RATE;
  if (kind === 'IL') return IL_RATE;
  if (kind !== 'regular' || courses.length === 0 || courses.some(c => !Object.hasOwn(COURSE_RATES, c))) return null;
  return Math.max(...courses.map((c) => COURSE_RATES[c]));
}

export function computeSessionPay(input: PayInput): PayResult {
  const reasons: ReviewReason[] = [];
  if (!['regular', 'IL', 'CUD'].includes(input.kind)) reasons.push('invalid-kind');
  if (!validDate(input.date) || !validDate(input.today)) reasons.push('invalid-date');
  if (!Number.isSafeInteger(input.present) || input.present < 0) reasons.push('invalid-attendance');
  if (input.status === 'imported') reasons.push('imported-history');
  else if (input.status === 'review') reasons.push('needs-review');
  else if (input.status !== 'taught') reasons.push('not-taught');
  if (input.status === 'taught' && input.date > input.today) reasons.push('future-date');
  if (input.present <= 0) reasons.push('no-attendance');
  if (input.kind === 'IL' && input.minutes !== 60) reasons.push('il-duration');
  if (!Number.isSafeInteger(input.minutes) || input.minutes <= 0) reasons.push('invalid-duration');

  const base = baseRate(input.kind, input.courses);
  if (base === null) reasons.push('no-course');

  let amount = 0;
  if (base !== null && Number.isSafeInteger(input.minutes) && input.minutes > 0 && Number.isSafeInteger(input.present) && input.present >= 0) {
    const bonuses =
      input.kind === 'CUD'
        ? 0
        : (input.present >= ATTENDANCE_BONUS_MIN ? ATTENDANCE_BONUS : 0) + (input.english ? ENGLISH_BONUS : 0);
    const per = input.kind === 'IL' ? 60 : 90;
    amount = round2(((base + bonuses) * input.minutes) / per * (input.ta ? TA_MULTIPLIER : 1));
  }
  return { amount, eligible: reasons.length === 0, reasons };
}

/** Sum of individually rounded eligible session amounts. */
export function periodTotal(results: PayResult[]): number {
  return round2(results.filter((r) => r.eligible).reduce((sum, r) => sum + r.amount, 0));
}

export type PayPeriod = { start: string; end: string; payday: string };

const iso = (d: Date) => d.toISOString().slice(0, 10);

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  return iso(new Date(Date.UTC(year, month - 1, day))) === value;
}

/** Days 1-15 are paid on the 16th; days 16-month end are paid on the 1st of next month. */
export function payPeriodFor(date: string): PayPeriod {
  const [y, m, d] = date.split('-').map(Number);
  if (!validDate(date)) throw new Error('Expected valid YYYY-MM-DD');
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d <= 15) {
    return { start: iso(new Date(Date.UTC(y, m - 1, 1))), end: iso(new Date(Date.UTC(y, m - 1, 15))), payday: iso(new Date(Date.UTC(y, m - 1, 16))) };
  }
  return { start: iso(new Date(Date.UTC(y, m - 1, 16))), end: iso(new Date(Date.UTC(y, m - 1, lastDay))), payday: iso(new Date(Date.UTC(y, m, 1))) };
}

/** Current date in Asia/Bangkok (UTC+7, no daylight saving). */
export function bangkokToday(now: Date = new Date()): string {
  return iso(new Date(now.getTime() + 7 * 3600_000));
}

// T2 P8: per-teacher pay breakdown (read and check public.pay_breakdown; bank rows as data).
export * from './breakdown.ts';
// T2 P12: payslips, pay questions (disputes), bank CSV and PDF payslip data (public.payslip_for and friends).
export * from './payslip.ts';
