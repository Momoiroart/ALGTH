import { describe, expect, it } from 'vitest';
import { BANK_HEADERS } from './breakdown';
import {
  bankCsv, disputeStep, isDisputeLive, payrollHintOf, payslipPdfModel, readBankRows, readLineTiers, readPayslip, toCsv,
  type PayslipIssued,
} from './payslip';

// Synthetic data only: made-up ids, classes and teacher names.
const period = { start: '2026-09-01', end: '2026-09-15', payday: '2026-09-16' };
type Raw = Record<string, unknown>;
const meeting = (over: Raw = {}): Raw => ({
  line_id: 'line-1', line_kind: 'meeting', session_id: 'ses-1', date: '2026-09-03', class_name: 'Robot Club A',
  schedule_kind: 'weekly', bucket: 'routine', minutes: 90, hours: 1.5, pay_kind: 'regular', course_levels: ['game-design'],
  rate_id: 'rate-600', rate: 600, per_minutes: 90, present: 4, english: false, ta: false, amount: 700, dispute: null, ...over,
});
const camp = (over: Raw = {}): Raw => meeting({
  line_id: 'line-2', session_id: 'ses-2', date: '2026-09-08', class_name: 'Camp Day 1', schedule_kind: 'intensive', bucket: 'camp',
  minutes: 60, hours: 1, pay_kind: 'IL', course_levels: [], rate_id: 'rate-il', rate: 300, per_minutes: 60, present: 2, amount: 300, ...over,
});
const fix = (over: Raw = {}): Raw => meeting({
  line_id: 'line-3', line_kind: 'adjustment', session_id: 'ses-0', date: '2026-08-20', class_name: 'Robot Club A',
  bucket: 'adjustment', present: 3, amount: 100, ...over,
});
const dispute = (over: Raw = {}): Raw => ({
  id: 'q-1', line_id: 'line-1', session_id: null, kind: 'wrong-attendance', note: 'Five came, not four', status: 'reviewing',
  answer: null, opened_at: '2026-09-17T03:00:00+00:00', resolved_at: null, adjustment: null, ...over,
});
const slip = (over: Raw = {}): Raw => ({
  state: 'issued', locked: true, payslip_id: 'slip-1', teacher_id: 'teacher-a', teacher_name: 'Teacher A', period,
  issued_at: '2026-09-16T02:00:00+00:00',
  tiles: { minutes: 150, hours: 2.5, meetings: 2, routine: 700, camp: 300, adjustments: 100, net: 1100 },
  lines: [meeting({ dispute: { id: 'q-1', kind: 'wrong-attendance', status: 'reviewing' } }), camp(), fix()],
  disputes: [dispute(), dispute({ id: 'q-0', line_id: null, kind: 'other', note: 'Wrong month?', status: 'withdrawn', resolved_at: '2026-09-17T04:00:00+00:00' })],
  ...over,
});
const issued = () => readPayslip(slip()) as PayslipIssued;

