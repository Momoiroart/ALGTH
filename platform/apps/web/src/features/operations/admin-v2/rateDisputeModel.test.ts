import { describe, expect, it } from 'vitest';
import {
  calculateDisputeMetrics,
  createRateDispute,
  exportDisputeReconciliationCSV,
  resolveRateDispute,
  type RateDisputeRecord,
} from './rateDisputeModel';

describe('rateDisputeModel', () => {
  const teacher = { id: 't1', name: 'Teacher Alice' };
  const admin = { id: 'admin-1', name: 'Admin Somchai' };
  const session = { id: 's1', starts_at: '2026-10-15T09:00:00Z' };

  it('creates rate dispute record with delta calculation', () => {
    const dispute = createRateDispute(
      session,
      'Python Olympiad',
      600, // original rate
      900, // requested rate
      'Course level was posn-2 instead of basic',
      'rate_tier_correction',
      teacher,
    );

    expect(dispute.sessionId).toBe('s1');
    expect(dispute.sessionDate).toBe('2026-10-15');
    expect(dispute.originalAmount).toBe(600);
    expect(dispute.proposedAmount).toBe(900);
    expect(dispute.deltaAmount).toBe(300);
    expect(dispute.status).toBe('pending');
    expect(dispute.category).toBe('rate_tier_correction');
  });

  it('resolves dispute with approval and generates audit entry', () => {
    const dispute = createRateDispute(
      session,
      'Python Olympiad',
      600,
      900,
      'Course level was posn-2',
      'rate_tier_correction',
      teacher,
    );

    const { updatedDispute, auditLog } = resolveRateDispute(
      dispute,
      'approve',
      undefined,
      'Confirmed syllabus records',
      admin,
    );

    expect(updatedDispute.status).toBe('resolved');
    expect(updatedDispute.proposedAmount).toBe(900);
    expect(updatedDispute.deltaAmount).toBe(300);
    expect(updatedDispute.resolvedBy).toBe('Admin Somchai');
    expect(auditLog.action).toBe('rate_dispute_resolved');
    expect(auditLog.details.delta).toBe(300);
  });

  it('rejects dispute and resets delta to zero', () => {
    const dispute = createRateDispute(
      session,
      'Python Olympiad',
      600,
      900,
      'Unsubstantiated claim',
      'rate_tier_correction',
      teacher,
    );

    const { updatedDispute, auditLog } = resolveRateDispute(
      dispute,
      'reject',
      undefined,
      'Curriculum was verified as standard',
      admin,
    );

    expect(updatedDispute.status).toBe('rejected');
    expect(updatedDispute.proposedAmount).toBe(600);
    expect(updatedDispute.deltaAmount).toBe(0);
    expect(auditLog.details.resolvedAmount).toBe(600);
    expect(auditLog.details.delta).toBe(0);
  });

  it('calculates dispute metrics correctly', () => {
    const disputes: RateDisputeRecord[] = [
      {
        id: 'd1',
        sessionId: 's1',
        sessionDate: '2026-10-01',
        className: 'C1',
        teacherId: 't1',
        teacherName: 'T1',
        originalAmount: 500,
        proposedAmount: 800,
        deltaAmount: 300,
        reason: 'r1',
        category: 'rate_tier_correction',
        status: 'resolved',
        createdAt: '2026-10-02',
      },
      {
        id: 'd2',
        sessionId: 's2',
        sessionDate: '2026-10-02',
        className: 'C2',
        teacherId: 't1',
        teacherName: 'T1',
        originalAmount: 400,
        proposedAmount: 600,
        deltaAmount: 200,
        reason: 'r2',
        category: 'unpriced_resolution',
        status: 'pending',
        createdAt: '2026-10-03',
      },
      {
        id: 'd3',
        sessionId: 's3',
        sessionDate: '2026-10-03',
        className: 'C3',
        teacherId: 't2',
        teacherName: 'T2',
        originalAmount: 700,
        proposedAmount: 700,
        deltaAmount: 0,
        reason: 'r3',
        category: 'duration_adjustment',
        status: 'rejected',
        createdAt: '2026-10-04',
      },
    ];

    const metrics = calculateDisputeMetrics(disputes);
    expect(metrics.totalDisputes).toBe(3);
    expect(metrics.resolvedCount).toBe(1);
    expect(metrics.pendingCount).toBe(1);
    expect(metrics.rejectedCount).toBe(1);
    expect(metrics.totalAdjustmentThb).toBe(300);
  });

  it('exports RFC 4180 CSV with formula injection defense', () => {
    const disputes: RateDisputeRecord[] = [
      {
        id: 'd1',
        sessionId: 's1',
        sessionDate: '2026-10-01',
        className: '=SUM(1,2)', // Attempted CSV formula injection!
        teacherId: 't1',
        teacherName: 'Teacher Alice',
        originalAmount: 500,
        proposedAmount: 800,
        deltaAmount: 300,
        reason: 'Reason',
        category: 'rate_tier_correction',
        status: 'resolved',
        createdAt: '2026-10-02',
      },
    ];

    const csv = exportDisputeReconciliationCSV(disputes, 'en');
    expect(csv).toContain('"Dispute ID","Date","Class","Teacher"');
    expect(csv).toContain("'=SUM(1,2)"); // Single quote escaped!
  });
});
