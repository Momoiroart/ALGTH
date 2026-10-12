import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, CheckCircle2, Compass, Lock, Sailboat } from 'lucide-react';
import { Link as MapLink } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { mapLink, nextLesson, type MapLesson, type MapModule } from '../courseMapModel';
import { moduleScene } from './learningScenes';
import { moduleStoryArt, moduleNarrativeKey } from './storyArt';
import { ChartChanges, chartUnits, type MapChange } from './model';
import './chart.css';

const changes = new ChartChanges();
/** The artwork and its caption occupy separate layout rows; neither can obscure the other. */
export function IslandChart({ modules, lessons, active, classId, courseId = '', learner, locale, t }: {
  modules: MapModule[]; lessons: MapLesson[]; active: string; classId: string; courseId?: string; learner: string; locale: string; friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  const units = chartUnits(modules, lessons);
  useEffect(() => { setChange(changes.observe(learner, classId, lessons)); }, [learner, classId, lessons]);
  return <section className="island-chart" aria-labelledby="island-chart-title">
    <header><div><h2 id="island-chart-title">{t.chartTitle}</h2><p>{t.chartGuide}</p></div><Compass size={36} strokeWidth={1.25} aria-hidden="true"/></header>
    <nav aria-label={t.unitsNav} className="island-route">
      <ol>{units.map((unit, index) => {
        const module = modules.find(module => module.id === unit.id)!;
        const source = lessons.filter(lesson => lesson.moduleId === unit.id);
        const scene = moduleScene(source.map(lesson => lesson.slug));
        const art = moduleStoryArt(unit.id, source.map(lesson => lesson.slug));
        const next = nextLesson(source);
        return <li key={unit.id} data-state={unit.state}>
          <MapLink className="island-stop" to={mapLink(classId, unit.id, courseId)} aria-current={active === unit.id ? 'page' : undefined}>
            <span className="module-illustration" data-scene={scene} aria-hidden="true">{art ? <img className="island-flat-art" src={art} width={1200} height={900} alt="" loading={index < 3 ? 'eager' : 'lazy'} draggable={false}/> : <Compass size={90} strokeWidth={1}/>}</span>
            <span className="island-caption">
              <span className="module-caption-heading"><span className="island-number" aria-hidden="true">{unit.state === 'done' ? <CheckCircle2 size={20}/> : index + 1}</span><strong>{module.title[locale] || module.title.en}</strong></span>
              <span className="module-caption-purpose">{t.moduleStories[moduleNarrativeKey(unit.id, source.map(lesson => lesson.slug))].purpose}</span>
              <span className="island-lesson-summary"><span>{t.courseDestinationLessons(unit.total)}</span><span>{t.doneOf(unit.done, unit.total)}</span></span>
              <span className="module-progress-track" style={{ '--module-completion': `${unit.total ? unit.done / unit.total * 100 : 0}%` } as CSSProperties} aria-hidden="true"><span/></span>
              <span className="module-first-stops"><b>{t.moduleTopics}</b>{source.slice(0,2).map(lesson => <span key={lesson.id}>{lesson.title[locale] || lesson.title.en || lesson.slug}</span>)}</span>
              <span className="module-caption-action">{unit.current ? <><Sailboat size={18} aria-hidden="true"/>{t.actionContinue}</> : unit.state === 'locked' ? <><Lock size={17} aria-hidden="true"/>{t.unitLocked}</> : <>{t.chartExplore}<ArrowRight size={18} aria-hidden="true"/></>}</span>
              {next && <span className="module-next-title">{t.moduleNextOpen}: {next.title[locale] || next.title.en}</span>}
            </span>
          </MapLink>
        </li>;
      })}</ol>
    </nav>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
  </section>;
}

export { LessonJourney as LessonPath, lessonPlate } from './LessonJourney';
