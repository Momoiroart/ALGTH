import { useId, useMemo, useState } from 'react';
import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { useOpsAction, useOpsData, type OpsData } from '../useOps';
import { registrationApi } from '../registrations/api';
import { RegistrationInbox } from '../registrations/RegistrationInbox';
import { SessionSlips } from '../slips/SessionSlips';
import { useSharedAdminWorkspace } from './useAdminWorkspace';
import { classChoices, unplacedPupils, type UnplacedPupil } from './queueModel';
import { queueEn, queueTh } from './queue.i18n';
import '../operations.css';
import './workspace.css';
import './school-inbox.css';
import './queue.css';

type Copy = typeof queueEn;

/** Slice 4 Phase A (/admin/queue): sign-ups, linked pupils with no class, and slips waiting, on one Admin V2 page. */
export function AdminQueue() {
  const auth = useAuth(), workspace = useSharedAdminWorkspace(), query = useOpsData(), id = useId();
  const admin = auth.roles.includes('admin');
  const copy = auth.locale === 'en' ? queueEn : queueTh;
  const linked = useQuery({ queryKey: ['parent-registrations', auth.session?.user.id, 'linked'], enabled: admin && workspace.enabled, queryFn: () => registrationApi.list('linked') });
  // Slips load on request: each load writes one audit row per class.
  const [showSlips, setShowSlips] = useState(false);
  const activeClassIds = useMemo(() => query.data?.classes.filter(c => c.status === 'active').map(c => c.id as string) ?? [], [query.data]);
  if (!admin || !workspace.enabled) return <Navigate to="/admin/registrations" replace />;
  return <section className="ops-page admin-v2 admin-queue">
    <header><h1>{copy.title}</h1><p className="ops-muted">{copy.intro}</p></header>
    <RegistrationInbox key={auth.session?.user.id} />
    <section className="admin-queue-block" aria-labelledby={`${id}-place`}>
      <h2 id={`${id}-place`}>{copy.placeTitle}</h2><p className="ops-muted">{copy.placeHelp}</p>
      {linked.isError || query.isError ? <div role="alert"><p>{copy.loadError}</p><button type="button" onClick={() => { void linked.refetch(); void query.refetch(); }}>{copy.retry}</button></div>
        : !linked.data || !query.data ? <p role="status">{copy.loading}</p>
        : <PlaceList pupils={unplacedPupils(linked.data, query.data)} data={query.data} copy={copy} refetch={() => query.refetch()} />}
    </section>
    <section className="admin-queue-block" aria-labelledby={`${id}-slips`}>
      <h2 id={`${id}-slips`}>{copy.slipsTitle}</h2><p className="ops-muted">{copy.slipsHelp}</p>
      {showSlips ? <SessionSlips classIds={activeClassIds} empty={copy.slipsEmpty} />
        : <button type="button" disabled={!query.data} onClick={() => setShowSlips(true)}>{copy.loadSlips}</button>}
    </section>
  </section>;
}

function PlaceList({ pupils, data, copy, refetch }: { pupils: UnplacedPupil[]; data: OpsData; copy: Copy; refetch: () => unknown }) {
  const action = useOpsAction(refetch);
  if (!pupils.length) return <p className="ops-muted">{copy.placeEmpty}</p>;
  return <>
    <ul className="admin-queue-place">{pupils.map(pupil => {
      const choices = classChoices(pupil.courseId, data);
      return <li key={pupil.studentId}>
        <span><strong>{pupil.name}</strong><small>{pupil.course ? copy.asked(pupil.course) : copy.anyCourse}</small></span>
        {choices.length ? <form onSubmit={event => {
          event.preventDefault();
          const classId = new FormData(event.currentTarget).get('class');
          // One server step: rechecks the sign-up's pupil and the class, and skips a pupil already in it.
          void action.run(async () => (await getSupabaseClient()).rpc('enrol_parent_registration', { p_id: pupil.registrationId, p_parent: pupil.parentId,
            p_children: [{ position: pupil.position, student_id: pupil.studentId, class_id: classId }] }), copy.added);
        }}>
          <label>{copy.classLabel}<select name="class" required>{choices.map(c => <option key={c.id} value={c.id}>{c.match ? `${c.label} · ${copy.matching}` : c.label}</option>)}</select></label>
          <button type="submit" disabled={action.busy}>{copy.add}</button>
        </form> : <small>{copy.noClasses}</small>}
      </li>;
    })}</ul>
    <p className="ops-muted" role="status" aria-live="polite">{action.message}</p>
  </>;
}
