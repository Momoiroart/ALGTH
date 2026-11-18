/**
 * T2 P12 payroll, rules only (GPT). No screen here.
 * Server: migration 20261114120000_payroll.sql (issue_payslips, payslip_for, payslip_line_tiers,
 * open/review/resolve/withdraw_pay_dispute, payroll_bank_rows).
 * Nothing here prices a meeting: every amount is what the server wrote from a confirmed SalaryRevision tier.
 * Readers refuse the whole answer (null) when a part cannot be read or the tiles differ from the lines,
 * so a screen never shows a payslip that does not add up.
 */
import { BANK_HEADERS, SCHEDULE_KINDS, toCents, type BankCell, type PayPeriodDates, type ScheduleKind } from './breakdown.ts';

export const PAYSLIP_BUCKETS = ['routine', 'camp', 'adjustment'] as const;
export type PayslipBucket = typeof PAYSLIP_BUCKETS[number];
export const DISPUTE_KINDS = ['wrong-hours', 'wrong-attendance', 'wrong-rate', 'missing-meeting', 'other'] as const;
export type DisputeKind = typeof DISPUTE_KINDS[number];
export const DISPUTE_STATUSES = ['open', 'reviewing', 'corrected', 'kept', 'withdrawn'] as const;
export type DisputeStatus = typeof DISPUTE_STATUSES[number];
/** Kinds asked about one meeting line on the payslip ('missing-meeting' names a meeting instead, 'other' may name nothing). */
export const LINE_DISPUTE_KINDS = ['wrong-hours', 'wrong-attendance', 'wrong-rate'] as const satisfies readonly DisputeKind[];

/** Every refusal hint the payroll functions raise (words in apps/web i18n payslip.{en,th}.ts). */
export const PAYROLL_HINTS = [
  'no-access', 'bad-date', 'period-open', 'already-issued', 'no-rate-source', 'payout-mismatch', 'not-issued',
  'bad-kind', 'note-missing', 'not-on-payslip', 'not-in-period', 'cancelled', 'already-paid', 'already-disputed',
  'own-dispute', 'not-open', 'bad-outcome', 'answer-missing', 'no-line', 'mixed-group', 'bad-facts', 'no-rate',
  'not-payable', 'no-raise',
] as const;
export type PayrollHint = typeof PAYROLL_HINTS[number];
/** The hint to show for an error from the server; anything unknown gets the general line. */
export function payrollHintOf(error: unknown): PayrollHint | 'other' {
  const hint = isObj(error) ? error.hint : null;
  return typeof hint === 'string' && (PAYROLL_HINTS as readonly string[]).includes(hint) ? hint as PayrollHint : 'other';
}

/** Where a question is on its way: 1 sent, 2 being checked, 3 answered; withdrawn questions leave the tracker. */
export function disputeStep(status: DisputeStatus): 1 | 2 | 3 | null {
  return status === 'open' ? 1 : status === 'reviewing' ? 2 : status === 'withdrawn' ? null : 3;
}
/** A question is live until it is answered or taken back; only a live one can be taken back. */
export const isDisputeLive = (status: DisputeStatus) => status === 'open' || status === 'reviewing';

