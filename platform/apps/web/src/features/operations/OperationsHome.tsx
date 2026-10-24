import { TodayAgenda } from './admin-v2/TodayAgenda';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { AdminHub } from './AdminHub';
import { hasClassTeacherAccess } from './classTeacherAccess';
import { adminRefinementEn } from '../../i18n/adminRefinement.en';
import { adminRefinementTh } from '../../i18n/adminRefinement.th';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, ClipboardCheck, GraduationCap, Wallet, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useOpsData } from './useOps';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';
import { liveSchool, reportsToWrite, workspaceSessions } from './workflowModel';
import { bangkokToday, formatBangkok } from './domain';
import { teacherIncomeShown } from './classFacts';
import './operations.css';
import './workflow.css';

export function OperationsHome({ admin = false }: { admin?: boolean }) {
  // Teachers always have the school look; admins once they turn the new view on.
  const preview = (useSharedAdminWorkspace().enabled && admin) || !admin;
  const auth = useAuth(); const query = useOpsData(); const t = auth.locale === 'en' ? workflowEn : workflowTh;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const refinement = auth.locale === 'en' ? adminRefinementEn : adminRefinementTh;
  const base = admin ? '/admin' : '/teach';
  const tasks = [{to:`${base}/logs`,title:admin?t.review:t.report,help:admin?t.reviewHelp:t.reportHelp,icon:ClipboardCheck},
    {to:`${base}/classes`,title:t.classes,help:t.classesHelp,icon:GraduationCap},
    {to:`${base}/calendar`,title:t.calendar,help:t.calendarHelp,icon:CalendarDays},
    ...(admin || teacherIncomeShown() ? [{to:`${base}/${admin?'pay':'income'}`,title:admin?t.pay:t.income,help:t.payHelp,icon:Wallet}] : []),
    ...(admin ? [{to:`${base}/courses`,title:refinement.courses,help:refinement.coursesHelp,icon:GraduationCap},
      {to:`${base}/imports`,title:refinement.imports,help:refinement.importsHelp,icon:ClipboardCheck},
      {to:`${base}/audit`,title:refinement.audit,help:refinement.auditHelp,icon:ClipboardCheck}] : [])];
  if (query.isPending) return <section className="ops-page"><p role="status">{t.loading}</p></section>;
  if (query.isError) return <section className="ops-page"><p role="alert">{t.loadError}</p><button onClick={()=>void query.refetch()}>{t.retry}</button></section>;
  const data=query.data; const sessions=workspaceSessions(data.sessions,auth.session?.user.id,admin);
  const classes=data.classes.filter(c=>admin || (hasClassTeacherAccess(c, auth.session?.user.id) && ['active','paused'].includes(c.status)));
  const live=liveSchool(data,now); const pending=data.teaching_logs.filter(l=>l.status==='submitted' && (admin || l.author_id===auth.session?.user.id)).length;
  const missing=reportsToWrite(data.sessions,data.teaching_logs,auth.session?.user.id,now).length;
  const today=bangkokToday(new Date(now));
  const daySessions=sessions.filter(s=>new Date(Date.parse(s.starts_at)+7*3600000).toISOString().slice(0,10)===today).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
  return <section className="ops-page ops-home">
    <header><p className="eyebrow">{auth.profile?.display_name}</p><h1>{admin?t.adminTitle:t.teacherTitle}</h1><p>{admin?t.adminIntro:t.teacherIntro}</p></header>
    {admin ? <AdminHub classes={classes} /> : <div className="ops-task-grid">{tasks.map(({to,title,help,icon:Icon})=><Link className="ops-task" key={to} to={to}><Icon size={26} aria-hidden="true"/><span><strong>{title}</strong><small>{help}</small></span><ArrowUpRight size={20} aria-hidden="true"/></Link>)}</div>}
    <dl className="ops-home-metrics">{(admin ? [[t.liveClasses,live.classes],[t.liveStudents,live.students],[t.availableTeachers,live.available],[t.pending,pending]] : [[t.missing,missing],[t.pending,pending]]).map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
    <section><h2>{t.today}</h2>{preview ? <TodayAgenda sessions={daySessions} data={data} locale={auth.locale} base={base} /> : !daySessions.length?<p className="ops-muted">{t.noToday}</p>:<ul className="ops-home-sessions">{daySessions.map(s=><li key={s.id}><div><strong>{data.classes.find(c=>c.id===s.class_id)?.name}</strong><small>{formatBangkok(s.starts_at,auth.locale)} · {s.status==='cancelled'?t.cancelled:t.scheduled}</small></div><Link to={`${base}/calendar?class=${encodeURIComponent(s.class_id)}`}>{t.openCalendar}<ArrowUpRight size={16} aria-hidden="true"/></Link></li>)}</ul>}</section>
    <section><h2>{t.classTools}</h2>{!classes.length?<p>{t.noClasses}</p>:<div className="ops-class-cards">{classes.map(c=><article key={c.id}><span className="ops-badge">{c.status==='active'?t.active:c.status==='paused'?t.paused:t.archived}</span><h3>{c.name}</h3><p>{data.class_members.filter(m=>m.class_id===c.id).length} {t.students}</p><Link to={`${base}/classes?class=${encodeURIComponent(c.id)}`}>{t.openClass}<ArrowUpRight size={18} aria-hidden="true"/></Link></article>)}</div>}</section>
  </section>;
}
