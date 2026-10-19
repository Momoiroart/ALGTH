import './chosen-date-booking.css';
import { chosenDateBookingEn, chosenDateBookingTh } from '../../i18n/chosen-date-booking';
import { SetupPupils, SetupResults } from './SetupPupils';
import { classSetupEn } from '../../i18n/class-setup.en';
import { classSetupTh } from '../../i18n/class-setup.th';
import { makeSetupRequest, validSetupPupils, setupPupilIssues, isSetupResult, type SetupPupil, type SetupRequest, type SetupResult, type SetupPupilIssue } from './classSetup';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { classBrowserEn } from '../../i18n/class-browser.en';
import { classBrowserTh } from '../../i18n/class-browser.th';
import { createClassOnce, validClassDates, type QuickClassPayload } from './classDetails';
import { useOpsCopy, type Row } from './useOps';
import './class-details.css';

export function QuickClassCreate({ teachers, onCreated }: { teachers: Row[]; onCreated: (id: string, chosenDates?: boolean) => void }) {
  const auth = useAuth(), copy = useOpsCopy(), t = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const bookingCopy = auth.locale === 'en' ? chosenDateBookingEn : chosenDateBookingTh;
  const [chosenDates, setChosenDates] = useState(false);
  const continueCreated = (id: string) => chosenDates ? onCreated(id, true) : onCreated(id);
  const setupCopy = auth.locale === 'en' ? classSetupEn : classSetupTh;
  const [pupils, setPupils] = useState<SetupPupil[]>([]), [platform, setPlatform] = useState('ours'), [consent, setConsent] = useState(false);
  const [issues, setIssues] = useState<SetupPupilIssue[]>([]);
  const [setupResult, setSetupResult] = useState<SetupResult | null>(null);
  const setupRequest = useRef<SetupRequest | null>(null);
  const actorKey = `${auth.profile?.org_id ?? ''}:${auth.session?.user.id ?? ''}`, actor = useRef(actorKey), mounted = useRef(true);
  actor.current = actorKey;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const browserCopy = auth.locale === 'en' ? classBrowserEn : classBrowserTh;
  const [busy, setBusy] = useState(false), [uncertain, setUncertain] = useState(false), [error, setError] = useState('');
  const pending = useRef<QuickClassPayload | null>(null), guard = useRef(false), form = useRef<HTMLFormElement>(null);
  const failure = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const recoveryKey = `class-setup-recovery:${actorKey}`;
  const [recoveryId,setRecoveryId] = useState<string|null>(null), [releasedClass,setReleasedClass] = useState<string|null>(null);
  const [recoveryHistory,setRecoveryHistory] = useState<string[]>([]);
  useEffect(()=>{try{setRecoveryId(localStorage.getItem(recoveryKey));}catch{/* unavailable storage does not expose credentials */}},[recoveryKey]);
  useEffect(()=>{try{const ids=JSON.parse(localStorage.getItem(`${recoveryKey}:history`)??'[]');setRecoveryHistory(Array.isArray(ids)?ids.filter(v=>typeof v==='string'&&/^[\da-f-]{36}$/i.test(v)).slice(-10):[]);}catch{setRecoveryHistory([]);}},[recoveryKey]);
  const rememberRelease=(requestId:string)=>{const ids=[...recoveryHistory.filter(v=>v!==requestId),requestId].slice(-10);setRecoveryHistory(ids);try{localStorage.setItem(`${recoveryKey}:history`,JSON.stringify(ids));}catch{/* identifiers only */}};
  const remember=(requestId:string|null)=>{setRecoveryId(requestId);try{if(requestId)localStorage.setItem(recoveryKey,requestId);else localStorage.removeItem(recoveryKey);}catch{/* no secrets persisted */}};
  useEffect(()=>{
    if(!uncertain&&!busy)return;
    const unload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    const leave=(event:MouseEvent)=>{const anchor=(event.target as Element)?.closest?.('a');if(anchor&&anchor.getAttribute('target')!=='_blank'){event.preventDefault();event.stopPropagation();setError(setupCopy.leaveWarning);}};
    window.addEventListener('beforeunload',unload);document.addEventListener('click',leave,true);
    return()=>{window.removeEventListener('beforeunload',unload);document.removeEventListener('click',leave,true);};
  },[uncertain,busy,setupCopy]);
  useEffect(() => { setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setIssues([]); setError(''); setUncertain(false); }, [actorKey]);
  useEffect(() => { if (error && !busy) failure.current?.focus(); }, [error, busy]);
  return <details className="ops-panel"><summary>{copy.newClass}</summary>
    {recoveryId&&!setupRequest.current&&<section className="ops-panel"><h3>{setupCopy.recovery}</h3><p>{setupCopy.recoveryHelp}</p><p>{setupCopy.requestId}: <code>{recoveryId}</code></p><button type="button" disabled={busy} style={{minHeight:44}} onClick={async()=>{
      if(guard.current)return;const requestedActor=actorKey;guard.current=true;setBusy(true);setError('');
      try{const client=await getSupabaseClient();const response=await client.functions.invoke('setup-class',{body:{mode:'release',request_id:recoveryId}});
        if(!mounted.current||actor.current!==requestedActor)return;
        let output=response.data;if(response.error?.context instanceof Response){try{output=await response.error.context.json();}catch{/* fixed error below */}}
        if(response.error||output?.ok!==true){setError(output?.error==='setup_busy'?setupCopy.releaseBusy:setupCopy.releaseFailed);return;}
        rememberRelease(recoveryId);remember(null);setReleasedClass(typeof output.class_id==='string'?output.class_id:null);setError(setupCopy.released);
      }catch{if(mounted.current&&actor.current===requestedActor)setError(setupCopy.releaseFailed);}finally{guard.current=false;if(mounted.current&&actor.current===requestedActor)setBusy(false);}
    }}>{setupCopy.release}</button></section>}
    {!recoveryId&&!setupRequest.current&&!!recoveryHistory.length&&<details><summary>{setupCopy.recovery}</summary><p>{setupCopy.recheckHelp}</p>{recoveryHistory.map(requestId=><button key={requestId} type="button" style={{minHeight:44}} onClick={()=>remember(requestId)}>{setupCopy.recheck}: {requestId}</button>)}</details>}
    {releasedClass&&<a style={{display:'inline-flex',alignItems:'center',minHeight:44}} href={`/admin/classes?class=${encodeURIComponent(releasedClass)}`}>{setupCopy.continuePartial}</a>}
    <form ref={form} className="quick-class-form" onInvalid={()=>setIssues(setupPupilIssues(pupils,platform))} onSubmit={async e => {
      e.preventDefault(); if (guard.current || !auth.profile?.org_id || (pupils.length&&recoveryId&&!setupRequest.current)) return;
      const values = new FormData(e.currentTarget);
      const requestedActor = actorKey;
      if (!pending.current && !validSetupPupils(pupils, platform)) { setIssues(setupPupilIssues(pupils,platform));setError(setupCopy.pupilsInvalid); return; }
      if (!pending.current && pupils.some(row => row.parent_email.trim()) && !consent) { setError(setupCopy.consentRequired); return; }
      if (!pending.current) {
        const name = String(values.get('name') ?? '').trim(), start = String(values.get('starts_on') ?? ''), end = String(values.get('ends_on') ?? '');
        if (!name) { setError(copy.nameRequired); return; }
        if (!validClassDates(start, end)) { setError(t.invalidDates); return; }
        pending.current = { id: crypto.randomUUID(), org_id: auth.profile.org_id, name, teacher_id: String(values.get('teacher') ?? '') || null,
          code: String(values.get('code') ?? '').trim().toLowerCase() || null, branch: String(values.get('branch') ?? ''),
          learning_platform: platform, starts_on: start || null, ends_on: end || null };
      }
      if (pupils.length && !setupRequest.current) setupRequest.current = makeSetupRequest(pending.current, pupils, consent);
      if(setupRequest.current)remember(setupRequest.current.request_id);
      guard.current = true; setBusy(true); setError(''); setIssues([]);
      try {
        if (setupRequest.current) {
          const client = await getSupabaseClient();
          const result = await client.functions.invoke('setup-class', { body: setupRequest.current });
          if (!mounted.current || actor.current !== requestedActor) return;
          if (result.error || !isSetupResult(result.data, setupRequest.current)) {
            let failureData = result.data;
            let code = failureData?.error;
            if (!code && result.error && 'context' in result.error && result.error.context instanceof Response) {
              try { failureData = await result.error.context.json(); code = failureData?.error; } catch { /* show a safe, fixed message */ }
            }
            if (['direct_parent_link_disabled','setup_validation_failed','invalid_request','adult_email_required','parent_consent_required','server_configuration'].includes(code)) {
              if (code === 'setup_validation_failed' && Array.isArray(failureData?.rows)) setIssues(failureData.rows.filter((row: any) => row && typeof row.row_id === 'string' && typeof row.code === 'string'));
              pending.current = null; setupRequest.current = null; remember(null); setUncertain(false);
              const detailCode=failureData?.code??failureData?.cause??code;
              setError(code === 'direct_parent_link_disabled' ? setupCopy.parentDisabled : detailCode==='adult_email_required'?setupCopy.adultEmail:detailCode==='class_conflict'?setupCopy.classCodeConflict:detailCode==='teacher_unavailable'?setupCopy.teacherConflict:setupCopy.preflightFailed);
            } else { setUncertain(true); setError(setupCopy.setupUncertain); }
            return;
          }
          setSetupResult(result.data); setUncertain(true);
          if(result.data.ok)remember(null);
          if (!result.data.ok) setError(setupCopy.setupRetry);
          return;
        }
        const result = await createClassOnce(await getSupabaseClient(), pending.current);
        if (!mounted.current || actor.current !== requestedActor) return;
        if (result.error) {
          setUncertain(result.uncertain);
          const code = (result.error as { code?: string }).code;
          setError(result.uncertain ? t.createUncertain : code === '23505' ? t.codeTaken : code === '23502' && !pending.current.teacher_id ? t.nullablePending : t.createFailed);
          if (!result.uncertain) pending.current = null;
        } else {
          const id = pending.current.id; pending.current = null; setUncertain(false); form.current?.reset(); continueCreated(id);
        }
      } catch { if (mounted.current && actor.current === requestedActor) { setUncertain(true); setError(setupRequest.current ? setupCopy.setupUncertain : t.createUncertain); } }
      finally { guard.current = false; setBusy(false); }
    }}>
      <p className="ops-muted">{t.quickHelp}</p>
      <fieldset disabled={busy || uncertain}>
        <label className="ops-field">{copy.className}<input name="name" required maxLength={120} aria-describedby={`${id}-name-help`} /><small id={`${id}-name-help`}>{copy.classNameHelp}</small></label>
        <div className="ops-form-grid">
          <label className="ops-field">{copy.teacher}<select name="teacher" defaultValue=""><option value="">{browserCopy.noTeacher}</option>{teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.display_name}</option>)}</select></label>
          <label className="ops-field">{copy.classPlatform}<select name="learning_platform" value={platform} onChange={e => setPlatform(e.target.value)}><option value="algonova">{copy.learnsOnAlgonova}</option><option value="ours">{copy.platformOurs}</option></select></label>
        </div>
        <details><summary>{t.optional}</summary><div className="ops-form-grid">
          <label className="ops-field">{copy.classCode}<input name="code" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title={copy.classCodeTitle} autoComplete="off" /></label>
          <label className="ops-field">{copy.classBranch}<select name="branch"><option value="">{copy.noBranch}</option>{['Samyan', 'Pinklao', 'Ekkamai', 'Online'].map(branch => <option key={branch} value={branch}>{branch}</option>)}</select></label>
          <label className="ops-field">{t.starts}<input name="starts_on" type="date" /></label>
          <label className="ops-field">{t.ends}<input name="ends_on" type="date" /></label>
        </div><p className="ops-muted">{t.datesHelp}</p></details>
        <fieldset className="chosen-date-next"><legend>{bookingCopy.setup}</legend>
          <label className="ops-check" style={{minHeight:44}}><input type="radio" name="afterCreate" checked={!chosenDates} onChange={()=>setChosenDates(false)}/>{bookingCopy.details}</label>
          <label className="ops-check" style={{minHeight:44}}><input type="radio" name="afterCreate" checked={chosenDates} onChange={()=>setChosenDates(true)}/>{bookingCopy.action}</label>
          {chosenDates && <p className="ops-muted">{bookingCopy.setupHelp}</p>}
        </fieldset>
        <SetupPupils rows={pupils} onChange={setPupils} platform={platform} disabled={busy || uncertain} consent={consent} onConsent={setConsent} issues={issues}/>
      </fieldset>
      {error && <p ref={failure} tabIndex={-1} role="alert" className="ops-flag">{error}</p>}
      {!!issues.length && <ul>{issues.map((issue,index) => <li key={`${issue.row_id}-${index}`}>{pupils.find(row => row.row_id === issue.row_id)?.display_name ?? setupCopy.pupils}: {Object.hasOwn(setupCopy.errors,issue.code) ? setupCopy.errors[issue.code as keyof typeof setupCopy.errors] : setupCopy.errors.conflict}</li>)}</ul>}
      {!setupResult?.ok && <button disabled={busy || (!!pupils.length&&!!recoveryId&&!setupRequest.current)}>{busy ? t.saving : uncertain ? t.retry : pupils.length ? setupCopy.setupSave : copy.createClass}</button>}
      {setupResult && setupRequest.current && <SetupResults request={setupRequest.current} result={setupResult} onClear={()=>{if(setupRequest.current)setupRequest.current={...setupRequest.current,pupils:setupRequest.current.pupils.map(({temporary_password:_s,parent_password:_p,...row})=>row)};remember(null);}} onContinue={() => { const classId = setupResult.class_id; remember(null);setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setUncertain(false); form.current?.reset(); continueCreated(classId); }} />}
    </form>
  </details>;
}
