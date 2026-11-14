import { describe, expect, it } from 'vitest';
import { createWizardClass, failureWordsKey, issueWords, noteWords, wizardCreateArgs, type CreateRpc } from './classWizardCreate';
import { classWizardEn } from '../../../i18n/class-wizard.en';
import { classWizardTh } from '../../../i18n/class-wizard.th';
import { defaultWizardDraft, type WizardDraft } from './classWizardModel';
import type { OperationalCourse } from '../operationalCourses';

// P4·B "Create" (GPT). One server call, create_class_with_meetings, makes the class and every meeting
// at once. The ids are made once per attempt and reused on every retry, so a lost reply never makes two classes.
const ids = { request: '7a0c2a43-2a4e-4c55-9d43-6c8d2f0e0001', classId: '7a0c2a43-2a4e-4c55-9d43-6c8d2f0e0002' };
const course = { id: 'course-1', revision: 3, default_pay_kind: 'regular', default_course_levels: ['coding-knight'] } as unknown as OperationalCourse;
const ready: WizardDraft = { ...defaultWizardDraft('2026-11-13', ['North']), courseId: 'course-1', campus: ' North ', name: '  Scratch · Mon 10:00 ', code: ' SC-Mon ', teacherId: 'teacher-1', roomId: 'room-1' };
const at = (day: string, time: string) => new Date(`${day}T${time}:00+07:00`).toISOString();

describe('what the Create button sends', () => {
  it('weekly: the class fields, the course pay default and one row per meeting with the chosen teacher and room', () => {
    expect(wizardCreateArgs(ready, course, ids)).toEqual({
      p_request: ids.request, p_class: ids.classId, p_name: 'Scratch · Mon 10:00', p_code: 'sc-mon', p_branch: 'North', p_platform: 'ours',
      p_teacher: 'teacher-1', p_course: 'course-1', p_room: 'room-1', p_mode: 'weekly', p_pay_kind: null, p_course_levels: ['coding-knight'],
      p_meetings: ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'].map(day => ({ starts_at: at(day, '10:00'), minutes: 90, teacher_id: 'teacher-1', room_id: 'room-1' })),
    });
  });
  it('one day: a single meeting on that date', () => {
    const draft = { ...ready, schedule: { ...ready.schedule, mode: 'oneDay' as const, startDate: '2026-11-21', time: '13:30', minutes: 120 } };
    expect(wizardCreateArgs(draft, course, ids)).toMatchObject({ p_mode: 'oneDay', p_meetings: [{ starts_at: at('2026-11-21', '13:30'), minutes: 120 }] });
  });
  it('intensive: two a day for five days, in time order (the Owner example)', () => {
    const draft = { ...ready, schedule: { ...ready.schedule, mode: 'intensive' as const, weekdays: [1, 2, 3, 4, 5], count: 5, time: '09:00', perDay: 2, gapMinutes: 15 } };
    const args = wizardCreateArgs(draft, course, ids)!;
    expect(args.p_mode).toBe('intensive');
    expect(args.p_meetings.map(m => m.starts_at)).toEqual(['16', '17', '18', '19', '20'].flatMap(d => [at(`2026-11-${d}`, '09:00'), at(`2026-11-${d}`, '10:45')]));
  });
  it("flexible: each pupil's own weekly time, its own length, in time order", () => {
    const slots = [{ weekday: 4, time: '16:00', minutes: 60 }, { weekday: 1, time: '10:00', minutes: 90 }];
    const draft = { ...ready, schedule: { ...ready.schedule, mode: 'flexible' as const, count: 2, slots } };
    expect(wizardCreateArgs(draft, course, ids)!.p_meetings.map(m => [m.starts_at, m.minutes])).toEqual([
      [at('2026-11-16', '10:00'), 90], [at('2026-11-19', '16:00'), 60], [at('2026-11-23', '10:00'), 90], [at('2026-11-26', '16:00'), 60],
    ]);
  });
  it('no room and no code are sent as empty (null), and the other platform is kept', () => {
    expect(wizardCreateArgs({ ...ready, roomId: '', code: '  ', platform: 'algonova' }, course, ids)).toMatchObject({ p_room: null, p_code: null, p_platform: 'algonova', p_meetings: expect.arrayContaining([expect.objectContaining({ room_id: null })]) });
  });
  it('a course with no pay default sends a plain regular choice with no levels, never a made-up level', () => {
    const plain = { ...course, default_pay_kind: null, default_course_levels: [] } as unknown as OperationalCourse;
    expect(wizardCreateArgs(ready, plain, ids)).toMatchObject({ p_pay_kind: 'regular', p_course_levels: [] });
  });
  it('sends nothing when the plan is not ready (no course, teacher, name or meetings)', () => {
    expect(wizardCreateArgs(ready, undefined, ids)).toBeNull();
    expect(wizardCreateArgs({ ...ready, teacherId: '' }, course, ids)).toBeNull();
    expect(wizardCreateArgs({ ...ready, name: ' ' }, course, ids)).toBeNull();
    expect(wizardCreateArgs({ ...ready, schedule: { ...ready.schedule, weekdays: [] } }, course, ids)).toBeNull();
  });
});

