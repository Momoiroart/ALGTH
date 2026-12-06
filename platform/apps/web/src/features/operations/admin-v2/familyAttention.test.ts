import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import { daysOpen, familyAttentionCounts, FAMILY_ATTENTION_LIMIT, familyFix, loadFamilyAttention, parentKids, parentState, parseFamilyAttention, type FamilyIssue } from './familyAttention';

// Synthetic values only.
const issue = (kind: FamilyIssue['kind'], extra: Partial<FamilyIssue> = {}): FamilyIssue => ({ kind, since: '2026-10-20T03:00:00Z',
  parent_id: 'parent-1', parent_name: 'Demo Parent A', student_id: 'child-1', student_name: 'Demo Student A', class_id: 'class-1', class_name: 'Demo Class A', ...extra });

describe('families need you (a7-families)', () => {
  it('keeps only well-formed items and a total no smaller than the items', () => {
    const parsed = parseFamilyAttention({ total: 1, signed_in: ['parent-1', 7],
      items: [issue('invite'), { kind: 'other', since: '2026-10-20' }, { kind: 'no_child' }, null, issue('unchecked', { parent_name: '' })] });
    // Owner #11777 Q3 a: an old open invite is shown as a child with no parent (the fix is the one-step account).
    expect(parsed.items.map(item => item.kind)).toEqual(['no_parent', 'unchecked']);
    expect(parsed.items[1].parent_name).toBeNull();
    expect(parsed.total).toBe(2);
    expect(parsed.signed_in).toEqual(['parent-1']);
    expect(parseFamilyAttention({ total: 9, items: [issue('invite')] }).total).toBe(9);
    expect(parseFamilyAttention(null)).toEqual({ total: 0, items: [], signed_in: [] });
  });
  it('reads in one size-limited call and names a permission error', async () => {
    const calls: unknown[][] = [];
    const client = (error: { code: string } | null) => ({ rpc: async (...args: unknown[]) => { calls.push(args); return { data: { total: 0, items: [] }, error }; } }) as unknown as SupabaseClient;
    expect(await loadFamilyAttention(client(null))).toEqual({ total: 0, items: [], signed_in: [] });
    expect(calls[0]).toEqual(['family_attention', { p_limit: FAMILY_ATTENTION_LIMIT }]);
    await expect(loadFamilyAttention(client({ code: '42501' }))).rejects.toThrow('permission');
    await expect(loadFamilyAttention(client({ code: 'XX000' }))).rejects.toThrow('load');
  });
  it('deduplicates parent identities without treating unnamed invite recipients as families', () => {
    expect(familyAttentionCounts([issue('unchecked'), issue('unchecked', { student_id: 'child-2' })]))
      .toEqual({ families: 1, children: 0 });
    expect(familyAttentionCounts([
      issue('invite', { parent_id: null }), issue('invite', { parent_id: null }),
      issue('invite', { parent_id: null, student_id: 'child-2' }),
      issue('unchecked'), issue('unchecked', { parent_id: 'parent-2' }),
    ])).toEqual({ families: 2, children: 2 });
    expect(familyAttentionCounts([issue('invite', { parent_id: null, student_id: null })]))
      .toEqual({ families: 0, children: 0 });
  });
  it('counts whole days and never a negative age', () => {
    const now = new Date('2026-10-27T02:00:00Z');
    expect(daysOpen('2026-10-20T03:00:00Z', now)).toBe(6);
    expect(daysOpen('2026-10-27T01:00:00Z', now)).toBe(0);
    expect(daysOpen('2026-10-28T01:00:00Z', now)).toBe(0);
    expect(daysOpen('not a date', now)).toBe(0);
  });
  it('opens the class for invites and children, the record for parents', () => {
    expect(familyFix(issue('invite'))).toEqual({ to: '/admin/classes?class=class-1' });
    expect(familyFix(issue('no_parent'))).toEqual({ to: '/admin/classes?class=class-1&link-parent=child-1' });
    expect(familyFix(issue('no_parent', { class_id: null }))).toEqual({ to: '/admin/classes' });
    expect(familyFix(issue('no_child'))).toEqual({ parent: 'parent-1' });
    expect(familyFix(issue('unchecked', { parent_id: null }))).toBeNull();
  });
  it('lists each linked child with live classes and one state per parent', () => {
    const data = {
      profiles: [{ id: 'child-1', display_name: 'Demo Student A', org_id: 'org' }, { id: 'child-2', display_name: 'Demo Student B', org_id: 'org' }, { id: 'child-3', display_name: ' ', org_id: 'org' }],
      class_members: [{ student_id: 'child-1', class_id: 'class-1', org_id: 'org' }, { student_id: 'child-1', class_id: 'class-2', org_id: 'org' }, { student_id: 'child-1', class_id: 'class-1', org_id: 'org' }],
      classes: [{ id: 'class-1', name: 'Demo Class A', org_id: 'org', status: 'active' }, { id: 'class-2', name: 'Old Class', org_id: 'org', status: 'archived' }],
    } as unknown as OpsData;
    const links = [{ guardian_id: 'parent-1', student_id: 'child-1', org_id: 'org', verified_at: '2026-10-01' },
      { guardian_id: 'parent-1', student_id: 'child-2', org_id: 'org', verified_at: null },
      { guardian_id: 'parent-1', student_id: 'child-3', org_id: 'org', verified_at: null },
      { guardian_id: 'parent-2', student_id: 'child-1', org_id: 'other', verified_at: null }];
    const kids = parentKids(data, links, 'parent-1', 'org');
    expect(kids).toEqual([{ id: 'child-1', name: 'Demo Student A', classes: ['Demo Class A'], checked: true }, { id: 'child-2', name: 'Demo Student B', classes: [], checked: false }]);
    expect(parentKids(data, links, 'parent-2', 'org')).toEqual([]);
    expect(parentState(kids, true)).toBe('unchecked');
    expect(parentState(kids.slice(0, 1), false)).toBe('not_signed_in');
    expect(parentState(kids.slice(0, 1), true)).toBe('signed_in');
    expect(parentState([], false)).toBe('not_signed_in');
  });
});
