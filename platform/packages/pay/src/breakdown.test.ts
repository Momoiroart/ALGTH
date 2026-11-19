import { describe, expect, it } from 'vitest';
import { BANK_HEADERS, PAY_STATES, SCHEDULE_KINDS, bankRows, readPayBreakdown, scheduleModeOf } from './breakdown';

// Synthetic teachers and meetings only. Amounts are the SalaryRevision tiers in docs/AUDIT.md 5.1:
// python-start 600 per 90 min (+100 when 3 or more come), IL 300 per 60 min, CUD 900 per 90 min.
const tier = (id: string, payKind: string, courseLevel: string, rate: number, perMinutes: number) =>
  ({ rate_id: id, pay_kind: payKind, course_level: courseLevel, rate, per_minutes: perMinutes, valid_from: '2020-01-01' });
const row = (over: Record<string, unknown>) => ({
  session_id: 's-1', report_id: 'r-1', date: '2026-09-02', starts_at: '2026-09-02T03:00:00+00:00', ends_at: '2026-09-02T04:30:00+00:00',
  class_id: 'c-1', class_name: 'Synthetic class 1', kind: 'weekly', pay_kind: 'regular', course_levels: ['python-start'],
  minutes: 90, hours: 1.5, present: 4, english: false, ta: false,
  state: 'confirmed', reasons: [], tier: tier('rate-py', 'regular', 'python-start', 600, 90), rate_source: 'rate-py',
  amount: 700, estimate: 0, ...over,
});
const answer = (rows: Record<string, unknown>[], totals: Record<string, unknown>) => ({
  teacher_id: 't-1', teacher_name: 'Synthetic teacher 1',
  period: { start: '2026-09-01', end: '2026-09-15', payday: '2026-09-16' }, rows, totals,
});
// One meeting per schedule mode (P4·B), plus one with no confirmed tier and one waiting for approval.
// 40 min of python-start with 2 pupils = 600 x 40 / 90 = 266.67 (rounded per meeting, as compute_session_pay does).
const fourModes = answer([
  row({}),
  row({ session_id: 's-2', report_id: 'r-2', date: '2026-09-03', kind: 'group', pay_kind: 'CUD', course_levels: [],
    tier: tier('rate-cud', 'CUD', '', 900, 90), rate_source: 'rate-cud', amount: 900 }),
  row({ session_id: 's-3', report_id: 'r-3', date: '2026-09-04', kind: 'intensive', minutes: 60, hours: 1, pay_kind: 'IL', course_levels: [], present: 2,
    tier: tier('rate-il', 'IL', '', 300, 60), rate_source: 'rate-il', amount: 300 }),
  row({ session_id: 's-4', report_id: 'r-4', date: '2026-09-05', kind: 'private', minutes: 40, hours: 0.67, present: 2, amount: 266.67 }),
  row({ session_id: 's-5', report_id: null, date: '2026-09-06', course_levels: ['robot-lab'], present: null, english: null, ta: null,
    state: 'unpriced', reasons: ['no-rate', 'no-report'], tier: null, rate_source: null, amount: 0 }),
  row({ session_id: 's-6', report_id: 'r-6', date: '2026-09-07', state: 'pending', reasons: ['waiting-approval'], amount: 0, estimate: 700 }),
], { confirmed: 2166.67, pending: 700, estimated: 2866.67, confirmed_count: 4, pending_count: 1, unpriced_count: 1, not_paid_count: 0 });

