import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Navigate, NavLink, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { AuditTab, PayTab } from './PayTab';
import { CalendarWorkspace } from './CalendarWorkspace';
import { ClassesTab } from './ClassesTab';
import { ParentPasswordCards } from './ParentPasswordCards';
import { ClassRegisterWorkspace, useClassRegisterCopy } from './ClassRegisterWorkspace';
import { LogsTab } from './LogsTab';
import { CourseCatalogWorkspace, useCourseCopy } from './CourseCatalogWorkspace';
import { ImportWorkspace } from './imports/ImportWorkspace';
import { importApi } from './imports/api';
import { RegistrationInbox } from './registrations/RegistrationInbox';
import { useInboxCopy } from './registrations/copy';
import { useOpsAction, useOpsCopy, useOpsData } from './useOps';
import { teacherIncomeShown } from './classFacts';
import './operations.css';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { useAdminLookToggle } from '../shell/AdminLookSwitch';
import './admin-v2/workspace.css';
import { schoolShellEn, schoolShellTh } from './admin-v2/school-shell.i18n';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

type Tab = 'classes' | 'families' | 'class-database' | 'calendar' | 'logs' | 'pay' | 'audit' | 'imports' | 'courses' | 'registrations';
const segments: Record<Tab, { teach: string; admin: string }> = {
  classes: { teach: 'classes', admin: 'classes' },
  families: { teach: '', admin: 'families' },
  'class-database': { teach: '', admin: 'class-database' },
  courses: { teach: '', admin: 'courses' },
  calendar: { teach: 'calendar', admin: 'calendar' },
  logs: { teach: 'logs', admin: 'logs' },
  pay: { teach: 'income', admin: 'pay' },
  audit: { teach: '', admin: 'audit' },
  imports: { teach: '', admin: 'imports' },
  registrations: { teach: '', admin: 'registrations' },
};

export function tabFromPath(path: string): Tab {
  const part = path.split('/')[2] ?? '';
  if (part === 'class-database') return 'class-database';
  if (part === 'families') return 'families';
  if (part === 'courses') return 'courses';
  if (part === 'calendar') return 'calendar';
  if (part === 'logs') return 'logs';
  if (part === 'income' || part === 'pay') return 'pay';
  if (part === 'audit') return 'audit';
  if (part === 'imports') return 'imports';
  if (part === 'registrations') return 'registrations';
  return 'classes';
}

