import { describe, expect, it } from 'vitest';
import { attendanceRows, reportComments, groupReports, hasNoPayTemplate, reportableSessions, urgentClassError, reportDisplayStatus } from './reportModel';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../auth/AuthProvider';
import { PayTab } from './PayTab';
import { LogForm } from './LogsTab';
import { MemoryRouter } from 'react-router';
import type { OpsData } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { payrollEn } from '../../i18n/payroll.en';

describe.each([['en', reportsEn], ['th', reportsTh]] as const)('urgent meeting advice (%s)', (_locale, copy) => {
  it('distinguishes conflicts, limits, locked periods and correctable fields', () => {
    const cases = [
      [{ code: '23P01', message: 'private database constraint detail' }, copy.customConflict],
      [{ code: '22023', message: 'Too many unscheduled sessions today' }, copy.customLimit],
      [{ code: '42501', message: 'Pay period is locked' }, copy.customLocked],
      [{ code: '22023', message: 'Invalid class name' }, copy.customNameError],
      [{ code: '42501', message: 'Class access denied' }, copy.customClassError],
      [{ code: '22023', message: 'Room unavailable' }, copy.customRoomError],
    ] as const;
    for (const [error, expected] of cases) expect(urgentClassError(error, copy)).toBe(expected);
  });
  it('gives neutral localized guidance for unknown or missing errors without exposing server details', () => {
    for (const error of [undefined, {}, { code: '22023', message: 'unrecognized private constraint value' },
      { code: '42501', message: 'Teacher required' }, { message: 'Failed to fetch' }]) {
      expect(urgentClassError(error, copy)).toBe(copy.customError);
    }
    // A common validation code alone must not falsely claim a timetable clash.
    expect(urgentClassError({ code: '22023' }, copy)).not.toBe(copy.customConflict);
  });
});

describe('missing pay-template notice', () => {
  it('warns when no scheduled template exists or regular pay has no course level', () => {
    expect(hasNoPayTemplate(undefined)).toBe(true);
    for (const course_levels of [undefined, null, []]) {
      expect(hasNoPayTemplate({ pay_kind: 'regular', course_levels })).toBe(true);
    }
  });
  it('does not claim the known regular-pay level is missing, even for mixed levels', () => {
    expect(hasNoPayTemplate({ pay_kind: 'regular', course_levels: ['L1'] })).toBe(false);
    expect(hasNoPayTemplate({ pay_kind: 'regular', course_levels: ['L1', 'L2'] })).toBe(false);
  });
  it('does not require course levels for IL or CUD rates', () => {
    for (const pay_kind of ['IL', 'CUD']) {
      expect(hasNoPayTemplate({ pay_kind, course_levels: [] })).toBe(false);
    }
  });
  it('does not treat teaching-assistant or English bonuses as a substitute for a regular base rate', () => {
    expect(hasNoPayTemplate({ pay_kind: 'regular', course_levels: [], is_ta: true, english: true })).toBe(true);
    expect(hasNoPayTemplate({ pay_kind: 'regular', course_levels: ['L1'], is_ta: true })).toBe(false);
  });
});

describe('reportable real sessions', () => {
  const sessions = [
    { id: 'old', teacher_id: 'me', status: 'scheduled', starts_at: '2020-01-01T00:00:00Z' },
    { id: 'future', teacher_id: 'me', status: 'scheduled', starts_at: '2099-01-01T00:00:00Z' },
    { id: 'cancelled', teacher_id: 'me', status: 'cancelled', starts_at: '2020-01-02T00:00:00Z' },
    { id: 'other', teacher_id: 'other', status: 'scheduled', starts_at: '2020-01-03T00:00:00Z' },
  ];
  it('allows late reports without permitting future, cancelled or another teacher session', () => {
    expect(reportableSessions(sessions, [], 'me', Date.parse('2026-01-01')).map(s => s.id)).toEqual(['old']);
  });
  it('allows draft/rejected resubmission but excludes submitted and approved', () => {
    for (const status of ['draft', 'rejected']) expect(reportableSessions(sessions, [{ session_id: 'old', author_id: 'me', status }], 'me').length).toBe(1);
    for (const status of ['submitted', 'approved', 'imported']) expect(reportableSessions(sessions, [{ session_id: 'old', author_id: 'me', status }], 'me').length).toBe(0);
  });
  it('does not truncate older assigned sessions at ten rows', () => {
    const many = Array.from({ length: 15 }, (_, i) => ({ ...sessions[0], id: String(i) }));
    expect(reportableSessions(many, [], 'me').length).toBe(15);
  });
});

