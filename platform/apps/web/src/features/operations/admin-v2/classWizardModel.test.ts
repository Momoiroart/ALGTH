import { describe, expect, it } from 'vitest';
import { bangkokClock, bangkokToday, clearWizardDraft, endsAfterMidnight, freshStartDay, hasPastMeeting, defaultWizardDraft, meetingClashes, payPreview, readWizardDraft, saveWizardDraft, stepProblems, suggestedClassName, wizardBookingRows, wizardMeetings, type WizardSchedule } from './classWizardModel';
import type { OperationalCourse } from '../operationalCourses';

const base: WizardSchedule = { mode: 'weekly', startDate: '2026-11-16', weekdays: [1], count: 4, time: '10:00', minutes: 90, perDay: 1, gapMinutes: 15, slots: [], skipDates: [] };

describe('weekly classes', () => {
  it('makes one meeting per chosen weekday until the session count is reached', () => {
    expect(wizardMeetings({ ...base, weekdays: [1, 3], count: 3 })).toEqual([
      { day: '2026-11-16', time: '10:00', minutes: 90 },
      { day: '2026-11-18', time: '10:00', minutes: 90 },
      { day: '2026-11-23', time: '10:00', minutes: 90 },
    ]);
  });
  it('skips holidays and still reaches the session count', () => {
    expect(wizardMeetings({ ...base, count: 2, skipDates: ['2026-11-23'] }).map(m => m.day)).toEqual(['2026-11-16', '2026-11-30']);
  });
  it('makes nothing for an impossible plan instead of looping', () => {
    expect(wizardMeetings({ ...base, weekdays: [] })).toEqual([]);
    expect(wizardMeetings({ ...base, startDate: '2026-02-30' })).toEqual([]);
    for (const count of [0, -1, 1.5, 61]) expect(wizardMeetings({ ...base, count })).toEqual([]);
    expect(wizardMeetings({ ...base, time: '25:00' })).toEqual([]);
    for (const minutes of [0, 10, 481]) expect(wizardMeetings({ ...base, minutes })).toEqual([]);
  });
  it('makes a full 60-week plan on one weekday, days off included (gate b8e9dcd0 code 9)', () => {
    const full = wizardMeetings({ ...base, count: 60 });
    expect(full).toHaveLength(60);
    expect(full.at(-1)?.day).toBe('2028-01-03');
    const withOff = wizardMeetings({ ...base, count: 60, skipDates: ['2026-11-23', '2026-12-28', '2027-01-04'] });
    expect(withOff).toHaveLength(60);
    expect(withOff.at(-1)?.day).toBe('2028-01-24');
  });
});

describe('intensive classes', () => {
  const intensive: WizardSchedule = { ...base, mode: 'intensive', weekdays: [1, 2, 3, 4, 5], count: 5, time: '09:00', minutes: 90, perDay: 2, gapMinutes: 15 };
  it('makes two meetings a day for five weekdays (the Owner example)', () => {
    const meetings = wizardMeetings(intensive);
    expect(meetings).toHaveLength(10);
    expect(meetings.slice(0, 2)).toEqual([{ day: '2026-11-16', time: '09:00', minutes: 90 }, { day: '2026-11-16', time: '10:45', minutes: 90 }]);
    expect([...new Set(meetings.map(m => m.day))]).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20']);
  });
  it('can be one long 180-minute meeting a day, skipping a holiday and the weekend', () => {
    expect(wizardMeetings({ ...intensive, count: 3, perDay: 1, minutes: 180, startDate: '2026-11-19', skipDates: ['2026-11-20'] }))
      .toEqual([{ day: '2026-11-19', time: '09:00', minutes: 180 }, { day: '2026-11-23', time: '09:00', minutes: 180 }, { day: '2026-11-24', time: '09:00', minutes: 180 }]);
  });
  it('refuses a day that would run past midnight or a plan over the meeting limit', () => {
    expect(wizardMeetings({ ...intensive, time: '22:00', perDay: 2 })).toEqual([]);
    expect(wizardMeetings({ ...intensive, count: 31, perDay: 2 })).toEqual([]);
    for (const perDay of [0, 5, 1.5]) expect(wizardMeetings({ ...intensive, perDay })).toEqual([]);
    for (const gapMinutes of [-5, 241, 2.5]) expect(wizardMeetings({ ...intensive, gapMinutes })).toEqual([]);
  });
});

