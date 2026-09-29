import { describe, expect, it } from 'vitest';
import { childClassMembers } from '../family/FamilyPage';
import { courseMapClasses } from './courseMap';

// Records the PostgREST query a builder makes, without a network or database.
function recorder() {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = new Proxy({}, { get: (_target, name) => (...args: unknown[]) => { calls.push([name, ...args]); return chain; } });
  const client = { from: (table: string) => { calls.push(['from', table]); return chain; } };
  return { calls, client: client as never };
}

describe('classes on learn.algonova.id stay out of the learning views', () => {
  it('the course map lists only classes that learn here, active or paused', () => {
    const { calls, client } = recorder();
    courseMapClasses(client);
    expect(calls).toEqual([['from', 'classes'], ['select', 'id,name'], ['eq', 'learning_platform', 'ours'], ['in', 'status', ['active', 'paused']]]);
  });
  it('the family view reads only memberships of classes that learn here', () => {
    const { calls, client } = recorder();
    childClassMembers(client, 'synthetic-child');
    expect(calls).toEqual([['from', 'class_members'], ['select', 'class_id,classes!inner(learning_platform)'],
      ['eq', 'student_id', 'synthetic-child'], ['eq', 'classes.learning_platform', 'ours']]);
  });
});
