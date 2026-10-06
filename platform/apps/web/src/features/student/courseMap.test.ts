import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { childClasses, childClassMembers } from '../family/FamilyPage';
import { courseMapClasses, courseMapProgress, learnsElsewhere } from './courseMap';
import { AlgonovaLink, EmptyCourseMap } from './LearnsElsewhere';

type Result = { data: unknown; error: { code: string } | null };
// Records the PostgREST queries a builder makes and answers each one with the next queued result, without a network
// or database.
function fakeClient(results: Result[] = []) {
  const calls: unknown[][] = [];
  const client = { from: (table: string) => {
    calls.push(['from', table]);
    const chain: Record<string, unknown> = {};
    for (const name of ['select', 'eq', 'in']) chain[name] = (...args: unknown[]) => { calls.push([name, ...args]); return chain; };
    chain.then = (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(results.shift() ?? { data: [], error: null }).then(resolve, reject);
    return chain;
  } };
  return { calls, client: client as never };
}
const withPlatform = [['from', 'classes'], ['select', 'id,name,learning_platform,branch'], ['in', 'status', ['active', 'paused']]];
const here = { id: 'c1', name: 'Test Class 1', learning_platform: 'ours' };
const algonova = { id: 'c2', name: 'Test Class 2', learning_platform: 'algonova' };

describe('the course map lists only classes that learn here', () => {
  it('asks for active or paused classes with their platform; only classes that learn here feed the map', async () => {
    const { calls, client } = fakeClient([{ data: [here, algonova], error: null }]);
    expect(await courseMapClasses(client)).toEqual({ error: null, here: [{ id: 'c1', name: 'Test Class 1' }], elsewhere: [{ id: 'c2', name: 'Test Class 2' }] });
    expect(calls).toEqual(withPlatform);
  });
  it('keeps a pupil whose only class is on learn.algonova.id apart from one with no class (R15a #8)', async () => {
    const { client } = fakeClient([{ data: [algonova], error: null }]);
    expect(await courseMapClasses(client)).toEqual({ error: null, here: [], elsewhere: [{ id: 'c2', name: 'Test Class 2' }] });
  });
  it('still loads on a backend without the learning_platform column (42703): every class there learns here', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42703' } }, { data: [{ id: 'c1', name: 'Test Class 1' }], error: null }]);
    expect(await courseMapClasses(client)).toEqual({ error: null, here: [{ id: 'c1', name: 'Test Class 1' }], elsewhere: [] });
    expect(calls).toEqual([...withPlatform, ['from', 'classes'], ['select', 'id,name'], ['in', 'status', ['active', 'paused']]]);
  });
  it('keeps each class’s own branch when it was read (My schedule colours a meeting with no room by it)', async () => {
    const { client } = fakeClient([{ data: [{ ...here, branch: 'Online' }, { ...algonova, branch: '' }], error: null }]);
    expect(await courseMapClasses(client)).toStrictEqual({ error: null, here: [{ id: 'c1', name: 'Test Class 1', branch: 'Online' }], elsewhere: [{ id: 'c2', name: 'Test Class 2', branch: '' }] });
    // An older backend has neither column: the classes carry no branch key at all.
    const older = fakeClient([{ data: null, error: { code: '42703' } }, { data: [{ id: 'c1', name: 'Test Class 1' }], error: null }]);
    expect(await courseMapClasses(older.client)).toStrictEqual({ error: null, here: [{ id: 'c1', name: 'Test Class 1' }], elsewhere: [] });
  });
  it('keeps any other error, so the page still reports it', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42501' } }]);
    expect(await courseMapClasses(client)).toEqual({ error: { code: '42501' }, here: [], elsewhere: [] });
    expect(calls).toEqual(withPlatform);
  });
});

// The clean-retry review's P2: before migration 20261005140000 there is no clean_retry_at (42703); the map still loads.
describe('the course map reads lesson progress with the clean retry mark when the backend has it', () => {
  const asked = (columns: string) => [['from', 'lesson_progress'], ['select', columns], ['eq', 'student_id', 'synthetic-student']];
  const done = { lesson_id: 'l1', status: 'completed', answer_revealed: true };
  it('asks for clean_retry_at with the rest', async () => {
    const { calls, client } = fakeClient([{ data: [{ ...done, clean_retry_at: null }], error: null }]);
    expect(await courseMapProgress(client, 'synthetic-student')).toEqual({ data: [{ ...done, clean_retry_at: null }], error: null });
    expect(calls).toEqual(asked('lesson_id,status,answer_revealed,clean_retry_at'));
  });
  it('without the column (42703) asks again without it: no lesson has a clean retry there', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42703' } }, { data: [done], error: null }]);
    expect(await courseMapProgress(client, 'synthetic-student')).toEqual({ data: [done], error: null });
    expect(calls).toEqual([...asked('lesson_id,status,answer_revealed,clean_retry_at'), ...asked('lesson_id,status,answer_revealed')]);
  });
  it('keeps any other error, so the map still reports it', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42501' } }]);
    expect(await courseMapProgress(client, 'synthetic-student')).toEqual({ data: null, error: { code: '42501' } });
    expect(calls).toEqual(asked('lesson_id,status,answer_revealed,clean_retry_at'));
  });
});

