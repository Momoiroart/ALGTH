import { LearnerLink as Link } from './LearnerLink';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useParams, useSearchParams } from 'react-router';
import { ChevronLeft, Ellipsis } from 'lucide-react';
import { LessonTopBar, Skeleton } from '@algorithmics/ui';
import { paperFor } from '@algorithmics/posn/catalog';
import { hkicoAtlasLink } from './atlas/HkicoAtlasRedirect';
import { LessonLoading, lessonLoadingCopy } from '@algorithmics/posn/loading';
import { LessonSoundToggle } from '../shell/DevicePreferences';
import { TourHelp } from '../shell/PageTour';
import { useLanguagePicker, useTopbarSlot } from '../shell/TopbarSlot';
import { useAuth } from '../auth/AuthProvider';
import { useStudentCopy } from './copy';
import { backLink } from './courseMap';

/** HKICO lessons (and the fastx f150/f160 exam lessons) open in the rebuilt 3-zone screen with the kit's top bar.
 * The supplied-paper UUID routes (SET 6–7 and the nine HKICO sets) also reserve this frame before their rows load. */
export const HKICO_LESSON = /^(hkico-|f160|f150|f1800000-0000-4000-8000-00000000000[67]$|f1810000-0000-4000-8000-00000000[123]00\d$)/;

/** The kit bar's More (sound, the tour and, on a phone, the language: student.css), one menu for the waiting bar and the
 *  lesson's own, so the bar keeps its shape when the lesson lands. `language`: an HKICO kit bar, which hides the app bar's
 *  right end on a phone. */
export function LessonMore({ language }: { language: boolean }) {
  const t = useStudentCopy(); const languagePicker = useLanguagePicker();
  return <details className="lesson-more"><summary aria-label={t.lessonMore} data-cue="select"><Ellipsis size={22} strokeWidth={2.25} aria-hidden="true"/></summary><div><LessonSoundToggle/><TourHelp lesson/>{language && languagePicker && <div className="lesson-more-language">{languagePicker}</div>}</div></details>;
}

/**
 * P1-B: an HKICO lesson that is not on screen yet. The kit's top bar is already there (Exit lesson works, the title is a
 * shimmer bar that says what is loading, More works), in the app bar at every width as the lesson's own bar will be
 * (Relief 14 Nov P1 re-gate #5: at 375 and 768 the wait showed the app header over a back-only bar, ~128 px, then jumped
 * to the 56 px kit bar), and under it the lesson's 3-zone frame (LessonLoading frame). Nothing here saves or claims a save.
 * It is not in the lesson's own chunk, so the same frame shows from the first paint: while the sign-in is read, while the
 * lesson's chunk comes and while its row is read (Relief 14 Nov P1 #5: plain words, then a lone loader, then a jump of 0.15
 * when the app bar shrank to the lesson's bar). The lesson then lands in the place the frame held.
 */
export function LessonWaiting({ lessonId }: { lessonId: string }) {
  const auth = useAuth(); const t = useStudentCopy(); const [params] = useSearchParams();
  const topbar = useTopbarSlot();
  const words = lessonLoadingCopy[auth.locale];
  // Both the route and the lesson query pass through here. Test papers have no desert stage.
  const paper = paperFor(lessonId);
  const atlasClass = useLocation().state?.atlasClass;
  const back = paper ? hkicoAtlasLink(params.get('class') ?? (typeof atlasClass === 'string' ? atlasClass : ''), paper.slug)
    : backLink(undefined, params.get('class') ?? '', lessonId, { course: params.get('course'), unit: params.get('unit') });
  const header = <LessonTopBar label={t.lessonBar}
    start={<><Link className="kit-exit" to={back}><ChevronLeft size={22} strokeWidth={2.25} aria-hidden="true"/><span className="kit-exit-label">{t.exitLesson}</span></Link><div className="kit-lesson-title" data-loading=""><Skeleton shape="text" lines={1} label={words.loadingTitle}/></div></>}
    steps={<div className="lesson-steps"/>} end={<LessonMore language/>}/>;
  return <div className="lesson-page" data-tour-course="trace" data-lesson-opening aria-busy="true">{topbar ? createPortal(header, topbar) : header}<LessonLoading locale={auth.locale} frame={!paper}/></div>;
}

/**
 * The lesson route's wait before the lesson page itself runs (sign-in being read, the lesson's chunk on its way): an HKICO
 * lesson's address already says what it is, so it gets its frame at once; any other lesson keeps the plain wait.
 */
export function LessonOpening({ fallback }: { fallback: ReactNode }) {
  const { lessonId = '' } = useParams();
  return HKICO_LESSON.test(lessonId) ? <LessonWaiting key={lessonId} lessonId={lessonId}/> : fallback;
}
