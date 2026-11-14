/**
 * T2 P8 pay breakdown, rules only (GPT). No screen here.
 * Server: public.pay_breakdown(p_teacher, p_date) in migration 20261114090000_pay_breakdown.sql.
 * One teacher, one pay period, one row per meeting with what its pay is made of: date, class, schedule mode,
 * hours, the confirmed SalaryRevision tier (pay_rates row) and the amount. Nothing here looks up or invents a rate:
 * amounts are the approval snapshots, estimates come from compute_session_pay on the server.
 * A meeting with no confirmed tier is "unpriced": listed with its reason, counted 0.
 * The answer is refused whole (null) when any part cannot be read or the totals do not equal the rows.
 */

/** Meeting kinds on public.sessions, in the wizard's mode order first. */
export const SCHEDULE_KINDS = ['weekly', 'group', 'intensive', 'private', 'intro', 'makeup', 'catchup'] as const;
export type ScheduleKind = typeof SCHEDULE_KINDS[number];
/** The schedule mode a row shows. */
export type ScheduleMode = ScheduleKind;

/**
 * Classes do not store the wizard's booking mode, and older paths (teacher swap extra meetings, set_session_type,
 * legacy weekly "group" classes) write the same kinds, so the row shows the meeting kind's own word, the same word
 * calendar and family use (group stays Group, private stays Private).
 */
export function scheduleModeOf(kind: ScheduleKind): ScheduleMode {
  return kind;
}

/** confirmed = approved and payable; pending = waiting for a report or approval; unpriced = no confirmed tier; notPaid = not payable. */
export const PAY_STATES = ['confirmed', 'pending', 'unpriced', 'notPaid'] as const;
export type PayState = typeof PAY_STATES[number];
const SERVER_STATES: Record<string, PayState> = { confirmed: 'confirmed', pending: 'pending', unpriced: 'unpriced', not_paid: 'notPaid', notPaid: 'notPaid' };

/** Every reason the server can give. Older snapshots may carry others; words fall back to a general line. */
export const PAY_REASONS = [
  'no-rate', 'no-rate-source', 'no-report', 'waiting-approval', 'report-sent-back', 'cancelled',
  'not-taught', 'needs-review', 'imported-history', 'future-date', 'no-attendance', 'il-duration', 'invalid-duration',
  'mixed-pending', 'mixed-covered', 'period-closed',
] as const;
export type PayReason = typeof PAY_REASONS[number];

