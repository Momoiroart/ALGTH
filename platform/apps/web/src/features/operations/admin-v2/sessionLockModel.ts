import type { Row } from '../useOps';

export type LockReason = 'log_approved' | 'period_locked' | 'manually_locked' | 'none';

export interface SessionLockStatus {
  isLocked: boolean;
  reason: LockReason;
  lockedAt?: string;
  lockedBy?: string;
  canTeacherEdit: boolean;
  canAdminEdit: boolean;
  canAdminUnlock: boolean;
  summaryMessageEn: string;
  summaryMessageTh: string;
}

export interface OpsAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action:
    | 'session_lock'
    | 'session_unlock'
    | 'attendance_batch_confirm'
    | 'session_reschedule'
    | 'rate_dispute_resolved';
  entityType: 'session' | 'teaching_log' | 'payout' | 'pay_rate';
  entityId: string;
  reason: string;
  details: Record<string, unknown>;
}

export interface ActorInfo {
  id: string;
  name: string;
  role: 'admin' | 'teacher' | 'owner' | string;
}

/**
 * Evaluates whether a session is locked from editing based on:
 * 1. Pay period closure (periodLocked)
 * 2. Explicit manual lock (is_locked / locked_at)
 * 3. Approved teaching log / grading finalized
 */
export function evaluateSessionLock(
  session: Row,
  teachingLog?: Row,
  periodLocked = false,
): SessionLockStatus {
  if (periodLocked) {
    return {
      isLocked: true,
      reason: 'period_locked',
      lockedAt: session.starts_at,
      lockedBy: 'system',
      canTeacherEdit: false,
      canAdminEdit: false, // Period locks require period unlocking
      canAdminUnlock: false,
      summaryMessageEn: 'Pay period is finalized and locked.',
      summaryMessageTh: 'รอบการจ่ายเงินถูกปิดและล็อกเรียบร้อยแล้ว',
    };
  }

  if (session.locked_at || session.is_locked) {
    return {
      isLocked: true,
      reason: 'manually_locked',
      lockedAt: typeof session.locked_at === 'string' ? session.locked_at : undefined,
      lockedBy: typeof session.locked_by === 'string' ? session.locked_by : 'admin',
      canTeacherEdit: false,
      canAdminEdit: true,
      canAdminUnlock: true,
      summaryMessageEn: 'Session was locked by administrator.',
      summaryMessageTh: 'คาบเรียนถูกล็อกโดยผู้ดูแลระบบ',
    };
  }

  if (teachingLog && (teachingLog.approved_at || teachingLog.status === 'approved')) {
    return {
      isLocked: true,
      reason: 'log_approved',
      lockedAt: typeof teachingLog.approved_at === 'string' ? teachingLog.approved_at : undefined,
      lockedBy: typeof teachingLog.approved_by === 'string' ? teachingLog.approved_by : 'admin',
      canTeacherEdit: false,
      canAdminEdit: true,
      canAdminUnlock: true,
      summaryMessageEn: 'Teaching log and grading have been approved.',
      summaryMessageTh: 'บันทึกการสอนและคะแนนได้รับการอนุมัติแล้ว',
    };
  }

  return {
    isLocked: false,
    reason: 'none',
    canTeacherEdit: true,
    canAdminEdit: true,
    canAdminUnlock: false,
    summaryMessageEn: 'Session is open for editing.',
    summaryMessageTh: 'คาบเรียนเปิดให้บันทึกและแก้ไข',
  };
}

/**
 * Validates and creates an unlock operation with mandatory audit reason.
 * Only administrators can unlock locked sessions.
 */
export function requestSessionUnlock(
  session: Row,
  actor: ActorInfo,
  reason: string,
  now = new Date().toISOString(),
): { success: true; unlockedSession: Row; auditLog: OpsAuditEntry } | { success: false; error: string } {
  if (actor.role !== 'admin' && actor.role !== 'owner') {
    return { success: false, error: 'Only administrators can unlock sessions.' };
  }

  const trimmedReason = (reason || '').trim();
  if (trimmedReason.length < 5) {
    return { success: false, error: 'A clear unlock reason (at least 5 characters) is required.' };
  }

  const unlockedSession: Row = {
    ...session,
    is_locked: false,
    locked_at: null,
    locked_by: null,
    unlocked_at: now,
    unlocked_by: actor.id,
    unlock_reason: trimmedReason,
  };

  const auditLog: OpsAuditEntry = {
    id: `audit-unlock-${session.id}-${Date.now()}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    action: 'session_unlock',
    entityType: 'session',
    entityId: session.id,
    reason: trimmedReason,
    details: {
      previousLockedAt: session.locked_at,
      previousLockedBy: session.locked_by,
    },
  };

  return { success: true, unlockedSession, auditLog };
}

/**
 * Validates and creates a lock operation.
 */
export function requestSessionLock(
  session: Row,
  actor: ActorInfo,
  reason = 'Administrative lock after grading',
  now = new Date().toISOString(),
): { success: true; lockedSession: Row; auditLog: OpsAuditEntry } | { success: false; error: string } {
  if (actor.role !== 'admin' && actor.role !== 'owner') {
    return { success: false, error: 'Only administrators can lock sessions.' };
  }

  const trimmedReason = (reason || '').trim();

  const lockedSession: Row = {
    ...session,
    is_locked: true,
    locked_at: now,
    locked_by: actor.id,
    lock_reason: trimmedReason,
  };

  const auditLog: OpsAuditEntry = {
    id: `audit-lock-${session.id}-${Date.now()}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    action: 'session_lock',
    entityType: 'session',
    entityId: session.id,
    reason: trimmedReason,
    details: {
      sessionDate: session.starts_at,
      classId: session.class_id,
    },
  };

  return { success: true, lockedSession, auditLog };
}
