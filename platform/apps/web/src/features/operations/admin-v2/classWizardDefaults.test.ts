import { describe, expect, it } from 'vitest';
import type { OperationalCourse } from '../operationalCourses';
import { usualMeetingCount, wizardDefaults, type WizardDefaultsInput } from './classWizardDefaults';
import { payPreview, wizardMeetings } from './classWizardModel';

// Synthetic rows only. 2026-11-13 is a Friday; 10:00 Bangkok = 03:00 UTC.
const course = { id: 'course-1', name: 'Course One', status: 'active', restrict_teachers: false, revision: 1,
  default_pay_kind: 'regular', default_course_levels: ['coding-knight'] } as unknown as OperationalCourse;
const session = (class_id: string, round_number: number | null, starts_at: string, status = 'scheduled') => ({ id: `${class_id}-${starts_at}`, class_id, round_number, starts_at, status });
const round = (class_id: string, roundNo: number, count: number, from: string, cancelled = 0) => [
  ...Array.from({ length: count }, (_, i) => session(class_id, roundNo, `${from}T${String(i).padStart(2, '0')}:00:00Z`)),
  ...Array.from({ length: cancelled }, (_, i) => session(class_id, roundNo, `${from}T20:0${i}:00Z`, 'cancelled')),
];
const teacher = (id: string, display_name: string, available = true) => ({ id, display_name, available });
const base: WizardDefaultsInput = {
  today: '2026-11-13', classes: [], classCourses: [], sessions: [], course: undefined, courseLinks: [],
  teachers: [], uses: [], ready: true, failed: false,
};

describe('usual number of meetings for a course', () => {
  const links = [{ class_id: 'class-a', course_id: 'course-1' }, { class_id: 'class-b', course_id: 'course-1' }, { class_id: 'class-c', course_id: 'course-1' }, { class_id: 'class-x', course_id: 'course-2' }];
  it("is the round size this course's past classes used most (cancelled meetings left out)", () => {
    const sessions = [...round('class-a', 1, 8, '2026-01-05', 2), ...round('class-b', 1, 8, '2026-03-02'), ...round('class-c', 2, 6, '2026-06-01'),
      ...round('class-x', 1, 12, '2026-06-01'), session('class-c', null, '2025-01-01T03:00:00Z')];
    expect(usualMeetingCount('course-1', links, sessions)).toEqual({ count: 8, rounds: 3 });
  });
  it('on a tie, takes the size of the most recent round', () => {
    expect(usualMeetingCount('course-1', links, [...round('class-a', 1, 10, '2026-01-05'), ...round('class-b', 1, 6, '2026-09-07')])).toEqual({ count: 6, rounds: 2 });
  });
  it('is unknown when the course has no past rounds', () => {
    expect(usualMeetingCount('course-1', links, [session('class-a', null, '2026-01-05T03:00:00Z')])).toBeNull();
    expect(usualMeetingCount('course-9', links, round('class-a', 1, 8, '2026-01-05'))).toBeNull();
  });
});

