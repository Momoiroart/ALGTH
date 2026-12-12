// Owner #7242 ("one lack is Course switcher is still drop down listed") and #11777 Q3 ก: every course the learner has,
// as a row of picture cards. A card wears its course's Lobby banner still (Lite picture of the same scene) when the
// Lobby has one (Coding Knight, Mars, HKICO); other courses wear their course cover. Phones: one row that scrolls
// sideways and snaps. The class rides along. Links, so Back/Forward, a new tab and a direct link all work.
import { useEffect, useRef } from 'react';
import { Check, Compass } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { countLessons, mapLink, type CourseMap, type MapLesson } from '../courseMapModel';
import { courseCoverArt } from '../assets/assetRegistry';
import { expansionFor } from '../atlas/expansion';
import { isDesertCourse } from '../chart/desertPlaces';

const lobbyStills = import.meta.glob<string>('../harbor/assets/course-*-wide.webp', { eager: true, query: '?url', import: 'default' });
/** The Lobby banner still for a course, the cover art otherwise. */
export function courseCardArt(slug: string) {
  const key = slug === 'coding-knight' ? 'ck-overlook' : slug === 'mars' ? 'mars' : isDesertCourse(slug) ? 'hkico' : undefined;
  return (key && lobbyStills[`../harbor/assets/course-${key}-wide.webp`]) || courseCoverArt(slug);
}

type Course = CourseMap['courses'][number];
export function CourseCards({ courses, current, unit, lessons, classId, lang, t, id, onPick }: {
  courses: Course[]; current: string; unit: string; lessons: MapLesson[]; classId: string; lang: 'th' | 'en'; t: StudentCopy; id: string;
  /** A course card was used (ends its first-time tutorial). */
  onPick?: () => void;
}) {
  const rail = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = rail.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (list && active && list.scrollWidth > list.clientWidth) {
      // Move only this rail. Scrolling the whole page would hide the header on a phone.
      const box = active.getBoundingClientRect(), bounds = list.getBoundingClientRect();
      if (box.right > bounds.right) list.scrollLeft += box.right - bounds.right + 2;
      else if (box.left < bounds.left) list.scrollLeft -= bounds.left - box.left + 2;
    }
  }, [current, courses.length]);
  if (courses.length < 2) return null;
  return <nav className="quest-courses" aria-labelledby={`${id}-title`} data-count={courses.length}>
    <h2 id={`${id}-title`} className="quest-section-title">{t.questCourseCards}</h2>
    <ul ref={rail}>
      {courses.map(course => {
        const here = course.id === current;
        const art = courseCardArt(course.slug);
        const c = countLessons(lessons.filter(lesson => lesson.courseId === course.id));
        const papers = expansionFor(course, '') === 'hkico';
        const name = papers || course.slug === 'hkico-python' ? t.questScholarRoad : course.title[lang] || course.title.en || course.slug;
        return <li key={course.id}>
          <Link className="quest-course-card" to={mapLink(classId, here ? unit : '', course.id)} replace={here} aria-current={here ? 'page' : undefined} data-course={course.slug} data-cue="select" onClick={here ? undefined : onPick}>
            {art ? <img src={art} alt="" width={240} height={100} loading="lazy" draggable={false}/> : <span className="quest-course-placeholder" aria-hidden="true"><Compass size={24}/></span>}
            <span className="quest-course-copy">
              <strong>{name}</strong>
              <small>{here ? <><Check size={14} strokeWidth={3} aria-hidden="true"/>{t.questCourseHere}</> : t.questCourseLessons(c.completed, c.total)}</small>
            </span>
          </Link>
        </li>;
      })}
    </ul>
  </nav>;
}
