import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import {
  aggregateBranchAnalytics,
  exportBranchAnalyticsCSV,
  normalizeBranchName,
} from './branchAnalyticsModel';

describe('branchAnalyticsModel', () => {
  it('normalizes branch names cleanly', () => {
    expect(normalizeBranchName('central')).toBe('Central');
    expect(normalizeBranchName('PINKLAO')).toBe('Pinklao');
    expect(normalizeBranchName('')).toBe('Unassigned');
    expect(normalizeBranchName(null)).toBe('Unassigned');
  });

  describe('aggregateBranchAnalytics', () => {
    const mockData: OpsData = {
      classes: [
        { id: 'c1', name: 'Python Basics', branch: 'Central' },
        { id: 'c2', name: 'Robotics Junior', branch: 'Pinklao' },
      ],
      sessions: [
        // Central branch session: 90 mins (1.5h) at 600/60 = 900 THB
        {
          id: 's1',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-10T09:00:00Z',
          ends_at: '2026-10-10T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Pinklao branch session: 120 mins (2h) at 800/60 = 1600 THB
        {
          id: 's2',
          class_id: 'c2',
          teacher_id: 't2',
          starts_at: '2026-10-15T13:00:00Z',
          ends_at: '2026-10-15T15:00:00Z',
          course_levels: ['posn-2'],
          status: 'completed',
        },
        // Cancelled session -> omitted
        {
          id: 's3',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-12T09:00:00Z',
          ends_at: '2026-10-12T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'cancelled',
        },
      ],
      pay_rates: [
        {
          id: 'r1',
          amount: 600,
          per_minutes: 60,
          confirmed_at: '2026-09-01T00:00:00Z',
          valid_from: '2026-09-01',
          pay_kind: 'regular',
          course_level: 'posn-1',
        },
        {
          id: 'r2',
          amount: 800,
          per_minutes: 60,
          confirmed_at: '2026-09-01T00:00:00Z',
          valid_from: '2026-09-01',
          pay_kind: 'regular',
          course_level: 'posn-2',
        },
      ],
      class_members: [
        { class_id: 'c1', student_id: 'stu-1' },
        { class_id: 'c1', student_id: 'stu-2' },
        { class_id: 'c2', student_id: 'stu-3' },
      ],
      profiles: [
        { id: 't1', display_name: 'Teacher Alice' },
        { id: 't2', display_name: 'Teacher Bob' },
      ],
    } as unknown as OpsData;

    it('aggregates branch performance, teaching hours, and payroll correctly', () => {
      const analytics = aggregateBranchAnalytics(mockData, '2026-10-01', '2026-10-31');

      expect(analytics.branches.length).toBe(2);

      const pinklao = analytics.branches.find((b) => b.branchName === 'Pinklao')!;
      expect(pinklao).toBeDefined();
      expect(pinklao.totalSessions).toBe(1);
      expect(pinklao.totalHours).toBe(2);
      expect(pinklao.totalPayrollThb).toBe(1600);
      expect(pinklao.activeTeacherCount).toBe(1);
      expect(pinklao.enrolledStudentCount).toBe(1);
      expect(pinklao.averageHourlyRateThb).toBe(800);

      const central = analytics.branches.find((b) => b.branchName === 'Central')!;
      expect(central).toBeDefined();
      expect(central.totalSessions).toBe(1);
      expect(central.totalHours).toBe(1.5);
      expect(central.totalPayrollThb).toBe(900);
      expect(central.activeTeacherCount).toBe(1);
      expect(central.enrolledStudentCount).toBe(2);
      expect(central.averageHourlyRateThb).toBe(600);

      // School totals
      expect(analytics.schoolTotals.totalSessions).toBe(2);
      expect(analytics.schoolTotals.totalHours).toBe(3.5);
      expect(analytics.schoolTotals.totalPayrollThb).toBe(2500);
      expect(analytics.schoolTotals.topBranchByPayroll).toBe('Pinklao');
      expect(analytics.schoolTotals.topBranchByHours).toBe('Pinklao');
    });

    it('exports branch analytics into RFC 4180 CSV with totals', () => {
      const analytics = aggregateBranchAnalytics(mockData, '2026-10-01', '2026-10-31');
      const csv = exportBranchAnalyticsCSV(analytics, 'en');

      expect(csv).toContain('"Branch","Total Sessions","Total Hours","Total Payroll THB"');
      expect(csv).toContain('Pinklao');
      expect(csv).toContain('Central');
      expect(csv).toContain('"School Total","2","3.5","2500"');
    });
  });
});
