import { describe, expect, it } from 'vitest';
import { buildPayrollExport, canDownloadPayroll, payrollCSV, payrollFilename, payrollHeaders } from './payrollExportModel';

const session = (id: string, starts_at: string, ends_at: string, status = 'scheduled') =>
  ({ id, starts_at, ends_at, status, class_id: 'class', kind: 'group', pay_kind: 'regular', course_levels: ['python-start'] });
const log = (id: string, session_id: string, extras = {}) => ({ id, session_id, author_id: 'teacher', status: 'approved',
  pay_amount: '125.35', payable: true, present: 2, total: 2, english: false, is_ta: false,
  reviewed_at: '2026-11-01T00:00:00Z', pay_detail: { reasons: [] }, ...extras });
const metadata = { classes: [{ id: 'class', code: 'SY.TEST', name: '=Synthetic,"course"', branch: 'Samyan' }],
  profiles: [{ id: 'teacher', display_name: '+Synthetic,"Teacher"', email: 'must-not-export@example.test' }] };
function fixture() {
  return { ...metadata, sessions: [
    session('paid', '2026-09-30T17:00:00Z', '2026-09-30T18:30:00Z'),
    session('unpriced', '2026-10-15T16:30:00Z', '2026-10-15T18:00:00Z'),
    session('cancelled', '2026-10-05T03:00:00Z', '2026-10-05T04:00:00Z', 'cancelled'),
    session('before', '2026-09-30T16:59:00Z', '2026-09-30T18:29:00Z'),
    session('after', '2026-10-15T17:00:00Z', '2026-10-15T18:30:00Z'),
  ], teaching_logs: [log('paid', 'paid', { note: 'PRIVATE_NOTE_CANARY', lessons: ['PRIVATE_LESSON_CANARY'] }),
    log('unpriced', 'unpriced', { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } }),
    log('cancelled', 'cancelled', { payable: false, pay_amount: '42.00', pay_detail: { reasons: ['not-taught'] } }),
    log('before', 'before'), log('after', 'after'), ...['draft', 'submitted', 'rejected', 'imported'].map(status => log(status, 'paid', { status }))],
    pay_rates: [{ amount: 999999 }] };
}

const paidFixture = () => ({ ...metadata,
  sessions: [session('paid', '2026-10-01T00:00:00Z', '2026-10-01T01:30:00Z')],
  teaching_logs: [log('paid', 'paid')],
});

