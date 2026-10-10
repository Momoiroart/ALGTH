export interface HighestCaseMeeting { id:string;class_id:string;teacher_id:string;room_id:string;starts_at:string;ends_at:string }
export interface HighestCasePay { id:string;session_id:string;author_id:string;before:{amount:number|null;payable:boolean};after:{amount:number;payable:boolean} }
export interface HighestCasePreview { anchor:string;case_id:string;scheduling_version:3;meetings:HighestCaseMeeting[];pay_changes:HighestCasePay[];pending:boolean }
const text=(v:unknown):v is string=>typeof v==='string'&&!!v;
const amount=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function parseHighestCase(value:unknown,anchor:string):HighestCasePreview {
 const p=value as HighestCasePreview;
 if(!p||p.scheduling_version!==3||p.anchor!==anchor||!text(p.case_id)||typeof p.pending!=='boolean'
  ||!Array.isArray(p.meetings)||p.meetings.length<2||new Set(p.meetings.map(m=>m?.id)).size!==p.meetings.length
  ||!p.meetings.some(m=>m?.id===anchor)||p.meetings.some(m=>!m||![m.id,m.class_id,m.teacher_id,m.room_id].every(text)
   ||!Number.isFinite(Date.parse(m.starts_at))||!Number.isFinite(Date.parse(m.ends_at))||Date.parse(m.ends_at)<=Date.parse(m.starts_at))
  ||!Array.isArray(p.pay_changes)||new Set(p.pay_changes.map(r=>r?.id)).size!==p.pay_changes.length
  ||p.pay_changes.some(r=>!r||!text(r.id)||!text(r.author_id)||!p.meetings.some(m=>m.id===r.session_id)
   ||!r.before||!(r.before.amount===null||amount(r.before.amount))||typeof r.before.payable!=='boolean'
   ||!r.after||!amount(r.after.amount)||typeof r.after.payable!=='boolean')) throw Error('Invalid highest-pay case');
 return p;
}
