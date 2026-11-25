import type { CSSProperties } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { Link as MapLink } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { countLessons, mapLink, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { courseStoryArt } from './storyArt';
import './course-destinations.css';

/**
 * The course quest board (the Owner 13 Oct, R15: "magical quest-paper course board"): one parchment notice pinned to a
 * wooden board per course. Each notice is still the one real link through the already-authorized course map, never a
 * course enrolment control; its art, words and progress are the same as before, only presented as a quest.
 */
export function CourseDestinations({ courses, modules, lessons, classId, locale, t }: {
  courses: CourseMap['courses']; modules: MapModule[]; lessons: MapLesson[];
  classId: string; locale: string; t: StudentCopy;
}) {
  return <section className="course-destinations" aria-labelledby="course-destinations-title">
    <header className="course-destinations-heading">
      <span className="quest-board-plaque"><h2 id="course-destinations-title">{t.chooseCourse}</h2></span>
      <p>{t.chooseCourseGuide}</p>
    </header>
    <ul className="course-destinations-grid">
      {courses.map(course => {
        const theme = course.slug === 'luau' || course.slug === 'posn' ? course.slug : course.slug === 'coding-knight' ? 'knight' : 'other';
        const source = lessons.filter(lesson => lesson.courseId === course.id);
        const counts = countLessons(source);
        const moduleCount = modules.filter(module => module.courseId === course.id && source.some(lesson => lesson.moduleId === module.id)).length;
        const title = course.title[locale] ?? course.title.en;
        const art = courseStoryArt(theme);
        return <li key={course.id}>
          <MapLink className="course-destination" data-tone={theme === 'posn' ? 'harbour' : theme === 'knight' ? 'lantern' : 'garden'} to={mapLink(classId, '', course.id)}>
            <span className="quest-pin" aria-hidden="true"/>
            <span className="quest-stamp">{t.questNotice}</span>
            <span className="course-destination-scene" data-course-scene={theme} aria-hidden="true">
              {art ? <img className="course-story-illustration" src={art} alt="" width={1600} height={1000} draggable={false}/> : <Compass className="course-neutral-art" size={120} strokeWidth={1}/>}
            </span>
            <span className="course-destination-content">
              <span className="course-destination-heading"><span className="course-destination-title">{title}</span><span className="course-destination-action">{t.courseDestinationOpen}<ArrowRight size={20} aria-hidden="true"/></span></span>
              <span className="course-destination-summary">{t.courseSceneSummary[theme]}</span>
              <span className="course-destination-details">
                <span>{t.courseDestinationModules(moduleCount)}</span>
                <span>{t.courseDestinationLessons(counts.total)}</span>
              </span>
              <span className="course-destination-progress">
                <span className="course-destination-track" style={{ '--course-completion': `${counts.total ? counts.completed / counts.total * 100 : 0}%` } as CSSProperties} aria-hidden="true"><span/></span>
                <span>{t.doneOf(counts.completed, counts.total)}</span>
              </span>
            </span>
          </MapLink>
        </li>;
      })}
    </ul>
  </section>;
}
