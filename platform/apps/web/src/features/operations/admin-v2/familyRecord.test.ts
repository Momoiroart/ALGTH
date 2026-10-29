import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { FAMILY_PAGE_SIZE, familyRecordKey, loadFamily, loadFamilyClasses } from './familyRecord';

function database(replies: { data: unknown; error?: { code: string } | null }[]) {
  const calls: { table: string; operations: [string, ...unknown[]][] }[] = [];
  const client = { from(table: string) {
    const call = { table, operations: [] as [string, ...unknown[]][] }; calls.push(call);
    const reply = replies.shift();
    if (!reply) throw new Error(`Unexpected read: ${table}`);
    const chain: Record<string, unknown> = {};
    for (const method of ['select', 'eq', 'limit', 'single', 'range', 'order', 'in']) {
      chain[method] = (...args: unknown[]) => { call.operations.push([method, ...args]); return chain; };
    }
    chain.then = (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve({ error: null, ...reply }).then(resolve, reject);
    return chain;
  } } as unknown as SupabaseClient;
  return { client, calls };
}
const person = { id: 'parent', display_name: 'Demo Parent', status: 'active', created_at: '2026-01-01' };

describe('family record bounded reads', () => {
  it('separates actor, organization, parent and page in cache keys', () => {
    const key = familyRecordKey('actor', 'org', 'parent', 'children', 0);
    for (const other of [familyRecordKey('other', 'org', 'parent', 'children', 0),
      familyRecordKey('actor', 'other', 'parent', 'children', 0),
      familyRecordKey('actor', 'org', 'other', 'children', 0),
      familyRecordKey('actor', 'org', 'parent', 'children', 1)]) expect(other).not.toEqual(key);
  });
  it('scopes every read and only hydrates linked children on the selected page', async () => {
    const db = database([{ data: [{ user_id: 'parent' }] }, { data: person },
      { data: [{ student_id: 'child', verified_at: null }, { student_id: 'child-b', verified_at: '2026-10-01T03:00:00Z' }] },
      { data: [{ id: 'child', display_name: 'Demo Child' }, { id: 'child-b', display_name: 'Demo Child B' }] }, { data: [{ user_id: 'child', username: 'demo.child' }] }]);
    const result = await loadFamily(db.client, 'org', 'parent', 1);
    expect(result.children).toEqual([{ id: 'child', name: 'Demo Child', username: 'demo.child', verified: false, checked: null },
      { id: 'child-b', name: 'Demo Child B', username: null, verified: true, checked: '2026-10-01T03:00:00Z' }]);
    expect(result.mayHaveMore).toBe(false);
    for (const call of db.calls) expect(call.operations).toContainEqual(['eq', 'org_id', 'org']);
    expect(db.calls[2].operations).toContainEqual(['eq', 'guardian_id', 'parent']);
    expect(db.calls[2].operations).toContainEqual(['range', 20, 40]);
    expect(db.calls[3].operations).toContainEqual(['in', 'id', ['child', 'child-b']]);
    expect(db.calls[4].operations).toContainEqual(['limit', FAMILY_PAGE_SIZE]);
  });
  it('rejects a non-parent before querying links', async () => {
    const db = database([{ data: [] }]);
    await expect(loadFamily(db.client, 'org', 'parent', 0)).rejects.toThrow('unavailable');
    expect(db.calls).toHaveLength(1);
  });
  it.each([20, 21])('uses a lookahead child without hydrating it (%i rows)', async count => {
    const links = Array.from({ length: count }, (_, i) => ({ student_id: `child-${i}`, verified_at: null }));
    const db = database([{ data: [{ user_id: 'parent' }] }, { data: person }, { data: links }, { data: [] }, { data: [] }]);
    const result = await loadFamily(db.client, 'org', 'parent', 0);
    expect(result.children).toHaveLength(20);
    expect(result.mayHaveMore).toBe(count > 20);
    expect(db.calls[3].operations).toContainEqual(['in', 'id', links.slice(0, 20).map(row => row.student_id)]);
  });
  it.each([20, 21])('uses a lookahead membership without hydrating it (%i rows)', async count => {
    const members = Array.from({ length: count }, (_, i) => ({ class_id: `class-${i}`, joined_at: '2026-01-01' }));
    const db = database([{ data: [{ student_id: 'child' }] }, { data: members }, { data: [] }]);
    const result = await loadFamilyClasses(db.client, 'org', 'parent', 'child', false, 0);
    expect(result.classes).toHaveLength(20);
    expect(result.mayHaveMore).toBe(count > 20);
    expect(db.calls[2].operations).toContainEqual(['in', 'id', members.slice(0, 20).map(row => row.class_id)]);
  });
  it('labels a missing parent profile as unavailable', async () => {
    const db = database([{ data: [{ user_id: 'parent' }] }, { data: null, error: { code: 'PGRST116' } }]);
    await expect(loadFamily(db.client, 'org', 'parent', 0)).rejects.toThrow('unavailable');
  });
  it('rejects invalid pagination before any query', async () => {
    const db = database([]);
    for (const page of [-1, 0.5, NaN]) await expect(loadFamily(db.client, 'org', 'parent', page)).rejects.toThrow('page');
    expect(db.calls).toHaveLength(0);
  });
  it('does not turn a denied read into an empty family', async () => {
    const db = database([{ data: null, error: { code: '42501' } }]);
    await expect(loadFamily(db.client, 'org', 'parent', 0)).rejects.toThrow('permission');
  });
  it('does not load memberships for an unrelated child', async () => {
    const db = database([{ data: [] }]);
    await expect(loadFamilyClasses(db.client, 'org', 'parent', 'other-child', false, 0)).rejects.toThrow('unavailable');
    expect(db.calls).toHaveLength(1);
    expect(db.calls[0].operations).toContainEqual(['eq', 'student_id', 'other-child']);
  });
  it('keeps historical membership dates even if the class no longer resolves', async () => {
    const db = database([{ data: [{ student_id: 'child' }] },
      { data: [{ id: 'history', class_id: 'old', joined_at: '2025-01-01', left_at: '2025-05-01' }] }, { data: [] }]);
    const result = await loadFamilyClasses(db.client, 'org', 'parent', 'child', true, 0);
    expect(db.calls[1].table).toBe('class_member_history');
    expect(db.calls[1].operations).toContainEqual(['eq', 'student_id', 'child']);
    expect(result.classes[0]).toMatchObject({ name: null, teacher: null, joined: '2025-01-01', left: '2025-05-01' });
  });
  it('surfaces history failure rather than claiming no past classes', async () => {
    const db = database([{ data: [{ student_id: 'child' }] }, { data: null, error: { code: 'failed' } }]);
    await expect(loadFamilyClasses(db.client, 'org', 'parent', 'child', true, 0)).rejects.toThrow('load');
  });
});
