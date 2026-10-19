import { roomColour } from './roomColours';
import { buildDenseDay, denseBranchIdentity, type DenseDayEntry, type DenseDayInput } from './denseDayModel';
import { reportUuid } from './meetingReportsModel';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
type Row = Record<string, any>;
const minute = 60_000;
const text = (v: unknown) => typeof v==='string' ? v.trim() : '';
export const opaqueCode = (prefix: string, id: unknown) => reportUuid(id) ? `${prefix}-${id.slice(-8).toLowerCase()}` : '';
// Rule 27 prohibits child names in administrative labels. Valid stored codes,
// class/room labels and staff display names are permitted (Relief 12:07).
export const safeClassCode = (row?: Row) => text(row?.code) || text(row?.class_code) || text(row?.name) || opaqueCode('C',row?.id);
export function safeRoom(row?: Row) {
  const branch=text(row?.branch), canonical:Record<string,string>={samyan:'Samyan',pinklao:'Pinklao',ekkamai:'Ekkamai',eakamai:'Ekkamai',online:'Online'};
  return {name:text(row?.name),branch:canonical[branch.toLowerCase()] ?? branch};
}
const courses: Record<string,string> = {
  'visual programming, iecc':'Visual Programming', 'visual programming':'Visual Programming',
  'game design roblox, iecc':'Roblox', 'roblox':'Roblox', 'luau lab':'Luau',
  'python start year1-2':'Python Start', 'python pro year1-2':'Python Pro',
  'coding knight':'Coding Knight', 'digital literacy':'Digital Literacy', 'cud after school (ck, mars)':'CK / Mars',
  'mars':'Mars', 'pre-python':'Pre-Python', 'python':'Python', 'game':'Game',
  'frontend':'Frontend', 'unity':'Unity', 'hkico-group':'HKICO', 'posn com':'POSN', 'posn':'POSN',
  'swift':'Swift', 'aithaigen':'AIThaiGen', 'mobile app':'Mobile App', 'robotics':'Robotics',
};
export function safeCourseName(value: unknown) {
  const text = typeof value==='string' ? value : value && typeof value==='object' ? (value as Row).en : '';
  return typeof text==='string' ? courses[text.trim().toLowerCase()] ?? '' : '';
}
export const courseColour = (name: string) => /python|posn/i.test(name) ? 'var(--color-primary)' : /game|roblox|luau|unity/i.test(name) ? 'var(--lane-game)' : /mars|knight|visual/i.test(name) ? 'var(--lane-creative)' : 'var(--color-muted)';

/** Minimal calendar projection: administrative labels and teacher names only;
 * pupil fields, notes, attendance and comments never enter labels or search. */
export function buildSafeDay(input: DenseDayInput, courseForSession?: (s: Row) => string): DenseDayEntry[] {
  const t=input.locale==='th'?dayLanesTh:dayLanesEn;
  const branchCopy=input.locale==='th'?denseCalendarTh:denseCalendarEn;
  const rooms=new Map(input.rooms.map(r=>[r.id,r])), classes=new Map(input.classes.map(c=>[c.id,c])), profiles=new Map(input.profiles.map(p=>[p.id,p]));
  const result=buildDenseDay({ ...input,
    classes:input.classes.map(c => ({ id:c.id,name:safeClassCode(c),code:safeClassCode(c),course_name:safeCourseName(c.course_name) })),
    profiles:[...new Set(input.sessions.map(s=>s.teacher_id).filter(Boolean))].map(id => ({ id,display_name:text(profiles.get(id)?.display_name)||opaqueCode('T',id) })),
    rooms:input.rooms.map(r => ({ id:r.id,...safeRoom(r) })),
    sessions:input.sessions.map(s => ({ id:s.id,class_id:s.class_id,teacher_id:s.teacher_id,room_id:s.room_id,
      starts_at:s.starts_at,ends_at:s.ends_at,status:s.status,room_shared:typeof s.room_shared==='boolean' ? s.room_shared : rooms.get(s.room_id)?.allow_shared,
      mixed_group_id:s.mixed_group_id,mixed_pay_mode:s.mixed_pay_mode,teacher_overlap_ok:s.teacher_overlap_ok === true,
      course_name:safeCourseName(courseForSession?.(s) || s.course_name || classes.get(s.class_id)?.course_name) })),
  });
  return result.map(e=>{
    // Online classes may have no room. Only explicit administrative branch
    // metadata is a fallback; never derive a branch from a title or colour.
    const branch=denseBranchIdentity(e.branchName || safeRoom(classes.get(e.classId)).branch);
    const roomName=e.roomName || (e.session.room_id?t.roomUnavailable:t.roomUnassigned);
    return {...e,roomColour:roomColour(rooms.get(e.session.room_id)),branchKey:branch.key,branchName:branch.name,roomName,
      searchText:`${e.searchText} ${branch.name} ${branchCopy.branchNames[branch.key] ?? ''} ${roomName}`.normalize('NFKC').toLocaleLowerCase()};
  });
}
export type Conflict = { teacher:boolean; room:boolean; shared:boolean };
/** Compare actual intervals against ALL authorized day meetings before filters.
 * No claim of availability outside the data read; server booking guards decide. */
