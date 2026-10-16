import { parseBatchPreview, type BatchPreview, type BatchWarning } from './irregularBookingModel';
export type TeacherSwapArgs = { p_class:string;p_from:string;p_teacher:string };
export function needsTeacherSwapAction(row:{starts_at:string;reason:string},now=Date.now()) {
  return Date.parse(row.starts_at)>now&&['locked','protected','group-protected'].includes(row.reason);
}
export type TeacherSwapPreview = { class_id:string;from:string;old_teacher:string|null;new_teacher:string;count:number;
  plans:{id:string;before:{starts_at:string;ends_at:string;teacher:string;room:string|null};preview:BatchPreview | {issues:{reason:string}[];warnings:BatchWarning[]}}[];
  skipped:{id:string;starts_at:string;reason:string}[];issues:{id:string;reason:string}[];warnings:BatchWarning[] };
export function validTeacherSwapDate(from:string,today:string) { return /^\d{4}-\d{2}-\d{2}$/.test(from) && Number.isFinite(Date.parse(from)) && new Date(from).toISOString().slice(0,10)===from && from>=today; }
export function parseTeacherSwapPreview(value:unknown,args:TeacherSwapArgs):TeacherSwapPreview {
  const p=value as TeacherSwapPreview;
  if(!p||p.class_id!==args.p_class||p.from!==args.p_from||p.new_teacher!==args.p_teacher||!(p.old_teacher===null||typeof p.old_teacher==='string')||!Array.isArray(p.plans)||p.count!==p.plans.length||!Array.isArray(p.skipped)||!Array.isArray(p.issues)||!Array.isArray(p.warnings))throw Error('preview');
  const ids=new Set<string>();
  for(const plan of p.plans){
    if(!plan||typeof plan.id!=='string'||ids.has(plan.id)||!plan.before||!Number.isFinite(Date.parse(plan.before.starts_at))||!Number.isFinite(Date.parse(plan.before.ends_at))||typeof plan.before.teacher!=='string')throw Error('preview');
    ids.add(plan.id);
    if ('settings' in plan.preview) parseBatchPreview(plan.preview,1);
    else if(!Array.isArray(plan.preview?.issues)||!plan.preview.issues.length||plan.preview.issues.some(i=>typeof i?.reason!=='string')||!p.issues.some(i=>i.id===plan.id)) throw Error('preview');
  }
  for(const row of p.skipped){if(!row||typeof row.id!=='string'||ids.has(row.id)||!Number.isFinite(Date.parse(row.starts_at))||typeof row.reason!=='string')throw Error('preview');ids.add(row.id);}
  if(p.issues.some(row=>!row||typeof row.reason!=='string'))throw Error('preview');
  // Warnings retain the single-meeting row index even when the class has many meetings.
  parseBatchPreview({rows:[{}],issues:[],settings:{},warnings:p.warnings},1);
  return p;
}
export function validTeacherSwapReceipt(value:unknown,preview:TeacherSwapPreview){
  const r=value as {class_id?:unknown;session_ids?:unknown;count?:unknown};
  return !!r&&r.class_id===preview.class_id&&r.count===preview.count&&Array.isArray(r.session_ids)&&r.session_ids.length===preview.plans.length&&new Set(r.session_ids).size===r.session_ids.length&&preview.plans.every(plan=>(r.session_ids as unknown[]).includes(plan.id));
}
