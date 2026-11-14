import { LearnerLink as Link } from './LearnerLink';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { LessonTopBar, Skeleton } from '@algorithmics/ui';
import { LessonLoading, lessonLoadingCopy } from '@algorithmics/posn/loading';
import { useTopbarSlot, useWide } from '../shell/TopbarSlot';
import { useAuth } from '../auth/AuthProvider';
import { useStudentCopy } from './copy';
import { backLink } from './courseMap';

/** HKICO lessons (and the fastx f150/f160 exam lessons) open in the rebuilt 3-zone screen with the kit's top bar. */
export const HKICO_LESSON = /^(hkico-|f160|f150)/;

/**
 * P1-B: an HKICO lesson that is not on screen yet. The kit's top bar is already there (Exit lesson works, the title is a
 * shimmer bar that says what is loading), in the app bar from 1024 px as the lesson's own bar will be, and under it the
 * lesson's 3-zone frame (LessonLoading frame). Nothing here saves or claims a save.
 * It is not in the lesson's own chunk, so the same frame shows from the first paint: while the sign-in is read, while the
 * lesson's chunk comes and while its row is read (Relief 14 Nov P1 #5: plain words, then a lone loader, then a jump of 0.15
 * when the app bar shrank to the lesson's bar). The lesson then lands in the place the frame held.
 */
export function LessonWaiting({ lessonId }: { lessonId: string }) {
  const auth = useAuth(); const t = useStudentCopy(); const [params] = useSearchParams();
  const topbar = useTopbarSlot(); const wide = useWide();
  const words = lessonLoadingCopy[auth.locale];
  const back = backLink(undefined, params.get('class') ?? '', lessonId, { course: params.get('course'), unit: params.get('unit') });
  const header = <LessonTopBar label={t.lessonBar}
    start={<><Link className="kit-exit" to={back}><ChevronLeft size={22} strokeWidth={2.25} aria-hidden="true"/><span className="kit-exit-label">{t.exitLesson}</span></Link><div className="kit-lesson-title" data-loading=""><Skeleton shape="text" lines={1} label={words.loadingTitle}/></div></>}
    steps={<div className="lesson-steps"/>}/>;
  return <div className="lesson-page" data-tour-course="trace" data-lesson-opening aria-busy="true">{topbar && wide ? createPortal(header, topbar) : header}<LessonLoading locale={auth.locale} frame/></div>;
}

/**
 * The lesson route's wait before the lesson page itself runs (sign-in being read, the lesson's chunk on its way): an HKICO
 * lesson's address already says what it is, so it gets its frame at once; any other lesson keeps the plain wait.
 */
export function LessonOpening({ fallback }: { fallback: ReactNode }) {
  const { lessonId = '' } = useParams();
  return HKICO_LESSON.test(lessonId) ? <LessonWaiting key={lessonId} lessonId={lessonId}/> : fallback;
}
