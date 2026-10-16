import { describe, expect, it } from 'vitest';
import { classTeacherAt, hasClassTeacherAccess, presentClassTeacher, classTeacherEdit } from './classTeacherAccess';

describe('dated class teacher handover', () => {
  const row = { teacher_id: 'next', previous_teacher_id: 'old', teacher_effective_from: '2026-11-01' };
  it('keeps the old default before the date and gives both teachers preparation access', () => {
    expect(classTeacherAt(row, '2026-10-31')).toBe('old');
    for (const actor of ['old', 'next']) expect(hasClassTeacherAccess(row, actor, '2026-10-31')).toBe(true);
    expect(hasClassTeacherAccess(row, 'other', '2026-10-31')).toBe(false);
  });
  it('switches at the Bangkok date and removes old class access', () => {
    expect(classTeacherAt(row, '2026-11-01')).toBe('next');
    expect(hasClassTeacherAccess(row, 'old', '2026-11-01')).toBe(false);
    expect(hasClassTeacherAccess(row, 'next', '2026-11-01')).toBe(true);
  });
  it('preserves the target when presenting the current teacher', () => {
    const presented = presentClassTeacher(row, '2026-10-31');
    expect(presented.teacher_id).toBe('old');
    expect(presented.class_target_teacher_id).toBe('next');
    expect(classTeacherEdit(presented, 'old')).toEqual({teacher_id:'next'});
    expect(classTeacherEdit(presented, 'third')).toEqual({teacher_id:'third',previous_teacher_id:null,teacher_effective_from:null});
    expect(classTeacherAt(presented, '2026-11-01')).toBe('next');
    expect(hasClassTeacherAccess(presented, 'next', '2026-10-31')).toBe(true);
  });
  it('leaves an unassigned class without a default until its handover date', () => {
    expect(classTeacherAt({...row,previous_teacher_id:null}, '2026-10-31')).toBeNull();
  });
});