describe('flexible classes', () => {
  const flexible: WizardSchedule = { ...base, mode: 'flexible', weekdays: [], count: 2, slots: [
    { weekday: 6, time: '10:00', minutes: 60 }, { weekday: 2, time: '16:00', minutes: 90 }, { weekday: 6, time: '10:00', minutes: 60 },
  ] };
  it('repeats each pupil slot every week, in date order, with repeated slots kept once', () => {
    expect(wizardMeetings(flexible)).toEqual([
      { day: '2026-11-17', time: '16:00', minutes: 90 },
      { day: '2026-11-21', time: '10:00', minutes: 60 },
      { day: '2026-11-24', time: '16:00', minutes: 90 },
      { day: '2026-11-28', time: '10:00', minutes: 60 },
    ]);
  });
  it('skips holidays and refuses a bad slot or too many meetings', () => {
    expect(wizardMeetings({ ...flexible, skipDates: ['2026-11-21'] }).map(m => m.day)).toEqual(['2026-11-17', '2026-11-24', '2026-11-28']);
    expect(wizardMeetings({ ...flexible, slots: [{ weekday: 7, time: '10:00', minutes: 60 }] })).toEqual([]);
    expect(wizardMeetings({ ...flexible, slots: [{ weekday: 1, time: '9:00', minutes: 60 }] })).toEqual([]);
    expect(wizardMeetings({ ...flexible, slots: [] })).toEqual([]);
    expect(wizardMeetings({ ...flexible, count: 31 })).toEqual([]);
  });
});

describe('starting values', () => {
  it('uses Bangkok today, so a late-evening UTC time already counts as the next day', () => {
    expect(bangkokToday(new Date('2026-11-15T18:30:00Z'))).toBe('2026-11-16');
    expect(bangkokToday(new Date('2026-11-15T16:59:00Z'))).toBe('2026-11-15');
  });
  it('starts next Monday, weekly, 90 minutes, 4 meetings, on the campus most active classes use', () => {
    const draft = defaultWizardDraft('2026-11-13', ['North', 'South', 'North', '', 'South', 'North']);
    expect(draft).toMatchObject({ step: 0, courseId: '', teacherId: '', roomId: '', campus: 'North' });
    expect(draft.schedule).toMatchObject({ mode: 'weekly', startDate: '2026-11-16', weekdays: [1], count: 4, time: '10:00', minutes: 90, perDay: 1, slots: [], skipDates: [] });
  });
  it('never starts today: on a Monday the default is the Monday after', () => {
    expect(defaultWizardDraft('2026-11-16', []).schedule.startDate).toBe('2026-11-23');
  });
  it('leaves the campus empty when no class names one, and breaks ties by name', () => {
    expect(defaultWizardDraft('2026-11-13', []).campus).toBe('');
    expect(defaultWizardDraft('2026-11-13', ['  ', 'South', 'North']).campus).toBe('North');
  });
});

