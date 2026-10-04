import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { localized, type OpsData } from './useOps';
import { bulkAccessEn, type BulkAccessCopy } from '../../i18n/bulk-access.en';
import { bulkAccessTh } from '../../i18n/bulk-access.th';
import { accessCourses, accessSnapshot, selectedScheduledCount, selectLessons, selectionChanged,
  type AccessCourse, type AccessSnapshot, type BulkTarget, type LessonSelection } from './bulkLessonAccess';
import './bulk-lesson-access.css';

export type ApplyBulkAccess = (course: AccessCourse, selection: readonly AccessSnapshot[], target: BulkTarget) => Promise<void>;

function SelectionBox({ count, total, disabled, onChange, children }: {
  count: number; total: number; disabled: boolean; onChange: (checked: boolean) => void; children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = count > 0 && count < total; }, [count, total]);
  return <label className="ops-check"><input ref={ref} type="checkbox" checked={total > 0 && count === total}
    disabled={disabled || total === 0} onChange={e => onChange(e.target.checked)} />{children}</label>;
}

export function BulkLessonAccessPanel({ data, classId, onApply, onReload }: {
  data: OpsData; classId: string; onApply: ApplyBulkAccess; onReload: () => Promise<void>;
}) {
  const auth = useAuth(), copy = auth.locale === 'en' ? bulkAccessEn : bulkAccessTh;
  const id = useId(), [choice, setChoice] = useState(''), [busy, setBusy] = useState(false);
  const courses = accessCourses(data, classId);
  const selected = courses.find(c => `${c.courseId}:${c.versionId}` === choice);
  return <section className="ops-panel ops-bulk-access" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{copy.title}</h4>
    {courses.length === 0 ? <p>{copy.noCourses}</p> : <>
      <label className="ops-field">{copy.course}<select value={selected ? choice : ''} disabled={busy} onChange={e => setChoice(e.target.value)}>
        <option value="">{copy.chooseCourse}</option>{courses.map(c => <option key={c.courseId} value={`${c.courseId}:${c.versionId}`}>
          {localized(c.title, auth.locale)} · {c.version}</option>)}
      </select></label>
      {selected && <CourseSelection key={`${classId}:${choice}:${auth.session?.user.id}`} course={selected} data={data} classId={classId}
        copy={copy} locale={auth.locale} onApply={onApply} onReload={onReload} onBusy={setBusy} />}
    </>}
  </section>;
}

