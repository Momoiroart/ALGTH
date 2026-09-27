import { NavLink, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { AuditTab, PayTab } from './PayTab';
import { CalendarTab } from './CalendarTab';
import { ClassesTab } from './ClassesTab';
import { LogsTab } from './LogsTab';
import { useOpsAction, useOpsCopy, useOpsData } from './useOps';
import './operations.css';

type Tab = 'classes' | 'calendar' | 'logs' | 'pay' | 'audit';
const segments: Record<Tab, { teach: string; admin: string }> = {
  classes: { teach: 'classes', admin: 'classes' },
  calendar: { teach: 'calendar', admin: 'calendar' },
  logs: { teach: 'logs', admin: 'logs' },
  pay: { teach: 'income', admin: 'pay' },
  audit: { teach: '', admin: 'audit' },
};

export function tabFromPath(path: string): Tab {
  const part = path.split('/')[2] ?? '';
  if (part === 'calendar') return 'calendar';
  if (part === 'logs') return 'logs';
  if (part === 'income' || part === 'pay') return 'pay';
  if (part === 'audit') return 'audit';
  return 'classes';
}

/** Teacher (/teach/*) and admin (/admin/*) operations workspace. */
export function OperationsPage({ admin = false }: { admin?: boolean }) {
  const copy = useOpsCopy();
  const auth = useAuth();
  const location = useLocation();
  const query = useOpsData();
  const action = useOpsAction(() => query.refetch());
  const tab = tabFromPath(location.pathname);
  const base = admin ? '/admin' : '/teach';
  const tabs = (Object.keys(segments) as Tab[]).filter((t) => admin || t !== 'audit');

  if (query.isPending) return <p role="status">{copy.loading}</p>;
  if (query.isError) {
    return (
      <section className="ops-page">
        <h1>{copy.title}</h1>
        <p role="alert">{copy.loadError}</p>
        <button type="button" onClick={() => void query.refetch()}>{copy.retry}</button>
      </section>
    );
  }
  const props = { data: query.data, run: action.run, admin: admin && auth.roles.includes('admin') };
  return (
    <section className="ops-page">
      <header>
        <p className="eyebrow">{admin ? copy.eyebrowAdmin : copy.eyebrowTeacher}</p>
        <h1>{copy.title}</h1>
      </header>
      <nav className="ops-tabs" aria-label={copy.pages}>
        {tabs.map((t) => (
          <NavLink key={t} to={`${base}/${segments[t][admin ? 'admin' : 'teach']}`} aria-current={tab === t ? 'page' : undefined}>
            {copy.tabs[t]}
          </NavLink>
        ))}
      </nav>
      {action.message && <p role="status" className="ops-message">{action.message}</p>}
      <fieldset disabled={action.busy} className="ops-workspace">
        {tab === 'classes' && <ClassesTab {...props} />}
        {tab === 'calendar' && <CalendarTab {...props} />}
        {tab === 'logs' && <LogsTab {...props} />}
        {tab === 'pay' && <PayTab {...props} />}
        {tab === 'audit' && admin && <AuditTab data={query.data} />}
      </fieldset>
    </section>
  );
}
