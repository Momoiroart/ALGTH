import { describe, expect, it } from 'vitest';
import {
  evaluateSessionLock,
  requestSessionLock,
  requestSessionUnlock,
  type ActorInfo,
} from './sessionLockModel';

describe('sessionLockModel', () => {
  const adminActor: ActorInfo = { id: 'admin-1', name: 'Admin Jane', role: 'admin' };
  const teacherActor: ActorInfo = { id: 'teacher-1', name: 'Teacher Bob', role: 'teacher' };

  describe('evaluateSessionLock', () => {
    it('returns open status when neither period, manual lock, nor approved log exists', () => {
      const session = { id: 's1', starts_at: '2026-10-15T09:00:00Z' };
      const status = evaluateSessionLock(session);

      expect(status.isLocked).toBe(false);
      expect(status.reason).toBe('none');
      expect(status.canTeacherEdit).toBe(true);
      expect(status.canAdminEdit).toBe(true);
    });

    it('returns period_locked when period is locked', () => {
      const session = { id: 's1', starts_at: '2026-10-15T09:00:00Z' };
      const status = evaluateSessionLock(session, undefined, true);

      expect(status.isLocked).toBe(true);
      expect(status.reason).toBe('period_locked');
      expect(status.canTeacherEdit).toBe(false);
      expect(status.canAdminUnlock).toBe(false);
    });

    it('returns manually_locked when is_locked or locked_at is set', () => {
      const session = {
        id: 's1',
        is_locked: true,
        locked_at: '2026-10-16T10:00:00Z',
        locked_by: 'admin-1',
      };
      const status = evaluateSessionLock(session);

      expect(status.isLocked).toBe(true);
      expect(status.reason).toBe('manually_locked');
      expect(status.canTeacherEdit).toBe(false);
      expect(status.canAdminUnlock).toBe(true);
    });

    it('returns log_approved when teaching log is approved', () => {
      const session = { id: 's1' };
      const log = { id: 'log-1', status: 'approved', approved_at: '2026-10-16T12:00:00Z' };
      const status = evaluateSessionLock(session, log);

      expect(status.isLocked).toBe(true);
      expect(status.reason).toBe('log_approved');
      expect(status.canTeacherEdit).toBe(false);
      expect(status.canAdminUnlock).toBe(true);
    });
  });

  describe('requestSessionLock and requestSessionUnlock', () => {
    it('allows admin to lock a session and records audit entry', () => {
      const session = { id: 's1', starts_at: '2026-10-15T09:00:00Z', class_id: 'c1' };
      const result = requestSessionLock(session, adminActor, 'Locking post-grading');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.lockedSession.is_locked).toBe(true);
        expect(result.auditLog.action).toBe('session_lock');
        expect(result.auditLog.actorId).toBe('admin-1');
        expect(result.auditLog.reason).toBe('Locking post-grading');
      }
    });

    it('rejects locking by non-admin', () => {
      const session = { id: 's1' };
      const result = requestSessionLock(session, teacherActor);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('Only administrators');
      }
    });

    it('allows admin to unlock session with valid reason', () => {
      const lockedSession = {
        id: 's1',
        is_locked: true,
        locked_at: '2026-10-16T10:00:00Z',
        locked_by: 'admin-1',
      };
      const result = requestSessionUnlock(
        lockedSession,
        adminActor,
        'Parent requested attendance review with medical slip',
      );

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.unlockedSession.is_locked).toBe(false);
        expect(result.unlockedSession.unlock_reason).toContain('medical slip');
        expect(result.auditLog.action).toBe('session_unlock');
      }
    });

    it('rejects unlocking if reason is too short or empty', () => {
      const lockedSession = { id: 's1', is_locked: true };
      const result = requestSessionUnlock(lockedSession, adminActor, 'abc');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('at least 5 characters');
      }
    });
  });
});
