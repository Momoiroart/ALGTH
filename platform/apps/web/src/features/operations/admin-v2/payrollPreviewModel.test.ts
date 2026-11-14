import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import {
  buildItemizedSessionLedger,
  buildMultiModePayrollPreview,
  calculateSalaryRevisionPay,
  detectScheduleMode,
  exportItemizedSessionLedgerCSV,
  exportMultiModePayrollCSV,
  simulateSalaryRevisionPay,
} from './payrollPreviewModel';

describe('payrollPreviewModel', () => {
  describe('detectScheduleMode', () => {
    it('respects explicit schedule_mode metadata if set on class', () => {
      expect(detectScheduleMode({ schedule_mode: 'single' })).toBe('single');
      expect(detectScheduleMode({ schedule_mode: 'intensive' })).toBe('intensive');
      expect(detectScheduleMode({ schedule_mode: 'custom' })).toBe('custom');
    });

    it('identifies single workshop when 0 or 1 session', () => {
      expect(detectScheduleMode({}, [])).toBe('single');
      expect(detectScheduleMode({}, [{ starts_at: '2026-10-15T10:00:00Z' }])).toBe('single');
    });

    it('identifies intensive camp when multiple sessions occur on the same day', () => {
      const sessions = [
        { starts_at: '2026-10-20T09:00:00Z' },
        { starts_at: '2026-10-20T14:00:00Z' }, // same date
        { starts_at: '2026-10-21T09:00:00Z' },
      ];
      expect(detectScheduleMode({}, sessions)).toBe('intensive');
    });

    it('identifies intensive camp when >= 4 sessions span <= 10 days', () => {
      const sessions = [
        { starts_at: '2026-10-01T09:00:00Z' },
        { starts_at: '2026-10-02T09:00:00Z' },
        { starts_at: '2026-10-03T09:00:00Z' },
        { starts_at: '2026-10-04T09:00:00Z' },
        { starts_at: '2026-10-05T09:00:00Z' },
      ];
      expect(detectScheduleMode({}, sessions)).toBe('intensive');
    });

    it('identifies routine repeating class for weekly cadence', () => {
      const sessions = [
        { starts_at: '2026-10-03T09:00:00Z' },
        { starts_at: '2026-10-10T09:00:00Z' },
        { starts_at: '2026-10-17T09:00:00Z' },
        { starts_at: '2026-10-24T09:00:00Z' },
      ];
      expect(detectScheduleMode({}, sessions)).toBe('routine');
    });
  });

  describe('calculateSalaryRevisionPay', () => {
    const payRates = [
      {
        id: 'r1',
        amount: 800,
        per_minutes: 60,
        confirmed_at: '2026-09-01T00:00:00Z',
        valid_from: '2026-09-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
      {
        id: 'r2',
        amount: 900,
        per_minutes: 60,
        confirmed_at: null, // Unconfirmed! Must be ignored
        valid_from: '2026-09-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
      {
        id: 'r3',
        amount: 1000,
        per_minutes: 90,
        confirmed_at: '2026-10-01T00:00:00Z',
        valid_from: '2026-10-01',
        pay_kind: 'regular',
        course_level: 'posn-2',
      },
      {
        id: 'r4',
        amount: 1200,
        per_minutes: 60,
        confirmed_at: '2026-11-01T00:00:00Z',
        valid_from: '2026-11-01', // Future rate relative to Oct
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
    ];

    it('returns null if payRates is empty or undefined', () => {
      expect(calculateSalaryRevisionPay(undefined, {}, 90, '2026-10-15')).toBeNull();
      expect(calculateSalaryRevisionPay([], {}, 90, '2026-10-15')).toBeNull();
    });

    it('calculates pay using matching confirmed rate and duration scaling', () => {
      const session = {
        pay_kind: 'regular',
        course_levels: ['posn-1'],
      };
      // 90 minutes with 800 THB / 60 min -> 90/60 * 800 = 1200 THB
      const result = calculateSalaryRevisionPay(payRates, session, 90, '2026-10-15');
      expect(result).not.toBeNull();
      expect(result?.rateId).toBe('r1');
      expect(result?.amount).toBe(800);
      expect(result?.perMinutes).toBe(60);
      expect(result?.total).toBe(1200);
      expect(result?.confirmed).toBe(true);
    });

    it('ignores unconfirmed rates', () => {
      const session = {
        pay_kind: 'regular',
        course_levels: ['posn-1'],
      };
      // r2 is unconfirmed (confirmed_at null), so r1 should be chosen even though r2 is higher
      const result = calculateSalaryRevisionPay(payRates, session, 60, '2026-09-15');
      expect(result?.rateId).toBe('r1');
      expect(result?.total).toBe(800);
    });

    it('ignores future valid_from dates', () => {
      const session = {
        pay_kind: 'regular',
        course_levels: ['posn-1'],
      };
      // On 2026-10-15, r4 (valid_from 2026-11-01) is not valid yet
      const result = calculateSalaryRevisionPay(payRates, session, 60, '2026-10-15');
      expect(result?.rateId).toBe('r1');
      expect(result?.total).toBe(800);
    });

    it('returns null if no eligible rate matches course level', () => {
      const session = {
        pay_kind: 'regular',
        course_levels: ['posn-unknown'],
      };
      expect(calculateSalaryRevisionPay(payRates, session, 60, '2026-10-15')).toBeNull();
    });
  });

  describe('buildMultiModePayrollPreview and exportMultiModePayrollCSV', () => {
    const mockData = {
      sessions: [
        // Teacher 1: Routine weekly class
        {
          id: 's1',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-05T09:00:00Z',
          ends_at: '2026-10-05T10:30:00Z', // 90 min
          course_levels: ['posn-1'],
          status: 'scheduled',
        },
        {
          id: 's2',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-12T09:00:00Z',
          ends_at: '2026-10-12T10:30:00Z', // 90 min
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Teacher 1: Intensive Camp (2 sessions on same day)
        {
          id: 's3',
          class_id: 'c2',
          teacher_id: 't1',
          starts_at: '2026-10-20T09:00:00Z',
          ends_at: '2026-10-20T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        {
          id: 's4',
          class_id: 'c2',
          teacher_id: 't1',
          starts_at: '2026-10-20T13:00:00Z',
          ends_at: '2026-10-20T14:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Teacher 2: Single workshop with unpriced rate (missing course level)
        {
          id: 's5',
          class_id: 'c3',
          teacher_id: 't2',
          starts_at: '2026-10-15T10:00:00Z',
          ends_at: '2026-10-15T12:00:00Z', // 120 min
          course_levels: [], // missing -> unpriced
          status: 'completed',
        },
        // Teacher 1: Custom flexible scheduled session
        {
          id: 's6',
          class_id: 'c4',
          teacher_id: 't1',
          starts_at: '2026-10-25T14:00:00Z',
          ends_at: '2026-10-25T15:30:00Z', // 90 min
          course_levels: ['posn-1'],
          status: 'completed',
        },
      ],
      classes: [
        { id: 'c1', name: 'Python Basics Weekly', branch: 'central' },
        { id: 'c2', name: 'Autumn Intensive Camp', branch: 'central' },
        { id: 'c3', name: 'AI Workshop', branch: 'central' },
        { id: 'c4', name: 'Private Custom Python', branch: 'central', schedule_mode: 'custom' },
      ],
      profiles: [
        { id: 't1', display_name: 'Teacher Alice' },
        { id: 't2', display_name: 'Teacher Bob' },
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
      ],
      teaching_logs: [],
    };

    it('aggregates multi-mode payroll accurately', () => {
      const preview = buildMultiModePayrollPreview(mockData as unknown as OpsData, '2026-10-01', '2026-10-31');

      expect(preview.teachers.length).toBe(2);

      const alice = preview.teachers.find((t) => t.teacherId === 't1')!;
      expect(alice).toBeDefined();
      expect(alice.teacherName).toBe('Teacher Alice');

      // 90 min at 600/60 = 900 THB per session
      expect(alice.routine.sessionCount).toBe(2);
      expect(alice.routine.totalPay).toBe(1800);
      expect(alice.routine.hours).toBe(3);

      expect(alice.intensive.sessionCount).toBe(2);
      expect(alice.intensive.totalPay).toBe(1800);
      expect(alice.intensive.hours).toBe(3);

      expect(alice.custom.sessionCount).toBe(1);
      expect(alice.custom.totalPay).toBe(900);
      expect(alice.custom.hours).toBe(1.5);

      expect(alice.totalSessions).toBe(5);
      expect(alice.totalPay).toBe(4500);
      expect(alice.totalHours).toBe(7.5);

      const bob = preview.teachers.find((t) => t.teacherId === 't2')!;
      expect(bob).toBeDefined();
      expect(bob.single.sessionCount).toBe(1);
      expect(bob.single.totalPay).toBe(0);
      expect(bob.unpricedCount).toBe(1);

      // School totals
      expect(preview.schoolTotals.totalPay).toBe(4500);
      expect(preview.schoolTotals.totalSessions).toBe(6);
      expect(preview.schoolTotals.unpricedSessions).toBe(1);
      expect(preview.unpricedSessionsList.length).toBe(1);
      expect(preview.unpricedSessionsList[0].teacherName).toBe('Teacher Bob');

      // Check mode breakdown totals
      expect(preview.schoolTotals.byMode.routine.sessions).toBe(2);
      expect(preview.schoolTotals.byMode.routine.pay).toBe(1800);
      expect(preview.schoolTotals.byMode.intensive.sessions).toBe(2);
      expect(preview.schoolTotals.byMode.intensive.pay).toBe(1800);
      expect(preview.schoolTotals.byMode.custom.sessions).toBe(1);
      expect(preview.schoolTotals.byMode.custom.pay).toBe(900);
    });

    it('exports multi-mode payroll to RFC 4180 CSV with mode breakdowns', () => {
      const preview = buildMultiModePayrollPreview(mockData as unknown as OpsData, '2026-10-01', '2026-10-31');
      const csv = exportMultiModePayrollCSV(preview, 'en');

      expect(csv).toContain('Teacher ID,Teacher Name,Routine Sessions');
      expect(csv).toContain('Custom Flexible Sessions');
      expect(csv).toContain('Teacher Alice');
      expect(csv).toContain('Teacher Bob');
      expect(csv).toContain('TOTAL,School Total');
      expect(csv).toContain('4500');
    });
  });

  describe('simulateSalaryRevisionPay', () => {
    const payRates = [
      {
        id: 'rate-posn1',
        amount: 800,
        per_minutes: 60,
        confirmed_at: '2026-09-01T00:00:00Z',
        valid_from: '2026-09-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
      {
        id: 'rate-unconfirmed',
        amount: 1500,
        per_minutes: 60,
        confirmed_at: null,
        valid_from: '2026-09-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
      {
        id: 'rate-future',
        amount: 2000,
        per_minutes: 60,
        confirmed_at: '2026-10-01T00:00:00Z',
        valid_from: '2026-12-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
    ];

    it('simulates single session wage using confirmed rate', () => {
      // 90m duration with 800 THB / 60m rate -> 90/60 * 800 = 1200 THB
      const result = simulateSalaryRevisionPay(payRates, 'posn-1', 90, 1, '2026-10-15');
      expect(result.isConfirmed).toBe(true);
      expect(result.perSessionPay).toBe(1200);
      expect(result.totalPay).toBe(1200);
      expect(result.matchedRate?.id).toBe('rate-posn1');
      expect(result.formula).toContain('1 session × (90m / 60m) × ฿800 = ฿1,200');
    });

    it('simulates multi-session camp wage scaling accurately', () => {
      // 5 sessions of 180 min camp with 800 THB / 60m rate -> 180/60 * 800 = 2400 per session * 5 = 12,000 THB
      const result = simulateSalaryRevisionPay(payRates, 'posn-1', 180, 5, '2026-10-15');
      expect(result.isConfirmed).toBe(true);
      expect(result.perSessionPay).toBe(2400);
      expect(result.totalPay).toBe(12000);
      expect(result.formula).toContain('5 sessions × (180m / 60m) × ฿800 = ฿12,000');
    });

    it('fails closed when rate rule is unconfirmed or level nonexistent', () => {
      const result = simulateSalaryRevisionPay(payRates, 'non-existent-level', 90, 1, '2026-10-15');
      expect(result.isConfirmed).toBe(false);
      expect(result.perSessionPay).toBe(0);
      expect(result.totalPay).toBe(0);
      expect(result.matchedRate).toBeNull();
      expect(result.formula).toContain('No confirmed rate rule for level "non-existent-level"');
    });

    it('ignores future valid_from rate rules', () => {
      // On 2026-10-15, rate-future (valid_from 2026-12-01) is not valid, rate-posn1 is picked
      const result = simulateSalaryRevisionPay(payRates, 'posn-1', 60, 1, '2026-10-15');
      expect(result.totalPay).toBe(800);
      expect(result.matchedRate?.id).toBe('rate-posn1');
    });
  });

  describe('buildItemizedSessionLedger and exportItemizedSessionLedgerCSV', () => {
    const mockData = {
      sessions: [
        {
          id: 's1',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-05T09:00:00Z',
          ends_at: '2026-10-05T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        {
          id: 's2',
          class_id: 'c2',
          teacher_id: 't2',
          starts_at: '2026-10-15T10:00:00Z',
          ends_at: '2026-10-15T12:00:00Z',
          course_levels: [], // Unpriced
          status: 'completed',
        },
      ],
      classes: [
        { id: 'c1', name: 'Python Basics Weekly', branch: 'central', schedule_mode: 'routine' },
        { id: 'c2', name: 'AI Workshop', branch: 'central', schedule_mode: 'single' },
      ],
      profiles: [
        { id: 't1', display_name: 'Teacher Alice' },
        { id: 't2', display_name: 'Teacher Bob' },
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
      ],
      teaching_logs: [
        // s1 has an approved teaching log
        {
          id: 'log1',
          session_id: 's1',
          status: 'approved',
          payable: true,
          pay_amount: 900,
        },
      ],
    };

    it('builds itemized session ledger with verified, confirmed, and unpriced rows', () => {
      const ledger = buildItemizedSessionLedger(mockData as unknown as OpsData, '2026-10-01', '2026-10-31');

      expect(ledger.sessions.length).toBe(2);
      expect(ledger.totalSessions).toBe(2);
      expect(ledger.activeTeachersCount).toBe(2);
      expect(ledger.unpricedSessionsCount).toBe(1);

      // s1 has approved log -> verified
      const s1Row = ledger.sessions.find((s) => s.sessionId === 's1')!;
      expect(s1Row.status).toBe('verified');
      expect(s1Row.payAmount).toBe(900);
      expect(s1Row.teacherName).toBe('Teacher Alice');
      expect(s1Row.mode).toBe('routine');

      // s2 has no rate -> unpriced
      const s2Row = ledger.sessions.find((s) => s.sessionId === 's2')!;
      expect(s2Row.status).toBe('unpriced');
      expect(s2Row.payAmount).toBe(0);
      expect(s2Row.isUnpriced).toBe(true);
      expect(s2Row.rateText).toBe('No Rate');

      expect(ledger.taughtAndVerifiedPay).toBe(900);
      expect(ledger.totalEstimatedPay).toBe(900);
    });

    it('filters ledger by schedule mode and teacher', () => {
      const routineLedger = buildItemizedSessionLedger(
        mockData as unknown as OpsData,
        '2026-10-01',
        '2026-10-31',
        '',
        '',
        'routine',
      );
      expect(routineLedger.sessions.length).toBe(1);
      expect(routineLedger.sessions[0].sessionId).toBe('s1');

      const bobLedger = buildItemizedSessionLedger(
        mockData as unknown as OpsData,
        '2026-10-01',
        '2026-10-31',
        't2',
      );
      expect(bobLedger.sessions.length).toBe(1);
      expect(bobLedger.sessions[0].teacherName).toBe('Teacher Bob');
    });

    it('exports itemized session ledger to RFC 4180 CSV in English and Thai', () => {
      const ledger = buildItemizedSessionLedger(mockData as unknown as OpsData, '2026-10-01', '2026-10-31');

      const csvEn = exportItemizedSessionLedgerCSV(ledger, 'en');
      expect(csvEn).toContain('Date,Teacher,Class Name,Branch,Schedule Mode,Course & Level');
      expect(csvEn).toContain('Teacher Alice');
      expect(csvEn).toContain('Teacher Bob');
      expect(csvEn).toContain('TOTAL,2 Teachers,2 Sessions');

      const csvTh = exportItemizedSessionLedgerCSV(ledger, 'th');
      expect(csvTh).toContain('วันที่,ครูผู้สอน,คลาสเรียน,สาขา,รูปแบบตาราง,คอร์สและระดับ');
      expect(csvTh).toContain('Teacher Alice');
      expect(csvTh).toContain('TOTAL,2 Teachers,2 Sessions');
    });
  });
});
