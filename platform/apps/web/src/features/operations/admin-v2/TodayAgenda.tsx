import { Link } from 'react-router';
import { Presentation } from 'lucide-react';
import type { OpsData, Row } from '../useOps';
import { RoomColour } from '../RoomColour';
import { formatBangkok } from '../domain';
import { safeClassCode } from '../dayLanesModel';
import { workflowEn } from '../../../i18n/workflow.en';
import { workflowTh } from '../../../i18n/workflow.th';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { adminTodayEn, adminTodayTh } from '../../../i18n/admin-today';
import './today-agenda.css';

/** 14a: teacher Today only. href is null for a meeting with no "Show to the class" button. */
export type ShowToClass = { href: (session: Row) => string | null; label: string };

/** Presents the already-loaded, role-scoped day; no additional reads. */
export function TodayAgenda({ sessions, data, locale, base = '/admin', showToClass }: { sessions: Row[]; data: OpsData; locale: 'en' | 'th'; base?: '/admin' | '/teach'; showToClass?: ShowToClass }) {
  const copy = locale === 'en' ? workflowEn : workflowTh;
  const board = locale === 'en' ? adminBoardEn : adminBoardTh;
  const times = locale === 'en' ? adminTodayEn : adminTodayTh;
  if (!sessions.length) return <p>{copy.noToday}</p>;
  return <ol className="admin-today-agenda">{sessions.map(session => {
    const room = data.rooms.find(row => row.id === session.room_id);
    const teacher = data.profiles.find(row => row.id === session.teacher_id);
    const classroom = data.classes.find(row => row.id === session.class_id);
    const calendar = <Link to={`${base}/calendar?class=${encodeURIComponent(session.class_id)}`}>{copy.openCalendar}</Link>;
    const show = showToClass?.href(session) ?? null;
    return <li key={session.id}>
      <div className="admin-today-time"><span>{times.starts} <time dateTime={session.starts_at}>{formatBangkok(session.starts_at, locale)}</time></span>
        <span>{times.ends} <time dateTime={session.ends_at}>{formatBangkok(session.ends_at, locale)}</time></span></div>
      <div className="admin-today-class"><strong>{safeClassCode(classroom) || board.unknownClass}</strong>
        <span>{teacher?.display_name || board.unassignedTeacher}</span>
        <span>{room?.name ? <RoomColour room={room} /> : board.unassignedRoom}</span></div>
      <span>{session.status === 'cancelled' ? copy.cancelled : copy.scheduled}</span>
      {show ? <div className="admin-today-actions">{calendar}
        <Link className="admin-today-show" to={show}><Presentation size={18} aria-hidden="true" />{showToClass?.label}</Link></div> : calendar}
    </li>;
  })}</ol>;
}
