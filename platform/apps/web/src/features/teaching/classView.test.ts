import { describe, expect, it, vi } from 'vitest';
import { loadClassStepCounts, mapClassStepCounts, meetingLesson, showToClassHref } from './classView';
import type { OpsData, Row } from '../operations/useOps';

describe('class_step_counts reply (14a)', () => {
  it('maps the counts of a class of 4 or more', () => {
    expect(mapClassStepCounts({ lesson_id: 'L', class_size: 4, hidden: false, steps: [{ step_id: 'code', finished: 2 }, { step_id: 'pick', finished: 0 }] }))
      .toEqual({ lessonId: 'L', classSize: 4, hidden: false, steps: [{ stepId: 'code', finished: 2 }, { stepId: 'pick', finished: 0 }] });
  });
  it('is null when the meeting has no lesson', () => {
    expect(mapClassStepCounts({ lesson_id: null, class_size: 5, hidden: false, steps: [] })).toBeNull();
  });
  it('never keeps a count for a hidden (under 4) class, whatever arrives', () => {
    expect(mapClassStepCounts({ lesson_id: 'L', class_size: 3, hidden: true, steps: [{ step_id: 'pick', finished: 3 }] }))
      .toEqual({ lessonId: 'L', classSize: 3, hidden: true, steps: [] });
  });
  it.each([null, [], 'x', { lesson_id: 'L', class_size: -1, hidden: false, steps: [] }, { lesson_id: 'L', class_size: 4, hidden: 'no', steps: [] },
    { lesson_id: 'L', class_size: 4, hidden: false, steps: [{ step_id: 'pick', finished: 1.5 }] }, { lesson_id: 'L', class_size: 4, hidden: false, steps: [null] }])(
    'throws on a malformed reply %#', raw => expect(() => mapClassStepCounts(raw)).toThrow());
  it('calls the RPC with the meeting id and throws on a refusal', async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: { lesson_id: 'L', class_size: 4, hidden: false, steps: [] }, error: null })
      .mockResolvedValueOnce({ data: null, error: { code: '42501' } });
    const client = { rpc } as never;
    await expect(loadClassStepCounts(client, 's1')).resolves.toMatchObject({ lessonId: 'L' });
    expect(rpc).toHaveBeenCalledWith('class_step_counts', { p_session_id: 's1' });
    await expect(loadClassStepCounts(client, 's1')).rejects.toThrow('class_step_counts');
  });
});

describe('the meeting lesson, mirroring the server rule', () => {
  const org = 'o';
  const lessons = [
    { id: 'a', org_id: org, course_id: 'k', module_id: 'm1', sort_order: 9 },
    { id: 'b', org_id: org, course_id: 'k', module_id: 'm2', sort_order: 1 },
    { id: 'c', org_id: org, course_id: 'k', module_id: 'm2', sort_order: 2 },
  ];
  const modules = [{ id: 'm1', org_id: org, course_id: 'k', sort_order: 1 }, { id: 'm2', org_id: org, course_id: 'k', sort_order: 2 }];
  const session: Row = { id: 's', org_id: org, class_id: 'x', starts_at: '2026-11-10T03:00:00Z' };
  const lessonFor = (access: Row[]) => meetingLesson(session, { class_lesson_access: access, lessons, modules } as unknown as OpsData);
  const open = (lesson_id: string, open_at: string | null = null, more: Row = {}) => ({ org_id: org, class_id: 'x', lesson_id, state: 'open', open_at, ...more });

  it('takes the furthest module, then the furthest lesson', () => {
    expect(lessonFor([open('a'), open('b'), open('c')])).toBe('c');
  });
  it('a dated opening beats an always-open lesson; the latest dated opening wins', () => {
    expect(lessonFor([open('c'), open('a', '2026-11-01T00:00:00Z')])).toBe('a');
    expect(lessonFor([open('a', '2026-11-01T00:00:00Z'), open('b', '2026-11-09T00:00:00+07:00')])).toBe('b');
  });
  it('skips lessons that open after the meeting starts, locked or hidden lessons and other classes', () => {
    expect(lessonFor([open('c', '2026-11-10T03:00:01Z'), open('a', null, { state: 'locked' }), open('b', null, { class_id: 'y' })])).toBeNull();
    expect(lessonFor([open('c', '2026-11-10T10:00:00+07:00')])).toBe('c');
  });
  it('skips a lesson whose row is not loaded, as the server join would', () => {
    expect(lessonFor([open('zz')])).toBeNull();
  });
  it('links the full-screen view with the meeting and its lesson', () => {
    expect(showToClassHref('s 1', 'L/2')).toBe('/teach/show/s%201?lesson=L%2F2');
  });
});
