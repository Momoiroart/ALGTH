import { useEffect, useId, useState } from 'react';
import { ChevronLeft, LockKeyhole } from 'lucide-react';
import { OrbitalLoader, Phrases } from '@algorithmics/ui';
import { PyStepsPlayer, type PyStepsLesson, type TestMarking } from '@algorithmics/posn';
import { useAuth } from '../../auth/AuthProvider';
import { LearnerLink as Link } from '../LearnerLink';
import { useStudentCopy } from '../copy';
import type { PlayerProps } from '../players';
import { findRestrictedTest } from './restrictedTests';
import { loadRestrictedLesson } from './restrictedLessonClient';
import { loadTestMarking } from './restrictedTestMarking';

export function RestrictedTestPlayer({ slug, locale, initialCode, onProgress, topSlot, restrictedContext, backTo, onReady }: PlayerProps) {
 const auth = useAuth(); const t = useStudentCopy(); const titleId = useId();
 const test = findRestrictedTest(slug);
 const actor = auth.session?.user.id ?? '';
 const classId = restrictedContext?.classId ?? '';
 const lessonId = restrictedContext?.lessonId ?? '';
 const allowed = auth.roles.length === 1 && auth.roles[0] === 'student';
 // While the page still looks up the class (a one-class student's link has no ?class=), keep the loading card.
 const pending = restrictedContext?.pending === true;
 const key = JSON.stringify([actor, classId, lessonId, slug, allowed, pending]);
 const [state, setState] = useState<{ key: string; lesson?: PyStepsLesson; marking?: TestMarking; error?: true }>();
 useEffect(() => {
  const controller = new AbortController(); let dispose: (() => void) | undefined;
  setState(undefined);
  if (pending) return () => controller.abort();
  if (!test || !actor || !allowed || test.lessonId !== lessonId) { setState({ key, error: true }); return () => controller.abort(); }
  // Scored tests (OWNER APPROVAL 18 Nov 23:12): the server's marking loads beside the lesson. When it is not keyed or not
  // reachable, the test still opens unscored (the old saved-choices mode); a marking for another question count is dropped.
  const marking = loadTestMarking({ lessonId, classId }, controller.signal).catch(() => undefined);
  void loadRestrictedLesson({ lessonId, classId, courseVersionId: test.courseVersionId }, slug, controller.signal).then(async result => {
   const scored = await marking;
   if (controller.signal.aborted) { result.dispose(); return; }
   dispose = result.dispose;
   setState({ key, lesson: result.lesson, marking: scored && scored.state.total === result.lesson.steps.length ? scored : undefined });
  }).catch(() => { if (!controller.signal.aborted) setState({ key, error: true }); });
  return () => { controller.abort(); dispose?.(); };
 }, [key, actor, allowed, classId, lessonId, slug, test, pending]);
 // D5: the page shows its save mark only while the test itself is on screen.
 const ready = !!state && state.key === key && !state.error && !!state.lesson;
 useEffect(() => { onReady?.(ready); }, [onReady, ready]);
 // Never render the prior identity/class's payload while an effect cleanup is pending.
 if (!state || state.key !== key) return <section className="restricted-card" data-state="loading" aria-busy="true"><OrbitalLoader label={t.restrictedLoading}/></section>;
 // R4 (Relief 18 Nov 12:48): its Thai lines wrap only between phrases (Phrases), never inside a word.
 // D5 (Relief 18 Nov 11:27): a closed test is a calm card that says what to do next and leads back to the class.
 if (state.error || !state.lesson) return <section className="restricted-card" data-state="closed" aria-labelledby={titleId}>
  <span className="restricted-card-icon" aria-hidden="true"><LockKeyhole size={28} strokeWidth={2.25}/></span>
  <h2 id={titleId}><Phrases text={t.restrictedClosedTitle}/></h2>
  <p role="alert"><Phrases text={t.restrictedUnavailable}/></p>
  {backTo && <Link className="lf-btn lf-btn-main restricted-back" data-cue="select" to={backTo}><span className="lf-btn-icon" aria-hidden="true"><ChevronLeft size={20} strokeWidth={2.25}/></span><span className="lf-btn-label"><Phrases text={t.restrictedBack}/></span></Link>}
 </section>;
 // No completion, reveal, reward or execution callbacks cross this boundary; marking only locks and marks choices on the server.
 return <PyStepsPlayer key={key} lesson={state.lesson} locale={locale} initialCode={initialCode} onProgress={onProgress} topSlot={topSlot} marking={state.marking}/>;
}
