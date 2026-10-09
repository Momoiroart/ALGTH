import { Fragment, useId, type ReactNode } from 'react';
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

// A Same time group's header: how many run together and when, and how many in other groups run alongside it.
const timesNote = (t: typeof dayLanesEn | typeof dayLanesTh, lane: DayLane) => {
  const n = lane.scheduled ?? 0, others = lane.elsewhere ?? 0;
  if (n <= 1) return others ? t.sameTimeOther(others) : t.alone;
  return others ? `${t.together(n, lane.atTime ?? '')} · ${t.alsoSameTimeOther(others)}` : t.together(n, lane.atTime ?? '');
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
  const layout=buildDayLanes(entries,day,mode,scale);
  const ticks=Array.from({ length:(layout.to-layout.from)/60+1 },(_,i)=>layout.from+i*60);
  return <>
    <p id={`${id}-help`} className="ops-muted"><span className="day-help-wide">{t.help}</span><span className="day-help-phone">{t.helpPhone}</span></p>
    <div className="day-lanes-viewport" role="region" aria-label={mode==='rooms'?t.rooms:mode==='times'?t.times:t.teachers} aria-describedby={`${id}-help`} tabIndex={0}>
      <div className="day-lanes-canvas" style={{ width:layout.width+160 }}>
        <div className="day-lanes-axis" aria-hidden="true"><span>{dc.timezone}</span><div style={{ width:layout.width }}>{ticks.map(tick=><span key={tick} style={{ left:(tick-layout.from)*layout.pixelsPerMinute }}>{String(tick/60).padStart(2,'0')}:00</span>)}</div></div>
        {layout.lanes.map(lane=><section className="day-lane-row" key={lane.key} aria-labelledby={`${id}-${lane.key}`}>
          <h3 id={`${id}-${lane.key}`} className="day-lane-label"><span className="day-lane-label-content"><span>{lane.branch && (dc.branchNames[lane.branch] || lane.branchName || dc.unassigned)}</span>{lane.label || t.unassigned}<small>{mode==='times' ? timesNote(t, lane) : t.sessionCount(lane.cards.length)}</small></span></h3>
          <div className="day-lane-track" style={{ width:layout.width }}>
            {lane.cards.map(({ entry,start,end,width,track })=><Fragment key={entry.session.id}><button type="button" className="day-lane-card" data-link-card data-calendar-block data-branch={calendarBranchTone(entry.branchKey)} data-cancelled={entry.session.status==='cancelled'} data-session-id={entry.session.id} data-compact={width<150}
              style={{ left:(start-layout.from)*layout.pixelsPerMinute,gridRow:track+1,width }}
              onClick={()=>onSelect(entry.session)}>
              <strong>{entry.classCode || dc.missingClass}</strong><span className="day-lane-detail">{entry.courseName || t.otherCourse}</span>
              <span className="day-lane-clock">{entry.startTime}–{entry.endTime}</span>
              {/* Same time: where this meeting sits inside the span, the side-by-side cue without a sideways scroller. */}
              {/* The span is the group's (scheduled meetings only), so a cancelled meeting never stretches it. */}
              {mode==='times' && (lane.scheduled ?? 0)>1 && (()=>{ const lf=lane.spanFrom ?? start,lt=lane.spanTo ?? end,all=Math.max(1,lt-lf);
                return <span className="day-lane-span" aria-hidden="true"><i style={{ insetInlineStart:`${(start-lf)/all*100}%`,inlineSize:`${Math.max(2,(end-start)/all*100)}%` }}/></span>; })()}
              {(entry.startsBeforeDay || entry.endsOnLaterDay) && <small>{entry.startsBeforeDay && t.earlier}{entry.startsBeforeDay && entry.endsOnLaterDay && ' · '}{entry.endsOnLaterDay && t.later}</small>}
              <span className="day-lane-detail">{entry.roomName || dc.missingRoom}</span>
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