export interface PayslipDisputeRef { id: string; kind: DisputeKind; status: DisputeStatus }
/** A fix line's meeting before and after the fix (a missing meeting starts at 0 minutes and 0 THB). */
export interface PayslipLineChange { oldMinutes: number; newMinutes: number; oldCents: number; newCents: number }
export interface PayslipLine {
  lineId: string; lineKind: 'meeting' | 'adjustment'; sessionId: string; date: string; className: string;
  /** On a fix line, minutes/hours are the change in time (new - old, below 0 when the fix shortened the meeting),
   *  so the hours tile counts each minute once and a shorter meeting takes its lost minutes off. */
  scheduleKind: ScheduleKind; bucket: PayslipBucket; minutes: number; hours: number; payKind: string; courseLevels: string[];
  rateId: string | null; rateCents: number | null; perMinutes: number | null;
  present: number | null; english: boolean | null; ta: boolean | null; amountCents: number; dispute: PayslipDisputeRef | null;
  /** Fix lines only (null on a meeting line): amountCents = newCents - oldCents. */
  change: PayslipLineChange | null;
}
export interface PayslipDispute {
  id: string; lineId: string | null; sessionId: string | null; kind: DisputeKind; note: string; status: DisputeStatus;
  answer: string | null; openedAt: string; resolvedAt: string | null; adjustmentCents: number | null; step: 1 | 2 | 3 | null;
}
export interface PayslipTiles {
  minutes: number; hours: number; meetings: number;
  routineCents: number; campCents: number; adjustmentCents: number; netCents: number;
}
export interface PayslipNotIssued { state: 'not-issued'; locked: boolean; teacherId: string; teacherName: string; period: PayPeriodDates }
export interface PayslipIssued {
  state: 'issued'; locked: boolean; payslipId: string; teacherId: string; teacherName: string; period: PayPeriodDates; issuedAt: string;
  tiles: PayslipTiles; lines: PayslipLine[]; disputes: PayslipDispute[];
}
export type Payslip = PayslipNotIssued | PayslipIssued;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);
const optBool = (v: unknown) => v === null || typeof v === 'boolean';
const hoursOf = (minutes: number) => Math.round((minutes / 60) * 100) / 100;

function readPeriod(v: unknown): PayPeriodDates | null {
  if (!isObj(v) || !isDate(v.start) || !isDate(v.end) || !isDate(v.payday)) return null;
  if (!(v.start <= v.end && v.end < v.payday)) return null;
  return { start: v.start, end: v.end, payday: v.payday };
}

function readDisputeRef(v: unknown): PayslipDisputeRef | null | undefined {
  if (v === null) return null;
  if (!isObj(v) || !isText(v.id) || !oneOf(DISPUTE_KINDS, v.kind) || !oneOf(DISPUTE_STATUSES, v.status) || v.status === 'withdrawn') return undefined;
  return { id: v.id, kind: v.kind, status: v.status };
}

function readLine(v: unknown, period: PayPeriodDates): PayslipLine | null {
  if (!isObj(v) || !isText(v.line_id) || (v.line_kind !== 'meeting' && v.line_kind !== 'adjustment') || !isText(v.session_id)) return null;
  if (!isDate(v.date) || typeof v.class_name !== 'string' || !oneOf(SCHEDULE_KINDS, v.schedule_kind) || !oneOf(PAYSLIP_BUCKETS, v.bucket)) return null;
  // Signed here; a meeting line must have time (checked below), a fix line may take minutes off.
  if (typeof v.minutes !== 'number' || !Number.isSafeInteger(v.minutes)) return null;
  const minutes = v.minutes;
  if (v.hours !== hoursOf(minutes) || !isText(v.pay_kind)) return null;
  if (!Array.isArray(v.course_levels) || !v.course_levels.every(isText)) return null;
  if (v.present !== null && !isCount(v.present)) return null;
  if (!optBool(v.english) || !optBool(v.ta)) return null;
  const amountCents = toCents(v.amount);
  if (amountCents === null) return null;
  const rateCents = v.rate === null ? null : toCents(v.rate);
  if (v.rate !== null && (rateCents === null || rateCents <= 0)) return null;
  if (v.per_minutes !== null && v.per_minutes !== 60 && v.per_minutes !== 90) return null;
  if (v.rate_id !== null && !isText(v.rate_id)) return null;
  const dispute = readDisputeRef(v.dispute);
  if (dispute === undefined) return null;
  let change: PayslipLineChange | null = null;
  if (v.line_kind === 'meeting') {
    // A meeting is paid in its own period, from the confirmed tier it names.
    if (v.bucket === 'adjustment' || v.date < period.start || v.date > period.end) return null;
    if (v.rate_id === null || rateCents === null || v.per_minutes === null || minutes <= 0) return null;
    if (v.old_minutes !== null || v.new_minutes !== null || v.old_amount !== null || v.new_amount !== null) return null;
  } else {
    // A fix from an earlier payslip: its own bucket, a positive amount, never questioned on this payslip.
    if (v.bucket !== 'adjustment' || amountCents <= 0 || dispute !== null || v.date > period.end) return null;
    // Before and after must explain the amount and the change in minutes exactly.
    const oldCents = toCents(v.old_amount), newCents = toCents(v.new_amount);
    if (!isCount(v.old_minutes) || !isCount(v.new_minutes) || v.new_minutes <= 0 || oldCents === null || newCents === null) return null;
    if (newCents - oldCents !== amountCents || minutes !== v.new_minutes - v.old_minutes) return null;
    change = { oldMinutes: v.old_minutes, newMinutes: v.new_minutes, oldCents, newCents };
  }
  if ((v.bucket === 'camp') !== (v.schedule_kind === 'intensive' && v.line_kind === 'meeting')) return null;
  return {
    lineId: v.line_id, lineKind: v.line_kind, sessionId: v.session_id, date: v.date, className: v.class_name,
    scheduleKind: v.schedule_kind, bucket: v.bucket, minutes, hours: v.hours as number, payKind: v.pay_kind,
    courseLevels: [...v.course_levels], rateId: v.rate_id as string | null, rateCents, perMinutes: v.per_minutes as number | null,
    present: v.present as number | null, english: v.english as boolean | null, ta: v.ta as boolean | null, amountCents, dispute, change,
  };
}

