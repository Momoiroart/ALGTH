import { adminBoardEn, adminBoardTh } from '../../i18n/admin-v2';
import { RoomBoard } from './admin-v2/RoomBoard';
import { ReplacementPanel } from './admin-v2/ReplacementPanel';
import { canHaveReplacement } from './admin-v2/replacementModel';
import { replacementEn, replacementTh } from './admin-v2/replacement.i18n';
import { PupilLeavePanel, SessionVisitors } from './admin-v2/PupilLeavePanel';
import { canHaveLeave } from './admin-v2/pupilLeaveModel';
import { pupilLeaveEn, pupilLeaveTh } from './admin-v2/pupilLeave.i18n';
import { teacherTodayEn, teacherTodayTh } from './admin-v2/teacher-today.i18n';
import './admin-v2/teacher-today.css';
import { AdminPeriodBoard } from './admin-v2/AdminPeriodBoard';
import { buildPeriodBoard } from './admin-v2/periodBoardModel';
import { ClassCoverQueue } from './admin-v2/ClassCoverQueue';
import { branchParam, parseBranchParam } from './admin-v2/branchCompareModel';
import { focusAdminDestination } from './adminDestination';
import { RoomColour, RoomColourLegend } from './RoomColour';
import { hasClassTeacherAccess, classTeacherAt } from './classTeacherAccess';
import { SessionChangeWorkspace } from './SessionChangeWorkspace';
import { historyCopy } from './auditHistory';
import { HighestOverlapCase } from './HighestOverlapCase';
import { loadClassDetails } from './classDetails';
import { IrregularBooking } from './IrregularBooking';
import { setupBookingPlan } from './chosenDateBooking';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { ClassDetailsPanel } from './ClassDetailsPanel';
import { SessionChangeNoticePanel } from './SessionChangeNoticePanel';
import { SessionSlips } from './slips/SessionSlips';
import { BatchOperationsDialog } from './admin-v2/BatchOperationsDialog';
import { OperationsAutomationPanel } from './admin-v2/OperationsAutomationPanel';
import { persistBatchAttendance } from './admin-v2/persistBatchAttendance';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { BookingClassTeacher } from './BookingClassTeacher';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router';
import { getSupabaseClient } from '../../lib/backend-client';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { ExtraWithdrawal } from './ExtraWithdrawal';
import { canWithdrawExtra } from './extraWithdrawalModel';
import { SessionCalendar } from './SessionCalendar';
import { CalendarMixedStatus, CalendarBookingNotice, calendarDayConflictCounts, calendarDaySummaries, calendarBranchTone, CalendarClassStatus } from './CalendarAppearance';
import { DenseDayAgenda } from './DenseDayAgenda';
import { denseBranchIdentity } from './denseDayModel';
import { safeClassCode, safeRoom } from './dayLanesModel';
import { RoomManager } from './RoomManager';
import { bangkokInput, bangkokDay, bangkokMonth, canChangeSession, moveMinePanel, moveMineErrorText, sessionTypeArgs, moveMineArgs, moveMineRange, canChangeSessionType, editLockedReason, filterCalendarSessions, filtersEscape, freshReport, isValidCalendarMonth, typeErrorText, type CalendarFilters } from './calendarModel';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { useAuth } from '../auth/AuthProvider';
import { bangkokInputToIso, downloadText, exportICS, formatBangkok } from './domain';
import { friendlyError, invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import { calendarCourseCatalog, courseNameFor, operationalCourseFor } from './operationalCourses';
import { buildCatalogCourseTitles } from './admin-v2/catalogCourseTitles';
import { bookingPayArgs, bookingPayChoice, latestPayTemplate, type BookingPayChoice } from './coursePayDefaults';
import { BookingPayFields } from './BookingPayFields';
import { useCoursePayCopy } from './CoursePayEditor';
import { sessionTeacherOptions, teacherOptionText } from './classFacts';
import { WeekCalendar, type CalendarView } from './WeekCalendar';
import { buildWeekCalendar, calendarWeek, isCalendarDate, moveCalendarDay, moveCalendarWeek, type WeekFilters } from './weekCalendarModel';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH, shiftMonth } from './calendarModel';

type RpcError = { code?: string; message?: string };
type Run = (fn: () => PromiseLike<{ error: RpcError | null }>, success?: string, options?: { showFailureMessage?: boolean; reloadOnFailure?: boolean }) => Promise<boolean>;

export interface CalendarTabProps {
  preview?: boolean;
  dataCurrent?: boolean;
  data: OpsData; run: Run; admin: boolean;
  month?: string; onMonthChange?: (value: string) => void;
  selectedDate?: string; onSelectDate?: (value: string) => void;
  view?: CalendarView; onViewChange?: (view: CalendarView) => void;
  unavailableText?: string;
  coverage?: { from: string; to: string };
  mutationsDisabled?: boolean;
  onStaleDialogClosed?: () => void;
}

/** Keep only a selected, already-authorized label through an empty/loading month. */
function useSelectedFilterOption(rows: Row[], id: string, identity: string) {
  const current = rows.find(row => row.id === id);
  const [previous, setPrevious] = useState({ identity, row: current });
  useEffect(() => {
    setPrevious(value => value.identity !== identity || (current && value.row !== current)
      ? { identity, row: current } : value);
  }, [current, identity]);
  return current ?? (previous.identity === identity && previous.row?.id === id ? previous.row : undefined);
}

/** A meeting's Teacher row: the name, and a Paused badge while that teacher is paused (Claude 07:10 web P3; 09:04 P3 #10). */
export function MeetingTeacher({ profiles, teacherId, paused }: { profiles: Row[]; teacherId: string; paused: string }) {
  const teacher = profiles.find((p) => p.id === teacherId);
  return <>{teacher?.display_name ?? ''}{teacher?.status === 'frozen' && <> <span className="ops-badge" data-status="paused">{paused}</span></>}</>;
}
/** The admin's teacher select for a meeting (update_session): sessionTeacherOptions, the paused marker first (09:04 P3 #10). */
export function MeetingTeacherSelect({ profiles, roles, teacherId, label, paused }: { profiles: Row[]; roles: Row[]; teacherId: string; label: string; paused: string }) {
  return <label className="ops-field">{label}<select name="teacher" defaultValue={teacherId}>{sessionTeacherOptions(profiles, roles, teacherId).map((p) =>
    <option key={p.id} value={p.id}>{teacherOptionText(p, paused)}</option>)}</select></label>;
}

