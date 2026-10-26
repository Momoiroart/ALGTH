import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { adminHubEn, adminHubTh } from '../../i18n/admin-hub';
import type { Row } from './useOps';
import './admin-hub.css';
import { adminV2En, adminV2Th } from '../../i18n/admin-v2';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';

export function AdminHub({ classes }: { classes: Row[] }) {
  const { locale, roles, session } = useAuth(), copy = locale === 'en' ? adminHubEn : adminHubTh;
  const navigate = useNavigate();
  const workspace = useSharedAdminWorkspace();
  const previewCopy = locale === 'en' ? adminV2En : adminV2Th;
  const openPreview = () => {
    if (!roles.includes('admin') || !session?.user.id) return;
    workspace.setEnabled(true);
    navigate('/admin/today');
  };
  // Rule 41: Fees shows for a finance admin in the new workspace, as in the side menu (same key, shared cache).
  const feeAccess = useQuery({ queryKey: ['fee-access', session?.user.id], enabled: workspace.enabled && roles.includes('admin'), queryFn: async () => {
    const { data, error } = await (await getSupabaseClient()).rpc('my_fee_access'); if (error) throw error; return data as { finance: boolean; can_correct: boolean };
  } });
  const fees = workspace.enabled && feeAccess.data?.finance ? [[copy.fees, '/admin/fees']] : [];
  const id = useId(), [chosen, setChosen] = useState('');
  const eligible = classes.filter(row => !row.declined_at && row.learning_platform !== 'algonova');
  const classId = eligible.some(row => row.id === chosen) ? chosen : eligible[0]?.id ?? '';
  const groups = [
    { title: copy.planning, links: [
      [copy.classes, '/admin/classes'], [copy.setup, '/admin/classes#class-setup'],
      [copy.calendar, '/admin/calendar'], [copy.booking, '/admin/calendar#chosen-booking'], [copy.rooms, '/admin/calendar#rooms'],
    ] },
    { title: copy.people, links: [[copy.catalog, '/admin/courses'], [copy.accounts, '/admin/classes#staff-accounts'], [copy.registrations, '/admin/registrations']] },
    { title: copy.records, links: [
      [copy.register, '/admin/classes?view=register'], [copy.imports, '/admin/imports'],
      [copy.logs, '/admin/logs'], [copy.pay, '/admin/pay'], ...fees, [copy.audit, '/admin/audit'],
    ] },
  ];
  return <nav className="admin-hub" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{copy.title}</h2>
    {roles.includes('admin') && session?.user.id && <button type="button" onClick={workspace.enabled ? workspace.toggle : openPreview}>{workspace.enabled ? previewCopy.currentView : previewCopy.tryView}</button>}
    <div className="admin-hub-groups">{groups.map((group, index) => <section key={group.title} aria-labelledby={`${id}-${index}`}>
      <h3 id={`${id}-${index}`}>{group.title}</h3>
      <ul>{group.links.map(([label, to]) => <li key={to}><Link to={to}><span>{label}</span><ArrowRight size={18} aria-hidden="true" /></Link></li>)}</ul>
      {index === 1 && <div className="admin-hub-lessons">
        {eligible.length ? <><label htmlFor={`${id}-class`}>{copy.choose}</label><select id={`${id}-class`} value={classId} onChange={event => setChosen(event.target.value)}>{eligible.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
          <Link to={`/admin/classes?class=${encodeURIComponent(classId)}#lesson-access`}>{copy.lessons}<ArrowRight size={18} aria-hidden="true" /></Link></> : <p>{copy.empty}</p>}
      </div>}
    </section>)}</div>
  </nav>;
}
