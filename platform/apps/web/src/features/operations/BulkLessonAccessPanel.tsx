import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { ChoiceChip, ChoiceGroup } from '@algorithmics/ui';
import { useAuth } from '../auth/AuthProvider';
import { localized, type OpsData } from './useOps';
import { bulkAccessEn, type BulkAccessCopy } from '../../i18n/bulk-access.en';
import { bulkAccessTh } from '../../i18n/bulk-access.th';
import { acceptLatestSelection, accessCourses, accessSnapshot, changedSelectionIds, selectedScheduledCount, selectLessons,
  type AccessCourse, type BulkTarget, type LessonSelection } from './bulkLessonAccess';
import { BULK_LIMIT, bulkFailure, prepareBulkRequest, type BulkReceipt, type BulkRequest } from './bulkAccessRequest';
import './bulk-lesson-access.css';

export type ApplyBulkAccess = (request: BulkRequest) => Promise<BulkReceipt>;

function SelectionBox({ count, total, disabled, onChange, children }: {
  count: number; total: number; disabled: boolean; onChange: (checked: boolean) => void; children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = count > 0 && count < total; }, [count, total]);
  return <label className="ops-check"><input ref={ref} type="checkbox" checked={total > 0 && count === total}
    disabled={disabled || total === 0} onChange={e => onChange(e.target.checked)} />{children}</label>;
}

export function BulkLessonAccessPanel({ data, classId, onApply, onReload, onBusy }: {
  data: OpsData; classId: string; onApply: ApplyBulkAccess; onReload: () => Promise<OpsData>; onBusy: (busy: boolean) => void;
}) {
  const auth = useAuth(), copy = auth.locale === 'en' ? bulkAccessEn : bulkAccessTh;
  const id = useId(), [choice, setChoice] = useState(''), [busy, setBusy] = useState(false);
  const courses = accessCourses(data, classId);
  const selected = courses.find(c => `${c.courseId}:${c.versionId}` === choice);
  const changeBusy = useCallback((value: boolean) => { setBusy(value); onBusy(value); }, [onBusy]);
  return <section className="ops-panel ops-bulk-access" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{copy.title}</h4>
    {courses.length === 0 ? <p>{copy.noCourses}</p> : <>
      {/* P4·C (Relief 14:34): the course is a kit choice chip, never a drop-down; busy keeps every chip still. */}
      <div className="kit-staff ops-bulk-course">
        <ChoiceGroup legend={copy.course} name={`${id}-course`} layout="chips" hint={copy.chooseCourse}
          tick={<Check size={16} strokeWidth={2.25} aria-hidden="true" />}>
          {courses.map(c => { const value = `${c.courseId}:${c.versionId}`;
            return <ChoiceChip key={c.courseId} value={value} checked={!!selected && choice === value} disabled={busy}
              label={`${localized(c.title, auth.locale)} · ${c.version}`} onChange={(v, on) => { if (on) setChoice(v); }} />; })}
        </ChoiceGroup>
      </div>
      {choice && !selected && <p role="alert">{copy.courseChanged}</p>}
      {selected && <CourseSelection key={`${classId}:${choice}:${auth.session?.user.id}`} course={selected} data={data} classId={classId}
        copy={copy} locale={auth.locale} onApply={onApply} onReload={onReload} onBusy={changeBusy} />}
    </>}
  </section>;
}

