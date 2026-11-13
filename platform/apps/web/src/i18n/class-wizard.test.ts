import { describe, expect, it } from 'vitest';
import { classWizardEn } from './class-wizard.en';
import { classWizardTh } from './class-wizard.th';
import type { WizardProblem } from '../features/operations/admin-v2/classWizardModel';
import type { WizardDefaults } from '../features/operations/admin-v2/classWizardDefaults';

const problems: Record<WizardProblem, true> = { pickCourse: true, pickCampus: true, nameMissing: true, codeTooLong: true, noMeetings: true,
  pickTeacher: true, teacherNotOnCourse: true, teacherClash: true, timetableNotChecked: true };
const fromCampus: Record<WizardDefaults['from']['campus'], true> = { mostUsed: true, none: true };
const fromCount: Record<WizardDefaults['from']['count'], true> = { pastClasses: true, standard: true };
const fromTeacher: Record<WizardDefaults['from']['teacher'], true> = { free: true, checking: true, notChecked: true, noneFree: true, pickCourse: true };
// Every created:false reason create_class_with_meetings can answer for a wizard plan: its own class checks
// (migration 20261114010000) plus prepare_session_batch's per-meeting checks (20261010150000) for rows with
// no mixed pay and no room sharing, which the wizard never sends. 'other' covers anything new.
const createReasons = ['teacher-unavailable', 'teacher-ineligible', 'course-unavailable', 'room-unavailable', 'code-taken',
  'cutover', 'pay-locked', 'teacher-conflict', 'room-conflict', 'batch-teacher', 'batch-room', 'other'];
const createNotes = ['travel', 'other'];

const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : typeof value === 'function' ? [String(value(1, '1', 1))]
  : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
/** Every key path with what sits there (text, words-with-numbers function and its argument count, or list length). */
const shape = (value: unknown, path = ''): string[] =>
  typeof value === 'string' ? [`${path}:text`]
    : typeof value === 'function' ? [`${path}:fn/${value.length}`]
      : Array.isArray(value) ? [`${path}:list/${value.length}`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))]
        : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k))
          : [`${path}:${typeof value}`];

describe('class wizard words', () => {
  it('has the same keys in Thai and English, each the same kind, and no empty line', () => {
    expect(shape(classWizardTh)).toEqual(shape(classWizardEn));
    for (const line of [...strings(classWizardEn), ...strings(classWizardTh)]) expect(line.trim()).not.toBe('');
  });
  it('has TH and EN words for every problem the rules can raise', () => {
    for (const copy of [classWizardEn, classWizardTh]) expect(Object.keys(copy.problem).sort()).toEqual(Object.keys(problems).sort());
  });
  it('says where every filled-in answer came from', () => {
    for (const copy of [classWizardEn, classWizardTh]) {
      expect(Object.keys(copy.from.campus).sort()).toEqual(Object.keys(fromCampus).sort());
      expect(Object.keys(copy.from.count).sort()).toEqual(Object.keys(fromCount).sort());
      expect(Object.keys(copy.from.teacher).sort()).toEqual(Object.keys(fromTeacher).sort());
    }
    expect(classWizardEn.from.count.pastClasses(3)).toBe('Filled from past classes (3 earlier rounds of this course)');
    expect(classWizardTh.from.count.pastClasses(3)).toContain('3');
    expect(classWizardEn.from.schedule('Mon 16 Nov', '10:00', 90)).toBe('Filled in: weekly, from Mon 16 Nov at 10:00, 90 minutes');
  });
  it('explains every reason Create can refuse a plan, and every note after it worked', () => {
    for (const copy of [classWizardEn, classWizardTh]) {
      expect(Object.keys(copy.createIssue.reasons).sort()).toEqual([...createReasons].sort());
      expect(Object.keys(copy.createIssue.notes).sort()).toEqual([...createNotes].sort());
    }
    expect(classWizardEn.createIssue.meeting(2)).toBe('Meeting 2');
    expect(classWizardTh.createIssue.meeting(2)).toBe('ครั้งที่ 2');
  });
  it('has the done screen with one big "Add pupils" button (PLAN_NOW P4, 13 Nov)', () => {
    expect(classWizardEn.done.addPupils).toBe('Add pupils');
    expect(classWizardTh.done.addPupils).toBe('เพิ่มนักเรียน');
  });
  it('uses plain words only (PLAN_NOW P4: no cadence, bootcamp, cohort, draft or generated code)', () => {
    const text = [...strings(classWizardEn), ...strings(classWizardTh)].join('\n').toLowerCase();
    for (const word of ['cadence', 'bootcamp', 'cohort', 'draft', 'generated code']) expect(text).not.toContain(word);
  });
  it('gives every Thai string real Thai text, not a copy of the English', () => {
    const en = strings(classWizardEn), th = strings(classWizardTh);
    expect(th).toHaveLength(en.length);
    th.forEach((line, i) => { if (!/^(Algonova|sc-)/.test(en[i])) expect(line).not.toBe(en[i]); });
    th.forEach((line, i) => { if (!/^(Algonova|sc-)/.test(en[i])) expect(line).toMatch(/[฀-๿]/); });
  });
});
