import type { Row } from '../useOps';
import type { OpsAuditEntry } from './sessionLockModel';

export type DisputeStatus = 'pending' | 'under_review' | 'resolved' | 'rejected';

export type DisputeReasonCategory =
  | 'unpriced_resolution'
  | 'rate_tier_correction'
  | 'camp_multiplier'
  | 'duration_adjustment'
  | 'bonus_deduction';

export interface RateDisputeRecord {
  id: string;
  sessionId: string;
  sessionDate: string;
  className: string;
  teacherId: string;
  teacherName: string;
  originalAmount: number;
  proposedAmount: number;
  deltaAmount: number;
  reason: string;
  category: DisputeReasonCategory;
  status: DisputeStatus;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
}

export interface DisputeSummaryMetrics {
  totalDisputes: number;
  pendingCount: number;
  resolvedCount: number;
  rejectedCount: number;
  totalAdjustmentThb: number; // Sum of deltas for resolved disputes
}

/**
 * Creates a structured rate dispute record.
 */
export function createRateDispute(
  session: Row,
  className: string,
  currentPay: number,
  requestedPay: number,
  reason: string,
  category: DisputeReasonCategory,
  teacher: { id: string; name: string },
  now = new Date().toISOString(),
): RateDisputeRecord {
  const deltaAmount = requestedPay - currentPay;

  return {
    id: `disp-${session.id}-${Date.now()}`,
    sessionId: session.id,
    sessionDate: session.starts_at ? session.starts_at.slice(0, 10) : '',
    className,
    teacherId: teacher.id,
    teacherName: teacher.name,
    originalAmount: currentPay,
    proposedAmount: requestedPay,
    deltaAmount,
    reason: (reason || '').trim(),
    category,
    status: 'pending',
    createdAt: now,
  };
}

/**
 * Resolves or rejects a rate dispute and generates a formal audit entry.
 */
export function resolveRateDispute(
  dispute: RateDisputeRecord,
  action: 'approve' | 'reject' | 'adjust',
  resolvedAmount?: number,
  resolutionNotes = '',
  admin = { id: 'admin', name: 'Administrator' },
  now = new Date().toISOString(),
): { updatedDispute: RateDisputeRecord; auditLog: OpsAuditEntry } {
  let newStatus: DisputeStatus = 'resolved';
  let finalAmount = dispute.proposedAmount;

  if (action === 'reject') {
    newStatus = 'rejected';
    finalAmount = dispute.originalAmount;
  } else if (action === 'adjust' && resolvedAmount !== undefined) {
    newStatus = 'resolved';
    finalAmount = resolvedAmount;
  } else if (action === 'approve') {
    newStatus = 'resolved';
    finalAmount = dispute.proposedAmount;
  }

  const finalDelta = finalAmount - dispute.originalAmount;

  const updatedDispute: RateDisputeRecord = {
    ...dispute,
    proposedAmount: finalAmount,
    deltaAmount: finalDelta,
    status: newStatus,
    resolvedAt: now,
    resolvedBy: admin.name,
    resolutionNotes: resolutionNotes.trim(),
  };

  const auditLog: OpsAuditEntry = {
    id: `audit-disp-${dispute.id}-${Date.now()}`,
    timestamp: now,
    actorId: admin.id,
    actorName: admin.name,
    action: 'rate_dispute_resolved',
    entityType: 'pay_rate',
    entityId: dispute.id,
    reason: resolutionNotes.trim() || `Dispute ${action}ed`,
    details: {
      sessionId: dispute.sessionId,
      teacherId: dispute.teacherId,
      originalAmount: dispute.originalAmount,
      resolvedAmount: finalAmount,
      delta: finalDelta,
      action,
    },
  };

  return { updatedDispute, auditLog };
}

/**
 * Calculates aggregate summary metrics across disputes.
 */
export function calculateDisputeMetrics(
  disputes: readonly RateDisputeRecord[],
): DisputeSummaryMetrics {
  let pendingCount = 0;
  let resolvedCount = 0;
  let rejectedCount = 0;
  let totalAdjustmentThb = 0;

  for (const d of disputes) {
    if (d.status === 'pending' || d.status === 'under_review') {
      pendingCount += 1;
    } else if (d.status === 'resolved') {
      resolvedCount += 1;
      totalAdjustmentThb += d.deltaAmount;
    } else if (d.status === 'rejected') {
      rejectedCount += 1;
    }
  }

  return {
    totalDisputes: disputes.length,
    pendingCount,
    resolvedCount,
    rejectedCount,
    totalAdjustmentThb,
  };
}

/**
 * Escapes CSV values to comply with RFC 4180 and prevent CSV formula injection.
 */
function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  const str = String(value);
  // Formula injection defense: prefix with single quote if starts with =, +, -, @
  const safeStr = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safeStr.replace(/"/g, '""')}"`;
}

/**
 * Exports dispute reconciliation audit records into RFC 4180 compliant CSV.
 */
export function exportDisputeReconciliationCSV(
  disputes: readonly RateDisputeRecord[],
  locale: 'en' | 'th' = 'en',
): string {
  const isTh = locale === 'th';
  const headers = isTh
    ? ['รหัสข้อพิพาท', 'วันที่', 'คลาส', 'ครูผู้สอน', 'ค่าตอบแทนเดิม', 'ค่าตอบแทนใหม่', 'ผลต่าง', 'สถานะ', 'เหตุผล', 'ผู้อนุมัติ']
    : ['Dispute ID', 'Date', 'Class', 'Teacher', 'Original Pay', 'Adjusted Pay', 'Delta THB', 'Status', 'Reason', 'Resolved By'];

  const rows: string[] = [headers.map(escapeCsv).join(',')];

  for (const d of disputes) {
    const row = [
      d.id,
      d.sessionDate,
      d.className,
      d.teacherName,
      d.originalAmount,
      d.proposedAmount,
      d.deltaAmount,
      d.status,
      d.reason,
      d.resolvedBy || '-',
    ];
    rows.push(row.map(escapeCsv).join(','));
  }

  return '﻿' + rows.join('\r\n');
}