export function dayConflicts(entries: DenseDayEntry[]) {
  const result = new Map<string,Conflict>(entries.map(e=>[e.session.id,{ teacher:false,room:false,shared:false }]));
  for(let i=0;i<entries.length;i++) for(let j=i+1;j<entries.length;j++) {
    const a=entries[i],b=entries[j];
    if(a.session.status!=='scheduled'||b.session.status!=='scheduled' || Date.parse(a.session.starts_at)>=Date.parse(b.session.ends_at) || Date.parse(b.session.starts_at)>=Date.parse(a.session.ends_at)) continue;
    const ca=result.get(a.session.id)!,cb=result.get(b.session.id)!;
    if(a.teacherId && a.teacherId===b.teacherId && !a.session.teacher_overlap_ok && !b.session.teacher_overlap_ok && !(a.session.mixed_group_id && a.session.mixed_group_id===b.session.mixed_group_id)) ca.teacher=cb.teacher=true;
    if(a.session.room_id && a.session.room_id===b.session.room_id) {
      if(a.session.room_shared===true || b.session.room_shared===true) ca.shared=cb.shared=true;
      else ca.room=cb.room=true;
    }
  }
  return result;
}
// ---- Crowded day on phones (Owner, 9 Oct 05:54): how the day's meetings relate, by name -------------------------
/** The meetings each meeting is linked to, by id. Every list is sorted by start, then class code, and a partner appears
 * in one list only (a clash before a link). Cancelled meetings have empty lists and appear in nobody's. */