function readDispute(v: unknown): PayslipDispute | null {
  if (!isObj(v) || !isText(v.id) || !oneOf(DISPUTE_KINDS, v.kind) || !oneOf(DISPUTE_STATUSES, v.status) || !isText(v.note) || !isText(v.opened_at)) return null;
  if (v.line_id !== null && !isText(v.line_id)) return null;
  if (v.session_id !== null && !isText(v.session_id)) return null;
  if (v.kind === 'missing-meeting' ? v.line_id !== null || v.session_id === null : v.session_id !== null) return null;
  if (oneOf(LINE_DISPUTE_KINDS, v.kind) && v.line_id === null) return null;
  const live = isDisputeLive(v.status);
  if (live !== (v.resolved_at === null) || (v.resolved_at !== null && !isText(v.resolved_at))) return null;
  const answered = v.status === 'corrected' || v.status === 'kept';
  if (answered ? !isText(v.answer) : v.answer !== null) return null;
  const adjustmentCents = v.adjustment === null ? null : toCents(v.adjustment);
  // Only a fixed question carries money, and it is always a raise.
  if (v.status === 'corrected' ? adjustmentCents === null || adjustmentCents <= 0 : v.adjustment !== null) return null;
  return {
    id: v.id, lineId: v.line_id as string | null, sessionId: v.session_id as string | null, kind: v.kind, note: v.note, status: v.status,
    answer: v.answer as string | null, openedAt: v.opened_at, resolvedAt: v.resolved_at as string | null, adjustmentCents, step: disputeStep(v.status),
  };
}

