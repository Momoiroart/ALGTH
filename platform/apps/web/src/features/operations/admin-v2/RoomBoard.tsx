import { denseCalendarEn } from '../../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../../i18n/denseCalendar.th';
import { RoomColour } from '../RoomColour';
import { type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CircleCheck, CircleSlash, ChevronLeft, ChevronRight, DoorOpen, Route, UserRound, X } from 'lucide-react';
import { buildRoomBoard, isActionableIssue, overlapLinks, type OverlapLink } from './roomBoardModel';
import type { DenseDayInput, DenseDayEntry } from '../denseDayModel';
import { CalendarMixedStatus } from '../CalendarAppearance';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { schoolBoardEn, schoolBoardTh } from './school-board.i18n';
import { compareRooms } from './roomCompare';
import { roomCompareEn, roomCompareTh } from './room-compare.i18n';
import { CoverDetail } from './CoverDetail';
import { safeCourseName } from '../dayLanesModel';
import { SchoolBoardHeader } from './SchoolBoardHeader';
import { buildBranchCompare, toBranchKeys, type BranchLink } from './branchCompareModel';
const reasonIcons = { room: DoorOpen, teacher: UserRound, travel: Route };
const noLinks: OverlapLink[] = [];
import { branchCompareEn, branchCompareTh } from './branch-compare.i18n';
import './room-board.css';

