/**
 * T1 P4·C class page: the parent links of one class's pupils (guardian_links, read under its admin policy). OpsData
 * does not carry guardian_links, so the class page reads just these rows, 100 pupils per request. Parent names come
 * from OpsData.profiles (setupPupils). No service role; nothing is written here.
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

/** Keyed by the class and its pupils, so adding a pupil or linking a parent (invalidate ['class-parent-links']) reads again. */
export function useClassParentLinks(classId: string | undefined, studentIds: readonly string[], active = true) {
  const auth = useAuth(), org = auth.profile?.org_id;
  const ids = [...new Set(studentIds)].sort();
  return useQuery({ queryKey: ['class-parent-links', auth.session?.user.id, org, classId, ids.join(',')],
    enabled: active && !!org && !!classId && ids.length > 0 && auth.roles.includes('admin'), retry: false,
    queryFn: async () => loadParentLinks(await getSupabaseClient(), org!, ids) });
}