describe('payroll export of approval snapshots', () => {
  it('identifies each selected unresolved report without including history or another period', () => {
    const data = fixture();
    data.sessions.find(row => row.id === 'unpriced')!.course_levels = [];
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result).toHaveProperty('unpricedReports', [{ reportId: 'unpriced', sessionId: 'unpriced', classId: 'class',
      className: '=Synthetic,"course"', startsAt: '2026-10-15T16:30:00Z', endsAt: '2026-10-15T18:00:00Z', missingCourse: true }]);
  });
  it('uses inclusive Bangkok teaching dates and approved status, not approval date or current rates', () => {
    const data = fixture(), before = JSON.stringify(data);
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.period).toEqual({ start: '2026-10-01', end: '2026-10-15', payday: '2026-10-16' });
    expect(result.rows.map(row => row[7])).toEqual(['paid', 'cancelled', 'unpriced']);
    expect(result.rows.map(row => row[3])).toEqual(['2026-10-01', '2026-10-05', '2026-10-15']);
    expect(result.rows[0][24]).toBe('125.35');
    expect(result.rows[0][26]).toBe('2026-11-01T00:00:00Z');
    expect(result.payableAmount).toBe(125.35);
    expect(result.payableCount).toBe(1); expect(result.notPayableCount).toBe(2); expect(result.unpricedCount).toBe(1);
    expect(JSON.stringify(data)).toBe(before);
  });
  it('supports a partial cutover period, preserving canonical period/payday and midnight duration', () => {
    const result = buildPayrollExport(fixture(), '2026-10-15', '2026-10-15');
    expect(result.rows).toHaveLength(1); expect(result.rows[0].slice(0, 4)).toEqual(['2026-10-01', '2026-10-15', '2026-10-16', '2026-10-15']);
    expect(result.rows[0][6]).toBe(90); expect(result.payableAmount).toBe(0);
    expect(payrollFilename(result)).toBe('payroll-2026-10-15_to_2026-10-15.csv');
  });
  it.each([
    ['2024-02-16', '2024-02-29', '2024-03-01'], ['2026-12-16', '2026-12-31', '2027-01-01'],
  ])('derives the payday for %s through %s', (start, end, payday) => {
    const result = buildPayrollExport({ ...metadata, sessions: [], teaching_logs: [] }, start, end);
    expect(result.invalidRange).toBe(false); expect(result.period).toEqual({ start, end, payday });
    expect(canDownloadPayroll(result)).toBe(false);
  });
  it.each([
    ['', '2026-10-15'], ['2026-02-29', '2026-02-29'], ['2026-10-10', '2026-10-09'],
    ['2026-10-01', '2026-10-16'], ['2026-10-16', '2026-11-01'],
  ])('refuses invalid, reversed or cross-period selection %s → %s', (start, end) => {
    const result = buildPayrollExport(fixture(), start, end);
    expect(result.invalidRange).toBe(true); expect(canDownloadPayroll(result)).toBe(false);
    expect(() => payrollCSV(result)).toThrow('payroll-export-unavailable');
  });
  it('keeps positive nonpayable and blank nonpayable amounts while summing payable snapshots in cents', () => {
    const data = fixture(); data.teaching_logs.push(log('blank', 'paid', { payable: false, pay_amount: null }),
      log('cents', 'paid', { pay_amount: '0.10' }), log('more-cents', 'paid', { pay_amount: '0.20' }));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.payableAmount).toBe(125.65); expect(result.issueCount).toBe(0);
    expect(result.rows.find(row => row[7] === 'blank')?.[24]).toBeNull();
    expect(result.rows.find(row => row[7] === 'cancelled')?.slice(23, 26)).toEqual([false, '42.00', 'not-taught']);
  });
  it.each([
    { session_id: 'missing' }, { payable: true, pay_amount: null }, { pay_amount: 'NaN' }, { pay_amount: '-1' },
  ])('blocks the whole export for incomplete approved data rather than silently producing partial payroll', extras => {
    const data = fixture(); data.teaching_logs.push(log('invalid', 'paid', extras));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(1); expect(canDownloadPayroll(result)).toBe(false);
  });
  it('refuses invalid or nonpositive selected meeting durations and timezone-less dates', () => {
    const data = { ...metadata, sessions: [session('a', '2026-10-01T00:00:00Z', '2026-10-01T00:00:00Z'),
      session('b', '2026-10-01T00:00:00', '2026-10-01T01:00:00Z')], teaching_logs: [log('a', 'a'), log('b', 'b')] };
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(2); expect(result.rows).toHaveLength(0); expect(canDownloadPayroll(result)).toBe(false);
  });
  it.each(['imported', 'taught', '', 'unknown'])('blocks an impossible meeting status %s instead of silently exporting partial payroll', status => {
    const data = paidFixture();
    data.sessions.push(session('invalid', '2026-10-01T00:00:00Z', '2026-10-01T01:00:00Z', status));
    data.teaching_logs.push(log('invalid', 'invalid'));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.rows.map(row => row[7])).toEqual(['paid']);
    expect(result.issueCount).toBe(1); expect(canDownloadPayroll(result)).toBe(false);
    expect(() => payrollCSV(result)).toThrow('payroll-export-unavailable');
  });
  it('downloads only payroll fields with UTF-8 BOM, RFC4180 quotes and spreadsheet formula guard', () => {
    const data = fixture();
    data.teaching_logs = data.teaching_logs.filter(row => row.id !== 'unpriced');
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    const csv = payrollCSV(result);
    expect(csv.startsWith('\uFEFF' + payrollHeaders.join(',') + '\r\n')).toBe(true);
    expect(csv).toContain('"\'+Synthetic,""Teacher"""'); expect(csv).toContain('"\'=Synthetic,""course"""');
    expect(csv).not.toContain('PRIVATE_NOTE_CANARY'); expect(csv).not.toContain('PRIVATE_LESSON_CANARY'); expect(csv).not.toContain('@example.test');
    expect(payrollFilename(result)).toBe('payroll-2026-10-01_to_2026-10-15.csv');
  });
  it.each([
    { name: 'identical page overlap', amount: '125.35' },
    { name: 'conflicting approval snapshots', amount: '999.99' },
  ])('blocks $name without choosing or totaling a duplicate report', ({ amount }) => {
    const data = paidFixture();
    data.teaching_logs.push(log('paid', 'paid', { pay_amount: amount }), log('independent', 'paid', { pay_amount: '0.10' }));
    const before = JSON.stringify(data);
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(1);
    expect(result.rows.map(row => row[7])).toEqual(['independent']);
    expect(result.payableCount).toBe(1); expect(result.payableAmount).toBe(0.1);
    expect(canDownloadPayroll(result)).toBe(false);
    expect(() => payrollCSV(result)).toThrow('payroll-export-unavailable');
    expect(JSON.stringify(data)).toBe(before);
  });
  it('counts each repeated report once even when an entire page repeats more than once', () => {
    const data = paidFixture();
    const page = [log('paid', 'paid'), log('second', 'paid', { pay_amount: '0.20' })];
    data.teaching_logs = [...page, ...page, ...page];
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(2); expect(result.rows).toEqual([]);
    expect(result.payableCount).toBe(0); expect(result.payableAmount).toBe(0);
    expect(canDownloadPayroll(result)).toBe(false);
  });
  it('blocks conflicting duplicate status or session when the ID has an approved candidate', () => {
    const data = paidFixture();
    data.teaching_logs.push(log('paid', 'missing-other-session', { status: 'submitted' }));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(1); expect(result.rows).toEqual([]); expect(result.payableAmount).toBe(0);
    expect(canDownloadPayroll(result)).toBe(false);
  });
  it('does not block an approved export for unrelated duplicates without an approved candidate', () => {
    const data = paidFixture();
    data.teaching_logs.push(log('unapproved', 'paid', { status: 'submitted' }), log('unapproved', 'paid', { status: 'draft' }));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(0); expect(result.rows.map(row => row[7])).toEqual(['paid']);
    expect(result.payableAmount).toBe(125.35); expect(canDownloadPayroll(result)).toBe(true);
  });
  it.each([false, true])('blocks no-rate downloads while retaining the unpriced row (mixed=%s)', mixed => {
    const data = paidFixture();
    data.teaching_logs = [log('unpriced', 'paid', { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } }),
      ...(mixed ? [log('paid', 'paid')] : [])];
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(0); expect(result.unpricedCount).toBe(1);
    expect(result.rows.find(row => row[7] === 'unpriced')?.slice(23, 26)).toEqual([false, 0, 'no-rate']);
    expect(result.payableAmount).toBe(mixed ? 125.35 : 0);
    expect(canDownloadPayroll(result)).toBe(false);
    expect(() => payrollCSV(result)).toThrow('payroll-export-unavailable');
  });
  it.each([
    ['no-attendance', 'no-rate'], ['not-taught', 'no-rate'],
    ['no-rate', 'no-attendance'], ['no-rate', 'not-taught'],
  ])('keeps a valid export available for combined reasons %s and %s', (first, second) => {
    const data = paidFixture();
    data.teaching_logs.push(log('not-payable', 'paid', { payable: false, pay_amount: 0,
      pay_detail: { reasons: [first, second] } }));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.unpricedCount).toBe(0);
    expect(result.issueCount).toBe(0);
    expect(result.notPayableCount).toBe(1);
    expect(result.payableCount).toBe(1); expect(result.payableAmount).toBe(125.35);
    expect(result.rows.find(row => row[7] === 'not-payable')?.slice(23, 26)).toEqual([false, 0, `${first} ${second}`]);
    expect(canDownloadPayroll(result)).toBe(true);
    expect(payrollCSV(result)).toContain(`${first} ${second}`);
  });
  it.each([
    { day: 'before', starts: '2026-09-30T16:59:00Z', ends: '2026-09-30T18:29:00Z', duplicate: false },
    { day: 'before', starts: '2026-09-30T16:59:00Z', ends: '2026-09-30T18:29:00Z', duplicate: true },
    { day: 'after', starts: '2026-10-15T17:00:00Z', ends: '2026-10-15T18:30:00Z', duplicate: false },
    { day: 'after', starts: '2026-10-15T17:00:00Z', ends: '2026-10-15T18:30:00Z', duplicate: true },
  ])('does not block for a no-rate report $day the Bangkok selection (duplicate=$duplicate)', ({ starts, ends, duplicate }) => {
    const data = paidFixture();
    data.sessions.push(session('outside', starts, ends));
    const outside = log('outside', 'outside', { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } });
    data.teaching_logs.push(outside, ...(duplicate ? [{ ...outside }] : []));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(0); expect(result.unpricedCount).toBe(0);
    expect(result.rows.map(row => row[7])).toEqual(['paid']);
    expect(result.payableCount).toBe(1); expect(result.notPayableCount).toBe(0);
    expect(result.payableAmount).toBe(125.35); expect(canDownloadPayroll(result)).toBe(true);
    expect(payrollCSV(result)).not.toContain('outside');
  });
  it.each([
    { hasSession: true, duplicate: false }, { hasSession: true, duplicate: true },
    { hasSession: false, duplicate: false }, { hasSession: false, duplicate: true },
  ])('excludes imported logs by their own status (session=$hasSession, duplicate=$duplicate)', ({ hasSession, duplicate }) => {
    const data = paidFixture();
    data.sessions.push(session('history', '2026-10-05T00:00:00Z', '2026-10-05T01:30:00Z'));
    const history = log('history', 'history', { status: 'imported', session_id: hasSession ? 'history' : null, payable: false, pay_amount: 0,
      pay_detail: { reasons: ['no-rate'] } });
    data.teaching_logs.push(history, ...(duplicate ? [{ ...history }] : []));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(0); expect(result.unpricedCount).toBe(0);
    expect(result.rows.map(row => row[7])).toEqual(['paid']);
    expect(result.payableCount).toBe(1); expect(result.notPayableCount).toBe(0);
    expect(result.payableAmount).toBe(125.35); expect(canDownloadPayroll(result)).toBe(true);
    expect(payrollCSV(result)).not.toContain('history');
  });
  it('blocks a highest-pay group awaiting reports but permits a resolved covered meeting', () => {
    const data = paidFixture();
    data.sessions.push(session('mixed', '2026-10-01T00:30:00Z', '2026-10-01T02:00:00Z'));
    data.teaching_logs.push(log('mixed', 'mixed', { payable: false, pay_amount: 0, pay_detail: { reasons: ['mixed-pending'] } }));
    const pending = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(pending.issueCount).toBe(1); expect(canDownloadPayroll(pending)).toBe(false);
    expect(() => payrollCSV(pending)).toThrow('payroll-export-unavailable');
    data.teaching_logs[1] = log('mixed', 'mixed', { payable: false, pay_amount: 0, pay_detail: { reasons: ['mixed-covered'] } });
    const resolved = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(resolved.issueCount).toBe(0); expect(canDownloadPayroll(resolved)).toBe(true);
    expect(resolved.payableAmount).toBe(125.35); expect(resolved.notPayableCount).toBe(1);
  });
  it('retains a separate no-rate blocker when duplicate report data is also present', () => {
    const data = paidFixture();
    data.teaching_logs.push(log('paid', 'paid'), log('unpriced', 'paid', { payable: false, pay_amount: 0,
      pay_detail: { reasons: ['no-rate'] } }));
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(1); expect(result.unpricedCount).toBe(1);
    expect(result.rows.map(row => row[7])).toEqual(['unpriced']);
    expect(result.payableCount).toBe(0); expect(result.payableAmount).toBe(0);
    expect(canDownloadPayroll(result)).toBe(false);
    expect(() => payrollCSV(result)).toThrow('payroll-export-unavailable');
  });
  it.each([1.001, 0.001, 125.355, 0.1 + 0.2, '1.001', '0.001', '125.355'])('rejects sub-cent snapshot %s without rounding it into payroll', pay_amount => {
    const data = paidFixture(); data.teaching_logs = [log('paid', 'paid', { pay_amount })];
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(1); expect(result.rows).toEqual([]); expect(result.payableAmount).toBe(0);
    expect(canDownloadPayroll(result)).toBe(false);
  });
  it.each([0, 0.1, 0.29, 125.35, '0.00', '0.10', '0.29', '125.35'])('keeps valid snapshot %s with at most two decimals', pay_amount => {
    const data = paidFixture(); data.teaching_logs = [log('paid', 'paid', { pay_amount })];
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.issueCount).toBe(0); expect(result.rows[0][24]).toBe(pay_amount);
    expect(result.payableAmount).toBe(Number(pay_amount)); expect(canDownloadPayroll(result)).toBe(true);
  });
  it('sorts by actual instant across offsets with a report-ID tie-break for equivalent instants', () => {
    const data = { ...metadata, sessions: [
      session('early', '2026-10-01T08:00:00+07:00', '2026-10-01T09:30:00+07:00'),
      session('later-z', '2026-10-01T02:00:00Z', '2026-10-01T03:30:00Z'),
      session('later-offset', '2026-10-01T09:00:00+07:00', '2026-10-01T10:30:00+07:00'),
    ], teaching_logs: [log('b', 'later-z'), log('early', 'early'), log('a', 'later-offset')] };
    const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
    expect(result.rows.map(row => row[7])).toEqual(['early', 'a', 'b']);
    expect(result.rows.map(row => row[4])).toEqual(data.sessions.filter(row => row.id === 'early').map(row => row.starts_at)
      .concat(['2026-10-01T09:00:00+07:00', '2026-10-01T02:00:00Z']));
    expect(result.issueCount).toBe(0); expect(canDownloadPayroll(result)).toBe(true);
  });
});
