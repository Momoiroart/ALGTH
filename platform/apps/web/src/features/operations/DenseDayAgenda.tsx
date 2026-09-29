import { useId, useMemo, useState } from 'react';
import { ChevronRight, MapPin, Search, Users } from 'lucide-react';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import {
  buildDenseDay, countDenseClasses, denseShortClassId, denseUnassignedBranch, filterDenseDay, groupDenseDay,
  type DenseBranchGroup, type DenseDayInput,
} from './denseDayModel';
import './denseDay.css';

export interface DenseDayAgendaProps extends DenseDayInput {
  locale: 'en' | 'th';
  /** Month data has not loaded; do not describe unknown results as empty. */
  unavailableText?: string;
  onSelectSession: (session: Record<string, any>) => void;
  /** Resolve a multi-course class from the caller's existing class_courses data. */
  courseForSession?: (session: Record<string, any>) => string;
}

/** One date → searchable branch groups → existing session-detail dialog. */
export function DenseDayAgenda(props: DenseDayAgendaProps) {
  const id = useId();
  const copy = props.locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const [query, setQuery] = useState('');
  const [branchKey, setBranchKey] = useState('');
  const entries = useMemo(() => buildDenseDay(props), [props.sessions, props.classes, props.rooms, props.profiles, props.selectedDate, props.locale]);
  const branches = useMemo(() => groupDenseDay(entries), [entries]);
  const filtered = useMemo(() => filterDenseDay(entries, { query, branchKey }), [entries, query, branchKey]);
  const groups = useMemo(() => groupDenseDay(filtered), [filtered]);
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
  return <section className="dense-day-agenda" aria-labelledby={`${id}-title`}>
    <header className="dense-day-heading">
      <div><h2 id={`${id}-title`}><time dateTime={validDate ? props.selectedDate : undefined}>{dateLabel}</time></h2><small>{copy.timezone}</small></div>
      <p className="dense-day-total">{props.unavailableText ? <span>{props.unavailableText}</span> : <><strong>{number(entries.length)}</strong> {copy.sessions}<span aria-hidden="true"> · </span>{number(countDenseClasses(entries))} {copy.classes}</>}</p>
    </header>
    <div className="dense-day-controls">
      <label className="dense-day-search"><span>{copy.search}</span><span className="dense-day-search-input"><Search size={18} aria-hidden="true" /><input type="search" value={query} placeholder={copy.searchPlaceholder} onChange={(event) => setQuery(event.target.value)} /></span></label>
      <label className="dense-day-branch"><span>{copy.branch}</span><select value={branchKey} onChange={(event) => setBranchKey(event.target.value)}>
        <option value="">{copy.allBranches} · {props.unavailableText ? '—' : number(entries.length)}</option>
        {branches.map((branch) => <option key={branch.key} value={branch.key}>{branchName(branch)} · {number(branch.sessionCount)}</option>)}
        {selectedBranchAbsent && <option value={branchKey}>{absentBranchName} · {props.unavailableText ? '—' : number(0)}</option>}
      </select></label>
    </div>
    <div className="dense-day-result-line">
      <p role={props.unavailableText ? undefined : 'status'} aria-live={props.unavailableText ? 'off' : 'polite'} aria-atomic="true">{props.unavailableText ?? <>{copy.showing} {number(filtered.length)} {copy.of} {number(entries.length)} {copy.sessions}</>}</p>
      {(query || branchKey) && <button type="button" onClick={() => { setQuery(''); setBranchKey(''); }}>{copy.clearFilters}</button>}
    </div>
    {props.unavailableText ? null : entries.length === 0 ? <p className="dense-day-empty">{copy.noSessions}</p>
      : filtered.length === 0 ? <p className="dense-day-empty">{copy.noMatches}</p>
        : <div className="dense-day-groups">{groups.map((group) => <section className="dense-day-group" key={group.key} aria-labelledby={`${id}-${group.key}`}>
          <h3 id={`${id}-${group.key}`}><MapPin size={18} aria-hidden="true" /><span>{branchName(group)}</span><small>{number(group.sessionCount)} {copy.sessions}</small></h3>
          <ul className="dense-day-list">{group.entries.map((entry) => {
            const course = props.courseForSession?.(entry.session) || entry.courseName;
            return <li key={entry.session.id}><button type="button" className="dense-day-session" data-status={entry.session.status}
              aria-label={`${copy.details}: ${entry.className || copy.missingClass}, ${copy.classId} ${entry.classId}${entry.classCode ? `, ${copy.classCode} ${entry.classCode}` : ''}${course ? `, ${course}` : ''}, ${entry.startTime}${entry.startsBeforeDay ? ` (${copy.previousDay})` : ''}–${entry.endTime}${entry.endsOnLaterDay ? ` (${copy.laterDay})` : ''}, ${branchName(group)}, ${entry.teacherName || copy.missingTeacher}, ${entry.roomName || copy.missingRoom}${entry.session.status === 'cancelled' ? `, ${copy.cancelled}` : ''}${entry.sharedRoom ? `, ${copy.sharedRoom}` : ''}`}
              onClick={() => props.onSelectSession(entry.session)}>
              <span className="dense-day-time"><span><time dateTime={entry.session.starts_at}>{entry.startTime}</time>{entry.startsBeforeDay && <small>{copy.previousDay}</small>}</span><span>–</span><span><time dateTime={entry.session.ends_at}>{entry.endTime}</time>{entry.endsOnLaterDay && <small>{copy.laterDay}</small>}</span></span>
              <span className="dense-day-class"><strong>{entry.className || copy.missingClass}</strong><span className="dense-day-identity">{entry.classCode ? <span>{copy.classCode}: {entry.classCode}</span> : <span title={entry.classId}>{copy.classId}: {denseShortClassId(entry.classId)}</span>}{course && <span>{course}</span>}</span></span>
              <span className="dense-day-people"><span>{copy.teacher}: {entry.teacherName || copy.missingTeacher}</span><span>{copy.room}: {entry.roomName || copy.missingRoom}</span></span>
              <span className="dense-day-state">{entry.session.status === 'cancelled' && <span className="dense-day-badge">{copy.cancelled}</span>}{entry.sharedRoom && <span className="dense-day-badge"><Users size={14} aria-hidden="true" />{copy.sharedRoom}</span>}</span>
              <ChevronRight className="dense-day-open" size={20} aria-hidden="true" />
            </button></li>;
          })}</ul>
        </section>)}</div>}
  </section>;
}
