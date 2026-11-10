import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, Clock, FileClock, Heart, Receipt, Settings, Users, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { useOpsData } from '../useOps';
import { bangkokToday } from '../domain';
import { denseUnassignedBranch, type DenseDayEntry } from '../denseDayModel';
import { registrationApi } from '../registrations/api';
import { adminTodayEn, adminTodayTh } from '../../../i18n/admin-today';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { denseCalendarEn } from '../../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../../i18n/denseCalendar.th';
import { useSharedAdminWorkspace } from './useAdminWorkspace';
import { buildToday, type TodayIssue, type TodaySummary } from './todayModel';
import '../operations.css';
import './workspace.css';
import './school-today.css';

type Copy = typeof adminTodayEn;
const VISIBLE_ISSUES = 4;
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const at = (ms: number) => clock.format(new Date(ms));
const calendarFor = (entry: DenseDayEntry) => `/admin/calendar?class=${encodeURIComponent(entry.classId)}`;

/** Admin V2 landing (/admin/today): what needs the admin now, read from the already-loaded, role-scoped school data. */
export function AdminToday() {
  const auth = useAuth(), workspace = useSharedAdminWorkspace(), query = useOpsData();
  const admin = auth.roles.includes('admin');
  const signups = useQuery({ queryKey: ['today-signups', auth.session?.user.id], enabled: admin && workspace.enabled, queryFn: () => registrationApi.list('new') });
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const copy = auth.locale === 'en' ? adminTodayEn : adminTodayTh;
  const date = bangkokToday(new Date(now));
  const summary = useMemo(() => query.data && buildToday({ ...query.data, date, now, locale: auth.locale }), [query.data, date, now, auth.locale]);
  if (!admin || !workspace.enabled) return <Navigate to="/admin" replace />;
  const day = new Intl.DateTimeFormat(auth.locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(now));
  return <section className="ops-page admin-v2 school-today">
    <header><h1>{copy.title}</h1><p className="school-today-day">{day} · {copy.allBranches}</p></header>
    {summary ? <TodayBody summary={summary} signups={signups.data?.length ?? 0} signupsFailed={signups.isError} retrySignups={() => void signups.refetch()} classes={query.data!.classes.filter(c => c.status === 'active').length}
      parents={new Set(query.data!.user_roles.filter(r => r.role === 'parent').map(r => r.user_id)).size} now={now} copy={copy} locale={auth.locale} />
      : query.isError ? <div className="school-today-error" role="alert"><p>{copy.loadError}</p><button type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div>
      : <TodaySkeleton copy={copy} />}
  </section>;
}

function TodaySkeleton({ copy }: { copy: Copy }) {
  return <div className="school-today-skeleton" aria-busy="true">
    <p role="status" className="school-today-band" data-state="loading">{copy.checking}</p>
    <div className="school-today-grid">{[0, 1, 2, 3].map(i => <div key={i} className="school-today-panel" />)}</div>
  </div>;
}