describe('what stops Next', () => {
  const ready = { ...defaultWizardDraft('2026-11-13', ['North']), courseId: 'course-1', teacherId: 'teacher-1', name: 'Class A' };
  const ok = { allowedTeachers: null, clashCount: 0 };
  it('asks for a course and a campus before the schedule', () => {
    expect(stepProblems({ ...ready, courseId: '', campus: ' ' }, 0, ok)).toEqual(['pickCourse', 'pickCampus']);
    expect(stepProblems(ready, 0, ok)).toEqual([]);
  });
  it('needs a schedule that makes at least one meeting', () => {
    expect(stepProblems({ ...ready, schedule: { ...ready.schedule, weekdays: [] } }, 1, ok)).toEqual(['noMeetings']);
    expect(stepProblems(ready, 1, ok)).toEqual([]);
  });
  it('needs a teacher who may teach the course and has no clash', () => {
    expect(stepProblems({ ...ready, teacherId: '' }, 2, ok)).toEqual(['pickTeacher']);
    expect(stepProblems(ready, 2, { allowedTeachers: ['teacher-2'], clashCount: 0 })).toEqual(['teacherNotOnCourse']);
    expect(stepProblems(ready, 2, { allowedTeachers: ['teacher-1'], clashCount: 2 })).toEqual(['teacherClash']);
    expect(stepProblems(ready, 2, ok)).toEqual([]);
  });
  it('waits for the timetable check instead of calling the teacher busy', () => {
    expect(stepProblems(ready, 2, { allowedTeachers: null, clashCount: 0, checked: false })).toEqual(['timetableNotChecked']);
    expect(stepProblems(ready, 3, { allowedTeachers: null, clashCount: 1, checked: false })).toEqual(['teacherClash']);
  });
  it('lets Create run only when every earlier step is clear', () => {
    expect(stepProblems({ ...ready, courseId: '', teacherId: '' }, 3, ok)).toEqual(['pickCourse', 'pickTeacher']);
    expect(stepProblems(ready, 3, ok)).toEqual([]);
  });
});

describe('clash check', () => {
  const meetings = [{ day: '2026-11-16', time: '10:00', minutes: 90 }, { day: '2026-11-23', time: '10:00', minutes: 90 }];
  // 10:00 Bangkok = 03:00 UTC.
  const use = (id: string, start: string, end: string, extra: object) => ({ id, room_id: 'room-9', starts_at: start, ends_at: end, status: 'scheduled', teacher_id: 'teacher-2', ...extra });
  it('names each meeting where the teacher or room is already busy', () => {
    const uses = [use('a', '2026-11-16T04:00:00Z', '2026-11-16T05:00:00Z', { teacher_id: 'teacher-1' }), use('b', '2026-11-23T02:00:00Z', '2026-11-23T03:30:00Z', { room_id: 'room-1' })];
    expect(meetingClashes(uses, meetings, 'teacher-1', 'room-1', true)).toEqual({ state: 'clash', clashes: [
      { day: '2026-11-16', time: '10:00', teacher: true, room: false }, { day: '2026-11-23', time: '10:00', teacher: false, room: true },
    ] });
  });
  it('is clear when busy times only touch the edges or were cancelled', () => {
    const uses = [use('a', '2026-11-16T01:30:00Z', '2026-11-16T03:00:00Z', { teacher_id: 'teacher-1' }), use('b', '2026-11-23T03:00:00Z', '2026-11-23T04:00:00Z', { teacher_id: 'teacher-1', status: 'cancelled' })];
    expect(meetingClashes(uses, meetings, 'teacher-1', 'room-1', true)).toEqual({ state: 'clear', clashes: [] });
  });
  it('catches two meetings of this plan that overlap each other', () => {
    const own = [{ day: '2026-11-21', time: '10:00', minutes: 60 }, { day: '2026-11-21', time: '10:30', minutes: 60 }];
    expect(meetingClashes([], own, 'teacher-1', '', true)).toEqual({ state: 'clash', clashes: [{ day: '2026-11-21', time: '10:30', teacher: true, room: false }] });
  });
  it('never says clear while loading, after a failed load, or when old rows lack the teacher', () => {
    expect(meetingClashes(undefined, meetings, 'teacher-1', '', false).state).toBe('checking');
    expect(meetingClashes(undefined, meetings, 'teacher-1', '', false, true).state).toBe('unavailable');
    const old = [{ id: 'x', room_id: 'room-9', starts_at: '2026-11-16T03:00:00Z', ends_at: '2026-11-16T04:00:00Z', status: 'scheduled' }];
    expect(meetingClashes(old, meetings, 'teacher-1', '', true).state).toBe('checking');
  });
});

