import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import { BranchAnalyticsView } from './BranchAnalyticsView';
import { branchAnalyticsEn, branchAnalyticsTh } from './branch-analytics.i18n';

describe('BranchAnalyticsView component', () => {
  const mockOpsData = {
    classes: [
      { id: 'c1', name: 'Python Routine', branch: 'Pinklao', course_id: 'posn-1' },
      { id: 'c2', name: 'Web Dev Workshop', branch: 'Central', course_id: 'web-1' },
    ],
    sessions: [
      {
        id: 's1',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-05T09:00:00Z',
        ends_at: '2026-10-05T10:30:00Z',
      },
      {
        id: 's1b',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-12T09:00:00Z',
        ends_at: '2026-10-12T10:30:00Z',
      },
      {
        id: 's2',
        class_id: 'c2',
        teacher_id: 't2',
        starts_at: '2026-10-15T13:00:00Z',
        ends_at: '2026-10-15T15:00:00Z',
      },
    ],
    profiles: [
      { id: 't1', display_name: 'Teacher Alice' },
      { id: 't2', display_name: 'Teacher Bob' },
    ],
    student_profiles: [],
    class_members: [
      { class_id: 'c1', student_id: 'std-1', joined_at: '2026-10-01T00:00:00Z' },
      { class_id: 'c2', student_id: 'std-2', joined_at: '2026-10-01T00:00:00Z' },
    ],
    attendance: [],
    teaching_logs: [
      { id: 'log-1', session_id: 's1', teacher_id: 't1', status: 'approved' },
      { id: 'log-2', session_id: 's1b', teacher_id: 't1', status: 'approved' },
      { id: 'log-3', session_id: 's2', teacher_id: 't2', status: 'approved' },
    ],
    salary_revisions: [
      {
        id: 'rev-1',
        teacher_id: 't1',
        base_rate: 600,
        per_minutes: 60,
        effective_from: '2026-01-01',
      },
      {
        id: 'rev-2',
        teacher_id: 't2',
        base_rate: 700,
        per_minutes: 60,
        effective_from: '2026-01-01',
      },
    ],
    rooms: [],
  } as unknown as OpsData;

  for (const locale of ['en', 'th'] as const) {
    const t = locale === 'th' ? branchAnalyticsTh : branchAnalyticsEn;

    it(`${locale}: renders heading, filters, KPI cards, share bars, and breakdown table`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({
        locale,
        roles: ['admin'],
        session: { user: { id: 'admin-1' } },
      } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(BranchAnalyticsView, {
          data: mockOpsData,
          defaultStartDate: '2026-10-01',
          defaultEndDate: '2026-10-31',
        }),
      );

      expect(html).toContain(t.title.replace('&', '&amp;'));
      expect(html).toContain(t.subtitle);
      expect(html).toContain(t.kpis.totalPayroll);
      expect(html).toContain(t.kpis.totalHours);
      expect(html).toContain(t.kpis.activeTeachers);
      expect(html).toContain('Pinklao');
      expect(html).toContain('Central');
      expect(html).toContain(t.table.branch);
      expect(html).toContain(t.table.sessions);
      expect(html).toContain(t.table.avgRate);
    });
  }
});