export interface PayTier { rateId: string; payKind: string; courseLevel: string; rate: number; perMinutes: number; validFrom: string }
export interface PayRow {
  sessionId: string; reportId: string | null; date: string; startsAt: string; endsAt: string;
  classId: string; className: string; kind: ScheduleKind; mode: ScheduleMode; payKind: string; courseLevels: string[];
  minutes: number; hours: number; present: number | null; english: boolean | null; ta: boolean | null;
  state: PayState; reasons: string[]; tier: PayTier | null; rateSource: string | null;
  /** Counted in the pay total (confirmed rows only). */
  amountCents: number;
  /** Shown apart as the estimate (pending rows only). */
  estimateCents: number;
}
export interface PayTotals {
  confirmedCents: number; pendingCents: number; estimatedCents: number;
  counts: Record<PayState, number>;
}
export interface PayPeriodDates { start: string; end: string; payday: string }
export interface PayBreakdown {
  teacherId: string; teacherName: string; period: PayPeriodDates; rows: PayRow[]; totals: PayTotals;
  /** The rows with no confirmed tier, for the unpriced alert. */
  unpriced: PayRow[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** Money as whole satang. Postgres numerics may arrive as numbers or plain decimal text; nothing else is money. */
export function toCents(value: unknown): number | null {
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : typeof value === 'string' ? value : null;
  if (text === null || !/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, part = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

function readTier(v: unknown): PayTier | null | undefined {
  if (v === null) return null;
  if (!isObj(v) || !isText(v.rate_id) || !isText(v.pay_kind) || typeof v.course_level !== 'string' || !isDate(v.valid_from)) return undefined;
  if (v.per_minutes !== 60 && v.per_minutes !== 90) return undefined;
  const rate = toCents(v.rate);
  if (rate === null || rate <= 0) return undefined;
  return { rateId: v.rate_id, payKind: v.pay_kind, courseLevel: v.course_level, rate: rate / 100, perMinutes: v.per_minutes, validFrom: v.valid_from };
}

function readRow(v: unknown): PayRow | null {
  if (!isObj(v)) return null;
  if (!isText(v.session_id) || !isDate(v.date) || !isText(v.starts_at) || !isText(v.ends_at) || !isText(v.class_id) || typeof v.class_name !== 'string') return null;
  if (v.report_id !== null && !isText(v.report_id)) return null;
  if (!(SCHEDULE_KINDS as readonly unknown[]).includes(v.kind) || !isText(v.pay_kind)) return null;
  if (!Array.isArray(v.course_levels) || !v.course_levels.every(isText)) return null;
  if (!Number.isSafeInteger(v.minutes) || (v.minutes as number) <= 0 || typeof v.hours !== 'number' || !Number.isFinite(v.hours)) return null;
  if (v.present !== null && !isCount(v.present)) return null;
  if (v.english !== null && typeof v.english !== 'boolean') return null;
  if (v.ta !== null && typeof v.ta !== 'boolean') return null;
  const state = typeof v.state === 'string' && Object.hasOwn(SERVER_STATES, v.state) ? SERVER_STATES[v.state] : null;
  if (!state || !Array.isArray(v.reasons) || !v.reasons.every(isText)) return null;
  const tier = readTier(v.tier);
  if (tier === undefined) return null;
  if (v.rate_source !== null && !isText(v.rate_source)) return null;
  const amountCents = toCents(v.amount), estimateCents = toCents(v.estimate);
  if (amountCents === null || estimateCents === null) return null;
  // The rate source is the tier's own row, or nothing.
  if ((tier?.rateId ?? null) !== v.rate_source) return null;
  // Only confirmed rows count money; only pending rows carry an estimate.
  if (state !== 'confirmed' && amountCents !== 0) return null;
  if (state !== 'pending' && estimateCents !== 0) return null;
  // Confirmed money always names its confirmed tier; an unpriced row has none and gives a reason.
  if (state === 'confirmed' && (!tier || v.report_id === null)) return null;
  if (state === 'unpriced' && (tier !== null || v.reasons.length === 0)) return null;
  const kind = v.kind as ScheduleKind;
  return {
    sessionId: v.session_id, reportId: v.report_id as string | null, date: v.date, startsAt: v.starts_at, endsAt: v.ends_at,
    classId: v.class_id, className: v.class_name, kind, mode: scheduleModeOf(kind), payKind: v.pay_kind, courseLevels: [...v.course_levels],
    minutes: v.minutes as number, hours: v.hours, present: v.present as number | null, english: v.english as boolean | null, ta: v.ta as boolean | null,
    state, reasons: [...v.reasons], tier, rateSource: tier?.rateId ?? null, amountCents, estimateCents,
  };
}

/** The pay_breakdown answer, or null when any part cannot be read or the totals differ from the rows. */
export function readPayBreakdown(value: unknown): PayBreakdown | null {
  if (!isObj(value) || !isText(value.teacher_id) || typeof value.teacher_name !== 'string') return null;
  const p = value.period, t = value.totals;
  if (!isObj(p) || !isDate(p.start) || !isDate(p.end) || !isDate(p.payday) || !isObj(t) || !Array.isArray(value.rows)) return null;
  const rows: PayRow[] = [];
  for (const raw of value.rows) {
    const row = readRow(raw);
    if (!row || row.date < p.start || row.date > p.end || rows.some(r => r.sessionId === row.sessionId)) return null;
    rows.push(row);
  }
  const counts: Record<PayState, number> = { confirmed: 0, pending: 0, unpriced: 0, notPaid: 0 };
  let confirmedCents = 0, pendingCents = 0;
  for (const r of rows) { counts[r.state]++; confirmedCents += r.amountCents; pendingCents += r.estimateCents; }
  const totals: PayTotals = { confirmedCents, pendingCents, estimatedCents: confirmedCents + pendingCents, counts };
  // The server's totals must be exactly the sum of its rows.
  if (toCents(t.confirmed) !== totals.confirmedCents || toCents(t.pending) !== totals.pendingCents || toCents(t.estimated) !== totals.estimatedCents) return null;
  if (t.confirmed_count !== counts.confirmed || t.pending_count !== counts.pending || t.unpriced_count !== counts.unpriced || t.not_paid_count !== counts.notPaid) return null;
  return {
    teacherId: value.teacher_id, teacherName: value.teacher_name, period: { start: p.start, end: p.end, payday: p.payday },
    rows, totals, unpriced: rows.filter(r => r.state === 'unpriced'),
  };
}

export const BANK_HEADERS = ['payday', 'period_start', 'period_end', 'teacher_id', 'teacher', 'paid_meetings', 'amount_thb'] as const;
export type BankCell = string | number;
export type BankBlockReason = 'unpriced' | 'pending' | 'other-period' | 'duplicate-teacher';
export interface BankBlocker { teacherId: string; reason: BankBlockReason; count: number }
export interface BankRows { ready: boolean; blockers: BankBlocker[]; rows: BankCell[][] }

const money = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

/**
 * Bank transfer rows, one per teacher, built only from read breakdowns of one pay period.
 * Not ready while any meeting is unpriced or still waiting: the file never pays a guessed or unfinished number.
 */
export function bankRows(breakdowns: PayBreakdown[]): BankRows {
  const blockers: BankBlocker[] = [], rows: BankCell[][] = [], seen = new Set<string>();
  const first = breakdowns[0]?.period;
  for (const b of breakdowns) {
    if (seen.has(b.teacherId)) { blockers.push({ teacherId: b.teacherId, reason: 'duplicate-teacher', count: 1 }); continue; }
    seen.add(b.teacherId);
    if (b.period.start !== first.start || b.period.end !== first.end || b.period.payday !== first.payday) {
      blockers.push({ teacherId: b.teacherId, reason: 'other-period', count: 1 }); continue;
    }
    if (b.totals.counts.unpriced) blockers.push({ teacherId: b.teacherId, reason: 'unpriced', count: b.totals.counts.unpriced });
    if (b.totals.counts.pending) blockers.push({ teacherId: b.teacherId, reason: 'pending', count: b.totals.counts.pending });
    if (b.totals.confirmedCents > 0)
      rows.push([b.period.payday, b.period.start, b.period.end, b.teacherId, b.teacherName, b.totals.counts.confirmed, money(b.totals.confirmedCents)]);
  }
  return blockers.length ? { ready: false, blockers, rows: [] } : { ready: true, blockers, rows };
}