describe('grouped report history', () => {
  it('preserves every status, stored amount and missing-session history, sorted by session date', () => {
    const logs = ['draft', 'submitted', 'approved', 'rejected', 'imported'].map((status, i) => ({ id: String(i), status, session_id: String(i), pay_amount: 123 }));
    const sessions = logs.slice(0, 4).map((l, i) => ({ id: l.id, class_id: 'class', starts_at: `2026-01-0${i + 1}T00:00:00Z` }));
    const groups = groupReports(logs, sessions, [{ id: 'class', name: 'Synthetic class' }]);
    expect(groups.flatMap(g => g.reports).length).toBe(5);
    expect(groups.find(g => g.id === 'class')?.reports.map(r => r.log.status)).toEqual(['rejected', 'approved', 'submitted', 'draft']);
    expect(groups.find(g => g.id === '')?.reports[0].log.status).toBe('imported');
    expect(groups.flatMap(g => g.reports).every(r => r.log.pay_amount === 123)).toBe(true);
  });
  it('renders real income component details for drafts, submissions, approvals and returned reports', () => {
    const logs = ['draft', 'submitted', 'approved', 'rejected'].map((status, i) => ({ id: String(i), status, session_id: String(i), author_id: 'teacher', lessons: ['synthetic-lesson'], present: 1, total: 2, note: 'Synthetic report note', payable: status === 'approved', pay_amount: 456, review_reason: status === 'rejected' ? 'Synthetic review reason' : '' }));
    const data = { teaching_logs: logs, sessions: logs.map(l => ({ id: l.id, class_id: 'class', status: 'scheduled', starts_at: '2026-01-02T00:00:00Z', ends_at: '2026-01-02T01:30:00Z', pay_kind: 'regular' })), classes: [{ id: 'class', name: 'Synthetic class' }], profiles: [{ id: 'teacher', display_name: 'Demo Teacher' }], pay_rates: [], payouts: [], audit_log: [], user_roles: [] } as unknown as OpsData;
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/admin/pay?from=2026-01-01&to=2026-01-15'], children: createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(AuthProvider, { locale: 'en', children: createElement(PayTab, { data, admin: true, run: async () => true }) }) }) }));
    for (const status of ['draft', 'submitted', 'approved', 'rejected']) expect(html).toContain(`data-status="${status}"`);
    expect(html).toContain('Synthetic review reason');
    expect(html).toContain('Synthetic report note');
    expect(html).toContain('synthetic-lesson');
    expect(html).toContain('Calculated during approval');
    expect(html).toContain(payrollEn.download);
    expect(html).toContain('id="payroll-start"');
    expect(html).toContain('id="payroll-end"');
    expect(html).not.toContain('Export approved logs');
    expect(html).toContain('Lock a finished pay period');
  });
});

describe.each([['en', reportsEn], ['th', reportsTh]] as const)('cancelled history and report destination (%s)', (locale, copy) => {
  it.each(['draft', 'rejected'])('shows neutral retained %s history and no editable/payable instruction', (status) => {
    const data = { teaching_logs: [{ id: 'log', status, session_id: 'session', author_id: 'teacher', present: 1, total: 1 }],
      sessions: [{ id: 'session', class_id: 'class', status: 'cancelled', starts_at: '2026-09-01T02:00:00Z', ends_at: '2026-09-01T03:30:00Z' }],
      classes: [{ id: 'class', name: 'Synthetic cancelled class' }], profiles: [], pay_rates: [], payouts: [], audit_log: [], user_roles: [] } as unknown as OpsData;
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/admin/pay?from=2026-09-01&to=2026-09-15'], children: createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(AuthProvider, { locale, children: createElement(PayTab, { data, admin: true, run: async () => true }) }) }) }));
    const report = html.match(/<article class="report-item"[^]*?<\/article>/)?.[0];
    expect(report).toContain(copy.cancelledHistory);
    expect(report).toContain(copy.cancelledAmount);
    expect(report).toContain(copy.cancelledReportHelp);
    expect(report).not.toContain(copy.changes);
    expect(report).not.toContain(copy.resubmitHelp);
    expect(report).not.toContain(copy.pendingAmount);
    expect(reportDisplayStatus({ status }, { status: 'cancelled' })).toBe('cancelled-history');
    expect(reportDisplayStatus({ status: 'approved' }, { status: 'cancelled' })).toBe('approved');
    expect(reportDisplayStatus({ status: 'rejected' }, { status: 'scheduled' })).toBe('rejected');
  });
  it('opens the linked class reports, including approvals, without another class leaking into the list', () => {
    const data = { teaching_logs: ['chosen', 'other'].map(id => ({ id, status: 'approved', session_id: id, author_id: 'teacher', present: 1, total: 1, note: `synthetic-note-${id}` })),
      sessions: ['chosen', 'other'].map(id => ({ id, class_id: id, status: 'scheduled', starts_at: '2026-09-01T02:00:00Z', ends_at: '2026-09-01T03:30:00Z' })),
      classes: ['chosen', 'other'].map(id => ({ id, name: `Synthetic ${id}` })), profiles: [], pay_rates: [], payouts: [], audit_log: [], user_roles: [] } as unknown as OpsData;
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/admin/pay?class=chosen'], children: createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(AuthProvider, { locale, children: createElement(PayTab, { data, admin: true, run: async () => true }) }) }) }));
    expect(html).toContain('synthetic-note-chosen');
    expect(html).not.toContain('synthetic-note-other');
    expect(html).toContain('data-status="approved"');
  });
});