function TodayBody({ summary, signups, signupsFailed = false, retrySignups, classes, parents, now, copy, locale }: { summary: TodaySummary; signups: number; signupsFailed?: boolean; retrySignups?: () => void; classes: number; parents: number; now: number; copy: Copy; locale: 'en' | 'th' }) {
  const board = locale === 'en' ? adminBoardEn : adminBoardTh, branchNames = (locale === 'en' ? denseCalendarEn : denseCalendarTh).branchNames;
  const id = useId();
  const branch = (key: string, name: string) => key === denseUnassignedBranch ? copy.noBranch : branchNames[key] ?? name;
  const where = (e: DenseDayEntry) => `${branch(e.branchKey, e.branchName)} ${e.classCode || board.unknownClass}`;
  const cards = summary.issues.map(issue => <IssueCard key={issue.key} issue={issue} copy={copy} where={where} branchOf={e => branch(e.branchKey, e.branchName)} />);
  if (signups) cards.push(<li key="signups" className="school-today-issue" data-kind="signup">
    <strong><AlertTriangle size={18} aria-hidden="true" />{copy.signups(signups)}</strong><span>{copy.signupsDetail}</span>
    <Link to="/admin/queue">{copy.review}</Link></li>);
  // G9: a failed sign-up check counted as none, so the band could say All clear; it now says the check did not run.
  else if (signupsFailed) cards.push(<li key="signups" className="school-today-issue" data-kind="signup" role="alert">
    <strong><AlertTriangle size={18} aria-hidden="true" />{copy.signupsError}</strong><span>{copy.signupsErrorDetail}</span>
    <button type="button" onClick={retrySignups}>{copy.retry}</button></li>);
  const maxHour = Math.max(1, ...summary.hours.map(h => h.count)), maxBranch = Math.max(1, ...summary.branches.map(b => b.count));
  const { switch: needsSwitch, busy, free } = summary.workload;
  const jumps: [LucideIcon, string, string, string, boolean][] = [
    [Users, copy.classes, copy.classesLine(classes), '/admin/classes', false],
    [CalendarDays, copy.calendar, copy.calendarLine(summary.classes, summary.issues.length), '/admin/calendar', summary.issues.length > 0],
    [Heart, copy.people, copy.peopleLine(parents), '/admin/families', false],
    [Receipt, copy.money, copy.moneyLine, '/admin/pay', false],
    [FileClock, copy.records, copy.recordsLine, '/admin/audit', false],
    [Settings, copy.setup, copy.setupLine, '/admin/classes#class-setup', false],
  ];
  return <>
    {cards.length ? <section className="school-today-band" data-state="issues" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}>{copy.needYou(cards.length)}</h2><p>{copy.oldestFirst}</p>
      <ul className="school-today-issues">{cards.slice(0, VISIBLE_ISSUES)}</ul>
      {cards.length > VISIBLE_ISSUES && <details><summary>{copy.moreIssues(cards.length - VISIBLE_ISSUES)}</summary><ul className="school-today-issues">{cards.slice(VISIBLE_ISSUES)}</ul></details>}
    </section> : <section className="school-today-band" data-state="clear" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}><CheckCircle2 size={22} aria-hidden="true" />{copy.allClear}</h2><p>{copy.allClearHint}</p>
    </section>}
    <div className="school-today-grid">
      <Panel id={`${id}-now`} title={copy.rightNow(at(now))}>
        <dl className="school-today-kpis">
          <div><dt>{copy.running}</dt><dd>{summary.running}</dd></div>
          <div><dt>{copy.classesToday}</dt><dd>{summary.classes}</dd></div>
          <div><dt>{copy.roomsInUse}</dt><dd>{summary.roomsInUse}/{summary.rooms}</dd></div>
          <div><dt>{copy.teachersOnDuty}</dt><dd>{summary.teachers}</dd></div>
        </dl>
        <p className="school-today-strip-title">{copy.perHour}</p>
        <ol className="school-today-strip">{summary.hours.map(h => {
          const hour = `${String(h.hour).padStart(2, '0')}:00`;
          return <li key={h.hour} data-issue={h.issue || undefined}>
            <span className="school-today-sr-only">{copy.hourLabel(hour, h.count, h.issue)}</span>
            <span aria-hidden="true" className="school-today-bar" style={{ blockSize: `${Math.round(h.count / maxHour * 100)}%` }}>{h.issue && <AlertTriangle size={12} aria-hidden="true" />}</span>
            <span aria-hidden="true">{String(h.hour).padStart(2, '0')}</span></li>;
        })}</ol>
        {summary.hours.some(h => h.issue) && <p className="school-today-hint">{copy.issueHour}</p>}
      </Panel>
      <Panel id={`${id}-branches`} title={copy.branchesToday}>
        <ul className="school-today-branches">{summary.branches.map(b => <li key={b.key}>
          <Link to={`/admin/calendar?branches=${encodeURIComponent(b.key.replace(/^branch:/, ''))}`} data-branch={b.key}>
            <span className="school-today-branch-name">{branch(b.key, b.name)}</span>
            <span className="school-today-meter" aria-hidden="true"><span style={{ inlineSize: `${Math.round(b.count / maxBranch * 100)}%` }} /></span>
            <span className="school-today-branch-line">{copy.branchLine(b.count, b.rooms)}</span>
            {b.issues > 0 && <span className="school-today-risk"><AlertTriangle size={16} aria-hidden="true" />{copy.branchIssues(b.issues)}</span>}
            <ArrowRight size={16} aria-hidden="true" />
          </Link></li>)}</ul>
        <p className="school-today-hint">{copy.branchHint}</p>
      </Panel>
      <Panel id={`${id}-work`} title={copy.workload}>
        <ul className="school-today-work">
          <li data-tone="risk"><AlertTriangle size={18} aria-hidden="true" /><strong>{copy.needsSwitch(needsSwitch.count)}</strong>
            {needsSwitch.example && <span>{copy.switchExample(needsSwitch.example.teacherName, needsSwitch.example.startTime)}</span>}</li>
          <li data-tone="busy"><Clock size={18} aria-hidden="true" /><strong>{copy.veryBusy(busy.count)}</strong>
            {busy.example && <span>{copy.busyExample(busy.example.entry.teacherName, busy.example.classes)}</span>}</li>
          <li data-tone="calm"><CheckCircle2 size={18} aria-hidden="true" /><strong>{copy.freeNow(free.count)}</strong>
            {free.example && <span>{free.example.until === null ? copy.freeRest(free.example.entry.teacherName) : copy.freeUntil(free.example.entry.teacherName, at(free.example.until))}</span>}</li>
        </ul>
      </Panel>
      <Panel id={`${id}-next`} title={copy.nextUp} action={<Link to="/admin/calendar">{copy.openCalendar}</Link>}>
        {summary.next.length ? <ol className="school-today-next">{summary.next.map(e => {
          const flagged = summary.flagged.has(String(e.session.id));
          return <li key={e.session.id} data-issue={flagged || undefined}>
            <time dateTime={e.session.starts_at}>{e.startTime}</time>
            <span className="school-today-room" data-branch={e.branchKey}>{e.roomName}</span>
            <span><strong>{e.classCode || board.unknownClass}</strong>{e.courseName && ` · ${e.courseName}`}</span>
            <span className="school-today-teacher">{e.teacherName || board.unassignedTeacher}{flagged && <><AlertTriangle size={14} aria-hidden="true" /><span className="school-today-sr-only">{copy.issueMark}</span></>}</span>
          </li>;
        })}</ol> : <p>{copy.noNext}</p>}
      </Panel>
    </div>
    <nav className="school-today-jumps" aria-labelledby={`${id}-jumps`}>
      <h2 id={`${id}-jumps`}>{copy.goTo}</h2>
      <ul>{jumps.map(([Icon, title, line, to, flagged]) => <li key={to}><Link to={to}>
        <Icon size={22} aria-hidden="true" /><span><strong>{title}</strong><small data-issue={flagged || undefined}>{line}</small></span><ArrowRight size={18} aria-hidden="true" />
      </Link></li>)}</ul>
    </nav>
  </>;
}

