import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, BellRing, CalendarDays, CheckCircle2, ClipboardCheck, GraduationCap, Wallet, type LucideIcon } from 'lucide-react';
import type { OpsData, Row } from '../useOps';
import { formatBangkok } from '../domain';
import { reportDisplayStatus } from '../reportModel';
import { teacherIncomeShown } from '../classFacts';
import { workflowEn } from '../../../i18n/workflow.en';
import { workflowTh } from '../../../i18n/workflow.th';
import { teacherTodayEn, teacherTodayTh } from './teacher-today.i18n';
import { TodayAgenda } from './TodayAgenda';
import './school-today.css';
import './teacher-today.css';

/** Teacher home in the school look: reads only the already-loaded, teacher-scoped data the old home used. */
export function TeacherToday({ data, me, now, locale, displayName, daySessions, toWrite, classes, asked = [] }: {
  data: OpsData; me: string | undefined; now: number; locale: 'en' | 'th'; displayName?: string;
  daySessions: Row[]; toWrite: Row[]; classes: Row[]; asked?: Row[];
}) {
  const t = locale === 'en' ? workflowEn : workflowTh, copy = locale === 'en' ? teacherTodayEn : teacherTodayTh;
  const id = useId();
  const mine = data.teaching_logs.filter(l => l.author_id === me);
  // Same rule as the report form's "sent back" note; a cancelled meeting's report is history, not work.
  const sentBack = mine.filter(l => !!l.review_reason && ['rejected', 'draft'].includes(reportDisplayStatus(l, data.sessions.find(s => s.id === l.session_id))));
  const waiting = mine.filter(l => l.status === 'submitted').length;
  const oldest = [...toWrite].sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const className = (classId: string) => data.classes.find(c => c.id === classId)?.name ?? '';
  const cards: ReactNode[] = [];
  // Card 13: the office's in-app ask leads, with its list, until each of them is written.
  if (asked.length) cards.push(<li key="asked" className="school-today-issue" data-kind="asked">
    <strong><BellRing size={18} aria-hidden="true" />{copy.officeAsked(asked.length)}</strong>
    <ul className="teacher-today-asked">{asked.map(s => <li key={s.id}>{className(s.class_id)} · {formatBangkok(s.starts_at, locale)}</li>)}</ul>
    <Link to="/teach/logs">{copy.writeReports}</Link></li>);
  if (oldest) cards.push(<li key="write" className="school-today-issue" data-kind="write">
    <strong><AlertTriangle size={18} aria-hidden="true" />{copy.toWrite(toWrite.length)}</strong>
    <span>{copy.oldest(className(oldest.class_id), formatBangkok(oldest.starts_at, locale))}</span>
    <Link to="/teach/logs">{copy.writeReports}</Link></li>);
  if (sentBack.length) cards.push(<li key="back" className="school-today-issue" data-kind="sent-back">
    <strong><AlertTriangle size={18} aria-hidden="true" />{copy.sentBack(sentBack.length)}</strong>
    <span>{copy.reason(String(sentBack[0].review_reason))}</span>
    <Link to="/teach/logs">{copy.fixReports}</Link></li>);
  const jumps: [LucideIcon, string, string, string, boolean][] = [
    [ClipboardCheck, t.report, t.reportHelp, '/teach/logs', cards.length > 0],
    [GraduationCap, t.classes, t.classesHelp, '/teach/classes', false],
    [CalendarDays, t.calendar, t.calendarHelp, '/teach/calendar', false],
    ...(teacherIncomeShown() ? [[Wallet, t.income, t.payHelp, '/teach/income', false] as [LucideIcon, string, string, string, boolean]] : []),
  ];
  const day = new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(now));
  return <section className="ops-page ops-home admin-v2 school-today teacher-today">
    <header><p className="eyebrow">{displayName}</p><h1>{t.teacherTitle}</h1><p className="school-today-day">{day}</p></header>
    {cards.length ? <section className="school-today-band" data-state="issues" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}>{copy.needYou(cards.length)}</h2>
      <ul className="school-today-issues">{cards}</ul>
    </section> : <section className="school-today-band" data-state="clear" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}><CheckCircle2 size={22} aria-hidden="true" />{copy.allClear}</h2><p>{copy.allClearHint}</p>
    </section>}
    <Panel id={`${id}-today`} title={t.today} action={<Link to="/teach/calendar">{t.calendar}</Link>}>
      <TodayAgenda sessions={daySessions} data={data} locale={locale} base="/teach" />
    </Panel>
    <div className="school-today-grid">
      <Panel id={`${id}-reports`} title={copy.reports} action={<Link to="/teach/logs">{copy.openReports}</Link>}>
        <dl className="school-today-kpis">
          <div data-issue={toWrite.length > 0 || undefined}><dt>{copy.toWriteKpi}</dt><dd>{toWrite.length}</dd></div>
          <div><dt>{copy.waitingKpi}</dt><dd>{waiting}</dd></div>
          <div data-issue={sentBack.length > 0 || undefined}><dt>{copy.sentBackKpi}</dt><dd>{sentBack.length}</dd></div>
        </dl>
      </Panel>
      <Panel id={`${id}-classes`} title={copy.myClasses} action={classes.length > 0 && <Link to="/teach/classes">{t.classes}</Link>}>
        {!classes.length ? <p>{t.noClasses}</p> : <ul className="teacher-today-classes">{classes.map(c => <li key={c.id}>
          <Link to={`/teach/classes?class=${encodeURIComponent(c.id)}`}>
            <span><strong>{c.name}</strong><small>{data.class_members.filter(m => m.class_id === c.id).length} {t.students}{c.status === 'paused' ? ` · ${t.paused}` : ''}</small></span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link></li>)}</ul>}
      </Panel>
    </div>
    <nav className="school-today-jumps" aria-labelledby={`${id}-jumps`}>
      <h2 id={`${id}-jumps`}>{copy.goTo}</h2>
      <ul>{jumps.map(([Icon, title, line, to, flagged]) => <li key={to}><Link to={to}>
        <Icon size={22} aria-hidden="true" /><span><strong>{title}</strong><small data-issue={flagged || undefined}>{line}</small></span><ArrowRight size={18} aria-hidden="true" />
      </Link></li>)}</ul>
    </nav>
  </section>;
}

function Panel({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="school-today-panel" aria-labelledby={id}><header><h2 id={id}>{title}</h2>{action}</header>{children}</section>;
}
