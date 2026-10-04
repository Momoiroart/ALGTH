import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { useCourseCopy, courseError } from './CourseCatalogWorkspace';
import { operationalCourseFor, type OperationalLabels } from './operationalCourses';
import { rpc, type OpsData } from './useOps';

/** Key by class id: an unsaved choice must never leak into the next class. */
export function ClassCoursePicker({ data, classId, admin }: { data: OperationalLabels; classId: string; admin: boolean }) {
  const copy = useCourseCopy(), client = useQueryClient(), id = useId(), auth = useAuth();
  const current = operationalCourseFor(data, classId);
  const [choice, setChoice] = useState<{ value: string; expected: string | null } | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState(false);
  const guard = useRef(false), errorRef = useRef<HTMLParagraphElement>(null), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!busy && (error || saved)) (error ? errorRef.current : heading.current)?.focus(); }, [busy, error, saved]);
  if (!data.operational_courses) return data.operational_courses === null && admin ? <p className="ops-muted">{copy.unavailable}</p> : null;
  if (!admin) return current ? <p><strong>{copy.assignment}: </strong>{current.name}</p> : null;
  const value = choice?.value ?? current?.id ?? '';
  return <section className="class-course-picker" aria-labelledby={`${id}-title`}>
    <h3 ref={heading} tabIndex={-1} id={`${id}-title`}>{copy.assignment}</h3><p className="ops-muted">{copy.assignmentHelp}</p>
    <form className="ops-inline" onSubmit={async e => {
      e.preventDefault(); if (guard.current) return; guard.current = true; setBusy(true); setError(''); setSaved(false);
      try {
        const result = await rpc('set_class_operational_course', { p_class: classId, p_course: value || null, p_expected_course: choice?.expected ?? null });
        if (result.error) throw result.error;
        setSaved(true);
        client.setQueryData<OpsData>(['operations', auth.session?.user.id], old => old ? { ...old,
          class_operational_courses: [...(old.class_operational_courses ?? []).filter(link => link.class_id !== classId),
            ...(value ? [{ class_id: classId, course_id: value }] : [])],
        } : old);
        await Promise.all([client.invalidateQueries({ queryKey: ['operations'] }), client.invalidateQueries({ queryKey: ['calendar-metadata'] })]);
        setChoice(null);
      } catch (reason) { setError((reason as { code?: string })?.code === '40001' ? copy.assignmentChanged : courseError(reason, copy)); }
      finally { guard.current = false; setBusy(false); }
    }}>
      <label>{copy.choose}<select disabled={busy} value={value} onChange={e => { setChoice({ value: e.target.value, expected: choice ? choice.expected : current?.id ?? null }); setSaved(false); setError(''); }}>
        <option value="">{copy.unassigned}</option>{data.operational_courses.filter(c => c.status === 'active' || c.id === current?.id).sort((a,b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{c.name}{c.status === 'archived' ? ` · ${copy.assignedArchived}` : ''}</option>)}
      </select></label>
      <button disabled={busy || value === (current?.id ?? '')}>{busy ? copy.saving : copy.assign}</button>
      <Link to="/admin/courses">{copy.manage}</Link>
    </form>
    {error && <p ref={errorRef} role="alert" tabIndex={-1} className="course-form-error">{error}</p>}
    {saved && <p role="status">{copy.assigned}</p>}
  </section>;
}