describe('pay breakdown, read from the server answer', () => {
  it('reads every meeting with what its pay is made of', () => {
    const b = readPayBreakdown(fourModes)!;
    expect(b).not.toBeNull();
    expect(b.rows).toHaveLength(6);
    expect(b.rows[0]).toMatchObject({ sessionId: 's-1', date: '2026-09-02', className: 'Synthetic class 1', mode: 'weekly', hours: 1.5,
      state: 'confirmed', amountCents: 70000, rateSource: 'rate-py',
      tier: { rateId: 'rate-py', payKind: 'regular', courseLevel: 'python-start', rate: 600, perMinutes: 90 } });
  });
  it('totals add up exactly to the rows, in whole satang', () => {
    const b = readPayBreakdown(fourModes)!;
    expect(b.totals).toEqual({ confirmedCents: 216667, pendingCents: 70000, estimatedCents: 286667,
      counts: { confirmed: 4, pending: 1, unpriced: 1, notPaid: 0 } });
  });
  it('lists unpriced meetings with the reason and counts them 0', () => {
    const b = readPayBreakdown(fourModes)!;
    expect(b.unpriced.map(r => [r.sessionId, r.reasons, r.amountCents, r.estimateCents, r.tier])).toEqual([['s-5', ['no-rate', 'no-report'], 0, 0, null]]);
  });
  it('gives each meeting its own kind word, as calendar and family do', () => {
    expect(readPayBreakdown(fourModes)!.rows.slice(0, 4).map(r => r.mode)).toEqual(['weekly', 'group', 'intensive', 'private']);
  });
  it('refuses an answer whose totals do not match its rows', () => {
    expect(readPayBreakdown({ ...fourModes, totals: { ...fourModes.totals, confirmed: 2166.68 } })).toBeNull();
    expect(readPayBreakdown({ ...fourModes, totals: { ...fourModes.totals, pending: 0, estimated: 2166.67 } })).toBeNull();
    expect(readPayBreakdown({ ...fourModes, totals: { ...fourModes.totals, unpriced_count: 0 } })).toBeNull();
  });
  it('refuses an unpriced meeting that carries money, and a paid meeting with no confirmed tier', () => {
    const swap = (i: number, over: Record<string, unknown>) => ({ ...fourModes, rows: fourModes.rows.map((r, n) => n === i ? { ...r, ...over } : r) });
    expect(readPayBreakdown(swap(4, { estimate: 700 }))).toBeNull();
    expect(readPayBreakdown(swap(4, { tier: tier('rate-x', 'regular', 'robot-lab', 650, 90), rate_source: 'rate-x' }))).toBeNull();
    expect(readPayBreakdown(swap(0, { tier: null, rate_source: null }))).toBeNull();
    expect(readPayBreakdown(swap(0, { rate_source: 'rate-other' }))).toBeNull();
    expect(readPayBreakdown(swap(5, { amount: 700 }))).toBeNull();
  });
  it('refuses amounts that are not plain whole-satang numbers at or above zero', () => {
    const swap = (over: Record<string, unknown>) => ({ ...fourModes, rows: fourModes.rows.map((r, n) => n === 0 ? { ...r, ...over } : r) });
    expect(readPayBreakdown(swap({ amount: 700.005 }))).toBeNull();
    expect(readPayBreakdown(swap({ amount: -1 }))).toBeNull();
    expect(readPayBreakdown(swap({ amount: '7e2' }))).toBeNull();
    expect(readPayBreakdown(swap({ amount: null }))).toBeNull();
  });
  it('reads Postgres numerics sent as text the same way', () => {
    const text = answer([row({ amount: '700.00' })], { confirmed: '700.00', pending: '0', estimated: '700.00',
      confirmed_count: 1, pending_count: 0, unpriced_count: 0, not_paid_count: 0 });
    expect(readPayBreakdown(text)?.totals.confirmedCents).toBe(70000);
  });
  it('refuses an unknown state or a half-read answer', () => {
    expect(readPayBreakdown({ ...fourModes, rows: [{ ...fourModes.rows[0], state: 'guessed' }] })).toBeNull();
    expect(readPayBreakdown({ ...fourModes, period: null })).toBeNull();
    expect(readPayBreakdown(null)).toBeNull();
  });
  it('names the four states', () => {
    expect([...PAY_STATES]).toEqual(['confirmed', 'pending', 'unpriced', 'notPaid']);
  });
});

describe('schedule modes', () => {
  it('never renames a group or private meeting (older paths write these kinds too: teacher swap, set_session_type, legacy weekly groups)', () => {
    expect(scheduleModeOf('group')).toBe('group');
    expect(scheduleModeOf('private')).toBe('private');
  });
  it('keeps every booking kind by its own name', () => {
    expect(SCHEDULE_KINDS.map(scheduleModeOf)).toEqual(['weekly', 'group', 'intensive', 'private', 'intro', 'makeup', 'catchup']);
  });
});

