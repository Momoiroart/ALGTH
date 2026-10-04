import { describe, expect, it } from 'vitest';
import { confirmedCourseRate, coursePayArgs, coursePayDraft, inheritedCoursePay, bookingPayArgs, bookingPayChoice, latestPayTemplate, validCoursePayDraft, validRateDay, type CoursePayDraft } from './coursePayDefaults';
import type { OperationalCourse } from './operationalCourses';

const course: OperationalCourse = { id: 'synthetic-course', org_id: 'synthetic-org', name: 'Synthetic course', kind: 'custom', status: 'active', revision: 7, restrict_teachers: false };
const draft: CoursePayDraft = { courseId: course.id, revision: 7, kind: 'regular', levels: ['coding-knight', 'python-pro'] };
const rate = (id: string, amount: number, valid_from: string, level = 'coding-knight') => ({ id, amount, valid_from, course_level: level, pay_kind: 'regular', per_minutes: 90, confirmed_at: '2026-01-01T00:00:00Z' });

describe('course defaults preserve the existing effective-date pay selection', () => {
  it('selects the newest confirmed rate per key on the teaching date, then the highest base amount without adding', () => {
    const rates = [rate('old-high', 900, '2026-01-01'), rate('new-low', 300, '2026-10-01'), rate('other', 450, '2026-09-01', 'python-pro'),
      rate('future', 1000, '2026-11-01'), { ...rate('unconfirmed', 2000, '2026-10-01'), confirmed_at: null }];
    expect(confirmedCourseRate(draft, rates, '2026-09-30')?.id).toBe('old-high');
    expect(confirmedCourseRate(draft, rates, '2026-10-01')?.id).toBe('other');
    expect(confirmedCourseRate(draft, rates, '2026-11-01')?.id).toBe('future');
  });
  it('does not substitute code constants for an absent/unconfirmed/future rate', () => {
    expect(confirmedCourseRate(draft, [], '2026-10-01')).toBeUndefined();
    for (const rates of [[rate('future', 300, '2026-11-01')], [{ ...rate('draft', 300, '2026-09-01'), confirmed_at: null }], [rate('wrong-key', 300, '2026-09-01', 'game-design')]])
      expect(confirmedCourseRate(draft, rates, '2026-10-01')).toBeUndefined();
    expect(confirmedCourseRate({ ...draft, kind: '' }, [rate('known', 300, '2026-09-01')], '2026-10-01')).toBeUndefined();
  });
  it.each(['IL', 'CUD'] as const)('keeps %s separate from regular rates and returns its recorded time unit', kind => {
    const exact = { ...rate('exact', 400, '2026-09-01', ''), pay_kind: kind, per_minutes: kind === 'IL' ? 60 : 90 };
    expect(confirmedCourseRate({ ...draft, kind, levels: [] }, [rate('wrong-kind', 999, '2026-09-01'), exact], '2026-10-01')).toEqual(exact);
  });
  it('rejects malformed dates and invalid regular mappings without a displayed price', () => {
    expect(validRateDay('2024-02-29')).toBe(true);
    for (const day of ['', '2026-02-30', '2026-13-01', '2026-1-1', 'bad']) expect(validRateDay(day)).toBe(false);
    for (const levels of [[], ['invented'], ['coding-knight', 'coding-knight']]) {
      expect(validCoursePayDraft({ ...draft, levels })).toBe(false);
      expect(confirmedCourseRate({ ...draft, levels }, [rate('known', 300, '2026-01-01')], '2026-10-01')).toBeUndefined();
    }
    expect(validCoursePayDraft(draft)).toBe(true);
  });
  it('uses stable CAS arguments and strips hidden regular selections for IL, CUD and unmapped', () => {
    expect(coursePayArgs(draft)).toEqual({ p_course: course.id, p_revision: 7, p_pay_kind: 'regular', p_course_levels: ['coding-knight', 'python-pro'] });
    for (const kind of ['', 'IL', 'CUD'] as const) expect(coursePayArgs({ ...draft, kind }).p_course_levels).toEqual([]);
    expect(coursePayArgs({ ...draft, kind: '' }).p_pay_kind).toBeNull();
  });
  it('distinguishes legacy manual inputs, an unmapped catalog, and mapped new-booking defaults', () => {
    expect(inheritedCoursePay(undefined)).toBeNull(); expect(inheritedCoursePay(course)).toBeNull();
    expect(inheritedCoursePay({ ...course, default_pay_kind: null, default_course_levels: [] })).toBeNull();
    const mapped = { ...course, default_pay_kind: 'regular', default_course_levels: ['python-pro'] };
    const copy = coursePayDraft(mapped); copy.levels.push('coding-knight');
    expect(inheritedCoursePay(mapped)).toEqual({ kind: 'regular', levels: ['python-pro'], pending: false });
    expect(mapped.revision).toBe(7);
  });
  it('keeps an explicit admin choice, defaults only when requested and preserves unmapped template pay', () => {
    const mapped = { ...course, default_pay_kind: 'regular', default_course_levels: ['python-pro'] };
    const choice = bookingPayChoice(mapped);
    expect(bookingPayArgs(choice)).toEqual({ p_pay_kind: null, p_course_levels: ['python-pro'] });
    for (const kind of ['IL', 'CUD'] as const) expect(bookingPayArgs({ ...choice, kind, useCourse: false })).toEqual({ p_pay_kind: kind, p_course_levels: [] });
    const template = latestPayTemplate([
      { id: 'old', class_id: 'a', starts_at: '2000-01-01', kind: 'weekly', status: 'scheduled', pay_kind: 'regular', course_levels: ['python-start'] },
      { id: 'extra', class_id: 'a', starts_at: '2000-03-01', unscheduled: true, pay_kind: 'IL' },
      { id: 'current', class_id: 'a', starts_at: '2000-02-01', kind: 'weekly', status: 'scheduled', pay_kind: 'CUD', course_levels: [] },
    ], 'a');
    expect(bookingPayArgs(bookingPayChoice({ ...course, default_pay_kind: null }, template))).toEqual({ p_pay_kind: 'CUD', p_course_levels: [] });
  });
  it.each([
    { kind: 'catchup', status: 'scheduled' },
    { kind: 'intro', status: 'scheduled' },
    { kind: 'weekly', status: 'cancelled' },
    { kind: 'weekly', status: 'scheduled', unscheduled: true },
    { kind: 'weekly', status: 'scheduled', class_id: 'other' },
    { kind: undefined, status: undefined },
  ])('ignores ineligible weekly pay templates: %j', overrides => {
    const weekly = { id: 'weekly', class_id: 'a', starts_at: '2026-01-01', kind: 'weekly', status: 'scheduled', pay_kind: 'regular', course_levels: ['python-pro'] };
    const newer = { ...weekly, id: 'newer', starts_at: '2026-02-01', pay_kind: 'CUD', course_levels: [], ...overrides };
    const sessions = [newer, weekly];
    expect(latestPayTemplate(sessions, 'a')).toEqual(weekly);
    expect(sessions).toEqual([newer, weekly]);
    expect(latestPayTemplate([newer], 'a')).toBeUndefined();
    expect(bookingPayArgs(bookingPayChoice(undefined, latestPayTemplate([newer], 'a')))).toEqual({ p_pay_kind: 'regular', p_course_levels: [] });
  });
});
