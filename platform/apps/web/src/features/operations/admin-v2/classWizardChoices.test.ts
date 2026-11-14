import { describe, expect, it } from 'vitest';
import { allowedTeachers, campusChoices, courseChoices, defaultTeacher, roomChoices, roomUseDays, teacherChoices } from './classWizardChoices';
import type { OperationalCourse } from '../operationalCourses';
import type { SetupRoomUse } from './guidedSetupScheduleModel';

// Synthetic rows only; no real names.
const course = (id: string, name: string, extra: Partial<OperationalCourse> = {}): OperationalCourse =>
  ({ id, org_id: 'org', name, kind: 'local', status: 'active', restrict_teachers: false, revision: 1, ...extra });
const bkk = (day: string, time: string) => new Date(`${day}T${time}:00+07:00`).toISOString();
const use = (id: string, teacher: string | null, room: string | null, day: string, from: string, to: string, status = 'scheduled'): SetupRoomUse =>
  ({ id, teacher_id: teacher, room_id: room, starts_at: bkk(day, from), ends_at: bkk(day, to), status });
const mon = { day: '2026-11-16', time: '10:00', minutes: 90 };
const nextMon = { day: '2026-11-23', time: '10:00', minutes: 90 };

describe('campus chips', () => {
  it('lists campuses of current classes, most used first, ties by name, blanks and archived left out', () => {
    const classes = [
      { status: 'active', branch: 'North' }, { status: 'active', branch: ' South ' }, { status: 'paused', branch: 'South' },
      { status: 'active', branch: 'East' }, { status: 'archived', branch: 'Old Town' }, { status: 'active', branch: '' }, { status: 'active', branch: null },
    ];
    expect(campusChoices(classes)).toEqual({ campuses: ['South', 'East', 'North'], activeBranches: ['North', 'South', 'East'] });
  });
});

describe('course cards', () => {
  it('shows active courses only, by name', () => {
    expect(courseChoices([course('b', 'Python Start'), course('a', 'Game Design'), course('c', 'Old', { status: 'archived' })]).map(c => c.id)).toEqual(['a', 'b']);
  });
  it('shows nothing while the catalog is missing', () => {
    expect(courseChoices(null)).toEqual([]);
  });
});

describe('who may teach the course', () => {
  const links = [{ course_id: 'c1', teacher_id: 't1' }, { course_id: 'c2', teacher_id: 't2' }];
  it('any teacher when the course is open', () => {
    expect(allowedTeachers(course('c1', 'A'), links)).toBeNull();
  });
  it('only the linked teachers when the course is restricted', () => {
    expect(allowedTeachers(course('c1', 'A', { restrict_teachers: true }), links)).toEqual(['t1']);
  });
  it('nobody before a course is picked', () => {
    expect(allowedTeachers(undefined, links)).toEqual([]);
  });
});

describe('teacher list', () => {
  const teachers = [
    { id: 't1', display_name: 'Teacher Busy', available: true },
    { id: 't2', display_name: 'Teacher Free', available: true },
    { id: 't3', display_name: 'Teacher Paused', available: false },
    { id: 't4', display_name: 'Another Free', available: true },
  ];
  const uses = [use('s1', 't1', 'r1', '2026-11-16', '10:30', '11:30')];
  it('free teachers first (by name), then busy ones with how many meetings clash; paused teachers left out', () => {
    expect(teacherChoices(teachers, null, uses, [mon, nextMon], true, false)).toEqual([
      { id: 't4', name: 'Another Free', busy: 0 }, { id: 't2', name: 'Teacher Free', busy: 0 }, { id: 't1', name: 'Teacher Busy', busy: 1 },
    ]);
  });
  it('keeps to the course teachers when the course is restricted', () => {
    expect(teacherChoices(teachers, ['t1'], uses, [mon], true, false).map(t => t.id)).toEqual(['t1']);
  });
  it('says nothing about free or busy until the timetables are loaded', () => {
    expect(teacherChoices(teachers, ['t2'], undefined, [mon], false, false)).toEqual([{ id: 't2', name: 'Teacher Free', busy: null }]);
  });
  it('default teacher is the first one free at every meeting, never a busy or unchecked one', () => {
    expect(defaultTeacher(teacherChoices(teachers, null, uses, [mon], true, false))).toBe('t4');
    expect(defaultTeacher(teacherChoices(teachers, ['t1'], uses, [mon], true, false))).toBe('');
    expect(defaultTeacher(teacherChoices(teachers, null, undefined, [mon], false, false))).toBe('');
  });
  it('never starts on an admin who also teaches: the first free teacher, else nobody (Relief gate 2dbc910e fix 2)', () => {
    const staff = [{ id: 'a1', display_name: 'Admin Who Teaches', available: true, admin: true }, ...teachers];
    expect(defaultTeacher(teacherChoices(staff, null, uses, [mon], true, false))).toBe('t4');
    expect(defaultTeacher(teacherChoices(staff, ['a1'], uses, [mon], true, false))).toBe('');
    // The admin is still in the list, so the school can pick them by hand.
    expect(teacherChoices(staff, ['a1'], uses, [mon], true, false).map(t => t.id)).toEqual(['a1']);
  });
});

describe('room list', () => {
  const rooms = [{ id: 'r2', name: 'Room B', active: true }, { id: 'r1', name: 'Room A' }, { id: 'r3', name: 'Closed', active: false }];
  it('active rooms by name, marked busy when used at any meeting (cancelled meetings free the room)', () => {
    const uses = [use('s1', 'tx', 'r1', '2026-11-23', '09:00', '10:30'), use('s2', 'tx', 'r2', '2026-11-16', '10:00', '11:00', 'cancelled')];
    expect(roomChoices(rooms, uses, [mon, nextMon], true)).toEqual([{ id: 'r1', name: 'Room A', busy: true }, { id: 'r2', name: 'Room B', busy: false }]);
  });
  it('busy is unknown while loading', () => {
    expect(roomChoices(rooms, undefined, [mon], false).map(r => r.busy)).toEqual([null, null]);
  });
});

describe('which days to load timetables for', () => {
  it('each meeting day once, plus the day after the last', () => {
    expect(roomUseDays([nextMon, mon, { ...mon, time: '13:00' }])).toEqual(['2026-11-16', '2026-11-23', '2026-11-24']);
    expect(roomUseDays([])).toEqual([]);
  });
});
