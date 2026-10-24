import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CalendarMixedStatus, CalendarBookingNotice, CalendarBranchLabel, CalendarLegend, calendarDayConflictCounts, calendarDaySummaries } from './CalendarAppearance';
import { SessionCalendar } from './SessionCalendar';
import { DenseDayAgenda } from './DenseDayAgenda';
import { DayLanes } from './DayLanes';
import { WeekCalendar } from './WeekCalendar';
import { buildSafeDay, dayConflicts } from './dayLanesModel';

const sessions = [1,2,3].map(n => ({id:`s${n}`,class_id:`c${n}`,teacher_id:'t1',room_id:n===3?null:'r1',
  starts_at:'2026-10-05T10:00:00+07:00',ends_at:'2026-10-05T11:00:00+07:00',status:n===2?'cancelled':'scheduled'}));
const input = {sessions,rooms:[{id:'r1',name:'SY.1',branch:'Samyan'}],
  classes:[1,2,3].map(n=>({id:`c${n}`,code:`DEMO-${n}`,status:'active',branch:n===3?'Online':'Samyan'})),
  profiles:[{id:'t1',display_name:'Demo teacher'}],selectedDate:'2026-10-05',month:'2026-10',locale:'en' as const};

describe('calendar visual consistency without extra data',()=>{
  it.each(['en','th'] as const)('distinguishes mixed pay and sharing with visible words and icons in %s',locale=>{
    const session={...sessions[0],mixed_group_id:'group',mixed_pay_mode:'highest',room_shared:true};
    const html=renderToStaticMarkup(createElement(CalendarMixedStatus,{session,locale}));
    expect(html).toContain('data-booking="mixed"');expect(html).toContain('data-booking="shared"');
    expect(html).toContain('lucide-merge');expect(html).toContain('lucide-users');
    expect(html).toContain(locale==='en'?'Mixed': '\u0e04\u0e25\u0e32\u0e2a');
    expect(renderToStaticMarkup(createElement(CalendarBookingNotice,{session,locale}))).toContain('calendar-booking-notice');
    expect(renderToStaticMarkup(createElement(CalendarMixedStatus,{session:{...session,status:'cancelled'},locale}))).toBe('');
    expect(renderToStaticMarkup(createElement(CalendarMixedStatus,{session:sessions[0],shared:true,locale}))).toContain('data-booking="shared"');
  });
  it('names branch bands and black cancellations without relying on colour alone',()=>{
    expect(renderToStaticMarkup(createElement(CalendarBranchLabel,{tone:'samyan',locale:'en'}))).toContain('Samyan');
    expect(renderToStaticMarkup(createElement(CalendarBranchLabel,{tone:'online',locale:'th'}))).toContain('\u0e2d\u0e2d\u0e19\u0e44\u0e25\u0e19\u0e4c');
    expect(renderToStaticMarkup(createElement(CalendarBranchLabel,{tone:'other',locale:'en',otherLabel:'Other'}))).toContain('>Other</span>');
    expect(renderToStaticMarkup(createElement(CalendarBranchLabel,{tone:'samyan',locale:'en',cancelled:true}))).toContain('Cancelled');
  });
  it('counts each meeting once, including roomless Online and black cancellation, without copying labels',()=>{
    const summaries=calendarDaySummaries({...input, classes:input.classes.map(c=>({...c,name:'SYNTHETIC_PUPIL_CANARY'}))});
    expect(summaries.get('2026-10-05')).toEqual([
      {tone:'samyan',label:'Samyan',count:1,cancelled:false},
      {tone:'online',label:'Online',count:1,cancelled:false},
      {tone:'samyan',label:'Cancelled',count:1,cancelled:true},
    ]);
    expect(JSON.stringify([...summaries])).not.toContain('SYNTHETIC_PUPIL_CANARY');
    expect(calendarDaySummaries({...input,sessions:[]}).size).toBe(0);
  });
  it.each(['en','th'] as const)('labels branch counts and cancellations in the %s Month picker without extra buttons',locale=>{
    const daySummaries=calendarDaySummaries({...input,locale});
    const render=(unavailableText?:string)=>renderToStaticMarkup(createElement(SessionCalendar,{...input,locale,daySummaries,summaryOnly:true,onMonthChange:()=>{},titleForSession:()=>'',unavailableText}));
    const html=render();
    const cancelled=locale==='en'?'Cancelled':'ยกเลิกแล้ว';
    expect(html).toContain('calendar-day-summary');
    expect(html).toMatch(/<span[^>]*data-calendar-block="true"[^>]*data-cancelled="true"[^>]*><svg/);
    expect(html).toContain(`${cancelled}: 1`);
    const plain=renderToStaticMarkup(createElement(SessionCalendar,{...input,locale,summaryOnly:true,onMonthChange:()=>{},titleForSession:()=>''}));
    expect((html.match(/<button/g)??[]).length).toBe((plain.match(/<button/g)??[]).length);
    expect(render('Loading')).not.toContain('calendar-day-summary');
    expect(render('Loading')).not.toContain(`${cancelled}: 1`);
    expect(renderToStaticMarkup(createElement(CalendarLegend,{locale}))).toContain(cancelled);
  });
  it('keeps a 70-meeting day bounded to six summary categories and retains the exact total',()=>{
    const rooms=['Samyan','Pinklao','Eakamai','Online',...Array.from({length:66},(_,i)=>`Other ${i}`)].map((branch,n)=>({id:`r${n}`,name:`Room ${n}`,branch}));
    const many=Array.from({length:70},(_,n)=>({...sessions[0],id:`s${n}`,room_id:`r${n}`,status:n%7===6?'cancelled':'scheduled'}));
    const result=calendarDaySummaries({...input,rooms,sessions:many}).get(input.selectedDate)!;
    expect(result).toHaveLength(6);
    // Four branches once each, 56 Other rooms folded into one category, 10 cancelled (Relief 6 Oct 04:40 P3).
    expect(result.map(item=>[item.cancelled?'cancelled':item.tone,item.count])).toEqual([['samyan',1],['pinklao',1],['eakamai',1],['online',1],['other',56],['cancelled',10]]);
    expect(result.reduce((sum,item)=>sum+item.count,0)).toBe(70);
    expect(result.find(item=>item.cancelled)?.count).toBe(10);
    const html=renderToStaticMarkup(createElement(SessionCalendar,{...input,sessions:many,daySummaries:calendarDaySummaries({...input,rooms,sessions:many}),summaryOnly:true,onMonthChange:()=>{},titleForSession:()=>''}));
    expect((html.match(/data-calendar-block="true"/g)??[])).toHaveLength(6);
  });
  it('shows the filtered-empty message exactly once using the Week wording',()=>{
    const html=renderToStaticMarkup(createElement(DenseDayAgenda,{...input,sessions:[],scopeSessions:sessions,onSelectSession:()=>{}}));
    expect(html.split('No meetings match these filters.')).toHaveLength(2);
    expect(html).not.toContain('No classes match');
  });
  it('counts only displayed conflicting meetings, excludes cancellations and hides unknown Month counts',()=>{
    const dayConflicts=calendarDayConflictCounts({...input,sessions:[sessions[0],sessions[1]],allSessions:sessions});
    expect(dayConflicts.get(input.selectedDate)).toBe(1);
    const props={...input,sessions:[sessions[0],sessions[1]],dayConflicts,summaryOnly:true,onMonthChange:()=>{},titleForSession:()=>''};
    const html=renderToStaticMarkup(createElement(SessionCalendar,props));
    expect(html).toContain('class="calendar-day-conflicts"');
    expect(html).toContain('1 meeting with a conflict');
    expect(html).not.toContain('DEMO-3');
    expect(renderToStaticMarkup(createElement(SessionCalendar,{...props,unavailableText:'Loading'}))).not.toContain('calendar-day-conflicts');
  });
  it('keeps picker selection rings separate from coloured counts and preserves date bounds',()=>{
    const html=renderToStaticMarkup(createElement(SessionCalendar,{...input,daySummaries:calendarDaySummaries(input),summaryOnly:true,multipleDates:true,markedDays:new Set([input.selectedDate]),minDate:input.selectedDate,maxDate:input.selectedDate,onMonthChange:()=>{},titleForSession:()=>''}));
    expect(html).toContain('report-selected-mark');
    expect(html).toContain('Cancelled: 1');
    const buttons=html.match(/<button[^>]*class="calendar-date"[^>]*>/g)!;
    expect(buttons).toHaveLength(31);
    expect(buttons.filter(button=>button.includes('disabled=""'))).toHaveLength(30);
    expect(buttons.filter(button=>button.includes('aria-pressed="true"'))).toHaveLength(1);
  });
  it('separates cancelled counts in Day totals and Week strip, grid headings and selected-day heading',()=>{
    const day=renderToStaticMarkup(createElement(DenseDayAgenda,{...input,onSelectSession:()=>{}}));
    expect(day).toMatch(/class="dense-day-total"[\s\S]*?class="calendar-cancelled-count"/);
    const week=renderToStaticMarkup(createElement(WeekCalendar,{...input,filters:{},onFilters:()=>{},onDate:()=>{},onOpenDay:()=>{},onSelect:()=>{}}));
    expect(week.slice(week.indexOf('class="week-day-strip"'),week.indexOf('</nav>'))).toContain('calendar-cancelled-count');
    expect(week.slice(week.indexOf('class="week-grid-head"'),week.indexOf('class="week-grid-body"'))).toContain('calendar-cancelled-count');
    const list=week.slice(week.indexOf('class="week-day-list"'));
    expect(list.slice(0,list.indexOf('</header>'))).toContain('calendar-cancelled-count');
  });
  it('uses the same branch/cancelled block markers in Day list and lanes; cancelled meetings cause no conflicts',()=>{
    const entries=buildSafeDay(input),conflicts=dayConflicts(entries);
    expect(conflicts.get('s2')).toEqual({teacher:false,room:false,shared:false});
    const list=renderToStaticMarkup(createElement(DenseDayAgenda,{...input,onSelectSession:()=>{}}));
    const lanes=renderToStaticMarkup(createElement(DayLanes,{entries,day:input.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts,onSelect:()=>{},report:()=>null,classes:new Map(input.classes.map(c=>[c.id,c]))}));
    for(const html of [list,lanes]) {
      expect(html).toContain('data-calendar-block="true" data-branch="online"');
      // The cancelled meeting's own block carries both markers (Relief 6 Oct 04:40 P3), not just any element.
      expect(html).toMatch(/<[^>]*data-calendar-block="true"[^>]*data-cancelled="true"[^>]*>/);
      expect(html).toContain('Cancelled');
      expect(html).toContain('Class status: Active');
    }
  });
  it('keeps cancellation text at 21:1 and numeric branch summaries at least 4.5:1 in both palettes',()=>{
    const css=readFileSync(new URL('./calendar-appearance.css',import.meta.url),'utf8');
    const luminance=(hex:string)=>hex.match(/\w\w/g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
    const ratio=(a:string,b:string)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
    const token=(body:string,name:string)=>body.match(new RegExp(`--${name}:#([a-f0-9]{6})`))![1];
    expect(ratio(token(css,'calendar-cancelled-bg'),token(css,'calendar-cancelled-ink'))).toBe(21);
    for(const body of [css.match(/^\.calendar-palette \{([^}]+)/)![1],css.match(/:root\[data-theme=dark\] \.calendar-palette \{([^}]+)/)![1]]) {
      for(const tone of ['samyan','pinklao','eakamai','online','other']) {
        expect(ratio(token(body,`week-${tone}`),token(body,`week-${tone}-bg`))).toBeGreaterThanOrEqual(4.5);
        expect(ratio(token(body,`week-${tone}`),token(body,'calendar-band-ink'))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('reloads the calendar after a type change whose reply was lost (Relief 6 Oct 04:40 P3)',()=>{
    const tab=readFileSync(new URL('./CalendarTab.tsx',import.meta.url),'utf8');
    const change=tab.slice(tab.indexOf("rpc('set_session_type'"));
    expect(change.slice(0,change.indexOf('.then('))).toContain('{ showFailureMessage: false, reloadOnFailure: true }');
  });
});