describe('readPayslip', () => {
  it('reads an issued payslip whose tiles equal its lines', () => {
    const s = issued();
    expect(s.state).toBe('issued');
    expect(s.tiles).toEqual({ minutes: 150, hours: 2.5, meetings: 2, routineCents: 70000, campCents: 30000, adjustmentCents: 10000, netCents: 110000 });
    expect(s.lines.map(l => [l.lineKind, l.bucket, l.amountCents])).toEqual([['meeting', 'routine', 70000], ['meeting', 'camp', 30000], ['adjustment', 'adjustment', 10000]]);
    expect(s.lines[0].dispute).toEqual({ id: 'q-1', kind: 'wrong-attendance', status: 'reviewing' });
    expect(s.disputes.map(d => [d.id, d.step])).toEqual([['q-1', 2], ['q-0', null]]);
  });

  it('reads a period with no payslip yet', () => {
    expect(readPayslip({ state: 'not-issued', locked: false, teacher_id: 'teacher-a', teacher_name: 'Teacher A', period }))
      .toEqual({ state: 'not-issued', locked: false, teacherId: 'teacher-a', teacherName: 'Teacher A', period });
  });

  it('takes money as decimal text too', () => {
    const s = readPayslip(slip({
      tiles: { minutes: 150, hours: 2.5, meetings: 2, routine: '700.00', camp: '300.00', adjustments: '100.00', net: '1100.00' },
    }));
    expect(s && s.state === 'issued' && s.tiles.netCents).toBe(110000);
  });

  it('refuses a payslip whose tiles differ from the lines', () => {
    expect(readPayslip(slip({ tiles: { minutes: 150, hours: 2.5, meetings: 2, routine: 700, camp: 300, adjustments: 100, net: 1200 } }))).toBeNull();
    // The fix line's 90 minutes are not teaching time on this payslip.
    expect(readPayslip(slip({ tiles: { minutes: 240, hours: 4, meetings: 3, routine: 700, camp: 300, adjustments: 100, net: 1100 } }))).toBeNull();
  });

  it('refuses lines that cannot be right', () => {
    // Tiles that match the given lines, so each refusal below comes from the line rule named beside it.
    const lines = (...l: Raw[]) => {
      const m = l.filter(x => x.line_kind === 'meeting');
      const add = (xs: Raw[], k: string) => xs.reduce((s, x) => s + Number(x[k]), 0);
      const minutes = add(m, 'minutes'), money = (b: string) => add(l.filter(x => x.bucket === b), 'amount');
      return slip({ lines: l, disputes: [], tiles: {
        minutes, hours: Math.round((minutes / 60) * 100) / 100, meetings: m.length,
        routine: money('routine'), camp: money('camp'), adjustments: money('adjustment'), net: money('routine') + money('camp') + money('adjustment'),
      } });
    };
    expect(readPayslip(lines(meeting(), camp(), fix()))).not.toBeNull();
    expect(readPayslip(lines(meeting({ hours: 2 })))).toBeNull(); // hours must be minutes / 60
    expect(readPayslip(lines(meeting({ date: '2026-09-16' })))).toBeNull(); // outside the period
    expect(readPayslip(lines(meeting({ rate_id: null })))).toBeNull(); // a meeting names its confirmed tier
    expect(readPayslip(lines(meeting({ bucket: 'camp' })))).toBeNull(); // camp is for intensive meetings only
    expect(readPayslip(lines(camp({ bucket: 'routine' })))).toBeNull();
    expect(readPayslip(lines(fix({ amount: -50 })))).toBeNull(); // fixes only ever raise pay
    expect(readPayslip(lines(meeting({ amount: 700.005 })))).toBeNull(); // no part satang
    expect(readPayslip(lines(meeting(), meeting({ line_id: 'line-9' })))).toBeNull(); // one meeting, once
    expect(readPayslip(lines(meeting({ schedule_kind: 'party' })))).toBeNull();
  });

  it('refuses a line flag that disagrees with the questions', () => {
    expect(readPayslip(slip({ lines: [meeting(), camp(), fix()] }))).toBeNull();
    expect(readPayslip(slip({ lines: [meeting({ dispute: { id: 'q-1', kind: 'wrong-attendance', status: 'open' } }), camp(), fix()] }))).toBeNull();
  });

  it('checks each question: who it names, its answer and its money', () => {
    const one = (d: Raw) => readPayslip(slip({ disputes: [d] }));
    const ok = { status: 'kept', answer: 'Register shows four', resolved_at: '2026-09-18T03:00:00+00:00' };
    const kept = one(dispute(ok));
    expect(kept).toBeNull(); // the line flag still says reviewing
    const keptLine = readPayslip(slip({
      lines: [meeting({ dispute: { id: 'q-1', kind: 'wrong-attendance', status: 'kept' } }), camp(), fix()], disputes: [dispute(ok)],
    }));
    expect(keptLine && keptLine.state === 'issued' && keptLine.disputes[0].step).toBe(3);
    const corrected = (adjustment: unknown) => readPayslip(slip({
      lines: [meeting({ dispute: { id: 'q-1', kind: 'wrong-attendance', status: 'corrected' } }), camp(), fix()],
      disputes: [dispute({ ...ok, status: 'corrected', adjustment })],
    }));
    expect(corrected(null)).toBeNull();
    expect(corrected(0)).toBeNull();
    expect(corrected('116.67')).not.toBeNull();
    expect(one(dispute({ answer: 'Too early' }))).toBeNull(); // a live question has no answer yet
    expect(one(dispute({ resolved_at: '2026-09-18T03:00:00+00:00' }))).toBeNull();
    expect(one(dispute({ line_id: 'line-3' }))).toBeNull(); // fix lines are never questioned
    expect(one(dispute({ kind: 'wrong-hours', line_id: null }))).toBeNull();
    const missing = dispute({ id: 'q-2', kind: 'missing-meeting', line_id: null, session_id: 'ses-7', status: 'open' });
    const withMissing = readPayslip(slip({ disputes: [dispute(), missing] }));
    expect(withMissing && withMissing.state === 'issued' && withMissing.disputes[1].step).toBe(1);
    expect(one({ ...missing, line_id: 'line-1' })).toBeNull();
  });

  it('refuses malformed answers', () => {
    expect(readPayslip(null)).toBeNull();
    expect(readPayslip(slip({ state: 'draft' }))).toBeNull();
    expect(readPayslip(slip({ period: { start: '2026-09-01', end: '2026-09-15', payday: '2026-09-15' } }))).toBeNull();
    expect(readPayslip(slip({ lines: 'none' }))).toBeNull();
  });
});