function CourseSelection({ course, data, classId, copy, locale, onApply, onReload, onBusy }: {
  course: AccessCourse; data: OpsData; classId: string; copy: BulkAccessCopy; locale: 'en' | 'th';
  onApply: ApplyBulkAccess; onReload: () => Promise<OpsData>; onBusy: (busy: boolean) => void;
}) {
  const [selection, setSelection] = useState<LessonSelection>(new Map());
  const [confirm, setConfirm] = useState<BulkTarget | null>(null);
  const [busy, setBusy] = useState<'saving' | 'reloading' | null>(null);
  const [error, setError] = useState(''), [mustReload, setMustReload] = useState(false), [review, setReview] = useState(false);
  const [receipt, setReceipt] = useState<BulkReceipt | null>(null), [pending, setPending] = useState<BulkRequest | null>(null);
  const guard = useRef(false), mounted = useRef(true), confirmHeading = useRef<HTMLHeadingElement>(null), reviewHeading = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLParagraphElement>(null), status = useRef<HTMLParagraphElement>(null), first = useRef<HTMLButtonElement>(null), restoreFocus = useRef(false);
  const id = useId();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; onBusy(false); }; }, [onBusy]);
  // An unknown write outcome remains an active action even between network calls.
  useEffect(() => { onBusy(busy !== null || pending !== null); }, [busy, pending, onBusy]);
  useLayoutEffect(() => {
    if (!confirm && !busy && restoreFocus.current) {
      restoreFocus.current = false;
      (review ? reviewHeading.current : first.current?.disabled ? status.current : first.current)?.focus();
    }
  }, [confirm, busy, review]);
  useEffect(() => { if (confirm) confirmHeading.current?.focus(); }, [confirm]);
  useEffect(() => { if (error) message.current?.focus(); }, [error]);
  const changed = changedSelectionIds(selection, course.lessons, data.class_lesson_access, classId);
  const blocked = !!busy || mustReload || changed.length > 0 || pending !== null;
  const ids = course.lessons.map(l => l.id as string);
  const groups = [...new Set(course.lessons.map(l => l.module_id))].map(moduleId => ({
    id: moduleId, title: localized(data.modules.find(m => m.id === moduleId)?.title, locale) || copy.module,
    lessons: course.lessons.filter(l => l.module_id === moduleId),
  }));
  const pick = (picked: string[], checked: boolean) => {
    setReceipt(null); setSelection(old => selectLessons(old, course.lessons, picked, checked, data.class_lesson_access, classId));
  };
  const changeBusy = (value: typeof busy) => { setBusy(value); };
  const reload = async () => {
    if (guard.current) return;
    guard.current = true; changeBusy('reloading'); setError(''); setConfirm(null);
    try {
      await onReload();
      if (mounted.current) {
        restoreFocus.current = true;
        if (receipt) { setSelection(new Map()); setMustReload(false); setReview(false); }
        else { setReview(true); setMustReload(true); }
      }
    } catch { if (mounted.current) { setError(copy.loadFailed); setMustReload(true); } }
    finally { guard.current = false; if (mounted.current) changeBusy(null); }
  };
  const save = async (retry?: BulkRequest) => {
    if (guard.current || (!retry && (blocked || !confirm || selection.size === 0 || selection.size > BULK_LIMIT))) return;
    guard.current = true; changeBusy('saving'); setError('');
    try {
      const request = retry ?? prepareBulkRequest(classId, course, [...selection.values()], confirm!);
      setPending(request);
      const saved = await onApply(request);
      if (!mounted.current) return;
      setReceipt(saved); setPending(null); setConfirm(null);
      // A confirmed receipt is never re-sent just because the subsequent read failed.
      changeBusy('reloading');
      try {
        await onReload();
        if (mounted.current) { restoreFocus.current = true; setSelection(new Map()); setMustReload(false); setReview(false); }
      } catch {
        if (mounted.current) { setMustReload(true); setError(copy.savedLoadFailed); }
      }
    } catch (reason) {
      if (mounted.current) {
        const failure = bulkFailure(reason);
        const retryable = failure === 'uncertain' || failure === 'busy';
        setMustReload(!retryable); setConfirm(null);
        if (!retryable) { setPending(null); setReview(false); }
        setError(failure === 'uncertain' ? copy.failed : copy[failure]);
      }
    } finally { guard.current = false; if (mounted.current) changeBusy(null); }
  };
  const acceptLatest = () => {
    if (guard.current || pending || busy) return;
    setSelection(acceptLatestSelection(selection, course.lessons, data.class_lesson_access, classId));
    setPending(null); setReview(false); setMustReload(false); setConfirm(null); setError('');
    // Adoption is explicit; the next confirmation draws a new request id.
    status.current?.focus();
  };
  const removed = [...selection.keys()].filter(id => !ids.includes(id)).length;
  return <>
    {course.lessons.length === 0 && <p>{copy.noLessons}</p>}
    <fieldset className="ops-bulk-picks" disabled={blocked || confirm !== null}>
      <legend className="ops-bulk-sr-only">{copy.title}</legend>
      <div className="ops-bulk-tools"><SelectionBox count={selection.size} total={ids.length} disabled={blocked || confirm !== null} onChange={checked => pick(ids, checked)}>{copy.selectAll}</SelectionBox>
        <button type="button" disabled={selection.size === 0} onClick={() => { setSelection(new Map()); setReceipt(null); }}>{copy.clear}</button></div>
      {groups.map(group => <fieldset key={group.id} className="ops-bulk-module"><legend>
        <SelectionBox count={group.lessons.filter(l => selection.has(l.id)).length} total={group.lessons.length} disabled={blocked || confirm !== null}
          onChange={checked => pick(group.lessons.map(l => l.id), checked)}>{group.title}</SelectionBox>
      </legend><div className="ops-bulk-lessons">{group.lessons.map(lesson => {
        const state = accessSnapshot(data.class_lesson_access, classId, lesson.id);
        return <label key={lesson.id} className="ops-check ops-bulk-lesson"><input type="checkbox" checked={selection.has(lesson.id)}
          onChange={e => pick([lesson.id], e.target.checked)} /><span>{localized(lesson.title, locale)}<small>{copy.states[state.state]}{state.openAt ? ` · ${copy.timed}: ${new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(state.openAt))}` : ''}</small>
          {changed.includes(lesson.id) && <small className="ops-bulk-changed">{copy.changedItem}</small>}</span></label>;
      })}</div></fieldset>)}
    </fieldset>
    <p ref={status} tabIndex={-1} role="status" aria-live="polite">{busy ? copy[busy] : receipt ? copy.saved(receipt.changed, receipt.unchanged) : copy.selected(selection.size)}</p>
    {receipt?.replayed && <p className="ops-muted">{copy.replayed}</p>}
    {error && <p ref={message} role="alert" tabIndex={-1} className="ops-flag">{error}</p>}
    {changed.length > 0 && !error && !receipt && !pending && <p role="alert" className="ops-flag">{copy.changed}</p>}
    {selection.size > BULK_LIMIT && <p role="alert">{copy.limit(BULK_LIMIT)}</p>}
    {pending && !confirm && <div role="status" className="ops-flag">
      <p>{copy.pendingHelp}</p>
      <button type="button" disabled={!!busy} onClick={() => void save(pending)}>{copy.retry}</button>
    </div>}
    {(mustReload || changed.length > 0 || pending) && !review && <button type="button" disabled={!!busy} onClick={() => void reload()}>{copy.reload}</button>}
    {review && <section className="ops-bulk-confirm" aria-labelledby={`${id}-review`}>
      <h4 id={`${id}-review`} ref={reviewHeading} tabIndex={-1} aria-describedby={`${id}-review-help`}>{copy.reviewTitle}</h4>
      <p id={`${id}-review-help`}>{pending ? copy.pendingReviewHelp : copy.reviewHelp}</p>
      {removed > 0 && <p>{copy.removed(removed)}</p>}
      <button type="button" disabled={!!busy || pending !== null} onClick={acceptLatest}>{copy.useLatest(selection.size - removed)}</button>
    </section>}
    {confirm && !mustReload && changed.length === 0 ? <section className="ops-bulk-confirm" aria-labelledby={`${id}-confirm`}>
      <h4 id={`${id}-confirm`} ref={confirmHeading} tabIndex={-1}>{copy.confirmTitle}</h4>
      <p>{(confirm === 'open' ? copy.confirmOpen : copy.confirmHide)(selection.size, localized(course.title, locale))}</p>
      {selectedScheduledCount(selection) > 0 && <p>{copy.schedules(selectedScheduledCount(selection))}</p>}
      <p className="ops-muted">{copy.preserve}</p>
      <div className="ops-toolbar"><button type="button" disabled={!!busy} onClick={() => { restoreFocus.current = true; setConfirm(null); }}>{copy.cancel}</button>
        <button type="button" className="primary" disabled={blocked || selection.size > BULK_LIMIT} onClick={() => void save()}>{busy ? copy.saving : copy.confirm}</button></div>
    </section> : <div className="ops-toolbar"><button ref={first} type="button" className="primary" disabled={blocked || selection.size === 0 || selection.size > BULK_LIMIT} onClick={() => setConfirm('open')}>{copy.open}</button>
      <button type="button" disabled={blocked || selection.size === 0 || selection.size > BULK_LIMIT} onClick={() => setConfirm('hidden')}>{copy.hide}</button></div>}
  </>;
}
