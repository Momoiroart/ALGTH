import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import {
  buildBatchAttendancePayload,
  findUnsubmittedSessions,
} from './batchAttendanceModel';

describe('batchAttendanceModel', () => {
  const mockData: OpsData = {
    classes: [
      { id: 'c1', name: 'Python Routine', branch: 'central' },
      { id: 'c2', name: 'Robotics Workshop', branch: 'pinklao' },
    ],
    sessions: [
      // Past session 1 (Routine, c1): Unsubmitted, 2 students
      {
        id: 's1',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-10T09:00:00Z',
        ends_at: '2026-10-10T10:30:00Z',
        status: 'scheduled',
      },
      // Past session 2 (Routine, c1): Has approved log -> must be omitted
      {
        id: 's2',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-17T09:00:00Z',
        ends_at: '2026-10-17T10:30:00Z',
        status: 'completed',
      },
      // Past session 3 (Single, c2): Locked session
      {
        id: 's3',
        class_id: 'c2',
        teacher_id: 't2',
        starts_at: '2026-10-15T13:00:00Z',
        ends_at: '2026-10-15T15:00:00Z',
        status: 'scheduled',
        is_locked: true,
      },
      // Future session (Routine, c1): Must be omitted
      {
        id: 's4',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-11-20T09:00:00Z',
        ends_at: '2026-11-20T10:30:00Z',
        status: 'scheduled',
      },
      // Cancelled session: Must be omitted
      {
        id: 's5',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-05T09:00:00Z',
        ends_at: '2026-10-05T10:30:00Z',
        status: 'cancelled',
      },
    ],
    teaching_logs: [
      {
        id: 'log-s2',
        session_id: 's2',
        status: 'approved',
        approved_at: '2026-10-18T00:00:00Z',
      },
    ],
    class_members: [
      { class_id: 'c1', student_id: 'stu1', joined_at: '2026-10-01T00:00:00Z' },
      { class_id: 'c1', student_id: 'stu2', joined_at: '2026-10-01T00:00:00Z' },
      // stu3 joined after s1 ends_at (2026-10-10T10:30:00Z) -> excluded from s1
      { class_id: 'c1', student_id: 'stu3', joined_at: '2026-10-12T00:00:00Z' },
      { class_id: 'c2', student_id: 'stu4', joined_at: '2026-10-01T00:00:00Z' },
    ],
    student_profiles: [
      { user_id: 'stu1', display_name: 'Somchai' },
      { user_id: 'stu2', display_name: 'Mali' },
      { user_id: 'stu3', display_name: 'Ananda' },
      { user_id: 'stu4', display_name: 'Preeda' },
    ],
    profiles: [
      { id: 't1', display_name: 'Teacher Alice' },
      { id: 't2', display_name: 'Teacher Bob' },
    ],
  } as unknown as OpsData;

  describe('findUnsubmittedSessions', () => {
    it('finds eligible past unsubmitted sessions and ignores future, cancelled, and approved sessions', () => {
      const results = findUnsubmittedSessions(mockData, { now: '2026-10-31T00:00:00Z' });

      expect(results.length).toBe(2); // s1 and s3
      expect(results[0].sessionId).toBe('s1');
      expect(results[1].sessionId).toBe('s3');

      // Check s1 student roster respects enrollment cutoff
      const s1 = results[0];
      expect(s1.className).toBe('Python Routine');
      expect(s1.teacherName).toBe('Teacher Alice');
      expect(s1.enrolledStudents.length).toBe(2);
      expect(s1.enrolledStudents.map((s) => s.id)).toEqual(['stu1', 'stu2']);
      expect(s1.isLocked).toBe(false);

      // Check s3 is marked locked
      const s3 = results[1];
      expect(s3.sessionId).toBe('s3');
      expect(s3.isLocked).toBe(true);
    });

    it('filters by teacherId and branch correctly', () => {
      const byTeacher = findUnsubmittedSessions(mockData, {
        now: '2026-10-31T00:00:00Z',
        teacherId: 't1',
      });
      expect(byTeacher.length).toBe(1);
      expect(byTeacher[0].sessionId).toBe('s1');

      const byBranch = findUnsubmittedSessions(mockData, {
        now: '2026-10-31T00:00:00Z',
        branch: 'pinklao',
      });
      expect(byBranch.length).toBe(1);
      expect(byBranch[0].sessionId).toBe('s3');
    });
  });

  describe('buildBatchAttendancePayload', () => {
    it('builds confirmation payload with default present status for unlocked sessions', () => {
      const unsubmitted = findUnsubmittedSessions(mockData, { now: '2026-10-31T00:00:00Z' });
      const payload = buildBatchAttendancePayload(unsubmitted, ['s1', 's3'], 'present');

      // s3 is locked -> skipped
      expect(payload.summary.skippedSessionIds).toEqual(['s3']);
      expect(payload.summary.eligibleSessionIds).toEqual(['s1']);
      expect(payload.summary.totalSessions).toBe(1);
      expect(payload.summary.totalStudentsMarked).toBe(2);
      expect(payload.summary.byStatus.present).toBe(2);

      const session1Payload = payload.sessions[0];
      expect(session1Payload.sessionId).toBe('s1');
      expect(session1Payload.students.length).toBe(2);
      expect(session1Payload.students[0].present).toBe(true);
      expect(session1Payload.students[0].status).toBe('present');
    });

    it('allows bulk marking as absent or excused', () => {
      const unsubmitted = findUnsubmittedSessions(mockData, { now: '2026-10-31T00:00:00Z' });
      const payload = buildBatchAttendancePayload(unsubmitted, ['s1'], 'excused');

      expect(payload.summary.byStatus.excused).toBe(2);
      expect(payload.sessions[0].students[0].present).toBe(false);
      expect(payload.sessions[0].students[0].status).toBe('excused');
      expect(payload.sessions[0].students[0].comment).toContain('[Excused]');
    });

    it('skips sessions with 0 enrolled students', () => {
      const emptyClassData: OpsData = {
        ...mockData,
        classes: [{ id: 'c99', name: 'Empty Class' }],
        sessions: [
          {
            id: 's99',
            class_id: 'c99',
            teacher_id: 't1',
            starts_at: '2026-10-01T09:00:00Z',
            ends_at: '2026-10-01T10:00:00Z',
            status: 'scheduled',
          },
        ],
        class_members: [],
      } as unknown as OpsData;

      const unsubmitted = findUnsubmittedSessions(emptyClassData, { now: '2026-10-31T00:00:00Z' });
      expect(unsubmitted.length).toBe(1);
      expect(unsubmitted[0].enrolledStudents.length).toBe(0);

      const payload = buildBatchAttendancePayload(unsubmitted, ['s99']);
      expect(payload.summary.totalSessions).toBe(0);
      expect(payload.summary.skippedSessionIds).toEqual(['s99']);
    });
  });
});
