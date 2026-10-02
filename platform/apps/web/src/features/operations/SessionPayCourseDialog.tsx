import { useEffect, useRef, useState } from 'react';
import { payCourseEn, type PayCourseCopy } from '../../i18n/payCourse.en';
import { payCourseTh } from '../../i18n/payCourse.th';
import { rpc, type ActionOptions } from './useOps';
import { validCorrectionReason } from './payCorrectionModel';
import './calendar.css';
import './pay-correction.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string, options?: ActionOptions) => Promise<boolean>;
const sameLevels = (left: string[], right: string[]) => left.length === right.length && new Set(left).size === left.length && left.every(level => right.includes(level));
export function payCourseAcknowledged(value: unknown, sessionId: string, levels: string[]): boolean {
  if (!value || typeof value !== 'object') return false;
  const reply = value as { session_id?: unknown; course_levels?: unknown };
  return reply.session_id === sessionId && Array.isArray(reply.course_levels)
    && reply.course_levels.every(level => typeof level === 'string') && sameLevels(reply.course_levels, levels);
}
export function payCourseError(error: unknown, copy: PayCourseCopy): string {
  switch ((error as { code?: unknown } | null)?.code) {
    case '42501': return copy.denied;
    case '55000': return copy.unavailable;
    case '40001': return copy.stale;
    case '22023': return copy.invalid;
    default: return copy.failed;
  }
}

/** A course change never recalculates pay. The admin must inspect the separate server preview afterwards. */
export function SessionPayCourseDialog({ sessionId, context, courseLevels, availableLevels, locale, run, onClose }: {
  sessionId: string; context: string; courseLevels: string[]; availableLevels: string[]; locale: 'en' | 'th'; run: Run; onClose: () => void;
}) {
  const copy = locale === 'en' ? payCourseEn : payCourseTh;
  const options = [...new Set(availableLevels.filter(level => typeof level === 'string' && level.trim()))];
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const courseGroup = useRef<HTMLFieldSetElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const errorRegion = useRef<HTMLParagraphElement>(null);
  const locked = useRef(false);
  const [selected, setSelected] = useState(() => [...new Set(courseLevels.filter(level => options.includes(level)))]);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState<'courses' | 'reason' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mustReopen, setMustReopen] = useState(false);
  const unchanged = sameLevels(selected, courseLevels);
  useEffect(() => {
    const node = dialog.current;
    if (!node || node.open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    node.showModal(); title.current?.focus();
  }, []);
  useEffect(() => {
    if (!error || busy) return;
    const frame = requestAnimationFrame(() => errorRegion.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [error, busy]);
  return <dialog ref={dialog} className="calendar-dialog pay-correction pay-course" aria-labelledby="pay-course-title"
    aria-describedby="pay-course-help" onClose={() => {
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
      onClose();
    }} onCancel={event => { if (locked.current) event.preventDefault(); }}>
    <h2 ref={title} id="pay-course-title" tabIndex={-1}>{copy.title}</h2>
    <p>{context}</p><p id="pay-course-help" className="ops-muted">{copy.help}</p>
    <p><strong>{copy.current}: </strong>{courseLevels.join(', ') || copy.none}</p>
    <p className="pay-course-next">{copy.next}</p>
    {error && <p ref={errorRegion} tabIndex={-1} role="alert" className="ops-field-error">{error}</p>}
    <form noValidate onSubmit={async event => {
      event.preventDefault();
      if (locked.current || mustReopen || unchanged) return;
      if (!selected.length || selected.length > 4 || selected.some(level => !options.includes(level))) {
        setInvalid('courses'); courseGroup.current?.focus(); return;
      }
      if (!validCorrectionReason(reason)) { setInvalid('reason'); reasonInput.current?.focus(); return; }
      locked.current = true; setBusy(true); setError(''); setInvalid(null);
      let failure: unknown;
      try {
        const saved = await run(async () => {
          try {
            const result = await rpc('set_session_pay_courses', { p_session: sessionId, p_course_levels: selected, p_reason: reason.trim() });
            if (result.error) { failure = result.error; return result; }
            if (!payCourseAcknowledged(result.data, sessionId, selected)) throw new Error('unconfirmed-course-save');
            return result;
          } catch (caught) { failure = caught; throw caught; }
        }, copy.saved, { showFailureMessage: false, reloadOnFailure: true });
        if (saved) dialog.current?.close();
        else {
          setError(payCourseError(failure, copy));
          setMustReopen((failure as { code?: string } | null)?.code !== '22023');
        }
      } catch (caught) { setError(payCourseError(caught, copy)); setMustReopen(true); }
      finally { locked.current = false; setBusy(false); }
    }}>
      <fieldset ref={courseGroup} tabIndex={-1} className="pay-course-options" disabled={busy || mustReopen}
        aria-describedby={invalid === 'courses' ? 'pay-course-invalid' : 'pay-course-options-help'} aria-invalid={invalid === 'courses' || undefined}>
        <legend>{copy.courses}</legend>
        <p id="pay-course-options-help" className="ops-muted">{copy.courseHelp}</p>
        {!options.length && <p role="status">{copy.noOptions}</p>}
        <div>{options.map((level, index) => <label key={level} htmlFor={`pay-course-option-${index}`}>
          <input id={`pay-course-option-${index}`} type="checkbox" checked={selected.includes(level)}
            onChange={event => {
              setSelected(current => event.target.checked ? [...current.filter(value => value !== level), level] : current.filter(value => value !== level));
              setInvalid(null);
            }} /><span>{level}</span>
        </label>)}</div>
      </fieldset>
      {invalid === 'courses' && <p id="pay-course-invalid" role="alert" className="ops-field-error">{copy.invalidCourses}</p>}
      <label htmlFor="pay-course-reason">{copy.reason}</label>
      <textarea ref={reasonInput} id="pay-course-reason" required maxLength={500} rows={3} value={reason} disabled={busy || mustReopen}
        aria-invalid={invalid === 'reason' || undefined} aria-describedby={invalid === 'reason' ? 'pay-course-reason-invalid' : 'pay-course-reason-help'}
        onChange={event => { setReason(event.target.value); setInvalid(null); }} />
      <p id="pay-course-reason-help" className="ops-muted">{copy.reasonHelp}</p>
      {invalid === 'reason' && <p id="pay-course-reason-invalid" role="alert" className="ops-field-error">{copy.invalidReason}</p>}
      {unchanged && <p className="ops-muted">{copy.unchanged}</p>}
      <div className="ops-toolbar"><button type="button" disabled={busy} onClick={() => { if (!locked.current) dialog.current?.close(); }}>{mustReopen ? copy.close : copy.cancel}</button>
        <button type="submit" disabled={busy || mustReopen || unchanged || !options.length} aria-busy={busy}>{busy ? copy.saving : copy.save}</button></div>
    </form>
  </dialog>;
}
