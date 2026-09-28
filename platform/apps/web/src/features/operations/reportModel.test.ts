import { describe, expect, it } from 'vitest';
import { groupReports, reportableSessions } from './reportModel';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../auth/AuthProvider';
import { PayTab } from './PayTab';
import { LogForm } from './LogsTab';
import type { OpsData } from './useOps';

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
    const data = { teaching_logs: logs, sessions: logs.map(l => ({ id: l.id, class_id: 'class', starts_at: '2026-01-02T00:00:00Z', ends_at: '2026-01-02T01:30:00Z', pay_kind: 'regular' })), classes: [{ id: 'class', name: 'Synthetic class' }], profiles: [{ id: 'teacher', display_name: 'Demo Teacher' }], pay_rates: [], payouts: [] } as unknown as OpsData;
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(AuthProvider, { locale: 'en', children: createElement(PayTab, { data, admin: true, run: async () => true }) }) }));
    for (const status of ['draft', 'submitted', 'approved', 'rejected']) expect(html).toContain(`data-status="${status}"`);
    expect(html).toContain('Synthetic review reason');
    expect(html).toContain('Synthetic report note');
    expect(html).toContain('synthetic-lesson');
    expect(html).toContain('Calculated during approval');
    expect(html).toContain('Export approved logs');
    expect(html).toContain('Lock a finished pay period');
  });
});

describe('historical report form roster', () => {
  const data = {
    class_members: [
      { class_id: 'class', student_id: 'early', joined_at: '1998-01-01T00:00:00Z' },
      { class_id: 'class', student_id: 'later', joined_at: '1999-01-03T00:00:00Z' },
      { class_id: 'other', student_id: 'unrelated', joined_at: '1998-01-01T00:00:00Z' },
    ],
    profiles: [{ id: 'early', display_name: 'Synthetic Early' }, { id: 'later', display_name: 'Synthetic Later' }, { id: 'unrelated', display_name: 'Synthetic Unrelated' }], attendance: [],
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
