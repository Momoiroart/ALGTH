import { describe, expect, it } from 'vitest';
import {
  buildConflictFreeRoster,
  calculateAttendanceSummary,
  formatStoredComment,
  parseStoredComment,
  serializeAttendanceRows,
  type ConflictFreeStudent,
} from './teacherStudioAttendanceModel';

describe('teacherStudioAttendanceModel', () => {
  describe('comment parsing and formatting', () => {
    it('parses raw comments and strips modifier tags', () => {
      const lateWithMastery = '[Late] [Mastery: mastered] [Stars: 5] Great participation in HKICO loop tracing';
      const parsed = parseStoredComment(lateWithMastery);
      expect(parsed.statusModifier).toBe('late');
      expect(parsed.mastery).toBe('mastered');
      expect(parsed.stars).toBe(5);
      expect(parsed.cleanComment).toBe('Great participation in HKICO loop tracing');
    });

    it('parses excused status modifier', () => {
      const excused = '[Excused] Sick with doctor note';
      const parsed = parseStoredComment(excused);
      expect(parsed.statusModifier).toBe('excused');
      expect(parsed.mastery).toBeUndefined();
      expect(parsed.cleanComment).toBe('Sick with doctor note');
    });

    it('formats stored comment with status, mastery, and stars', () => {
      const formatted = formatStoredComment('late', 'Arrived 10 mins late due to traffic', 'progressing', 4);
      expect(formatted).toBe('[Late] [Mastery: progressing] [Stars: 4] Arrived 10 mins late due to traffic');
    });

    it('enforces 1000 characters maximum length limit', () => {
      const longComment = 'a'.repeat(1200);
      const formatted = formatStoredComment('present', longComment);
      expect(formatted.length).toBeLessThanOrEqual(1000);
      expect(formatted).toBe('a'.repeat(1000));
    });
  });

  describe('buildConflictFreeRoster', () => {
    const classMembers = [
      { student_id: 's1', joined_at: '2026-10-01T08:00:00Z' },
      { student_id: 's2', joined_at: '2026-10-05T08:00:00Z' },
      { student_id: 's3', joined_at: '2026-10-20T08:00:00Z' }, // Joined after session
      { student_id: 's1', joined_at: '2026-10-02T08:00:00Z' }, // Duplicate member row
    ];

    const profiles = [
      { id: 's1', display_name: 'Somchai Demo', username: 'somchai.algo' },
      { id: 's2', display_name: 'Ananda Test', username: 'ananda.algo' },
      { id: 's3', display_name: 'Future Student', username: 'future.algo' },
    ];

    const sessionEndsAt = '2026-10-10T12:00:00Z';

    it('excludes pupils who joined after session end time', () => {
      const roster = buildConflictFreeRoster(classMembers, profiles, sessionEndsAt);
      expect(roster.map((s) => s.id)).not.toContain('s3');
      expect(roster.length).toBe(2);
    });

    it('deduplicates duplicate class member rows', () => {
      const roster = buildConflictFreeRoster(classMembers, profiles, sessionEndsAt);
      const s1Entries = roster.filter((s) => s.id === 's1');
      expect(s1Entries.length).toBe(1);
    });

    it('sorts students alphabetically by display name', () => {
      const roster = buildConflictFreeRoster(classMembers, profiles, sessionEndsAt);
      expect(roster.map((s) => s.displayName)).toEqual(['Ananda Test', 'Somchai Demo']);
    });

    it('correctly populates status and feedback from existing log attendance', () => {
      const existingAttendance = [
        { student_id: 's1', present: true, comment: '[Late] [Mastery: mastered] Needs slight help' },
        { student_id: 's2', present: false, comment: '[Excused] Family trip' },
      ];

      const roster = buildConflictFreeRoster(classMembers, profiles, sessionEndsAt, existingAttendance);
      const ananda = roster.find((s) => s.id === 's2');
      const somchai = roster.find((s) => s.id === 's1');

      expect(somchai?.status).toBe('late');
      expect(somchai?.mastery).toBe('mastered');
      expect(somchai?.comment).toBe('Needs slight help');

      expect(ananda?.status).toBe('excused');
      expect(ananda?.comment).toBe('Family trip');
    });
  });

  describe('calculateAttendanceSummary', () => {
    it('accurately tallies attendance counts and percentage', () => {
      const students: ConflictFreeStudent[] = [
        { id: '1', displayName: 'A', joinedAt: '', status: 'present', comment: '' },
        { id: '2', displayName: 'B', joinedAt: '', status: 'late', comment: '' },
        { id: '3', displayName: 'C', joinedAt: '', status: 'absent', comment: '' },
        { id: '4', displayName: 'D', joinedAt: '', status: 'excused', comment: '' },
      ];

      const summary = calculateAttendanceSummary(students);
      expect(summary.total).toBe(4);
      expect(summary.present).toBe(1);
      expect(summary.late).toBe(1);
      expect(summary.absent).toBe(1);
      expect(summary.excused).toBe(1);
      expect(summary.attendanceRate).toBe(50); // (1 present + 1 late) / 4 = 50%
      expect(summary.hasAttendance).toBe(true);
    });

    it('handles zero students without division by zero', () => {
      const summary = calculateAttendanceSummary([]);
      expect(summary.total).toBe(0);
      expect(summary.attendanceRate).toBe(0);
      expect(summary.hasAttendance).toBe(false);
    });

    it('considers guests towards hasAttendance', () => {
      const students: ConflictFreeStudent[] = [
        { id: '1', displayName: 'A', joinedAt: '', status: 'absent', comment: '' },
      ];
      const summaryWithoutGuest = calculateAttendanceSummary(students, 0);
      expect(summaryWithoutGuest.hasAttendance).toBe(false);

      const summaryWithGuest = calculateAttendanceSummary(students, 1);
      expect(summaryWithGuest.hasAttendance).toBe(true);
    });
  });

  describe('serializeAttendanceRows', () => {
    it('serializes students into database rows with present boolean and formatted comments', () => {
      const students: ConflictFreeStudent[] = [
        { id: 's1', displayName: 'Student 1', joinedAt: '', status: 'present', mastery: 'mastered', comment: 'Excellent' },
        { id: 's2', displayName: 'Student 2', joinedAt: '', status: 'late', stars: 4, comment: 'Arrived at 10:15' },
        { id: 's3', displayName: 'Student 3', joinedAt: '', status: 'absent', comment: 'Unexcused' },
        { id: 's4', displayName: 'Student 4', joinedAt: '', status: 'excused', comment: 'Flu' },
      ];

      const rows = serializeAttendanceRows(students);
      expect(rows).toEqual([
        { student_id: 's1', present: true, comment: '[Mastery: mastered] Excellent' },
        { student_id: 's2', present: true, comment: '[Late] [Stars: 4] Arrived at 10:15' },
        { student_id: 's3', present: false, comment: 'Unexcused' },
        { student_id: 's4', present: false, comment: '[Excused] Flu' },
      ]);
    });
  });
});
