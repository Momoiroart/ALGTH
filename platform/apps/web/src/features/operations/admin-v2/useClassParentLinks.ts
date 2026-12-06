/**
 * T1 P4·C class page: the parent links of one class's pupils (guardian_links, read under its admin policy). OpsData
 * does not carry guardian_links, so the class page reads these rows in batches. Saved contact names are optional
 * display data, loaded independently of the verified link state. No service role; nothing is written here.
 */
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { readAllRows, uuidKeys } from '../pagedRead';
import type { Row } from '../useOps';

type Client = Awaited<ReturnType<typeof getSupabaseClient>>;

/** Every link row for these pupils, in pages of 100 ids (an `in` list stays short in the URL). */
export async function loadParentLinks(client: Client, org: string, studentIds: readonly string[]): Promise<Row[]> {
  const ids = [...new Set(studentIds)].sort(), rows: Row[] = [];
  for (let at = 0; at < ids.length; at += 100) {
    rows.push(...await readAllRows<Row>(() => client.from('guardian_links').select('guardian_id,student_id,org_id,verified_at')
      .eq('org_id', org).in('student_id', ids.slice(at, at + 100)), uuidKeys('guardian_id', 'student_id', 'org_id')));
  }
  return rows;
}

async function loadParentNames(client: Client, org: string, guardians: readonly string[]) {
  const saved = new Map<string, string>();
  for (let at = 0; at < guardians.length; at += 100) {
    for (const contact of await readAllRows<Row>(() => client.from('parent_contacts').select('parent_id,display_name')
      .eq('org_id', org).in('parent_id', guardians.slice(at, at + 100)), uuidKeys('parent_id'))) {
      const name = String(contact.display_name ?? '').trim();
      if (name) saved.set(String(contact.parent_id), name);
    }
  }
  return Object.fromEntries(saved);
}

/**
 * P4·C review 4: the pupils who have a parent invite that is still open (not accepted, not expired), so the row can say
 * "invite sent, waiting" after a reload. Reads only the columns admins are granted (no email, no token hash).
 */
export async function loadOpenInvites(client: Client, org: string, studentIds: readonly string[], now: Date): Promise<string[]> {
  const ids = [...new Set(studentIds)].sort(), open = new Set<string>();
  for (let at = 0; at < ids.length; at += 100) {
    const rows = await readAllRows<Row>(() => client.from('parent_invites').select('id,student_id,expires_at,accepted_at')
      .eq('org_id', org).in('student_id', ids.slice(at, at + 100)), uuidKeys('id'));
    for (const r of rows) if (!r.accepted_at && Date.parse(String(r.expires_at)) > now.getTime()) open.add(String(r.student_id));
  }
  return [...open].sort();
}

/** Keyed like the links; an invite made on this page invalidates ['class-parent-invites'] so the row reads again. */
export function useClassOpenInvites(classId: string | undefined, studentIds: readonly string[], active = true) {
  const auth = useAuth(), org = auth.profile?.org_id;
  const ids = [...new Set(studentIds)].sort();
  return useQuery({ queryKey: ['class-parent-invites', auth.session?.user.id, org, classId, ids.join(',')],
    enabled: active && !!org && !!classId && ids.length > 0 && auth.roles.includes('admin'), retry: false,
    queryFn: async () => loadOpenInvites(await getSupabaseClient(), org!, ids, new Date()) });
}

export function useTeacherParentStatus(classId: string | undefined, active: boolean) {
  const auth = useAuth();
  return useQuery({ queryKey: ['teacher-parent-status', auth.session?.user.id, auth.profile?.org_id, classId],
    enabled: active && !!classId && !!auth.profile?.org_id && auth.roles.includes('teacher'), retry: false,
    queryFn: async () => {
      const client = await getSupabaseClient();
      return readAllRows<Row>(() => client.rpc('teacher_parent_link_status', { p_class: classId }), uuidKeys('student_id'));
    } });
}

export const classParentLinksKey = (actor: string | undefined, org: string | undefined, classId: string | undefined, ids: readonly string[]) =>
  ['class-parent-links', actor, org, classId, [...new Set(ids)].sort().join(',')] as const;

/** Keyed by the class and its pupils, so adding a pupil or linking a parent (invalidate ['class-parent-links']) reads again. */
export function useClassParentLinks(classId: string | undefined, studentIds: readonly string[], active = true) {
  const auth = useAuth(), org = auth.profile?.org_id;
  const ids = [...new Set(studentIds)].sort();
  const actor = auth.session?.user.id;
  const enabled = active && !!org && !!classId && ids.length > 0 && auth.roles.includes('admin');
  const links = useQuery({ queryKey: classParentLinksKey(actor, org, classId, ids), enabled, retry: false,
    queryFn: async () => loadParentLinks(await getSupabaseClient(), org!, ids) });
  const guardians = [...new Set((links.data ?? []).filter(row => row.verified_at).map(row => String(row.guardian_id)))].sort();
  const names = useQuery({ queryKey: ['class-parent-names', actor, org, guardians], enabled: enabled && guardians.length > 0, retry: false,
    queryFn: async () => loadParentNames(await getSupabaseClient(), org!, guardians) });
  return { ...links, data: links.data?.map<Row>(row => ({ ...row, display_name: names.data?.[row.guardian_id] ?? row.display_name })) };
}
