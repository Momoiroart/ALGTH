import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { ClassDetailsPanel } from '../ClassDetailsPanel';
import { AdminWorkspaceContext } from './useAdminWorkspace';
import type { OpsData } from '../useOps';

vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: null, profile: null }) }));
vi.mock('../MeetingReports', () => ({ useMeetingReports: () => ({ allowed: false }), MeetingReportSummary: () => null }));

it('uses the selected meeting Bangkok date for the class default, preserving an unassigned meeting', () => {
  const row = { id: 'c', class_code: 'ALG-009', status: 'active', teacher_id: 'old', class_target_teacher_id: 'next', previous_teacher_id: 'old', teacher_effective_from: '2026-10-25' };
  const data = { classes: [row], profiles: [{ id: 'old', display_name: 'Old Teacher' }, { id: 'next', display_name: 'Next Teacher' }], rooms: [], sessions: [], operationalCourses: [], classOperationalCourses: [], class_courses: [], courses: [] } as unknown as OpsData;
  const render = (starts_at: string) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
    createElement(AdminWorkspaceContext.Provider, { value: { enabled: true, toggle() {}, setEnabled() {} } },
      createElement(ClassDetailsPanel, { row, data, admin: true, meeting: { id: 's', teacher_id: null, starts_at, ends_at: '2026-10-25T03:00:00Z' } }))));
  expect(render('2026-10-24T16:59:00Z')).toContain('<dt>Class teacher</dt><dd>Old Teacher</dd>');
  const after = render('2026-10-24T17:00:00Z');
  expect(after).toContain('<dt>Class teacher</dt><dd>Next Teacher</dd>');
  expect(after).toContain('<dt>Meeting teacher</dt><dd>No teacher</dd>');
});