export type DayRelations = { room:string[]; teacher:string[]; travel:{ id:string; minutes:number }[]; mixed:string[]; approved:string[]; shared:string[]; overlap:string[] };
/** The physical branches the client can compare for travel; anything else (online, unknown) is left to the server. */
const TRAVEL_BRANCHES = new Set(['branch:samyan','branch:pinklao','branch:ekkamai']);
export function dayRelations(entries: DenseDayEntry[]) {
  const live = entries.filter(e=>e.session.status==='scheduled');
  const result = new Map<string,DayRelations>(entries.map(e=>[e.session.id,{ room:[],teacher:[],travel:[],mixed:[],approved:[],shared:[],overlap:[] }]));
  const at = (e: DenseDayEntry) => [Date.parse(e.session.starts_at),Date.parse(e.session.ends_at)] as const;
  const sameGroup = (a: DenseDayEntry, b: DenseDayEntry) => !!a.session.mixed_group_id && a.session.mixed_group_id===b.session.mixed_group_id;
  for(let i=0;i<live.length;i++) for(let j=i+1;j<live.length;j++) {
    const a=live[i],b=live[j],ra=result.get(a.session.id)!,rb=result.get(b.session.id)!;
    const [as,ae]=at(a),[bs,be]=at(b);
    const both=(key:'room'|'teacher'|'mixed'|'approved'|'shared'|'overlap')=>{ ra[key].push(b.session.id); rb[key].push(a.session.id); };
    if(sameGroup(a,b)) { both('mixed'); continue; }
    if(as<be && bs<ae) {
      // The same tests as dayConflicts, so a named partner always matches a flag on the card.
      const sameRoom=!!a.session.room_id && a.session.room_id===b.session.room_id;
      const shared=sameRoom && (a.session.room_shared===true || b.session.room_shared===true);
      const sameTeacher=!!a.teacherId && a.teacherId===b.teacherId;
      if(sameRoom && !shared) both('room');
      if(sameTeacher) both(a.session.teacher_overlap_ok || b.session.teacher_overlap_ok ? 'approved' : 'teacher');
      if(shared) both('shared');
      if(!sameRoom && !sameTeacher) both('overlap');
      continue;
    }
    // Branch travel, as the booking preview warns: one teacher, 0 to 120 minutes apart, two different physical branches.
    if(a.teacherId && a.teacherId===b.teacherId && a.branchKey!==b.branchKey && TRAVEL_BRANCHES.has(a.branchKey) && TRAVEL_BRANCHES.has(b.branchKey)) {
      const minutes=Math.round((as>=be ? as-be : bs-ae)/minute);
      if(minutes>=0 && minutes<=120) { ra.travel.push({ id:b.session.id,minutes }); rb.travel.push({ id:a.session.id,minutes }); }
    }
  }
  const byId=new Map(entries.map(e=>[e.session.id,e]));
  const start=(id:string)=>Date.parse(byId.get(id)!.session.starts_at);
  const order=(x:string,y:string)=>start(x)-start(y) || byId.get(x)!.classCode.localeCompare(byId.get(y)!.classCode) || x.localeCompare(y);
  for(const r of result.values()) {
    for(const key of ['room','teacher','mixed','approved','shared','overlap'] as const) r[key]=[...new Set(r[key])].sort(order);
    // A room clash with the same teacher is said once, under the room; a shared room with the same teacher, under the teacher.
    r.teacher=r.teacher.filter(id=>!r.room.includes(id));
    r.shared=r.shared.filter(id=>!r.teacher.includes(id));
    r.travel.sort((x,y)=>order(x.id,y.id));
  }
  return result;
}
const sameTimeClock=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(Math.round(m%60)).padStart(2,'0')}`;
const sameTimeSpans=(entries:DenseDayEntry[], day:string)=>{
  const midnight=Date.parse(`${day}T00:00:00+07:00`);
  return entries.map(e=>({ e,from:Math.max(0,(Date.parse(e.session.starts_at)-midnight)/minute),to:Math.min(1440,(Date.parse(e.session.ends_at)-midnight)/minute) })).filter(x=>x.to>x.from);
};
/**
 * The day's busiest moment over every scheduled meeting given (Relief 9 Oct 08:35 B5): the most running at once and the
 * first minute it happens. A meeting ending at 10:30 is not running at 10:30. The crowded callout reads this, never a
 * group's size, so "Crowded: 9 meetings at once at 10:30" is the real number.
 */
export function dayPeak(entries: DenseDayEntry[], day: string) {
  const live=sameTimeSpans(entries.filter(e=>e.session.status==='scheduled'),day);
  const events=live.flatMap(x=>[[x.from,1],[x.to,-1]] as const).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let now=0,peak=0,at=0;
  for(const [time,d] of events) { now+=d; if(now>peak) { peak=now; at=time; } }
  return peak ? { peak,at,atTime:sameTimeClock(at) } : undefined;
}
/**
 * Classes that run at the same time, as waves (Relief 9 Oct 07:33 B1): a group takes each later meeting that starts
 * before the group's earliest end, so every scheduled meeting of a group is running at one moment, `at` (its last
 * start). Chaining every overlap instead made a busy Saturday one group from 09:00 to 19:15. Each meeting is in exactly
 * one group.
 * The header leads with the true number running at `at`, across all groups (Relief 08:35 B5): `running`. Meetings
 * that started in earlier groups and are still on are not in this group's lane, so `here` says how many start in it
 * and `earlier` names the spans of the groups the rest come from ("with the 09:00–18:00 group" for a long meeting
 * under many short ones). Later groups start after `at`, so they never add to it.
 * A cancelled meeting joins the group whose time it contains, or else the nearest one.
 */
export type OverlapGroup = { key:string; ids:string[]; from:number; to:number; startTime:string; endTime:string; here:number; running:number; earlier:string[]; at:number; atTime:string };
export function overlapGroups(entries: DenseDayEntry[], day: string) {
  const spans=sameTimeSpans(entries,day);
  type Span=(typeof spans)[number];
  const live=spans.filter(x=>x.e.session.status==='scheduled').sort((a,b)=>a.from-b.from||a.to-b.to);
  const groups:{ items:Span[]; from:number; to:number; firstEnd:number; at:number }[]=[];
  for(const x of live) {
    const last=groups.at(-1);
    if(last && x.from<last.firstEnd) { last.items.push(x); last.to=Math.max(last.to,x.to); last.firstEnd=Math.min(last.firstEnd,x.to); last.at=x.from; }
    else groups.push({ items:[x],from:x.from,to:x.to,firstEnd:x.to,at:x.from });
  }
  const waves=[...groups];
  for(const x of spans.filter(y=>y.e.session.status!=='scheduled')) {
    const home=waves.find(g=>x.from<=g.at && g.at<x.to)
      ?? waves.reduce<(typeof waves)[number] | undefined>((best,g)=>(!best || Math.abs(g.at-x.from)<Math.abs(best.at-x.from) ? g : best),undefined);
    if(home) { home.items.push(x); home.from=Math.min(home.from,x.from); home.to=Math.max(home.to,x.to); }
    else groups.push({ items:[x],from:x.from,to:x.to,firstEnd:x.to,at:x.from });
  }
  groups.sort((a,b)=>a.from-b.from||a.to-b.to);
  const byId=new Map<string,string>(),of=new Map<Span,number>();
  groups.forEach((g,index)=>g.items.forEach(x=>of.set(x,index)));
  const result=groups.map((g,index):OverlapGroup=>{
    const key=`g${String(Math.round(g.from)).padStart(4,'0')}-${String(index).padStart(3,'0')}`;
    for(const x of g.items) byId.set(x.e.session.id,key);
    const on=live.filter(y=>y.from<=g.at && g.at<y.to);
    const elsewhere=[...new Set(on.map(y=>of.get(y)!).filter(i=>i!==index))].sort((a,b)=>a-b);
    return { key,ids:g.items.map(x=>x.e.session.id),from:g.from,to:g.to,startTime:sameTimeClock(g.from),endTime:sameTimeClock(g.to),
      here:on.length-on.filter(y=>of.get(y)!==index).length,running:on.length,
      earlier:elsewhere.map(i=>`${sameTimeClock(groups[i].from)}–${sameTimeClock(groups[i].to)}`),at:g.at,atTime:sameTimeClock(g.at) };
  });
  return { groups:result,byId };
}

export type LaneCard = { entry:DenseDayEntry; start:number; end:number; width:number; track:number };
export type DayLane = { key:string; label:string; branch:string; branchName:string; cards:LaneCard[]; tracks:number; scheduled?:number; spanFrom?:number; spanTo?:number; sameTime?:Pick<OverlapGroup,'here'|'running'|'earlier'|'atTime'> };
export function buildDayLanes(entries:DenseDayEntry[], day:string, mode:'rooms'|'teachers'|'times', pixelsPerMinute=2) {
  const times=mode==='times' ? overlapGroups(entries,day) : null;
  const start=Date.parse(`${day}T00:00:00+07:00`);
  // Full short meetings retain uniform zoom. A clipped overnight tail must not
  // magnify a whole day; its minimum hit area reserves visual space below.
  const durations=entries.filter(e=>!e.startsBeforeDay&&!e.endsOnLaterDay).map(e=>(Date.parse(e.session.ends_at)-Date.parse(e.session.starts_at))/minute).filter(n=>Number.isFinite(n)&&n>0);
  pixelsPerMinute=Math.max(pixelsPerMinute,48/Math.min(24,...durations));
  const groups=new Map<string,DayLane>(); let earliest=8*60,latest=21*60;
  for(const entry of entries) {
    const from=Math.max(0,(Date.parse(entry.session.starts_at)-start)/minute),to=Math.min(1440,(Date.parse(entry.session.ends_at)-start)/minute);
    if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from) continue;
    const key=times ? times.byId.get(entry.session.id) ?? entry.session.id : mode==='rooms' ? `${entry.branchKey}/${entry.session.room_id||'unassigned'}` : entry.teacherId||'unassigned';
    const group=times?.groups.find(g=>g.key===key);
    const lane:DayLane=groups.get(key) ?? { key,label:group ? `${group.startTime}–${group.endTime}` : mode==='rooms'?entry.roomName:entry.teacherName,branch:mode==='rooms'?entry.branchKey:'',branchName:mode==='rooms'?entry.branchName:'',cards:[],tracks:0,
      ...(group ? { scheduled:group.here,spanFrom:group.from,spanTo:group.to,sameTime:{ here:group.here,running:group.running,earlier:group.earlier,atTime:group.atTime } } : {}) };
    lane.cards.push({ entry,start:from,end:to,width:Math.max(44,(to-from)*pixelsPerMinute-4),track:0 }); groups.set(key,lane);
    earliest=Math.min(earliest,Math.floor(from/60)*60); latest=Math.max(latest,Math.ceil(to/60)*60);
  }
  // Same time: lanes in time order (their keys); rooms and teachers by branch, then name.
  const lanes=[...groups.values()].sort((a,b)=>times ? a.key.localeCompare(b.key) : a.branch.localeCompare(b.branch)||a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
  let extent=latest;
  for(const lane of lanes) {
    const occupied:number[]=[];
    lane.cards.sort((a,b)=>a.start-b.start || a.end-b.end || a.entry.session.id.localeCompare(b.entry.session.id));
    for(const card of lane.cards) {
      // Reserve the minimum hit target for clipped tails too. This is visual
      // spacing only: conflict flags and same-time counts use actual intervals.
      let track=occupied.findIndex(end=>end<=card.start);
      if(track<0) track=occupied.length;
      card.track=track; occupied[track]=Math.max(card.end,card.start+(card.width+4)/pixelsPerMinute);
      extent=Math.max(extent,occupied[track]);
    }
    lane.tracks=occupied.length;
  }
  return { lanes,from:earliest,to:latest,width:(extent-earliest)*pixelsPerMinute,pixelsPerMinute };
}
