import { describe, expect, it } from 'vitest';
import { initialPayDates, payScopeOptions, scopeAdminPay, UNASSIGNED_BRANCH, type AdminPayFilters } from './adminPayScope';
import { canDownloadPayroll, payrollCSV } from './payrollExportModel';
import type { OpsData, Row } from './useOps';

const filter: AdminPayFilters = { start: '2026-10-01', end: '2026-10-15', branch: '', teacherId: '' };
const meeting = (id: string, class_id = 'samyan', starts_at = '2026-10-01T08:00:00+07:00', extra: Row = {}) =>
  ({ id, class_id, starts_at, ends_at: '2026-10-01T09:30:00+07:00', teacher_id: 'teacher-a', status: 'scheduled', ...extra });
const report = (id: string, session_id: string, extra: Row = {}) =>
  ({ id, session_id, author_id: 'teacher-a', status: 'approved', payable: true, pay_amount: '100.10', pay_detail: { reasons: [] }, ...extra });
function fixture(): OpsData {
  const data = Object.fromEntries(['classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions',
    'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance',
    'pay_rates', 'payouts', 'audit_log'].map(table => [table, []])) as unknown as OpsData;
  data.classes = [{ id: 'samyan', branch: 'Samyan', name: 'Samyan class' }, { id: 'pinklao', branch: 'Pinklao' }, { id: 'blank', branch: '  ' }];
  data.profiles = [{ id: 'teacher-a', display_name: 'Teacher A' }, { id: 'teacher-b', display_name: 'Teacher B' }, { id: 'old', display_name: 'Historical teacher' }, { id: 'student', display_name: 'Student' }];
  data.user_roles = [{ user_id: 'teacher-a', role: 'teacher' }, { user_id: 'teacher-b', role: 'teacher' }, { user_id: 'student', role: 'student' }];
  data.sessions = [meeting('a'), meeting('b', 'pinklao'), meeting('c', 'blank')];
  data.teaching_logs = [report('a', 'a'), report('b', 'b', { author_id: 'teacher-b', pay_amount: '200.20' }), report('c', 'c', { author_id: 'old', pay_amount: '0.10' })];
  return data;
}
const scope = (data: OpsData, changes: Partial<AdminPayFilters> = {}) => scopeAdminPay(data, { ...filter, ...changes });

