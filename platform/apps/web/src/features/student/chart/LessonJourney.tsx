import { useState, type CSSProperties } from 'react';
import { ArrowRight, Box, Braces, Check, CheckCircle2, Coins, Compass, DoorOpen, Flag, Grid2X2, Lock, Navigation, Package, Palette, Repeat2, Sailboat, Save, TrainFront } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink } from '../LearnerLink';
import { lessonLink, nextLesson, type MapLesson } from '../courseMapModel';
import { learningScene } from './learningScenes';
import { ModuleStory } from './ModuleStory';
import { lessonWaypointArt } from '../assets/assetRegistry';
import './lesson-journey.css';

type Friend = 'wun' | 'tumtum' | 'tao';
export { lessonPlate } from './learningArt';

// Waypoints describe the lesson's actual activity; a whole island and host need not repeat at every stop.
function waypoint(slug: string) {
  if (['leaderstats-coins', 'reward-module'].includes(slug)) return Coins;
  if (['load-score', 'save-score'].includes(slug)) return Save;
  if (['module-tools', 'return-value'].includes(slug)) return Package;
  if (slug === 'color-table') return Palette;
  if (slug === 'teleport-pad') return Navigation;
  if (slug === 'touch-gate' || slug === 'kill-brick') return DoorOpen;
  if (['call-a-function', 'use-a-variable', 'if-solid'].includes(slug)) return Braces;
  const scene = learningScene(slug);
  return scene === 'garden' ? Grid2X2 : scene === 'train' ? TrainFront : scene === 'meadow' || slug === 'loop-bridge' ? Repeat2 : scene === 'bridge' ? Box : Compass;
}

/** Grid placement and connectors share the same snake order at each breakpoint. */
function place(index: number, columns: number) {
  const row = Math.floor(index / columns);
  const column = row % 2 ? columns - 1 - index % columns : index % columns;
  return { row: row + 1, column: column + 1, turn: index % columns === columns - 1, reverse: row % 2 === 1 };
}

function RouteSegment({ columns, index, completed }: { columns: number; index: number; completed: boolean }) {
  const position = place(index, columns);
  return <svg className={`trail-connector trail-connector-${columns}`} data-turn={position.turn || undefined}
    data-reverse={position.reverse || undefined} data-completed={completed || undefined}
    viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={columns === 1 ? (index % 2 ? 'M 64 0 C 92 38 8 62 36 100' : 'M 36 0 C 8 38 92 62 64 100') :
      position.turn ? (position.reverse ? 'M 50 0 C 4 35 4 65 50 100' : 'M 50 0 C 96 35 96 65 50 100') :
        'M 0 50 C 34 18 66 82 100 50'} vectorEffect="non-scaling-stroke"/>
  </svg>;
}

export function LessonJourney({ lessons, classId, locale, t, kind }: {
  lessons: MapLesson[]; classId: string; locale: string; friend: Friend; t: StudentCopy;
  kind: (courseId: string) => string | undefined; currentId?: string;
}) {
  const [explained, setExplained] = useState('');
  const labels = { mastered: t.stateMastered, completed: t.stateCompleted, current: t.stateCurrent, ready: t.stateReady, locked: t.stateLocked };
  const actions = { mastered: t.actionReview, completed: t.actionReview, current: t.actionContinue, ready: t.actionStart, locked: t.chartWhyLocked };
  const finished = (lesson: MapLesson) => lesson.state === 'completed' || lesson.state === 'mastered';
  // A global next lesson can belong to another module. Keep this route aligned with its story CTA.
  const routeCurrentId = nextLesson(lessons)?.id;

  return <section className="lesson-journey" aria-label={t.pathTitle}>
    <ModuleStory lessons={lessons} classId={classId} locale={locale} t={t} kind={kind}/>
    <header className="trail-caption"><Compass size={32} strokeWidth={1.5} aria-hidden="true"/><div><h3>{t.pathTitle}</h3><p>{t.journeyGuide}</p></div></header>
    <ol className="lesson-grid lesson-path trail-route" aria-label={t.pathTitle}>
      {lessons.map((lesson, index) => {
        const locked = lesson.state === 'locked';
        const current = routeCurrentId === lesson.id && !locked;
        const last = index === lessons.length - 1;
        const desktop = place(index, 3), tablet = place(index, 2);
        const hintId = `lesson-lock-${lesson.id}`;
        const scene = learningScene(lesson.slug), Waypoint = waypoint(lesson.slug), art = lessonWaypointArt(lesson.slug);
        const step = <>
          <span className="trail-island" data-scene={scene} aria-hidden="true">
            {art ? <img className="trail-waypoint-art" src={art} width={160} height={160} alt="" loading={index < 3 ? 'eager' : 'lazy'} draggable={false}/> : <span className="trail-waypoint"><Waypoint size={46} strokeWidth={1.5}/></span>}
            <span className="trail-number">{finished(lesson) ? <Check size={22} strokeWidth={3}/> : locked ? <Lock size={19}/> : index + 1}</span>
            {last && <span className="trail-finish-flag"><Flag size={24} strokeWidth={1.8}/></span>}
          </span>
          <span className="trail-stop-copy">
            <span className="trail-step-count">{t.pathStep(index + 1, lessons.length)}</span>
            <strong className="lesson-title">{lesson.title[locale] || lesson.title.en || lesson.slug}</strong>
            <span className="trail-stop-state">{finished(lesson) ? <CheckCircle2 size={15} aria-hidden="true"/> : locked ? <Lock size={14} aria-hidden="true"/> : current ? <Sailboat size={16} aria-hidden="true"/> : null}{current ? t.chartBoat : labels[lesson.state]}</span>
            <span className="lesson-action">{actions[lesson.state]}{!locked && <ArrowRight size={17} aria-hidden="true"/>}</span>
          </span>
        </>;
        return <li key={lesson.id} data-state={lesson.state} data-current={current || undefined} data-side={index % 2 ? 'right' : 'left'}
          style={{ '--trail-column': desktop.column, '--trail-row': desktop.row, '--trail-tablet-column': tablet.column, '--trail-tablet-row': tablet.row } as CSSProperties}>
          {!last && <>{[3, 2, 1].map(columns => <RouteSegment key={columns} columns={columns} index={index} completed={finished(lesson)}/>)}</>}
          {locked ? <button type="button" className="lesson-tile lesson-lock trail-stop" data-state="locked" aria-describedby={explained === lesson.id ? hintId : undefined}
            aria-expanded={explained === lesson.id} onClick={() => setExplained(value => value === lesson.id ? '' : lesson.id)}>{step}</button> :
            <LearnerLink className="lesson-tile trail-stop" data-state={lesson.state} aria-current={current ? 'step' : undefined}
              lessonKind={kind(lesson.courseId)} data-cue="select" to={lessonLink(lesson.id, classId, lesson)}>{step}</LearnerLink>}
          {locked && explained === lesson.id && <p className="lesson-lock-hint trail-lock-note" id={hintId} role="status">{t.notOpen}</p>}
        </li>;
      })}
    </ol>
    {lessons.length > 0 && <footer className="trail-end"><Flag size={17} aria-hidden="true"/><span>{t.journeyEnd}</span></footer>}
  </section>;
}
