import type { SupabaseClient } from '@supabase/supabase-js';
import type { OpsData } from '../useOps';
import type { ParentLink } from '../parentPasswordRows';

/** Card a7-families: "N families need you", read in one size-limited call (family_attention). */
export const FAMILY_ATTENTION_LIMIT = 20;
export type FamilyIssueKind = 'invite' | 'no_parent' | 'no_child' | 'unchecked';
export type FamilyIssue = {
  kind: FamilyIssueKind; since: string; parent_id: string | null; parent_name: string | null;
  student_id: string | null; student_name: string | null; class_id: string | null; class_name: string | null;
};
export type FamilyAttention = { total: number; items: FamilyIssue[]; signed_in: string[] };
const KINDS: readonly string[] = ['invite', 'no_parent', 'no_child', 'unchecked'];
const text = (value: unknown) => typeof value === 'string' && value ? value : null;

/** Keeps only well-formed items, so a changed reply shows fewer cards rather than broken ones. */
export function parseFamilyAttention(value: unknown): FamilyAttention {
  const reply = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const items = (Array.isArray(reply.items) ? reply.items : []).flatMap(raw => {
    const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const kind = text(item.kind), since = text(item.since);
    if (!kind || !KINDS.includes(kind) || !since) return [];
    // Owner #11777 Q3 a: no more invite codes. A child whose old invite is still open simply has no parent yet, and the
    // fix is the same one-step parent account in the child's class.
    return [{ kind: (kind === 'invite' ? 'no_parent' : kind) as FamilyIssueKind, since, parent_id: text(item.parent_id), parent_name: text(item.parent_name),
      student_id: text(item.student_id), student_name: text(item.student_name), class_id: text(item.class_id), class_name: text(item.class_name) }];
  });
  const total = typeof reply.total === 'number' && Number.isSafeInteger(reply.total) && reply.total >= items.length ? reply.total : items.length;
  return { total, items, signed_in: (Array.isArray(reply.signed_in) ? reply.signed_in : []).filter((id): id is string => typeof id === 'string') };
}

export async function loadFamilyAttention(client: SupabaseClient): Promise<FamilyAttention> {
  const { data, error } = await client.rpc('family_attention', { p_limit: FAMILY_ATTENTION_LIMIT });
  if (error) throw new Error(error.code === '42501' ? 'permission' : 'load');
  return parseFamilyAttention(data);
}

/** The RPC total counts issues, not families. Only parent IDs identify a family;
 * invites without a parent ID identify children, not distinct recipient families. */
export function familyAttentionCounts(items: readonly FamilyIssue[]) {
  const parents = new Set<string>(), children = new Set<string>();
  for (const item of items) {
    if (item.parent_id) parents.add(item.parent_id);
    else if (item.student_id) children.add(item.student_id);
  }
  return { families: parents.size, children: children.size };
}

/** Whole days since the invite went out; a clock that runs behind never shows a negative age. */
export function daysOpen(since: string, now: Date): number {
  const start = new Date(since).getTime();
  return Number.isNaN(start) ? 0 : Math.max(0, Math.floor((now.getTime() - start) / 86_400_000));
}

/** The one fix per item: invites are sent from the child's class, so those two open the class; the parent items open
 * that parent's family record. */
export function familyFix(issue: FamilyIssue): { to: string } | { parent: string } | null {
  if (issue.kind === 'no_parent' && issue.class_id && issue.student_id) {
    return { to: `/admin/classes?${new URLSearchParams({ class: issue.class_id, 'link-parent': issue.student_id })}` };
  }
  if (issue.kind === 'invite' || issue.kind === 'no_parent') return { to: issue.class_id ? `/admin/classes?class=${encodeURIComponent(issue.class_id)}` : '/admin/classes' };
  return issue.parent_id ? { parent: issue.parent_id } : null;
}

export type ParentKid = { id: string; name: string; classes: string[]; checked: boolean };
/** Every linked child of a parent (checked or not) with the names of their classes that are not archived. */
export function parentKids(data: OpsData, links: readonly ParentLink[], parent: string, org: string): ParentKid[] {
  return links.filter(link => link.guardian_id === parent && link.org_id === org).flatMap(link => {
    const child = data.profiles.find(person => person.id === link.student_id && person.org_id === org);
    const name = String(child?.display_name ?? '').trim();
    if (!name) return [];
    const classes = data.class_members.filter(member => member.student_id === link.student_id && member.org_id === org)
      .map(member => data.classes.find(cls => cls.id === member.class_id && cls.org_id === org && cls.status !== 'archived'))
      .filter(Boolean).map(cls => String(cls!.name || cls!.code || '')).filter(Boolean);
    return [{ id: link.student_id, name, classes: [...new Set(classes)], checked: !!link.verified_at }];
  });
}

export type ParentState = 'unchecked' | 'not_signed_in' | 'signed_in';
/** One state per parent row, the one that needs the admin first: a link not checked, then never signed in. */
export function parentState(kids: readonly ParentKid[], signedIn: boolean): ParentState {
  return kids.some(kid => !kid.checked) ? 'unchecked' : signedIn ? 'signed_in' : 'not_signed_in';
}
