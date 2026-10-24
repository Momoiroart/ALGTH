import type { OpsData } from '../useOps';

export type FeeState = 'void' | 'over_paid' | 'paid' | 'unpaid' | 'part_paid';
export interface FeeReceipt { id: string; amount: number; received_on: string | null; method: string | null; slip_id: string | null;
  reverses: string | null; reason: string | null; recorded_at: string; check_result: 'matched' | 'differs' | null; check_reason: string | null }
export interface FeeChain { id: string; chain_id: string; student_id: string; class_id: string; round_number: number | null; session_id: string | null;
  revision: number; status: 'open' | 'void'; amount: number; discount_code: string | null; received: number; due: number; state: FeeState;
  receipts: FeeReceipt[]; display_name?: string }
export interface FeePupil { student_id: string; display_name: string; choice: boolean | null }
export interface FeeRound { pupils: FeePupil[]; charges: FeeChain[] }
export interface FeeSetup { method: string[]; reversal: string[]; differs: string[]; notices: string[]; discounts: string[] }

/** The rounds the class has meetings in, oldest first. */
export function classRounds(classId: string, data: Pick<OpsData, 'sessions'>): number[] {
  return [...new Set(data.sessions.filter(s => s.class_id === classId && Number.isInteger(s.round_number)).map(s => s.round_number as number))].sort((a, b) => a - b);
}

/** Each pupil with the round's own charge and any private, make-up or trial meeting charges of the round. */
export function roundRows(round: FeeRound) {
  return round.pupils.map(pupil => {
    const mine = round.charges.filter(c => c.student_id === pupil.student_id);
    return { pupil, roundCharge: mine.find(c => !c.session_id) ?? null, sessionCharges: mine.filter(c => !!c.session_id) };
  });
}

/** A receipt can be reversed or checked while it is not itself a reversal and nothing reverses it yet. */
export const reversedIds = (receipts: FeeReceipt[]) => new Set(receipts.flatMap(r => r.reverses ? [r.reverses] : []));

export const feeMoney = (value: number, locale: 'en' | 'th') =>
  Number(value).toLocaleString(locale === 'th' ? 'th-TH' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Today in Bangkok as yyyy-mm-dd: the latest date the server accepts for money received. */
export const bangkokToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(now);

/** The fee functions' refusals, by their fixed text, as a key of the screen's copy; undefined leaves friendlyError. */
const refusals: Record<string, FeeErrorKey> = {
  'Fee records are off': 'off', 'Finance access denied': 'denied', 'No fee choice': 'noChoice', 'Choice already recorded': 'choiceExists',
  'Invalid choice': 'invalidChoice', 'No price': 'noPrice', 'Unknown discount code': 'unknownDiscount', 'Discount exceeds price': 'discountTooBig',
  'Charge already exists': 'chargeExists', 'Nothing to change': 'nothingToChange', 'Invalid receipt': 'invalidReceipt',
  'Charge is void': 'chargeVoid', 'Already reversed': 'alreadyReversed', 'Operation ID already used': 'retry',
};
export type FeeErrorKey = 'off' | 'denied' | 'noChoice' | 'choiceExists' | 'invalidChoice' | 'noPrice' | 'unknownDiscount' | 'discountTooBig'
  | 'chargeExists' | 'nothingToChange' | 'invalidReceipt' | 'chargeVoid' | 'alreadyReversed' | 'retry';
export const feeErrorKey = (error: unknown): FeeErrorKey | undefined => refusals[String((error as { message?: unknown } | null)?.message)];
