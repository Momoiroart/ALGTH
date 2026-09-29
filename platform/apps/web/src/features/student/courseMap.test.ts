import { describe, expect, it } from 'vitest';
import { childClassMembers } from '../family/FamilyPage';
import { courseMapClasses } from './courseMap';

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
const filtered = [['from', 'classes'], ['select', 'id,name'], ['eq', 'learning_platform', 'ours'], ['in', 'status', ['active', 'paused']]];

describe('the course map lists only classes that learn here', () => {
  it('asks for classes that learn here, active or paused', async () => {
    const { calls, client } = fakeClient([{ data: [{ id: 'c1', name: 'Test Class 1' }], error: null }]);
    expect(await courseMapClasses(client)).toEqual({ data: [{ id: 'c1', name: 'Test Class 1' }], error: null });
    expect(calls).toEqual(filtered);
  });
  it('still loads on a backend without the learning_platform column (42703): no class there learns elsewhere', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42703' } }, { data: [{ id: 'c1', name: 'Test Class 1' }], error: null }]);
    expect(await courseMapClasses(client)).toEqual({ data: [{ id: 'c1', name: 'Test Class 1' }], error: null });
    expect(calls).toEqual([...filtered, ['from', 'classes'], ['select', 'id,name'], ['in', 'status', ['active', 'paused']]]);
  });
  it('keeps any other error, so the page still reports it', async () => {
    const { calls, client } = fakeClient([{ data: null, error: { code: '42501' } }]);
    expect(await courseMapClasses(client)).toEqual({ data: null, error: { code: '42501' } });
    expect(calls).toEqual(filtered);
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
});