/** Teacher (/teach/*) and admin (/admin/*) operations workspace. */
export function OperationsPage({ admin = false }: { admin?: boolean }) {
  const copy = useOpsCopy(), courseCopy = useCourseCopy(), registerCopy = useClassRegisterCopy(), inboxCopy = useInboxCopy();
  const auth = useAuth();
  const canPreview = admin && auth.roles.includes('admin');
  const sharedWorkspace = useSharedAdminWorkspace();
  const workspace = { ...sharedWorkspace, enabled: canPreview && sharedWorkspace.enabled };
  // Teachers always have the school look (the side menu holds these pages); admins once they turn the new view on.
  const schoolLook = workspace.enabled || !admin;
  const lookCopy = (auth.locale === 'en' ? authEn : authTh).adminLook;
  // The Calendar keeps its own switch (Owner, Y3); it presses like the top-bar one and hands focus to it as it goes.
  const lookToggle = useAdminLookToggle(auth.passwordSaving === true);
  const location = useLocation();
  const tabsRef = useRef<HTMLElement>(null);
  const tab = tabFromPath(location.pathname);
  const shellCopy = auth.locale === 'en' ? schoolShellEn : schoolShellTh;
  const previewTitle = tab === 'calendar' ? shellCopy.schedule : tab === 'families' ? shellCopy.families : tab === 'classes' ? shellCopy.classes
    : tab === 'registrations' ? shellCopy.inbox : tab === 'courses' ? courseCopy.tab
    : tab === 'class-database' ? registerCopy.tab : copy.tabs[tab];
  const base = admin ? '/admin' : '/teach';
  const tabs = (Object.keys(segments) as Tab[]).filter((t): t is Exclude<Tab, 'families'> => t !== 'class-database' && t !== 'families' && (admin || (t !== 'audit' && t !== 'imports' && t !== 'courses' && t !== 'registrations' && (t !== 'pay' || teacherIncomeShown()))));

  useLayoutEffect(() => {
    const nav = tabsRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    const revealActiveTab = () => {
      const strip = nav.getBoundingClientRect();
      const link = active.getBoundingClientRect();
      const left = strip.left + nav.clientLeft;
      const right = left + nav.clientWidth;
      const delta = link.left < left ? link.left - left : link.right > right ? link.right - right : 0;
      // Move only this strip, never the document or focus. Instant scrolling
      // also respects reduced motion on route entry and translated label changes.
      if (delta) nav.scrollBy({ left: delta, behavior: 'instant' });
    };
    revealActiveTab();
    const observer = new ResizeObserver(revealActiveTab);
    observer.observe(nav);
    observer.observe(active);
    return () => observer.disconnect();
  }, [location.pathname, auth.locale, workspace.enabled]);

  if (admin && tab === 'class-database') {
    const query = new URLSearchParams(location.search);
    query.set('view', 'register');
    return <Navigate to={`/admin/classes?${query.toString()}`} replace />;
  }
  // Card a7-families: Families has its own page; the old Classes address still opens it.
  if (admin && workspace.enabled && tab === 'classes' && location.hash === '#families') return <Navigate to={`/admin/families${location.search}`} replace />;
  // G9: Audit is admin-only (it renders nothing for a teacher), so /teach/audit goes home like the other admin pages.
  if (!admin && (tab === 'families' || tab === 'audit' || tab === 'imports' || tab === 'courses' || tab === 'registrations' || tab === 'class-database' || (tab === 'pay' && !teacherIncomeShown()))) return <Navigate to="/teach" replace />;

  return (
    <section className={`ops-page${workspace.enabled ? ' admin-v2' : ''}`}>
      {/* The class setup view shows one page title, the wizard's own (P4 fix 10): the "Classes" h1 stays for screen readers only. */}
      <header className={workspace.enabled && (tab === 'calendar' || (admin && tab === 'classes' && location.hash === '#class-setup'))
        ? 'school-calendar-page-heading' : undefined}>
        {!schoolLook && <p className="eyebrow">{admin ? copy.eyebrowAdmin : copy.eyebrowTeacher}</p>}
        <h1>{schoolLook ? previewTitle : copy.title}</h1>
      </header>
      {!schoolLook && <nav ref={tabsRef} className={`ops-tabs${admin ? ' ops-admin-tabs' : ''}`} aria-label={copy.pages}>
        {tabs.map((t) => (
          <NavLink key={t} to={`${base}/${segments[t][admin ? 'admin' : 'teach']}`} aria-current={tab === t ? 'page' : undefined}>
            {t === 'class-database' ? registerCopy.tab : t === 'courses' ? courseCopy.tab : t === 'registrations' ? inboxCopy.tab : copy.tabs[t]}
          </NavLink>
        ))}
      </nav>}
      {tab === 'class-database' ? null : tab === 'registrations' ? admin && auth.roles.includes('admin') && <RegistrationInbox key={auth.session?.user.id} /> : tab === 'courses' ? admin && auth.roles.includes('admin') && <CourseCatalogWorkspace key={auth.session?.user.id} preview={workspace.enabled} /> : tab === 'imports'
        ? admin && auth.roles.includes('admin') && <ImportWorkspace key={auth.session?.user.id} api={importApi} preview={workspace.enabled} />
        : tab === 'calendar' ? <CalendarWorkspace admin={admin && auth.roles.includes('admin')} preview={workspace.enabled} /> : <OperationsFields preview={workspace.enabled} tab={tab} admin={admin && auth.roles.includes('admin')} />}
      {workspace.enabled && tab === 'calendar' && <div className="admin-v2-switch school-calendar-preview-note">
        <button type="button" className="admin-v2-look" aria-disabled={auth.passwordSaving === true || undefined} onClick={() => lookToggle(true)}>{lookCopy.toOld.short}{lookCopy.toOld.rest}</button>
        <p>{lookCopy.note}</p>
      </div>}
    </section>
  );
}