describe('questions', () => {
  it('moves sent -> being checked -> answered, and only a live one can be taken back', () => {
    expect(['open', 'reviewing', 'corrected', 'kept', 'withdrawn'].map(s => disputeStep(s as never))).toEqual([1, 2, 3, 3, null]);
    expect(['open', 'reviewing', 'corrected', 'kept', 'withdrawn'].map(s => isDisputeLive(s as never))).toEqual([true, true, false, false, false]);
  });

  it('maps server refusals to their hint, anything else to other', () => {
    expect(payrollHintOf({ code: '55000', hint: 'no-raise' })).toBe('no-raise');
    expect(payrollHintOf({ hint: 'something-new' })).toBe('other');
    expect(payrollHintOf(new Error('offline'))).toBe('other');
  });
});

describe('readLineTiers', () => {
  const tier = (over: Raw = {}): Raw => ({ rate_id: 'rate-600', pay_kind: 'regular', course_level: 'game-design', rate: 600, per_minutes: 90, valid_from: '2026-01-01', used: true, ...over });
  it('reads the tiers in effect, at most one of them used', () => {
    expect(readLineTiers([tier(), tier({ rate_id: 'rate-500', course_level: 'coding-knight', rate: '500.00', used: false })]))
      .toEqual([
        { rateId: 'rate-600', payKind: 'regular', courseLevel: 'game-design', rateCents: 60000, perMinutes: 90, validFrom: '2026-01-01', used: true },
        { rateId: 'rate-500', payKind: 'regular', courseLevel: 'coding-knight', rateCents: 50000, perMinutes: 90, validFrom: '2026-01-01', used: false },
      ]);
    expect(readLineTiers([])).toEqual([]);
  });
  it('refuses two used tiers, a duplicate tier or a bad rate', () => {
    expect(readLineTiers([tier(), tier({ rate_id: 'rate-500' })])).toBeNull();
    expect(readLineTiers([tier(), tier({ used: false })])).toBeNull();
    expect(readLineTiers([tier({ rate: 0 })])).toBeNull();
    expect(readLineTiers([tier({ per_minutes: 45 })])).toBeNull();
    expect(readLineTiers({})).toBeNull();
  });
});