describe('historical report form roster', () => {
  const data = {
    classes: [{ id: 'class', needs_admin_review: false }],
    class_members: [
      { class_id: 'class', student_id: 'early', joined_at: '1998-01-01T00:00:00Z' },
      { class_id: 'class', student_id: 'later', joined_at: '1999-01-03T00:00:00Z' },
      { class_id: 'other', student_id: 'unrelated', joined_at: '1998-01-01T00:00:00Z' },
    ],
    profiles: [{ id: 'early', display_name: 'Synthetic Early' }, { id: 'later', display_name: 'Synthetic Later' }, { id: 'unrelated', display_name: 'Synthetic Unrelated' }], attendance: [],
    lessons: [], class_courses: [], courses: [], modules: [],
  } as unknown as OpsData;
  const render = (end: string) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children: createElement(LogForm, { session: { id: end, class_id: 'class', ends_at: end }, data, title: 'Synthetic historical class', run: async () => true }) }));
  it('excludes a later enrollee from the earlier report even when the same teacher has a later session', () => {
    const earlier = render('1999-01-02T04:00:00Z');
    expect(earlier).toContain('Synthetic Early');
    expect(earlier).not.toContain('Synthetic Later');
    expect(earlier).not.toContain('Synthetic Unrelated');
    const later = render('1999-01-04T04:00:00Z');
    expect(later).toContain('Synthetic Early');
    expect(later).toContain('Synthetic Later');
    expect(later).not.toContain('Synthetic Unrelated');
  });
});

describe('R10: attendance rows and review comments', () => {
  const roster = [{ student_id: 'p1' }, { student_id: 'p2' }, { student_id: 'p3' }];
  const form = (entries: [string, string][]) => ({
    getAll: (name: string) => entries.filter(([key]) => key === name).map(([, value]) => value),
    get: (name: string) => entries.find(([key]) => key === name)?.[1] ?? null,
  });
  it('sends who was present and each comment as typed, trimmed, at most 1000 characters', () => {
    expect(attendanceRows(roster, form([['present', 'p1'], ['present', 'p3'], ['comment-p1', '  Synthetic good work  '], ['comment-p2', 'x'.repeat(1200)]])))
      .toEqual([{ student_id: 'p1', present: true, comment: 'Synthetic good work' }, { student_id: 'p2', present: false, comment: 'x'.repeat(1000) },
        { student_id: 'p3', present: true, comment: '' }]);
  });
  it("lists a report's comments by pupil name, leaving out empty ones and other reports", () => {
    const attendance = [{ log_id: 'l1', student_id: 'p1', comment: 'Synthetic one' }, { log_id: 'l1', student_id: 'p2', comment: '  ' },
      { log_id: 'l2', student_id: 'p3', comment: 'Synthetic other report' }];
    const profiles = [{ id: 'p1', display_name: 'Demo One' }, { id: 'p2', display_name: 'Demo Two' }];
    expect(reportComments({ id: 'l1' }, attendance, profiles)).toEqual([{ name: 'Demo One', comment: 'Synthetic one' }]);
    expect(reportComments({ id: 'l3' }, attendance, profiles)).toEqual([]);
  });
});