describe('half-finished setup comes back', () => {
  const memory = () => { const map = new Map<string, string>(); return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } }; };
  const draft = { ...defaultWizardDraft('2026-11-13', ['North']), step: 2 as const, courseId: 'course-1', teacherId: 'teacher-1' };
  const now = Date.parse('2026-11-13T10:00:00Z');
  it('reads back the same draft for the same person only', () => {
    const store = memory();
    saveWizardDraft(store, 'org-1:admin-1', draft, now);
    expect(readWizardDraft(store, 'org-1:admin-1', now + 60_000)).toEqual(draft);
    expect(readWizardDraft(store, 'org-1:admin-2', now)).toBeNull();
  });
  it('forgets a draft after 7 days, or one that was damaged, and clears it', () => {
    const store = memory();
    saveWizardDraft(store, 'a', draft, now);
    expect(readWizardDraft(store, 'a', now + 8 * 86_400_000)).toBeNull();
    expect(store.map.size).toBe(0);
    for (const bad of ['{', '{"v":1,"savedAt":1,"draft":{"step":9}}', JSON.stringify({ v: 1, savedAt: now, draft: { ...draft, schedule: { ...draft.schedule, mode: 'monthly' } } })]) {
      store.map.set('class-wizard-draft:a', bad);
      expect(readWizardDraft(store, 'a', now)).toBeNull();
      expect(store.map.size).toBe(0);
    }
  });
  it('keeps only draft fields, so nothing else stored by mistake comes back', () => {
    const store = memory();
    saveWizardDraft(store, 'a', { ...draft, password: 'x' } as typeof draft, now);
    expect(store.map.get('class-wizard-draft:a')).not.toContain('password');
    clearWizardDraft(store, 'a');
    expect(store.map.size).toBe(0);
  });
  it('carries on quietly when the browser blocks storage', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(() => saveWizardDraft(blocked, 'a', draft, now)).not.toThrow();
    expect(saveWizardDraft(blocked, 'a', draft, now)).toBe(false);
    expect(saveWizardDraft(memory(), 'a', draft, now)).toBe(true);
    expect(readWizardDraft(blocked, 'a', now)).toBeNull();
  });
});

describe('the clock at the moment of a press (gate 5755dbf1 L1, L2, L7)', () => {
  const oneDay: WizardSchedule = { mode: 'oneDay', startDate: '2026-11-16', weekdays: [], count: 1, time: '10:00', minutes: 90, perDay: 1, gapMinutes: 15, slots: [], skipDates: [] };
  it('reads Bangkok date and time from the real clock', () => {
    expect(bangkokClock(new Date('2026-11-16T17:30:00Z'))).toEqual({ day: '2026-11-17', time: '00:30' });
  });
  it('flags a meeting today only once its start time has passed', () => {
    expect(hasPastMeeting(oneDay, '2026-11-16', '09:59')).toBe(false);
    expect(hasPastMeeting(oneDay, '2026-11-16', '10:01')).toBe(true);
    expect(hasPastMeeting(oneDay, '2026-11-15', '23:00')).toBe(false);
  });
  it('a reopened untouched first day moves to today, or tomorrow when today\'s meeting already started', () => {
    expect(freshStartDay(oneDay, '2026-11-18', '09:00')).toBe('2026-11-18');
    expect(freshStartDay(oneDay, '2026-11-18', '11:00')).toBe('2026-11-19');
  });
  it('knows when an intensive day would run past midnight', () => {
    const intensive: WizardSchedule = { ...oneDay, mode: 'intensive', weekdays: [1, 2, 3, 4, 5], count: 5, time: '21:00', perDay: 2 };
    expect(endsAfterMidnight(intensive)).toBe(true); // 21:00-22:30, break, 22:45-00:15
    expect(endsAfterMidnight({ ...intensive, time: '20:00' })).toBe(false); // last ends 23:15
    expect(endsAfterMidnight({ ...intensive, mode: 'weekly' })).toBe(false);
  });
});

