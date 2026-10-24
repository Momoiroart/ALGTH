import { RoomColour, RoomColourLegend } from './RoomColour';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, CircleSlash, Columns3, MapPin, Search, TriangleAlert } from 'lucide-react';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import {
  countDenseClasses, denseShortClassId, denseUnassignedBranch, filterDenseDay, groupDenseDay,
  type DenseBranchGroup, type DenseDayInput,
} from './denseDayModel';
import './denseDay.css';
import { CalendarMixedStatus, CalendarLegend, CalendarClassStatus, CalendarCancelledCount, calendarBranchTone } from './CalendarAppearance';
import { buildSafeDay, dayConflicts, dayRelations, dayPeak, safeRoom } from './dayLanesModel';
import { DayRelationList, goToMeeting, prefersReducedMotion, type DayRelationContext } from './DayRelations';
import { NO_ROOM_YET, roomMatches, WEEK_CROWDED_COLUMNS } from './weekCalendarModel';
import { denseBranchIdentity } from './denseDayModel';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { DayConflictFlags, DayLanes } from './DayLanes';
import { DayReportIndicators } from './DayReportIndicators';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';

export interface DayAgendaFilters { query?: string; branchKey?: string; roomId?: string }
export interface DenseDayAgendaProps extends DenseDayInput {
  locale: 'en' | 'th';
  /** Month data has not loaded; do not describe unknown results as empty. */
  unavailableText?: string;
  onSelectSession: (session: Record<string, any>) => void;
  /** Resolve a multi-course class from the caller's existing class_courses data. */
  courseForSession?: (session: Record<string, any>) => string;
  /** Unfiltered month data for cross-branch/resource conflict indicators. */
  allSessions?: Record<string, any>[];
  admin?: boolean;
  /** Role-visible rows before the caller's class/status filters; counts only. */
  scopeSessions?: Record<string, any>[];
  /** Day/Week share filters; Month can retain its existing local controls. */
  filters?: DayAgendaFilters;
  onFilters?: (filters: DayAgendaFilters) => void;
  /** Effective Day-only filters for export; automatic defaults stay local. */
  onDisplayFilters?: (filters: DayAgendaFilters) => void;
  /** A combined Month/Day page already has the shared legend beside the month. */
  showLegend?: boolean;
  /** Time canvas above the readable list; resource lanes remain alternate views. */
  timeline?: ReactNode;
}

