import type { OpsData } from '../useOps';

export type FeeState = 'void' | 'over_paid' | 'paid' | 'unpaid' | 'part_paid';
export interface FeeReceipt { id: string; amount: number; received_on: string | null; method: string | null; slip_id: string | null;
  reverses: string | null; reason: string | null; recorded_at: string; check_result: 'matched' | 'differs' | null; check_reason: string | null }
export interface FeeChain { id: string; chain_id: string; student_id: string; class_id: string; round_number: number | null; session_id: string | null;
  revision: number; status: 'open' | 'void'; amount: number; discount_code: string | null; received: number; due: number; state: FeeState;
  receipts: FeeReceipt[]; display_name?: string }
export interface FeePupil { student_id: string; display_name: string; choice: boolean | null }
/** A named finance admin's decision on a held meeting (cards 3a and 4c, decide_meeting_charge). */
export type FeeDecision = 'separate' | 'included';
/** list_fee_round: decisions and linked replacements came with migration 20261110010000; older payloads have neither. */
export interface FeeRound { pupils: FeePupil[]; charges: FeeChain[]; decisions?: { session_id: string; decision: FeeDecision }[]; linked?: string[] }
export interface FeeSetup { method: string[]; reversal: string[]; differs: string[]; notices: string[]; discounts: string[] }

/** The rounds the class has meetings in, oldest first. */
export function classRounds(classId: string, data: Pick<OpsData, 'sessions'>): number[] {
  return [...new Set(data.sessions.filter(s => s.class_id === classId && Number.isInteger(s.round_number)).map(s => s.round_number as number))].sort((a, b) => a - b);
}

/** Each pupil with the round's own charge and any private, make-up or intro meeting charges of the round. */
export function roundRows(round: FeeRound) {
  return round.pupils.map(pupil => {
    const mine = round.charges.filter(c => c.student_id === pupil.student_id);
    return { pupil, roundCharge: mine.find(c => !c.session_id) ?? null, sessionCharges: mine.filter(c => !!c.session_id) };
  });
}

export type FeeMeetingKind = 'private' | 'intro' | 'makeup';
export interface FeeMeeting { id: string; kind: FeeMeetingKind; startsAt: string; endsAt: string }
const chargeKinds = new Set<unknown>(['private', 'intro', 'makeup']);
/** A meeting that is charged on its own only after a finance decision: a teacher-added meeting, or a timetabled make-up. */
const needsDecision = (s: OpsData['sessions'][number]) => s.unscheduled === true || s.kind === 'makeup';

/**
 * UI eligibility only; the RPC remains authoritative for rights, choice and price. A timetabled private or intro meeting is
 * chargeable as before; a make-up or a teacher-added private, make-up or intro meeting only once a finance admin confirmed
 * it as a separate paid class (cards 3a and 4c), and never while it is linked as a replacement (it is in the round then).
 */
export function feeMeetings(classId: string, round: number, studentId: string,
  data: Pick<OpsData, 'sessions' | 'teaching_logs'>, charges: FeeChain[], fee: Pick<FeeRound, 'decisions' | 'linked'> = {}): FeeMeeting[] {
  if (!Number.isInteger(round) || round < 1 || round > 9999) return [];
  const imported = new Set(data.teaching_logs.filter(log => log.status === 'imported').map(log => log.session_id));
  // Void and paid chains still reserve their target; they must not get another Raise action.
  const charged = new Set(charges.filter(c => c.student_id === studentId).map(c => c.session_id));
  const separate = new Set((fee.decisions ?? []).filter(d => d.decision === 'separate').map(d => d.session_id));
  const linked = new Set(fee.linked ?? []);
  return data.sessions.filter(s => s.class_id === classId && s.round_number === round && s.status === 'scheduled'
    && chargeKinds.has(s.kind) && (needsDecision(s) ? separate.has(String(s.id)) : true) && !linked.has(String(s.id))
    && !imported.has(s.id) && !charged.has(s.id)
    && typeof s.starts_at === 'string' && typeof s.ends_at === 'string' && feeMeetingTime(s.starts_at, s.ends_at, 'en'))
    .map(s => ({ id: String(s.id), kind: s.kind as FeeMeetingKind, startsAt: s.starts_at as string, endsAt: s.ends_at as string }))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id));
}

export type HeldState = 'hold' | FeeDecision | 'linked';
export interface HeldMeeting { id: string; kind: string; startsAt: string; endsAt: string; source: 'makeup' | 'teacher'; state: HeldState;
  canSeparate: boolean; canInclude: boolean; canWithdraw: boolean; charged: boolean }

