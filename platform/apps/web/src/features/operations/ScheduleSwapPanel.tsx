import './chosen-date-booking.css';
import { chosenDateBookingEn, chosenDateBookingTh } from '../../i18n/chosen-date-booking';
import { chosenDateBookingUrl } from './chosenDateBooking';
import {useEffect,useId,useRef,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../auth/AuthProvider';
import {scheduleSwapEn,scheduleSwapTh} from '../../i18n/schedule-swap';
import {irregularBookingEn} from '../../i18n/irregular-booking.en';
import {irregularBookingTh} from '../../i18n/irregular-booking.th';
import {bangkokToday,formatBangkok,formatMeetingSpan} from './domain';
import {bookingWarningText} from './bookingWarningText';
import {isDefiniteBatchFailure} from './irregularBookingModel';
import {invalidateCalendarQueries,rpc,useOpsCopy,type OpsData,type Row} from './useOps';
import {invalidScheduleFields,scheduleSwapArgs,parseScheduleSwapPreview,validScheduleSwapReceipt,type ScheduleSwapDraft,type ScheduleSwapPreview,type ScheduleSwapArgs,type SchedulePayMetadata} from './scheduleSwapModel';

export function ScheduleSwapPanel({session,data,disabled,onSaved,onLocked}:{session:Row;data:OpsData;disabled:boolean;onSaved:()=>void;onLocked:(locked:boolean)=>void}) {
 const {locale}=useAuth(),copy=locale==='en'?scheduleSwapEn:scheduleSwapTh,booking=locale==='en'?irregularBookingEn:irregularBookingTh;
 const ops=useOpsCopy(), chosenCopy=locale==='en'?chosenDateBookingEn:chosenDateBookingTh;
 const id=useId(),query=useQueryClient(),feedback=useRef<HTMLDivElement>(null),guard=useRef(false),attempt=useRef<Record<string,unknown>|null>(null);
 const [draft,setDraft]=useState<ScheduleSwapDraft>({from:bangkokToday(),weekdays:[],time:'',minutes:'90',teacher:String(session.teacher_id??''),room:String(session.room_id??''),countMode:'keep',count:'',share:false,mixed:'',reason:''});
 const [busy,setBusy]=useState<'check'|'save'|null>(null),[error,setError]=useState(''),[invalid,setInvalid]=useState<(keyof ScheduleSwapDraft)[]>([]),[uncertain,setUncertain]=useState(false),[ack,setAck]=useState(false);
 const [prepared,setPrepared]=useState<{args:ScheduleSwapArgs;preview:ScheduleSwapPreview}|null>(null);
 useEffect(()=>{onLocked(!!busy||uncertain);},[busy,uncertain,onLocked]);
 useEffect(()=>()=>onLocked(false),[onLocked]);
 useEffect(()=>{if(!busy&&(error||prepared))feedback.current?.focus();},[busy,error,prepared]);
 const update=<K extends keyof ScheduleSwapDraft>(key:K,value:ScheduleSwapDraft[K])=>setDraft(d=>({...d,[key]:value}));
 const person=(who:string)=>data.profiles.find(p=>p.id===who)?.display_name??copy.choose;
 const roomName=(room:string|null)=>data.rooms.find(r=>r.id===room)?.name??copy.none;
 const failure=(e:unknown)=>{const code=(e as {code?:string})?.code;return code==='40001'?copy.changed:['PGRST202','42883'].includes(code??'')?copy.unavailable:copy.failed;};
 const check=async()=>{
  if(guard.current||disabled||uncertain)return;
  const fields=invalidScheduleFields(draft,bangkokToday());setInvalid(fields);
  if(fields.length){setError(copy.invalid);return;}
  guard.current=true;setBusy('check');setError('');setAck(false);setPrepared(null);
  const args=scheduleSwapArgs(String(session.class_id),draft);
  try{const result=await rpc('preview_class_schedule_swap',args);if(result.error)throw result.error;setPrepared({args,preview:parseScheduleSwapPreview(result.data,args)});}
  catch(e){setError(failure(e));}finally{guard.current=false;setBusy(null);}
 };
 const save=async()=>{
  if(guard.current||disabled||!prepared||prepared.preview.issues.length||!prepared.preview.count||!ack)return;
  attempt.current??={p_request:crypto.randomUUID(),...prepared.args,p_expected:prepared.preview,p_acknowledge:ack};
  guard.current=true;setBusy('save');setError('');
  try{const result=await rpc('save_class_schedule_swap',attempt.current);if(result.error)throw result.error;if(!validScheduleSwapReceipt(result.data,prepared.preview))throw Error('receipt');
   attempt.current=null;setUncertain(false);for(const key of ['operations','class-register','class-record','class-meetings'])void query.invalidateQueries({queryKey:[key]});invalidateCalendarQueries(query);onSaved();
  }catch(e){if(isDefiniteBatchFailure(e)){attempt.current=null;setUncertain(false);setPrepared(null);setError(failure(e));}else{setUncertain(true);setError(copy.uncertain);}}
  finally{guard.current=false;setBusy(null);}
 };
 const target={minHeight:44},locked=disabled||!!busy||uncertain||!!prepared;
 const fieldProps=(field:keyof ScheduleSwapDraft)=>({id:`${id}-${field}`,'aria-invalid':invalid.includes(field),'aria-describedby':invalid.includes(field)?`${id}-error`:undefined});
 const labels:Partial<Record<keyof ScheduleSwapDraft,string>>={from:copy.from,weekdays:copy.days,time:copy.time,minutes:copy.minutes,teacher:copy.teacher,room:copy.room,count:copy.count,reason:copy.reason};
 const payDetails=(row:SchedulePayMetadata)=><dl><dt>{copy.meetingKind}</dt><dd>{(ops.kinds as Record<string,string>)[row.kind]??row.kind}</dd><dt>{copy.payKind}</dt><dd>{(ops.payKinds as Record<string,string>)[row.pay_kind]??row.pay_kind}</dd><dt>{copy.levels}</dt><dd>{row.course_levels.length?row.course_levels.join(', '):copy.noLevels}</dd><dt>{copy.round}</dt><dd>{row.round_number??copy.noRound}</dd>{row.base_pay&&<><dt>{copy.basePay}</dt><dd>{new Intl.NumberFormat(locale==='en'?'en-GB':'th-TH',{style:'currency',currency:'THB'}).format(row.base_pay.amount)}{!row.base_pay.eligible&&<p>{copy.payUnavailable}</p>}</dd></>}</dl>;
 const issueText=(reason:string)=>copy.reasons[reason]??(booking.issues as Record<string,string>)[reason]??copy.blocked;
 return <section className="session-edit ops-panel" aria-labelledby={`${id}-title`} aria-busy={!!busy}>
  <h3 id={`${id}-title`}>{copy.title}</h3><p>{copy.help}</p><p>{copy.preserved}</p>
  {!locked && <div><a className="chosen-date-link" href={chosenDateBookingUrl(String(session.class_id))}>{chosenCopy.action}</a><p className="ops-muted">{chosenCopy.adds}</p></div>}
  <div ref={feedback} tabIndex={-1} aria-live="polite">{error&&<div role="alert" id={`${id}-error`}><p>{error}</p>{!!invalid.length&&<ul>{invalid.map(field=><li key={field}><a href={`#${id}-${field}`}>{labels[field]}</a></li>)}</ul>}</div>}</div>
  <fieldset disabled={locked}>
   <div className="ops-form-grid"><label className="ops-field">{copy.from}<input {...fieldProps('from')} name="swapFrom" type="date" min={bangkokToday()} value={draft.from} onChange={e=>update('from',e.target.value)} style={target}/></label>
    <label className="ops-field">{copy.time}<input {...fieldProps('time')} name="swapTime" type="time" value={draft.time} onChange={e=>update('time',e.target.value)} style={target}/></label>
    <label className="ops-field">{copy.minutes}<input {...fieldProps('minutes')} name="swapMinutes" type="number" min={15} max={480} value={draft.minutes} onChange={e=>update('minutes',e.target.value)} style={target}/></label></div>
   <fieldset {...fieldProps('weekdays')}><legend>{copy.days}</legend><div className="ops-toolbar">{copy.weekdays.map((day,index)=><label key={day} style={{...target,display:'inline-flex',alignItems:'center',gap:8,padding:8}}><input type="checkbox" name={`swapDay${index}`} checked={draft.weekdays.includes(index)} onChange={e=>update('weekdays',e.target.checked?[...draft.weekdays,index]:draft.weekdays.filter(d=>d!==index))}/>{day}</label>)}</div></fieldset>
   <div className="ops-form-grid"><label className="ops-field">{copy.teacher}<select {...fieldProps('teacher')} name="swapTeacher" value={draft.teacher} onChange={e=>update('teacher',e.target.value)} style={target}><option value="">{copy.choose}</option>{data.profiles.filter(p=>p.status==='active'&&data.user_roles.some(r=>r.user_id===p.id&&r.role==='teacher')).map(p=><option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label>
    <label className="ops-field">{copy.room}<select {...fieldProps('room')} name="swapRoom" value={draft.room} onChange={e=>update('room',e.target.value)} style={target}><option value="">{copy.none}</option>{data.rooms.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}</select></label></div>
   <label className="ops-check" style={target}><input type="checkbox" name="swapShare" checked={draft.share} onChange={e=>update('share',e.target.checked)}/>{booking.shareRoom}</label>
   <label className="ops-field">{booking.mixedTitle}<select name="swapMixed" value={draft.mixed} onChange={e=>update('mixed',e.target.value as ScheduleSwapDraft['mixed'])} style={target}><option value="">{booking.mixedOptions['']}</option><option value="highest">{booking.mixedOptions.highest}</option><option value="separate">{booking.mixedOptions.separate}</option></select></label>
   <fieldset><legend>{copy.countMode}</legend>{(['keep','explicit'] as const).map(mode=><label key={mode} className="ops-check" style={target}><input type="radio" name="swapCountMode" checked={draft.countMode===mode} onChange={()=>update('countMode',mode)}/>{copy[mode]}</label>)}{draft.countMode==='explicit'&&<label className="ops-field">{copy.count}<input {...fieldProps('count')} name="swapCount" type="number" min={1} max={500} value={draft.count} onChange={e=>update('count',e.target.value)} style={target}/></label>}</fieldset>
   <label className="ops-field">{copy.reason}<textarea {...fieldProps('reason')} name="swapReason" value={draft.reason} maxLength={500} aria-describedby={`${id}-reason-help`} onChange={e=>update('reason',e.target.value)} style={target}/><small id={`${id}-reason-help`}>{copy.reasonHelp}</small></label>
  </fieldset>
  {prepared&&<section aria-live="polite"><h4>{copy.payInputs}</h4><p>{prepared.preview.metadata_source==='preserved'?copy.payPreserved:copy.payDefault}</p><p>{copy.payNote}</p><p>{copy.basePayHelp}</p><h4>{copy.old(prepared.preview.cancelled.length)}</h4>{!prepared.preview.cancelled.length&&<p>{copy.noOld}</p>}<ul>{prepared.preview.cancelled.map(row=><li key={row.id}>{formatMeetingSpan(row.starts_at,row.ends_at,locale,true)} · {person(row.teacher_id)} · {roomName(row.room_id)}{payDetails(row)}</li>)}</ul>
   <h4>{copy.proposed(prepared.preview.meetings.length)}</h4>{!prepared.preview.meetings.length&&<p>{copy.noNew}</p>}<ol>{prepared.preview.meetings.map((row,i)=><li key={i}>{formatMeetingSpan(row.starts_at,new Date(Date.parse(row.starts_at)+row.minutes*60000).toISOString(),locale,true)} · {person(row.teacher_id)} · {roomName(row.room_id)}{payDetails(row)}</li>)}</ol>
   {!!prepared.preview.skipped.length&&<><h4>{copy.skipped(prepared.preview.skipped.length)}</h4><ul>{prepared.preview.skipped.map(row=><li key={row.id}>{formatBangkok(row.starts_at,locale)} · {issueText(row.reason)}</li>)}</ul></>}
   {!!prepared.preview.issues.length&&<div role="alert"><h4>{copy.blocked}</h4><ul>{prepared.preview.issues.map((issue,i)=><li key={i}>{issue.row&&prepared.preview.meetings[issue.row-1]?`${formatBangkok(prepared.preview.meetings[issue.row-1].starts_at,locale)}: `:''}{issueText(issue.reason)}</li>)}</ul></div>}
   {!!prepared.preview.warnings.length&&<><h4>{copy.warnings}</h4><ul>{prepared.preview.warnings.map((w,i)=><li key={i}>{bookingWarningText(w,data,locale)}</li>)}</ul></>}
   {!prepared.preview.issues.length&&!!prepared.preview.count&&<label className="ops-check" style={target}><input type="checkbox" name="swapAck" disabled={disabled||!!busy||uncertain} checked={ack} onChange={e=>setAck(e.target.checked)}/>{copy.acknowledge}</label>}
  </section>}
  <div className="ops-toolbar">{!prepared&&<button type="button" style={target} disabled={disabled||!!busy} onClick={()=>void check()}>{busy==='check'?copy.checking:copy.check}</button>}
   {prepared&&!uncertain&&<button type="button" style={target} disabled={disabled||!!busy} onClick={()=>{setPrepared(null);attempt.current=null;setError('');setAck(false);}}>{copy.edit}</button>}
   {prepared&&!prepared.preview.issues.length&&!!prepared.preview.count&&<button type="button" className="primary" style={target} disabled={disabled||!!busy||!ack} onClick={()=>void save()}>{busy==='save'?copy.saving:uncertain?copy.retry:copy.save}</button>}
  </div>
 </section>;
}
