import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import { OperationsAutomationPanel } from './OperationsAutomationPanel';
import { operationsAutomationEn, operationsAutomationTh } from './operations-automation.i18n';

describe('OperationsAutomationPanel component', () => {
  const mockData: OpsData = {
    classes: [
      { id: 'c-1', name: 'HKICO Level 1 Foundation', branch: 'Central' },
      { id: 'c-2', name: 'POSN Python Intensive', branch: 'Samyan' },
    ],
    sessions: [
      {
        id: 's-1',
        class_id: 'c-1',
        teacher_id: 't-1',
        starts_at: '2026-10-10T09:00:00Z',
        ends_at: '2026-10-10T10:30:00Z',
        status: 'scheduled',
      },
      {
        id: 's-2',
        class_id: 'c-2',
        teacher_id: 't-1',
        starts_at: '2026-10-15T09:00:00Z',
        ends_at: '2026-10-15T10:30:00Z',
        status: 'scheduled',
        is_locked: true,
      },
    ],
    class_members: [
      { class_id: 'c-1', student_id: 'stu-1', joined_at: '2026-10-01T00:00:00Z' },
      { class_id: 'c-1', student_id: 'stu-2', joined_at: '2026-10-01T00:00:00Z' },
      { class_id: 'c-2', student_id: 'stu-3', joined_at: '2026-10-01T00:00:00Z' },
    ],
    student_profiles: [
      { user_id: 'stu-1', display_name: 'Student Somchai' },
      { user_id: 'stu-2', display_name: 'Student Mana' },
      { user_id: 'stu-3', display_name: 'Student Ploy' },
    ],
    profiles: [{ id: 't-1', display_name: 'Teacher Alice' }],
    teaching_logs: [],
    pay_periods: [],
    rooms: [
      { id: 'room-1', name: 'Samyan Lab 2', branch: 'Samyan' },
      { id: 'room-4', name: 'Samyan Room 4', branch: 'Samyan' },
    ],
    audit_log: [],
  } as unknown as OpsData;

  for (const locale of ['en', 'th'] as const) {
    const t = locale === 'en' ? operationsAutomationEn : operationsAutomationTh;

    it(`${locale}: renders section header, 2-column feature cards, collision alert, audit trail, and session table`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({
        locale,
        roles: ['admin', 'teacher'],
        session: { user: { id: 't-1', email: 'demo.admin.a@example.test' } },
      } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(OperationsAutomationPanel, {
          data: mockData,
        }),
      );

      // Section header
      expect(html).toContain(t.sectionHeading.replace('&', '&amp;'));
      expect(html).toContain(t.sectionTag);

      // Card 1: Batch attendance & 1-click confirmation
      expect(html).toContain(t.batchAttendanceCard.title.replace('&', '&amp;'));
      expect(html).toContain(t.batchAttendanceCard.subtitle);
      expect(html).toContain(t.batchAttendanceCard.confirmAllBtn);

      // Collision resolution alert card
      expect(html).toContain(t.collisionCard.alertHeading);
      expect(html).toContain(locale === 'th' ? 'ทับซ้อนกับวิชา' : 'overlaps with Class');

      // Card 2: Operations Audit Trail
      expect(html).toContain(t.auditCard.title.replace('&', '&amp;'));
      expect(html).toContain(t.auditCard.subtitle.replace('&', '&amp;'));
      expect(html).toContain(locale === 'th' ? 'ล็อกเซสชันการสอน' : 'Locked Teaching Session');

      // Table columns and class rows
      expect(html).toContain(t.table.select);
      expect(html).toContain(t.table.date.replace('&', '&amp;'));
      expect(html).toContain(t.table.class);
      expect(html).toContain('HKICO Level 1 Foundation');
      expect(html).toContain('Teacher Alice');

      // Lock status badge and unlock button for admin
      expect(html).toContain(t.sessionLock.lockedBadge);
      expect(html).toContain(t.sessionLock.unlockBtn);
    });
  }
});
