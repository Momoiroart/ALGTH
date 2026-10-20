import { Link } from 'react-router';
import type { OpsData, Row } from '../useOps';
import { RoomColour } from '../RoomColour';
import { formatBangkok } from '../domain';
import { workflowEn } from '../../../i18n/workflow.en';
import { workflowTh } from '../../../i18n/workflow.th';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { adminTodayEn, adminTodayTh } from '../../../i18n/admin-today';
import './today-agenda.css';

/** Presents the already-loaded, role-scoped day; no additional reads. */
export function TodayAgenda({ sessions, data, locale }: { sessions: Row[]; data: OpsData; locale: 'en' | 'th' }) {
  const copy = locale === 'en' ? workflowEn : workflowTh;
  const board = locale === 'en' ? adminBoardEn : adminBoardTh;
  const times = locale === 'en' ? adminTodayEn : adminTodayTh;
  if (!sessions.length) return <p>{copy.noToday}</p>;
  return <ol className="admin-today-agenda">{sessions.map(session => {
    const room = data.rooms.find(row => row.id === session.room_id);
    const teacher = data.profiles.find(row => row.id === session.teacher_id);
    const classroom = data.classes.find(row => row.id === session.class_id);
    return <li key={session.id}>
      <div className="admin-today-time"><span>{times.starts} <time dateTime={session.starts_at}>{formatBangkok(session.starts_at, locale)}</time></span>
        <span>{times.ends} <time dateTime={session.ends_at}>{formatBangkok(session.ends_at, locale)}</time></span></div>
      <div className="admin-today-class"><strong>{classroom?.class_code || classroom?.name || board.unknownClass}</strong>
        {classroom?.class_code && classroom?.name && <span>{classroom.name}</span>}
        <span>{teacher?.display_name || board.unassignedTeacher}</span>
        <span>{room?.name ? <RoomColour room={room} /> : board.unassignedRoom}</span></div>
      <span>{session.status === 'cancelled' ? copy.cancelled : copy.scheduled}</span>
      <Link to={`/admin/calendar?class=${encodeURIComponent(session.class_id)}`}>{copy.openCalendar}</Link>
    </li>;
  })}</ol>;
}
