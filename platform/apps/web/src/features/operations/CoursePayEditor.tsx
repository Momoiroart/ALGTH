import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { coursePayEn } from '../../i18n/course-pay.en';
import { coursePayTh } from '../../i18n/course-pay.th';
import { operationalCoursesEn } from '../../i18n/operational-courses.en';
import { operationalCoursesTh } from '../../i18n/operational-courses.th';
import { coursePayArgs, coursePayDraft, confirmedCourseRate, validCoursePayDraft, COURSE_PAY_KEYS, type CoursePayDraft } from './coursePayDefaults';
import { bangkokDay } from './calendarModel';
import { rpc, useOpsCopy, type Row } from './useOps';
import type { OperationalCourse } from './operationalCourses';

export const useCoursePayCopy = () => useAuth().locale === 'en' ? coursePayEn : coursePayTh;
export function CourseRateSummary({ draft, rates, day }: { draft: CoursePayDraft; rates: Row[]; day: string }) {
  const { locale } = useAuth(), copy = useCoursePayCopy();
  const rate = confirmedCourseRate(draft, rates, day);
  return rate ? <span className="course-rate-summary"><strong>{copy.per(new Intl.NumberFormat(locale, { style: 'currency', currency: 'THB' }).format(Number(rate.amount)), rate.per_minutes)}</strong><small>{copy.effective}: {rate.valid_from}</small></span>
    : <span className="course-rate-summary">{copy.pending}</span>;
}
export function CoursePayEditor({ course, rates, onClose, onSaved, errorText }: { course: OperationalCourse; rates: Row[]; onClose: () => void; onSaved: (course: OperationalCourse) => void; errorText: (error: unknown) => string }) {
  const { locale } = useAuth(), copy = useCoursePayCopy(), ops = useOpsCopy(), common = locale === 'en' ? operationalCoursesEn : operationalCoursesTh;
  const [draft, setDraft] = useState(() => coursePayDraft(course)), [day, setDay] = useState(() => bangkokDay(Date.now()));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const guard = useRef(false), dialog = useRef<HTMLDialogElement>(null), first = useRef<HTMLSelectElement>(null), errorRef = useRef<HTMLParagraphElement>(null);
  const id = useId();
  useEffect(() => { dialog.current?.showModal(); first.current?.focus(); }, []);
  useEffect(() => { if (error && !busy) errorRef.current?.focus(); }, [error, busy]);
  return <dialog ref={dialog} className="course-editor" aria-labelledby={`${id}-title`} onCancel={e => { if (guard.current) e.preventDefault(); }} onClose={onClose}>
    <header><h2 id={`${id}-title`}>{copy.title}</h2><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{common.close}</button></header>
    <p><strong>{course.name}</strong></p><p>{copy.help}</p>
    <form noValidate onSubmit={async e => {
      e.preventDefault(); if (guard.current) return; setError('');
      if (!validCoursePayDraft(draft)) { setError(copy.invalid); return; }
      guard.current = true; setBusy(true);
      try {
        const result = await rpc('set_operational_course_pay', coursePayArgs(draft));
        if (result.error) throw result.error;
        if (!result.data?.id) throw new Error('No receipt');
        onSaved(result.data as OperationalCourse);
      } catch (reason) { setError(errorText(reason)); }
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
        {!confirmedCourseRate(draft, rates, day) && <p>{copy.noRate}</p>}
        {draft.kind === 'IL' && <p>{copy.il}</p>}{draft.kind === 'CUD' && <p>{copy.cud}</p>}
        <p className="ops-muted">{copy.source}</p>
      </fieldset>
      {error && <p ref={errorRef} tabIndex={-1} role="alert" className="course-form-error">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{common.cancel}</button><button className="primary" disabled={busy}>{busy ? common.saving : copy.save}</button></footer>
    </form>
  </dialog>;
}
