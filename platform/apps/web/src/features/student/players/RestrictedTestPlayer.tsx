import { useEffect, useState } from 'react';
import { PyStepsPlayer, type PyStepsLesson } from '@algorithmics/posn';
import { useAuth } from '../../auth/AuthProvider';
import { useStudentCopy } from '../copy';
import type { PlayerProps } from '../players';
import { findRestrictedTest } from './restrictedTests';
import { loadRestrictedLesson } from './restrictedLessonClient';

export function RestrictedTestPlayer({ slug, locale, initialCode, onProgress, topSlot, restrictedContext }: PlayerProps) {
 const auth = useAuth(); const t = useStudentCopy();
 const test = findRestrictedTest(slug);
 const actor = auth.session?.user.id ?? '';
 const classId = restrictedContext?.classId ?? '';
 const lessonId = restrictedContext?.lessonId ?? '';
 const allowed = auth.roles.length === 1 && auth.roles[0] === 'student';
 const key = JSON.stringify([actor, classId, lessonId, slug, allowed]);
 const [state, setState] = useState<{ key: string; lesson?: PyStepsLesson; error?: true }>();
 useEffect(() => {
  const controller = new AbortController(); let dispose: (() => void) | undefined;
  setState(undefined);
  if (!test || !actor || !allowed || test.lessonId !== lessonId) { setState({ key, error: true }); return () => controller.abort(); }
  void loadRestrictedLesson({ lessonId, classId, courseVersionId: test.courseVersionId }, slug, controller.signal).then(result => {
   if (controller.signal.aborted) { result.dispose(); return; }
   dispose = result.dispose; setState({ key, lesson: result.lesson });
  }).catch(() => { if (!controller.signal.aborted) setState({ key, error: true }); });
  return () => { controller.abort(); dispose?.(); };
 }, [key, actor, allowed, classId, lessonId, slug, test]);
 // Never render the prior identity/class's payload while an effect cleanup is pending.
 if (!state || state.key !== key) return <p role="status">{t.restrictedLoading}</p>;
 if (state.error || !state.lesson) return <p role="alert">{t.restrictedUnavailable}</p>;
 // No grading, completion, reveal, reward or execution callbacks cross this boundary.
 return <PyStepsPlayer key={key} lesson={state.lesson} locale={locale} initialCode={initialCode} onProgress={onProgress} topSlot={topSlot}/>;
}
