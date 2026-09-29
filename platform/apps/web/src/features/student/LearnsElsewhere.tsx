// Where the lessons are when a class learns on learn.algonova.id (ops-first Phase 1: such a class has no courses or
// lesson access here, K7). Student Home and My lessons show the whole note instead of "a lesson is coming"; the family
// page uses the link. courseMap.test.ts renders them.
import { useId } from 'react';
import { ExternalLink, Globe2 } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import { learnsElsewhere, type CourseMap } from './courseMapModel';
import './elsewhere.css';

export const ALGONOVA_URL = 'https://learn.algonova.id/';

/** A link out to learn.algonova.id. It opens a new tab and says so to screen readers as well. */
export function AlgonovaLink({ label, newTab }: { label: string; newTab: string }) {
  return <a className="algonova-link" href={ALGONOVA_URL} target="_blank" rel="noopener noreferrer">{label}<ExternalLink size={16} aria-hidden="true"/><span className="elsewhere-sr"> ({newTab})</span></a>;
}

export function LearnsElsewhere({ t }: { t: StudentCopy }) {
  const title = useId();
  return <section className="learns-elsewhere" aria-labelledby={title}>
    <Globe2 size={40} aria-hidden="true"/>
    <h2 id={title}>{t.elsewhereTitle}</h2>
    <p>{t.elsewhereBody}</p>
    <AlgonovaLink label={t.elsewhereLink} newTab={t.newTab}/>
  </section>;
}

/** Home with no lesson to show: where the lessons are when every class learns on learn.algonova.id, else the usual
 * "a lesson is coming" (the same markup as DataState's empty state). */
export function EmptyCourseMap({ map, t }: { map: Pick<CourseMap, 'classes' | 'elsewhere' | 'lessons'>; t: StudentCopy }) {
  return learnsElsewhere(map) ? <LearnsElsewhere t={t}/> : <div className="data-state" role="status"><p>{t.noLessons}</p></div>;
}