/**
 * The round's meetings that wait for, or carry, a finance decision (L1/L2): timetabled make-ups (card 3a: separate only)
 * and teacher-added meetings (card 4c: separate for private, make-up or intro; included for any kind). A linked
 * replacement is listed as already in the round, with no action. Mirrors decide_meeting_charge, which stays authoritative.
 */
export function heldMeetings(classId: string, round: number, data: Pick<OpsData, 'sessions'>, fee: FeeRound): HeldMeeting[] {
  if (!Number.isInteger(round)) return [];
  const decisions = new Map((fee.decisions ?? []).map(d => [d.session_id, d.decision]));
  const linked = new Set(fee.linked ?? []);
  // Any current chain on the meeting (open or void) keeps its decision: withdraw_meeting_decision refuses then.
  const charged = new Set(fee.charges.flatMap(c => c.session_id ? [c.session_id] : []));
  return data.sessions.filter(s => s.class_id === classId && s.round_number === round && s.status === 'scheduled' && needsDecision(s)
    && typeof s.starts_at === 'string' && typeof s.ends_at === 'string')
    .map(s => {
      const id = String(s.id), teacher = s.unscheduled === true;
      const state: HeldState = linked.has(id) ? 'linked' : decisions.get(id) ?? 'hold';
      return { id, kind: String(s.kind), startsAt: s.starts_at as string, endsAt: s.ends_at as string, source: teacher ? 'teacher' as const : 'makeup' as const,
        state, canSeparate: state === 'hold' && (!teacher || chargeKinds.has(s.kind)), canInclude: state === 'hold' && teacher,
        canWithdraw: (state === 'separate' || state === 'included') && !charged.has(id), charged: charged.has(id) };
    })
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id));
}

