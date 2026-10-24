import { useEffect,useId,useRef,useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { teacherSwapEn,teacherSwapTh } from '../../i18n/teacher-swap';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { bangkokToday,formatBangkok,formatMeetingSpan } from './domain';
import { bookingWarningText } from './bookingWarningText';
import { isDefiniteBatchFailure } from './irregularBookingModel';
import { invalidateCalendarQueries,rpc,type OpsData,type Row } from './useOps';
import { needsTeacherSwapAction,parseTeacherSwapPreview,validTeacherSwapDate,validTeacherSwapReceipt,type TeacherSwapArgs,type TeacherSwapPreview } from './teacherSwapModel';

export function TeacherSwapPanel({session,data,disabled,onSaved,onLocked}:{session:Row;data:OpsData;disabled:boolean;onSaved:()=>void;onLocked:(locked:boolean)=>void}){
  const {locale}=useAuth(),copy=locale==='en'?teacherSwapEn:teacherSwapTh,issuesCopy=locale==='en'?irregularBookingEn:irregularBookingTh;
  const query=useQueryClient(),id=useId(),feedback=useRef<HTMLDivElement>(null),checkButton=useRef<HTMLButtonElement>(null);
  const [from,setFrom]=useState(bangkokToday()),[teacher,setTeacher]=useState(''),[busy,setBusy]=useState<'check'|'save'|null>(null),[error,setError]=useState(''),[uncertain,setUncertain]=useState(false),[ack,setAck]=useState(false),[actionAck,setActionAck]=useState(false);
  const [prepared,setPrepared]=useState<{args:TeacherSwapArgs;preview:TeacherSwapPreview}|null>(null);
  const actionRows=prepared?.preview.skipped.filter(row=>needsTeacherSwapAction(row))??[];
  const guard=useRef(false),attempt=useRef<Record<string,unknown>|null>(null);
  useEffect(()=>{onLocked(!!busy||uncertain);},[busy,uncertain,onLocked]);
  useEffect(()=>()=>onLocked(false),[onLocked]);
  useEffect(()=>{if(!busy&&(error||prepared))feedback.current?.focus();},[busy,error,prepared]);
  const person=(who:string|null)=>data.profiles.find(p=>p.id===who)?.display_name??copy.unassigned;
  const reason=(e:unknown)=>{const code=(e as {code?:string})?.code;if((e as {message?:string})?.message==='Teacher not eligible for course')return copy.ineligible;if((e as {message?:string})?.message==='Pending teacher swap has another date')return copy.pendingDate;return code==='40001'?copy.changed:code==='PGRST202'||code==='42883'?copy.unavailable:copy.failed;};
  const check=async()=>{
    if(guard.current||disabled||uncertain)return;
    if(!validTeacherSwapDate(from,bangkokToday())||!teacher){setError(copy.invalid);return;}
    const args={p_class:session.class_id as string,p_from:from,p_teacher:teacher};guard.current=true;setBusy('check');setError('');setAck(false);setActionAck(false);setPrepared(null);
    try{const result=await rpc('preview_class_teacher_swap',args);if(result.error)throw result.error;setPrepared({args,preview:parseTeacherSwapPreview(result.data,args)});}
    catch(e){setError(reason(e));}finally{guard.current=false;setBusy(null);}
  };
  const save=async()=>{
    if(guard.current||disabled||!prepared||(actionRows.length&&!actionAck)||prepared.preview.issues.length||(prepared.preview.warnings.length&&!ack))return;
    attempt.current??={p_request:crypto.randomUUID(),...prepared.args,p_expected:prepared.preview,p_acknowledge:ack};
    guard.current=true;setBusy('save');setError('');
    try{const result=await rpc('save_class_teacher_swap',attempt.current);if(result.error)throw result.error;if(!validTeacherSwapReceipt(result.data,prepared.preview))throw Error('receipt');
      setUncertain(false);attempt.current=null;for(const key of ['operations','class-register','class-record','class-meetings'])void query.invalidateQueries({queryKey:[key]});invalidateCalendarQueries(query);onSaved();
    }catch(e){if(isDefiniteBatchFailure(e)){setUncertain(false);setPrepared(null);attempt.current=null;setError(reason(e));}else{setUncertain(true);setError(copy.uncertain);}}
    finally{guard.current=false;setBusy(null);}
  };
  const fieldLocked=disabled||!!busy||uncertain||!!prepared;
  return <section className="session-edit ops-panel" aria-labelledby={`${id}-title`} aria-busy={!!busy}>
    <h3 id={`${id}-title`}>{copy.title}</h3><p><strong>{data.classes.find(c=>c.id===session.class_id)?.name}</strong></p><p>{copy.help}</p><p>{copy.preserved}</p>
    <fieldset disabled={fieldLocked}><div className="ops-form-grid"><label className="ops-field">{copy.from}<input name="teacherSwapFrom" type="date" min={bangkokToday()} value={from} onChange={e=>setFrom(e.target.value)} style={{minHeight:44}}/></label>
      <label className="ops-field">{copy.teacher}<select name="teacherSwapTeacher" value={teacher} onChange={e=>setTeacher(e.target.value)} style={{minHeight:44}}><option value="">{copy.choose}</option>{data.profiles.filter(p=>p.id!==data.classes.find(c=>c.id===session.class_id)?.teacher_id&&p.status==='active'&&data.user_roles.some(r=>r.user_id===p.id&&r.role==='teacher')).map(p=><option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label></div></fieldset>
    <div ref={feedback} tabIndex={-1} aria-live="polite">{error&&<p role="alert">{error}</p>}
      {prepared&&<><dl><dt>{copy.current}</dt><dd>{person(prepared.preview.old_teacher)}</dd><dt>{copy.after}</dt><dd>{person(prepared.preview.new_teacher)}</dd></dl><p>{copy.atomic}</p>
        <h4>{copy.eligible(prepared.preview.count)}</h4>{!prepared.preview.count&&<p className="ops-flag">{copy.classOnly}</p>}
        <ul className="session-range-list">{prepared.preview.plans.map(plan=><li key={plan.id}><strong>{formatMeetingSpan(plan.before.starts_at,plan.before.ends_at,locale,true)}</strong><p>{person(plan.before.teacher)} → {person(prepared.preview.new_teacher)}</p></li>)}</ul>
        {prepared.preview.skipped.length>actionRows.length&&<><h4>{copy.skipped(prepared.preview.skipped.length-actionRows.length)}</h4><ul>{prepared.preview.skipped.filter(row=>!needsTeacherSwapAction(row)).map(row=><li key={row.id}>{formatBangkok(row.starts_at,locale)} · {copy.reasons[row.reason]??copy.reasons.protected}</li>)}</ul></>}
        {!!actionRows.length&&<section><h4>{copy.needsAction(actionRows.length)}</h4><p>{copy.actionHelp}</p><ul>{actionRows.map(row=><li key={row.id}>{formatBangkok(row.starts_at,locale)} ? {copy.reasons[row.reason]??copy.reasons.protected}</li>)}</ul><a style={{minHeight:44,display:'inline-flex',alignItems:'center'}} href={`/admin/classes?class=${encodeURIComponent(session.class_id)}`} target="_blank" rel="noopener noreferrer">{copy.openMeetings}</a><label className="ops-check" style={{minHeight:44}}><input name="teacherSwapActionAck" type="checkbox" disabled={disabled||!!busy||uncertain} checked={actionAck} onChange={e=>setActionAck(e.target.checked)}/>{copy.actionAck}</label></section>}
        {!!prepared.preview.issues.length&&<div role="alert"><h4>{copy.blocked}</h4><ul>{prepared.preview.issues.map((issue,i)=><li key={i}>{prepared.preview.plans.find(p=>p.id===issue.id) && <strong>{formatBangkok(prepared.preview.plans.find(p=>p.id===issue.id)!.before.starts_at,locale)}: </strong>}{copy.reasons[issue.reason]??(issuesCopy.issues as Record<string,string>)[issue.reason]??copy.blocked}</li>)}</ul></div>}
        {!!prepared.preview.warnings.length&&<><h4>{copy.warnings}</h4><ul>{prepared.preview.warnings.map((warning,i)=><li key={i}>{bookingWarningText(warning,data,locale)}</li>)}</ul><label className="ops-check" style={{minHeight:44}}><input type="checkbox" disabled={disabled||!!busy||uncertain} checked={ack} onChange={e=>setAck(e.target.checked)}/>{copy.acknowledge}</label></>}
      </>}
    </div><div className="ops-toolbar">{!prepared&&<button ref={checkButton} type="button" style={{minHeight:44}} disabled={disabled||!!busy||!teacher} onClick={()=>void check()}>{busy==='check'?copy.checking:copy.check}</button>}
      {prepared&&!uncertain&&<button type="button" style={{minHeight:44}} disabled={disabled||!!busy} onClick={()=>{setPrepared(null);setError('');attempt.current=null;requestAnimationFrame(()=>checkButton.current?.focus());}}>{copy.edit}</button>}
      {prepared&&!prepared.preview.issues.length&&<button type="button" className="primary" style={{minHeight:44}} disabled={disabled||!!busy||(!!actionRows.length&&!actionAck)||(!!prepared.preview.warnings.length&&!ack)} onClick={()=>void save()}>{busy==='save'?copy.saving:uncertain?copy.retry:copy.save}</button>}
    </div>
  </section>;
}
