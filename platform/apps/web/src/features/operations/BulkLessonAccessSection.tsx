import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { bulkAccessEn } from '../../i18n/bulk-access.en';
import { bulkAccessTh } from '../../i18n/bulk-access.th';
import { BulkLessonAccessPanel } from './BulkLessonAccessPanel';
import { bulkAuthorityKey, refreshBulkData, sendBulkRequest, type BulkRequest } from './bulkAccessRequest';
import { loadOpsData, opsQueryKey, type OpsData } from './useOps';
import { useLocation } from 'react-router';
import { areaOf } from './areaPairs';

export function BulkLessonAccessSection({ data, classId, children }: { data: OpsData; classId: string; children: ReactNode }) {
  const auth = useAuth(), cache = useQueryClient(), [busy, setBusy] = useState(false), area = areaOf(useLocation().pathname);
  const actor = { id: auth.session?.user.id ?? '', orgId: auth.profile?.org_id ?? '', roles: auth.roles,
    active: auth.status === 'ready' && auth.profile?.status === 'active' };
  const scope = bulkAuthorityKey(data, classId, actor);
  const current = useRef({ scope, generation: 0 }), mounted = useRef(true);
  if (current.current.scope !== scope) current.current = { scope, generation: current.current.generation + 1 };
  const generation = current.current.generation;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const isCurrent = () => mounted.current && !!scope && scope === current.current.scope && generation === current.current.generation;
  const apply = (request: BulkRequest) => sendBulkRequest(request, getSupabaseClient, isCurrent);
  const reload = () => refreshBulkData(async () => {
    await cache.cancelQueries({ queryKey: opsQueryKey(actor.id, area), exact: true });
    const client = await getSupabaseClient();
    if (!isCurrent()) throw { code: 'scope_changed' };
    return loadOpsData(client, actor.roles, { area, me: actor.id });
  }, isCurrent, fresh => cache.setQueryData(opsQueryKey(actor.id, area), fresh));
  if (!scope) return null;
  return <>
    <BulkLessonAccessPanel key={scope} data={data} classId={classId} onApply={apply} onReload={reload} onBusy={setBusy} />
    <details className="ops-panel"><summary>{(auth.locale === 'en' ? bulkAccessEn : bulkAccessTh).individual}</summary>
      <fieldset disabled={busy} className="ops-workspace">{children}</fieldset>
    </details>
  </>;
}