/** Date-only labels are unsafe here: two private meetings can occur on the same day. */
export function feeMeetingTime(startsAt: string, endsAt: string, locale: 'en' | 'th'): string | null {
  const start = new Date(startsAt), end = new Date(endsAt);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return null;
  const language = locale === 'th' ? 'th-TH' : 'en-GB';
  const date = new Intl.DateTimeFormat(language, { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', year: 'numeric' });
  const time = new Intl.DateTimeFormat(language, { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const from = date.format(start), to = date.format(end);
  return `${from} · ${time.format(start)}–${from === to ? '' : `${to} · `}${time.format(end)}`;
}

/** A receipt can be reversed or checked while it is not itself a reversal and nothing reverses it yet. */
export const reversedIds = (receipts: FeeReceipt[]) => new Set(receipts.flatMap(r => r.reverses ? [r.reverses] : []));

export const feeMoney = (value: number, locale: 'en' | 'th') =>
  Number(value).toLocaleString(locale === 'th' ? 'th-TH' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Today in Bangkok as yyyy-mm-dd: the latest date the server accepts for money received. */
export const bangkokToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(now);

/** A Bangkok date and time (9 November 2026 · 09:00 / 9 พฤศจิกายน 2569 · 09:00), or null for a bad timestamp. */
export function feeDate(iso: string, locale: 'en' | 'th'): string | null {
  const at = new Date(iso);
  if (!Number.isFinite(at.getTime())) return null;
  const language = locale === 'th' ? 'th-TH' : 'en-GB';
  return `${new Intl.DateTimeFormat(language, { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', year: 'numeric' }).format(at)} · ${
    new Intl.DateTimeFormat(language, { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at)}`;
}

/** A yyyy-mm-dd day in words (9 November 2026 / 9 พฤศจิกายน 2569), the way the receipt rows and the date field show it; null otherwise. */
export function feeDay(day: string, locale: 'en' | 'th'): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const at = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(at.getTime()) || at.toISOString().slice(0, 10) !== day) return null;
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(at);
}

/** The admin slip list (list_payment_slips) fields the receipt form reads; the server sends more. */
export interface FeeSlip { id: string; session_id: string; student_id: string; status: 'submitted' | 'accepted' | 'rejected'; uploaded_at: string;
  check?: { verdict: 'valid' | 'invalid' | 'not_found' | 'not_checked'; amount: number | null; transferred_at: string | null;
    amount_match: boolean | null; receiver_match: boolean | null; reused_of: string | null } | null }

/**
 * The accepted slips this charge may take money from. record_fee_receipt checks only the pupil and the accepted status,
 * so the screen keeps the charge link itself, as fee_private.slip_due does: a meeting charge takes its own meeting's slips;
 * a round charge takes slips of the class round's meetings, but not of a meeting that has its own open charge for the pupil.
 * An unknown meeting fails closed. A slip already on any receipt on screen (reversed ones too: the link stays unique) is left out.
 */
export function feeSlipChoices(chain: FeeChain, slips: FeeSlip[], sessions: OpsData['sessions'], pupilCharges: FeeChain[]): FeeSlip[] {
  const used = new Set(pupilCharges.flatMap(c => c.receipts.flatMap(r => r.slip_id ? [r.slip_id] : [])));
  const ownMeetings = new Set(pupilCharges.filter(c => c.student_id === chain.student_id && c.session_id && c.status === 'open').map(c => c.session_id));
  return slips.filter(slip => {
    if (slip.status !== 'accepted' || slip.student_id !== chain.student_id || used.has(slip.id)) return false;
    if (chain.session_id) return slip.session_id === chain.session_id;
    const session = sessions.find(s => s.id === slip.session_id);
    return !!session && session.class_id === chain.class_id && session.round_number === chain.round_number && !ownMeetings.has(slip.session_id);
  }).sort((a, b) => a.uploaded_at.localeCompare(b.uploaded_at) || a.id.localeCompare(b.id));
}

/** The slip check's amount and Bangkok transfer date, each only when the check is valid and the value is one the server accepts. */
export function feeSlipDefaults(slip: FeeSlip, today: string): { amount: string; date: string } {
  const check = slip.check?.verdict === 'valid' ? slip.check : null;
  // Whole satang only (99.9 * 100 is 9990.000000000002 in floating point, so compare with a tolerance).
  const cents = check && typeof check.amount === 'number' && check.amount > 0 ? check.amount * 100 : Number.NaN;
  const amount = Math.abs(cents - Math.round(cents)) < 1e-6 ? check!.amount!.toFixed(2) : '';
  const when = check?.transferred_at ? new Date(check.transferred_at) : null;
  const date = when && Number.isFinite(when.getTime()) ? bangkokToday(when) : '';
  return { amount, date: date >= '2020-01-01' && date <= today ? date : '' };
}

/** The fee functions' refusals, by their fixed text, as a key of the screen's copy; undefined leaves friendlyError. */
const refusals: Record<string, FeeErrorKey> = {
  'Fee records are off': 'off', 'Finance access denied': 'denied', 'No fee choice': 'noChoice', 'Choice already recorded': 'choiceExists',
  'Invalid choice': 'invalidChoice', 'No price': 'noPrice', 'Unknown discount code': 'unknownDiscount', 'Discount exceeds price': 'discountTooBig',
  'Charge already exists': 'chargeExists', 'Nothing to change': 'nothingToChange', 'Invalid receipt': 'invalidReceipt',
  'Charge is void': 'chargeVoid', 'Already reversed': 'alreadyReversed', 'Operation ID already used': 'retry',
  'Slip not usable': 'slipNotUsable', 'Slip already recorded': 'slipUsed',
  // O47 (A2b r2.3): replacement and make-up holds from raise_fee_charge.
  'Replacement pending': 'replacementPending', 'Already included in the round': 'includedInRound',
  'Teacher-added meeting on hold': 'teacherAddedHold', 'Separate make-up charge on hold': 'makeupHold',
  // Cards 3a and 4c (migration 20261110010000): finance decisions and the charge they allow or stop.
  'Included in the round at no extra charge': 'includedNoCharge', 'Invalid decision': 'invalidDecision',
  'No decision is needed for this meeting': 'noDecisionNeeded', 'Only a private, make-up or intro meeting can be charged separately': 'separateKinds',
  'Link it as a replacement or book a pupil\'s make-up instead': 'linkInstead', 'Already decided. Withdraw it first.': 'alreadyDecided',
  'No decision is recorded for this meeting': 'noDecision', 'Meeting already charged': 'meetingCharged',
};
export type FeeErrorKey = 'off' | 'denied' | 'noChoice' | 'choiceExists' | 'invalidChoice' | 'noPrice' | 'unknownDiscount' | 'discountTooBig'
  | 'chargeExists' | 'nothingToChange' | 'invalidReceipt' | 'chargeVoid' | 'alreadyReversed' | 'retry' | 'slipNotUsable' | 'slipUsed'
  | 'replacementPending' | 'includedInRound' | 'teacherAddedHold' | 'makeupHold'
  | 'includedNoCharge' | 'invalidDecision' | 'noDecisionNeeded' | 'separateKinds' | 'linkInstead' | 'alreadyDecided' | 'noDecision' | 'meetingCharged';
export const feeErrorKey = (error: unknown): FeeErrorKey | undefined => {
  const message = String((error as { message?: unknown } | null)?.message);
  // Own keys only: 'toString' or 'constructor' must not map to Object.prototype members.
  return Object.hasOwn(refusals, message) ? refusals[message] : undefined;
};
