import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { coursePayEn } from '../../i18n/course-pay.en';
import { coursePayTh } from '../../i18n/course-pay.th';
import { operationalCoursesEn } from '../../i18n/operational-courses.en';
import { operationalCoursesTh } from '../../i18n/operational-courses.th';
import { coursePayArgs, coursePayDraft, confirmedCourseRate, validCoursePayDraft, validRateDay, COURSE_PAY_KEYS, type CoursePayDraft } from './coursePayDefaults';
import { bangkokDay } from './calendarModel';
import { rpc, useOpsCopy, type Row } from './useOps';
import type { OperationalCourse } from './operationalCourses';

export const useCoursePayCopy = () => useAuth().locale === 'en' ? coursePayEn : coursePayTh;
export function CoursePayLabel({ draft }: { draft: CoursePayDraft }) {
  const copy = useCoursePayCopy(), ops = useOpsCopy();
  return <>{draft.kind ? `${ops.payKinds[draft.kind]}${draft.kind === 'regular' ? ` · ${draft.levels.map(key => copy.keyNames[key as keyof typeof copy.keyNames] ?? key).join(' / ')}` : ''}` : copy.unmapped}</>;
}
export function CourseRateSummary({ draft, rates, day }: { draft: CoursePayDraft; rates: Row[]; day: string }) {
  const { locale } = useAuth(), copy = useCoursePayCopy();
  const rate = confirmedCourseRate(draft, rates, day);
  return <span className="course-rate-summary" role="status"><small><CoursePayLabel draft={draft} /></small>
    {rate ? <><strong>{copy.per(new Intl.NumberFormat(locale, { style: 'currency', currency: 'THB', currencyDisplay: 'narrowSymbol' }).format(Number(rate.amount)), rate.per_minutes)}</strong><small>{copy.effective}: {rate.valid_from}</small></>
      : draft.kind && <span>{validRateDay(day) ? copy.pending : copy.chooseDate}</span>}</span>;
}
export function CoursePayEditor({ course, rates, onClose, onSaved, onReload, onConflict }: {
  course: OperationalCourse; rates: Row[]; onClose: () => void; onSaved: (course: OperationalCourse) => void;
  onReload: () => Promise<OperationalCourse>; onConflict: () => void;
}) {
  const { locale } = useAuth(), copy = useCoursePayCopy(), ops = useOpsCopy(), common = locale === 'en' ? operationalCoursesEn : operationalCoursesTh;
  const [draft, setDraft] = useState(() => coursePayDraft(course)), [day, setDay] = useState(() => bangkokDay(Date.now()));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [conflict, setConflict] = useState(false), [name, setName] = useState(course.name);
  const guard = useRef(false), dialog = useRef<HTMLDialogElement>(null), first = useRef<HTMLSelectElement>(null), errorRef = useRef<HTMLParagraphElement>(null);
  const reloadRef = useRef<HTMLButtonElement>(null), reloaded = useRef(false);
  const id = useId();
  useEffect(() => { dialog.current?.showModal(); first.current?.focus(); }, []);
  useEffect(() => {
    if (busy) return;
    if (reloaded.current) { reloaded.current = false; first.current?.focus(); }
    else if (error) (conflict ? reloadRef.current : errorRef.current)?.focus();
  }, [error, busy, conflict]);
  return <dialog ref={dialog} className="course-editor" aria-labelledby={`${id}-title`} onCancel={e => { if (guard.current) e.preventDefault(); }} onClose={onClose}>
    <header><h2 id={`${id}-title`}>{copy.title}</h2><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{common.close}</button></header>
    <p><strong>{name}</strong></p><p>{copy.help}</p>
    <form noValidate onSubmit={async e => {
      e.preventDefault(); if (guard.current || conflict) return; setError('');
      if (!validCoursePayDraft(draft)) { setError(copy.invalid); return; }
      guard.current = true; setBusy(true);
      try {
        const result = await rpc('set_operational_course_pay', coursePayArgs(draft));
        if (result.error) throw result.error;
        if (!result.data?.id) throw new Error('No receipt');
        onSaved(result.data as OperationalCourse);
      } catch (reason) {
        const code = (reason as { code?: string })?.code;
        if (code === '40001') { setConflict(true); onConflict(); }
        setError(code === '40001' ? common.changed : code === '22023' ? copy.invalid : code === '42501' ? common.denied : common.failed);
      }
      finally { guard.current = false; setBusy(false); }
    }}>
      <fieldset disabled={busy} className="ops-workspace">
        <label className="ops-field">{copy.kind}<select ref={first} value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value as CoursePayDraft['kind'] })}>
          <option value="">{copy.unmapped}</option>{Object.entries(ops.payKinds).map(([value, name]) => <option value={value} key={value}>{name}</option>)}
        </select></label>
        {draft.kind === 'regular' && <fieldset className="course-teachers"><legend>{copy.levels}</legend><p>{copy.levelHelp}</p>
          {COURSE_PAY_KEYS.map(key => <label key={key} className="ops-check"><input type="checkbox" checked={draft.levels.includes(key)} onChange={e => setDraft({ ...draft, levels: e.target.checked ? [...draft.levels, key] : draft.levels.filter(k => k !== key) })} /><span>{copy.keyNames[key as keyof typeof copy.keyNames]}</span></label>)}
        </fieldset>}
        <label className="ops-field">{copy.date}<input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        <p><strong>{copy.base}: </strong><CourseRateSummary draft={draft} rates={rates} day={day} /></p>
        {!confirmedCourseRate(draft, rates, day) && <p>{!draft.kind ? copy.unmappedHelp : !validCoursePayDraft(draft) ? copy.invalid : !validRateDay(day) ? copy.chooseDate : copy.noRate}</p>}
        {draft.kind === 'IL' && <p>{copy.il}</p>}{draft.kind === 'CUD' && <p>{copy.cud}</p>}
        <p className="ops-muted">{copy.source}</p>
      </fieldset>
      {error && <p ref={errorRef} id={`${id}-error`} tabIndex={-1} role="alert" className="course-form-error">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{common.cancel}</button>
        {conflict && <button ref={reloadRef} type="button" disabled={busy} aria-describedby={`${id}-error`} onClick={async () => {
          if (guard.current) return; guard.current = true; setBusy(true);
          try {
            const fresh = await onReload(); setDraft(coursePayDraft(fresh)); setName(fresh.name);
            setError(''); setConflict(false); reloaded.current = true;
          } catch { setError(common.loadError); }
          finally { guard.current = false; setBusy(false); }
        }}>{busy ? common.reloading : common.reload}</button>}
        <button className="primary" disabled={busy || conflict}>{busy && !conflict ? common.saving : copy.save}</button></footer>
    </form>
  </dialog>;
}