/** The payslip_for answer, or null when any part cannot be read or the tiles differ from the lines. */
export function readPayslip(value: unknown): Payslip | null {
  if (!isObj(value) || typeof value.locked !== 'boolean' || !isText(value.teacher_id) || typeof value.teacher_name !== 'string') return null;
  const period = readPeriod(value.period);
  if (!period) return null;
  const base = { locked: value.locked, teacherId: value.teacher_id, teacherName: value.teacher_name, period };
  if (value.state === 'not-issued') return { state: 'not-issued', ...base };
  if (value.state !== 'issued' || !isText(value.payslip_id) || !isText(value.issued_at)) return null;
  const t = value.tiles;
  if (!isObj(t) || !Array.isArray(value.lines) || !Array.isArray(value.disputes)) return null;
  const lines: PayslipLine[] = [];
  for (const raw of value.lines) {
    const line = readLine(raw, period);
    if (!line || lines.some(l => l.lineId === line.lineId)) return null;
    if (line.lineKind === 'meeting' && lines.some(l => l.lineKind === 'meeting' && l.sessionId === line.sessionId)) return null;
    lines.push(line);
  }
  const disputes: PayslipDispute[] = [];
  for (const raw of value.disputes) {
    const d = readDispute(raw);
    if (!d || disputes.some(x => x.id === d.id)) return null;
    if (d.lineId !== null && !lines.some(l => l.lineId === d.lineId && l.lineKind === 'meeting')) return null;
    disputes.push(d);
  }
  // The flag on each line is that line's live or answered question, and nothing else.
  for (const l of lines) {
    const own = disputes.filter(d => d.lineId === l.lineId && d.status !== 'withdrawn');
    if (own.length > 1) return null;
    const d = own[0] ?? null;
    if ((d?.id ?? null) !== (l.dispute?.id ?? null) || (d && (d.kind !== l.dispute?.kind || d.status !== l.dispute?.status))) return null;
  }
  const meetings = lines.filter(l => l.lineKind === 'meeting');
  const sum = (b: PayslipBucket) => lines.filter(l => l.bucket === b).reduce((s, l) => s + l.amountCents, 0);
  // Hours = meeting minutes + each fix's change in minutes (new - old, so it can take minutes off).
  const minutes = lines.reduce((s, l) => s + l.minutes, 0);
  const tiles: PayslipTiles = {
    minutes, hours: hoursOf(minutes), meetings: meetings.length,
    routineCents: sum('routine'), campCents: sum('camp'), adjustmentCents: sum('adjustment'), netCents: 0,
  };
  tiles.netCents = tiles.routineCents + tiles.campCents + tiles.adjustmentCents;
  if (t.minutes !== tiles.minutes || t.hours !== tiles.hours || t.meetings !== tiles.meetings) return null;
  if (toCents(t.routine) !== tiles.routineCents || toCents(t.camp) !== tiles.campCents
    || toCents(t.adjustments) !== tiles.adjustmentCents || toCents(t.net) !== tiles.netCents) return null;
  return { state: 'issued', ...base, payslipId: value.payslip_id, issuedAt: value.issued_at, tiles, lines, disputes };
}

export interface LineTier { rateId: string; payKind: string; courseLevel: string; rateCents: number; perMinutes: number; validFrom: string; used: boolean }
/** The payslip_line_tiers answer (multi-rate view), or null. At most one tier priced the line. */
export function readLineTiers(value: unknown): LineTier[] | null {
  if (!Array.isArray(value)) return null;
  const tiers: LineTier[] = [];
  for (const v of value) {
    if (!isObj(v) || !isText(v.rate_id) || !isText(v.pay_kind) || typeof v.course_level !== 'string' || !isDate(v.valid_from) || typeof v.used !== 'boolean') return null;
    if (v.per_minutes !== 60 && v.per_minutes !== 90) return null;
    const rateCents = toCents(v.rate);
    if (rateCents === null || rateCents <= 0 || tiers.some(x => x.rateId === v.rate_id)) return null;
    tiers.push({ rateId: v.rate_id, payKind: v.pay_kind, courseLevel: v.course_level, rateCents, perMinutes: v.per_minutes, validFrom: v.valid_from, used: v.used });
  }
  return tiers.filter(x => x.used).length > 1 ? null : tiers;
}

const money = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
/** Whole satang as a plain THB amount with two decimals, the way the bank file and the PDF print it. */
export const thb = money;

/** The payroll_bank_rows answer as cells in BANK_HEADERS order, or null. One row per paid teacher, one period. */
export function readBankRows(value: unknown): BankCell[][] | null {
  if (!Array.isArray(value)) return null;
  const rows: BankCell[][] = [], seen = new Set<string>();
  let first: string | null = null;
  for (const v of value) {
    if (!isObj(v) || !isDate(v.payday) || !isDate(v.period_start) || !isDate(v.period_end) || !isText(v.teacher_id) || typeof v.teacher !== 'string') return null;
    if (!isCount(v.paid_meetings)) return null;
    const cents = toCents(v.amount_thb);
    if (cents === null || cents <= 0 || seen.has(v.teacher_id)) return null;
    const key = `${v.payday}|${v.period_start}|${v.period_end}`;
    if (first !== null && key !== first) return null;
    first = key; seen.add(v.teacher_id);
    const row: Record<typeof BANK_HEADERS[number], BankCell> = {
      payday: v.payday, period_start: v.period_start, period_end: v.period_end, teacher_id: v.teacher_id,
      teacher: v.teacher, paid_meetings: v.paid_meetings, amount_thb: money(cents),
    };
    rows.push(BANK_HEADERS.map(h => row[h]));
  }
  return rows;
}