describe('bank file', () => {
  const row = (over: Raw = {}): Raw => ({
    payday: '2026-09-16', period_start: '2026-09-01', period_end: '2026-09-15', teacher_id: 'teacher-a', teacher: 'Teacher A',
    paid_meetings: 2, amount_thb: 1100, ...over,
  });
  it('gives cells in BANK_HEADERS order with two-decimal amounts', () => {
    expect(readBankRows([row(), row({ teacher_id: 'teacher-b', teacher: 'ครูบี', paid_meetings: 1, amount_thb: '700.5' })])).toEqual([
      ['2026-09-16', '2026-09-01', '2026-09-15', 'teacher-a', 'Teacher A', 2, '1100.00'],
      ['2026-09-16', '2026-09-01', '2026-09-15', 'teacher-b', 'ครูบี', 1, '700.50'],
    ]);
    expect(readBankRows([])).toEqual([]);
  });
  it('refuses mixed periods, a teacher twice, zero pay or a bad amount', () => {
    expect(readBankRows([row(), row({ teacher_id: 'teacher-b', period_start: '2026-09-16', period_end: '2026-09-30', payday: '2026-10-01' })])).toBeNull();
    expect(readBankRows([row(), row()])).toBeNull();
    expect(readBankRows([row({ amount_thb: 0 })])).toBeNull();
    expect(readBankRows([row({ amount_thb: '12.345' })])).toBeNull();
    expect(readBankRows(null)).toBeNull();
  });
  it('writes the bank CSV with a header row and CRLF line ends', () => {
    expect(bankCsv([row()])).toBe(`${BANK_HEADERS.join(',')}\r\n2026-09-16,2026-09-01,2026-09-15,teacher-a,Teacher A,2,1100.00\r\n`);
    expect(bankCsv([row({ amount_thb: -1 })])).toBeNull();
  });
});

describe('toCsv (RFC 4180)', () => {
  it('quotes commas, quotes and line breaks, doubling inner quotes', () => {
    expect(toCsv(['a', 'b'], [['Smith, J', 'say "hi"'], ['two\nlines', 'cr\rhere']]))
      .toBe('a,b\r\n"Smith, J","say ""hi"""\r\n"two\nlines","cr\rhere"\r\n');
  });
  it('stops spreadsheet formulas in text cells but keeps numbers as numbers', () => {
    expect(toCsv(['x'], [['=SUM(A1)'], ['+66 81'], ['-5'], ['@cmd'], ['\tTab'], [-5], [12.5]]))
      .toBe("x\r\n'=SUM(A1)\r\n'+66 81\r\n'-5\r\n'@cmd\r\n'\tTab\r\n-5\r\n12.5\r\n");
    expect(toCsv(['x'], [['=1,2']])).toBe(`x\r\n"'=1,2"\r\n`);
  });
  it('keeps Thai text as it is and refuses a short row', () => {
    expect(toCsv(['ครู'], [['ครูเอ']])).toBe('ครู\r\nครูเอ\r\n');
    expect(() => toCsv(['a', 'b'], [['only one']])).toThrow();
  });
});

describe('payslipPdfModel', () => {
  it('prints numbers from the payslip only, ready for the i18n words', () => {
    const m = payslipPdfModel(issued());
    expect(m.tiles).toEqual([
      { key: 'hours', value: '2.50' }, { key: 'meetings', value: '2' }, { key: 'routine', value: '700.00' },
      { key: 'camp', value: '300.00' }, { key: 'adjustments', value: '100.00' }, { key: 'net', value: '1100.00' },
    ]);
    expect(m.meetings.map(r => [r.className, r.rate, r.amount, r.flagged])).toEqual([
      ['Robot Club A', '600.00 / 90', '700.00', 'reviewing'], ['Camp Day 1', '300.00 / 60', '300.00', null],
    ]);
    expect(m.fixes.map(r => [r.date, r.amount])).toEqual([['2026-08-20', '100.00']]);
    expect(m.questions).toEqual([{ kind: 'wrong-attendance', status: 'reviewing', answer: null, amount: null }]); // withdrawn left out
    expect(m.net).toBe('1100.00');
  });
});
