import { RoomColour } from './RoomColour';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CircleSlash, TriangleAlert } from 'lucide-react';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { buildDayLanes, type Conflict, type DayLane } from './dayLanesModel';
import { DayRelationList, type DayRelationContext } from './DayRelations';
import type { DenseDayEntry } from './denseDayModel';
import './day-lanes.css';
import { CalendarMixedStatus, CalendarClassStatus, calendarBranchTone } from './CalendarAppearance';

// A Same time group's header (Relief 08:35 B5): first the true number running at its time, at body size; then its span,
// how many start in it and which earlier groups the rest come from.
const sameTimeHead = (t: typeof dayLanesEn | typeof dayLanesTh, lane: DayLane) => {
  const s = lane.sameTime;
  if (!s || !s.running) return { now: t.noneRunning, more: lane.label };
  const rest = s.running - s.here;
  return { now: t.runningAt(s.atTime, s.running), more: rest ? `${lane.label} · ${t.startHere(s.here)}${t.restFrom(rest, s.earlier.join(t.and))}` : lane.label };
};

export function DayConflictFlags({ conflict, locale }: { conflict?:Conflict; locale:'en'|'th' }) {
  const t=locale==='en'?dayLanesEn:dayLanesTh;
  return <span className="day-lane-flags">{conflict?.teacher && <span className="day-conflict"><TriangleAlert size={14} aria-hidden="true"/>{t.teacherConflict}</span>}{conflict?.room && <span className="day-conflict"><TriangleAlert size={14} aria-hidden="true"/>{t.roomConflict}</span>}{conflict?.shared && <span>{t.shared}</span>}</span>;
}
export function DayLanes({ entries,day,mode,scale,locale,conflicts,onSelect,report,classes,relationContext }: {
  classes?:Map<string,Record<string,any>>;
  /** Phones: the Linked meetings panel under each card (DayRelations). */
  relationContext?:DayRelationContext;
  entries:DenseDayEntry[]; day:string; mode:'rooms'|'teachers'|'times'; scale:number; locale:'en'|'th'; conflicts:Map<string,Conflict>;
  onSelect:(session:Record<string,any>)=>void; report:(id:string)=>ReactNode;
}) {
  const id=useId(),t=locale==='en'?dayLanesEn:dayLanesTh,dc=locale==='en'?denseCalendarEn:denseCalendarTh;
  const [inspectionId,setInspectionId]=useState<string|null>(null);
  const [timeline,setTimeline]=useState(()=>typeof window==='undefined'||!window.matchMedia||window.matchMedia('(min-width:768px)').matches);
  const origin=useRef<HTMLButtonElement|null>(null),openInspection=useRef<HTMLButtonElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  const inspection=entries.find(entry=>entry.session.id===inspectionId);
  useEffect(()=>{const media=window.matchMedia?.('(min-width:768px)');if(!media)return;const update=()=>setTimeline(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  useEffect(()=>{setInspectionId(null);},[day,mode,scale,timeline]);
  useEffect(()=>{
    if(!inspectionId||inspection)return;
    setInspectionId(null);
    // The removed preview's focused button leaves focus on body. Keep keyboard users
    // in the calendar, but do not interrupt someone who already moved to a filter.
    const active=document.activeElement;
    if(!active||active===document.body||!active.isConnected)viewport.current?.focus({preventScroll:true});
  },[inspectionId,inspection?.session.id]);
  useEffect(()=>{if(inspection)openInspection.current?.focus();},[inspection?.session.id]);
  const closeInspection=()=>{setInspectionId(null);if(origin.current?.isConnected)origin.current.focus({preventScroll:true});};
  const layout=buildDayLanes(entries,day,mode,scale);
  const ticks=Array.from({ length:(layout.to-layout.from)/60+1 },(_,i)=>layout.from+i*60);
  return <>
    <p id={`${id}-help`} className="ops-muted"><span className="day-help-wide">{t.inspectionHelp}</span><span className="day-help-phone">{t.helpPhone}</span></p>
    {inspection && timeline && <section id={`${id}-inspection`} className="day-lane-inspection" aria-labelledby={`${id}-inspection-title`} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeInspection();}}}>
      <h3 id={`${id}-inspection-title`}>{t.inspect}: {inspection.classCode||dc.missingClass}</h3>
      <p>{inspection.startTime}–{inspection.endTime}{inspection.startsBeforeDay&&` · ${t.earlier}`}{inspection.endsOnLaterDay&&` · ${t.later}`}</p>
      <p>{inspection.courseName||t.otherCourse} · {dc.teacher}: {inspection.teacherName||t.unassigned} · {inspection.roomName||dc.missingRoom} · {dc.branchNames[inspection.branchKey]||inspection.branchName||dc.unassigned}</p>
      <span>{inspection.session.status==='cancelled'?t.cancelled:t.scheduled}</span>
      <CalendarMixedStatus session={inspection.session} shared={inspection.sharedRoom} locale={locale}/><CalendarClassStatus row={classes?.get(inspection.classId)} locale={locale}/>
      <DayConflictFlags conflict={conflicts.get(inspection.session.id)} locale={locale}/>{report(inspection.session.id)}
      <div className="day-lane-inspection-actions"><button type="button" ref={openInspection} onClick={()=>onSelect(inspection.session)}>{t.details}</button><button type="button" onClick={closeInspection}>{t.closeInspection}</button></div>
    </section>}
    <div className="day-lanes-viewport" ref={viewport} role="region" aria-label={mode==='rooms'?t.rooms:mode==='times'?t.times:t.teachers} aria-describedby={`${id}-help`} tabIndex={0}>
      <div className="day-lanes-canvas" style={{ width:layout.width+160 }}>
        <div className="day-lanes-axis" aria-hidden="true"><span>{dc.timezone}</span><div style={{ width:layout.width }}>{ticks.map(tick=><span key={tick} style={{ left:(tick-layout.from)*layout.pixelsPerMinute }}>{String(tick/60).padStart(2,'0')}:00</span>)}</div></div>
        {layout.lanes.map(lane=><section className="day-lane-row" key={lane.key} aria-labelledby={`${id}-${lane.key}`}>
          <h3 id={`${id}-${lane.key}`} className="day-lane-label">{mode==='times' ? (()=>{ const head=sameTimeHead(t, lane); return <span className="day-lane-label-content"><strong className="day-lane-now">{head.now}</strong><small>{head.more}</small></span>; })()
            : <span className="day-lane-label-content"><span>{lane.branch && (dc.branchNames[lane.branch] || lane.branchName || dc.unassigned)}</span>{lane.label || t.unassigned}<small>{t.sessionCount(lane.cards.length)}</small></span>}</h3>
          <div className="day-lane-track" style={{ width:layout.width }}>
            {lane.cards.map(({ entry,start,end,width,track })=><Fragment key={entry.session.id}><button type="button" className="day-lane-card" data-link-card data-calendar-block data-branch={calendarBranchTone(entry.branchKey)} data-cancelled={entry.session.status==='cancelled'} data-session-id={entry.session.id} data-compact={width<150}
              style={{ left:(start-layout.from)*layout.pixelsPerMinute,gridRow:track+1,width }}
              aria-expanded={width<150&&timeline?inspectionId===entry.session.id:undefined} aria-controls={width<150&&timeline&&inspectionId===entry.session.id?`${id}-inspection`:undefined}
              onClick={event=>{if(width<150&&timeline){origin.current=event?.currentTarget??null;setInspectionId(entry.session.id);}else{setInspectionId(null);onSelect(entry.session);}}}>
              <strong>{entry.classCode || dc.missingClass}</strong><span className="day-lane-detail">{entry.courseName || t.otherCourse}</span>
              <span className="day-lane-clock">{entry.startTime}–{entry.endTime}</span>
              {/* Same time: where this meeting sits inside the span, the side-by-side cue without a sideways scroller. */}
              {/* The span is the group's (scheduled meetings only), so a cancelled meeting never stretches it. */}
              {mode==='times' && (lane.scheduled ?? 0)>1 && (()=>{ const lf=lane.spanFrom ?? start,lt=lane.spanTo ?? end,all=Math.max(1,lt-lf);
                return <span className="day-lane-span" aria-hidden="true"><i style={{ insetInlineStart:`${(start-lf)/all*100}%`,inlineSize:`${Math.max(2,(end-start)/all*100)}%` }}/></span>; })()}
              {(entry.startsBeforeDay || entry.endsOnLaterDay) && <small>{entry.startsBeforeDay && t.earlier}{entry.startsBeforeDay && entry.endsOnLaterDay && ' · '}{entry.endsOnLaterDay && t.later}</small>}
              <span className="day-lane-detail"><RoomColour room={{ name: entry.roomName || dc.missingRoom, colour: entry.roomColour }}/></span>
              <span className="day-lane-detail">{dc.teacher}: {entry.teacherName || t.unassigned}</span>
              <span className="day-lane-sr">{dc.branchNames[entry.branchKey] || entry.branchName || dc.unassigned}</span>
              <span className="day-lane-status" data-status={entry.session.status}>{entry.session.status==='cancelled'?<><CircleSlash size={14} aria-hidden="true"/>{t.cancelled}</>:t.scheduled}</span>
              <CalendarMixedStatus session={entry.session} shared={entry.sharedRoom} locale={locale}/><CalendarClassStatus row={classes?.get(entry.classId)} locale={locale}/>
              <DayConflictFlags conflict={conflicts.get(entry.session.id)} locale={locale}/>
              {report(entry.session.id)}<span className="day-lane-detail day-lane-open">{t.details} →</span>
            </button><DayRelationList entry={entry} context={relationContext} locale={locale}/></Fragment>)}
          </div>
        </section>)}
      </div>
    </div>
  </>;
}
