import type { Row } from './useOps';
import { bangkokDay } from './calendarModel';

const target = (row: Row) => row.class_target_teacher_id ?? row.teacher_id;
export function classTeacherAt(row: Row, day = bangkokDay(Date.now())): string | null {
  return row.teacher_effective_from > day ? row.previous_teacher_id ?? null : target(row) ?? null;
}

/** Presentation only; database functions enforce the same effective-date rule. */
export function hasClassTeacherAccess(row: Row, actor: string | undefined, day = bangkokDay(Date.now())): boolean {
  return !!actor && (actor === target(row) || (row.teacher_effective_from > day && actor === row.previous_teacher_id));
}

export function presentClassTeacher(row: Row, day = bangkokDay(Date.now())): Row {
  if (!row.teacher_effective_from) return row;
  return { ...row, class_target_teacher_id: target(row), teacher_id: classTeacherAt(row, day) };
}

export function classTeacherEdit(row: Row, chosen: string | null): Row {
  if (chosen === (row.teacher_id ?? null)) return { teacher_id: target(row) ?? null };
  return { teacher_id: chosen, ...(Object.hasOwn(row, 'teacher_effective_from')
    ? { previous_teacher_id: null, teacher_effective_from: null } : {}) };
}
