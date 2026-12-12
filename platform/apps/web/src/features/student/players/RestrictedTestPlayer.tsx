import { useCallback, useEffect, useId, useState } from 'react';
import { ChevronLeft, Hourglass, LockKeyhole, RotateCw } from 'lucide-react';
import { OrbitalLoader, Phrases } from '@algorithmics/ui';
import { PyStepsPlayer, type PyStepsLesson, type TestMarking } from '@algorithmics/posn';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguagePicker } from '../../shell/TopbarSlot';
import { LearnerLink as Link } from '../LearnerLink';
import { useStudentCopy } from '../copy';
import type { PlayerProps } from '../players';
import { hkicoAtlasLink } from '../atlas/HkicoAtlasRedirect';
import { SET4 } from '../scholarsRoad/roadModel';
import { LanternEntry, LanternResult } from '../scholarsRoad/LanternHall';
import { findRestrictedTest } from './restrictedTests';
import { loadRestrictedLesson } from './restrictedLessonClient';
import { loadTestMarking } from './restrictedTestMarking';

/** closed: the test is not open to this student (the calm D5 card). not-ready: the test is open but its marking could not be
 * read or holds no key for these questions (Relief 19 Nov item 4): a clear card with Try again, never an unscored test. */
type View = { key: string; lesson?: PyStepsLesson; marking?: TestMarking; error?: 'closed' | 'not-ready' };

/** The marking is usable only when it keys every question of this lesson and marks at least one; a paused paper
 *  (catalog marked:false, Blockly 6 / Python 7) keys every question and marks none (Director 13:56). */
export const markingFits = (marking: TestMarking, lesson: PyStepsLesson, marked = true) =>
 marking.state.questions === lesson.steps.length && (marked ? marking.state.total > 0 : marking.state.total === 0);