describe('bank CSV rows', () => {
  const ready = answer([row({}), row({ session_id: 's-2', report_id: 'r-2', minutes: 20, hours: 0.33, present: 2, amount: 133.33 }),
    row({ session_id: 's-3', report_id: 'r-3', state: 'notPaid', reasons: ['no-attendance'], present: 0, amount: 0 })],
  { confirmed: 833.33, pending: 0, estimated: 833.33, confirmed_count: 2, pending_count: 0, unpriced_count: 0, not_paid_count: 1 });
  it('makes one row per teacher from the breakdown total', () => {
    const b = readPayBreakdown(ready)!;
    expect(BANK_HEADERS).toEqual(['payday', 'period_start', 'period_end', 'teacher_id', 'teacher', 'paid_meetings', 'amount_thb']);
    expect(bankRows([b])).toEqual({ ready: true, blockers: [],
      rows: [['2026-09-16', '2026-09-01', '2026-09-15', 't-1', 'Synthetic teacher 1', 2, '833.33']] });
  });
  it('is not ready while a meeting is unpriced or waiting, and says which', () => {
    const result = bankRows([readPayBreakdown(fourModes)!]);
    expect(result.ready).toBe(false);
    expect(result.blockers).toEqual([{ teacherId: 't-1', reason: 'unpriced', count: 1 }, { teacherId: 't-1', reason: 'pending', count: 1 }]);
  });
  it('is not ready when two answers are for different pay periods or the same teacher twice', () => {
    const b = readPayBreakdown(ready)!;
    const other = { ...b, teacherId: 't-2', period: { start: '2026-09-16', end: '2026-09-30', payday: '2026-10-01' } };
    expect(bankRows([b, other]).blockers).toEqual([{ teacherId: 't-2', reason: 'other-period', count: 1 }]);
    expect(bankRows([b, b]).blockers).toEqual([{ teacherId: 't-1', reason: 'duplicate-teacher', count: 1 }]);
  });
  it('waits on a report sent back while the period is open (it can still be fixed and approved)', () => {
    const sentBack = readPayBreakdown(answer([row({}), row({ session_id: 's-2', report_id: 'r-2', state: 'pending', reasons: ['report-sent-back'],
      tier: null, rate_source: null, amount: 0, estimate: 0 })],
    { confirmed: 700, pending: 0, estimated: 700, confirmed_count: 1, pending_count: 1, unpriced_count: 0, not_paid_count: 0 }))!;
    expect(sentBack).not.toBeNull();
    expect(bankRows([sentBack]).blockers).toEqual([{ teacherId: 't-1', reason: 'pending', count: 1 }]);
  });
  it('is ready in a closed period: meetings left without a report there are final as not paid', () => {
    const closed = readPayBreakdown(answer([row({}),
      row({ session_id: 's-2', report_id: null, present: null, english: null, ta: null, state: 'not_paid', reasons: ['no-report', 'period-closed'],
        tier: null, rate_source: null, amount: 0 }),
      row({ session_id: 's-3', report_id: 'r-3', state: 'not_paid', reasons: ['report-sent-back', 'period-closed'], tier: null, rate_source: null, amount: 0 })],
    { confirmed: 700, pending: 0, estimated: 700, confirmed_count: 1, pending_count: 0, unpriced_count: 0, not_paid_count: 2 }))!;
    expect(closed.rows.map(r => r.state)).toEqual(['confirmed', 'notPaid', 'notPaid']);
    expect(bankRows([closed])).toEqual({ ready: true, blockers: [],
      rows: [['2026-09-16', '2026-09-01', '2026-09-15', 't-1', 'Synthetic teacher 1', 1, '700.00']] });
  });
  it('leaves a teacher with nothing to pay out of the file', () => {
    const none = readPayBreakdown(answer([row({ state: 'notPaid', reasons: ['no-attendance'], amount: 0 })],
      { confirmed: 0, pending: 0, estimated: 0, confirmed_count: 0, pending_count: 0, unpriced_count: 0, not_paid_count: 1 }))!;
    expect(bankRows([none])).toEqual({ ready: true, blockers: [], rows: [] });
  });
});
