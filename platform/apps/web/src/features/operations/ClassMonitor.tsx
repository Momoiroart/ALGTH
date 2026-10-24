import { CalendarDays, CircleCheck, Clock, FileClock, Minus, RotateCcw, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { bangkokDay } from './calendarModel';
import { classMonitorRows, monitorCounts, MONITOR_STATES, type MonitorState } from './classMonitorModel';
import type { OpsData, Row } from './useOps';

const ICONS: Record<MonitorState, LucideIcon> = { none: Minus, draft: FileClock, submitted: Clock, rejected: RotateCcw, approved: CircleCheck, upcoming: CalendarDays };
const NEXT: MonitorState[] = ['rejected', 'submitted', 'none', 'draft'];

/** Rework row 4: admins see every class, teachers their own meetings; RLS decides what data holds. */
export function ClassMonitor({ data, teacherId, onPick }: { data: OpsData; teacherId?: string; onPick?: (session: Row) => void }) {
  const auth = useAuth();
  const copy = auth.locale === 'en' ? reportsEn : reportsTh;
  const heading = useId();
  // shortcut: current Bangkok month only, add month paging when the Owner asks for past months here.
  const month = bangkokDay(Date.now()).slice(0, 7);
  const sessions = teacherId ? data.sessions.filter(s => s.teacher_id === teacherId) : data.sessions;
  const rows = classMonitorRows(data.classes, sessions, data.teaching_logs, month);
  const totals = monitorCounts(rows.flatMap(r => r.cells));
  const day = new Intl.DateTimeFormat(auth.locale === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
  return (
    <section className="report-monitor" aria-labelledby={heading}>
      <h2 id={heading}>{copy.monitorTitle}</h2>
      <p className="ops-muted">{copy.monitorHelp}</p>
      <ul className="report-monitor-legend">
        {MONITOR_STATES.map(state => { const Icon = ICONS[state]; return (
          <li key={state} data-state={state}><Icon size={16} aria-hidden="true" />{copy.monitorStates[state]} <strong>{totals[state]}</strong></li>
        ); })}
      </ul>
      {rows.length === 0 ? <p className="ops-muted">{copy.monitorEmpty}</p> : <ul className="report-monitor-rows">
        {rows.map(({ cls, cells }) => {
          const counts = monitorCounts(cells);
          const next = NEXT.find(state => counts[state] > 0);
          return (
            <li key={cls.id}>
              <div className="report-monitor-class">
                <strong>{cls.name}</strong>
                <span>{next ? `${copy.monitorNext}: ${copy.monitorStates[next]} ${counts[next]}` : copy.monitorDone}</span>
              </div>
              <ol className="report-monitor-cells">
                {cells.map(({ session, log, state }) => {
                  const Icon = ICONS[state];
                  const label = `${day.format(new Date(session.starts_at))}, ${copy.monitorStates[state]}`;
                  const inner = <><span aria-hidden="true">{day.formatToParts(new Date(session.starts_at)).find(p => p.type === 'day')?.value}</span><Icon size={16} aria-hidden="true" /></>;
                  return (
                    <li key={session.id} data-state={state}>
                      {!teacherId && log ? <Link to={{ search: `?report=${log.id}` }} aria-label={label} title={label}>{inner}</Link>
                        : onPick && ['none', 'draft', 'rejected'].includes(state) ? <button type="button" aria-label={label} title={label} onClick={() => onPick(session)}>{inner}</button>
                          : <span role="img" aria-label={label} title={label}>{inner}</span>}
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ul>}
    </section>
  );
}
