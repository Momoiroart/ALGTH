import { validTeacherSwapDate } from './teacherSwapModel';
import { parseBatchPreview,type BatchWarning } from './irregularBookingModel';

export type ScheduleSwapDraft = {
  from: string;
  weekdays: number[];
  time: string;
  minutes: string;
  teacher: string;
  room: string;
  countMode: 'keep' | 'explicit';
  count: string;
  share: boolean;
  mixed: ''|'highest'|'separate';
  reason:string;
};

/** The server generates the calendar; this only checks the admin's choices. */
export function invalidScheduleFields(draft: ScheduleSwapDraft, today: string) {
  const invalid: (keyof ScheduleSwapDraft)[] = [];
  if (!validTeacherSwapDate(draft.from, today)) invalid.push('from');
  if (!draft.weekdays.length || new Set(draft.weekdays).size !== draft.weekdays.length || draft.weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6)) invalid.push('weekdays');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) invalid.push('time');
  if (!/^\d+$/.test(draft.minutes) || Number(draft.minutes) < 15 || Number(draft.minutes) > 480) invalid.push('minutes');
  if (!draft.teacher) invalid.push('teacher');
  if ((draft.share||draft.mixed)&&!draft.room) invalid.push('room');
  if (draft.countMode === 'explicit' && (!/^[1-9]\d*$/.test(draft.count) || Number(draft.count)>500)) invalid.push('count');
  if(!draft.reason.trim()||draft.reason.trim().length>500)invalid.push('reason');
  return invalid;
}

export const scheduleSwapArgs = (classId:string,draft:ScheduleSwapDraft)=>({p_class:classId,p_from:draft.from,p_weekdays:[...draft.weekdays].sort(),p_time:draft.time,p_minutes:Number(draft.minutes),p_teacher:draft.teacher,p_room:draft.room||null,p_count:draft.countMode==='keep'?null:Number(draft.count),p_share_room:draft.share,p_mixed_pay:draft.mixed||null,p_reason:draft.reason.trim()});
export type ScheduleSwapArgs = ReturnType<typeof scheduleSwapArgs>;
export type ScheduleSwapPreview = {
 class_id:string;from:string;count:number;
 cancelled:{id:string;starts_at:string;ends_at:string;teacher_id:string;room_id:string|null}[];
 meetings:{starts_at:string;minutes:number;teacher_id:string;room_id:string|null;share_room:boolean;mixed_pay:string|null}[];
 skipped:{id:string;starts_at:string;reason:string}[];
 issues:{row?:number;id?:string;reason:string}[];warnings:BatchWarning[];
};
export function parseScheduleSwapPreview(value:unknown,args:ScheduleSwapArgs):ScheduleSwapPreview {
 const p=value as ScheduleSwapPreview;
 if(!p||p.class_id!==args.p_class||p.from!==args.p_from||!Array.isArray(p.cancelled)||!Array.isArray(p.meetings)||!Number.isSafeInteger(p.count)||p.count<0||!Array.isArray(p.skipped)||!Array.isArray(p.issues)||!Array.isArray(p.warnings)||(!p.issues.length&&p.count!==p.meetings.length))throw Error('preview');
 const ids=new Set<string>();
 for(const row of [...p.cancelled,...p.skipped]){if(!row||typeof row.id!=='string'||ids.has(row.id)||!Number.isFinite(Date.parse(row.starts_at)))throw Error('preview');ids.add(row.id);}
 if(p.cancelled.some(row=>!Number.isFinite(Date.parse(row.ends_at))||Date.parse(row.ends_at)<=Date.parse(row.starts_at)||typeof row.teacher_id!=='string')||p.skipped.some(row=>typeof row.reason!=='string'))throw Error('preview');
 if(p.meetings.some(row=>!row||!Number.isFinite(Date.parse(row.starts_at))||row.minutes!==args.p_minutes||row.teacher_id!==args.p_teacher||row.room_id!==args.p_room)||p.issues.some(i=>!i||typeof i.reason!=='string'))throw Error('preview');
 parseBatchPreview({rows:p.meetings.map(()=>({})),issues:[],warnings:p.warnings,settings:{}},p.meetings.length);
 return p;
}
export function validScheduleSwapReceipt(value:unknown,p:ScheduleSwapPreview){
 const r=value as {class_id:string;count:number;cancelled_ids:string[];session_ids:string[]};
 return !!r&&r.class_id===p.class_id&&r.count===p.count&&Array.isArray(r.cancelled_ids)&&r.cancelled_ids.length===p.cancelled.length&&new Set(r.cancelled_ids).size===r.cancelled_ids.length&&p.cancelled.every(s=>r.cancelled_ids.includes(s.id))&&Array.isArray(r.session_ids)&&r.session_ids.length===p.count&&new Set(r.session_ids).size===r.session_ids.length&&r.session_ids.every(id=>typeof id==='string'&&!!id&&!r.cancelled_ids.includes(id));
}
