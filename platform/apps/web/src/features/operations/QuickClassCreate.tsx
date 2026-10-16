import { SetupPupils, SetupResults } from './SetupPupils';
import { classSetupEn } from '../../i18n/class-setup.en';
import { classSetupTh } from '../../i18n/class-setup.th';
import { makeSetupRequest, validSetupPupils, isSetupResult, type SetupPupil, type SetupRequest, type SetupResult } from './classSetup';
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

export function QuickClassCreate({ teachers, onCreated }: { teachers: Row[]; onCreated: (id: string) => void }) {
  const auth = useAuth(), copy = useOpsCopy(), t = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const setupCopy = auth.locale === 'en' ? classSetupEn : classSetupTh;
  const [pupils, setPupils] = useState<SetupPupil[]>([]), [platform, setPlatform] = useState('ours'), [consent, setConsent] = useState(false);
  const [issues, setIssues] = useState<{ row_id: string; code: string }[]>([]);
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
  useEffect(() => { setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setIssues([]); setError(''); setUncertain(false); }, [actorKey]);
  useEffect(() => { if (error && !busy) failure.current?.focus(); }, [error, busy]);
  return <details className="ops-panel"><summary>{copy.newClass}</summary>
    <form ref={form} className="quick-class-form" onSubmit={async e => {
      e.preventDefault(); if (guard.current || !auth.profile?.org_id) return;
      const values = new FormData(e.currentTarget);
      const requestedActor = actorKey;
      if (!pending.current && !validSetupPupils(pupils, platform)) { setError(setupCopy.pupilsInvalid); return; }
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
            if (code === 'direct_parent_link_disabled' || code === 'setup_validation_failed') {
              if (code === 'setup_validation_failed' && Array.isArray(failureData?.rows)) setIssues(failureData.rows.filter((row: any) => row && typeof row.row_id === 'string' && typeof row.code === 'string'));
              pending.current = null; setupRequest.current = null; setUncertain(false); setError(code === 'direct_parent_link_disabled' ? setupCopy.parentDisabled : setupCopy.preflightFailed);
            } else { setUncertain(true); setError(setupCopy.setupUncertain); }
            return;
          }
          setSetupResult(result.data); setUncertain(true);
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
          const id = pending.current.id; pending.current = null; setUncertain(false); form.current?.reset(); onCreated(id);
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
        <SetupPupils rows={pupils} onChange={setPupils} platform={platform} disabled={busy || uncertain} consent={consent} onConsent={setConsent} />
      </fieldset>
      {error && <p ref={failure} tabIndex={-1} role="alert" className="ops-flag">{error}</p>}
      {!!issues.length && <ul>{issues.map((issue,index) => <li key={`${issue.row_id}-${index}`}>{pupils.find(row => row.row_id === issue.row_id)?.display_name ?? setupCopy.pupils}: {Object.hasOwn(setupCopy.errors,issue.code) ? setupCopy.errors[issue.code as keyof typeof setupCopy.errors] : setupCopy.errors.conflict}</li>)}</ul>}
      {!setupResult?.ok && <button disabled={busy}>{busy ? t.saving : uncertain ? t.retry : pupils.length ? setupCopy.setupSave : copy.createClass}</button>}
      {setupResult && setupRequest.current && <SetupResults request={setupRequest.current} result={setupResult} onContinue={() => { const classId = setupResult.class_id; setupRequest.current = null; pending.current = null; setSetupResult(null); setPupils([]); setConsent(false); setUncertain(false); form.current?.reset(); onCreated(classId); }} />}
    </form>
  </details>;
}