/**
 * RFC 4180 CSV: CRLF line ends; a cell with a comma, quote, CR or LF is quoted, inner quotes doubled.
 * A text cell that a spreadsheet would run as a formula (= + - @ tab CR first) gets a leading apostrophe.
 * Numbers are written as they are, so negative amounts would stay numbers (payroll has none).
 */
export function toCsv(headers: readonly string[], rows: readonly (readonly BankCell[])[]): string {
  const cell = (v: BankCell) => {
    let text = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : v;
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  for (const r of rows) if (r.length !== headers.length) throw new Error('Every CSV row needs one cell per header');
  return [headers, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** The bank transfer file for an issued period: headers + rows as one RFC 4180 text. */
export function bankCsv(value: unknown): string | null {
  const rows = readBankRows(value);
  return rows === null ? null : toCsv(BANK_HEADERS, rows);
}

export interface PayslipPdfRow {
  date: string; className: string; scheduleKind: ScheduleKind; bucket: PayslipBucket; hours: number;
  /** "600.00 / 90" from the tier; null on a fix line priced on an earlier payslip without a tier. */
  rate: string | null; present: number | null; amount: string; flagged: DisputeStatus | null;
  /** Fix rows only: the meeting before and after, printed with i18n payslip.fixChange. hours = the change in hours (below 0 when the fix shortened the meeting). */
  change: { oldMinutes: number; newMinutes: number; oldAmount: string; newAmount: string } | null;
}
export interface PayslipPdfModel {
  payslipId: string; teacherName: string; period: PayPeriodDates; issuedAt: string;
  /** Tile keys match i18n payslip.tiles.*; values are ready to print. */
  tiles: { key: 'hours' | 'meetings' | 'routine' | 'camp' | 'adjustments' | 'net'; value: string }[];
  meetings: PayslipPdfRow[]; fixes: PayslipPdfRow[];
  questions: { kind: DisputeKind; status: DisputeStatus; answer: string | null; amount: string | null }[];
  net: string;
}
/** What the PDF payslip prints: words come from i18n at render time, numbers from the read payslip only. */
export function payslipPdfModel(slip: PayslipIssued): PayslipPdfModel {
  const row = (l: PayslipLine): PayslipPdfRow => ({
    date: l.date, className: l.className, scheduleKind: l.scheduleKind, bucket: l.bucket, hours: l.hours,
    rate: l.rateCents === null || l.perMinutes === null ? null : `${money(l.rateCents)} / ${l.perMinutes}`,
    present: l.present, amount: money(l.amountCents), flagged: l.dispute?.status ?? null,
    change: l.change && { oldMinutes: l.change.oldMinutes, newMinutes: l.change.newMinutes, oldAmount: money(l.change.oldCents), newAmount: money(l.change.newCents) },
  });
  const t = slip.tiles;
  return {
    payslipId: slip.payslipId, teacherName: slip.teacherName, period: slip.period, issuedAt: slip.issuedAt,
    tiles: [
      { key: 'hours', value: t.hours.toFixed(2) }, { key: 'meetings', value: String(t.meetings) },
      { key: 'routine', value: money(t.routineCents) }, { key: 'camp', value: money(t.campCents) },
      { key: 'adjustments', value: money(t.adjustmentCents) }, { key: 'net', value: money(t.netCents) },
    ],
    meetings: slip.lines.filter(l => l.lineKind === 'meeting').map(row),
    fixes: slip.lines.filter(l => l.lineKind === 'adjustment').map(row),
    questions: slip.disputes.filter(d => d.status !== 'withdrawn')
      .map(d => ({ kind: d.kind, status: d.status, answer: d.answer, amount: d.adjustmentCents === null ? null : money(d.adjustmentCents) })),
    net: money(t.netCents),
  };
}
