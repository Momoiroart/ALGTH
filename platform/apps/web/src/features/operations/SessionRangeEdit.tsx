import { useEffect, useId, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { rangeEn, rangeTh } from '../../i18n/session-range';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { sessionEditEn, } from '../../i18n/session-edit.en';
import { sessionEditTh } from '../../i18n/session-edit.th';
import { bangkokInput } from './calendarModel';
import { bookingWarningText } from './bookingWarningText';
import { formatBangkok } from './domain';
import { isDefiniteBatchFailure, parseBatchPreview, type BatchPreview, type MixedPayChoice } from './irregularBookingModel';
import { rangeBounds, validRangeReceipt } from './sessionRangeModel';
import { invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';

type RangePlan = { id: string; before: { starts_at: string; ends_at: string; teacher: string; room: string | null; share?: boolean; group?: string | null; mode?: string | null; teacher_overlap_ok?: boolean }; preview: BatchPreview };
type RangePreview = { count: number; plans: RangePlan[]; issues: {id: string; reason: string}[]; warnings: unknown[] };
export function SessionRangeEdit({session,data,disabled,onSaved,onLocked}: {session: Row; data: OpsData; disabled: boolean; onSaved:()=>void; onLocked:(locked:boolean)=>void}) {
  const {locale}=useAuth(), ops=useOpsCopy(), query=useQueryClient(), id=useId();
  const copy=locale==='en'?rangeEn:rangeTh, bc=locale==='en'?irregularBookingEn:irregularBookingTh, ec=locale==='en'?sessionEditEn:sessionEditTh;
  const day=bangkokInput(session.starts_at).slice(0,10);
  const [from,setFrom]=useState(day),[to,setTo]=useState(day),[rows,setRows]=useState<Row[]>([]),[ids,setIds]=useState<string[]>([]);
  const [loaded,setLoaded]=useState(false),[teacher,setTeacher]=useState(session.teacher_id as string),[room,setRoom]=useState(session.room_id??''),[share,setShare]=useState(false),[mode,setMode]=useState<MixedPayChoice>('');
  const [fields,setFields]=useState({teacher:false,room:false,share:false,mode:false});
  const [busy,setBusy]=useState<'load'|'check'|'save'|null>(null),[error,setError]=useState(''),[uncertain,setUncertain]=useState(false),[ack,setAck]=useState(false);
  const [prepared,setPrepared]=useState<{args:{p_class:string;p_ids:string[];p_changes:Record<string,unknown>};raw:RangePreview;plans:RangePlan[]}|null>(null);
  const guard=useRef(false),attempt=useRef<Record<string,unknown>|null>(null),feedback=useRef<HTMLDivElement>(null),checkButton=useRef<HTMLButtonElement>(null);
  const locked=disabled||!!busy||uncertain||!!prepared;
  useEffect(()=>{onLocked(!!busy||uncertain);},[busy,uncertain,onLocked]);
  useEffect(()=>()=>onLocked(false),[onLocked]);
  useEffect(()=>{if(!busy&&(error||prepared))feedback.current?.focus();},[busy,error,prepared]);
  const reason=(e:unknown)=>{const code=(e as {code?:string})?.code;return code==='PGRST202'||code==='42883'?copy.unavailable:code==='40001'?copy.changed:copy.failed;};
  const load=async()=>{
    if(guard.current||locked)return; const bounds=rangeBounds(from,to);if(!bounds){setError(copy.invalid);return;}
    guard.current=true;setBusy('load');setError('');setLoaded(false);setRows([]);setIds([]);
    try{const db=await getSupabaseClient();const r=await db.from('sessions').select('id,class_id,starts_at,ends_at,teacher_id,room_id,status,mixed_group_id,teacher_overlap_ok,room_share_requested').eq('class_id',session.class_id).eq('status','scheduled').gte('starts_at',bounds.start).lt('starts_at',bounds.end).order('starts_at').order('id').limit(61);if(r.error)throw r.error;
      if(r.data.length>60){setError(copy.tooMany);return;}setRows(r.data);setIds(r.data.map(s=>s.id));setLoaded(true);
    }catch(e){setError(reason(e));}finally{guard.current=false;setBusy(null);}
  };
  const check=async()=>{
    if(guard.current||locked)return;
    const changes=Object.fromEntries(Object.entries({teacher,room:room||null,share,mode:mode||null}).filter(([key])=>fields[key as keyof typeof fields]));
    if(!loaded||!ids.length||!Object.keys(changes).length||(fields.teacher&&!teacher)){setError(copy.invalid);return;}
    // A ticked pay choice must say which: an empty one would leave each mixed meeting's own mode (Relief 23:33 S).
    if(fields.mode&&!mode){setError(copy.modeRequired);return;}
    guard.current=true;setBusy('check');setError('');setAck(false);attempt.current=null;
    try{const args={p_class:session.class_id as string,p_ids:ids,p_changes:changes};const r=await rpc('preview_session_range_edit',args);if(r.error)throw r.error;
      const raw=r.data as RangePreview;
      if(!raw||raw.count!==ids.length||!Array.isArray(raw.plans)||raw.plans.length!==ids.length||!Array.isArray(raw.issues)||!Array.isArray(raw.warnings)||new Set(raw.plans.map(p=>p.id)).size!==ids.length||!ids.every(i=>raw.plans.some(p=>p.id===i)))throw Error('Bad range preview');
      const plans=raw.plans.map(p=>({...p,preview:p.preview.settings?parseBatchPreview(p.preview,1):p.preview}));if (fields.mode && mode === 'separate' && plans.some(p => p.preview.settings && (p.preview.scheduling_version ?? 0) < 3)) throw Error(bc.mixedUnavailable);setPrepared({args,raw,plans});
    }catch(e){setError(reason(e));}finally{guard.current=false;setBusy(null);}
  };
  const save=async()=>{
    if(guard.current||disabled||!prepared||prepared.raw.issues.length||(prepared.raw.warnings.length&&!ack))return;
    attempt.current??={p_request:crypto.randomUUID(),...prepared.args,p_expected:prepared.raw,p_acknowledge:ack};
    guard.current=true;setBusy('save');setError('');
    try{const r=await rpc('save_session_range_edit',attempt.current);if(r.error)throw r.error;if(!validRangeReceipt(r.data,prepared.args.p_ids))throw Error('Bad receipt');
      setUncertain(false);attempt.current=null;for(const key of ['operations','class-meetings','class-register'])void query.invalidateQueries({queryKey:[key]});invalidateCalendarQueries(query);onSaved();
    }catch(e){if(isDefiniteBatchFailure(e)){setUncertain(false);attempt.current=null;setPrepared(null);setError(reason(e));}else{setUncertain(true);setError(copy.uncertain);}}
    finally{guard.current=false;setBusy(null);}
  };
  const person=(value:string)=>data.profiles.find(p=>p.id===value)?.display_name??value;
  const place=(value:string|null)=>{const r=data.rooms.find(r=>r.id===value);return r?`${r.name} · ${r.branch}`:ops.noRoom;};
  return <section className="session-edit ops-panel" aria-labelledby={`${id}-title`} aria-busy={!!busy}>
    <h3 id={`${id}-title`}>{copy.title}</h3><p><strong>{data.classes.find(c=>c.id===session.class_id)?.name}</strong></p><p>{copy.help}</p>
    <fieldset className="session-range-step" disabled={locked}><legend>{copy.selection}</legend><div className="ops-form-grid">
      <label className="ops-field">{copy.from}<input name="rangeFrom" type="date" value={from} onChange={e=>{setFrom(e.target.value);setLoaded(false);setRows([]);setIds([]);setError('');}} /></label>
      <label className="ops-field">{copy.to}<input name="rangeTo" type="date" min={from} value={to} onChange={e=>{setTo(e.target.value);setLoaded(false);setRows([]);setIds([]);setError('');}} /></label>
    </div><button type="button" onClick={()=>void load()}>{busy==='load'?copy.loading:copy.load}</button>
    {loaded&&<><p role="status">{copy.selected(ids.length)}</p>{!rows.length&&<p>{copy.empty}</p>}{!!rows.length&&<button type="button" onClick={()=>setIds(rows.map(s=>s.id))}>{copy.all}</button>}
      <ul className="session-range-list">{rows.map(s=><li key={s.id}><label className="ops-check"><input data-range-id={s.id} type="checkbox" checked={ids.includes(s.id)} onChange={e=>setIds(e.target.checked?[...ids,s.id]:ids.filter(i=>i!==s.id))}/><span>{formatBangkok(s.starts_at,locale)} – {formatBangkok(s.ends_at,locale)}<br />{person(s.teacher_id)} · {place(s.room_id)}{s.mixed_group_id&&<strong> · {copy.grouped}</strong>}</span></label></li>)}</ul></>}
    </fieldset>
    <fieldset className="session-range-step" disabled={locked||!loaded||!ids.length}><legend>{copy.changes}</legend><p>{copy.applyHelp}</p>
      <div className="session-range-options">{(['teacher','room','share','mode'] as const).map(key=><div key={key} className="session-range-option" data-on={fields[key]}><label className="ops-check"><input name={`apply-${key}`} type="checkbox" checked={fields[key]} onChange={e=>setFields({...fields,[key]:e.target.checked})}/>{({teacher:ops.teacher,room:ops.room,share:bc.shareRoom,mode:bc.mixedTitle})[key]}</label>
        {key==='teacher'?<label className="ops-field"><span className="visually-hidden">{ops.teacher}</span><select disabled={!fields.teacher} value={teacher} onChange={e=>setTeacher(e.target.value)}>{data.profiles.filter(p=>p.status==='active'&&data.user_roles.some(r=>r.user_id===p.id&&r.role==='teacher')).map(p=><option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label>:
        key==='room'?<label className="ops-field"><span className="visually-hidden">{ops.room}</span><select disabled={!fields.room} value={room} onChange={e=>setRoom(e.target.value)}><option value="">{ops.noRoom}</option>{data.rooms.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{place(r.id)}</option>)}</select></label>:
        key==='share'?<label className="ops-check"><input disabled={!fields.share} type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/>{bc.shareOn}</label>:
        <label className="ops-field"><span className="visually-hidden">{bc.mixedTitle}</span><select disabled={!fields.mode} value={mode} onChange={e=>setMode(e.target.value as MixedPayChoice)}>{Object.entries(bc.mixedOptions).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>}
      </div>)}</div><p>{bc.mixedHelp}</p>
    </fieldset>
    <div ref={feedback} tabIndex={-1} aria-live="polite">{error&&<p role="alert">{error}</p>}
      {prepared&&<><h4>{copy.count(prepared.raw.count)}</h4><p>{copy.preserved}</p><p>{copy.atomic}</p><ul>{prepared.plans.map(p=><li key={p.id}><strong>{formatBangkok(p.before.starts_at,locale)} – {formatBangkok(p.before.ends_at,locale)}</strong>
        <p>{ops.teacher}: {person(p.before.teacher)} → {person(prepared.args.p_changes.teacher as string??p.before.teacher)}<br />{ops.room}: {place(p.before.room)} → {place(Object.hasOwn(prepared.args.p_changes,'room')?prepared.args.p_changes.room as string|null:p.before.room)}</p>
        <p>{bc.shareRoom}: {p.before.share?bc.shareOn:bc.shareOff} → {(Object.hasOwn(prepared.args.p_changes,'share')?prepared.args.p_changes.share===true:(Object.hasOwn(prepared.args.p_changes,'room')&&prepared.args.p_changes.room!==p.before.room?false:p.before.share))?bc.shareOn:bc.shareOff}</p>
        <p>{bc.mixedTitle}: {p.before.teacher_overlap_ok?bc.overlapBadge:p.before.group?bc.mixedOptions[(p.before.mode??'') as MixedPayChoice]:copy.notMixed} → {p.preview.rows?.[0]?.mixed?.teacher_overlap_ok?bc.overlapBadge:p.preview.rows?.[0]?.mixed?.group_id?bc.mixedOptions[(p.preview.rows[0].mixed!.pay_mode??'') as MixedPayChoice]:copy.notMixed}</p>
        {prepared.raw.issues.filter(i=>i.id===p.id).map((i,n)=><p key={n} role="alert">{i.reason==='edit-protected'?copy.protected:i.reason==='edit-grouped'?copy.grouped:(bc.issues as Record<string,string>)[i.reason]??copy.blocked}</p>)}
        {(p.preview.rows?.[0]?.mixed?.group_id||p.preview.rows?.[0]?.mixed?.teacher_overlap_ok)&&<p>{bc.mixedSummary(p.preview.rows[0].mixed!.members!.length,p.preview.rows[0].mixed!.pay_mode==='highest'?bc.mixedHighest:bc.mixedSeparate)} {p.preview.rows[0].mixed!.members!.map(m=>data.classes.find(c=>c.id===m.class_id)?.name??'').filter(Boolean).join(', ')}</p>}
        {/* Relief 9 Oct 00:24 P3 5: a partner this edit leaves alone becomes an ordinary meeting; say which. */}
        {(()=>{const left=(p.preview.rows?.[0]?.mixed?.regroup??[]).filter(g=>g.id!==p.id&&!g.group_id).map(g=>data.classes.find(c=>c.id===(g.class_id??(data.sessions??[]).find(s=>s.id===g.id)?.class_id))?.name??'').filter(Boolean);
          return left.length>0&&<p>{copy.leftOrdinary(left.join(', '))}</p>;})()}
        {!!p.preview.warnings?.length&&<ul>{p.preview.warnings.map((w,n)=><li key={n}>{bookingWarningText(w,data,locale)}</li>)}</ul>}
      </li>)}</ul>{!!prepared.raw.warnings.length&&<label className="ops-check"><input type="checkbox" disabled={disabled||!!busy||uncertain} checked={ack} onChange={e=>setAck(e.target.checked)}/>{ec.acknowledge}</label>}</>}
    </div><div className="ops-toolbar">
      {!prepared&&<button ref={checkButton} disabled={disabled||!!busy||!loaded||!ids.length} onClick={()=>void check()}>{busy==='check'?copy.checking:copy.check}</button>}
      {prepared&&!uncertain&&<button disabled={disabled||!!busy} onClick={()=>{setPrepared(null);setError('');attempt.current=null;requestAnimationFrame(()=>checkButton.current?.focus());}}>{copy.edit}</button>}
      {prepared&&!prepared.raw.issues.length&&<button className="primary" disabled={disabled||!!busy||(!!prepared.raw.warnings.length&&!ack)} onClick={()=>void save()}>{busy==='save'?copy.saving:uncertain?copy.retry:copy.save}</button>}
    </div>
  </section>;
}
