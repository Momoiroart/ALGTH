import { describe, expect, it } from 'vitest';
import type { OpsData, Row } from '../useOps';
import type { UnsubmittedSessionInfo } from './batchAttendanceModel';
import {
  calculateSelectedPupilsCount,
  detectScheduleCollisions,
  buildOperationsAuditTrail,
  evaluateSessionLockState,
  validateUnlockReason,
} from './operationsAutomationModel';

describe('operationsAutomationModel', () => {
  describe('calculateSelectedPupilsCount', () => {
    const mockSessions: UnsubmittedSessionInfo[] = [
      {
        sessionId: 's1',
        classId: 'c1',
        className: 'HKICO Level 1',
        startsAt: '2026-11-12T10:00:00Z',
        endsAt: '2026-11-12T11:30:00Z',
        branch: 'Samyan',
        teacherId: 't1',
        teacherName: 'Teacher Alice',
        scheduleMode: 'routine',
        enrolledStudents: [
          { id: 'st1', displayName: 'Student 1', joinedAt: '2026-11-01', status: 'present', comment: '' },
          { id: 'st2', displayName: 'Student 2', joinedAt: '2026-11-01', status: 'present', comment: '' },
          { id: 'st3', displayName: 'Student 3', joinedAt: '2026-11-01', status: 'present', comment: '' },
        ],
        isLocked: false,
        hasDraftLog: false,
      },
      {
        sessionId: 's2',
        classId: 'c2',
        className: 'HKICO Level 2',
        startsAt: '2026-11-12T13:00:00Z',
        endsAt: '2026-11-12T14:30:00Z',
        branch: 'Samyan',
        teacherId: 't1',
        teacherName: 'Teacher Alice',
        scheduleMode: 'routine',
        enrolledStudents: [
          { id: 'st4', displayName: 'Student 4', joinedAt: '2026-11-01', status: 'present', comment: '' },
          { id: 'st5', displayName: 'Student 5', joinedAt: '2026-11-01', status: 'present', comment: '' },
        ],
        isLocked: false,
        hasDraftLog: false,
      },
      {
        sessionId: 's3',
        classId: 'c3',
        className: 'POSN Python',
        startsAt: '2026-11-12T15:00:00Z',
        endsAt: '2026-11-12T16:30:00Z',
        branch: 'Central',
        teacherId: 't2',
        teacherName: 'Teacher Bob',
        scheduleMode: 'single',
        enrolledStudents: [],
        isLocked: true,
        hasDraftLog: true,
      },
    ];

    it('calculates periods and pupils count for selected sessions', () => {
      const res = calculateSelectedPupilsCount(mockSessions, ['s1', 's2']);
      expect(res.periodsCount).toBe(2);
      expect(res.pupilsCount).toBe(5);
    });

    it('returns zero counts when no sessions are selected', () => {
      const res = calculateSelectedPupilsCount(mockSessions, []);
      expect(res.periodsCount).toBe(0);
      expect(res.pupilsCount).toBe(0);
    });

    it('handles empty enrolled students gracefully', () => {
      const res = calculateSelectedPupilsCount(mockSessions, ['s3']);
      expect(res.periodsCount).toBe(1);
      expect(res.pupilsCount).toBe(0);
    });
  });

  describe('detectScheduleCollisions', () => {
    const rooms: Row[] = [
      { id: 'room-lab-2', name: 'Samyan Lab 2', branch: 'Samyan', allow_shared: false },
      { id: 'room-4', name: 'Samyan Room 4', branch: 'Samyan', allow_shared: false },
      { id: 'room-central-1', name: 'Central Room 1', branch: 'Central', allow_shared: false },
    ];

    const classes: Row[] = [
      { id: 'c-posn-a', name: 'POSN-Py-A', branch: 'Samyan' },
      { id: 'c-posn-b', name: 'POSN-Py-B', branch: 'Samyan' },
      { id: 'c-scratch', name: 'Scratch Central', branch: 'Central' },
    ];

    const profiles: Row[] = [
      { id: 't-alice', display_name: 'Teacher Alice' },
      { id: 't-bob', display_name: 'Teacher Bob' },
    ];

    it('detects room double-booking collision and suggests alternative free room in same branch', () => {
      const sessions: Row[] = [
        {
          id: 's-101',
          class_id: 'c-posn-a',
          room_id: 'room-lab-2',
          teacher_id: 't-alice',
          starts_at: '2026-11-14T16:30:00Z',
          ends_at: '2026-11-14T18:00:00Z',
          status: 'scheduled',
        },
        {
          id: 's-102',
          class_id: 'c-posn-b',
          room_id: 'room-lab-2', // Colliding room
          teacher_id: 't-bob',
          starts_at: '2026-11-14T17:00:00Z', // Overlapping interval
          ends_at: '2026-11-14T18:30:00Z',
          status: 'scheduled',
        },
      ];

      const collisions = detectScheduleCollisions(sessions, rooms, classes, profiles);
      expect(collisions.length).toBe(1);

      const col = collisions[0];
      expect(col.type).toBe('room');
      expect(col.resolved).toBe(true);
      expect(col.suggestedRoomId).toBe('room-4');
      expect(col.suggestedRoomName).toBe('Samyan Room 4');
      expect(col.resolutionSummaryEn).toContain("Room 'Samyan Lab 2' overlaps with Class POSN-Py-B");
      expect(col.resolutionSummaryEn).toContain('Resolved: Moved to Samyan Room 4.');
      expect(col.resolutionSummaryTh).toContain("ห้อง 'Samyan Lab 2' ทับซ้อนกับวิชา POSN-Py-B");
    });

    it('detects teacher double-booking clash across different classes at overlapping times', () => {
      const sessions: Row[] = [
        {
          id: 's-201',
          class_id: 'c-posn-a',
          room_id: 'room-lab-2',
          teacher_id: 't-alice',
          starts_at: '2026-11-14T10:00:00Z',
          ends_at: '2026-11-14T11:30:00Z',
          status: 'scheduled',
        },
        {
          id: 's-202',
          class_id: 'c-scratch',
          room_id: 'room-central-1',
          teacher_id: 't-alice', // Same teacher in different class
          starts_at: '2026-11-14T10:30:00Z',
          ends_at: '2026-11-14T12:00:00Z',
          status: 'scheduled',
        },
      ];

      const collisions = detectScheduleCollisions(sessions, rooms, classes, profiles);
      expect(collisions.length).toBe(1);

      const col = collisions[0];
      expect(col.type).toBe('teacher');
      expect(col.resolved).toBe(false);
      expect(col.resolutionSummaryEn).toContain('Teacher Teacher Alice double-booked across POSN-Py-A and Scratch Central');
      expect(col.resolutionSummaryTh).toContain('ครู Teacher Alice มีตารางสอนชนกัน');
    });

    it('ignores cancelled sessions and non-overlapping sessions', () => {
      const sessions: Row[] = [
        {
          id: 's-301',
          class_id: 'c-posn-a',
          room_id: 'room-lab-2',
          teacher_id: 't-alice',
          starts_at: '2026-11-14T10:00:00Z',
          ends_at: '2026-11-14T11:30:00Z',
          status: 'cancelled', // Cancelled
        },
        {
          id: 's-302',
          class_id: 'c-posn-b',
          room_id: 'room-lab-2',
          teacher_id: 't-bob',
          starts_at: '2026-11-14T10:30:00Z',
          ends_at: '2026-11-14T12:00:00Z',
          status: 'scheduled',
        },
        {
          id: 's-303',
          class_id: 'c-scratch',
          room_id: 'room-lab-2',
          teacher_id: 't-bob',
          starts_at: '2026-11-14T13:00:00Z', // Distinct time
          ends_at: '2026-11-14T14:30:00Z',
          status: 'scheduled',
        },
      ];

      const collisions = detectScheduleCollisions(sessions, rooms, classes, profiles);
      expect(collisions.length).toBe(0);
    });
  });

  describe('buildOperationsAuditTrail', () => {
    it('parses audit entries from OpsData audit_log', () => {
      const mockData = {
        audit_log: [
          {
            id: 'log-1',
            actor_name: 'Admin Demo',
            role: 'admin',
            action: 'locked_session',
            description_en: 'Locked Teaching Session #1042',
            description_th: 'ล็อกเซสชันการสอน #1042',
            created_at: '2026-11-12T02:35:10Z',
          },
          {
            id: 'log-2',
            actor_name: 'Teacher Alice',
            role: 'teacher',
            action: 'graded_pupils',
            description_en: 'Batch graded 8 pupils in HKICO-02',
            description_th: 'ให้คะแนนกลุ่มนักเรียน 8 คนใน HKICO-02',
            created_at: '2026-11-12T02:31:45Z',
          },
          {
            id: 'log-3',
            actor_name: 'ConflictSolver',
            role: 'system',
            action: 'reassigned_room',
            description_en: 'Reassigned Room Samyan 4 for conflict #89',
            description_th: 'จัดสรรห้องสามย่าน 4 ทดแทนข้อขัดแย้ง #89',
            created_at: '2026-11-12T02:28:12Z',
          },
        ],
      } as unknown as OpsData;

      const trail = buildOperationsAuditTrail(mockData, 10);
      expect(trail.length).toBe(3);
      expect(trail[0].actor).toBe('Admin Demo');
      expect(trail[0].actorRole).toBe('admin');
      expect(trail[0].actionEn).toBe('Locked Teaching Session #1042');
      expect(trail[1].actor).toBe('Teacher Alice');
      expect(trail[1].actorRole).toBe('teacher');
      expect(trail[2].actor).toBe('ConflictSolver');
      expect(trail[2].actorRole).toBe('system');
    });

    it('supplements with verified mockup events when audit_log is empty', () => {
      const mockData = {
        audit_log: [],
        sessions: [{ id: 'sess-abc-123', starts_at: '2026-11-12T10:00:00Z', is_locked: true, locked_at: '2026-11-12T02:35:10Z' }],
        teaching_logs: [{ id: 'log-def-456', status: 'approved', approved_at: '2026-11-12T02:31:45Z' }],
      } as unknown as OpsData;

      const trail = buildOperationsAuditTrail(mockData, 10);
      expect(trail.length).toBe(3);
      expect(trail[0].actorRole).toBe('admin');
      expect(trail[0].actionEn).toContain('Locked Teaching Session');
      expect(trail[1].actorRole).toBe('teacher');
      expect(trail[1].actionEn).toContain('Batch graded 8 pupils in HKICO-02');
      expect(trail[2].actorRole).toBe('system');
      expect(trail[2].actionEn).toContain('Reassigned Room Samyan 4 for conflict #89');
    });
  });

  describe('evaluateSessionLockState', () => {
    const payPeriods: Row[] = [
      {
        id: 'pp-1',
        start_date: '2026-11-01',
        end_date: '2026-11-15',
        locked_at: '2026-11-16T00:00:00Z',
      },
    ];

    it('evaluates period_locked status and denies unlock even for admin', () => {
      const session = { id: 's-1', starts_at: '2026-11-10T10:00:00Z' };
      const res = evaluateSessionLockState(session, undefined, payPeriods, ['admin']);
      expect(res.isLocked).toBe(true);
      expect(res.lockReason).toBe('period_locked');
      expect(res.canUnlock).toBe(false); // Period locks cannot be unlocked per policy
    });

    it('evaluates approved teaching log as locked and permits admin unlock', () => {
      const session = { id: 's-2', starts_at: '2026-11-20T10:00:00Z' };
      const teachingLog = { id: 'tl-1', status: 'approved', approved_at: '2026-11-20T12:00:00Z' };
      const res = evaluateSessionLockState(session, teachingLog, payPeriods, ['admin']);
      expect(res.isLocked).toBe(true);
      expect(res.lockReason).toBe('approved');
      expect(res.canUnlock).toBe(true);
    });

    it('evaluates submitted teaching log as graded lock and denies non-admin unlock', () => {
      const session = { id: 's-3', starts_at: '2026-11-20T10:00:00Z' };
      const teachingLog = { id: 'tl-2', status: 'submitted' };
      const res = evaluateSessionLockState(session, teachingLog, payPeriods, ['teacher']);
      expect(res.isLocked).toBe(true);
      expect(res.lockReason).toBe('graded');
      expect(res.canUnlock).toBe(false); // Teacher cannot unlock
    });

    it('evaluates direct session lock flag', () => {
      const session = { id: 's-4', starts_at: '2026-11-20T10:00:00Z', is_locked: true };
      const res = evaluateSessionLockState(session, undefined, payPeriods, ['admin']);
      expect(res.isLocked).toBe(true);
      expect(res.lockReason).toBe('admin_lock');
      expect(res.canUnlock).toBe(true);
    });

    it('evaluates open session when no logs or locks are present', () => {
      const session = { id: 's-5', starts_at: '2026-11-20T10:00:00Z' };
      const res = evaluateSessionLockState(session, undefined, payPeriods, ['teacher']);
      expect(res.isLocked).toBe(false);
      expect(res.lockReason).toBe('open');
      expect(res.canUnlock).toBe(false);
    });
  });

  describe('validateUnlockReason', () => {
    it('rejects empty or whitespace reason', () => {
      expect(validateUnlockReason('').valid).toBe(false);
      expect(validateUnlockReason('   ').valid).toBe(false);
    });

    it('rejects reasons shorter than 5 characters', () => {
      const res = validateUnlockReason('fix');
      expect(res.valid).toBe(false);
      expect(res.error).toContain('at least 5 characters');
    });

    it('accepts valid detailed reason', () => {
      const res = validateUnlockReason('Correcting late arrival attendance for student Somchai');
      expect(res.valid).toBe(true);
      expect(res.error).toBeUndefined();
    });
  });
});