function Panel({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="school-today-panel" aria-labelledby={id}><header><h2 id={id}>{title}</h2>{action}</header>{children}</section>;
}

/** A class code such as "C-00000001" never breaks at its hyphen; the text itself is unchanged. */
export function keepCodesWhole(text: string, codes: string[]): ReactNode {
  const unique = [...new Set(codes)].sort((x, y) => y.length - x.length);
  if (!unique.length) return text;
  const pattern = new RegExp(`(${unique.map(code => code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return text.split(pattern).map((part, i) => i % 2 ? <span key={i} className="school-today-code">{part}</span> : part);
}

function IssueCard({ issue, copy, where, branchOf }: { issue: TodayIssue; copy: Copy; where: (e: DenseDayEntry) => string; branchOf: (e: DenseDayEntry) => string }) {
  const [a, b] = issue.entries;
  const until = b ? Math.min(Date.parse(a.session.ends_at), Date.parse(b.session.ends_at)) : Date.parse(a.session.ends_at);
  const time = `${at(issue.at)}–${at(until)}`;
  const [title, detail, action] = issue.kind === 'clash'
    ? [`${a.teacherName} · ${where(a)} + ${where(b)}`, `${time} · ${a.branchKey === b.branchKey ? copy.clashSameBranch : copy.clashTwoBranches}`, copy.fixOverlap]
    : issue.kind === 'room' ? [copy.roomTitle(`${branchOf(a)} ${a.roomName}`), `${time} · ${a.classCode} + ${b.classCode} · ${copy.roomDetail}`, copy.fixRoom]
    : [copy.noTeacher(where(a)), `${time} · ${a.courseName ? `${a.courseName} · ` : ''}${copy.freeFit(issue.free ?? 0)}`, copy.assignCover];
  const codes = issue.entries.map(e => e?.classCode).filter((code): code is string => !!code);
  return <li className="school-today-issue" data-kind={issue.kind}>
    <strong><AlertTriangle size={18} aria-hidden="true" /><span>{keepCodesWhole(title, codes)}</span></strong><span>{keepCodesWhole(detail, codes)}</span>
    <Link to={calendarFor(issue.kind === 'clash' ? b : a)}>{action}</Link>
  </li>;
}
