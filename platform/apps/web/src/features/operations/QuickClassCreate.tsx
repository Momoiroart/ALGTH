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
  const browserCopy = auth.locale === 'en' ? classBrowserEn : classBrowserTh;
  const [busy, setBusy] = useState(false), [uncertain, setUncertain] = useState(false), [error, setError] = useState('');
  const pending = useRef<QuickClassPayload | null>(null), guard = useRef(false), form = useRef<HTMLFormElement>(null);
  const failure = useRef<HTMLParagraphElement>(null);
  const id = useId();
  useEffect(() => { if (error && !busy) failure.current?.focus(); }, [error, busy]);
  return <details className="ops-panel"><summary>{copy.newClass}</summary>
    <form ref={form} className="quick-class-form" onSubmit={async e => {
      e.preventDefault(); if (guard.current || !auth.profile?.org_id) return;
      const values = new FormData(e.currentTarget);
      if (!pending.current) {
        const name = String(values.get('name') ?? '').trim(), start = String(values.get('starts_on') ?? ''), end = String(values.get('ends_on') ?? '');
        if (!name) { setError(copy.nameRequired); return; }
        if (!validClassDates(start, end)) { setError(t.invalidDates); return; }
        pending.current = { id: crypto.randomUUID(), org_id: auth.profile.org_id, name, teacher_id: String(values.get('teacher') ?? '') || null,
          code: String(values.get('code') ?? '').trim().toLowerCase() || null, branch: String(values.get('branch') ?? ''),
          learning_platform: String(values.get('learning_platform') ?? 'algonova'), starts_on: start || null, ends_on: end || null };
      }
      guard.current = true; setBusy(true); setError('');
      try {
        const result = await createClassOnce(await getSupabaseClient(), pending.current);
        if (result.error) {
          setUncertain(result.uncertain);
          const code = (result.error as { code?: string }).code;
          setError(result.uncertain ? t.createUncertain : code === '23505' ? t.codeTaken : code === '23502' && !pending.current.teacher_id ? t.nullablePending : t.createFailed);
          if (!result.uncertain) pending.current = null;
        } else {
          const id = pending.current.id; pending.current = null; setUncertain(false); form.current?.reset(); onCreated(id);
        }
      } catch { setUncertain(true); setError(t.createUncertain); }
      finally { guard.current = false; setBusy(false); }
    }}>
      <p className="ops-muted">{t.quickHelp}</p>
      <fieldset disabled={busy || uncertain}>
        <label className="ops-field">{copy.className}<input name="name" required maxLength={120} aria-describedby={`${id}-name-help`} /><small id={`${id}-name-help`}>{copy.classNameHelp}</small></label>
        <details><summary>{t.optional}</summary><div className="ops-form-grid">
          <label className="ops-field">{copy.teacher}<select name="teacher" defaultValue=""><option value="">{browserCopy.noTeacher}</option>{teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.display_name}</option>)}</select></label>
          <label className="ops-field">{copy.classCode}<input name="code" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title={copy.classCodeTitle} autoComplete="off" /></label>
          <label className="ops-field">{copy.classBranch}<select name="branch"><option value="">{copy.noBranch}</option>{['Samyan', 'Pinklao', 'Ekkamai', 'Online'].map(branch => <option key={branch} value={branch}>{branch}</option>)}</select></label>
          <label className="ops-field">{copy.classPlatform}<select name="learning_platform" defaultValue="algonova"><option value="algonova">{copy.learnsOnAlgonova}</option><option value="ours">{copy.platformOurs}</option></select></label>
          <label className="ops-field">{t.starts}<input name="starts_on" type="date" /></label>
          <label className="ops-field">{t.ends}<input name="ends_on" type="date" /></label>
        </div><p className="ops-muted">{t.datesHelp}</p></details>
      </fieldset>
      {error && <p ref={failure} tabIndex={-1} role="alert" className="ops-flag">{error}</p>}
      <button disabled={busy}>{busy ? t.saving : uncertain ? t.retry : copy.createClass}</button>
    </form>
  </details>;
}