/** One date → searchable branch groups → existing session-detail dialog. */
export function DenseDayAgenda(props: DenseDayAgendaProps) {
  const id = useId();
  const copy = props.locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const [localFilters, setLocalFilters] = useState<DayAgendaFilters>({});
  const filters = props.filters ?? localFilters;
  const { query = '', roomId = '' } = filters;
  const changeFilters = (value: DayAgendaFilters) => { setLocalFilters(value); props.onFilters?.(value); };
  // 'times' (Same time) is the phones' crowded-day view (Owner, 9 Oct 05:54); its switch button shows below 768 px only.
  const [view,setView] = useState<'list'|'rooms'|'teachers'|'times'>('list');
  const sectionRef = useRef<HTMLElement>(null); const timesRef = useRef<HTMLButtonElement>(null); const listRef = useRef<HTMLButtonElement>(null);
  // Same time is a phones' view: past 768 px (a rotation, a wider window) the Day view goes back to List, which is unchanged there.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const wide = window.matchMedia('(min-width:768px)');
    // Focus that was on the Same time switch moves to List, so it never drops to the page (Relief 07:33 P3).
    const back = () => { if (!wide.matches) return; const had = document.activeElement === timesRef.current; setView(current => (current === 'times' ? 'list' : current)); if (had) requestAnimationFrame(() => listRef.current?.focus()); };
    back(); wide.addEventListener?.('change', back);
    return () => wide.removeEventListener?.('change', back);
  }, []);
  // Going to Same time from the callout moves focus to the view's switch, so a keyboard or screen reader is not lost.
  const showSameTime = () => { setView('times'); requestAnimationFrame(() => timesRef.current?.focus()); };
  const [scale,setScale] = useState(2);
  const [branchChosen,setBranchChosen] = useState(false);
  const laneCopy = props.locale==='en'?dayLanesEn:dayLanesTh;
  const weekCopy = props.locale==='en'?weekCalendarEn:weekCalendarTh;
  const entries = useMemo(() => buildSafeDay(props,props.courseForSession), [props.sessions, props.classes, props.rooms, props.profiles, props.selectedDate, props.locale,props.courseForSession]);
  const scopeCount = useMemo(() => props.scopeSessions ? buildSafeDay({ ...props, sessions: props.scopeSessions }).length : entries.length, [props.scopeSessions, props.selectedDate, entries.length, props.classes, props.rooms, props.profiles, props.locale]);
  const classes = new Map(props.classes.map(row => [row.id, row]));
  const conflictSessions = props.allSessions ?? props.sessions;
  // Resource IDs, sharing and time alone decide conflicts. A caller's inline
  // course resolver must not invalidate this unfiltered-month calculation.
  const conflicts = useMemo(() => dayConflicts(buildSafeDay({ sessions:conflictSessions,classes:[],profiles:[],rooms:props.rooms,selectedDate:props.selectedDate,locale:'en' })), [conflictSessions,props.rooms,props.selectedDate]);
  const branches = useMemo(() => groupDenseDay(entries), [entries]);
  // Derive the lane default once data is available, even if the first click
  // happened while loading. An explicit empty key preserves All branches.
  // Rooms and Teachers open on the first branch; Same time shows every branch, since overlaps cross branches.
  const branchKey = filters.branchKey ?? (!branchChosen && (view === 'rooms' || view === 'teachers') && !roomId && !props.unavailableText ? branches[0]?.key ?? '' : '');
  const onDisplayFilters = props.onDisplayFilters;
  useEffect(() => { onDisplayFilters?.({ query, branchKey, roomId }); }, [onDisplayFilters, query, branchKey, roomId]);
  const filtered = useMemo(() => filterDenseDay(entries, { query, branchKey: roomId === NO_ROOM_YET ? '' : branchKey }).filter(e => roomMatches(roomId, e.session.room_id)), [entries, query, branchKey, roomId]);
  // Unshown meetings supply context, never extra items in the visible total.
  const conflictCount = filtered.filter(entry => {
    const conflict = conflicts.get(entry.session.id);
    return conflict?.teacher || conflict?.room;
  }).length;
  const groups = useMemo(() => groupDenseDay(filtered), [filtered]);
  // Linked meetings: every relation comes from the same unfiltered, role-scoped rows as the conflict flags, so a named
  // partner always matches a flag. The course resolver stays out of the dependencies, as for the conflicts above.
  const relationEntries = useMemo(() => buildSafeDay({ sessions:conflictSessions,classes:props.classes,profiles:props.profiles,rooms:props.rooms,selectedDate:props.selectedDate,locale:props.locale }), [conflictSessions,props.classes,props.profiles,props.rooms,props.selectedDate,props.locale]);
  const relations = useMemo(() => dayRelations(relationEntries), [relationEntries]);
  const relationById = useMemo(() => new Map(relationEntries.map(entry => [entry.session.id, entry])), [relationEntries]);
  // The meeting dialog opens only meetings the caller passed in. The role-visible scope (before the caller's filters)
  // decides which partners may be named at all; conflict-only rows of other teachers stay anonymous.
  const openable = useMemo(() => new Set(props.sessions.map(session => session.id)), [props.sessions]);
  const roleScope = useMemo(() => new Set([...(props.scopeSessions ?? []), ...props.sessions].map(session => session.id)), [props.scopeSessions, props.sessions]);
  const shown = useMemo(() => new Set(filtered.map(entry => entry.session.id)), [filtered]);
  // The crowded callout counts every scheduled meeting shown at the day's busiest minute, not a Same time group's size.
  const busiest = useMemo(() => dayPeak(filtered, props.selectedDate), [filtered, props.selectedDate]);
  const relationContext: DayRelationContext = { relations, byId: relationById, shown, openable, scope: props.admin ? undefined : roleScope,
    onGoTo: target => { goToMeeting(sectionRef.current, target, prefersReducedMotion()); }, onOpen: props.onSelectSession };
  const branchName = (group: DenseBranchGroup) => group.key === denseUnassignedBranch ? copy.unassigned
    : copy.branchNames[group.key] ?? group.name;
  const number = (value: number) => value.toLocaleString(props.locale);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(props.selectedDate)
    && Number.isFinite(new Date(`${props.selectedDate}T12:00:00+07:00`).getTime());
  const dateLabel = validDate ? new Intl.DateTimeFormat(props.locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' })
    .format(new Date(`${props.selectedDate}T12:00:00+07:00`)) : copy.title;
  // Keep a selected branch discoverable if the next date has no matching rows.
  const selectedBranchAbsent = !!branchKey && !branches.some((branch) => branch.key === branchKey);
  const absentBranchName = branchKey === denseUnassignedBranch ? copy.unassigned
    : copy.branchNames[branchKey] ?? branchKey.replace(/^branch:/, '');
  const renderResults = (report:(id:string)=>ReactNode=()=>null) => props.unavailableText || filtered.length === 0 ? null
    : view!=='list' ? <DayLanes entries={filtered} day={props.selectedDate} mode={view} scale={scale} locale={props.locale} conflicts={conflicts} onSelect={props.onSelectSession} report={report} classes={classes} relationContext={relationContext}/>
    : <div className="dense-day-groups">{groups.map(group=><section className="dense-day-group" key={group.key} aria-labelledby={`${id}-${group.key}`}>
      <h3 id={`${id}-${group.key}`}><MapPin size={18} aria-hidden="true"/><span>{branchName(group)}</span><small>{number(group.sessionCount)} {copy.sessions}<CalendarCancelledCount count={group.entries.filter(e=>e.session.status==='cancelled').length} locale={props.locale}/></small></h3>
      <ul className="dense-day-list">{group.entries.map(entry=><li key={entry.session.id}><button type="button" className="dense-day-session" data-link-card data-session-id={entry.session.id} data-status={entry.session.status} data-calendar-block data-branch={calendarBranchTone(entry.branchKey)} data-cancelled={entry.session.status==='cancelled'}
        onClick={()=>props.onSelectSession(entry.session)}>
        <span className="day-lane-sr">{branchName(group)}</span>
        <span className="dense-day-time"><span><time dateTime={entry.session.starts_at}>{entry.startTime}</time>{entry.startsBeforeDay && <small>{copy.previousDay}</small>}</span><span>–</span><span><time dateTime={entry.session.ends_at}>{entry.endTime}</time>{entry.endsOnLaterDay && <small>{copy.laterDay}</small>}</span></span>
        <span className="dense-day-class"><strong>{entry.classCode || copy.missingClass}</strong><span className="dense-day-identity"><span title={entry.classId}>{copy.classId}: {denseShortClassId(entry.classId)}</span><span>{entry.courseName || laneCopy.otherCourse}</span></span></span>
        <span className="dense-day-people"><span>{copy.teacher}: {entry.teacherName || laneCopy.unassigned}</span><span>{copy.room}: <RoomColour room={{name:entry.roomName || copy.missingRoom,colour:entry.roomColour}}/></span></span>
        <span className="dense-day-state"><CalendarMixedStatus session={entry.session} shared={entry.sharedRoom} locale={props.locale}/><CalendarClassStatus row={classes.get(entry.classId)} locale={props.locale}/><span className="dense-day-badge">{entry.session.status==='cancelled'?<><CircleSlash size={14} aria-hidden="true"/>{copy.cancelled}</>:copy.scheduled}</span><DayConflictFlags conflict={conflicts.get(entry.session.id)} locale={props.locale}/>{report(entry.session.id)}</span>
        <span className="dense-day-open"><ChevronRight size={20} aria-hidden="true"/><span className="day-lane-sr">{copy.details}</span></span>
      </button><DayRelationList entry={entry} context={relationContext} locale={props.locale}/></li>)}</ul>
    </section>)}</div>;
  return <section ref={sectionRef} className="dense-day-agenda calendar-palette" aria-labelledby={`${id}-title`}>
    <header className="dense-day-heading">
      <div><h2 id={`${id}-title`}><time dateTime={validDate ? props.selectedDate : undefined}>{dateLabel}</time></h2><small>{copy.timezone}</small></div>
      <p className="dense-day-total">{props.unavailableText ? <span>{props.unavailableText}</span> : <><strong>{number(entries.length)}</strong> {copy.sessions}<span aria-hidden="true"> · </span>{number(countDenseClasses(entries))} {copy.classes}<CalendarCancelledCount count={entries.filter(e=>e.session.status==='cancelled').length} locale={props.locale}/></>}</p>
    </header>
    <div className="dense-day-controls">
      <label className="dense-day-search"><span>{copy.search}</span><span className="dense-day-search-input"><Search size={18} aria-hidden="true" /><input type="search" value={query} placeholder={laneCopy.search} onChange={(event) => changeFilters({ ...filters, query: event.target.value })} /></span></label>
      <label className="dense-day-branch"><span>{copy.branch}</span><select value={branchKey} onChange={(event) => { setBranchChosen(true); changeFilters({ ...filters, branchKey: event.target.value, roomId: '' }); }}>
        <option value="">{copy.allBranches} · {props.unavailableText ? '—' : number(entries.length)}</option>
        {branches.map((branch) => <option key={branch.key} value={branch.key}>{branchName(branch)} · {number(branch.sessionCount)}</option>)}
        {selectedBranchAbsent && <option value={branchKey}>{absentBranchName} · {props.unavailableText ? '—' : number(0)}</option>}
      </select></label>
      {props.filters && <label className="dense-day-branch"><span>{copy.room}</span><select value={roomId} onChange={e => { setBranchChosen(true); changeFilters({ ...filters, branchKey: e.target.value === NO_ROOM_YET ? '' : branchKey, roomId: e.target.value }); }}>
        <option value="">{weekCopy.allRooms}</option><option value={NO_ROOM_YET}>{weekCopy.noRoomYet}</option>{props.rooms.filter(room => !branchKey || denseBranchIdentity(safeRoom(room).branch).key === branchKey).map(room =>
          <option key={room.id} value={room.id}>{safeRoom(room).name}</option>)}
      </select></label>}
    </div>
    {props.showLegend !== false && <><CalendarLegend locale={props.locale} /><RoomColourLegend rooms={props.rooms} locale={props.locale}/></>}
    <div className="day-view-switch" role="group" aria-label={laneCopy.view}>{(['list','rooms','teachers','times'] as const).map(mode=><button type="button" key={mode} ref={mode==='times'?timesRef:mode==='list'?listRef:undefined} className={mode==='times'?'day-view-phone':undefined} aria-pressed={view===mode} onClick={()=>setView(mode)}>{laneCopy[mode]}</button>)}</div>
    {/* A crowded day on a phone points to Same time (shown below 768 px only). */}
    {view === 'list' && !props.unavailableText && busiest && busiest.peak >= WEEK_CROWDED_COLUMNS && <div className="day-crowded-callout"><Columns3 size={20} aria-hidden="true"/><p>{laneCopy.crowded(busiest.peak, busiest.atTime)}</p><button type="button" onClick={showSameTime}>{laneCopy.seeTimes}</button></div>}
    {/* The small Day timetable: hidden on phones, where Same time replaces it (the Owner, 9 Oct 19:14 decision 6). */}
    {view === 'list' && props.timeline && <div className="dense-day-timeline">{props.timeline}</div>}
    {(view==='rooms'||view==='teachers') && <div className="day-lanes-scale" role="group" aria-label={laneCopy.zoom}>{[2,4].map(value=><button type="button" key={value} aria-pressed={scale===value} onClick={()=>setScale(value)}>{value===2?laneCopy.normal:laneCopy.wide}</button>)}</div>}
    <p className="ops-muted">{laneCopy.scope}{!props.admin && <span className="day-teacher-scope"> {laneCopy.teacherScope}</span>}</p>
    {!props.unavailableText && conflictCount>0 && <p className="day-conflict day-conflict-total"><TriangleAlert size={18} aria-hidden="true"/>{laneCopy.conflicts(conflictCount)}</p>}
    <div className="dense-day-result-line">
      <p role={props.unavailableText ? undefined : 'status'} aria-live={props.unavailableText ? 'off' : 'polite'} aria-atomic="true">{props.unavailableText ?? (filtered.length === 0 ? (scopeCount > 0 ? copy.noMatches : copy.noSessions) : <>{copy.showing} {number(filtered.length)} {copy.of} {number(entries.length)} {copy.sessions}<CalendarCancelledCount count={filtered.filter(e=>e.session.status==='cancelled').length} locale={props.locale}/></>)}</p>
      {(query || branchKey || roomId) && <button type="button" onClick={() => { changeFilters({ query: '', branchKey: '', roomId: '' }); setBranchChosen(true); }}>{copy.clearFilters}</button>}
    </div>
    {props.admin && !props.unavailableText && filtered.length>0 ? <DayReportIndicators ids={filtered.map(e=>e.session.id)}>{renderResults}</DayReportIndicators> : renderResults()}
  </section>;
}
