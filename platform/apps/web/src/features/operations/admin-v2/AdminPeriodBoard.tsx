import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { AlertTriangle, ArrowLeftRight, ArrowRight, Ban, CalendarDays, Users, CircleCheck, SignalHigh, SignalLow, SignalMedium, SignalZero } from 'lucide-react';
import { denseBranchIdentity, type DenseDayInput, type DenseDayEntry } from '../denseDayModel';
import { safeCourseName, safeRoom } from '../dayLanesModel';
import { RoomColour } from '../RoomColour';
import { buildPeriodBoard, type PeriodDay, type WorkloadLevel } from './periodBoardModel';
import { isActionableIssue, type BoardIssue } from './roomBoardModel';
import { periodBoardEn, periodBoardTh } from './period-board.i18n';
import { toBranchKeys } from './branchCompareModel';
import { denseCalendarEn } from '../../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../../i18n/denseCalendar.th';
import { SchoolBoardHeader } from './SchoolBoardHeader';
import './period-board.css';

// Bar count rises with load, so the level reads without colour.
const workloadIcons = { free: SignalZero, quiet: SignalLow, busy: SignalMedium, veryBusy: SignalHigh } satisfies Record<WorkloadLevel, unknown>;

export interface AdminPeriodBoardProps {
  input: DenseDayInput; selectedDate?: string; view: 'week' | 'month'; toolbar?: ReactNode;
  allSessions?: DenseDayInput['sessions']; catalogCourseTitles?: ReadonlyMap<string, string>;
  courseForSession?: (session: Record<string, any>) => string;
  branch: string | readonly string[]; onBranchChange: (branch: string[]) => void;
  lens: 'rooms' | 'teachers'; onLensChange: (lens: 'rooms' | 'teachers') => void;
  comfortable?: boolean; onComfortableChange?: (value: boolean) => void;
  coverage?: { from: string; to: string }; unavailableText?: string; dataCurrent?: boolean;
  onDate: (date: string) => void; onOpenDay: (date: string, issueId?: string) => void;
  onSelect: (session: Record<string, any>) => void;
}
export function AdminPeriodBoard(props: AdminPeriodBoardProps) {
  const { input, view, toolbar, onBranchChange, lens, onLensChange, onDate, onOpenDay } = props;
  const branch = toBranchKeys(props.branch);
  const locale = input.locale ?? 'en';
  const copy = locale === 'th' ? periodBoardTh : periodBoardEn;
  const branchCopy = locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const id = useId();
  const selectedDate = props.selectedDate ?? input.selectedDate;
  const unavailableText = props.unavailableText || (props.dataCurrent === false ? copy.verifyData : undefined);
  const [approvedFor, setApprovedFor] = useState<string | null>(null);
  const approvedKey = `${view}:${selectedDate}:${branch.join(',')}:${lens}`;
  const approvedOpen = approvedFor === approvedKey;
  useEffect(() => { setApprovedFor(null); }, [approvedKey, unavailableText]);
  const approvedToggle = useRef<HTMLButtonElement>(null);
  const closeApproved = () => { setApprovedFor(null); approvedToggle.current?.focus(); };
  const [localComfortable, setLocalComfortable] = useState(false);
  const comfortable = props.comfortable ?? localComfortable;
  const setComfortable = (value: boolean) => { if (props.comfortable === undefined) setLocalComfortable(value); props.onComfortableChange?.(value); };
  const rooms = input.rooms.map(room => ({ ...safeRoom(room), id: room.id, colour: room.colour }));
  // Same rule as the day board: a linked branch this school does not have is dropped, not shown as an empty board.
  const scopeKey = branch.filter(key => input.rooms.some(room => denseBranchIdentity(safeRoom(room).branch).key === key)).join('\n');
  const scope = useMemo(() => scopeKey ? scopeKey.split('\n') : [], [scopeKey]);
  const board = useMemo(() => buildPeriodBoard(input, { view, allSessions: props.allSessions, branchKey: scope, lens, coverage: props.coverage, unavailable: !!unavailableText }),
    [input, view, props.allSessions, scope, lens, props.coverage, unavailableText]);
  const dateFormat = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', ...options }).format(new Date(`${date}T12:00:00+07:00`));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const selected = board.days.find(day => day.date === selectedDate);
  const heatMax = Math.max(1, ...board.days.flatMap(day => day.heat));
  const actionIssues = selected?.issues.filter(isActionableIssue) ?? [];
  const approvedIssues = selected?.issues.filter(issue => !isActionableIssue(issue)) ?? [];
  const selectedComplete = !unavailableText && !!selected?.available && !!props.allSessions && selected.agenda.every(entry => input.rooms.some(room => room.id === entry.session.room_id));
  const name = (entry: DenseDayEntry) => props.catalogCourseTitles?.get(entry.classId) || safeCourseName(props.courseForSession?.(entry.session)) || entry.courseName || copy.unknownCourse;
  const issueName = (kind: string) => kind === 'room' || kind === 'teacher' ? copy.overlap : copy[kind as 'cover' | 'shared' | 'permitted' | 'mixed'];
  const dayLabel = (day: PeriodDay) => `${dateFormat(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${day.available ? `${day.records} ${copy.records}, ${day.counts?.actionable ?? 0} ${copy.needsAction}, ${day.counts?.approved ?? 0} ${copy.approved}${day.workload ? `, ${copy.workload} ${copy[day.workload.level]}` : ''}${day.teacherSwitch ? `, ${copy.teacherSwitch} ${day.teacherSwitch}` : ''}` : copy.unavailable}`;
  const workloadChip = (day: PeriodDay) => { if (!day.workload) return null; const Icon = workloadIcons[day.workload.level];
    return <span className="period-workload" data-level={day.workload.level}><Icon size={14} aria-hidden="true" /><span>{copy[day.workload.level]}</span></span>; };
  const switchChip = (day: PeriodDay) => !!day.teacherSwitch && <span className="period-switch"><ArrowLeftRight size={14} aria-hidden="true" /><span>{copy.teacherSwitch}</span> {day.teacherSwitch}</span>;
  const indicators = (day: PeriodDay) => day.counts && (day.records! > 0 || day.counts.total > 0) && <span className="period-counts">
    {([{ key: 'overlap', Icon: AlertTriangle }, { key: 'cover', Icon: Users }, { key: 'cancelled', Icon: Ban }] as const).filter(({ key }) => day.counts![key] > 0).map(({ key, Icon }) =>
      <span key={key} data-kind={key} data-level={day.counts![key] === 0 ? 'zero' : key === 'cancelled' ? 'neutral' : 'high'} title={`${copy[key]}: ${day.counts![key]}`}><Icon size={14} aria-hidden="true" /><span className="period-sr">{copy[key]} </span>{day.counts![key]}</span>)}
  </span>;
  const dayButton = (day: PeriodDay) => <button type="button" key={day.date} className="period-day" data-empty={day.available && day.records === 0} aria-pressed={day.date === selectedDate} aria-current={day.date === today ? 'date' : undefined} aria-label={dayLabel(day)} onClick={() => onDate(day.date)}>
    <span className="period-day-heading"><span>{view === 'week' ? dateFormat(day.date, { weekday: 'short', day: 'numeric' }) : dateFormat(day.date, { day: 'numeric' })}</span>{day.date === today && <span className="period-today">{copy.today}</span>}</span>
    {day.available ? <>{workloadChip(day)}{switchChip(day)}{!!day.records && <span className="period-records">{day.records} <span>{copy.records}</span></span>}{indicators(day)}<span className="period-load-strip" aria-hidden="true">{day.heat.map((value, index) => <i key={index} style={{ opacity: value ? .25 + .75 * value / heatMax : .08 }} />)}</span>
      {!!day.counts?.actionable && <span className="period-phone-total" data-urgent="true" aria-hidden="true">{day.counts.actionable}</span>}</> : <span className="period-unavailable">{copy.unavailable}</span>}
  </button>;
  const matrix = <div className="period-matrix-scroll" role="region" aria-label={copy.matrix} tabIndex={0}><div className="period-matrix">
    <div className="period-grid-row period-grid-heading"><span>{copy[lens]}</span>{board.days.map(day => <span key={day.date}>{dateFormat(day.date, { weekday: 'short', day: 'numeric' })}</span>)}</div>
    {board.rows.map(row => <div className="period-grid-row" key={row.id}><span className="period-row-label">{lens === 'rooms' ? <RoomColour room={rooms.find(room => room.id === row.id)} /> : row.name || copy.unknownTeacher}{lens === 'rooms' && !rooms.some(room => room.id === row.id) && copy.unknownRoom}{lens === 'teachers' && row.weekendBalance && <span className="period-weekend-badge" data-status={row.weekendBalance.status} aria-label={`${copy.weekendBalance}: ${copy[row.weekendBalance.status === 'quiet' ? 'weekendFree' : row.weekendBalance.status]} (${copy.satShort}: ${row.weekendBalance.sat}, ${copy.sunShort}: ${row.weekendBalance.sun})`}>{copy[row.weekendBalance.status === 'quiet' ? 'weekendFree' : row.weekendBalance.status]}</span>}</span>
      {row.cells.map(cell => <button type="button" key={cell.date} disabled={cell.records === null} data-issue={!!cell.actionableCount} aria-pressed={cell.date === selectedDate} aria-label={`${row.name || (lens === 'rooms' ? copy.unknownRoom : copy.unknownTeacher)}, ${dateFormat(cell.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${cell.records === null ? copy.unavailable : `${cell.records} ${copy.records}, ${cell.actionableCount ?? 0} ${copy.needsAction}`}`} style={{ '--period-load': cell.records === null ? 0 : Math.min(1, cell.records / Math.max(1, board.maxCellCount)) } as CSSProperties} onClick={() => onDate(cell.date)}>{cell.records === null ? '—' : cell.records || ''}{!!cell.actionableCount && <span><AlertTriangle size={13} aria-hidden="true" />{cell.actionableCount}</span>}</button>)}
    </div>)}
    <div className="period-grid-row period-grid-total"><strong>{copy.total}</strong>{board.days.map(day => <span key={day.date}>{day.records === null ? '—' : day.records || ''}</span>)}</div>
  </div></div>;
  const issueList = (items: BoardIssue[], listId?: string) => <ol id={listId} className="period-issue-list">{items.map(issue => <li key={issue.id}><button type="button" onClick={() => selected && onOpenDay(selected.date, issue.id)}>
    <span className="period-issue-title" data-neutral={!isActionableIssue(issue)}>{isActionableIssue(issue) ? <AlertTriangle size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}{issueName(issue.kind)}</span>
    {issue.entries.map(entry => <span className="period-issue-entry" key={entry.session.id}><strong>{name(entry)}</strong><span>{entry.startTime}–{entry.endTime} <RoomColour room={rooms.find(room => room.id === entry.session.room_id)} /></span><span>{entry.teacherName || copy.unknownTeacher}</span></span>)}
  </button></li>)}</ol>;
  const leading = view === 'month' && board.days.length ? new Date(`${board.days[0].date}T12:00:00+07:00`).getUTCDay() : 0;
  return <section className="admin-period-board" lang={locale} aria-labelledby={`${id}-title`} data-view={view} data-admin-period={view} data-density={comfortable ? 'comfortable' : 'overview'}>
    <SchoolBoardHeader id={`${id}-title`} locale={locale} toolbar={toolbar}
      branches={board.branches.map(value => ({ key: value.key, name: branchCopy.branchNames[value.key] ?? value.name }))}
      branch={scope} onBranchChange={onBranchChange} lens={lens} onLensChange={onLensChange}
      comfortable={comfortable} onComfortableChange={setComfortable}
      records={!unavailableText && board.days.every(day => day.available) ? board.days.reduce((sum, day) => sum + (day.records ?? 0), 0) : undefined}
      />
    {unavailableText ? <p role="status">{unavailableText}</p> : <div className="period-layout"><div className="period-main">
      {view === 'week' ? <><div className="period-week-scroll"><div className="period-week-days"><span className="period-week-spacer" />{board.days.map(dayButton)}</div></div><div className="period-desktop-matrix">{matrix}</div><details className="period-mobile-matrix"><summary>{copy.more}</summary>{matrix}</details></> :
        <div className="period-month"><div className="period-weekdays">{Array.from({ length: 7 }, (_, day) => <span key={day}>{dateFormat(`2026-10-${String(18 + day).padStart(2, '0')}`, { weekday: 'short' })}</span>)}</div><div className="period-month-days">{Array.from({ length: leading }, (_, i) => <span key={`pad-${i}`} aria-hidden="true" />)}{board.days.map(dayButton)}</div></div>}
      <div className="period-legend"><span><AlertTriangle size={14} aria-hidden="true" />{copy.overlap}</span><span><Users size={14} aria-hidden="true" />{copy.cover}</span><span><Ban size={14} aria-hidden="true" />{copy.cancelled}</span><span className="period-today">{copy.today}</span>{view === 'week' && <span>{copy.low} → {copy.high}</span>}
        <span className="period-legend-workload">{copy.workload}:{(Object.keys(workloadIcons) as WorkloadLevel[]).map(level => { const Icon = workloadIcons[level]; return <span key={level} className="period-workload" data-level={level}><Icon size={14} aria-hidden="true" />{copy[level]}</span>; })}</span>
        <span className="period-switch"><ArrowLeftRight size={14} aria-hidden="true" />{copy.teacherSwitch}</span></div>
    </div><aside className="period-detail" aria-labelledby={`${id}-selected`}><h3 id={`${id}-selected`}>{selected ? dateFormat(selected.date, { weekday: 'long', day: 'numeric', month: 'long' }) : copy.selected}</h3>
      {selected?.available ? <>
        <div className="period-action-band" data-urgent={actionIssues.length > 0}>
          <strong>{actionIssues.length ? `${copy.needsAction} ${actionIssues.length}` : selectedComplete ? copy.allClear : copy.verifyData}</strong>
          <span>{selected.records} {copy.records}</span>
          {!!approvedIssues.length && <div className="period-approved" onKeyDown={event => { if (event.key === 'Escape' && approvedOpen) { event.preventDefault(); event.stopPropagation(); closeApproved(); } }}>
            <button ref={approvedToggle} type="button" aria-expanded={approvedOpen} aria-controls={`${id}-approved`} onClick={() => setApprovedFor(approvedOpen ? null : approvedKey)}>{copy.approved} {approvedIssues.length}</button>
            {approvedOpen && issueList(approvedIssues, `${id}-approved`)}
          </div>}
        </div>
        {selected.workload && <p className="period-workload-detail">{workloadChip(selected)}<span>{copy.busiestHour}: {selected.workload.peak} / {selected.workload.rooms} {copy.roomsInUse}</span></p>}
        {!!selected.teacherSwitch && <p className="period-switch-detail">{switchChip(selected)}<span>{copy.switchHint}</span></p>}
        <div className="period-actions">{!!actionIssues.length && <button type="button" className="period-primary" onClick={() => onOpenDay(selected.date, actionIssues[0].id)}>{copy.review} {actionIssues.length} <ArrowRight size={16} aria-hidden="true" /></button>}<button type="button" onClick={() => onOpenDay(selected.date)}><CalendarDays size={16} aria-hidden="true" />{copy.openDay}</button></div>
        {!!actionIssues.length && <><h4>{copy.issueFirst}</h4>{issueList(actionIssues)}</>}
        {!actionIssues.length && selectedComplete && <p>{copy.noIssues}</p>}
      </> : <p>{copy.unavailable}</p>}
    </aside></div>}
    {!unavailableText && selected?.available && <footer className="period-bottom"><span>{copy.selected}: {dateFormat(selected.date, { day: 'numeric', month: 'short' })} · {selected.records} {copy.records}</span>{!!actionIssues.length && <button type="button" onClick={() => onOpenDay(selected.date, actionIssues[0].id)}>{copy.review} 1 / {actionIssues.length}<ArrowRight size={16} aria-hidden="true" /></button>}<button type="button" onClick={() => onOpenDay(selected.date)}>{copy.openDay}</button></footer>}
  </section>;
}
