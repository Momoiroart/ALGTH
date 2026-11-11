import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import { BatchOperationsDialog } from './BatchOperationsDialog';
import { batchOperationsEn, batchOperationsTh } from './batch-operations.i18n';

describe('BatchOperationsDialog component', () => {
  const mockData: OpsData = {
    classes: [{ id: 'c1', name: 'Python Basics Weekly', branch: 'Central' }],
    sessions: [
      {
        id: 's1',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-10T09:00:00Z',
        ends_at: '2026-10-10T10:30:00Z',
        status: 'scheduled',
      },
      {
        id: 's2',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-15T09:00:00Z',
        ends_at: '2026-10-15T10:30:00Z',
        status: 'scheduled',
        is_locked: true,
      },
    ],
    class_members: [{ class_id: 'c1', student_id: 'stu1', joined_at: '2026-10-01T00:00:00Z' }],
    student_profiles: [{ user_id: 'stu1', display_name: 'Student Somchai' }],
    profiles: [{ id: 't1', display_name: 'Teacher Alice' }],
    teaching_logs: [],
    pay_periods: [],
  } as unknown as OpsData;

  for (const locale of ['en', 'th'] as const) {
    const t = locale === 'en' ? batchOperationsEn : batchOperationsTh;

    it(`${locale}: renders dialog header, toolbar, table columns, and lock badges`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({
        locale,
        roles: ['admin', 'teacher'],
        session: { user: { id: 't1', email: 'demo.teacher.a@example.test' } },
      } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(BatchOperationsDialog, {
          data: mockData,
          isOpen: true,
          onClose: vi.fn(),
        }),
      );

      expect(html).toContain(t.title.replace('&', '&amp;'));
      expect(html).toContain(t.selectAll);
      expect(html).toContain(t.deselectAll);
      expect(html).toContain(t.actions.confirmBatch);
      expect(html).toContain('Python Basics Weekly');
      expect(html).toContain('Teacher Alice');
      expect(html).toContain(t.status.locked);
      expect(html).toContain(t.status.open);
      expect(html).toContain(t.unlockUnavailable);
      expect(html).not.toContain(t.actions.unlockSession);
      expect(html).toContain(t.persistenceUnavailable);
      expect(html).not.toContain(t.summary.confirmedSessions(1));
    });
  }

  it('renders nothing when isOpen is false', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({
      locale: 'en',
      roles: ['admin'],
      session: { user: { id: 'admin-1' } },
    } as unknown as ReturnType<typeof auth.useAuth>);

    const html = renderToStaticMarkup(
      createElement(BatchOperationsDialog, {
        data: mockData,
        isOpen: false,
        onClose: vi.fn(),
      }),
    );

    expect(html).toBe('');
  });
});