describe('what the Create button hears back', () => {
  const args = wizardCreateArgs(ready, course, ids)!;
  const rpc = (reply: { data?: unknown; error?: unknown } | Error): CreateRpc => async (name, sent) => {
    expect(name).toBe('create_class_with_meetings');
    expect(sent).toBe(args);
    if (reply instanceof Error) throw reply;
    return { data: reply.data ?? null, error: reply.error ?? null };
  };
  it('created: the new class and its meetings', async () => {
    const sessionIds = ['s1', 's2', 's3', 's4'];
    const data = { created: true, class_id: ids.classId, session_ids: sessionIds, count: 4, warnings: [{ row: 0, reason: 'travel' }] };
    expect(await createWizardClass(rpc({ data }), args)).toEqual({ state: 'created', classId: ids.classId, sessionIds, count: 4, warnings: [{ row: 0, reason: 'travel' }] });
  });
  it('a "created" reply with fewer meetings than were sent is not trusted', async () => {
    expect(await createWizardClass(rpc({ data: { created: true, class_id: ids.classId, session_ids: ['s1'], count: 1 } }), args)).toEqual({ state: 'failed', code: '', uncertain: true });
  });
  it('a clash found at Create: nothing was made, and each problem says which meeting', async () => {
    const data = { created: false, issues: [{ row: 1, reason: 'teacher-conflict' }, { row: null, reason: 'code-taken' }], warnings: [] };
    expect(await createWizardClass(rpc({ data }), args)).toEqual({ state: 'issues', issues: data.issues, warnings: [] });
  });
  it('a database refusal is final: nothing was made, the same ids may be sent again', async () => {
    expect(await createWizardClass(rpc({ error: { code: '23P01', message: 'Booking conflicts' } }), args)).toEqual({ state: 'failed', code: '23P01', uncertain: false });
    expect(await createWizardClass(rpc({ error: { code: '40001', message: 'Request already used' } }), args)).toEqual({ state: 'failed', code: '40001', uncertain: false });
  });
  it('a lost reply is uncertain: send the same ids again and the server answers with the class it already made', async () => {
    expect(await createWizardClass(rpc(new Error('network down')), args)).toEqual({ state: 'failed', code: '', uncertain: true });
    expect(await createWizardClass(rpc({ error: { code: '08006', message: 'connection failure' } }), args)).toEqual({ state: 'failed', code: '08006', uncertain: true });
    expect(await createWizardClass(rpc({ error: { message: 'Failed to fetch' } }), args)).toEqual({ state: 'failed', code: '', uncertain: true });
  });
  it('a reply it cannot read is treated as uncertain, never as success', async () => {
    expect(await createWizardClass(rpc({ data: { created: true, class_id: 'other-class', session_ids: [], count: 0 } }), args)).toEqual({ state: 'failed', code: '', uncertain: true });
    expect(await createWizardClass(rpc({ data: null }), args)).toEqual({ state: 'failed', code: '', uncertain: true });
  });
});

describe('which words a Create answer shows', () => {
  it('a known reason or note shows its own words', () => {
    expect(issueWords(classWizardEn.createIssue.reasons, 'room-conflict')).toBe(classWizardEn.createIssue.reasons['room-conflict']);
    expect(noteWords(classWizardEn.createIssue.notes, 'branch-unknown')).toBe(classWizardEn.createIssue.notes['branch-unknown']);
    expect(noteWords(classWizardTh.createIssue.notes, 'travel')).toBe(classWizardTh.createIssue.notes.travel);
  });
  it('an empty, unknown or built-in name falls back to "other", never to blank or a function', () => {
    for (const reason of ['', 'mix-branch', 'teacher-overlap', 'constructor', 'toString', '__proto__']) {
      expect(issueWords(classWizardEn.createIssue.reasons, reason)).toBe(classWizardEn.createIssue.reasons.other);
      expect(noteWords(classWizardTh.createIssue.notes, reason)).toBe(classWizardTh.createIssue.notes.other);
    }
  });
  it('a failed Create: unsure first, then a bad plan (22023) sends you to Schedule, anything else says try again', () => {
    expect(failureWordsKey({ state: 'failed', code: '22023', uncertain: false })).toBe('createPlanInvalid');
    expect(failureWordsKey({ state: 'failed', code: '', uncertain: true })).toBe('createUncertain');
    expect(failureWordsKey({ state: 'failed', code: '22023', uncertain: true })).toBe('createUncertain');
    expect(failureWordsKey({ state: 'failed', code: '23P01', uncertain: false })).toBe('createFailed');
  });
});
