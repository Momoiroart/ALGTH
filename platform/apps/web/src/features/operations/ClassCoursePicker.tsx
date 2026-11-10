import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { useCourseCopy } from './CourseCatalogWorkspace';
import { getSupabaseClient } from '../../lib/backend-client';
import { operationalCourseFor, loadOperationalLabels, type OperationalLabels } from './operationalCourses';
import type { OperationalCourseCopy } from '../../i18n/operational-courses.en';
import { rpc, type OpsData } from './useOps';

export function assignmentError(reason: unknown, copy: OperationalCourseCopy) {
  const code = (reason as { code?: string })?.code;
  return code === '40001' ? copy.assignmentChanged : code === '55000' ? copy.assignmentIneligible
    : code === '22023' ? copy.assignmentUnavailable : code === '42501' ? copy.assignmentDenied : copy.assignmentFailed;
}

/** Key by class id: an unsaved choice must never leak into the next class. */
export function ClassCoursePicker({ data, classId, admin }: { data: OperationalLabels; classId: string; admin: boolean }) {
  const copy = useCourseCopy(), client = useQueryClient(), id = useId(), auth = useAuth();
  const [reloadedLabels, setReloadedLabels] = useState<OperationalLabels | null>(null);
  useEffect(() => { setReloadedLabels(null); }, [data]);
  const labels = reloadedLabels ?? data;
  const current = operationalCourseFor(labels, classId);
  const [choice, setChoice] = useState<{ value: string; expected: string | null } | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState(false);
  const [reloadNeeded, setReloadNeeded] = useState(false);
  const guard = useRef(false), errorRef = useRef<HTMLParagraphElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const reloadRef = useRef<HTMLButtonElement>(null), selectRef = useRef<HTMLSelectElement>(null), loaded = useRef(false);
  const key = ['operations', auth.session?.user.id];
  useEffect(() => {
    if (busy) return;
    if (loaded.current) { loaded.current = false; selectRef.current?.focus(); }
    else if (error || saved) (error ? reloadNeeded ? reloadRef.current : errorRef.current : heading.current)?.focus();
  }, [busy, error, saved, reloadNeeded]);
  if (!labels.operational_courses) return labels.operational_courses === null && admin ? <p className="ops-muted">{copy.unavailable}</p> : null;
  if (!admin) return current ? <p><strong>{copy.assignment}: </strong>{current.name}</p> : null;
  const value = choice?.value ?? current?.id ?? '';
  const chosen = labels.operational_courses.find(c => c.id === value);
  const optionText = (course: NonNullable<typeof chosen>) => `${course.name}${course.status === 'archived' ? ` · ${copy.assignedArchived}` : ''}`;
  return <section className="class-course-picker" aria-labelledby={`${id}-title`}>
    <h3 ref={heading} tabIndex={-1} id={`${id}-title`}>{copy.assignment}</h3><p className="ops-muted">{copy.assignmentHelp}</p>
    <form className="ops-inline" onSubmit={async e => {
      e.preventDefault(); if (guard.current || reloadNeeded) return; guard.current = true; setBusy(true); setError(''); setSaved(false);
      try {
        const result = await rpc('set_class_operational_course', { p_class: classId, p_course: value || null, p_expected_course: choice?.expected ?? null });
        if (result.error) throw result.error;
        // Every area's copy for this user (Owner 14b keys the cache by area); never another user's.
        client.setQueriesData<OpsData>({ queryKey: key }, old => old ? { ...old,
          class_operational_courses: [...(old.class_operational_courses ?? []).filter(link => link.class_id !== classId),
            ...(value ? [{ class_id: classId, course_id: value }] : [])],
        } : old);
        // The receipt confirms the write. Background read failure is not a
        // failed save, and must never cause an automatic mutation retry.
        void client.invalidateQueries({ queryKey: key });
        void client.invalidateQueries({ queryKey: ['calendar-metadata'] });
        setChoice(null);
        setSaved(true);
      } catch (reason) {
        const code = (reason as { code?: string })?.code;
        if (code === '40001' || code === '22023') {
          setReloadNeeded(true); void client.invalidateQueries({ queryKey: key, refetchType: 'none' });
        }
        setError(assignmentError(reason, copy));
      }
      finally { guard.current = false; setBusy(false); }
    }}>
      <label>{copy.choose}<select ref={selectRef} disabled={busy || reloadNeeded} value={value} onChange={e => { setChoice({ value: e.target.value, expected: choice ? choice.expected : current?.id ?? null }); setSaved(false); setError(''); }}>
        <option value="">{copy.unassigned}</option>{labels.operational_courses.filter(c => c.status === 'active' || c.id === current?.id).sort((a,b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{optionText(c)}</option>)}
      </select>{chosen && <small className="course-choice-label" aria-hidden="true">{optionText(chosen)}</small>}</label>
      <button disabled={busy || reloadNeeded || value === (current?.id ?? '')}>{busy && !reloadNeeded ? copy.saving : copy.assign}</button>
      <Link to="/admin/courses">{copy.manage}</Link>
    </form>
    {error && <p ref={errorRef} id={`${id}-error`} role="alert" tabIndex={-1} className="course-form-error">{error}</p>}
    {reloadNeeded && <button ref={reloadRef} type="button" disabled={busy} aria-describedby={`${id}-error`} onClick={async () => {
      if (guard.current) return; guard.current = true; setBusy(true);
      try {
        const fresh = await loadOperationalLabels(await getSupabaseClient());
        if (!fresh.operational_courses) throw new Error('Catalog unavailable');
        client.setQueriesData<OpsData>({ queryKey: key }, old => old ? { ...old, ...fresh } : old);
        setReloadedLabels(fresh); setChoice(null); setError(''); setReloadNeeded(false); loaded.current = true;
        void client.invalidateQueries({ queryKey: ['calendar-metadata'] });
      } catch { setError(copy.assignmentLoadError); }
      finally { guard.current = false; setBusy(false); }
    }}>{busy ? copy.reloading : copy.reload}</button>}
    {saved && <p role="status">{copy.assigned}</p>}
  </section>;
}
