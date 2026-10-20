import { useMemo } from 'react';
import { AlertTriangle, Clock3, UserRound } from 'lucide-react';
import type { DenseDayInput, DenseDayEntry } from '../denseDayModel';
import { RoomColour } from '../RoomColour';
import { coverWorkload, indexCoverWorkload } from './coverWorkload';
import { coverDetailEn, coverDetailTh } from './cover-detail.i18n';
import './cover-detail.css';
type Row = Record<string, any>;
export function CoverDetail({input,entry,teachers,allSessions,onSelect}: {input:DenseDayInput; entry?:DenseDayEntry | null; teachers?:Row[]; allSessions?:Row[]; onSelect:(session:Row)=>void}) {
  const text=input.locale === 'th' ? coverDetailTh : coverDetailEn;
  const index=useMemo(()=>allSessions ? indexCoverWorkload({...input,sessions:allSessions}) : undefined,[allSessions,input.classes,input.rooms,input.profiles,input.locale]);
  const session=entry?.session;
  const teacherKey=JSON.stringify(teachers?.map(teacher=>[teacher.id,teacher.status,teacher.display_name]));
  const rows=useMemo(()=>teachers && allSessions && index ? coverWorkload(input,session,teachers,index) : [],[teacherKey,index,session?.id,session?.starts_at,session?.ends_at,session?.room_id,session?.status,session?.mixed_group_id,session?.teacher_overlap_ok,input.selectedDate]);
  return <section className="school-cover-detail" aria-label={text.title}><h3><UserRound size={18} aria-hidden="true" />{text.title}</h3><p>{text.intro}</p>
    <p>{text.limits}</p><h4>{text.workload}</h4>
    {!session || !teachers || !allSessions ? <p role="status">{text.missing}</p> : !rows.length ? <p>{text.empty}</p> : <ul>{rows.map(row=><li key={row.teacher.id}>
      <div className="school-cover-teacher"><strong>{row.teacher.display_name}</strong><span>{row.busy.length ? <><AlertTriangle size={15} aria-hidden="true" />{text.busy}: {row.busy.length}</> : <><Clock3 size={15} aria-hidden="true" />{text.noOverlap}</>}</span></div>
      {row.busy.map(busy=><div className="school-cover-booking" key={busy.session.id}><RoomColour room={input.rooms.find(room=>room.id===busy.session.room_id)} /><span>{busy.classCode || busy.className} · {busy.startTime}–{busy.endTime}</span></div>)}
      {row.travel.map(link=><p key={link.id}>{text.travel}: {link.minutes} {text.minutes} · {link.entry.roomName} · {link.entry.startTime}–{link.entry.endTime}</p>)}
    </li>)}</ul>}
    <button type="button" disabled={!session} onClick={()=>session && onSelect(session)}>{text.edit}</button><p>{text.unchanged}</p>
  </section>;
}
