import { describe, expect, it } from 'vitest';
import { classWizardEn } from './class-wizard.en';
import { classWizardTh } from './class-wizard.th';
import type { WizardProblem } from '../features/operations/admin-v2/classWizardModel';

const problems: Record<WizardProblem, true> = { pickCourse: true, pickCampus: true, nameMissing: true, codeTooLong: true, noMeetings: true,
  pickTeacher: true, teacherNotOnCourse: true, teacherClash: true, timetableNotChecked: true };
const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : typeof value === 'function' ? [String(value(1, '1'))]
  : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

describe('class wizard words', () => {
  it('has TH and EN words for every problem the rules can raise', () => {
    for (const copy of [classWizardEn, classWizardTh]) expect(Object.keys(copy.problem).sort()).toEqual(Object.keys(problems).sort());
  });
  it('uses plain words only (PLAN_NOW P4: no cadence, bootcamp, cohort, draft or generated code)', () => {
    const text = [...strings(classWizardEn), ...strings(classWizardTh)].join('\n').toLowerCase();
    for (const word of ['cadence', 'bootcamp', 'cohort', 'draft', 'generated code']) expect(text).not.toContain(word);
  });
  it('gives every Thai string real Thai text, not a copy of the English', () => {
    const en = strings(classWizardEn), th = strings(classWizardTh);
    expect(th).toHaveLength(en.length);
    th.forEach((line, i) => { if (!/^(Algonova|sc-)/.test(en[i])) expect(line).not.toBe(en[i]); });
  });
});
