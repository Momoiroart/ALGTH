import { useId, useMemo, useState } from 'react';
import { isCalm } from '@algorithmics/course-sdk';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import { nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { HarborDispatch } from '../harbor/HarborDispatch';
import { SELECTOR_STACKED, usePhone } from '../harbor/usePhone';
import { HarborSea, harborFleet, harborTall } from '../harbor/HarborSea';
import { useHarborScene, webglAvailable } from '../harbor/useHarborScene';
import { CourseChart } from './CourseChart';
import './course-destinations.css';

/**
 * The course selector (/learn/courses with no course picked): the course sea - live 3D islands in Full, the same chart
 * drawn in Lite, calm motion or a failed scene, readable rows on a phone - and the chosen course's story card. Every
 * course keeps one real link through the already-authorized course map; presentation only, never access or progress.
 */
/** Under this width the selector draws the harbour sea (the course chart's own sea needs more room). */
const PHONE_SEA = '(max-width: 499px)';

export function CourseDestinations({ courses, modules, lessons, classId, locale, t, kind, classes = [] }: {
  courses: CourseMap['courses']; modules: MapModule[]; lessons: MapLesson[];
  classId: string; locale: string; t: StudentCopy; kind?: (courseId: string) => string | undefined; classes?: CourseMap['classes'];
}) {
  // S1 Harbor (Owner #8735, Director 87524): the course selector itself opens first (3D in Full, its drawn chart in Lite,
  // rows on a phone), with the chosen course's story card beside it.
  const [chosen, setChosen] = useState('');
  const cardId = useId();
  const course = courses.find(item => item.id === chosen) ?? courses.find(item => item.id === nextLesson(lessons)?.courseId) ?? courses[0];
  const courseLessons = course ? lessons.filter(lesson => lesson.courseId === course.id) : [];
  const className = classes.find(item => item.id === classId)?.name;
  // QA #9233: on a phone the card is drawn first, so it is first in the document (keyboard order = what is seen).
  const phone = usePhone(SELECTOR_STACKED);
  // Director S1-COURSE-SELECTOR-A-89015: a phone draws the Lobby's harbour sea here too (real 3D in Full, every course an
  // island, the zig-zag past four), not a plain list; wider screens keep the course chart.
  const small = usePhone(PHONE_SEA);
  const prefs = useDevicePrefs();
  const still = prefs.reducedMotion || isCalm();
  const tall = harborTall(true, courses.filter(item => lessons.some(lesson => lesson.courseId === item.id)).length);
  const fleet = useMemo(() => harborFleet(courses, modules, lessons, tall), [courses, modules, lessons, tall]);
  const [view, setView] = useState<'map' | 'list'>('map');
  const island = fleet.find(item => item.course.id === course?.id) ?? fleet[0];
  const seaCourses = useMemo(() => fleet.map(item => ({ id: item.course.id, slug: item.course.slug })), [fleet]);
  const sea = useHarborScene({ lite: prefs.lite, active: small && view === 'map', courses: seaCourses, selected: island?.course.id ?? '', still, tall });
  const headingId = useId();
  const chart = small && island
    ? <HarborSea key="chart" headingId={headingId} cardId={cardId} fleet={fleet} chosen={island} onChoose={setChosen} view={view} onView={setView}
      sea={sea} tall={tall} t={t} locale={locale === 'th' ? 'th' : 'en'}/>
    : <CourseChart key="chart" courses={courses} lessons={lessons} classId={classId} locale={locale} t={t} kind={kind} focusDestinations onChoose={setChosen}/>;
  const card = course && <HarborDispatch key={`card-${course.id}`} id={cardId} course={course} lessons={courseLessons} modules={modules} className={className} classId={classId} t={t} kind={kind?.(course.id)} locale={locale}
    scene={small && !prefs.lite && webglAvailable()} still={still}/>;
  // The chart head names the selector ("Choose a course" + how to use it), so the section adds no second heading.
  return <section className="course-destinations course-selector" aria-label={t.chooseCourse}>
    <div className="course-selector-voyage">
      {/* Keyed siblings: crossing 720 px reorders them without remounting the card or the 3D chart (QA #9246). */}
      {phone ? [card, chart] : [chart, card]}
    </div>
  </section>;
}
