import { TodayAgenda } from './admin-v2/TodayAgenda';
import { TeacherToday } from './admin-v2/TeacherToday';
import { useReportAsk } from './admin-v2/RemindInApp';
import { askedOnToday } from './admin-v2/reportReminderModel';
import { useScheduleChanges } from './admin-v2/useScheduleChanges';
import { scheduleChanges } from './admin-v2/scheduleChangesModel';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { AdminHub } from './AdminHub';
import { hasClassTeacherAccess } from './classTeacherAccess';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useOpsData } from './useOps';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';
import { liveSchool, reportsToWrite, workspaceSessions } from './workflowModel';
import { bangkokToday, formatBangkok } from './domain';
import './operations.css';
import './workflow.css';

export function OperationsHome({ admin = false }: { admin?: boolean }) {
  const preview = useSharedAdminWorkspace().enabled;
  const auth = useAuth(); const query = useOpsData(); const t = auth.locale === 'en' ? workflowEn : workflowTh;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const ask = useReportAsk(!admin && auth.roles.includes('teacher'));
  const looked = useScheduleChanges(!admin && auth.roles.includes('teacher'));
  if (query.isPending) return <section className="ops-page"><p role="status">{t.loading}</p></section>;
  if (query.isError) return <section className="ops-page"><p role="alert">{t.loadError}</p><button onClick={()=>void query.refetch()}>{t.retry}</button></section>;
  const data=query.data; const sessions=workspaceSessions(data.sessions,auth.session?.user.id,admin);
  const classes=data.classes.filter(c=>admin || (hasClassTeacherAccess(c, auth.session?.user.id) && ['active','paused'].includes(c.status)));
  const today=bangkokToday(new Date(now));
  const daySessions=sessions.filter(s=>new Date(Date.parse(s.starts_at)+7*3600000).toISOString().slice(0,10)===today).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
  if (!admin) { const toWrite=reportsToWrite(data.sessions,data.teaching_logs,auth.session?.user.id,now);
    return <TeacherToday data={data} me={auth.session?.user.id} now={now} locale={auth.locale} displayName={auth.profile?.display_name} daySessions={daySessions}
      toWrite={toWrite} asked={askedOnToday(ask,data.sessions,data.teaching_logs,auth.session?.user.id,now)} classes={classes}
      changes={scheduleChanges(data.sessions,data.classes,auth.session?.user.id,now,looked.changes)} changesFailed={looked.failed} />; }
  // Admin home; teachers have the school look above.
  const live=liveSchool(data,now); const pending=data.teaching_logs.filter(l=>l.status==='submitted').length;
  return <section className="ops-page ops-home">
    <header><p className="eyebrow">{auth.profile?.display_name}</p><h1>{t.adminTitle}</h1><p>{t.adminIntro}</p></header>
    <AdminHub classes={classes} />
    <dl className="ops-home-metrics">{[[t.liveClasses,live.classes],[t.liveStudents,live.students],[t.availableTeachers,live.available],[t.pending,pending]].map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
    <section><h2>{t.today}</h2>{preview ? <TodayAgenda sessions={daySessions} data={data} locale={auth.locale} base="/admin" /> : !daySessions.length?<p className="ops-muted">{t.noToday}</p>:<ul className="ops-home-sessions">{daySessions.map(s=><li key={s.id}><div><strong>{data.classes.find(c=>c.id===s.class_id)?.name}</strong><small>{formatBangkok(s.starts_at,auth.locale)} · {s.status==='cancelled'?t.cancelled:t.scheduled}</small></div><Link to={`/admin/calendar?class=${encodeURIComponent(s.class_id)}`}>{t.openCalendar}<ArrowUpRight size={16} aria-hidden="true"/></Link></li>)}</ul>}</section>
    <section><h2>{t.classTools}</h2>{!classes.length?<p>{t.noClasses}</p>:<div className="ops-class-cards">{classes.map(c=><article key={c.id}><span className="ops-badge">{c.status==='active'?t.active:c.status==='paused'?t.paused:t.archived}</span><h3>{c.name}</h3><p>{data.class_members.filter(m=>m.class_id===c.id).length} {t.students}</p><Link to={`/admin/classes?class=${encodeURIComponent(c.id)}`}>{t.openClass}<ArrowUpRight size={18} aria-hidden="true"/></Link></article>)}</div>}</section>
  </section>;
}
