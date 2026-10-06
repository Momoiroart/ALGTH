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
  const branch=text(row?.branch), canonical:Record<string,string>={samyan:'Samyan',pinklao:'Pinklao',ekkamai:'Eakamai',eakamai:'Eakamai',online:'Online'};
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
      mixed_group_id:s.mixed_group_id,mixed_pay_mode:s.mixed_pay_mode,
      course_name:safeCourseName(courseForSession?.(s) || s.course_name || classes.get(s.class_id)?.course_name) })),
  });
  return result.map(e=>{
    // Online classes may have no room. Only explicit administrative branch
    // metadata is a fallback; never derive a branch from a title or colour.
    const branch=denseBranchIdentity(e.branchName || safeRoom(classes.get(e.classId)).branch);
    const roomName=e.roomName || (e.session.room_id?t.roomUnavailable:t.roomUnassigned);
    return {...e,branchKey:branch.key,branchName:branch.name,roomName,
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
    if(a.teacherId && a.teacherId===b.teacherId && !(a.session.mixed_group_id && a.session.mixed_group_id===b.session.mixed_group_id)) ca.teacher=cb.teacher=true;
    if(a.session.room_id && a.session.room_id===b.session.room_id) {
      if(a.session.room_shared===true || b.session.room_shared===true) ca.shared=cb.shared=true;
      else ca.room=cb.room=true;
    }
  }
  return result;
}
export type LaneCard = { entry:DenseDayEntry; start:number; end:number; width:number; track:number };
export type DayLane = { key:string; label:string; branch:string; branchName:string; cards:LaneCard[]; tracks:number };
export function buildDayLanes(entries:DenseDayEntry[], day:string, mode:'rooms'|'teachers', pixelsPerMinute=2) {
  const start=Date.parse(`${day}T00:00:00+07:00`);
  // Keep a 44px hit area without extending a card past its actual interval.
  // Very short meetings zoom the entire time axis consistently, not one card.
  const durations=entries.map(e=>Math.min(1440,(Date.parse(e.session.ends_at)-start)/minute)-Math.max(0,(Date.parse(e.session.starts_at)-start)/minute)).filter(n=>Number.isFinite(n)&&n>0);
  pixelsPerMinute=Math.max(pixelsPerMinute,48/Math.min(24,...durations));
  const groups=new Map<string,DayLane>(); let earliest=8*60,latest=21*60;
  for(const entry of entries) {
    const from=Math.max(0,(Date.parse(entry.session.starts_at)-start)/minute),to=Math.min(1440,(Date.parse(entry.session.ends_at)-start)/minute);
    if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from) continue;
    const key=mode==='rooms' ? `${entry.branchKey}/${entry.session.room_id||'unassigned'}` : entry.teacherId||'unassigned';
    const lane=groups.get(key) ?? { key,label:mode==='rooms'?entry.roomName:entry.teacherName,branch:mode==='rooms'?entry.branchKey:'',branchName:mode==='rooms'?entry.branchName:'',cards:[],tracks:0 };
    lane.cards.push({ entry,start:from,end:to,width:Math.max(44,(to-from)*pixelsPerMinute-4),track:0 }); groups.set(key,lane);
    earliest=Math.min(earliest,Math.floor(from/60)*60); latest=Math.max(latest,Math.ceil(to/60)*60);
  }
  const lanes=[...groups.values()].sort((a,b)=>a.branch.localeCompare(b.branch)||a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
  let extent=latest;
  for(const lane of lanes) {
    const occupied:number[]=[];
    lane.cards.sort((a,b)=>a.start-b.start || a.end-b.end || a.entry.session.id.localeCompare(b.entry.session.id));
    for(const card of lane.cards) {
      // Only actual half-open time intervals allocate another row. Card widths
      // and the 4px visual gap never turn adjacent meetings into overlaps.
      let track=occupied.findIndex(end=>end<=card.start);
      if(track<0) track=occupied.length;
      card.track=track; occupied[track]=card.end;
      extent=Math.max(extent,occupied[track]);
    }
    lane.tracks=occupied.length;
  }
  return { lanes,from:earliest,to:latest,width:(extent-earliest)*pixelsPerMinute,pixelsPerMinute };
}
