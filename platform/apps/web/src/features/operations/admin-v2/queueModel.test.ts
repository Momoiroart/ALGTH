import { expect, it, vi } from 'vitest';
import type { RegistrationRow } from '../registrations/api';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
import { classChoices, listWaitingSlips, unplacedPupils } from './queueModel';

const child = (nickname: string, linked: string | null) => ({ position: 1, nickname, birth_year: 2016, linked_student_id: linked });
const row = (course_id: string | null, children: ReturnType<typeof child>[]) => ({ id: `r-${course_id}`, linked_parent_id: 'p1', course_id, course: course_id && `Course ${course_id}`, children }) as unknown as RegistrationRow;
const data = {
  classes: [{ id: 'c1', status: 'active', code: 'B', name: 'b', branch: 'Sathorn' }, { id: 'c2', status: 'active', code: 'A', name: 'a', branch: null }, { id: 'c3', status: 'archived', code: 'Z', name: 'z', branch: null }],
  class_members: [{ class_id: 'c1', student_id: 's1' }, { class_id: 'c3', student_id: 's2' }],
  class_courses: [{ class_id: 'c1', course_id: 'py' }],
  profiles: [{ id: 's2', display_name: 'Ploy' }],
} as never;

it('lists linked pupils with no active class once, using their profile name', () => {
  const pupils = unplacedPupils([row('py', [child('Ann', 's1'), child('P', 's2'), child('Unlinked', null)]), row(null, [child('P again', 's2')])], data);
  expect(pupils).toEqual([{ studentId: 's2', name: 'Ploy', courseId: 'py', course: 'Course py', registrationId: 'r-py', parentId: 'p1', position: 1 }]);
});

it('offers active classes only, the ones teaching the course first', () => {
  expect(classChoices('py', data)).toEqual([{ id: 'c1', label: 'B · Sathorn', match: true }, { id: 'c2', label: 'A', match: false }]);
  expect(classChoices(null, data).map(c => c.id)).toEqual(['c2', 'c1']);
});

it('loads waiting slips for all the classes in one call', async () => {
  rpc.mockResolvedValueOnce({ data: { rows: [{ id: 'a' }], total: 1 }, error: null });
  expect(await listWaitingSlips(['c1', 'c2'])).toEqual([{ id: 'a' }]);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith('list_pending_payment_slips', { p_classes: ['c1', 'c2'] });
  rpc.mockResolvedValueOnce({ data: null, error: { code: '42501' } });
  await expect(listWaitingSlips(['c1'])).rejects.toEqual({ code: '42501' });
});