describe('class wizard defaults', () => {
  it('starts next Monday, weekly, at the usual 90 minutes', () => {
    const { draft } = wizardDefaults(base);
    expect(draft.schedule).toMatchObject({ mode: 'weekly', startDate: '2026-11-16', weekdays: [1], time: '10:00', minutes: 90 });
    expect(draft.step).toBe(0);
  });
  it('fills the campus most active classes use, or leaves it for the admin to pick', () => {
    const classes = [{ id: '1', branch: 'North', status: 'active' }, { id: '2', branch: 'South', status: 'active' }, { id: '3', branch: 'North', status: 'active' }, { id: '4', branch: 'South', status: 'archived' }];
    expect(wizardDefaults({ ...base, classes })).toMatchObject({ draft: { campus: 'North' }, from: { campus: 'mostUsed' } });
    expect(wizardDefaults(base)).toMatchObject({ draft: { campus: '' }, from: { campus: 'none' } });
  });
  it("fills the course's usual number of meetings from its past classes", () => {
    const input = { ...base, course, classCourses: [{ class_id: 'class-a', course_id: 'course-1' }], sessions: round('class-a', 1, 8, '2026-01-05') };
    expect(wizardDefaults(input)).toMatchObject({ draft: { courseId: 'course-1', schedule: { count: 8 } }, from: { count: 'pastClasses' }, pastRounds: 1 });
    expect(wizardMeetings(wizardDefaults(input).draft.schedule)).toHaveLength(8);
  });
  it('uses the standard 4 meetings when the course has no past classes, or no course is chosen yet', () => {
    expect(wizardDefaults({ ...base, course })).toMatchObject({ draft: { schedule: { count: 4 } }, from: { count: 'standard' }, pastRounds: 0 });
    expect(wizardDefaults(base)).toMatchObject({ draft: { courseId: '', schedule: { count: 4 } }, from: { count: 'standard' } });
  });

  describe('teacher', () => {
    const busyOn = (teacher_id: string, day: string) => ({ id: `use-${teacher_id}-${day}`, room_id: 'room-9', starts_at: `${day}T03:00:00Z`, ends_at: `${day}T04:00:00Z`, status: 'scheduled', teacher_id });
    const teachers = [teacher('t-b', 'Teacher B'), teacher('t-a', 'Teacher A'), teacher('t-c', 'Teacher C'), teacher('t-off', 'Teacher Off', false)];
    it('picks the first teacher (by name) who is free at every meeting', () => {
      const uses = [busyOn('t-a', '2026-11-23')];
      expect(wizardDefaults({ ...base, course, teachers, uses })).toMatchObject({ draft: { teacherId: 't-b' }, from: { teacher: 'free' } });
    });
    it('only picks a teacher who may teach this course', () => {
      const restricted = { ...course, restrict_teachers: true };
      const courseLinks = [{ course_id: 'course-1', teacher_id: 't-c' }, { course_id: 'course-1', teacher_id: 't-off' }];
      expect(wizardDefaults({ ...base, course: restricted, courseLinks, teachers })).toMatchObject({ draft: { teacherId: 't-c' }, from: { teacher: 'free' } });
    });
    it("checks the teacher against all of the course's usual meetings, not just the first four", () => {
      const input = { ...base, course, teachers: [teacher('t-a', 'Teacher A')], uses: [busyOn('t-a', '2027-01-04')],
        classCourses: [{ class_id: 'class-a', course_id: 'course-1' }], sessions: round('class-a', 1, 8, '2026-01-05') };
      expect(wizardDefaults(input)).toMatchObject({ draft: { teacherId: '' }, from: { teacher: 'noneFree' } });
      expect(wizardDefaults({ ...input, sessions: [] })).toMatchObject({ draft: { teacherId: 't-a' }, from: { teacher: 'free' } });
    });
    it('picks nobody while the timetable loads, after it fails, when all are busy, or before a course is chosen', () => {
      expect(wizardDefaults({ ...base, course, teachers, uses: undefined, ready: false })).toMatchObject({ draft: { teacherId: '' }, from: { teacher: 'checking' } });
      expect(wizardDefaults({ ...base, course, teachers, uses: undefined, ready: false, failed: true })).toMatchObject({ draft: { teacherId: '' }, from: { teacher: 'notChecked' } });
      const allBusy = ['t-a', 't-b', 't-c'].map(id => busyOn(id, '2026-11-16'));
      expect(wizardDefaults({ ...base, course, teachers, uses: allBusy })).toMatchObject({ draft: { teacherId: '' }, from: { teacher: 'noneFree' } });
      expect(wizardDefaults({ ...base, teachers })).toMatchObject({ draft: { teacherId: '' }, from: { teacher: 'pickCourse' } });
    });
  });

  // Relief 00:54 (P4·B measure): the pay preview works for every mode, starting from the filled defaults.
  it('gives a pay preview for all 4 modes from the defaults', () => {
    const rates = [{ id: 'r1', pay_kind: 'regular', course_level: 'coding-knight', valid_from: '2026-01-01', amount: 500, per_minutes: 90, confirmed_at: '2026-01-01T00:00:00Z' }];
    const { draft } = wizardDefaults({ ...base, course });
    const s = draft.schedule;
    const plans = {
      weekly: s,
      oneDay: { ...s, mode: 'oneDay' as const },
      intensive: { ...s, mode: 'intensive' as const, weekdays: [1, 2, 3, 4, 5], count: 5, perDay: 2 },
      flexible: { ...s, mode: 'flexible' as const, count: 2, slots: [{ weekday: 1, time: '10:00', minutes: 90 }, { weekday: 3, time: '16:00', minutes: 60 }] },
    };
    const totals = Object.fromEntries(Object.entries(plans).map(([mode, plan]) => {
      const p = payPreview(course, rates, wizardMeetings(plan));
      return [mode, [p.state, p.count, p.total]];
    }));
    expect(totals).toEqual({ weekly: ['ready', 4, 2000], oneDay: ['ready', 1, 500], intensive: ['ready', 10, 5000], flexible: ['ready', 4, 1666.66] });
  });
});