export function CalendarTab({ data, dataCurrent = false, run, admin, preview = false, month: controlledMonth, onMonthChange, selectedDate: controlledDate, onSelectDate, view: controlledView, onViewChange, unavailableText, coverage, mutationsDisabled = false, onStaleDialogClosed }: CalendarTabProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const filtersToggle = useRef<HTMLButtonElement>(null);
  const closeFilters = () => { filtersToggle.current?.focus(); setFiltersOpen(false); };
  useEffect(() => {
    if (!filtersOpen) return;
    // Escape inside the panel is handled there; this catches it from anywhere else on the page.
    const onKey = (event: KeyboardEvent) => {
      const result = filtersEscape(event, document);
      if (result === 'close-focus') closeFilters(); else if (result === 'close') setFiltersOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [filtersOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const boardCopy = auth.locale === 'en' ? adminBoardEn : adminBoardTh;
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { if (admin) focusAdminDestination(location.hash); }, [admin, location.hash]);
  const copy = useOpsCopy();
  const payCopy = useCoursePayCopy();
  const linkedClassId = new URLSearchParams(location.search).get('class') ?? '';
  const chosenDateEntry = new URLSearchParams(location.search).get('booking') === 'chosen-dates';
  const [bookingClass, setBookingClass] = useState(linkedClassId);
  const [batchOpsOpen, setBatchOpsOpen] = useState(false);
  // Read the guided-setup plan once, then drop it from history so a reload or Back never re-offers booked dates.
  const [setupState] = useState(() => location.state);
  useEffect(() => { if (setupState) navigate(location.pathname + location.search, { replace: true, state: null }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (linkedClassId) setBookingClass(linkedClassId); }, [linkedClassId]);
  const now = Date.now();
  const calendarCopy = auth.locale === 'en' ? calendarEn : calendarTh;
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const denseCopy = auth.locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const weekCopy = auth.locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const [localView, setLocalView] = useState<CalendarView>('month');
  const view = controlledView ?? localView;
  const changeView = (value: CalendarView) => { setLocalView(value); onViewChange?.(value); };
  const [weekFilters, setWeekFilters] = useState<WeekFilters>({});
  const [dayDisplayFilters, setDayDisplayFilters] = useState<WeekFilters>({});
  // The branch mix lives in the link (?branches=pinklao,online) so Today's branch rows and shared links open the same view.
  const branchSearch = new URLSearchParams(location.search).get('branches');
  const previewBranch = useMemo(() => parseBranchParam(branchSearch), [branchSearch]);
  const setPreviewBranch = (keys: string[]) => {
    const params = new URLSearchParams(location.search);
    if (keys.length) params.set('branches', branchParam(keys)); else params.delete('branches');
    // Commas stay readable in the link; parseBranchParam reads either form.
    const search = params.toString().replace(/%2C/g, ',');
    navigate({ search: search ? `?${search}` : '', hash: location.hash }, { replace: true });
  };
  const [previewLens, setPreviewLens] = useState<'rooms' | 'teachers'>('rooms');
  const [previewComfortable, setPreviewComfortable] = useState(false);
  const [requestedIssue, setRequestedIssue] = useState<{ date: string; issueId: string }>();
  const [localMonth, setLocalMonth] = useState(() => bangkokMonth(now));
  const [localDate, setLocalDate] = useState(() => bangkokDay(now));
  const month = controlledMonth ?? localMonth;
  const selectedDate = controlledDate ?? localDate;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState('');
  // The type panel's own error, shown by its form (Claude 06:21 web #5), not at the top of the dialog.
  const [typeError, setTypeError] = useState('');
  // A2b r2.5 live: the type panel's open state lives here, so the reload after a refusal never folds it shut over its alert.
  const [typeOpen, setTypeOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelInvalid, setCancelInvalid] = useState(false);
  const [cancelArmed, setCancelArmed] = useState(false);
  const cancelInput = useRef<HTMLInputElement>(null);
  const cancelSubmitting = useRef(false);
  const [accountStatus, setAccountStatus] = useState('');
  const [filters, setFilters] = useState<CalendarFilters>(() => {
    const requested = new URLSearchParams(location.search).get('class') ?? '';
    // A deep link is only a local filter over RLS-scoped rows. Historical class
    // context may arrive after metadata; do not discard the requested filter.
    return { classId: requested, courseId: '', teacherId: '', sessionStatus: '', classStatus: '' };
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogErrorElement = useRef<HTMLParagraphElement>(null);
  const dayAgenda = useRef<HTMLDivElement>(null);
  const dayDateControl = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setDialogError(''); setCancelReason(''); setCancelInvalid(false); setCancelArmed(false);
    if (selectedId && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [selectedId]);
  const dialogAction = (fn: () => PromiseLike<{ error: RpcError | null }>, errorText?: (error: RpcError) => string) => {
    setDialogError('');
    return run(async () => {
      const result = await fn();
      if (result.error) setDialogError(errorText?.(result.error) ?? friendlyError(result.error, copy));
      return result;
    }, undefined, { showFailureMessage: false, reloadOnFailure: true }).then(ok => { if (ok) dialog.current?.close(); else { setDialogError(value => value || copy.saveError); requestAnimationFrame(() => dialogErrorElement.current?.focus()); } });
  };
  const changeDate = (value: string) => {
    if (!isCalendarDate(value)) return;
    if (value.slice(0, 7) !== month) { setLocalMonth(value.slice(0, 7)); onMonthChange?.(value.slice(0, 7)); }
    setLocalDate(value); onSelectDate?.(value);
  };
  const chooseDay = (value: string) => {
    changeDate(value);
    if (window.matchMedia('(max-width: 639px)').matches) {
      requestAnimationFrame(() => dayAgenda.current?.scrollIntoView({ block: 'start', behavior: 'auto' }));
    }
  };
  const changeMonth = (value: string) => { if (isValidCalendarMonth(value)) changeDate(`${value}-01`); };
  const openPreviewDay = (date: string, issueId?: string) => {
    setRequestedIssue(issueId ? { date, issueId } : undefined);
    changeDate(date);
    changeView('day');
    requestAnimationFrame(() => dayDateControl.current?.focus());
  };
  const changeFilter = (key: keyof CalendarFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }));
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? '';
  const roomName = (id: string | null) => (id && data.rooms.find((r) => r.id === id)?.name) || copy.noRoom;
  const courseName = useCallback((classId: string) => courseNameFor(data, classId, auth.locale), [data, auth.locale]);
  const resolveCourse = useCallback((session: Row) => courseName(session.class_id), [courseName]);
  const catalogCourseTitles = useMemo(() => buildCatalogCourseTitles(data, auth.locale), [data.courses, data.class_courses, data.operational_courses, data.class_operational_courses, auth.locale]);
  const catalog = useMemo(() => calendarCourseCatalog(data), [data]);
  const visibleSessions = useMemo(() => data.sessions.filter((s) => admin || s.teacher_id === auth.session?.user.id), [data.sessions, admin, auth.session?.user.id]);
  const filtered = useMemo(() => filterCalendarSessions(visibleSessions, data.classes, catalog.links, filters)
    .filter(s => !accountStatus || data.profiles.some(p => p.id === s.teacher_id && p.status === accountStatus)), [visibleSessions, data.classes, data.profiles, catalog.links, filters, accountStatus]);
  // Selection within a period does not change its records or conflict projection.
  const periodAnchor = view === 'month' ? `${selectedDate.slice(0, 7)}-01`
    : view === 'week' ? calendarWeek(selectedDate).days[0].date : selectedDate;
  const periodInput = useMemo(() => ({ sessions: filtered, classes: data.classes, rooms: data.rooms,
    profiles: data.profiles, selectedDate: periodAnchor, locale: auth.locale }),
    [filtered, data.classes, data.rooms, data.profiles, periodAnchor, auth.locale]);
  const weekDisplayFilters = useMemo(() => ({ ...weekFilters, scopeIds: new Set(visibleSessions.map(s => s.id)), visibleIds: new Set(filtered.map(s => s.id)) }), [weekFilters, visibleSessions, filtered]);
  const monthDaySummaries = useMemo(() => calendarDaySummaries({sessions: filtered, rooms: data.rooms, classes: data.classes, month, locale: auth.locale}), [filtered, data.rooms, data.classes, month, auth.locale]);
  const monthDayConflicts = useMemo(() => calendarDayConflictCounts({sessions: filtered, allSessions: data.sessions, rooms: data.rooms, month}), [filtered, data.sessions, data.rooms, month]);
  const calendarClasses = data.classes.filter((c) => admin || hasClassTeacherAccess(c, auth.session?.user.id) || visibleSessions.some((s) => s.class_id === c.id));
  const calendarCourses = catalog.courses.filter((c) => catalog.links.some((cc) => cc.course_id === c.id && calendarClasses.some((cl) => cl.id === cc.class_id)));
  const filterIdentity = `${auth.session?.user.id}:${auth.profile?.org_id}`;
  const selectedClassOption = useSelectedFilterOption(calendarClasses, filters.classId, filterIdentity);
  const selectedCourseOption = useSelectedFilterOption(calendarCourses, filters.courseId, filterIdentity);
  const selectedTeacherOption = useSelectedFilterOption(data.profiles, filters.teacherId, filterIdentity);
  const classOptions = selectedClassOption && !calendarClasses.some(row => row.id === selectedClassOption.id) ? [...calendarClasses, selectedClassOption] : calendarClasses;
  const courseOptions = selectedCourseOption && !calendarCourses.some(row => row.id === selectedCourseOption.id) ? [...calendarCourses, selectedCourseOption] : calendarCourses;
  const teacherOptions = selectedTeacherOption && !data.profiles.some(row => row.id === selectedTeacherOption.id) ? [...data.profiles, selectedTeacherOption] : data.profiles;
  const selected = visibleSessions.find((s) => s.id === selectedId);
  const reportStatus = useQuery({
    queryKey: ['calendar-session-report', auth.profile?.org_id, auth.session?.user.id, selected?.id],
    // Admins read it for any meeting; a teacher for their own, to offer 'Move this session' (R-M).
    enabled: (admin || (!!selected && selected.teacher_id === auth.session?.user.id)) && !unavailableText && selected?.status === 'scheduled',
    staleTime: 0,
    queryFn: async () => {
      const client = await getSupabaseClient();
      const result = await client.from('teaching_logs').select('status').eq('session_id', selected!.id)
        .in('status', ['submitted', 'approved']).order('status').limit(1);
      if (result.error) throw result.error;
  return (result.data?.[0]?.status as 'approved' | 'submitted' | undefined) ?? null;
    },
  });
  // R-M: the own teacher's 'Move this session' panel, or its report check (checking / Retry).
  const minePanel = selected ? moveMinePanel(selected, { userId: auth.session?.user.id, admin, unavailable: !!unavailableText,
    classStatus: data.classes.find((c) => c.id === selected.class_id)?.status }, reportStatus) : null;
  // Why the edit tools are hidden: a cancelled meeting says so at once; a scheduled one waits for a fresh report answer.
  const lockedReason = selected ? editLockedReason(selected, now, freshReport(reportStatus)) : null;
  // What the admin typed in Starts, for the cutover minimum; cleared when another meeting is opened.
  const [scheduleEditLocked, setEditLocked] = useState(false), [payCaseLocked, setPayCaseLocked] = useState(false);
  const editLocked = scheduleEditLocked || payCaseLocked;
  useEffect(() => { setTypeError(''); setTypeOpen(false); }, [selected?.id]);
  // A2b r2.5 live: a refusal keeps the type panel open and moves focus to its alert, so it is read at once.
  const typeErrorElement = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (typeError) requestAnimationFrame(() => typeErrorElement.current?.focus()); }, [typeError]);
  useEffect(() => {
    // Reconnect/refetch can invalidate the selected row. A native modal must not
    // remain open without its content, otherwise it blocks the outside retry.
    if (selectedId && !selected) { dialog.current?.close(); setSelectedId(null); onStaleDialogClosed?.(); }
  }, [selectedId, selected, onStaleDialogClosed]);
  const selectedRoom = selected && data.rooms.find((room) => room.id === selected.room_id);
  const selectedBranch = denseBranchIdentity(safeRoom(selectedRoom).branch || safeRoom(data.classes.find(c => c.id === selected?.class_id)).branch);
  const teachers = data.profiles.filter((p) => p.status === 'active' && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'));
  const plannedMeetings = setupBookingPlan(setupState, linkedClassId, teachers.map(t => String(t.id)), data.rooms.filter(r => r.active !== false).map(r => String(r.id))) ?? undefined;
  const bookingClasses = data.classes.filter(c => c.status === 'active');
  const bookingClassId = bookingClasses.some(c => c.id === bookingClass) ? bookingClass : bookingClasses[0]?.id ?? '';
  const [teacherBlock, setTeacherBlock] = useState<{ id: string; blocked: boolean } | null>(null);
  const teacherBlockRef = useRef<{ id: string; blocked: boolean } | null>(null);
  const blockClassTeacher = useCallback((blocked: boolean) => {
    const value = { id: bookingClassId, blocked }; teacherBlockRef.current = value; setTeacherBlock(value);
  }, [bookingClassId]);
  const classTeacherBlocked = teacherBlock?.id === bookingClassId && teacherBlock?.blocked === true;
  const bookingCourse = operationalCourseFor(data, bookingClassId);
  const [chosenPay, setChosenPay] = useState<{ classId: string; value: BookingPayChoice } | null>(null);
  const [bookingStart, setBookingStart] = useState('');
  const [chosenTeacher, setChosenTeacher] = useState<{classId:string;value:string}|null>(null);
  const defaultTeacher = classTeacherAt(bookingClasses.find(c => c.id === bookingClassId) ?? {}, bookingStart.slice(0,10) || bangkokDay(Date.now()));
  const bookingTeacher = chosenTeacher && chosenTeacher.classId === bookingClassId ? chosenTeacher.value : teachers.some(t => t.id === defaultTeacher) ? defaultTeacher ?? '' : '';
  const payChoice = chosenPay && chosenPay.classId === bookingClassId ? chosenPay.value : bookingPayChoice(bookingCourse, latestPayTemplate(data.sessions, bookingClassId));
  const detailCopy = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const bookingDetails = useQuery({ queryKey: ['class-details', auth.profile?.org_id, auth.session?.user.id, bookingClassId],
    enabled: admin && !!bookingClassId && !!auth.session?.user.id, retry: false,
    queryFn: async () => loadClassDetails(await getSupabaseClient(), bookingClassId) });
  const [chosenRoom, setChosenRoom] = useState<{ classId: string; room: string } | null>(null);
  const defaultRoom = bookingDetails.data?.details?.default_room_id;
  const bookingRoom = chosenRoom && chosenRoom.classId === bookingClassId ? chosenRoom.room : data.rooms.some(r => r.active && r.id === defaultRoom) ? defaultRoom ?? '' : '';
  const checkingRoom = bookingDetails.isFetching || bookingDetails.isError;

  // The cutover line T as the Starts and Ends inputs' minimum (Bangkok wall time) once Starts is changed, so a typo
  // cannot move a meeting before the switch; update_session refuses it as well (migration 20260930070000).
  const cutover = data.ops_settings?.find((row) => typeof row.cutover_at === 'string')?.cutover_at;

  const exportCalendar = () => {
    const previewIds = preview && admin ? new Set(buildPeriodBoard({
      sessions: filtered, classes: data.classes, rooms: data.rooms, profiles: data.profiles, selectedDate, locale: auth.locale,
    }, { view: view === 'week' ? 'week' : 'month', branchKey: previewBranch, lens: previewLens, coverage, unavailable: !!unavailableText })
      .days.filter(day => view !== 'day' || day.date === selectedDate).flatMap(day => day.agenda.map(entry => entry.session.id))) : null;
    const weekIds = view !== 'month' ? new Set(buildWeekCalendar({ sessions: data.sessions, classes: data.classes, rooms: data.rooms,
      profiles: data.profiles, selectedDate, locale: auth.locale }, view === 'day' ? { ...weekDisplayFilters, ...dayDisplayFilters } : weekDisplayFilters, resolveCourse).days
      .filter(day => view === 'week' || day.date === selectedDate).flatMap(day => day.cards.map(card => card.entry.session.id))) : null;
    const mine = filtered.filter((s) => s.status === 'scheduled'
      && (previewIds ? previewIds.has(s.id) : !weekIds || weekIds.has(s.id))
      && (view !== 'day' || (Date.parse(s.starts_at) < Date.parse(`${selectedDate}T00:00:00+07:00`) + 86_400_000 && Date.parse(s.ends_at) > Date.parse(`${selectedDate}T00:00:00+07:00`))));
    downloadText('algorithmics-classes.ics', exportICS(mine.map((s) => ({ id: s.id, starts_at: s.starts_at, ends_at: s.ends_at, name: safeClassCode(data.classes.find(c=>c.id===s.class_id)), room: safeRoom(data.rooms.find(r=>r.id===s.room_id)).name }))), 'text/calendar');
  };

      const viewOptions = (<div className="calendar-view-options" role="group" aria-label={weekCopy.view}>{(['day', 'week', 'month'] as const).map(value =>
        <button key={value} type="button" aria-pressed={view === value} onClick={() => { setRequestedIssue(undefined); changeView(value); }}>{weekCopy[value]}</button>)}</div>);
  const exportToolbar = (<div className="ops-toolbar"><button type="button" disabled={mutationsDisabled} onClick={exportCalendar}>{view === 'week' ? weekCopy.exportWeek : view === 'day' ? weekCopy.exportDay : denseCopy.exportMonth}</button></div>);
  const filterFields = (<div className="calendar-filters">
        <label>{copy.classLabel}<select value={filters.classId} onChange={(e) => changeFilter('classId', e.target.value)}><option value="">{calendarCopy.all}</option>{filters.classId && !classOptions.some(row => row.id === filters.classId) && <option value={filters.classId}>{calendarCopy.linkedClass}</option>}{classOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>{calendarCopy.course}<select value={filters.courseId} onChange={(e) => changeFilter('courseId', e.target.value)}><option value="">{calendarCopy.all}</option>{courseOptions.map((c) => <option key={c.id} value={c.id}>{c.title?.[auth.locale] ?? c.title?.en ?? c.slug}</option>)}</select></label>
        {admin && <label>{copy.teacher}<select value={filters.teacherId} onChange={(e) => changeFilter('teacherId', e.target.value)}><option value="">{calendarCopy.all}</option>{teacherOptions.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label>}
        {admin && <label>{calendarCopy.accountStatus}<select value={accountStatus} onChange={e => setAccountStatus(e.target.value)}><option value="">{calendarCopy.all}</option><option value="active">{calendarCopy.activeAccount}</option><option value="frozen">{copy.frozen}</option></select></label>}
        <label>{calendarCopy.classStatus}<select value={filters.classStatus} onChange={(e) => changeFilter('classStatus', e.target.value)}><option value="">{calendarCopy.all}</option>{Object.entries(calendarCopy.classStatuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>{calendarCopy.sessionStatus}<select value={filters.sessionStatus} onChange={(e) => changeFilter('sessionStatus', e.target.value)}><option value="">{calendarCopy.all}</option>{Object.entries(calendarCopy.statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>);

  const dayControls = (<div className="calendar-day-controls"><label>{weekCopy.date}<input ref={dayDateControl} data-calendar-anchor type="date" value={selectedDate} min={`${MIN_CALENDAR_MONTH}-01`} max={`${MAX_CALENDAR_MONTH}-31`} onChange={e => changeDate(e.target.value)} /></label>
          <button type="button" aria-label={weekCopy.previousDay} disabled={!moveCalendarDay(selectedDate, -1)} onClick={() => changeDate(moveCalendarDay(selectedDate, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" onClick={() => changeDate(bangkokDay(Date.now()))}>{weekCopy.today}</button>
          <button type="button" aria-label={weekCopy.nextDay} disabled={!moveCalendarDay(selectedDate, 1)} onClick={() => changeDate(moveCalendarDay(selectedDate, 1))}><ChevronRight size={18} aria-hidden="true" /></button></div>);

  const adjacentPreviewDate = (direction: -1 | 1) => view === 'day' ? moveCalendarDay(selectedDate, direction)
    : view === 'week' ? moveCalendarWeek(selectedDate, direction)
    : shiftMonth(month, direction) ? `${shiftMonth(month, direction)}-01` : '';
  // m1 (Relief 05:18): ‹ date › is one unit that never splits; only Today wraps to the next line when the cell runs out of room.
  const previewDateControls = <div className="calendar-day-controls school-period-date"><span className="school-period-step">
    <button type="button" aria-label={view === 'day' ? weekCopy.previousDay : view === 'week' ? weekCopy.previous : calendarCopy.previous}
      disabled={!adjacentPreviewDate(-1)} onClick={() => changeDate(adjacentPreviewDate(-1))}><ChevronLeft size={18} aria-hidden="true" /></button>
    <label>{weekCopy.date}<input ref={dayDateControl} data-calendar-anchor type={view === 'month' ? 'month' : 'date'}
      value={view === 'month' ? month : selectedDate}
      min={view === 'month' ? MIN_CALENDAR_MONTH : `${MIN_CALENDAR_MONTH}-01`}
      max={view === 'month' ? MAX_CALENDAR_MONTH : `${MAX_CALENDAR_MONTH}-31`}
      onChange={event => view === 'month' ? changeMonth(event.target.value) : changeDate(event.target.value)} /></label>
    <button type="button" aria-label={view === 'day' ? weekCopy.nextDay : view === 'week' ? weekCopy.next : calendarCopy.next}
      disabled={!adjacentPreviewDate(1)} onClick={() => changeDate(adjacentPreviewDate(1))}><ChevronRight size={18} aria-hidden="true" /></button></span>
    <button type="button" onClick={() => changeDate(bangkokDay(Date.now()))}>{weekCopy.today}</button>
  </div>;
  const calendarToolbar = (<div className="school-calendar-toolbar">
        {previewDateControls}
        {viewOptions}
        <div className="admin-calendar-tools">
          {admin && (
            <button
              type="button"
              className="admin-calendar-batch-btn"
              onClick={() => setBatchOpsOpen(true)}
              title={auth.locale === 'th' ? 'การจัดการหลายรายการ (เช็คชื่อ / ล็อกคาบ / แก้ชน)' : 'Batch Operations (Attendance / Locks / Conflicts)'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border, #cbd5e1)',
                background: 'var(--color-surface, #ffffff)',
                color: 'var(--color-on-surface, #1e293b)',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                minHeight: '36px',
              }}
            >
              <Layers size={15} aria-hidden="true" />
              <span>{auth.locale === 'th' ? 'จัดการหลายรายการ' : 'Batch Ops'}</span>
            </button>
          )}
          <button ref={filtersToggle} type="button" aria-expanded={filtersOpen} aria-controls={filtersId}
            onClick={() => filtersOpen ? closeFilters() : setFiltersOpen(true)}>
            {boardCopy.filters} ({Object.values(filters).filter(Boolean).length + (accountStatus ? 1 : 0)})
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
        {/* A2b N1: the open panel opens in the board header, on its own row right under the Filters button. */}
        <div id={filtersId} className="admin-calendar-filter-panel" hidden={!filtersOpen} onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeFilters(); }
        }}>{exportToolbar}{filterFields}</div></div>);

  return (
    <>
      {preview && admin ? null : admin ?<>{exportToolbar}{viewOptions}{filterFields}</>
        // Teachers (M5b): the admin toolbar idea, with the filters behind one button.
        : <div className="admin-v2 teacher-calendar-tools">
          <div className="teacher-calendar-toolbar">{viewOptions}{exportToolbar}
            <button ref={filtersToggle} type="button" aria-expanded={filtersOpen} aria-controls={filtersId}
              onClick={() => filtersOpen ? closeFilters() : setFiltersOpen(true)}>
              {(auth.locale === 'en' ? teacherTodayEn : teacherTodayTh).filters} ({Object.values(filters).filter(Boolean).length})
            </button></div>
          <div id={filtersId} hidden={!filtersOpen} onKeyDown={event => {
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeFilters(); }
          }}>{filterFields}</div>
        </div>}
      {preview && admin && view !== 'day' ? <AdminPeriodBoard view={view} toolbar={calendarToolbar}
        input={periodInput} dataCurrent={dataCurrent} selectedDate={selectedDate}
        allSessions={data.sessions} catalogCourseTitles={catalogCourseTitles} courseForSession={resolveCourse}
        branch={previewBranch} onBranchChange={setPreviewBranch} lens={previewLens} onLensChange={setPreviewLens}
        comfortable={previewComfortable} onComfortableChange={setPreviewComfortable}
        coverage={coverage} unavailableText={unavailableText} onDate={changeDate} onOpenDay={openPreviewDay} onSelect={session => setSelectedId(session.id)}
      /> : view === 'week' ? <WeekCalendar sessions={data.sessions} classes={data.classes} rooms={data.rooms} profiles={data.profiles}
        selectedDate={selectedDate} locale={auth.locale} filters={weekDisplayFilters} onFilters={({ branchKey, roomId, query }) => setWeekFilters({ branchKey, roomId, query })}
        onDate={changeDate} onOpenDay={date => { changeDate(date); changeView('day'); requestAnimationFrame(() => dayDateControl.current?.focus()); }} onSelect={session => setSelectedId(session.id)}
        unavailableText={unavailableText} courseForSession={resolveCourse} roomUse={admin} /> : view === 'day' ? <>
        {!(preview && admin) && dayControls}
        <>{preview && admin ? <RoomBoard dataCurrent={dataCurrent} toolbar={calendarToolbar} branch={previewBranch} onBranchChange={setPreviewBranch}
          lens={previewLens} onLensChange={setPreviewLens} comfortable={previewComfortable} onComfortableChange={setPreviewComfortable}
          requestedIssue={requestedIssue} catalogCourseTitles={catalogCourseTitles} eligibleTeachers={teachers} allSessions={data.sessions} courseForSession={resolveCourse} input={{sessions: filtered, classes: data.classes, rooms: data.rooms, profiles: data.profiles, selectedDate, locale: auth.locale}} unavailableText={unavailableText} onSelect={session => setSelectedId(session.id)} /> : <DenseDayAgenda timeline={<WeekCalendar dayOnly sessions={data.sessions} classes={data.classes} rooms={data.rooms} profiles={data.profiles}
          selectedDate={selectedDate} locale={auth.locale} filters={{ ...weekDisplayFilters, ...dayDisplayFilters }} onFilters={setWeekFilters}
          onDate={changeDate} onOpenDay={changeDate} onSelect={session => setSelectedId(session.id)} unavailableText={unavailableText} courseForSession={resolveCourse} roomUse={admin} />} scopeSessions={visibleSessions} admin={admin} allSessions={data.sessions} unavailableText={unavailableText} sessions={filtered} classes={data.classes} rooms={data.rooms} profiles={data.profiles}
          filters={weekFilters} onFilters={setWeekFilters} onDisplayFilters={setDayDisplayFilters} selectedDate={selectedDate} locale={auth.locale} onSelectSession={session => setSelectedId(session.id)} courseForSession={resolveCourse} />}</>
      </> : <div className="ops-calendar-board">
        <RoomColourLegend rooms={data.rooms} locale={auth.locale}/>
        <SessionCalendar board onSelectSession={session => setSelectedId(session.id)}
          branchForSession={session => calendarBranchTone(denseBranchIdentity(safeRoom(data.rooms.find(r => r.id === session.room_id)).branch || safeRoom(data.classes.find(c => c.id === session.class_id)).branch).key)}
          renderSession={session => session.status !== 'cancelled' && <><RoomColour room={data.rooms.find(r => r.id === session.room_id)}/><CalendarMixedStatus session={session} locale={auth.locale}/><CalendarClassStatus compact row={data.classes.find(c => c.id === session.class_id)} locale={auth.locale}/></>} daySummaries={monthDaySummaries} dayConflicts={monthDayConflicts} unavailableText={unavailableText} sessions={filtered} month={month} onMonthChange={changeMonth} selectedDate={selectedDate} onSelectDate={date => { chooseDay(date); changeView('day'); requestAnimationFrame(() => dayDateControl.current?.focus()); }} locale={auth.locale} titleForSession={(s) => safeClassCode(data.classes.find(c => c.id === s.class_id))} />
        <div ref={dayAgenda} className="ops-day-agenda-target"><DenseDayAgenda showLegend={false} scopeSessions={visibleSessions} admin={admin} allSessions={data.sessions} unavailableText={unavailableText} sessions={filtered} classes={data.classes} rooms={data.rooms} profiles={data.profiles} selectedDate={selectedDate} locale={auth.locale} onSelectSession={(session) => setSelectedId(session.id)} courseForSession={(session) => courseName(session.class_id)} /></div>
      </div>}
      {preview && admin && !unavailableText && <ClassCoverQueue classes={data.classes} selectedDate={selectedDate} locale={auth.locale} onOpen={id => navigate(`/admin/classes?class=${encodeURIComponent(id)}`)} />}
      <dialog ref={dialog} className="calendar-dialog" aria-labelledby="calendar-session-title" onCancel={e => { if (editLocked) e.preventDefault(); }} onClose={() => setSelectedId(null)}>
        {selected && <>
          <header><div><small>{calendarCopy.details}</small><h2 id="calendar-session-title">{className(selected.class_id)}</h2>
            {selected.unscheduled && <span className="ops-badge">{reportCopy.plannedExtra}</span>}
          </div><button type="button" autoFocus disabled={editLocked} onClick={() => dialog.current?.close()}>{calendarCopy.close}</button></header>
          {admin && !selected.unscheduled && !editLocked && <Link to={`/admin/audit?session=${encodeURIComponent(selected.id)}`} onClick={() => dialog.current?.close()}>{copy.tabs.audit}</Link>}
          <CalendarBookingNotice session={selected} locale={auth.locale}/>
          <dl>
            <dt>{denseCopy.classId}</dt><dd>{selected.class_id}</dd>
            <dt>{copy.when}</dt><dd>{formatBangkok(selected.starts_at, auth.locale)} – {formatBangkok(selected.ends_at, auth.locale)}</dd>
            <dt>{copy.teacher}</dt><dd><MeetingTeacher profiles={data.profiles} teacherId={selected.teacher_id} paused={copy.frozen} /></dd>
            {selected.mixed_group_id && <><dt>{copy.mixedPay}</dt><dd>{selected.mixed_pay_mode === 'highest' ? copy.mixedHighest : copy.mixedSeparate}</dd></>}<dt>{copy.room}</dt><dd>{roomName(selected.room_id)}{(selected.room_shared === true || selectedRoom?.allow_shared === true) && <span className="ops-badge calendar-shared-room">{denseCopy.sharedRoom}</span>}</dd>
            <dt>{copy.branch}</dt><dd>{selectedBranch.name ? denseCopy.branchNames[selectedBranch.key] ?? selectedBranch.name : denseCopy.unassigned}</dd>
            <dt>{calendarCopy.course}</dt><dd>{courseName(selected.class_id) || '—'}</dd>
            <dt>{copy.minutes}</dt><dd>{Math.round((new Date(selected.ends_at).getTime() - new Date(selected.starts_at).getTime()) / 60000)}</dd>
            <dt>{calendarCopy.sessionTypePay}</dt><dd>{(copy.kinds as Record<string, string>)[selected.kind] ?? selected.kind} · {(copy.payKinds as Record<string, string>)[selected.pay_kind] ?? selected.pay_kind}</dd>
            {admin && selected.course_pay_source_id && <><dt>{payCopy.sourceAtBooking}</dt><dd>{data.operational_courses?.find(c => c.id === selected.course_pay_source_id)?.name ?? selected.course_pay_source_id} · {payCopy.revision(selected.course_pay_source_revision)}</dd></>}
            <dt>{calendarCopy.sessionStatus}</dt><dd>{calendarCopy.statuses[selected.status] ?? selected.status}</dd>
            <dt>{calendarCopy.classStatus}</dt><dd>{calendarCopy.classStatuses[data.classes.find((c) => c.id === selected.class_id)?.status] ?? ''}</dd>
            {selected.cancel_reason && <><dt>{calendarCopy.cancellation}</dt><dd>{selected.cancel_reason}</dd></>}
          </dl>
          {/* 15c (L6): pupils who join this meeting for a make-up, for its admin or teacher (the server checks who may see). */}
          {!unavailableText && (admin || auth.roles.includes('teacher')) && <SessionVisitors key={`visitors:${selected.id}`} session={selected}
            orgId={String(auth.profile?.org_id ?? '')} copy={auth.locale === 'en' ? pupilLeaveEn : pupilLeaveTh} />}
          {data.classes.find(c => c.id === selected.class_id) && <ClassDetailsPanel key={selected.id + auth.session?.user.id} row={data.classes.find(c => c.id === selected.class_id)!} data={data} admin={admin} meeting={selected} disabled={mutationsDisabled || !!unavailableText || editLocked} />}
          {admin && <SessionSlips key={selected.id} sessionId={selected.id}/>}
          {admin && !selected.unscheduled && <SessionChangeNoticePanel key={`notice:${selected.id}`} sessionId={selected.id} disabled={mutationsDisabled || !!unavailableText || editLocked} />}
          {unavailableText && <p role="alert" className="ops-flag ops-calendar-dialog-unavailable">{unavailableText}</p>}
          {dialogError && <p ref={dialogErrorElement} tabIndex={-1} role="alert" className="ops-flag">{dialogError}</p>}
          {minePanel === 'checking' && <p role="status" className="ops-muted">{calendarCopy.checkingReports}</p>}
          {minePanel === 'retry' && <div role="alert" className="ops-flag"><p>{calendarCopy.moveMineCheckError}</p><button type="button" onClick={() => void reportStatus.refetch()}>{copy.retry}</button></div>}
          {selected.unscheduled && selected.created_by === auth.session?.user.id && auth.roles.includes('teacher') && selected.status === 'scheduled' && <>
            {!unavailableText && !admin && minePanel !== 'checking' && minePanel !== 'retry' && freshReport(reportStatus) === undefined &&
              (reportStatus.isError && !reportStatus.isFetching
                ? <div role="alert" className="ops-flag"><p>{reportCopy.withdrawCheckError}</p><button type="button" onClick={() => void reportStatus.refetch()}>{copy.retry}</button></div>
                : <p role="status" className="ops-muted">{reportCopy.withdrawChecking}</p>)}
            <ExtraWithdrawal key={selected.id} sessionId={selected.id} copy={reportCopy} run={run} disabled={mutationsDisabled}
              available={!unavailableText && canWithdrawExtra(selected, auth.session?.user.id, auth.roles.includes('teacher'), freshReport(reportStatus))}
              onWithdrawn={() => dialog.current?.close()} onRefresh={() => {
                void reportStatus.refetch();
                invalidateCalendarQueries(queryClient);
              }} />
          </>}
          {selected.mixed_group_id && selected.status !== 'cancelled' && <p className="ops-muted">{admin ? copy.mixedMove : copy.mixedMoveTeacher}</p>}
          {minePanel === 'move' && !selected.mixed_group_id && <fieldset disabled={mutationsDisabled || editLocked} className="ops-workspace">
            <details className="ops-panel"><summary>{calendarCopy.moveMine}</summary>
              <p className="ops-muted">{calendarCopy.moveMineHelp}</p>
              <form className="ops-form-grid" key={`mine-${selected.id}`} onSubmit={(e) => {
                e.preventDefault(); const form = new FormData(e.currentTarget);
                // R-M: the teacher's own move (the start only), with the admin's move wording plus its own two refusals.
                dialogAction(() => rpc('move_my_session', moveMineArgs(selected.id, form)),
                  (error) => moveMineErrorText(error, calendarCopy, (other) => other.code === '23P01' ? copy.conflict : friendlyError(other, copy)));
              }}>
                <label className="ops-field">{calendarCopy.start}<input type="datetime-local" name="start" required min={moveMineRange(selected.starts_at, cutover).min} max={moveMineRange(selected.starts_at, cutover).max} defaultValue={bangkokInput(selected.starts_at)} /></label>
                <button type="submit">{calendarCopy.save}</button>
              </form></details>
          </fieldset>}
          {admin && canChangeSession(selected, now, freshReport(reportStatus)) && <SessionChangeWorkspace
            key={selected.id} session={selected} data={data} disabled={mutationsDisabled || !!unavailableText || payCaseLocked}
            cutover={cutover} onSaved={() => dialog.current?.close()} onLocked={setEditLocked} />}
          {admin && selected.status !== 'cancelled' && (selected.teacher_overlap_ok === true || selected.mixed_group_id) && <HighestOverlapCase
            key={`highest:${selected.id}`} session={selected} data={data} disabled={mutationsDisabled || !!unavailableText || scheduleEditLocked}
            onSaved={() => dialog.current?.close()} onLocked={setPayCaseLocked} />}
          {/* The edit tools are hidden for some meetings; say why, so a missing tool is never a mystery. */}
          {/* A cancelled meeting's report is never read, so its reason does not wait for one (r2.7, Relief 02:32 #3). */}
          {admin && !unavailableText && lockedReason &&
            <p className="ops-flag" role="note" data-edit-locked-reason={lockedReason}>{lockedReason === 'cancelled' ? calendarCopy.editLockedCancelled
              : lockedReason === 'report' ? calendarCopy.editLockedReport : calendarCopy.editLockedPast}</p>}
          {/* Card 1a (L4): a cancelled lesson of a class round waits for its replacement, or is closed without one. */}
          {admin && !unavailableText && canHaveReplacement(selected) && <ReplacementPanel key={`replacement:${selected.id}`}
            session={selected} sessions={data.sessions} orgId={String(auth.profile?.org_id ?? '')} locale={auth.locale === 'en' ? 'en' : 'th'}
            copy={auth.locale === 'en' ? replacementEn : replacementTh} opsCopy={copy} run={run} disabled={!!mutationsDisabled} />}
          {/* 15c (L5, card 2): one pupil's leave from a booked class lesson, and the pupil's make-up. */}
          {admin && !unavailableText && canHaveLeave(selected) && <PupilLeavePanel key={`leave:${selected.id}`}
            session={selected} sessions={data.sessions} members={data.class_members ?? []} profiles={data.profiles} classLabel={id => className(id) || '—'}
            orgId={String(auth.profile?.org_id ?? '')} locale={auth.locale === 'en' ? 'en' : 'th'} copy={auth.locale === 'en' ? pupilLeaveEn : pupilLeaveTh}
            opsCopy={copy} run={run} disabled={!!mutationsDisabled} now={now} />}
          {/* R-T (MIGRATION_PLAN 7.3): the type can change until the report is approved. */}
          {/* While the report is re-read after a refusal, an open panel stays (disabled) with its alert instead of unmounting. */}
          {admin && (canChangeSessionType(selected, freshReport(reportStatus)) || (typeOpen && selected.status === 'scheduled' && freshReport(reportStatus) === undefined))
            && <fieldset disabled={mutationsDisabled || editLocked || freshReport(reportStatus) === undefined} className="ops-workspace">
            <details className="ops-panel" open={typeOpen} onToggle={event => setTypeOpen(event.currentTarget.open)}><summary>{calendarCopy.changeType}</summary>
              <p className="ops-muted">{calendarCopy.typeHelp}</p>
              <form className="ops-form-grid" key={`${selected.id}:${selected.kind}:${selected.pay_kind}`} onSubmit={(e) => {
                e.preventDefault(); const form = new FormData(e.currentTarget);
                setTypeError('');
                void run(async () => {
                  const result = await rpc('set_session_type', sessionTypeArgs(selected.id, form));
                  if (result.error) {
                    setTypeError(typeErrorText(result.error, calendarCopy, (other) => friendlyError(other, copy)));
                    // An approval that raced the change closes the panel: read the report again (web #5).
                    if (result.error.message === 'Session has an approved log') void reportStatus.refetch();
                  }
                  return result;
                }, undefined, { showFailureMessage: false, reloadOnFailure: true }).then((ok) => { if (ok) dialog.current?.close(); });
              }}>
                <label className="ops-field">{copy.sessionType}<select name="kind" defaultValue={selected.kind}>{Object.entries(copy.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="ops-field">{copy.payKind}<select name="payKind" defaultValue={selected.pay_kind}>{Object.entries(copy.payKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <button type="submit">{calendarCopy.saveType}</button>
                {typeError && <p ref={typeErrorElement} tabIndex={-1} role="alert" className="ops-flag ops-form-note">{typeError}</p>}
              </form>
            </details>
          </fieldset>}
          {admin && selected.status === 'scheduled' && !unavailableText && (reportStatus.isPending
            ? <p role="status" className="ops-muted">{calendarCopy.checkingReports}</p>
            : reportStatus.isError
              ? <div role="alert" className="ops-flag"><p>{calendarCopy.reportCheckError}</p><button type="button" onClick={() => void reportStatus.refetch()}>{copy.retry}</button></div>
              : reportStatus.data
                ? <p className="ops-muted">{reportStatus.data === 'approved' ? calendarCopy.approvedCannotCancel : calendarCopy.submittedCannotCancel}{' '}
                  {reportStatus.data === 'approved'
                    ? <Link to={`/admin/pay?class=${encodeURIComponent(selected.class_id)}`}>{calendarCopy.classReports}</Link>
                    : <Link to={`/admin/logs?class=${encodeURIComponent(selected.class_id)}`}>{calendarCopy.reviewSubmittedReport}</Link>}</p>
                : <fieldset disabled={mutationsDisabled || editLocked} className="ops-workspace"><form className="calendar-cancel-form" noValidate onSubmit={(e) => {
                  e.preventDefault();
                  if (cancelSubmitting.current) return;
                  const reason = cancelReason.trim();
                  if (!reason || Array.from(reason).length > 500) { setCancelInvalid(true); setCancelArmed(false); cancelInput.current?.focus(); return; }
                  if (!cancelArmed) { setCancelArmed(true); return; }
                  cancelSubmitting.current = true;
                  void dialogAction(() => rpc('cancel_session', { p_id: selected.id, p_reason: reason }), error => {
                    if (error.message === 'Pay period is locked') return calendarCopy.periodLocked;
                    if (error.message === 'Session has a submitted log') return calendarCopy.reportChanged;
                    if (error.message === 'Session unavailable') return calendarCopy.sessionChanged;
                    return copy.saveError;
                  }).finally(() => { cancelSubmitting.current = false; setCancelArmed(false); });
                }}>
                  <label className="ops-field" htmlFor="calendar-cancel-reason">{copy.cancelReason}</label>
                  <input ref={cancelInput} id="calendar-cancel-reason" name="reason" required maxLength={500} value={cancelReason}
                    aria-invalid={cancelInvalid || undefined} aria-describedby={`calendar-cancel-help calendar-cancel-privacy${cancelInvalid ? ' calendar-cancel-error' : ''}`}
                    onChange={e => { setCancelReason(e.target.value); setCancelInvalid(false); setCancelArmed(false); setDialogError(''); }} />
                  {cancelInvalid && <p id="calendar-cancel-error" className="ops-field-error" role="alert">{calendarCopy.reasonRequired}</p>}
                  <p id="calendar-cancel-help" className="ops-muted" role="status">{cancelArmed ? calendarCopy.confirmCancelHelp : calendarCopy.cancelHelp}</p>
                  <p id="calendar-cancel-privacy" className="ops-muted">{historyCopy(auth.locale).reasonLimit} {historyCopy(auth.locale).noNames}</p>
                  <button type="submit" className="danger">{cancelArmed ? calendarCopy.confirmCancel : copy.cancel}</button>
                </form></fieldset>)}
        </>}
      </dialog>
      {admin && (
        <details className="ops-panel" id="weekly-booking" open={new URLSearchParams(location.search).get('booking') === 'weekly' || undefined}>
          <summary>{copy.schedule}</summary>
          <fieldset disabled={mutationsDisabled || editLocked} className="ops-workspace">
          <form
            className="ops-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (checkingRoom || (teacherBlockRef.current?.id === bookingClassId && teacherBlockRef.current?.blocked === true) || !String(f.get('teacher') ?? '')) return;
              void run(() => rpc('schedule_sessions', {
                p_class: f.get('class'), p_room: f.get('room') || null, p_teacher: chosenTeacher && chosenTeacher.classId === bookingClassId ? chosenTeacher.value || null : null,
                p_first_start: bangkokInputToIso(String(f.get('start'))), p_minutes: Number(f.get('minutes')), p_weeks: Number(f.get('weeks')),
                p_kind: f.get('kind'), ...bookingPayArgs(payChoice),
              }));
            }}
          >
            <label className="ops-field">{copy.classLabel}<select name="class" required disabled={classTeacherBlocked} value={bookingClassId} onChange={e => setBookingClass(e.target.value)}>{bookingClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            {bookingClasses.find(c => c.id === bookingClassId) && <BookingClassTeacher key={`${auth.profile?.org_id}:${auth.session?.user.id}:${bookingClassId}`} row={bookingClasses.find(c => c.id === bookingClassId)!} teachers={teachers} disabled={mutationsDisabled} onBlocked={blockClassTeacher} />}
            <label className="ops-field">{copy.teacher}<select name="teacher" required value={bookingTeacher} onChange={e => setChosenTeacher({classId:bookingClassId,value:e.target.value})}><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
            <label className="ops-field">{copy.room}<select name="room" value={bookingRoom} onChange={e => setChosenRoom({ classId: bookingClassId, room: e.target.value })}><option value="">{copy.noRoom}</option>{data.rooms.filter((r) => r.active).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
            <label className="ops-field">{copy.firstStart}<input type="datetime-local" name="start" required value={bookingStart} onChange={e => setBookingStart(e.target.value)} /></label>
            <label className="ops-field">{copy.minutes}<input type="number" name="minutes" min={15} max={480} step={15} defaultValue={90} required /></label>
            <label className="ops-field">{copy.weeks}<input type="number" name="weeks" min={1} max={52} defaultValue={12} required /></label>
            <label className="ops-field">{copy.sessionType}<select name="kind" defaultValue="weekly">{Object.entries(copy.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <BookingPayFields course={bookingCourse} choice={payChoice} onChange={value => setChosenPay({ classId: bookingClassId, value })} onReset={() => setChosenPay(null)} day={bookingStart.slice(0, 10)} />
            <p className="ops-muted">{detailCopy.bookingHelp}</p>
            {bookingDetails.isFetching && <p role="status">{detailCopy.roomLoading}</p>}
            {bookingDetails.isError && <div role="alert"><p>{detailCopy.roomError}</p><button type="button" disabled={bookingDetails.isFetching} onClick={() => void bookingDetails.refetch()}>{copy.retry}</button></div>}
            <button disabled={checkingRoom || classTeacherBlocked}>{copy.addSessions}</button>
          </form>
          </fieldset>
        </details>
      )}
      {admin && <IrregularBooking preview={preview} key={`${auth.session?.user.id}:${linkedClassId}:${chosenDateEntry}`} data={data} disabled={mutationsDisabled} initialClassId={linkedClassId} initiallyOpen={chosenDateEntry} plannedMeetings={plannedMeetings} />}
      {admin && <fieldset disabled={mutationsDisabled || editLocked} className="ops-workspace"><RoomManager data={data} run={run} /></fieldset>}
      {admin && preview && <OperationsAutomationPanel data={data} />}
      {admin && batchOpsOpen && (
        <BatchOperationsDialog
          data={data}
          isOpen
          onClose={() => setBatchOpsOpen(false)}
          onConfirmBatch={!preview && dataCurrent && !mutationsDisabled && auth.session?.user.id && auth.roles.includes('teacher') ? async payload => {
            try {
              await persistBatchAttendance(payload, data, { id: auth.session!.user.id, roles: auth.roles }, rpc);
            } finally {
              await queryClient.invalidateQueries({ queryKey: ['operations'] });
              invalidateCalendarQueries(queryClient);
            }
          } : undefined}
        />
      )}
    </>
  );
}
