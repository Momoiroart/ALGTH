import { RoomColour, RoomColourLegend } from './RoomColour';
import { useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { CheckCheck, Merge, Users, ChevronLeft, ChevronRight, CircleSlash, TriangleAlert, Columns3, Minimize2 } from 'lucide-react';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { bangkokDay, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH } from './calendarModel';
import { buildWeekCalendar, calendarWeek, isCalendarDate, moveCalendarDay, moveCalendarWeek, NO_ROOM_YET, type WeekCard, type WeekFilters } from './weekCalendarModel';
import { CalendarMixedStatus, calendarBookingLabel, CalendarBranchLabel, CalendarLegend, CalendarCancelledCount, calendarBranchTone, calendarClassStatus } from './CalendarAppearance';
import { denseBranchIdentity, type DenseDayInput } from './denseDayModel';
import { buildSafeDay, dayRelations, safeRoom } from './dayLanesModel';
import { DayRelationList, goToMeeting, prefersReducedMotion, type DayRelationContext } from './DayRelations';
import './week-calendar.css';

export type CalendarView = 'day' | 'week' | 'month';
export interface WeekCalendarProps extends DenseDayInput {
  locale: 'en' | 'th';
  /** Reuse the Week time canvas for one selected day. Controls/list live in the Day workspace. */
  dayOnly?: boolean;
  /** Admin only: rooms needed against rooms the branch has, per hour, beside a crowded day. */
  roomUse?: boolean;
  filters: WeekFilters;
  onFilters: (filters: WeekFilters) => void;
  onDate: (date: string) => void;
  onOpenDay: (date: string) => void;
  onSelect: (session: Record<string, any>) => void;
  unavailableText?: string;
  courseForSession?: (session: Record<string, any>) => string;
}

/**
 * The Week grid's columns when a crowded day is open: the hour axis, the open day at its lanes' width, and every other
 * day at a fixed 132 px. The heading row and the body row are two grids with this one template; a flexible 1fr would
 * resolve to different widths in them (the heading's grows with its text, the body's absolutely placed blocks do not),
 * so the opened day's lane labels drifted off their lanes (Relief 9 Oct 05:34 P2). Fixed tracks match in both rows.
 */
export function crowdedColumns(days: readonly { units: number }[], open: readonly boolean[], dayOnly: boolean, cardWidth: number, useWidth: number) {
  return `52px ${days.map((day, k) => (open[k] ? `${useWidth + day.units * cardWidth}px` : dayOnly ? 'minmax(0,1fr)' : '132px')).join(' ')}`;
}

export function WeekCalendar({ dayOnly = false, roomUse = false, filters, onFilters, onDate, onOpenDay, onSelect, unavailableText, courseForSession, ...input }: WeekCalendarProps) {
  const id = useId(), t = input.locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const dc = input.locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const cc = input.locale === 'en' ? calendarEn : calendarTh;
  const layout = useMemo(() => buildWeekCalendar(input, filters, courseForSession),
    [input.sessions, input.rooms, input.classes, input.profiles, input.selectedDate, input.locale, filters, courseForSession]);
  const classes = new Map(input.classes.map(row => [row.id, row]));
  const format = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(input.locale === 'th' ? 'th-TH' : 'en-GB',
    { timeZone: 'Asia/Bangkok', ...options }).format(new Date(`${date}T12:00:00+07:00`));
  const shortDayLabel = (date: string) => `${format(date, { weekday: 'short' })} ${format(date, { day: 'numeric' })}`;
  const today = bangkokDay(Date.now());
  const selected = layout.days.find(day => day.date === input.selectedDate)!;
  // Phones (no Week grid): Linked meetings under each listed meeting, from the same role-scoped rows as the Week's flags
  // (Owner, 9 Oct 05:54). Day-only mode draws its own lanes and has no list.
  const dayLinks = useMemo(() => {
    if (dayOnly) return undefined;
    const entries = buildSafeDay({ sessions: input.sessions, classes: input.classes, profiles: input.profiles, rooms: input.rooms, selectedDate: input.selectedDate, locale: input.locale });
    return { relations: dayRelations(entries), byId: new Map(entries.map(entry => [entry.session.id, entry])) };
  }, [dayOnly, input.sessions, input.classes, input.profiles, input.rooms, input.selectedDate, input.locale]);
  const listRef = useRef<HTMLElement>(null);
  // Partners outside the role scope (conflict-only rows of other teachers) are never named; filtered ones are named as text.
  const listRelations: DayRelationContext | undefined = dayLinks && { ...dayLinks, shown: new Set(selected.cards.map(card => card.entry.session.id)), scope: filters.scopeIds,
    onGoTo: target => { goToMeeting(listRef.current, target, prefersReducedMotion()); }, onOpen: onSelect };
  const previous = moveCalendarWeek(input.selectedDate, -1), next = moveCalendarWeek(input.selectedDate, 1);
  const range = calendarWeek(input.selectedDate).days;
  const displayedDays = dayOnly ? layout.days.filter(day => day.date === input.selectedDate) : layout.days;
  const scale = 1.5; // One minute is always 1.5px, including very short events.
  // The week opens squeezed, as before. A crowded day opens into room lanes only when it is chosen: then every
  // meeting is a readable card, that day's column grows and the grid scrolls sideways. Day view is always open.
  const [openDate, setOpenDate] = useState('');
  const isOpen = (day: { crowded: boolean; date: string }) => day.crowded && (dayOnly || day.date === openDate);
  const cardWidth = dayOnly ? 150 : 124, useWidth = roomUse ? 116 : 0;
  const anyCrowded = displayedDays.some(isOpen);
  const template = crowdedColumns(displayedDays, displayedDays.map(isOpen), dayOnly, cardWidth, useWidth);
  const gridStyle = anyCrowded ? { gridTemplateColumns: template } : undefined;
  const place = (card: WeekCard, day: { crowded: boolean; date: string }) => {
    if (!isOpen(day)) return { left: `${card.column * 100 / card.columns}%`, width: `${100 / card.columns}%` };
    const column = card.laneColumn ?? 0, columns = card.laneColumns ?? 1;
    return { left: `calc(${useWidth}px + (100% - ${useWidth}px) * ${column / columns})`, width: `calc((100% - ${useWidth}px) / ${columns})` };
  };
  // Sideways movement for a crowded day: arrow buttons, jumps to a branch's first room, and dragging with a mouse.
  const grid = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollTo = (left: number) => grid.current?.scrollTo({ left, behavior: calm() ? 'auto' : 'smooth' });
  const page = (direction: -1 | 1) => { const el = grid.current; if (el) scrollTo(el.scrollLeft + direction * Math.max(240, (el.clientWidth - 52 - useWidth) * .8)); };
  const jumpDay = displayedDays.find(isOpen);
  const jumps = jumpDay ? jumpDay.lanes.filter((lane, index, all) => all.findIndex(other => other.branchKey === lane.branchKey && (other.key === 'unassigned') === (lane.key === 'unassigned')) === index) : [];
  const jump = (key: string) => { const el = grid.current, target = el?.querySelector<HTMLElement>(`[data-lane="${jumpDay!.date}/${CSS.escape(key)}"]`);
    if (el && target) scrollTo(el.scrollLeft + target.getBoundingClientRect().left - el.getBoundingClientRect().left - 52 - useWidth); };
  const panStart = (event: ReactPointerEvent<HTMLDivElement>) => { if (anyCrowded && event.pointerType === 'mouse' && event.button === 0) drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false }; };
  const panMove = (event: ReactPointerEvent<HTMLDivElement>) => { const state = drag.current; if (!state) return;
    const dx = event.clientX - state.x; if (!state.moved && Math.abs(dx) < 6) return;
    if (!state.moved) { state.moved = true; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.panning = 'true'; }
    event.currentTarget.scrollLeft = state.left - dx; };
  const panEnd = (event: ReactPointerEvent<HTMLDivElement>) => { const state = drag.current; if (!state) return;
    if (state.moved) { delete event.currentTarget.dataset.panning; setTimeout(() => { drag.current = null; }, 0); } else drag.current = null; };
  const useLabel = (row: { need: number; total: number; state: string }) => `${row.need}/${row.total}${row.state === 'full' ? ` ${t.roomsFull}` : row.state === 'over' ? ` ${t.roomsOver}` : ''}`;
  const height = (layout.to - layout.from) * scale;
  const ticks = Array.from({ length: (layout.to - layout.from) / 60 }, (_, i) => layout.from + i * 60);
  const branchNames = new Map(Object.entries(dc.branchNames));
  for (const row of [...input.rooms, ...input.classes]) {
    const branch = denseBranchIdentity(safeRoom(row).branch);
    if (!branchNames.has(branch.key)) branchNames.set(branch.key, branch.name || dc.unassigned);
  }
  const branch = (key: string) => branchNames.get(key) || dc.unassigned;
  const tone = calendarBranchTone;
  const rooms = input.rooms.filter(room => !filters.branchKey || denseBranchIdentity(safeRoom(room).branch).key === filters.branchKey);
  const status = (card: WeekCard) => calendarClassStatus(classes.get(card.entry.classId), input.locale);
  const cardLabel = (card: WeekCard) => [card.entry.classCode || dc.missingClass, card.entry.courseName, `${card.entry.startTime}–${card.entry.endTime}`,
    branch(card.entry.branchKey), card.entry.roomName, card.entry.teacherName || dc.missingTeacher, `${t.status}: ${status(card).label}`,
    card.entry.session.status === 'cancelled' ? t.cancelled : '', calendarBookingLabel(card.entry.session, input.locale, card.entry.sharedRoom || card.conflict.shared),
    card.conflict.teacher ? t.teacherConflict : '', card.conflict.room ? t.roomConflict : '',
    card.conflict.shared ? t.shared : '', card.entry.startsBeforeDay ? `${t.earlier}: ${t.before}` : '', card.entry.endsOnLaterDay ? `${t.later}: ${t.after}` : ''].filter(Boolean).join(' · ');
  const flags = (card: WeekCard) => <>
    <CalendarMixedStatus session={card.entry.session} shared={card.entry.sharedRoom || card.conflict.shared} locale={input.locale}/>
    {card.entry.session.status === 'cancelled' && <span className="week-cancelled"><CircleSlash size={14} aria-hidden="true" />{t.cancelled}</span>}
    {(card.conflict.teacher || card.conflict.room) && <span className="week-warning"><TriangleAlert size={14} aria-hidden="true" />
      {[card.conflict.teacher ? t.teacherConflict : '', card.conflict.room ? t.roomConflict : ''].filter(Boolean).join(' · ')}</span>}

  </>;
  const shiftDay = (amount: -1 | 1) => moveCalendarDay(input.selectedDate, amount);
  const count = layout.days.reduce((sum, day) => sum + day.cards.length, 0);
  const cancelled = (cards: WeekCard[]) => cards.filter(card => card.entry.session.status === 'cancelled').length;
  return <section className="week-calendar calendar-palette" data-day-only={dayOnly || undefined} aria-labelledby={`${id}-title`}>
    {dayOnly && <h2 className="calendar-sr-only" id={`${id}-title`}>{format(input.selectedDate, { dateStyle: 'full' })}</h2>}
    {!dayOnly && <>
    <header className="week-toolbar">
      <div><h2 id={`${id}-title`}>{t.title}</h2><p className="week-range" aria-live="polite">
        {format(range[0].date, { day: 'numeric', month: 'short', year: 'numeric' })} – {format(range[6].date, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
      <div className="week-controls">
        <button type="button" aria-label={t.previous} disabled={!previous} onClick={() => onDate(previous)}><ChevronLeft size={18} aria-hidden="true" /></button>
        <button type="button" disabled={!isCalendarDate(today)} onClick={() => onDate(today)}>{t.today}</button>
        <button type="button" aria-label={t.next} disabled={!next} onClick={() => onDate(next)}><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
    </header>
    <div className="week-filters">
      <label>{dc.branch}<select value={filters.branchKey ?? ''} onChange={e => onFilters({ ...filters, branchKey: e.target.value, roomId: '' })}>
        <option value="">{dc.allBranches}</option>{[...branchNames].map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></label>
      <label>{dc.room}<select value={filters.roomId ?? ''} onChange={e => onFilters({ ...filters, roomId: e.target.value, ...(e.target.value === NO_ROOM_YET ? { branchKey: '' } : {}) })}>
        <option value="">{t.allRooms}</option><option value={NO_ROOM_YET}>{t.noRoomYet}</option>{rooms.map(room => <option key={room.id} value={room.id}>{safeRoom(room).name} · {branch(denseBranchIdentity(safeRoom(room).branch).key)}</option>)}
      </select></label>
      <label>{t.date}<input data-calendar-anchor type="date" min={`${MIN_CALENDAR_MONTH}-01`} max={`${MAX_CALENDAR_MONTH}-31`} value={input.selectedDate}
        onChange={e => { if (isCalendarDate(e.target.value)) onDate(e.target.value); }} /></label>
      <label className="week-search">{dc.search}<input type="search" value={filters.query ?? ''} onChange={e => onFilters({ ...filters, query: e.target.value })} /></label>
    </div>
    <CalendarLegend locale={input.locale} /><RoomColourLegend rooms={input.rooms} locale={input.locale}/>
    <p className="ops-muted week-help" id={`${id}-help`}>{t.help} <a href={`#${id}-list`}>{t.skip}</a></p>
    <p className="ops-muted">{cc.timezone} · {t.scope}</p>
    <nav className="week-day-strip" aria-label={t.dayOverview}>
      {layout.days.map((day, index) => <button type="button" key={index} className="week-day-shortcut" disabled={!day.available}
        aria-pressed={day.date === input.selectedDate} aria-label={[shortDayLabel(day.date), format(day.date, { dateStyle: 'full' }),
          !day.available ? t.unavailableDay : unavailableText || t.count(day.cards.length), !unavailableText && cancelled(day.cards) ? `${cancelled(day.cards)} ${t.cancelled}` : '', !unavailableText && day.conflictCount ? t.conflicts(day.conflictCount) : ''].filter(Boolean).join(' · ')}
        onClick={() => onDate(day.date)}>
        <span>{format(day.date, { weekday: 'short' })}</span><strong>{format(day.date, { day: 'numeric' })}</strong>
        <small>{day.available && !unavailableText ? day.cards.length.toLocaleString(input.locale) : '—'}</small>
        {!unavailableText && <CalendarCancelledCount count={cancelled(day.cards)} locale={input.locale}/>}
        {!unavailableText && day.conflictCount > 0 && <span className="week-warning" aria-hidden="true"><TriangleAlert size={14}/>{day.conflictCount.toLocaleString(input.locale)}</span>}
      </button>)}
    </nav>
    </>}
    {!unavailableText && <>
      {anyCrowded && <div className="week-scroll-tools">
        <span className="week-scroll-hint"><strong>{t.showing(format(jumpDay!.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</strong> {t.scrollHint}</span>
        {!dayOnly && <button type="button" className="week-rooms-toggle" onClick={() => setOpenDate('')}><Minimize2 size={16} aria-hidden="true" />{t.hideRooms}</button>}
        <button type="button" aria-label={t.scrollLeft} onClick={() => page(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={t.scrollRight} onClick={() => page(1)}><ChevronRight size={18} aria-hidden="true" /></button>
        {jumps.length > 1 && <span className="week-scroll-jumps" role="group" aria-label={`${t.jumpTo}: ${shortDayLabel(jumpDay!.date)}`}><span aria-hidden="true">{t.jumpTo}</span>
          {jumps.map(lane => <button type="button" key={lane.key} data-calendar-block data-branch={tone(lane.branchKey)} onClick={() => jump(lane.key)}>{lane.key === 'unassigned' ? t.roomsNone : branch(lane.branchKey)}</button>)}</span>}
      </div>}
      <div ref={grid} onPointerDown={panStart} onPointerMove={panMove} onPointerUp={panEnd} onPointerCancel={panEnd}
        onClickCapture={event => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); } }}
        className="week-time-grid" data-crowded={anyCrowded || undefined} role="region" aria-label={dayOnly ? `${t.day}: ${format(input.selectedDate, { dateStyle: 'full' })}` : t.title} aria-describedby={dayOnly ? undefined : `${id}-help`} tabIndex={0}>
        <div className="week-grid-head" style={anyCrowded ? gridStyle : dayOnly ? { minWidth: Math.max(320, 52 + Math.max(1, ...selected.cards.map(card => card.columns)) * 150) } : undefined}><span aria-hidden="true" />{displayedDays.map(day => <div key={day.date} className="week-day-heading" data-today={day.date === today} data-open={isOpen(day) || undefined}>
          <button type="button" disabled={!day.available} aria-label={`${t.openDay}: ${shortDayLabel(day.date)} · ${format(day.date, { dateStyle: 'full' })}`} onClick={() => onOpenDay(day.date)}>
            <span>{format(day.date, { weekday: 'short' })}</span><strong>{format(day.date, { day: 'numeric' })}</strong>
          </button>
          {day.available ? <><small>{t.count(day.cards.length)}<CalendarCancelledCount count={cancelled(day.cards)} locale={input.locale}/></small>{day.conflictCount > 0 && <small className="week-warning"><TriangleAlert size={14} aria-hidden="true" />{t.conflicts(day.conflictCount)}</small>}</> : <small>{t.unavailableDay}</small>}
          {!dayOnly && day.crowded && <button type="button" className="week-rooms-toggle" aria-expanded={isOpen(day)} aria-label={`${isOpen(day) ? t.hideRooms : t.showRooms}: ${shortDayLabel(day.date)}`}
            onClick={() => { setOpenDate(isOpen(day) ? '' : day.date); grid.current?.scrollTo({ left: 0 }); }}>
            {isOpen(day) ? <Minimize2 size={16} aria-hidden="true" /> : <Columns3 size={16} aria-hidden="true" />}{isOpen(day) ? t.hideRooms : t.showRooms}</button>}
          {isOpen(day) && <div className="week-lane-head" style={{ paddingInlineStart: useWidth }}>
            {roomUse && <span className="week-use-title" style={{ inlineSize: useWidth }}>{t.roomsUsed}</span>}
            {day.lanes.map(lane => <span key={lane.key} className="week-lane-label" data-lane={`${day.date}/${lane.key}`} data-calendar-block data-branch={tone(lane.branchKey)} title={`${lane.label} · ${branch(lane.branchKey)}`}
              style={{ inlineSize: `${lane.units * 100 / day.units}%` }}>{lane.label}</span>)}
          </div>}
        </div>)}</div>
        <div className="week-grid-body" style={{ height, ...(anyCrowded ? gridStyle : dayOnly ? { minWidth: Math.max(320, 52 + Math.max(1, ...selected.cards.map(card => card.columns)) * 150) } : {}) }}>
          <div className="week-hour-axis" aria-hidden="true">{ticks.map(tick => <span key={tick} style={{ top: (tick - layout.from) * scale }}>{String(tick / 60).padStart(2, '0')}:00</span>)}</div>
          {displayedDays.map(day => <div className="week-day-column" key={day.date} data-available={day.available} data-crowded={isOpen(day) || undefined} data-busy={(day.crowded && !isOpen(day)) || undefined}>
            {isOpen(day) && roomUse && <div className="week-use-lane" style={{ inlineSize: useWidth }} role="list" aria-label={`${t.roomsUsed}: ${shortDayLabel(day.date)}`}>
              {day.roomUse.map(row => <div key={row.hour} role="listitem" className="week-use-hour" style={{ top: (row.hour - layout.from) * scale, height: 60 * scale }}>
                {row.branches.map(item => <span key={item.key} className="week-use-chip" data-calendar-block data-branch={tone(item.key)} data-state={item.state}>
                  {item.state === 'over' && <TriangleAlert size={12} aria-hidden="true" />}{branch(item.key)} {useLabel(item)}</span>)}
                {row.online > 0 && <span className="week-use-chip" data-calendar-block data-branch="online" data-state="count">{branch('branch:online')} {row.online}</span>}
                {row.noRoom > 0 && <span className="week-use-chip" data-state="count">{t.roomsNone} {row.noRoom}</span>}
              </div>)}
            </div>}
            {isOpen(day) && day.lanes.slice(1).map(lane => <span key={lane.key} className="week-lane-line" aria-hidden="true"
              style={{ left: `calc(${roomUse ? useWidth : 0}px + (100% - ${roomUse ? useWidth : 0}px) * ${lane.offset / day.units})` }} />)}
            {day.cards.map(card => <button key={card.entry.session.id} type="button" className="week-block" data-calendar-block data-branch={tone(card.entry.branchKey)}
              data-approved-overlap={card.entry.session.teacher_overlap_ok || undefined} data-session-id={card.entry.session.id} data-mixed={!!card.entry.session.mixed_group_id} data-shared={card.entry.sharedRoom || card.conflict.shared} data-warning={card.conflict.teacher || card.conflict.room} data-room-clash={card.conflict.room || undefined} data-cancelled={card.entry.session.status === 'cancelled'}
              aria-label={cardLabel(card)} title={cardLabel(card)}
              style={{ top: (card.start - layout.from) * scale, height: (card.end - card.start) * scale, ...place(card, day) }} onClick={() => onSelect(card.entry.session)}>
              <span className="week-block-content" aria-hidden="true"><CalendarBranchLabel tone={tone(card.entry.branchKey)} locale={input.locale} cancelled={card.entry.session.status === 'cancelled'}/><strong>{card.entry.classCode || dc.missingClass}</strong>
                <span className="week-block-time">{card.entry.startTime}–{card.entry.endTime}</span>{flags(card)}<span><RoomColour room={{name:card.entry.roomName,colour:card.entry.roomColour}}/></span><span>{card.entry.teacherName || dc.missingTeacher}</span>
                <span className="week-status" data-status={status(card).key}>{status(card).label}</span></span>
              {card.entry.session.status !== 'cancelled' && <span className="week-booking-markers" aria-hidden="true">
                {card.entry.session.teacher_overlap_ok && <span className="calendar-booking-tag" data-booking="approved-overlap"><CheckCheck size={16}/></span>}
                {card.entry.session.mixed_group_id && <span className="calendar-booking-tag" data-booking="mixed"><Merge size={16}/></span>}
                {(card.entry.sharedRoom || card.conflict.shared) && <span className="calendar-booking-tag" data-booking="shared"><Users size={16}/></span>}
              </span>}
              {(card.conflict.teacher || card.conflict.room) && <span className="week-block-warning" aria-hidden="true"><TriangleAlert size={14}/></span>}
            </button>)}
          </div>)}
        </div>
      </div>
      {!dayOnly && count === 0 && <p className="week-empty">{layout.days.some(day => day.scopeCount > 0) ? t.noMatches : t.noSessions}</p>}
    </>}
      {!dayOnly && <section ref={listRef} className="week-day-list" id={`${id}-list`} tabIndex={-1} aria-labelledby={`${id}-list-title`}>
        <header><div><h3 id={`${id}-list-title`}>{t.list}</h3><p>{format(input.selectedDate, { dateStyle: 'full' })}{!unavailableText && <> · {t.count(selected.cards.length)}<CalendarCancelledCount count={cancelled(selected.cards)} locale={input.locale}/></>}</p></div>
          <div className="week-controls"><button type="button" aria-label={t.previousDay} disabled={!shiftDay(-1)} onClick={() => onDate(shiftDay(-1))}><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={t.nextDay} disabled={!shiftDay(1)} onClick={() => onDate(shiftDay(1))}><ChevronRight size={18} aria-hidden="true" /></button>
            {/* Phones have no Week grid: the crowded day's full view is Day view (Owner, 9 Oct 05:54). */}
            <button type="button" className="week-open-day" onClick={() => onOpenDay(input.selectedDate)}>{t.openDay}</button></div></header>
        {!unavailableText && selected.conflictCount > 0 && <p className="week-warning"><TriangleAlert size={16} aria-hidden="true" />{t.conflicts(selected.conflictCount)}</p>}
        {unavailableText ? <p role="status" className="ops-flag">{unavailableText}</p> : selected.cards.length === 0 ? <p>{selected.scopeCount > 0 ? t.noMatches : cc.noDaySessions}</p> : <ul>{selected.cards.map(card => <li key={card.entry.session.id} data-branch={tone(card.entry.branchKey)}>
          <button type="button" onClick={() => onSelect(card.entry.session)} className="week-list-meeting" data-link-card data-session-id={card.entry.session.id} data-calendar-block data-branch={tone(card.entry.branchKey)} data-cancelled={card.entry.session.status === 'cancelled'} aria-label={`${t.open}: ${cardLabel(card)}`}>
            <span className="week-list-time">{card.entry.startTime}–{card.entry.endTime}
              {(card.entry.startsBeforeDay || card.entry.endsOnLaterDay) && <small>{card.entry.startsBeforeDay ? t.earlier : t.later}</small>}</span>
            <span className="week-list-facts"><strong>{card.entry.classCode || dc.missingClass}</strong><span>{card.entry.courseName}</span>
              <span>{branch(card.entry.branchKey)} · <RoomColour room={{name:card.entry.roomName,colour:card.entry.roomColour}}/> · {card.entry.teacherName || dc.missingTeacher}</span></span>
            <span className="week-list-status"><span className="week-status" data-status={status(card).key}>{t.status}: {status(card).label}</span>{flags(card)}</span>
          </button>
          <DayRelationList entry={card.entry} context={listRelations} locale={input.locale}/>
        </li>)}</ul>}
      </section>}
  </section>;
}
