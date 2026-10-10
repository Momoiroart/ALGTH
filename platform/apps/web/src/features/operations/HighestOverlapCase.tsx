import {useEffect,useId,useRef,useState} from 'react';
import {Link} from 'react-router';
import {useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../auth/AuthProvider';
import {highestCaseEn,highestCaseTh} from '../../i18n/highest-overlap-case';
import {formatBangkok} from './domain';
import {parseHighestCase,type HighestCasePreview} from './highestOverlapCaseModel';
import {isDefiniteBatchFailure} from './irregularBookingModel';
import {invalidateCalendarQueries,rpc,type OpsData,type Row} from './useOps';

export function HighestOverlapCase({session,data,disabled,onSaved,onLocked}:{session:Row;data:OpsData;disabled:boolean;onSaved:()=>void;onLocked:(v:boolean)=>void}) {
 const {locale}=useAuth(),copy=locale==='en'?highestCaseEn:highestCaseTh,client=useQueryClient(),id=useId();
 const [preview,setPreview]=useState<HighestCasePreview|null>(null),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false);
 const [reason,setReason]=useState(''),[ack,setAck]=useState(false),[error,setError]=useState('');
 const guard=useRef(false),feedback=useRef<HTMLDivElement>(null),checkButton=useRef<HTMLButtonElement>(null);
 const attempt=useRef<Record<string,unknown>|null>(null);
 useEffect(()=>{onLocked(busy||uncertain);return()=>onLocked(false);},[busy,uncertain,onLocked]);
 useEffect(()=>{if(!busy&&(preview||error))feedback.current?.focus();},[busy,preview,error]);
 const errorText=(e:unknown)=>{const code=(e as {code?:string})?.code;return code==='40001'?copy.changed:code==='42501'?copy.denied:code==='55000'?copy.closed:['PGRST202','42883'].includes(code??'')?copy.unavailable:copy.failed;};
 async function check(){
  if(guard.current||disabled||uncertain)return;guard.current=true;setBusy(true);setError('');setAck(false);attempt.current=null;
  try{const r=await rpc('preview_highest_overlap_case',{p_id:session.id});if(r.error)throw r.error;setPreview(parseHighestCase(r.data,session.id));}
  catch(e){setPreview(null);setError(errorText(e));}finally{guard.current=false;setBusy(false);}
 }
 async function save(){
  if(guard.current||disabled||!preview)return;
  if(!reason.trim()||reason.trim().length>500||!ack){setError(copy.invalid);return;}
  attempt.current??={p_id:session.id,p_reason:reason.trim(),p_expected:preview};guard.current=true;setBusy(true);setError('');
  try{const r=await rpc('save_highest_overlap_case',attempt.current);if(r.error)throw r.error;if(r.data?.case_id!==preview.case_id)throw Error('Missing case receipt');
   setUncertain(false);attempt.current=null;for(const key of ['operations','class-meetings','class-register','pay-summary','evidence'])void client.invalidateQueries({queryKey:[key]});invalidateCalendarQueries(client);onSaved();
  }catch(e){if(isDefiniteBatchFailure(e)){setUncertain(false);setPreview(null);attempt.current=null;setError(errorText(e));}else{setUncertain(true);setError(copy.uncertain);}}
  finally{guard.current=false;setBusy(false);}
 }
 const cls=(classId:string)=>{const row=data.classes.find(c=>c.id===classId);return row?.code||row?.name||classId;};
 const person=(teacher:string)=>data.profiles.find(p=>p.id===teacher)?.display_name||teacher;
 const money=(value:number|null,payable:boolean)=>payable?new Intl.NumberFormat(locale==='en'?'en-GB':'th-TH',{style:'currency',currency:'THB'}).format(value??0):copy.noAmount;
 return <section className="ops-panel session-edit" aria-labelledby={`${id}-title`} aria-busy={busy}>
  <h3 id={`${id}-title`}>{copy.title}</h3><p>{copy.help}</p>
  <div ref={feedback} tabIndex={-1} className="session-edit-feedback" aria-live="polite">
   {error&&<p role="alert" className="ops-flag">{error}</p>}
   {preview&&<><ul>{preview.meetings.map(m=><li key={m.id}><Link to={`/admin/classes?class=${encodeURIComponent(m.class_id)}`}>{cls(m.class_id)}</Link> · {person(m.teacher_id)} · {formatBangkok(m.starts_at,locale)} – {formatBangkok(m.ends_at,locale)}</li>)}</ul>
    {preview.pending&&<p role="note">{copy.pending}</p>}
    {preview.pay_changes.length?<div className="session-edit-comparison"><table><caption>{copy.caption}</caption><thead><tr><th scope="col">{copy.caption}</th><th scope="col">{copy.before}</th><th scope="col">{copy.after}</th></tr></thead><tbody>{preview.pay_changes.map(r=><tr key={r.id}><th scope="row">{cls(preview.meetings.find(m=>m.id===r.session_id)!.class_id)} · {person(r.author_id)}</th><td>{money(r.before.amount,r.before.payable)}</td><td>{money(r.after.amount,r.after.payable)}</td></tr>)}</tbody></table></div>:<p>{copy.noReports}</p>}
   </>}
  </div>
  {preview?<><fieldset disabled={disabled||busy||uncertain}><label className="ops-field" htmlFor={`${id}-reason`}>{copy.reason}<textarea id={`${id}-reason`} name="highestCaseReason" rows={3} maxLength={500} required value={reason} aria-describedby={`${id}-help`} onChange={e=>setReason(e.target.value)}/></label><p id={`${id}-help`}>{copy.reasonHelp}</p>
    <label className="ops-check"><input name="highestCaseAck" type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/>{copy.acknowledge}</label></fieldset>
   <div className="ops-toolbar">{!uncertain&&<button type="button" disabled={disabled||busy} onClick={()=>{setPreview(null);setError('');setAck(false);attempt.current=null;requestAnimationFrame(()=>checkButton.current?.focus());}}>{copy.back}</button>}
    <button type="button" className="primary" disabled={disabled||busy||!ack||!reason.trim()} onClick={()=>void save()}>{busy?copy.saving:uncertain?copy.retry:copy.save}</button></div>
  </>:<button type="button" ref={checkButton} disabled={disabled||busy} onClick={()=>void check()}>{busy?copy.checking:copy.check}</button>}
 </section>;
}
