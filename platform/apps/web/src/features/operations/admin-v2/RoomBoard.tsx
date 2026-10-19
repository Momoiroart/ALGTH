import { denseCalendarEn } from '../../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../../i18n/denseCalendar.th';
import { RoomColour } from '../RoomColour';
import { useId, useMemo, useState } from 'react';
import { buildRoomBoard } from './roomBoardModel';
import type { DenseDayInput } from '../denseDayModel';
import { CalendarMixedStatus } from '../CalendarAppearance';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import './room-board.css';

export function RoomBoard({ input, unavailableText, onSelect }: {
  input: DenseDayInput; unavailableText?: string; onSelect: (session: Record<string, any>) => void;
}) {
  const copy = input.locale === 'th' ? adminBoardTh : adminBoardEn;
  const denseCopy = input.locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const branchName = (branch: { key: string; name: string }) => denseCopy.branchNames[branch.key] ?? branch.name;
  const id = useId(), [branch, setBranch] = useState('');
  const board = useMemo(() => buildRoomBoard(input), [input.sessions, input.classes, input.rooms, input.profiles, input.selectedDate, input.locale]);
  const branches = [...new Map(board.rows.map(row => [row.branch.key, branchName(row.branch)])).entries()];
  const selectedBranch = branches.some(([key]) => key === branch) ? branch : '';
  const rows = board.rows.filter(row => !selectedBranch || row.branch.key === selectedBranch);
  const hours = Array.from({ length: (board.end - board.start) / 60 + 1 }, (_, i) => board.start + i * 60);
  const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:00`;
  const agenda = rows.flatMap(row => row.meetings.map(meeting => ({ ...meeting, room: row.name, branch: branchName(row.branch) })))
    .sort((a, b) => a.start - b.start || a.room.localeCompare(b.room));
  const label = (meeting: typeof agenda[number] | typeof rows[number]['meetings'][number]) => <>
    <RoomColour room={input.rooms.find(room => room.id === meeting.entry.session.room_id)} />
    <strong>{meeting.entry.classCode || meeting.entry.className || copy.unknownClass}</strong>
    <span>{meeting.entry.startTime}–{meeting.entry.endTime}</span>
    <span>{meeting.entry.teacherName || copy.unassignedTeacher}</span>
    {meeting.entry.session.status === 'cancelled' && <span>{copy.cancelled}</span>}
    <CalendarMixedStatus session={meeting.entry.session} locale={input.locale ?? 'en'} />
  </>;
  return <section className="admin-room-board" aria-labelledby={`${id}-title`}>
    <header><div><h2 id={`${id}-title`}>{copy.title}</h2><p>{copy.hint}</p></div>
      <label>{copy.branch}<select value={selectedBranch} onChange={event => setBranch(event.target.value)}><option value="">{copy.allBranches}</option>
        {branches.map(([key, name]) => <option key={key} value={key}>{name || copy.unassignedRoom}</option>)}
      </select></label></header>
    {unavailableText ? <p role="status">{unavailableText}</p> : <>
      <div className="admin-room-scroll" role="region" aria-label={copy.timeline} tabIndex={0}>
        <div className="admin-room-sheet">
          <div className="admin-room-axis"><span>{copy.room}</span><div>{hours.map(minute => <span key={minute} style={{ left: `${(minute - board.start) / (board.end - board.start) * 100}%` }}>{clock(minute)}</span>)}</div></div>
          {rows.map((row, index) => <div key={row.id}>
            {(index === 0 || row.branch.key !== rows[index - 1].branch.key) && <h3 className="admin-room-branch" data-branch={row.branch.name}>{branchName(row.branch) || denseCopy.unassigned}</h3>}
            <div className="admin-room-row"><div className="admin-room-name">{row.name || copy.unassignedRoom}</div>
              <div className="admin-room-track" style={{ height: row.lanes * 136 + 16 }}>
                {hours.map(minute => <span aria-hidden="true" className="admin-room-tick" key={minute} style={{ left: `${(minute - board.start) / (board.end - board.start) * 100}%` }} />)}
                {row.meetings.map(meeting => <button type="button" key={meeting.entry.session.id} className="admin-room-meeting" data-cancelled={meeting.entry.session.status === 'cancelled'}
                  style={{ left: `${(meeting.start - board.start) / (board.end - board.start) * 100}%`, width: `${(meeting.end - meeting.start) / (board.end - board.start) * 100}%`, top: meeting.lane * 136 + 8 }}
                  onClick={() => onSelect(meeting.entry.session)}>{label(meeting)}</button>)}
              </div></div>
          </div>)}
        </div>
      </div>
      <ol className="admin-room-mobile">{agenda.map(meeting => <li key={meeting.entry.session.id}><button type="button" onClick={() => onSelect(meeting.entry.session)}>
        <span>{meeting.branch || denseCopy.unassigned}{!meeting.room && ` · ${copy.unassignedRoom}`}</span>{label(meeting)}</button></li>)}</ol>
      {!agenda.length && <p>{copy.noMeetings}</p>}
    </>}
  </section>;
}
