import { expect, it } from 'vitest';
import type { AdminSlip } from '../../slips/api';
import type { RegistrationRow } from '../registrations/api';
import { classChoices, unplacedPupils, waitingFirst } from './queueModel';

const child = (nickname: string, linked: string | null) => ({ position: 1, nickname, birth_year: 2016, linked_student_id: linked });
const row = (course_id: string | null, children: ReturnType<typeof child>[]) => ({ course_id, course: course_id && `Course ${course_id}`, children }) as unknown as RegistrationRow;
const data = {
  classes: [{ id: 'c1', status: 'active', code: 'B', name: 'b', branch: 'Sathorn' }, { id: 'c2', status: 'active', code: 'A', name: 'a', branch: null }, { id: 'c3', status: 'archived', code: 'Z', name: 'z', branch: null }],
  class_members: [{ class_id: 'c1', student_id: 's1' }, { class_id: 'c3', student_id: 's2' }],
  class_courses: [{ class_id: 'c1', course_id: 'py' }],
  profiles: [{ id: 's2', display_name: 'Ploy' }],
} as never;

it('lists linked pupils with no active class once, using their profile name', () => {
  const pupils = unplacedPupils([row('py', [child('Ann', 's1'), child('P', 's2'), child('Unlinked', null)]), row(null, [child('P again', 's2')])], data);
  expect(pupils).toEqual([{ studentId: 's2', name: 'Ploy', courseId: 'py', course: 'Course py' }]);
});

it('offers active classes only, the ones teaching the course first', () => {
  expect(classChoices('py', data)).toEqual([{ id: 'c1', label: 'B · Sathorn', match: true }, { id: 'c2', label: 'A', match: false }]);
  expect(classChoices(null, data).map(c => c.id)).toEqual(['c2', 'c1']);
});

it('keeps only submitted slips, oldest upload first', () => {
  const slip = (id: string, status: string, uploaded_at: string) => ({ id, status, uploaded_at }) as AdminSlip;
  expect(waitingFirst([slip('a', 'submitted', '2026-10-02T00:00Z'), slip('b', 'accepted', '2026-10-01T00:00Z'), slip('c', 'submitted', '2026-10-01T00:00Z')]).map(s => s.id)).toEqual(['c', 'a']);
});