describe('pay preview', () => {
  // Synthetic rate rows shaped like pay_rates; amounts are test values, not real rates.
  const rate = (id: string, valid_from: string, amount: number, extra: object = {}) => ({ id, pay_kind: 'regular', course_level: 'coding-knight', valid_from, amount, per_minutes: 90, confirmed_at: '2026-01-01T00:00:00Z', ...extra });
  const course = { id: 'course-1', revision: 3, default_pay_kind: 'regular', default_course_levels: ['coding-knight'] } as unknown as OperationalCourse;
  const weekly = (minutes: number) => [{ day: '2026-11-16', time: '10:00', minutes }, { day: '2026-11-23', time: '10:00', minutes }];
  it('shows the confirmed rate per meeting, the count and the total', () => {
    expect(payPreview(course, [rate('r1', '2026-01-01', 500)], weekly(90))).toEqual({ state: 'ready', count: 2, total: 1000, lines: [{ each: 500, minutes: 90, count: 2 }], rateFrom: '2026-01-01' });
  });
  it('scales by length the same way session pay does (rounded per meeting)', () => {
    expect(payPreview(course, [rate('r1', '2026-01-01', 500)], weekly(100))).toMatchObject({ total: 1111.12, lines: [{ each: 555.56, minutes: 100, count: 2 }] });
  });
  it('uses the newer rate from the day it starts', () => {
    const preview = payPreview(course, [rate('r1', '2026-01-01', 500), rate('r2', '2026-11-20', 600)], weekly(90));
    expect(preview).toMatchObject({ state: 'ready', total: 1100, lines: [{ each: 500, minutes: 90, count: 1 }, { each: 600, minutes: 90, count: 1 }], rateFrom: '2026-11-20' });
  });
  it('says so plainly instead of guessing when there is no course pay or no confirmed rate', () => {
    expect(payPreview(undefined, [], weekly(90)).state).toBe('noCourse');
    expect(payPreview({ ...course, default_pay_kind: null } as unknown as OperationalCourse, [rate('r1', '2026-01-01', 500)], weekly(90)).state).toBe('noPayKind');
    expect(payPreview(course, [rate('r1', '2026-01-01', 500, { confirmed_at: null })], weekly(90))).toEqual({ state: 'noRate', count: 2, total: null, lines: [], rateFrom: '' });
    expect(payPreview(course, [rate('r1', '2026-11-20', 500)], weekly(90)).state).toBe('noRate');
    expect(payPreview(course, [rate('r1', '2026-01-01', 500)], []).state).toBe('noMeetings');
  });
  // Relief 00:22: pay preview tested for all 4 modes, from each mode's own meeting list.
  it('one-day class: one meeting, paid by its own length', () => {
    const meetings = wizardMeetings({ ...base, mode: 'oneDay', startDate: '2026-11-21', time: '13:30', minutes: 120 });
    expect(payPreview(course, [rate('r1', '2026-01-01', 500)], meetings)).toEqual({ state: 'ready', count: 1, total: 666.67, lines: [{ each: 666.67, minutes: 120, count: 1 }], rateFrom: '2026-01-01' });
  });
  it('intensive class: two a day for five days is ten paid meetings', () => {
    const meetings = wizardMeetings({ ...base, mode: 'intensive', weekdays: [1, 2, 3, 4, 5], count: 5, time: '09:00', minutes: 90, perDay: 2, gapMinutes: 15 });
    expect(payPreview(course, [rate('r1', '2026-01-01', 500)], meetings)).toEqual({ state: 'ready', count: 10, total: 5000, lines: [{ each: 500, minutes: 90, count: 10 }], rateFrom: '2026-01-01' });
  });
  it("flexible class: each pupil's own time is paid by its own length", () => {
    const slots = [{ weekday: 1, time: '10:00', minutes: 90 }, { weekday: 4, time: '16:00', minutes: 60 }];
    const meetings = wizardMeetings({ ...base, mode: 'flexible', count: 2, slots });
    const preview = payPreview(course, [rate('r1', '2026-01-01', 500)], meetings);
    expect(preview).toMatchObject({ state: 'ready', count: 4, total: 1666.66, rateFrom: '2026-01-01' });
    expect(preview.lines).toHaveLength(2);
    expect(preview.lines).toEqual(expect.arrayContaining([{ each: 500, minutes: 90, count: 2 }, { each: 333.33, minutes: 60, count: 2 }]));
  });
});

