import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PayTab } from './PayTab';
import type { OpsData } from './useOps';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', roles: ['admin'], session: { user: { id: 'admin' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));

const data = (): OpsData => ({
  classes: [{ id: 'samyan', name: 'Synthetic Samyan', branch: 'Samyan' }, { id: 'pinklao', name: 'Synthetic Pinklao', branch: 'Pinklao' }],
  profiles: [{ id: 'a', display_name: 'Synthetic Teacher A' }, { id: 'b', display_name: 'Synthetic Teacher B' }],
  user_roles: [{ user_id: 'a', role: 'teacher' }, { user_id: 'b', role: 'teacher' }],
  sessions: ['a', 'b', 'c', 'waiting', 'draft'].map((id, i) => ({ id, class_id: id === 'c' ? 'pinklao' : 'samyan', teacher_id: 'b',
    starts_at: `2026-10-0${i + 1}T03:00:00Z`, ends_at: `2026-10-0${i + 1}T04:00:00Z`, status: 'scheduled', course_levels: [] })),
  teaching_logs: ['a', 'b', 'c', 'waiting', 'draft'].map((id, i) => ({ id, session_id: id, author_id: id === 'b' ? 'b' : 'a',
    status: id === 'waiting' ? 'submitted' : id === 'draft' ? 'draft' : 'approved', payable: !['waiting', 'draft'].includes(id), pay_amount: String((i + 1) * 100), pay_detail: { reasons: [] },
    note: `report-${id}-marker`, present: 1, total: 1, lessons: [], created_at: '2026-10-01T00:00:00Z' })),
  payouts: [{ id: 'p1', period_start: '2026-10-01', teacher_id: 'a', amount: 400, log_count: 2 }, { id: 'old', period_start: '2026-09-16', teacher_id: 'a', amount: 900, log_count: 1 }],
  class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
  class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], audit_log: [],
});
function render(query: string, admin = true, fixture = data()) {
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-08T05:00:00Z'));
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [`/${admin ? 'admin/pay' : 'teach/income'}${query}`],
    children: createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(PayTab, { data: fixture, admin, run: async () => true }) }) }));
}
afterEach(() => { vi.useRealTimers(); auth.locale = 'en'; auth.roles = ['admin']; auth.session.user.id = 'admin'; });

describe.each(['en', 'th'] as const)('integrated admin pay scope (%s)', locale => {
  it('narrows report authors, branch, totals and export under one filter bar', () => {
    auth.locale = locale;
    const html = render('?branch=Samyan&teacher=a');
    expect(html).toContain('report-a-marker'); expect(html).toContain('report-waiting-marker'); expect(html).toContain('report-draft-marker');
    expect(html).not.toContain('report-b-marker'); expect(html).not.toContain('report-c-marker');
    const summary = html.match(/<dl class="admin-pay-summary"[^>]*>[\s\S]*?<\/dl>/)?.[0] ?? '';
    expect(summary).toContain('100.00'); expect(summary.match(/<dd>1<\/dd>/g)).toHaveLength(2);
    expect((html.match(/id="payroll-start"/g) ?? [])).toHaveLength(1);
    expect((html.match(/id="payroll-end"/g) ?? [])).toHaveLength(1);
    const exportBox = html.slice(html.indexOf('aria-labelledby="payroll-title"'));
    expect(exportBox).toContain('Samyan · Synthetic Teacher A');
    expect(html).not.toContain('name="date"'); // A teacher/branch slice must not close everybody's period.
    expect(html).not.toContain('900.00'); // Old unrelated payout omitted.
  });
  it('shows one period across all teachers by default and offers school-wide closing only there', () => {
    auth.locale = locale;
    const html = render('');
    for (const id of ['a', 'b', 'c']) expect(html).toContain(`report-${id}-marker`);
    expect(html).toContain('600.00');
    expect(html).toContain('name="date"');
    expect(html).not.toContain('900.00');
  });
  it('fails closed on unknown filters instead of silently exporting all teachers', () => {
    auth.locale = locale;
    const html = render('?teacher=missing');
    expect(html).not.toContain('report-a-marker'); expect(html).not.toContain('class="admin-pay-summary"');
    expect(html.match(/<button[^>]*class="payroll-download"[^>]*>/)?.[0]).toContain('disabled');
    expect(html).not.toContain('name="date"');
  });
});

it('keeps the teacher report list author-scoped even with admin filter parameters in the URL', () => {
  auth.roles = ['teacher']; auth.session.user.id = 'a';
  const html = render('?teacher=b&branch=Pinklao', false);
  expect(html).toContain('report-a-marker'); expect(html).toContain('report-c-marker');
  expect(html).not.toContain('report-b-marker'); expect(html).not.toContain('payroll-download');
});