export function RestrictedTestPlayer({ slug, locale, initialCode, onProgress, topSlot, restrictedContext, backTo, onReady }: PlayerProps) {
 const auth = useAuth(); const t = useStudentCopy(); const titleId = useId();
 const languagePicker = useLanguagePicker();
 const test = findRestrictedTest(slug);
 const actor = auth.session?.user.id ?? '';
 const classId = restrictedContext?.classId ?? '';
 const lessonId = restrictedContext?.lessonId ?? '';
 const allowed = auth.roles.length === 1 && auth.roles[0] === 'student';
 // While the page still looks up the class (a one-class student's link has no ?class=), keep the loading card.
 const pending = restrictedContext?.pending === true;
 // Try again loads both again (a new key, so the loading card shows in between).
 const [attempt, setAttempt] = useState(0);
 const key = JSON.stringify([actor, classId, lessonId, slug, allowed, pending, attempt]);
 const [state, setState] = useState<View>();
 useEffect(() => {
  const controller = new AbortController(); let dispose: (() => void) | undefined;
  setState(undefined);
  if (pending) return () => controller.abort();
  if (!test || !actor || !allowed || test.lessonId !== lessonId) { setState({ key, error: 'closed' }); return () => controller.abort(); }
  // Scored tests (OWNER APPROVAL 18 Nov 23:12): the server's marking loads beside the lesson. The test opens only with a
  // marking that keys every question; "not open" (42501) is the closed card, anything else the not-ready card.
  const marking = loadTestMarking({ lessonId, classId }, controller.signal).then(
   value => ({ value }),
   (error: unknown) => ({ closed: error instanceof Error && error.message === 'restricted_closed' }),
  );
  void loadRestrictedLesson({ lessonId, classId, courseVersionId: test.courseVersionId }, slug, controller.signal).then(async result => {
   const scored = await marking;
   if (controller.signal.aborted) { result.dispose(); return; }
   if (!('value' in scored) || !markingFits(scored.value, result.lesson, test.marked)) {
    result.dispose();
    setState({ key, error: 'closed' in scored && scored.closed ? 'closed' : 'not-ready' });
    return;
   }
   dispose = result.dispose;
   // A paused paper saves and locks choices but never asks the server for a score: "finish" reloads them.
   setState({ key, lesson: result.lesson, marking: test.marked ? scored.value : { ...scored.value, finish: scored.value.reload } });
  }).catch(() => { if (!controller.signal.aborted) setState({ key, error: 'closed' }); });
  return () => { controller.abort(); dispose?.(); };
 }, [key, actor, allowed, classId, lessonId, slug, test, pending]);
 // D5: the page shows its save mark only while the test itself is on screen.
 const ready = !!state && state.key === key && !state.error && !!state.lesson && !!state.marking;
 const [entered, setEntered] = useState<string>();
 const enter = useCallback(() => setEntered(key), [key]);
 const lantern = slug === SET4 && test?.marked === true;
 const showEntry = lantern && ready && entered !== key && !state?.marking?.state.finished && !state?.marking?.state.answers.length;
 useEffect(() => { onReady?.(ready && !showEntry); }, [onReady, ready, showEntry]);
 // Never render the prior identity/class's payload while an effect cleanup is pending.
 if (!state || state.key !== key) return <section className="restricted-card" data-state="loading" aria-busy="true"><OrbitalLoader label={t.restrictedLoading}/></section>;
 const back = backTo && <Link className={state.error === 'not-ready' ? 'lf-btn restricted-back' : 'lf-btn lf-btn-main restricted-back'} data-cue="select" to={backTo}><span className="lf-btn-icon" aria-hidden="true"><ChevronLeft size={20} strokeWidth={2.25}/></span><span className="lf-btn-label"><Phrases text={t.restrictedBack}/></span></Link>;
 // Relief 19 Nov item 4: no silent switch to an unscored test; say so plainly and offer Try again beside the way back.
 if (state.error === 'not-ready') return <section className="restricted-card" data-state="not-ready" aria-labelledby={titleId}>
  <span className="restricted-card-icon" aria-hidden="true"><Hourglass size={28} strokeWidth={2.25}/></span>
  <h2 id={titleId}><Phrases text={t.restrictedNotReadyTitle}/></h2>
  <p role="alert"><Phrases text={t.restrictedNotReady}/></p>
  <div className="restricted-actions">
   <button type="button" className="lf-btn lf-btn-main restricted-retry" data-cue="select" onClick={() => setAttempt(n => n + 1)}><span className="lf-btn-icon" aria-hidden="true"><RotateCw size={20} strokeWidth={2.25}/></span><span className="lf-btn-label"><Phrases text={t.restrictedRetry}/></span></button>
   {back}
  </div>
 </section>;
 // R4 (Relief 18 Nov 12:48): its Thai lines wrap only between phrases (Phrases), never inside a word.
 // D5 (Relief 18 Nov 11:27): a closed test is a calm card that says what to do next and leads back to the class.
 if (state.error || !state.lesson || !state.marking) return <section className="restricted-card" data-state="closed" aria-labelledby={titleId}>
  <span className="restricted-card-icon" aria-hidden="true"><LockKeyhole size={28} strokeWidth={2.25}/></span>
  <h2 id={titleId}><Phrases text={t.restrictedClosedTitle}/></h2>
  <p role="alert"><Phrases text={t.restrictedUnavailable}/></p>
  {back}
 </section>;
 // No completion, reveal, reward or execution callbacks cross this boundary; marking only locks and marks choices on the server.
 if (showEntry) return <LanternEntry key={key} locale={locale} questions={state.marking.state.questions} onEnter={enter}/>;
 const player = <PyStepsPlayer key={key} lesson={state.lesson} locale={locale} initialCode={initialCode} onProgress={onProgress} topSlot={topSlot} marking={state.marking}
   examRoom={test && {
     set: test.set, languagePicker, pausedNote: t.restrictedUnscored,
     map: <Link to={hkicoAtlasLink(classId, slug)}>
       <ChevronLeft size={21} aria-hidden="true"/>{locale === 'th' ? 'แผนที่' : 'Map'}
     </Link>,
   }}
   renderTestResult={lantern ? result => <LanternResult locale={locale} {...result}/> : undefined}/>;
 return test?.marked === false ? <><p className="restricted-unscored" role="note">{t.restrictedUnscored}</p>{player}</> : player;
}
