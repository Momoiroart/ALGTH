import type { CSSProperties } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { Link as MapLink } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { RevisedFriendArt } from '../../auth/journey/RevisedFriendArt';
import { countLessons, mapLink, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import meadow from '../../auth/journey/assets/props-r3/maps/meadow.webp?url';
import garden from '../../auth/journey/assets/props-r3/maps/garden.webp?url';
import train from '../../auth/journey/assets/props-r3/maps/train.webp?url';
import beacon from '../../auth/journey/assets/props-r3/maps/beacon.webp?url';
import dock from '../../auth/journey/assets/props-r3/maps/dock.webp?url';
import './course-destinations.css';

const destinations = {
  luau: { plate: garden, farPlate: beacon, friend: 'tumtum', tone: 'garden' },
  posn: { plate: train, farPlate: meadow, friend: 'tao', tone: 'harbour' },
  other: { plate: dock, farPlate: meadow, friend: 'wun', tone: 'garden' },
} as const;

/** These are routes through the already-authorized course map, never course enrolment controls. */
export function CourseDestinations({ courses, modules, lessons, classId, locale, t }: {
  courses: CourseMap['courses']; modules: MapModule[]; lessons: MapLesson[];
  classId: string; locale: string; t: StudentCopy;
}) {
  return <section className="course-destinations" aria-labelledby="course-destinations-title">
    <header className="course-destinations-heading">
      <div><h2 id="course-destinations-title">{t.chooseCourse}</h2><p>{t.chooseCourseGuide}</p></div>
      <Compass className="course-destinations-compass" size={48} strokeWidth={1.25} aria-hidden="true"/>
    </header>
    <ul className="course-destinations-grid">
      {courses.map(course => {
        const art = course.slug === 'luau' ? destinations.luau : course.slug === 'posn' ? destinations.posn : destinations.other;
        const source = lessons.filter(lesson => lesson.courseId === course.id);
        const counts = countLessons(source);
        const moduleCount = modules.filter(module => module.courseId === course.id && source.some(lesson => lesson.moduleId === module.id)).length;
        const title = course.title[locale] ?? course.title.en;
        return <li key={course.id}>
          <MapLink className="course-destination" data-tone={art.tone} to={mapLink(classId, '', course.id)}>
            <span className="course-destination-scene" aria-hidden="true">
              <svg className="course-destination-water" viewBox="0 0 560 310" preserveAspectRatio="xMidYMid slice" fill="none">
                <path d="M-30 234C48 182 96 252 165 212S260 166 346 202S471 257 601 178"/>
                <path d="M-24 265C61 221 114 286 191 245S289 203 377 238S513 271 584 239"/>
                <path className="course-destination-voyage" d="M65 220C22 145 117 45 255 98S443 178 477 67"/>
              </svg>
              <img className="course-destination-far" src={art.farPlate} alt="" width={768} height={768} draggable={false}/>
              <img className="course-destination-island" src={art.plate} alt="" width={768} height={768} draggable={false}/>
              <RevisedFriendArt className="course-destination-friend" friend={art.friend}/>
              <span className="course-destination-marker"><Compass size={22} strokeWidth={1.75}/></span>
            </span>
            <span className="course-destination-content">
              <span className="course-destination-title">{title}</span>
              <span className="course-destination-details">
                <span>{t.courseDestinationModules(moduleCount)}</span>
                <span>{t.courseDestinationLessons(counts.total)}</span>
              </span>
              <span className="course-destination-progress">
                <span className="course-destination-track" style={{ '--course-completion': `${counts.total ? counts.completed / counts.total * 100 : 0}%` } as CSSProperties} aria-hidden="true"><span/></span>
                <span>{t.doneOf(counts.completed, counts.total)}</span>
              </span>
              <span className="course-destination-action">{t.courseDestinationOpen}<ArrowRight size={21} aria-hidden="true"/></span>
            </span>
          </MapLink>
        </li>;
      })}
    </ul>
  </section>;
}
