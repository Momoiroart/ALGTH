import type { SupabaseClient } from '@supabase/supabase-js';

export const FAMILY_PAGE_SIZE = 20;
export type FamilyPerson = { id: string; display_name: string; status: string; created_at: string };
export type FamilyChild = { id: string; name: string | null; username: string | null; verified: boolean; checked: string | null };
export type FamilyClass = { id: string; name: string | null; status: string | null; teacher: string | null; joined: string; left: string | null };
type Result<T> = { data: T | null; error: { code?: string } | null };
function required<T>(result: Result<T>): T {
  if (result.error || result.data === null) throw new Error(result.error?.code === '42501' ? 'permission' : result.error?.code === 'PGRST116' ? 'unavailable' : 'load');
  return result.data;
}
function bounds(page: number) {
  if (!Number.isSafeInteger(page) || page < 0) throw new Error('page');
  // One lookahead row tells us whether a next page actually exists.
  return [page * FAMILY_PAGE_SIZE, (page + 1) * FAMILY_PAGE_SIZE] as const;
}
export const familyRecordKey = (actor: string, org: string, parent: string, ...parts: (string | number)[]) => ['admin-family-record', actor, org, parent, ...parts];

export async function loadFamily(client: SupabaseClient, org: string, parent: string, page: number) {
  const [start, end] = bounds(page);
  const roles = required(await client.from('user_roles').select('user_id').eq('org_id', org).eq('user_id', parent).eq('role', 'parent').limit(1));
  if (!roles.length) throw new Error('unavailable');
  const person = required(await client.from('profiles').select('id,display_name,status,created_at').eq('org_id', org).eq('id', parent).single()) as FamilyPerson;
  const linkPage = required(await client.from('guardian_links').select('student_id,verified_at').eq('org_id', org).eq('guardian_id', parent).order('student_id').range(start, end));
  const links = linkPage.slice(0, FAMILY_PAGE_SIZE);
  if (!links.length) return { person, children: [] as FamilyChild[], mayHaveMore: false };
  const ids = links.map(link => String(link.student_id));
  const [names, accounts] = await Promise.all([
    client.from('profiles').select('id,display_name').eq('org_id', org).in('id', ids).limit(FAMILY_PAGE_SIZE),
    client.from('student_profiles').select('user_id,username').eq('org_id', org).in('user_id', ids).limit(FAMILY_PAGE_SIZE),
  ]);
  const profiles = required(names), students = required(accounts);
  return { person, mayHaveMore: linkPage.length > FAMILY_PAGE_SIZE, children: links.map(link => ({
    id: String(link.student_id), name: profiles.find(row => row.id === link.student_id)?.display_name ?? null,
    username: students.find(row => row.user_id === link.student_id)?.username ?? null, verified: !!link.verified_at,
    checked: link.verified_at ? String(link.verified_at) : null,
  })) as FamilyChild[] };
}

/** Every request is restricted to this parent/child and a single page. No ops-wide loader. */
export async function loadFamilyClasses(client: SupabaseClient, org: string, parent: string, child: string, past: boolean, page: number) {
  const [start, end] = bounds(page);
  const links = required(await client.from('guardian_links').select('student_id').eq('org_id', org).eq('guardian_id', parent).eq('student_id', child).limit(1));
  if (!links.length) throw new Error('unavailable');
  let query = client.from(past ? 'class_member_history' : 'class_members')
    .select(past ? 'id,class_id,joined_at,left_at' : 'class_id,joined_at').eq('org_id', org).eq('student_id', child);
  query = past ? query.order('left_at', { ascending: false }).order('id') : query.order('class_id');
  const membershipPage = required(await query.range(start, end)) as unknown as { class_id: string; joined_at: string; left_at?: string }[];
  const memberships = membershipPage.slice(0, FAMILY_PAGE_SIZE);
  if (!memberships.length) return { classes: [] as FamilyClass[], mayHaveMore: false };
  const ids = [...new Set(memberships.map(row => row.class_id))];
  const classes = required(await client.from('classes').select('id,name,status,teacher_id').eq('org_id', org).in('id', ids).limit(FAMILY_PAGE_SIZE));
  const teacherIds = [...new Set(classes.map(row => row.teacher_id).filter(Boolean))];
  const teachers = teacherIds.length ? required(await client.from('profiles').select('id,display_name').eq('org_id', org).in('id', teacherIds).limit(FAMILY_PAGE_SIZE)) : [];
  return { mayHaveMore: membershipPage.length > FAMILY_PAGE_SIZE, classes: memberships.map(member => {
    const classroom = classes.find(row => row.id === member.class_id);
    return { id: `${member.class_id}:${member.joined_at}:${member.left_at ?? ''}`, name: classroom?.name ?? null,
      status: classroom?.status ?? null, teacher: teachers.find(row => row.id === classroom?.teacher_id)?.display_name ?? null,
      joined: member.joined_at, left: member.left_at ?? null };
  }) as FamilyClass[] };
}