function CourseSelection({ course, data, classId, copy, locale, onApply, onReload, onBusy }: {
  course: AccessCourse; data: OpsData; classId: string; copy: BulkAccessCopy; locale: 'en' | 'th';
  onApply: ApplyBulkAccess; onReload: () => Promise<void>; onBusy: (busy: boolean) => void;
}) {
  const [selection, setSelection] = useState<LessonSelection>(new Map());
  const [confirm, setConfirm] = useState<BulkTarget | null>(null);
  const [busy, setBusy] = useState<'saving' | 'reloading' | null>(null);
  const [error, setError] = useState(''), [mustReload, setMustReload] = useState(false), [saved, setSaved] = useState<number | null>(null);
  const guard = useRef(false), mounted = useRef(true), confirmHeading = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLParagraphElement>(null), status = useRef<HTMLParagraphElement>(null), first = useRef<HTMLButtonElement>(null), restoreFocus = useRef(false);
  const id = useId();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; onBusy(false); }; }, [onBusy]);
  useLayoutEffect(() => {
    if (!confirm && !busy && restoreFocus.current) {
      restoreFocus.current = false; (first.current?.disabled ? status.current : first.current)?.focus();
    }
  }, [confirm, busy]);
  useEffect(() => { if (confirm) confirmHeading.current?.focus(); }, [confirm]);
  useEffect(() => { if (error) message.current?.focus(); }, [error]);
  const changed = selectionChanged(selection, course.lessons, data.class_lesson_access, classId);
  const blocked = !!busy || mustReload || changed;
  const ids = course.lessons.map(l => l.id as string);
  const groups = [...new Set(course.lessons.map(l => l.module_id))].map(moduleId => ({
    id: moduleId, title: localized(data.modules.find(m => m.id === moduleId)?.title, locale) || copy.module,
    lessons: course.lessons.filter(l => l.module_id === moduleId),
  }));
  const pick = (picked: string[], checked: boolean) => {
    setSaved(null); setSelection(old => selectLessons(old, course.lessons, picked, checked, data.class_lesson_access, classId));
  };
  const changeBusy = (value: typeof busy) => { setBusy(value); onBusy(value !== null); };
  const reload = async () => {
    if (guard.current) return;
    guard.current = true; changeBusy('reloading'); setError(''); setConfirm(null);
    try {
      await onReload();
      if (mounted.current) { restoreFocus.current = true; setSelection(new Map()); setMustReload(false); setSaved(null); }
    } catch { if (mounted.current) { setError(copy.loadFailed); setMustReload(true); } }
    finally { guard.current = false; if (mounted.current) changeBusy(null); }
  };
  const save = async () => {
    if (guard.current || blocked || !confirm || selection.size === 0) return;
    guard.current = true; changeBusy('saving'); setError('');
    const count = selection.size;
    try {
      await onApply(course, [...selection.values()], confirm);
      if (mounted.current) { restoreFocus.current = true; setSelection(new Map()); setConfirm(null); setSaved(count); }
    } catch (reason) {
      const code = (reason as { code?: string } | null)?.code;
      if (mounted.current) {
        setMustReload(true); setConfirm(null);
        setError(code === '40001' ? copy.changed : code === '42501' ? copy.denied : code === '22023' ? copy.invalid
          : code === 'PGRST202' || code === '42883' ? copy.unavailable : copy.failed);
      }
    } finally { guard.current = false; if (mounted.current) changeBusy(null); }
  };
  if (course.lessons.length === 0) return <p>{copy.noLessons}</p>;
  return <>
    <fieldset className="ops-bulk-picks" disabled={blocked || confirm !== null}>
      <legend className="ops-bulk-sr-only">{copy.title}</legend>
      <div className="ops-bulk-tools"><SelectionBox count={selection.size} total={ids.length} disabled={blocked || confirm !== null} onChange={checked => pick(ids, checked)}>{copy.selectAll}</SelectionBox>
        <button type="button" disabled={selection.size === 0} onClick={() => { setSelection(new Map()); setSaved(null); }}>{copy.clear}</button></div>
      {groups.map(group => <fieldset key={group.id} className="ops-bulk-module"><legend>
        <SelectionBox count={group.lessons.filter(l => selection.has(l.id)).length} total={group.lessons.length} disabled={blocked || confirm !== null}
          onChange={checked => pick(group.lessons.map(l => l.id), checked)}>{group.title}</SelectionBox>
      </legend><div className="ops-bulk-lessons">{group.lessons.map(lesson => {
        const state = accessSnapshot(data.class_lesson_access, classId, lesson.id);
        return <label key={lesson.id} className="ops-check ops-bulk-lesson"><input type="checkbox" checked={selection.has(lesson.id)}
          onChange={e => pick([lesson.id], e.target.checked)} /><span>{localized(lesson.title, locale)}<small>{copy.states[state.state ?? 'locked']}{state.openAt ? ` · ${copy.timed}` : ''}</small></span></label>;
      })}</div></fieldset>)}
    </fieldset>
    <p ref={status} tabIndex={-1} role="status" aria-live="polite">{saved !== null ? copy.saved(saved) : busy ? copy[busy] : copy.selected(selection.size)}</p>
    {error && <p ref={message} role="alert" tabIndex={-1} className="ops-flag">{error}</p>}
    {changed && !error && <p role="alert" className="ops-flag">{copy.changed}</p>}
    {(mustReload || changed) && <button type="button" disabled={!!busy} onClick={() => void reload()}>{copy.reload}</button>}
    {confirm && !mustReload && !changed ? <section className="ops-bulk-confirm" aria-labelledby={`${id}-confirm`}>
      <h4 id={`${id}-confirm`} ref={confirmHeading} tabIndex={-1}>{copy.confirmTitle}</h4>
      <p>{(confirm === 'open' ? copy.confirmOpen : copy.confirmHide)(selection.size, localized(course.title, locale))}</p>
      {selectedScheduledCount(selection) > 0 && <p>{copy.schedules(selectedScheduledCount(selection))}</p>}
      <p className="ops-muted">{copy.preserve}</p>
      <div className="ops-toolbar"><button type="button" disabled={!!busy} onClick={() => { restoreFocus.current = true; setConfirm(null); }}>{copy.cancel}</button>
        <button type="button" className="primary" disabled={blocked} onClick={() => void save()}>{busy ? copy.saving : copy.confirm}</button></div>
    </section> : <div className="ops-toolbar"><button ref={first} type="button" className="primary" disabled={blocked || selection.size === 0} onClick={() => setConfirm('open')}>{copy.open}</button>
      <button type="button" disabled={blocked || selection.size === 0} onClick={() => setConfirm('hidden')}>{copy.hide}</button></div>}
  </>;
}