const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(Math.floor(minute % 60)).padStart(2, '0')}`;
export function RoomBoard({ toolbar, input, dataCurrent = false, unavailableText, onSelect, allSessions, courseForSession, eligibleTeachers, catalogCourseTitles,
  branch: controlledBranch, onBranchChange, lens: controlledLens, onLensChange, comfortable: controlledComfortable, onComfortableChange, requestedIssue }: {
  dataCurrent?: boolean;
  toolbar?: ReactNode; input: DenseDayInput; unavailableText?: string; onSelect: (session: Record<string, any>) => void;
  allSessions?: Record<string, any>[]; courseForSession?: (session: Record<string, any>) => string;
  eligibleTeachers?: Record<string, any>[]; catalogCourseTitles?: ReadonlyMap<string, string>;
  branch?: string | readonly string[]; onBranchChange?: (value: string[]) => void;
  lens?: 'rooms' | 'teachers'; onLensChange?: (value: 'rooms' | 'teachers') => void;
  comfortable?: boolean; onComfortableChange?: (value: boolean) => void;
  requestedIssue?: { date: string; issueId: string };
}) {
  const copy = input.locale === 'th' ? adminBoardTh : adminBoardEn;
  const text = input.locale === 'th' ? schoolBoardTh : schoolBoardEn;
  const compareCopy = input.locale === 'th' ? roomCompareTh : roomCompareEn;
  const denseCopy = input.locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const branchCopy = input.locale === 'th' ? branchCompareTh : branchCompareEn;
  const branchName = (branch: { key: string; name: string }) => denseCopy.branchNames[branch.key] ?? branch.name;
  const id = useId();
  const [localBranch, setLocalBranch] = useState<string[]>([]);
  const [localLens, setLocalLens] = useState<'rooms' | 'teachers'>('rooms');
  const [localComfortable, setLocalComfortable] = useState(false);
  const branch = toBranchKeys(controlledBranch ?? localBranch);
  const lens = controlledLens ?? localLens;
  const comfortable = controlledComfortable ?? localComfortable;
  const setBranch = (value: string[]) => { if (controlledBranch === undefined) setLocalBranch(value); onBranchChange?.(value); };
  const setLens = (value: 'rooms' | 'teachers') => { if (controlledLens === undefined) setLocalLens(value); onLensChange?.(value); };
  const setComfortable = (value: boolean) => { if (controlledComfortable === undefined) setLocalComfortable(value); onComfortableChange?.(value); };
  const [issueId, setIssueId] = useState<string | null>(null);
  const approvedToggle = useRef<HTMLButtonElement | null>(null);
  const [approvedOpen, setApprovedOpen] = useState(false);
  const [cancelledOpen, setCancelledOpen] = useState(false);
  const consumedRequest = useRef<typeof requestedIssue>(undefined);
  const [comparison, setComparison] = useState({ issueId: '', sessionId: '', roomId: '' });
  const origin = useRef<HTMLButtonElement | null>(null);
  const all = useMemo(() => buildRoomBoard(input), [input.sessions, input.classes, input.rooms, input.profiles, input.selectedDate, input.locale]);
  const branches = [...new Map(all.rows.map(row => [row.branch.key, branchName(row.branch)])).entries()];
  // Branches this day does not have are dropped; the joined key keeps the memos stable across renders.
  const scopeKey = branch.filter(key => branches.some(([value]) => value === key)).join('\n');
  const selectedBranch = useMemo(() => scopeKey ? scopeKey.split('\n') : [], [scopeKey]);
  const board = useMemo(() => buildRoomBoard(input, lens, selectedBranch), [all, lens, selectedBranch]);
  const { rows } = board;
  const issueBoard = useMemo(() => allSessions ? buildRoomBoard({ ...input, sessions: allSessions }, lens, selectedBranch) : board, [allSessions, board, input.classes, input.rooms, input.profiles, input.selectedDate, input.locale, lens, selectedBranch]);
  // Memoised so the overlap lines below are measured once per change, not on every render.
  const issues = useMemo(() => {
    const visibleIds = new Set(rows.flatMap(row => row.meetings.map(meeting => meeting.entry.session.id)));
    return issueBoard.issues.filter(issue => issue.entries.some(entry => visibleIds.has(entry.session.id)));
  }, [issueBoard, rows]);
  const actionable = issues.filter(isActionableIssue);
  const approved = issues.filter(issue => !isActionableIssue(issue));
  useEffect(() => {
    if (!requestedIssue) { consumedRequest.current = undefined; return; }
    if (!dataCurrent || unavailableText || requestedIssue.date !== input.selectedDate ||
      (consumedRequest.current?.date === requestedIssue.date && consumedRequest.current?.issueId === requestedIssue.issueId)) return;
    // Consume absent issues too: a later refresh must not reopen a resolved issue.
    consumedRequest.current = requestedIssue;
    setComparison({ issueId: '', sessionId: '', roomId: '' });
    setIssueId(issues.some(issue => issue.id === requestedIssue.issueId) ? requestedIssue.issueId : '');
  }, [requestedIssue, dataCurrent, unavailableText, input.selectedDate, issues]);
  const selected = issues.find(issue => issue.id === issueId) ?? (issueId === null ? actionable[0] : undefined);
  const selectedIssueId = selected?.id ?? '';
  const compareEntry = selected?.entries.find(entry => comparison.issueId === selectedIssueId && entry.session.id === comparison.sessionId) ?? selected?.entries[0];
  const candidates = useMemo(() => allSessions && compareEntry ? compareRooms({ ...input, sessions: allSessions }, compareEntry.session) : [], [allSessions, compareEntry, input.rooms, input.selectedDate]);
  const candidate = comparison.issueId === selectedIssueId ? candidates.find(value => value.room.id === comparison.roomId) : undefined;
  const previewStart = compareEntry ? Math.max(board.start, (Date.parse(compareEntry.session.starts_at) - Date.parse(`${input.selectedDate}T00:00:00+07:00`)) / 60000) : board.start;
  const previewEnd = compareEntry ? Math.min(board.end, (Date.parse(compareEntry.session.ends_at) - Date.parse(`${input.selectedDate}T00:00:00+07:00`)) / 60000) : board.end;
  const selectedIndex = selected ? actionable.indexOf(selected) : -1;
  const affected = new Set(issues.flatMap(issue => issue.entries.map(entry => entry.session.id)));
  const coverIds = new Set(issues.filter(issue => issue.kind === 'cover').flatMap(issue => issue.entries.map(entry => entry.session.id)));
  const clashes = new Set(actionable.filter(issue => issue.kind === 'teacher').flatMap(issue => issue.entries.map(entry => entry.session.id)));
  const selectedIds = new Set(selected?.entries.map(entry => entry.session.id));
  const hours = Array.from({ length: (board.end - board.start) / 60 + 1 }, (_, i) => board.start + i * 60);
  const bins = Array.from({ length: (board.end - board.start) / 30 }, (_, i) => {
    const start = board.start + i * 30;
    return { start, issues: actionable.filter(issue => issue.start < start + 30 && issue.end > start) };
  });
  const agenda = rows.flatMap(row => row.meetings).sort((a, b) => a.start - b.start);
  const cancelled = agenda.filter(meeting => meeting.entry.session.status === 'cancelled');
  const comparing = selectedBranch.length > 1;
  // Travel lines need two branches on screen, which All branches also gives; the teacher panel stays a compare-only view.
  const branchLinks = useMemo(() => buildBranchCompare(board.rows.flatMap(row => row.meetings.map(meeting => meeting.entry)), input.selectedDate), [board, input.selectedDate]);
  const crossBranch = comparing ? branchLinks : null;
  const teacherBranchCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (crossBranch) {
      for (const t of crossBranch.teachers) {
        map.set(t.teacherId, t.branches.length);
      }
    }
    return map;
  }, [crossBranch]);
  const links = useMemo(() => overlapLinks(issues, branchLinks), [issues, branchLinks]);
  const shownLinks = lens === 'rooms' ? links : noLinks;
  const travelIds = new Set(branchLinks.links.filter(link => link.kind === 'travel').flatMap(link => link.entries.map(entry => entry.session.id)));
  const linkLabel = (link: BranchLink) => link.kind === 'overlap' ? (link.approved ? branchCopy.approved : branchCopy.overlap(link.minutes)) : link.kind === 'backToBack' ? branchCopy.backToBack : branchCopy.travel(link.minutes);
  // Every line and phone card says why in words: Same room, Same teacher or Branch travel (card a9-calendar).
  const reasonWord = (link: OverlapLink) => link.reason === 'room' ? branchCopy.reasonRoom : link.reason === 'teacher' ? branchCopy.reasonTeacher : branchCopy.reasonTravel;
  const reasonNote = (link: OverlapLink) => link.reason === 'travel' ? branchCopy.gap(link.minutes) : link.backToBack ? branchCopy.onlineNext : link.approved && link.reason === 'teacher' ? branchCopy.allowed : '';
  const lineLabel = (link: OverlapLink) => [reasonWord(link), link.reason === 'room' ? link.entries[0].roomName || copy.unassignedRoom : link.reason === 'teacher' ? link.entries[0].teacherName || copy.unassignedTeacher : '', reasonNote(link)].filter(Boolean).join(' · ');
  const reasonIcon = (link: OverlapLink) => { const Icon = reasonIcons[link.reason]; return <Icon size={16} aria-hidden="true" />; };
  const teacherIssue = (link: BranchLink) => link.kind === 'overlap' ? actionable.find(issue => issue.kind === 'teacher' && link.entries.every(entry => issue.entries.some(value => value.session.id === entry.session.id))) : undefined;
  const sheet = useRef<HTMLDivElement | null>(null);
  const [lines, setLines] = useState<{ link: OverlapLink; x: number; top: number; height: number }[]>([]);
  // Rows grow with lanes and density, so the connectors are measured from the rendered classes.
  useLayoutEffect(() => {
    const node = sheet.current;
    if (!node || !shownLinks.length) { setLines(value => value.length ? [] : value); return; }
    const measure = () => {
      if (typeof node.getBoundingClientRect !== 'function') return;
      const box = node.getBoundingClientRect(), track = node.querySelector('.admin-room-track')?.getBoundingClientRect?.();
      if (!track?.width) return;
      const centres = new Map([...node.querySelectorAll('[data-session]')].map(element => {
        const rect = element.getBoundingClientRect?.() ?? { top: 0, height: 0 };
        return [element.getAttribute('data-session'), rect.top - box.top + rect.height / 2];
      }));
      setLines(shownLinks.flatMap(link => {
        const [a, b] = link.entries.map(entry => centres.get(String(entry.session.id)));
        return a === undefined || b === undefined ? [] : [{ link, x: track.left - box.left + (link.at - board.start) / (board.end - board.start) * track.width, top: Math.min(a, b), height: Math.abs(a - b) }];
      }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [shownLinks, board.start, board.end]);
  const complete = dataCurrent && !unavailableText && !!allSessions && !issueBoard.rows.some(row => row.meetings.some(meeting =>
    meeting.entry.session.status === 'scheduled' && !input.rooms.some(room => room.id === meeting.entry.session.room_id)));
  const name = (entry: DenseDayEntry) => catalogCourseTitles?.get(entry.classId) || safeCourseName(courseForSession?.(entry.session)) || entry.courseName || entry.className || entry.classCode || copy.unknownClass;
  const reviewLabel = (entry: DenseDayEntry) => [...new Set(issues.filter(issue => issue.entries.some(value => value.session.id === entry.session.id)).map(issue => text[issue.kind]))].join(', ');
  const fullLabel = (entry: DenseDayEntry) => `${name(entry)}, ${entry.startTime}–${entry.endTime}, ${entry.roomName || copy.unassignedRoom}, ${entry.teacherName || copy.unassignedTeacher}${entry.session.status === 'cancelled' ? `, ${copy.cancelled}` : ''}${affected.has(entry.session.id) ? `, ${reviewLabel(entry)}` : ''}`;
  const moveIssue = (delta: number) => { if (actionable.length) setIssueId(actionable[selectedIndex < 0 ? (delta > 0 ? 0 : actionable.length - 1) : (selectedIndex + delta + actionable.length) % actionable.length].id); };
  const closeIssue = () => { setComparison({ issueId:'', sessionId:'', roomId:'' }); setIssueId(''); origin.current?.focus(); };
  const label = (entry: DenseDayEntry) => <>
    <strong>{name(entry)}</strong><RoomColour room={input.rooms.find(room => room.id === entry.session.room_id)} />
    <span>{entry.startTime}–{entry.endTime}</span>
    <span>{entry.teacherName || copy.unassignedTeacher}</span>
    {entry.session.status === 'cancelled' && <span className="school-board-cancelled-label"><CircleSlash size={15} aria-hidden="true" />{copy.cancelled}</span>}
    <CalendarMixedStatus session={entry.session} locale={input.locale ?? 'en'} />
  </>;
  return <section className="admin-room-board" lang={input.locale ?? 'en'} data-has-selection={!!selected} data-density={comfortable ? 'comfortable' : 'overview'} aria-labelledby={`${id}-title`} onKeyDown={event => {
    if (event.key === 'Escape' && approvedOpen) { event.preventDefault(); setApprovedOpen(false); approvedToggle.current?.focus(); return; }
    if ((event.target as HTMLElement).closest('input,select,textarea,[contenteditable="true"]') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'j' || event.key === 'k') { event.preventDefault(); moveIssue(event.key === 'j' ? 1 : -1); }
    if (event.key === 'Escape' && selected) { event.preventDefault(); closeIssue(); }
  }}>
    <SchoolBoardHeader id={`${id}-title`} locale={input.locale ?? 'en'} toolbar={toolbar}
      branches={branches.map(([key, name]) => ({ key, name }))} branch={selectedBranch} onBranchChange={setBranch}
      lens={lens} onLensChange={setLens} comfortable={comfortable} onComfortableChange={setComfortable}
      records={unavailableText ? undefined : agenda.length} />
    {unavailableText ? <p role="status">{unavailableText}</p> : <>
      <div className="school-board-action-band" data-actionable={actionable.length > 0} data-clear={complete && actionable.length === 0}>
        <div className="school-board-action-title"><h3>{actionable.length ? <><AlertTriangle size={20} aria-hidden="true" />{text.needsAction} <span>{actionable.length}</span></> : complete ? <><CircleCheck size={20} aria-hidden="true" />{text.allClear}</> : text.verificationIncomplete}</h3>
          <p>{actionable.length ? text.actionReason : complete ? text.allClearReason : text.verificationReason}</p></div>
        {approved.length > 0 && <button ref={approvedToggle} type="button" className="school-board-approved-toggle" aria-expanded={approvedOpen} aria-controls={`${id}-approved`} onClick={() => setApprovedOpen(value => !value)}>{text.approved} {approved.length}</button>}
        {approvedOpen && <div id={`${id}-approved`} className="school-board-approved-list">{approved.map(issue => <button type="button" key={issue.id} aria-pressed={issue.id === selectedIssueId} onClick={event => { origin.current = event.currentTarget; setIssueId(issue.id); setComparison({issueId:'',sessionId:'',roomId:''}); }}><strong>{issue.entries.map(name).join(' + ')}</strong><span><CircleCheck size={15} aria-hidden="true" />{text[issue.kind]} · {issue.entries[0].roomName || copy.unassignedRoom} · {clock(issue.start)}–{clock(issue.end)}</span></button>)}</div>}
        {cancelled.length > 0 && <button type="button" className="school-board-cancelled-toggle" aria-expanded={cancelledOpen} aria-controls={`${id}-cancelled`} onClick={() => setCancelledOpen(value => !value)}><CircleSlash size={16} aria-hidden="true" />{copy.cancelled} {cancelled.length}</button>}
        {cancelledOpen && <div id={`${id}-cancelled`} className="school-board-cancelled-list">{cancelled.map(({ entry }) => <button type="button" key={entry.session.id} onClick={() => onSelect(entry.session)}>{label(entry)}</button>)}</div>}
      </div>
      {crossBranch && <section className="school-board-cross" aria-labelledby={`${id}-cross`}>
        <h3 id={`${id}-cross`}>{branchCopy.panel}</h3>
        <p>{branchCopy.comparing(selectedBranch.map(key => branches.find(([value]) => value === key)?.[1] || denseCopy.unassigned).join(' + '))} · {crossBranch.teachers.length ? branchCopy.summary(crossBranch.overlaps, crossBranch.teachers.length) : branchCopy.noneTitle}</p>
        {crossBranch.teachers.length > 0 && <ul className="school-board-cross-list">{crossBranch.teachers.map(teacher => <li key={teacher.teacherId} data-clash={teacher.overlapMinutes > 0}>
          <strong>{teacher.teacherName || copy.unassignedTeacher}</strong>
          <ol>{teacher.entries.map(entry => <li key={entry.session.id}><button type="button" onClick={() => onSelect(entry.session)}>{entry.startTime}–{entry.endTime} · {branchName({ key: entry.branchKey, name: entry.branchName }) || denseCopy.unassigned} · {name(entry)}</button></li>)}</ol>
          {teacher.links.length ? teacher.links.map(link => { const issue = teacherIssue(link); return <p key={link.id} className="school-board-cross-link" data-kind={link.kind} data-approved={link.approved}>
            {link.kind === 'backToBack' || link.approved ? <CircleCheck size={15} aria-hidden="true" /> : <AlertTriangle size={15} aria-hidden="true" />}
            <span><strong>{linkLabel(link)}</strong> · {link.entries.map(entry => entry.startTime).join(' → ')}{link.kind !== 'overlap' && <> · {link.kind === 'backToBack' ? branchCopy.backToBackLine : branchCopy.travelLine}</>}</span>
            {issue && <button type="button" onClick={event => { origin.current = event?.currentTarget ?? null; setComparison({ issueId:'', sessionId:'', roomId:'' }); setIssueId(issue.id); }}>{branchCopy.fix}</button>}
          </p>; }) : <p className="school-board-cross-link"><CircleCheck size={15} aria-hidden="true" /><span>{branchCopy.noLinks}</span></p>}
        </li>)}</ul>}
        {lens === 'rooms' && <details><summary>{branchCopy.legend}</summary><ul className="school-board-cross-legend">
          <li data-kind="room">{branchCopy.legendRoom}</li><li data-kind="overlap">{branchCopy.legendOverlap}</li><li data-kind="backToBack">{branchCopy.legendFine}</li><li data-kind="travel">{branchCopy.legendTravel}</li>
        </ul></details>}
      </section>}
      <div className="school-board-layout" data-has-panel={actionable.length > 0 || !!selected}>
      {(actionable.length > 0 || selected) && <div className="school-board-issues"><p className="school-board-announcement" role="status" aria-live="polite">{selected ? `${text[selected.kind]} ${clock(selected.start)}–${clock(selected.end)}` : ''}</p>{actionable.length > 0 && <h3>{text.needsAction} <span>{actionable.length}</span></h3>}
        {actionable.length > 0 && <div className="school-board-issue-nav"><button type="button" disabled={!actionable.length} onClick={() => moveIssue(-1)}><ChevronLeft size={16} aria-hidden="true" />{text.previous}</button><span aria-live="polite">{selectedIndex >= 0 ? `${selectedIndex + 1} / ${actionable.length}` : actionable.length}</span><button type="button" disabled={!actionable.length} onClick={() => moveIssue(1)}>{text.next}<ChevronRight size={16} aria-hidden="true" /></button></div>}
        <div className="school-board-issue-list">{actionable.map(issue => <button type="button" key={issue.id} aria-pressed={issue.id === selected?.id} onClick={event => { origin.current = event.currentTarget; setIssueId(issue.id); }}><AlertTriangle size={15} aria-hidden="true" />{text[issue.kind]} · {(issue.kind === 'room' || issue.kind === 'shared') ? issue.entries[0].roomName : issue.entries[0].teacherName || copy.unassignedTeacher} · {clock(issue.start)}–{clock(issue.end)}</button>)}</div>
        {!actionable.length && <p>{complete ? text.noIssues : text.verificationIncomplete}</p>}
        {selected && <div className="school-board-detail" role="region" aria-label={text[selected.kind]}><header><h3>{text[selected.kind]} · {clock(selected.start)}–{clock(selected.end)}</h3><button type="button" aria-label={text.close} onClick={closeIssue}><X size={18} aria-hidden="true" /></button></header><div>{selected.entries.map((entry, index) => <article key={entry.session.id}>{label(entry)}<button type="button" className={index === 0 && isActionableIssue(selected) ? 'school-board-primary' : undefined} onClick={() => onSelect(entry.session)}>{index === 0 && isActionableIssue(selected) ? text.reviewBooking : text.open}</button></article>)}</div></div>}
        {selected?.kind === 'cover' && <CoverDetail input={input} entry={selected.entries[0]} teachers={eligibleTeachers} allSessions={allSessions} onSelect={onSelect} />}
        {selected && selected.kind !== 'cover' && compareEntry && <section className="school-board-compare" aria-labelledby={`${id}-compare`}><h3 id={`${id}-compare`}>{compareCopy.title}</h3>
          {!allSessions ? <p>{compareCopy.unavailable}</p> : <>
            <div className="school-board-compare-fields"><label>{compareCopy.booking}<select value={compareEntry.session.id} onChange={event => setComparison({ issueId:selectedIssueId, sessionId:event.target.value, roomId:'' })}>{selected.entries.map(entry => <option key={entry.session.id} value={entry.session.id}>{name(entry)} · {entry.classCode} · {entry.startTime}</option>)}</select></label>
              <label>{compareCopy.room}<select value={candidate?.room.id ?? ''} disabled={!candidates.length} onChange={event => { setComparison({ issueId:selectedIssueId, sessionId:compareEntry.session.id, roomId:event.target.value }); if (event.target.value) { setLens('rooms'); setBranch([]); } }}><option value="">{compareCopy.choose}</option>{candidates.map(value => <option key={value.room.id} value={value.room.id}>{value.room.name}</option>)}</select></label></div>
            {!candidates.length && <p role="status">{compareCopy.none}</p>}
            {candidate && <div className="school-board-preview-summary" role="status"><strong>{compareCopy.preview} · <RoomColour room={candidate.room} /></strong><span>{name(compareEntry)} · {compareEntry.startTime}–{compareEntry.endTime}</span><span>{compareCopy.provisional}</span>{candidate.shared && <span>{compareCopy.shared}</span>}{candidate.remainingIssues > 0 && <span>{compareCopy.remaining}: {candidate.remainingIssues}</span>}<button type="button" onClick={() => setComparison({issueId:selectedIssueId,sessionId:compareEntry.session.id,roomId:''})}>{compareCopy.clear}</button></div>}
            <p>{compareCopy.limits}</p><p>{compareCopy.keep}</p>
          </>}
        </section>}
      </div>}
      <div className="admin-room-scroll" role="region" aria-label={copy.timeline} tabIndex={0}>
        <div className="admin-room-sheet" ref={sheet}>
          <div className="admin-room-axis"><span>{text[lens]}</span><div>{hours.map(minute => <span key={minute} style={{ left: `${(minute - board.start) / (board.end - board.start) * 100}%` }}>{clock(minute)}</span>)}</div></div>
          <div className="school-board-heat"><span>{text.issues}</span><div>{bins.map(bin => <button type="button" key={bin.start} disabled={!bin.issues.length} aria-label={`${clock(bin.start)}–${clock(bin.start + 30)}: ${bin.issues.length} ${text.issueCount}`} title={`${clock(bin.start)}: ${bin.issues.length} ${text.issueCount}`} data-active={bin.issues.length > 0} data-urgent={bin.issues.length > 0} onClick={event => { origin.current = event.currentTarget; setIssueId(bin.issues[0].id); }}>{bin.issues.length || '·'}</button>)}</div></div>
          {rows.map((row, index) => {
            const branchHere = lens === 'rooms' && (index === 0 || row.branch.key !== rows[index - 1].branch.key);
            const plainLabel = lens !== 'rooms' || row.id === '__unassigned';
            return <div key={row.id}>
            {/* L11 (r2.7/r2.8): a branch label stacks above a plain label, and above an "Unassigned" room badge (data-stacked=true).
                Beside any other room badge it stays inline at 112px and stacks only in the 68px gutter (data-stacked=narrow). */}
            <div className="admin-room-row"><div className="admin-room-name" data-stacked={branchHere ? (plainLabel || !branchName(row.branch) ? 'true' : 'narrow') : undefined}>
              {branchHere && <h3 className="admin-room-branch" title={branchName(row.branch) || denseCopy.unassigned}>{branchName(row.branch) || denseCopy.unassigned}</h3>}
              {plainLabel ? <span className="admin-room-label">{row.name || (lens === 'rooms' ? copy.unassignedRoom : copy.unassignedTeacher)}</span> : <RoomColour room={input.rooms.find(room => room.id === row.id)} />}</div>
              <div className="admin-room-track" style={{ minHeight: `calc(${row.lanes + (candidate && lens === 'rooms' && candidate.room.id === row.id && row.meetings.length ? 1 : 0)} * var(--board-lane-height) + 1px)` }}>
                {hours.map(minute => <span aria-hidden="true" className="admin-room-tick" key={minute} style={{ left: `${(minute - board.start) / (board.end - board.start) * 100}%` }} />)}
                {selected && row.meetings.some(m => selectedIds.has(m.entry.session.id)) && <span aria-hidden="true" className="school-board-overlap" data-cover={selected.kind === 'cover'} data-review={!isActionableIssue(selected)} style={{ left: `${(selected.start - board.start) / (board.end - board.start) * 100}%`, width: `${(selected.end - selected.start) / (board.end - board.start) * 100}%` }} />}
                {row.meetings.map(meeting => <button type="button" key={meeting.entry.session.id} className="admin-room-meeting" data-session={meeting.entry.session.id} data-travel={travelIds.has(meeting.entry.session.id)} data-cancelled={meeting.entry.session.status === 'cancelled'} data-issue={clashes.has(meeting.entry.session.id)} data-review={affected.has(meeting.entry.session.id) && !clashes.has(meeting.entry.session.id)} data-selected={selectedIds.has(meeting.entry.session.id)} aria-label={fullLabel(meeting.entry)} title={fullLabel(meeting.entry)}
                  data-cover={coverIds.has(meeting.entry.session.id) && !clashes.has(meeting.entry.session.id)} style={{ left: `${(meeting.start - board.start) / (board.end - board.start) * 100}%`, width: `${(meeting.end - meeting.start) / (board.end - board.start) * 100}%`, top: `calc(${meeting.lane} * var(--board-lane-height) + 2px)` }}
                  onClick={() => onSelect(meeting.entry.session)}>{meeting.entry.session.status === 'cancelled' && <CircleSlash size={13} aria-hidden="true" />}{affected.has(meeting.entry.session.id) && (clashes.has(meeting.entry.session.id) || coverIds.has(meeting.entry.session.id) ? <AlertTriangle aria-hidden="true" size={13} /> : <CircleCheck aria-hidden="true" size={13} />)}<RoomColour room={input.rooms.find(room => room.id === meeting.entry.session.room_id)} /><strong>{name(meeting.entry)}</strong>{comfortable && <span className="school-board-meeting-meta">{meeting.entry.startTime}–{meeting.entry.endTime} · {meeting.entry.teacherName || copy.unassignedTeacher}</span>}
                  {meeting.entry.teacherId && teacherBranchCounts.get(meeting.entry.teacherId)! > 1 && (
                    <span className="school-board-teacher-badge" aria-label={branchCopy.multiBranchAria(meeting.entry.teacherName || copy.unassignedTeacher, teacherBranchCounts.get(meeting.entry.teacherId)!)}>
                      {branchCopy.multiBranchBadge(teacherBranchCounts.get(meeting.entry.teacherId)!)}
                    </span>
                  )}
                </button>)}
                {candidate && compareEntry && lens === 'rooms' && candidate.room.id === row.id && <div className="school-board-ghost" role="img" aria-label={`${compareCopy.preview}: ${name(compareEntry)}, ${candidate.room.name}, ${compareEntry.startTime}–${compareEntry.endTime}. ${compareCopy.provisional}`} style={{ left: `${(previewStart - board.start) / (board.end - board.start) * 100}%`, width: `${(previewEnd - previewStart) / (board.end - board.start) * 100}%`, top: `calc(${row.meetings.length ? row.lanes : 0} * var(--board-lane-height) + 4px)` }}><strong>{compareCopy.preview}</strong><span>{name(compareEntry)}</span></div>}
              </div></div>
          </div>;
          })}
          {lines.length > 0 && <div className="school-board-links" aria-hidden="true">{lines.map(({ link, x, top, height }) =>
            <span key={link.id} className="school-board-link" data-reason={link.reason} data-approved={link.approved} style={{ left: x, top, height }}><em>{reasonIcon(link)}{lineLabel(link)}</em></span>)}</div>}
        </div>
      </div>

      </div>
      <ol className="admin-room-mobile">{agenda.map(meeting => <li key={meeting.entry.session.id} data-cancelled={meeting.entry.session.status === 'cancelled'}><button type="button" data-session={meeting.entry.session.id} onClick={() => onSelect(meeting.entry.session)}><span>{branchName({ key: meeting.entry.branchKey, name: meeting.entry.branchName }) || denseCopy.unassigned}</span>{label(meeting.entry)}
        {/* Phones have no timeline, so each class carries the reason its line would show. */}
        {links.filter(link => link.entries.some(entry => entry.session.id === meeting.entry.session.id)).map(link => {
          const other = link.entries.find(entry => entry.session.id !== meeting.entry.session.id) ?? link.entries[1];
          return <span key={link.id} className="admin-room-reason" data-reason={link.reason} data-approved={link.approved}>{reasonIcon(link)}{[reasonWord(link), reasonNote(link), branchCopy.withClass(name(other))].filter(Boolean).join(' · ')}</span>;
        })}
        {coverIds.has(meeting.entry.session.id) && <span className="admin-room-reason" data-reason="cover"><AlertTriangle size={16} aria-hidden="true" />{text.cover}</span>}</button></li>)}</ol>
      {!agenda.length && <p>{copy.noMeetings}</p>}
    </>}
  </section>;
}