describe('class name and code', () => {
  const ready = { ...defaultWizardDraft('2026-11-13', ['North']), courseId: 'course-1', teacherId: 'teacher-1', name: 'Scratch Mon 10:00' };
  const ok = { allowedTeachers: null, clashCount: 0 };
  it('starts on our platform with no name or code, and suggests a name from course, weekday and time', () => {
    expect(defaultWizardDraft('2026-11-13', [])).toMatchObject({ name: '', code: '', platform: 'ours' });
    expect(suggestedClassName('Scratch Explorer', { ...ready.schedule }, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])).toBe('Scratch Explorer · Mon 10:00');
    expect(suggestedClassName('Scratch Explorer', { ...ready.schedule, mode: 'oneDay', startDate: '2026-11-21' }, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])).toBe('Scratch Explorer · 2026-11-21');
  });
  it('needs a usable name; the code may be empty but not too long', () => {
    expect(stepProblems({ ...ready, name: '  ' }, 0, ok)).toEqual(['nameMissing']);
    expect(stepProblems({ ...ready, name: 'x'.repeat(101) }, 0, ok)).toEqual(['nameMissing']);
    expect(stepProblems({ ...ready, code: 'y'.repeat(41) }, 0, ok)).toEqual(['codeTooLong']);
    expect(stepProblems({ ...ready, code: '' }, 0, ok)).toEqual([]);
  });
  it('keeps name, code and platform in a saved draft', () => {
    const map = new Map<string, string>(), store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
    const draft = { ...ready, code: 'sc-mon', platform: 'algonova' as const };
    saveWizardDraft(store, 'a', draft, 0);
    expect(readWizardDraft(store, 'a', 0)).toEqual(draft);
  });
});

describe('hand-off to the booking plan', () => {
  it('turns the plan into one booking row per meeting with the chosen teacher and room', () => {
    const draft = { ...defaultWizardDraft('2026-11-13', ['North']), courseId: 'course-1', teacherId: 'teacher-1', roomId: 'room-1' };
    expect(wizardBookingRows(draft)).toEqual([16, 23, 30].map(d => ({ day: `2026-11-${d}`, time: '10:00', minutes: 90, teacher: 'teacher-1', room: 'room-1' }))
      .concat({ day: '2026-12-07', time: '10:00', minutes: 90, teacher: 'teacher-1', room: 'room-1' }));
  });
  it('hands over nothing for a plan that makes no meetings', () => {
    expect(wizardBookingRows({ ...defaultWizardDraft('2026-11-13', []), schedule: { ...defaultWizardDraft('2026-11-13', []).schedule, weekdays: [] } })).toEqual([]);
  });
});

describe('one-day classes', () => {
  it('makes exactly one meeting on the chosen date, whatever the weekly fields say', () => {
    expect(wizardMeetings({ ...base, mode: 'oneDay', startDate: '2026-11-21', weekdays: [], count: 9, time: '13:30', minutes: 120 }))
      .toEqual([{ day: '2026-11-21', time: '13:30', minutes: 120 }]);
  });
  it('makes nothing on a bad date', () => {
    expect(wizardMeetings({ ...base, mode: 'oneDay', startDate: '' })).toEqual([]);
    expect(wizardMeetings({ ...base, mode: 'oneDay', startDate: '2026-02-30' })).toEqual([]);
  });
  // Gate 2dbc910e C/D: One day has no days off. Days off kept from another mode stay in the draft (they come back
  // with that mode, also after a reload) but never remove the one meeting the admin picked.
  it('ignores days off kept from another mode', () => {
    expect(wizardMeetings({ ...base, mode: 'oneDay', startDate: '2026-11-21', time: '13:30', minutes: 120, skipDates: ['2026-11-21'] }))
      .toEqual([{ day: '2026-11-21', time: '13:30', minutes: 120 }]);
  });
});
