import { buildDenseDay, type DenseDayEntry, type DenseDayInput } from './denseDayModel';
import { reportUuid } from './meetingReportsModel';
type Row = Record<string, any>;
const minute = 60_000;
export const opaqueCode = (prefix: string, id: unknown) => reportUuid(id) ? `${prefix}-${id.toLowerCase()}` : '';
export const safeClassCode = (row?: Row) => /^[a-z]{2,12}[0-9]{2,12}$/i.test(row?.code ?? row?.class_code ?? '')
  ? String(row?.code ?? row?.class_code).toUpperCase() : opaqueCode('C',row?.id);
export function safeRoom(row?: Row) {
  const name = String(row?.name ?? '').toUpperCase().replace(/\./g,'');
  const branch = String(row?.branch ?? '').toLowerCase();
  if (/^SY[1-4]$/.test(name) && branch==='samyan') return { name,branch:'Samyan' };
  if (/^PK[1-4]$/.test(name) && branch==='pinklao') return { name,branch:'Pinklao' };
  if (/^EK[1-3]$/.test(name) && ['ekkamai','eakamai'].includes(branch)) return { name,branch:'Eakamai' };
  if (/^Z[1-9][0-9]{0,3}$/.test(name) && branch==='online') return { name,branch:'Online' };
  // Retain the lane by opaque room ID, but never echo an unapproved old label.
  const canonical = ['samyan','pinklao','eakamai','ekkamai','online'].includes(branch)
    ? branch==='ekkamai' ? 'Eakamai' : branch[0].toUpperCase()+branch.slice(1) : '';
  return { name:opaqueCode('R',row?.id),branch:canonical };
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

/** Project before building labels/search text: no person/class free-text names,
 * old labels, typed absence notes or comments enter the day-view model. */
export function buildSafeDay(input: DenseDayInput, courseForSession?: (s: Row) => string): DenseDayEntry[] {
  return buildDenseDay({ ...input,
    classes:input.classes.map(c => ({ id:c.id,name:safeClassCode(c),code:safeClassCode(c),course_name:safeCourseName(c.course_name) })),
    profiles:[...new Set(input.sessions.map(s=>s.teacher_id).filter(Boolean))].map(id => ({ id,display_name:opaqueCode('T',id) })),
    rooms:input.rooms.map(r => ({ id:r.id,...safeRoom(r) })),
    sessions:input.sessions.map(s => ({ id:s.id,class_id:s.class_id,teacher_id:s.teacher_id,room_id:s.room_id,
      starts_at:s.starts_at,ends_at:s.ends_at,status:s.status,room_shared:typeof s.room_shared==='boolean' ? s.room_shared : input.rooms.find(r=>r.id===s.room_id)?.allow_shared,
      course_name:safeCourseName(courseForSession?.(s) || s.course_name || input.classes.find(c=>c.id===s.class_id)?.course_name) })),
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
    if(a.teacherId && a.teacherId===b.teacherId) ca.teacher=cb.teacher=true;
    if(a.session.room_id && a.session.room_id===b.session.room_id) {
      if(a.session.room_shared===true && b.session.room_shared===true) ca.shared=cb.shared=true;
      else ca.room=cb.room=true;
    }
  }
  return result;
}
export type LaneCard = { entry:DenseDayEntry; start:number; end:number; width:number; track:number };
export type DayLane = { key:string; label:string; branch:string; cards:LaneCard[]; tracks:number };
export function buildDayLanes(entries:DenseDayEntry[], day:string, mode:'rooms'|'teachers', pixelsPerMinute=2) {
  const start=Date.parse(`${day}T00:00:00+07:00`);
  const groups=new Map<string,DayLane>(); let earliest=8*60,latest=21*60;
  for(const entry of entries) {
    const from=Math.max(0,(Date.parse(entry.session.starts_at)-start)/minute),to=Math.min(1440,(Date.parse(entry.session.ends_at)-start)/minute);
    if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from) continue;
    const key=mode==='rooms' ? `${entry.branchKey}/${entry.session.room_id||'unassigned'}` : entry.teacherId||'unassigned';
    const lane=groups.get(key) ?? { key,label:mode==='rooms'?entry.roomName:opaqueCode('T',entry.teacherId),branch:mode==='rooms'?entry.branchKey:'',cards:[],tracks:0 };
    lane.cards.push({ entry,start:from,end:to,width:Math.max(240,(to-from)*pixelsPerMinute),track:0 }); groups.set(key,lane);
    earliest=Math.min(earliest,Math.floor(from/60)*60); latest=Math.max(latest,Math.ceil(to/60)*60);
  }
  const lanes=[...groups.values()].sort((a,b)=>a.branch.localeCompare(b.branch)||a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
  let extent=latest;
  for(const lane of lanes) {
    const occupied:number[]=[];
    lane.cards.sort((a,b)=>a.start-b.start || a.end-b.end || a.entry.session.id.localeCompare(b.entry.session.id));
    for(const card of lane.cards) {
      // Minimum readable card width can exceed actual duration. Partition that
      // visual extent too; adjacent actual times are still NOT a conflict.
      let track=occupied.findIndex(end=>end<=card.start);
      if(track<0) track=occupied.length;
      card.track=track; occupied[track]=card.start+(card.width+8)/pixelsPerMinute;
      extent=Math.max(extent,occupied[track]);
    }
    lane.tracks=occupied.length;
  }
  return { lanes,from:earliest,to:latest,width:(extent-earliest)*pixelsPerMinute,pixelsPerMinute };
}
