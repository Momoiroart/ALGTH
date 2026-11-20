/**
 * T1 P4·C: the Courses page box that links a course (operational_courses: pay, teachers) to the lesson course it teaches
 * (public.courses), through set_operational_course_lesson (20261120120000). Once linked, the class setup wizard shows the
 * lesson course as ONE "Course" card with this course's pay and teachers behind it.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { getSupabaseClient } from '../../../lib/backend-client';
import type { OperationalCourse } from '../operationalCourses';
import type { coursePageEn } from './catalog-pages.i18n';
import type { LessonCourseChoice } from './lessonCourseChoices';

type Copy = typeof coursePageEn;

export function courseLessonError(error: unknown, cp: Copy): string {
  const code = (error as { code?: string })?.code;
  return code === '40001' || code === '42501' ? cp.lessonChanged : code === '22023' ? cp.lessonGone : cp.lessonFailed;
}

/** One audited write; a lost reply can be sent again (the RPC returns the row unchanged when the link already matches). */
export async function saveCourseLesson(course: Pick<OperationalCourse, 'id' | 'revision'>, lessonCourse: string | null): Promise<OperationalCourse> {
  const result = await (await getSupabaseClient()).rpc('set_operational_course_lesson',
    { p_course: course.id, p_revision: course.revision, p_lesson_course: lessonCourse });
  if (result.error) throw result.error;
  if (!result.data?.id) throw new Error('No receipt');
  return result.data as OperationalCourse;
}

export function CourseLessonDialog({ course, choices, cp, close: closeWord, cancel, save, saving, onClose, onSaved, onConflict }: {
  course: OperationalCourse; choices: LessonCourseChoice[]; cp: Copy; close: string; cancel: string; save: string; saving: string;
  onClose: () => void; onSaved: (course: OperationalCourse) => void; onConflict: () => void;
}) {
  const [pick, setPick] = useState<string>(course.lesson_course_id ?? '');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [stale, setStale] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), errorRef = useRef<HTMLParagraphElement>(null), first = useRef<HTMLInputElement>(null);
  const sending = useRef(false), id = useId();
  useEffect(() => { dialog.current?.showModal(); first.current?.focus(); }, []);
  useEffect(() => { if (error && !busy) errorRef.current?.focus(); }, [error, busy]);
  // A course linked to a lesson course that is no longer offered keeps its line, so the admin sees what is linked now.
  const current = course.lesson_course_id && !choices.some(c => c.id === course.lesson_course_id) ? course.lesson_course_id : null;
  const option = (value: string, title: string, line: string | undefined, index: number) => <label key={value || 'none'} className="ops-check course-lesson-option">
    <input ref={index === 0 ? first : undefined} type="radio" name={`${id}-lesson`} value={value} checked={pick === value} onChange={() => { setPick(value); setError(''); }} />
    <span><strong>{title}</strong>{line && <small>{line}</small>}</span></label>;
  return <dialog ref={dialog} className="course-editor course-lesson-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
    onCancel={e => { if (sending.current) e.preventDefault(); }} onClose={onClose}>
    <header><h2 id={`${id}-title`}>{cp.lessonTitle(course.name)}</h2><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{closeWord}</button></header>
    <form noValidate onSubmit={async e => {
      e.preventDefault(); if (sending.current || stale) return;
      sending.current = true; setBusy(true); setError('');
      try { onSaved(await saveCourseLesson(course, pick || null)); dialog.current?.close(); } catch (reason) {
        const code = (reason as { code?: string })?.code;
        if (code === '40001' || code === '42501') { setStale(true); onConflict(); }
        setError(courseLessonError(reason, cp));
      } finally { sending.current = false; setBusy(false); }
    }}>
      <p id={`${id}-help`}>{cp.lessonHelp}</p>
      <fieldset disabled={busy || stale} className="ops-workspace course-lesson-list">
        <legend className="school-today-sr-only">{cp.lessonTitle(course.name)}</legend>
        {choices.map((c, index) => option(c.id, c.title, [cp.lessonCount(c.lessonCount), c.sold && c.sold.id !== course.id ? cp.lessonAlso(c.sold.name) : '']
          .filter(Boolean).join(' · '), index))}
        {current && option(current, cp.unnamed, undefined, -1)}
        {option('', cp.lessonNone, cp.lessonNoneLine, choices.length ? -1 : 0)}
        {!choices.length && <p className="ops-muted">{cp.lessonEmpty}</p>}
      </fieldset>
      {error && <p ref={errorRef} tabIndex={-1} role="alert" className="course-form-error">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{cancel}</button>
        <button className="primary" disabled={busy || stale || pick === (course.lesson_course_id ?? '')}>{busy ? saving : save}</button></footer>
    </form>
  </dialog>;
}
