import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import { classAttention } from './classAttention';

const classes = [
  { id: 'ok', status: 'active', teacher_id: 't1', starts_on: '2026-11-01' },
  { id: 'late', status: 'active', starts_on: '2026-12-01' },
  { id: 'early', status: 'active', teacher_id: 't1', starts_on: '2026-10-01' },
  { id: 'review', status: 'paused', teacher_id: 't1', needs_admin_review: true, starts_on: '2027-01-01' },
  { id: 'gone', status: 'active', declined_at: '2026-10-01T00:00:00Z' },
  { id: 'old', status: 'archived' },
];
const data = (catalog: boolean) => ({
  class_members: [{ class_id: 'ok' }, { class_id: 'review' }],
  courses: [], class_courses: [],
  class_operational_courses: [{ class_id: 'ok', course_id: 'c1' }, { class_id: 'review', course_id: 'c1' }, { class_id: 'early', course_id: 'c1' }],
  ...(catalog ? { operational_courses: [{ id: 'c1', name: 'Demo course' }] } : {}),
}) as unknown as OpsData;

describe('classAttention', () => {
  it('puts review first, then start date, and skips declined, archived and complete classes', () => {
    expect(classAttention(classes, data(true)).map(a => [a.row.id, a.problems]))
      .toEqual([['review', ['review']], ['early', ['pupils']], ['late', ['teacher', 'pupils', 'course']]]);
  });
  it('does not claim "no course" without the course catalog', () => {
    expect(classAttention(classes, data(false)).find(a => a.row.id === 'late')?.problems).toEqual(['teacher', 'pupils']);
  });
});
