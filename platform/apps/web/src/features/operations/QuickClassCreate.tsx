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
import { useOpsCopy, type OpsData, type Row } from './useOps';
import type { MeetingDraft } from './irregularBookingModel';
import { Check } from 'lucide-react';
import './class-details.css';
import { GuidedSetupPupils } from './admin-v2/GuidedSetupPupils';
import { GuidedSetupReview, type SetupReviewDetails } from './admin-v2/GuidedSetupReview';
import { guidedSetupReviewEn, guidedSetupReviewTh } from '../../i18n/guided-setup-review';
import { GuidedSetupSchedule, defaultGuidedSetupSchedule, generateSetupDates, generateSetupMeetings, calculateSetupPayEstimate } from './admin-v2/GuidedSetupSchedule';
import type { FamilyMatchSummary } from './admin-v2/useFamilyMatches';
import { useSetupDrafts } from './admin-v2/useSetupDrafts';
import { SetupDraftsCard } from './admin-v2/SetupDraftsCard';
import { setupDraftPayload, setupDraftSavedAt, type SetupDraft } from './admin-v2/setupDraftModel';
import { setupDraftsEn, setupDraftsTh } from '../../i18n/setup-drafts';

export function QuickClassCreate({ teachers, data, onCreated, preview = false }: { teachers: Row[]; data: OpsData; onCreated: (id: string, chosenDates?: boolean, plan?: MeetingDraft[]) => void; preview?: boolean }) {
  const auth = useAuth(), copy = useOpsCopy(), t = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const bookingCopy = auth.locale === 'en' ? chosenDateBookingEn : chosenDateBookingTh;
  const [chosenDates, setChosenDates] = useState(preview);
  // Preview walks one step at a time; the plan becomes bookings only in the chosen-date panel after Create.
  const [step, setStep] = useState(0), [teacherId, setTeacherId] = useState('');
  const [schedule, setSchedule] = useState(defaultGuidedSetupSchedule), [scheduleReady, setScheduleReady] = useState(false);
  const plannedMeetings = preview && chosenDates ? generateSetupMeetings(schedule, teacherId) : [];
  const plannedDates = preview && chosenDates ? generateSetupDates(schedule) : [];
  const plan: MeetingDraft[] | undefined = plannedMeetings.length ? plannedMeetings.map(m => ({ day: m.day, time: m.time, minutes: m.minutes, teacher: m.teacher, room: m.room })) : undefined;
  const stepFields = useRef<(HTMLDivElement | null)[]>([]), stepMoved = useRef(false);
  const resetGuide = () => { setStep(0); setTeacherId(''); setSchedule(defaultGuidedSetupSchedule()); };
  useEffect(() => { if (!stepMoved.current) { stepMoved.current = true; return; } stepFields.current[step]?.querySelector?.<HTMLElement>('input, select, button')?.focus(); }, [step]);
  const [review, setReview] = useState<SetupReviewDetails | null>(null);
  const reviewCopy = auth.locale === 'en' ? guidedSetupReviewEn : guidedSetupReviewTh;
  const continueCreated = (id: string) => !chosenDates ? onCreated(id) : plan ? onCreated(id, true, plan) : onCreated(id, true);
  const setupCopy = auth.locale === 'en' ? classSetupEn : classSetupTh;
  const [pupils, setPupils] = useState<SetupPupil[]>([]), [platform, setPlatform] = useState('ours'), [consent, setConsent] = useState(false);
  const [issues, setIssues] = useState<SetupPupilIssue[]>([]);
  const [familyMatch, setFamilyMatch] = useState<FamilyMatchSummary>({ open: [], joined: [], checking: false });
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
  // O35 part 3: the guided setup saves a server draft once past the first step and after each change; Create deletes it.
  const drafts = useSetupDrafts(preview), draftCopy = auth.locale === 'en' ? setupDraftsEn : setupDraftsTh;
  const [draftId, setDraftId] = useState<string | null>(null), [draftNote, setDraftNote] = useState(''), [edits, setEdits] = useState(0), [resumes, setResumes] = useState(0);
  const activeDraft = useRef<string | null>(null), panel = useRef<HTMLDetailsElement>(null), resumeFocus = useRef(false);
  activeDraft.current = draftId;
  const [resumed, setResumed] = useState(false);
  const discardDraft = () => { const id = activeDraft.current; activeDraft.current = null; setDraftId(null); setDraftNote(''); setResumed(false); if (id) void drafts.remove(id); };
  const draftState = JSON.stringify([step, !!review, chosenDates, schedule, pupils, platform, teacherId, edits]);
  useEffect(() => {
    if (!preview || !draftId || busy || uncertain || setupResult || pending.current || !form.current) return;
    const timer = setTimeout(async () => {
      if (!form.current || activeDraft.current !== draftId) return;
      const values = new FormData(form.current), field = (name: string) => String(values.get(name) ?? '').trim();
      const payload = setupDraftPayload({ name: field('name'), teacher: field('teacher'), platform, code: field('code'), branch: field('branch'), chosenDates }, schedule, pupils);
      if (!payload.name) return;
      // Review is saved as the Pupils step: family ticks are not kept, so a resumed setup gives them again there.
      const saved = await drafts.save(draftId, review ? 2 : step, payload);
      if (!mounted.current || activeDraft.current !== draftId) return;
      setDraftNote(saved.ok ? draftCopy.draftSaved(setupDraftSavedAt(saved.savedAt, auth.locale === 'en' ? 'en' : 'th')) : saved.tooMany ? draftCopy.tooMany : draftCopy.draftFailed);
    }, 800);
    return () => clearTimeout(timer);
  }, [draftId, draftState, busy, uncertain, setupResult]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (resumeFocus.current) { resumeFocus.current = false; stepFields.current[step]?.querySelector?.<HTMLElement>('input, select, button')?.focus(); } });
  const resumeDraft = (draft: SetupDraft) => {
    const fields = form.current?.elements;
    if (!fields || busy || uncertain || setupResult || pending.current) return;
    const p = draft.payload, teacher = teachers.some(row => row.id === p.teacher) ? p.teacher : '';
    for (const [name, value] of [['name', p.name], ['code', p.code], ['branch', p.branch], ['teacher', teacher]]) {
      const field = fields.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = value;
    }
    setTeacherId(teacher); setPlatform(p.platform === 'algonova' ? 'algonova' : 'ours'); setChosenDates(p.chosenDates); setSchedule(p.schedule);
    setPupils(p.pupils); setConsent(false); setIssues([]); setReview(null); setError(''); setStep(Math.min(draft.step, 2));
    setDraftId(draft.id); setDraftNote(''); setResumed(true); setResumes(n => n + 1);
    if (panel.current) panel.current.open = true;
    resumeFocus.current = true;
  };
  useEffect(() => { setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setIssues([]); setError(''); setUncertain(false); setReview(null); setStep(0); setDraftId(null); setDraftNote(''); setResumed(false); }, [actorKey]);
  useEffect(() => { if (error && !busy) failure.current?.focus(); }, [error, busy]);
  return <>{preview && <SetupDraftsCard drafts={drafts.list.filter(draft => draft.id !== draftId)} locale={auth.locale === 'en' ? 'en' : 'th'} steps={reviewCopy.steps.length}
    disabled={busy || uncertain || !!setupResult} loadFailed={drafts.loadFailed} onResume={resumeDraft} onDelete={drafts.remove} />}
  <details ref={panel} className="ops-panel" open={preview || undefined}><summary>{copy.newClass}</summary>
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
    <form ref={form} className="quick-class-form" noValidate={preview} onChange={() => { if (activeDraft.current) setEdits(n => n + 1); }} onInvalid={()=>setIssues(setupPupilIssues(pupils,platform))} onSubmit={async e => {
      e.preventDefault(); if (guard.current || !auth.profile?.org_id || (pupils.length&&recoveryId&&!setupRequest.current)) return;
      const values = new FormData(e.currentTarget);
      const requestedActor = actorKey;
      if (preview && !pending.current && !review && step < 2) {
        if (step === 0 && !String(values.get('name') ?? '').trim()) { setError(copy.nameRequired); return; }
        if (!['input', 'select'].flatMap(tag => Array.from(stepFields.current[step]?.querySelectorAll?.<HTMLInputElement>(tag) ?? [])).every(field => field.reportValidity?.() ?? true)) return;
        if (step === 1 && chosenDates && !scheduleReady) { setError(reviewCopy.scheduleNotReady); return; }
        if (!activeDraft.current) setDraftId(crypto.randomUUID());
        setError(''); setStep(step + 1); return;
      }
      if (!pending.current && !validSetupPupils(pupils, platform)) { setIssues(setupPupilIssues(pupils,platform));setError(setupCopy.pupilsInvalid); return; }
      if (!pending.current && pupils.some(row => row.parent_email.trim()) && !consent) { setError(setupCopy.consentRequired); return; }
      if (!pending.current && familyMatch.checking) { setError(setupCopy.matchChecking); return; }
      if (!pending.current && familyMatch.open.length) { setError(setupCopy.matchRequired); return; }
      if (!pending.current) {
        const name = String(values.get('name') ?? '').trim(), start = preview ? plannedDates[0] ?? '' : String(values.get('starts_on') ?? ''), end = preview ? plannedDates.at(-1) ?? '' : String(values.get('ends_on') ?? '');
        if (!name) { setError(copy.nameRequired); return; }
        if (!validClassDates(start, end)) { setError(t.invalidDates); return; }
        if (preview && !review) {
          const modeLabel = schedule.mode === 'single'
            ? (auth.locale === 'en' ? 'Single workshop' : 'เวิร์กช็อป 1 วัน')
            : schedule.mode === 'intensive'
            ? (auth.locale === 'en' ? `Intensive camp (${schedule.intensiveDays ?? 5} days, ${schedule.sessionsPerDay ?? 2} sessions/day)` : `แคมป์เข้มข้น (${schedule.intensiveDays ?? 5} วัน วันละ ${schedule.sessionsPerDay ?? 2} คาบ)`)
            : schedule.mode === 'custom'
            ? (auth.locale === 'en' ? `Custom schedule (${plannedMeetings.length} slots)` : `ตารางกำหนดเอง (${plannedMeetings.length} คาบ)`)
            : (auth.locale === 'en' ? 'Weekly routine' : 'ตารางประจำรายสัปดาห์');
          const estimatedPay = calculateSetupPayEstimate(data.pay_rates, plannedMeetings);
          setReview({ name, code: String(values.get('code') ?? '').trim(), branch: String(values.get('branch') ?? ''),
            teacher: String(teachers.find(teacher => teacher.id === values.get('teacher'))?.display_name ?? ''),
            platform: platform === 'ours' ? copy.platformOurs : copy.learnsOnAlgonova, starts: start, ends: end,
            meetings: plannedMeetings.length, time: schedule.time, minutes: schedule.minutes, room: String(data.rooms.find(room => room.id === schedule.roomId)?.name ?? ''),
            modeLabel, estimatedPay });
          setError(''); setIssues([]); return;
        }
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
              pending.current = null; setupRequest.current = null; remember(null); setUncertain(false); setReview(null);
              const detailCode=failureData?.code??failureData?.cause??code;
              setError(code === 'direct_parent_link_disabled' ? setupCopy.parentDisabled : detailCode==='adult_email_required'?setupCopy.adultEmail:detailCode==='class_conflict'?setupCopy.classCodeConflict:detailCode==='teacher_unavailable'?setupCopy.teacherConflict:setupCopy.preflightFailed);
            } else { setUncertain(true); setError(setupCopy.setupUncertain); }
            return;
          }
          setSetupResult(result.data); setUncertain(true); discardDraft();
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
          if (!result.uncertain) { pending.current = null; setReview(null); }
        } else {
          const id = pending.current.id; pending.current = null; setUncertain(false); setReview(null); discardDraft(); form.current?.reset(); resetGuide(); continueCreated(id);
        }
      } catch { if (mounted.current && actor.current === requestedActor) { setUncertain(true); setError(setupRequest.current ? setupCopy.setupUncertain : t.createUncertain); } }
      finally { guard.current = false; setBusy(false); }
    }}>
      <p className="ops-muted">{t.quickHelp}</p>
      {preview && <ol className="guided-steps" aria-label={reviewCopy.stepsLabel}>{reviewCopy.steps.map((label, index) => {
        const current = review ? 3 : step;
        return <li key={label}>{index < current && !busy && !uncertain && !setupResult
          ? <button type="button" onClick={() => { setReview(null); setStep(index); setError(''); }}><Check size={16} aria-hidden="true" />{label}</button>
          : <span aria-current={index === current ? 'step' : undefined}>{label}</span>}</li>;
      })}</ol>}
      {preview && resumed && <p className="guided-draft-note" role="status">{draftCopy.resumed}</p>}
      {/* Autosave stays quiet for screen readers; only a failed save is announced. */}
      {preview && draftNote && <p className="ops-muted guided-draft-note" role={draftNote === draftCopy.draftFailed || draftNote === draftCopy.tooMany ? 'alert' : undefined}>{draftNote}</p>}
      <fieldset disabled={busy || uncertain} hidden={preview && !!review}>
        <div ref={node => { stepFields.current[0] = node; }} hidden={preview && step !== 0}>
        <label className="ops-field">{copy.className}<input name="name" required maxLength={120} aria-describedby={`${id}-name-help`} /><small id={`${id}-name-help`}>{copy.classNameHelp}</small></label>
        <div className="ops-form-grid">
          <label className="ops-field">{copy.teacher}<select name="teacher" defaultValue="" onChange={e => setTeacherId(e.target.value)}><option value="">{browserCopy.noTeacher}</option>{teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.display_name}</option>)}</select></label>
          <label className="ops-field">{copy.classPlatform}<select name="learning_platform" value={platform} onChange={e => setPlatform(e.target.value)}><option value="algonova">{copy.learnsOnAlgonova}</option><option value="ours">{copy.platformOurs}</option></select></label>
        </div>
        <details><summary>{t.optional}</summary><div className="ops-form-grid">
          <label className="ops-field">{copy.classCode}<input name="code" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title={copy.classCodeTitle} autoComplete="off" /></label>
          <label className="ops-field">{copy.classBranch}<select name="branch"><option value="">{copy.noBranch}</option>{['Samyan', 'Pinklao', 'Ekkamai', 'Online'].map(branch => <option key={branch} value={branch}>{branch}</option>)}</select></label>
          {!preview && <><label className="ops-field">{t.starts}<input name="starts_on" type="date" /></label>
          <label className="ops-field">{t.ends}<input name="ends_on" type="date" /></label></>}
        </div>{!preview && <p className="ops-muted">{t.datesHelp}</p>}</details>
        </div>
        <div ref={node => { stepFields.current[1] = node; }} hidden={preview && step !== 1}>
        <fieldset className="chosen-date-next"><legend>{bookingCopy.setup}</legend>
          <label className="ops-check" style={{minHeight:44}}><input type="radio" name="afterCreate" checked={!chosenDates} onChange={()=>setChosenDates(false)}/>{preview ? reviewCopy.noDatesChoice : bookingCopy.details}</label>
          <label className="ops-check" style={{minHeight:44}}><input type="radio" name="afterCreate" checked={chosenDates} onChange={()=>setChosenDates(true)}/>{preview ? reviewCopy.bookChoice : bookingCopy.action}</label>
          {chosenDates && !preview && <p className="ops-muted">{bookingCopy.setupHelp}</p>}
        </fieldset>
        {preview && chosenDates && <GuidedSetupSchedule data={data} teacherId={teacherId} value={schedule} onChange={setSchedule} onReadyChange={setScheduleReady} disabled={busy || uncertain} />}
        </div>
        <div ref={node => { stepFields.current[2] = node; }} hidden={preview && step !== 2}>
        {preview ? <GuidedSetupPupils key={`${actorKey}:${resumes}`}rows={pupils} onChange={setPupils} platform={platform} disabled={busy || uncertain} onConsent={setConsent} onFamilyMatches={setFamilyMatch} issues={issues}/>
          : <SetupPupils rows={pupils} onChange={setPupils} platform={platform} disabled={busy || uncertain} onConsent={setConsent} onFamilyMatches={setFamilyMatch} issues={issues}/>}
        </div>
      </fieldset>
      {preview && review && <GuidedSetupReview details={review} pupils={pupils} joined={familyMatch.joined} chosenDates={chosenDates} disabled={busy || uncertain} onEdit={target => { setReview(null); setStep(target); }}/>}
      {error && <p ref={failure} tabIndex={-1} role="alert" className="ops-flag">{error}</p>}
      {!!issues.length && <ul>{issues.map((issue,index) => <li key={`${issue.row_id}-${index}`}>{pupils.find(row => row.row_id === issue.row_id)?.display_name ?? setupCopy.pupils}: {Object.hasOwn(setupCopy.errors,issue.code) ? setupCopy.errors[issue.code as keyof typeof setupCopy.errors] : setupCopy.errors.conflict}</li>)}</ul>}
      <div className={preview ? 'guided-step-actions' : undefined}>
      {preview && !setupResult && (review || step > 0) && <button type="button" disabled={busy || uncertain} onClick={() => { if (review) setReview(null); else setStep(step - 1); setError(''); }}>{reviewCopy.back}</button>}
      {!setupResult?.ok && <button disabled={busy || (!!pupils.length&&!!recoveryId&&!setupRequest.current)}>{busy ? t.saving : uncertain ? t.retry : preview ? review ? reviewCopy.create : step < 2 ? reviewCopy.next : reviewCopy.review : pupils.length ? setupCopy.setupSave : copy.createClass}</button>}
      </div>
      {setupResult && setupRequest.current && <SetupResults request={setupRequest.current} result={setupResult} onClear={()=>{if(setupRequest.current)setupRequest.current={...setupRequest.current,pupils:setupRequest.current.pupils.map(({temporary_password:_s,parent_password:_p,...row})=>row)};remember(null);}} onContinue={() => { const classId = setupResult.class_id; remember(null);setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setUncertain(false); form.current?.reset(); resetGuide(); continueCreated(classId); }} />}
    </form>
  </details></>;
}