function OperationsFields({ tab, admin, preview = false }: { preview?: boolean; tab: Exclude<Tab, 'calendar' | 'imports' | 'courses' | 'class-database' | 'registrations'>; admin: boolean }) {
  const copy = useOpsCopy();
  const query = useOpsData();
  const action = useOpsAction(() => query.refetch());
  const workspace = useRef<HTMLFieldSetElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const registerView = tab === 'classes' && admin && new URLSearchParams(location.search).get('view') === 'register';
  const retrying = useRef(false);
  const previousError = useRef(false);
  useEffect(() => {
    if (query.isError && !previousError.current) {
      // A modal makes the outside Retry inert. Release it before disabling
      // stale edits; the dialog's controlled values survive its close event.
      const dialogs = workspace.current?.querySelectorAll<HTMLDialogElement>('dialog[open]');
      dialogs?.forEach(dialog => dialog.close());
      if (dialogs?.length || document.activeElement === document.body)
        requestAnimationFrame(() => retry.current?.focus());
    }
    if (retrying.current && !query.isFetching && (query.data || query.isError)) {
      retrying.current = false;
      requestAnimationFrame(() => {
        if (query.isError) retry.current?.focus();
        else if (document.activeElement === document.body) {
          const note = workspace.current?.querySelector<HTMLTextAreaElement>('.report-picked textarea[name="note"]');
          if (note && !note.disabled && note.getClientRects().length) note.focus();
          else (workspace.current?.querySelector<HTMLElement>('.report-picked summary')
            ?? workspace.current?.querySelector<HTMLElement>('select, button'))?.focus();
        }
      });
    }
    previousError.current = query.isError;
  }, [query.isError, query.isFetching, !!query.data]);
  const retryRead = () => { retrying.current = true; void query.refetch(); };
  if (query.isPending && !query.data) return <p role="status">{copy.loading}</p>;
  if (query.isError && !query.data) return <><p role="alert">{copy.loadError}</p><button ref={retry} type="button" onClick={retryRead}>{copy.retry}</button></>;
  // A successful write can be followed by a failed read. Keep the children and
  // their returned session/drafts mounted; Retry must only repeat the read.
  const props = { data: query.data!, run: action.run, admin };
  return <>
      {action.message && <p role="status" className="ops-message">{action.message}</p>}
      {query.isError && <div className="ops-refresh-error" role="alert"><p>{copy.refreshError}</p><button ref={retry} type="button" disabled={query.isFetching} onClick={retryRead}>{query.isFetching ? copy.loading : copy.retry}</button></div>}
      {/* The new view opens the register from a Go to tile; this nav stays only as its way back (M1). */}
      {tab === 'classes' && admin && (!preview || registerView) && <AdminClassesNav />}
      <fieldset ref={workspace} disabled={action.busy || query.isError} className="ops-workspace" aria-busy={query.isFetching}>
        {tab === 'classes' && !registerView && <ClassesTab {...props} preview={preview} />}
        {tab === 'logs' && <LogsTab {...props} preview={preview} />}
        {tab === 'pay' && <PayTab {...props} preview={preview} />}
        {tab === 'audit' && admin && <AuditTab data={query.data!} />}
        {tab === 'families' && admin && <ParentPasswordCards data={query.data!} accountTarget={new URLSearchParams(location.search).get('account')} />}
      </fieldset>
      {registerView && <ClassRegisterWorkspace preview={preview} />}
    </>;
}

function AdminClassesNav() {
  const copy = useOpsCopy(), registerCopy = useClassRegisterCopy(), location = useLocation();
  const params = new URLSearchParams(location.search);
  const register = params.get('view') === 'register';
  const managementParams = new URLSearchParams(params);
  managementParams.delete('view');
  const registerParams = new URLSearchParams(params);
  registerParams.set('view', 'register');
  const href = (search: URLSearchParams) => { const query = search.toString(); return `/admin/classes${query ? `?${query}` : ''}`; };
  return <nav className="ops-tabs ops-class-view-tabs" aria-label={registerCopy.workspaceNav}>
      <Link to={href(managementParams)} aria-current={!register ? 'page' : undefined}>{copy.tabs.classes}</Link>
      <Link to={href(registerParams)} aria-current={register ? 'page' : undefined}>{registerCopy.tab}</Link>
    </nav>;
}