describe('one admin pay scope', () => {
  it('shares branch, period and actual report author across displayed reports and exported cents', () => {
    const data = fixture();
    data.teaching_logs.push(report('ta', 'a', { author_id: 'teacher-b', is_ta: true, pay_amount: '0.20' }));
    const view = scope(data, { branch: 'Samyan', teacherId: 'teacher-b' });
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['ta']);
    expect(view.result.rows.map(row => row[7])).toEqual(['ta']);
    expect(view.result.rows[0][9]).toBe('teacher-b');
    expect(view.result.payableAmount).toBe(0.2);
    expect(view.result.payableCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(true);
    expect(payrollCSV(view.result)).not.toContain('Teacher A');
  });

  it('uses approved snapshot totals, with submitted and excluded counts from the same report list', () => {
    const data = fixture();
    data.teaching_logs.push(report('pending', 'a', { status: 'submitted' }), report('draft', 'a', { status: 'draft' }),
      report('history', 'a', { status: 'imported' }), report('rejected', 'a', { status: 'rejected' }),
      report('unpaid', 'a', { payable: false, pay_amount: '500.00', pay_detail: { reasons: ['no-attendance'] } }));
    data.pay_rates = [{ amount: 999999 }];
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.payableAmount).toBe(100.1);
    expect(view.awaitingCount).toBe(1);
    expect(view.excludedCount).toBe(4);
    expect(view.data.teaching_logs).toHaveLength(6);
    expect(view.result.rows.map(row => row[7])).toEqual(['a', 'unpaid']);
  });

  it('includes the unassigned branch explicitly and preserves exact nonblank branch names', () => {
    const data = fixture();
    data.classes.push({ id: 'padded', branch: ' Samyan ' });
    expect(payScopeOptions(data).branches).toContain(UNASSIGNED_BRANCH);
    expect(payScopeOptions(data).branches).toContain(' Samyan ');
    expect(scope(data, { branch: UNASSIGNED_BRANCH }).data.teaching_logs.map(row => row.id)).toEqual(['c']);
    expect(scope(data, { branch: 'Samyan' }).data.teaching_logs.map(row => row.id)).toEqual(['a']);
  });

  it('offers role teachers and historical authors, but not unrelated profiles', () => {
    const data = fixture();
    data.teaching_logs.push(report('orphan-author', 'a', { author_id: 'missing-profile' }));
    const options = payScopeOptions(data);
    expect(options.teachers).toContainEqual({ id: 'old', name: 'Historical teacher' });
    expect(options.teachers).toContainEqual({ id: 'missing-profile', name: 'missing-profile' });
    expect(options.teachers.some(row => row.id === 'student')).toBe(false);
    expect(options.teachers.filter(row => row.id === 'teacher-a')).toHaveLength(1);
  });

  it.each([{ branch: 'unknown' }, { teacherId: 'student' }, { classId: 'unknown' }])('fails closed for a stale or unknown selection %j', changes => {
    const view = scope(fixture(), changes);
    expect(view.invalidFilter).toBe(true);
    expect(view.data.teaching_logs).toEqual([]);
    expect(view.result.invalidRange).toBe(true);
    expect(canDownloadPayroll(view.result)).toBe(false);
    expect(view.result.payableAmount).toBe(0);
  });

  it.each([{ start: '' }, { start: '2026-02-30' }, { end: '2026-10-16' }, { start: '2026-10-10', end: '2026-10-09' }])('fails closed for invalid or cross-period dates %j', changes => {
    const view = scope(fixture(), changes);
    expect(view.invalidFilter).toBe(false);
    expect(view.result.invalidRange).toBe(true);
    expect(view.data.teaching_logs).toEqual([]);
  });

  it('treats valid empty intersections as empty, never silently switching to all teachers/classes', () => {
    const view = scope(fixture(), { teacherId: 'teacher-b', branch: 'Samyan', classId: 'samyan' });
    expect(view.invalidFilter).toBe(false);
    expect(view.result.invalidRange).toBe(false);
    expect(view.data.teaching_logs).toEqual([]);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('uses inclusive Bangkok teaching dates, independent of approval date', () => {
    const data = fixture();
    data.sessions = [meeting('first', 'samyan', '2026-09-30T17:00:00Z', { ends_at: '2026-09-30T18:30:00Z' }),
      meeting('last', 'samyan', '2026-10-15T16:59:00Z', { ends_at: '2026-10-15T18:29:00Z' }),
      meeting('before', 'samyan', '2026-09-30T16:59:00Z'), meeting('after', 'samyan', '2026-10-15T17:00:00Z')];
    data.teaching_logs = data.sessions.map(row => report(row.id, row.id, { reviewed_at: '2028-01-01T00:00:00Z' }));
    const view = scope(data);
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['first', 'last']);
    expect(view.result.rows.map(row => row[3])).toEqual(['2026-10-01', '2026-10-15']);
  });

  it.each(['missing', 'invalid'])('retains approved %s session data as a blocking issue under a selected branch', kind => {
    const data = fixture();
    if (kind === 'invalid') data.sessions.push(meeting('bad', 'samyan', '2026-10-01T08:00:00'));
    data.teaching_logs.push(report('bad', kind === 'invalid' ? 'bad' : 'missing'));
    const view = scope(data, { branch: 'Samyan', teacherId: 'teacher-a', classId: 'samyan' });
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['a', 'bad']);
    expect(view.result.issueCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('does not conceal unknown class metadata beneath a selected branch', () => {
    const data = fixture();
    data.sessions.push(meeting('unknown', 'missing-class'));
    data.teaching_logs.push(report('unknown', 'unknown'));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.issueCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it.each(['submitted', 'imported'])('does not label an unknown-class %s report as belonging to the selected branch', status => {
    const data = fixture();
    data.sessions.push(meeting('unknown', 'missing-class'));
    data.teaching_logs.push(report('unknown', 'unknown', { status }));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.issueCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('counts one unknown-class issue when the same report already fails the duplicate guard', () => {
    const data = fixture();
    data.sessions.push(meeting('unknown', 'missing-class'));
    data.teaching_logs.push(report('unknown', 'unknown'), report('unknown', 'a'));
    expect(scope(data, { branch: 'Samyan' }).result.issueCount).toBe(1);
  });

  it('counts an invalid meeting status once when its approved report is also duplicated and has unknown class metadata', () => {
    const data = fixture();
    data.sessions.push(meeting('bad', 'unknown-class', '2026-10-01T08:00:00+07:00', { status: 'imported' }));
    data.teaching_logs.push(report('bad', 'bad'), report('bad', 'bad'));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.issueCount).toBe(1);
    expect(view.result.rows.map(row => row[7])).toEqual(['a']);
    expect(view.result.payableAmount).toBe(100.1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('does not turn an imported/approved duplicate into pay when only one version matches the branch', () => {
    const data = fixture();
    data.teaching_logs.push(report('a', 'b', { status: 'imported', payable: false }));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.issueCount).toBe(1);
    expect(view.result.rows).toEqual([]);
    expect(view.result.payableAmount).toBe(0);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('omits unrelated malformed rows only when another filter proves exclusion', () => {
    const data = fixture();
    data.sessions.push(meeting('bad-other-branch', 'pinklao', 'bad'));
    data.teaching_logs.push(report('bad-date', 'bad-other-branch'), report('missing', 'missing', { author_id: 'teacher-b' }));
    const view = scope(data, { branch: 'Samyan', teacherId: 'teacher-a' });
    expect(view.result.issueCount).toBe(0);
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['a']);
  });

  it('counts undated unapproved reports separately without presenting them as this period', () => {
    const data = fixture();
    data.teaching_logs.push(report('undated', 'missing', { status: 'draft' }), report('undated-2', 'missing', { status: 'imported' }));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.undatedCount).toBe(2);
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['a']);
    expect(view.result.issueCount).toBe(0);
  });

  it.each([
    { author_id: 'teacher-b' }, { session_id: 'b' }, { status: 'submitted', session_id: 'b' },
  ])('retains a contradictory duplicate across teacher, branch or status filters %j', extras => {
    const data = fixture();
    data.teaching_logs.push(report('a', 'a', extras));
    const view = scope(data, { branch: 'Samyan', teacherId: 'teacher-a' });
    expect(view.data.teaching_logs.filter(row => row.id === 'a')).toHaveLength(2);
    expect(view.result.issueCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('blocks the submitted-inside/approved-outside-period duplicate that export alone would skip', () => {
    const data = fixture();
    data.sessions.push(meeting('outside', 'samyan', '2026-11-01T00:00:00Z'));
    data.teaching_logs.push(report('collision', 'a', { status: 'submitted' }), report('collision', 'outside'));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.data.teaching_logs.filter(row => row.id === 'collision')).toHaveLength(2);
    expect(view.result.issueCount).toBe(1);
    expect(() => payrollCSV(view.result)).toThrow('payroll-export-unavailable');
  });

  it('does not pull duplicate groups into a scope when every version is provably outside', () => {
    const data = fixture();
    data.teaching_logs.push(report('b', 'b', { author_id: 'teacher-b' }));
    const view = scope(data, { branch: 'Samyan' });
    expect(view.data.teaching_logs.map(row => row.id)).toEqual(['a']);
    expect(view.result.issueCount).toBe(0);
  });

  it.each(['submitted', 'draft'])('blocks duplicate %s reports even when every version has the same scope', status => {
    const data = fixture();
    const repeated = report('repeated', 'a', { status });
    data.teaching_logs.push(repeated, { ...repeated });
    const view = scope(data, { branch: 'Samyan', teacherId: 'teacher-a' });
    expect(view.data.teaching_logs.filter(row => row.id === 'repeated')).toHaveLength(2);
    expect(view.result.issueCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('keeps missing-rate-only reports visible for correction while the export remains blocked', () => {
    const data = fixture();
    data.teaching_logs[0] = report('a', 'a', { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } });
    const view = scope(data, { branch: 'Samyan' });
    expect(view.result.issueCount).toBe(0);
    expect(view.result.unpricedCount).toBe(1);
    expect(view.data.teaching_logs).toHaveLength(1);
    expect(view.excludedCount).toBe(1);
    expect(canDownloadPayroll(view.result)).toBe(false);
  });

  it('does not mutate source arrays or snapshots while applying scopes/options', () => {
    const data = fixture();
    const before = JSON.stringify(data);
    scope(data, { branch: 'Samyan' }); payScopeOptions(data); initialPayDates(data, 'samyan', '2026-10-02');
    expect(JSON.stringify(data)).toBe(before);
    expect(scope(data).result.payableAmount).toBe(300.4);
  });
});

describe('initial pay dates', () => {
  it('opens the latest report-linked class period and ignores an unreported future meeting', () => {
    const data = fixture();
    data.sessions.push(meeting('old', 'samyan', '2026-09-30T17:00:00Z'), meeting('new', 'samyan', '2026-10-20T00:00:00Z'),
      meeting('future', 'samyan', '2027-01-01T00:00:00Z'), meeting('bad', 'samyan', 'bad'));
    data.teaching_logs.push(report('old', 'old'), report('new', 'new'), report('bad', 'bad'));
    expect(initialPayDates(data, 'samyan', '2026-10-02')).toEqual({ start: '2026-10-16', end: '2026-10-31' });
  });

  it.each([undefined, '', 'unknown'])('uses today without a valid linked class report (%s)', classId => {
    expect(initialPayDates(fixture(), classId, '2024-02-20')).toEqual({ start: '2024-02-16', end: '2024-02-29' });
  });

  it('uses Bangkok date for a deep-linked report at the period boundary', () => {
    const data = fixture();
    data.sessions[0] = meeting('a', 'samyan', '2026-10-15T17:00:00Z');
    expect(initialPayDates(data, 'samyan', '2026-10-02')).toEqual({ start: '2026-10-16', end: '2026-10-31' });
  });
});
