import { describe, expect, it } from 'vitest';
import {
  checkRescheduleConflicts,
  suggestAlternativeSlots,
  type ProposedRescheduleSlot,
} from './rescheduleConflictModel';

describe('rescheduleConflictModel', () => {
  const classes = [
    { id: 'c1', name: 'Python Basics', branch: 'central' },
    { id: 'c2', name: 'Robotics Junior', branch: 'pinklao' },
    { id: 'c3', name: 'Math Olympiad', branch: 'central' },
  ];

  const rooms = [
    { id: 'r1', name: 'Lab 1', branch: 'central' },
    { id: 'r2', name: 'Lab 2', branch: 'central' },
    { id: 'r3', name: 'Robotics Room', branch: 'pinklao' },
  ];

  const profiles = [
    { id: 't1', display_name: 'Teacher Alice' },
    { id: 't2', display_name: 'Teacher Bob' },
    { id: 's1', display_name: 'Student Somchai' },
  ];

  const classMembers = [
    { class_id: 'c1', student_id: 's1' },
    { class_id: 'c3', student_id: 's1' }, // s1 is also in c3
  ];

  const existingSessions = [
    // Session 1: c1 in r1 with t1 from 09:00 to 10:30 UTC on 2026-10-20
    {
      id: 'sess-1',
      class_id: 'c1',
      room_id: 'r1',
      teacher_id: 't1',
      starts_at: '2026-10-20T09:00:00Z',
      ends_at: '2026-10-20T10:30:00Z',
      status: 'scheduled',
    },
    // Session 2: c2 in r3 (pinklao) with t1 from 11:00 to 12:30 UTC on 2026-10-20
    // (Notice: ends 10:30 at Central, starts 11:00 at Pinklao -> 30 min gap, physical branch travel warning if less than 30)
    {
      id: 'sess-2',
      class_id: 'c2',
      room_id: 'r3',
      teacher_id: 't1',
      starts_at: '2026-10-20T11:00:00Z',
      ends_at: '2026-10-20T12:30:00Z',
      status: 'scheduled',
    },
    // Session 3: c3 in r2 with t2 from 14:00 to 15:30 UTC on 2026-10-20
    {
      id: 'sess-3',
      class_id: 'c3',
      room_id: 'r2',
      teacher_id: 't2',
      starts_at: '2026-10-20T14:00:00Z',
      ends_at: '2026-10-20T15:30:00Z',
      status: 'scheduled',
    },
  ];

  const targetSession = {
    id: 'target-sess',
    class_id: 'c1',
    room_id: 'r1',
    teacher_id: 't1',
    starts_at: '2026-10-19T09:00:00Z',
    ends_at: '2026-10-19T10:30:00Z',
    status: 'scheduled',
  };

  describe('checkRescheduleConflicts', () => {
    it('detects room collision when proposed slot overlaps another class in the same room', () => {
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T09:30:00Z',
        endsAt: '2026-10-20T11:00:00Z',
        roomId: 'r1',
        teacherId: 't2', // Different teacher, but same room r1
      };

      const result = checkRescheduleConflicts(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
      );

      expect(result.hasConflict).toBe(true);
      expect(result.hasBlockingConflict).toBe(true);
      const roomConflict = result.conflicts.find((c) => c.type === 'room');
      expect(roomConflict).toBeDefined();
      expect(roomConflict?.severity).toBe('blocking');
      expect(roomConflict?.detailEn).toContain('Lab 1');
      expect(roomConflict?.conflictingSessionId).toBe('sess-1');
    });

    it('detects teacher collision when teacher is already booked elsewhere at that time', () => {
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T09:00:00Z',
        endsAt: '2026-10-20T10:30:00Z',
        roomId: 'r2', // Free room, but t1 is teaching sess-1
        teacherId: 't1',
      };

      const result = checkRescheduleConflicts(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
      );

      expect(result.hasConflict).toBe(true);
      expect(result.hasBlockingConflict).toBe(true);
      const teacherConflict = result.conflicts.find((c) => c.type === 'teacher');
      expect(teacherConflict).toBeDefined();
      expect(teacherConflict?.severity).toBe('blocking');
      expect(teacherConflict?.detailEn).toContain('Teacher Alice');
    });

    it('detects travel time warning when gap between physical branches is less than 30 mins', () => {
      // sess-2 starts at 11:00 at Pinklao; proposed ends at 10:45 at Central -> 15 min gap!
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T09:15:00Z',
        endsAt: '2026-10-20T10:45:00Z',
        roomId: 'r2',
        teacherId: 't1',
      };

      const result = checkRescheduleConflicts(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
        30, // 30 min travel buffer
      );

      expect(result.hasConflict).toBe(true);
      const travelWarning = result.conflicts.find((c) => c.type === 'travel');
      expect(travelWarning).toBeDefined();
      expect(travelWarning?.severity).toBe('warning');
      expect(travelWarning?.detailEn).toContain('15m');
    });

    it('detects student schedule conflict when student is enrolled in concurrent class', () => {
      // targetSession is c1. s1 is in c1 AND c3. sess-3 is c3 at 14:00-15:30.
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T14:00:00Z',
        endsAt: '2026-10-20T15:30:00Z',
        roomId: 'r1', // free
        teacherId: 't1', // free
      };

      const result = checkRescheduleConflicts(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
      );

      expect(result.hasConflict).toBe(true);
      const studentConflict = result.conflicts.find((c) => c.type === 'student');
      expect(studentConflict).toBeDefined();
      expect(studentConflict?.detailEn).toContain('Student Somchai');
    });

    it('returns conflict-free when proposed slot has no room, teacher, or student overlap', () => {
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T01:00:00Z',
        endsAt: '2026-10-20T02:30:00Z',
        roomId: 'r1',
        teacherId: 't1',
      };

      const result = checkRescheduleConflicts(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
      );

      expect(result.hasConflict).toBe(false);
      expect(result.hasBlockingConflict).toBe(false);
      expect(result.conflicts.length).toBe(0);
    });
  });

  describe('suggestAlternativeSlots', () => {
    it('suggests alternative collision-free slots when a collision occurs', () => {
      const proposed: ProposedRescheduleSlot = {
        startsAt: '2026-10-20T09:00:00Z',
        endsAt: '2026-10-20T10:30:00Z',
        roomId: 'r1',
        teacherId: 't1',
      };

      const suggestions = suggestAlternativeSlots(
        targetSession,
        proposed,
        existingSessions,
        classes,
        rooms,
        classMembers,
        profiles,
      );

      expect(suggestions.length).toBeGreaterThan(0);
      for (const suggestion of suggestions) {
        const check = checkRescheduleConflicts(
          targetSession,
          suggestion,
          existingSessions,
          classes,
          rooms,
          classMembers,
          profiles,
        );
        expect(check.hasBlockingConflict).toBe(false);
      }
    });
  });
});