// R15a #8: a pupil with a login whose only classes learn on learn.algonova.id was told "a lesson is coming".
describe('an empty course map says where the lessons are', () => {
  const lesson = { id: 'l1', slug: 'find-the-platform', title: { en: 'Find the platform' }, courseId: 'luau', moduleId: 'm1', sortOrder: 1, state: 'ready' as const };
  const onlyAlgonova = { classes: [], elsewhere: [{ id: 'c2', name: 'Test Class 2' }], lessons: [] };
  const classHere = { classes: [{ id: 'c1', name: 'Test Class 1', courseIds: [] }], elsewhere: onlyAlgonova.elsewhere, lessons: [] };
  const noClass = { classes: [], elsewhere: [], lessons: [] };
  it('learns elsewhere only when no class learns here and nothing is open', () => {
    expect(learnsElsewhere(onlyAlgonova)).toBe(true);
    expect(learnsElsewhere(classHere)).toBe(false);
    expect(learnsElsewhere(noClass)).toBe(false);
    expect(learnsElsewhere({ ...onlyAlgonova, lessons: [lesson] })).toBe(false);
  });
  it('shows the learn.algonova.id note, with a link out that says it opens a new tab (EN and TH)', () => {
    for (const t of [studentEn, studentTh]) {
      const html = renderToStaticMarkup(createElement(EmptyCourseMap, { map: onlyAlgonova, t }));
      expect(html).toContain(t.elsewhereTitle);
      expect(html).toContain(t.elsewhereBody);
      expect(html).toContain(`href="https://learn.algonova.id/" target="_blank" rel="noopener noreferrer">${t.elsewhereLink}`);
      expect(html).toContain(`<span class="elsewhere-sr"> (${t.newTab})</span>`);
      expect(html).not.toContain(t.noLessons);
    }
    expect(studentEn.elsewhereTitle).toBe('Your class learns on learn.algonova.id');
    expect(studentTh.elsewhereTitle).toBe('ชั้นเรียนนี้เรียนบน learn.algonova.id');
  });
  it('keeps "a lesson is coming" for a class here with nothing open yet, or no class at all', () => {
    for (const map of [classHere, noClass]) {
      for (const t of [studentEn, studentTh]) {
        expect(renderToStaticMarkup(createElement(EmptyCourseMap, { map, t }))).toBe(`<div class="data-state" role="status"><p>${t.noLessons}</p></div>`);
      }
    }
  });
  it('the link alone (family page) carries the same target and screen-reader note', () => {
    const html = renderToStaticMarkup(createElement(AlgonovaLink, { label: 'Open learn.algonova.id', newTab: 'opens in a new tab' }));
    expect(html.startsWith('<a class="algonova-link" href="https://learn.algonova.id/" target="_blank" rel="noopener noreferrer">Open learn.algonova.id<svg')).toBe(true);
    expect(html.endsWith('</svg><span class="elsewhere-sr"> (opens in a new tab)</span></a>')).toBe(true);
    expect(html).toContain('aria-hidden="true"');
  });
});

describe('the family view keeps every class of the child', () => {
  // A class on learn.algonova.id stays in the schedule and calendar. Its learning side is already empty: the course
  // rule (class_courses) gives it no courses or lesson access, so the family page needs no platform filter.
  it('reads all memberships of the child, with no platform filter', () => {
    const { calls, client } = fakeClient();
    childClassMembers(client, 'synthetic-child');
    expect(calls).toEqual([['from', 'class_members'], ['select', 'class_id'], ['eq', 'student_id', 'synthetic-child']]);
  });
  it('reads the child’s classes with where each learns, and without it on an older backend (42703)', async () => {
    const asked = [['from', 'classes'], ['select', 'id,name,status,learning_platform,branch'], ['in', 'id', ['c1', 'c2']]];
    const first = fakeClient([{ data: [here, algonova], error: null }]);
    expect(await childClasses(first.client, ['c1', 'c2'])).toEqual({ data: [here, algonova], error: null });
    expect(first.calls).toEqual(asked);
    const older = fakeClient([{ data: null, error: { code: '42703' } }, { data: [{ id: 'c1', name: 'Test Class 1' }], error: null }]);
    expect(await childClasses(older.client, ['c1', 'c2'])).toEqual({ data: [{ id: 'c1', name: 'Test Class 1' }], error: null });
    expect(older.calls).toEqual([...asked, ['from', 'classes'], ['select', 'id,name,status'], ['in', 'id', ['c1', 'c2']]]);
    const denied = fakeClient([{ data: null, error: { code: '42501' } }]);
    expect(await childClasses(denied.client, ['c1'])).toEqual({ data: null, error: { code: '42501' } });
    expect(denied.calls).toHaveLength(3);
  });
});
