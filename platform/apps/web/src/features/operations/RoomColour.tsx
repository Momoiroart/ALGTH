import { roomColour, colourInk } from './roomColours';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { denseBranchIdentity } from './denseDayModel';
import './room-colours.css';
type Room = { id?: string; name?: string; branch?: string; colour?: string; active?: boolean };
export function RoomColour({ room }: { room?: Room }) {
  if (!room?.name) return null;
  const backgroundColor = roomColour(room);
  return <span className="room-colour-badge" style={{ backgroundColor, color: colourInk(backgroundColor) }}>{room.name}</span>;
}
export function RoomColourLegend({ rooms, locale }: { rooms: Room[]; locale: 'en'|'th' }) {
  const copy = locale === 'en' ? denseCalendarEn : denseCalendarTh;
  return <details className="room-colour-legend"><summary>{locale === 'en' ? 'Room colours' : 'สีประจำห้องเรียน'}</summary>
    <ul>{rooms.filter(r => r.active !== false).map(r => <li key={r.id ?? r.name}><RoomColour room={r}/><span>{copy.branchNames[denseBranchIdentity(r.branch ?? '').key] ?? r.branch}</span></li>)}</ul>
  </details>;
}
