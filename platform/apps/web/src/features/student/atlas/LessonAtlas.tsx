import { useId, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowRight, ChevronLeft, Lock } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink } from '../LearnerLink';
import { lessonLink, mapLink, nextLesson, type MapLesson } from '../courseMapModel';
import { SELECTOR_STACKED, usePhone } from '../harbor/usePhone';
import { atlasSizes, done, routePath, type AtlasWorld } from './atlasWorlds';
import './lesson-atlas.css';

type Props = {
  world: AtlasWorld;
  lessons: MapLesson[];
  classId: string;
  locale: string;
  t: StudentCopy;
  kind?: string;
  calm: boolean;
};

export function LessonAtlas({ world, lessons, classId, locale, t, kind, calm }: Props) {
  const [params, setParams] = useSearchParams();
  const cardId = useId();
  const mode = usePhone(SELECTOR_STACKED) ? 'phone' : 'wide';
  const [width, height] = atlasSizes[mode];
  const lang = locale === 'th' ? 'th' : 'en';
  const stops = world.stops.flatMap(stop => {
    const lesson = lessons.find(item => item.slug === stop.slug);
    return lesson ? [{ stop, lesson }] : [];
  });
  const next = nextLesson(lessons);
  const selected = stops.find(item => item.stop.slug === params.get('stop'))
    ?? stops.find(item => item.lesson.id === next?.id)
    ?? stops.find(item => done(item.lesson)) ?? stops[0];
  if (!selected) return null;
  const { lesson, stop } = selected;
  const progress = lessons.filter(done).length;
  const state = (item: MapLesson) => done(item) ? t.questStateDone
    : item.state === 'locked' ? t.questStateLocked : item.state === 'current' ? t.questStateCurrent : t.questStateReady;
  function select(slug: string) {
    const query = new URLSearchParams(params);
    query.set('stop', slug);
    setParams(query, { replace: true, preventScrollReset: true });
  }
  const back = mapLink(classId, lesson.moduleId, lesson.courseId);
  return <section className="lesson-atlas" data-atlas={world.key} data-layout={mode} data-calm={calm || undefined}
    aria-labelledby={cardId + '-world'}>
    {mode === 'wide' && <svg className="atlas-compass" viewBox="0 0 100 100" aria-hidden="true">
      <path fill="currentColor" d="M50 99 43 57 1 50 43 43 50 1 57 43 99 50 57 57Z"/>
      <path fill="currentColor" d="M26 26 50 41 74 26 59 50 74 74 50 59 26 74 41 50Z"/>
      <path fill="var(--map-lamp)" d="M50 1 57 50H43Z"/><circle cx="50" cy="50" r="6" fill="var(--paper)"/>
    </svg>}
    <header className="atlas-key">
      <LearnerLink to={back} state={{ atlasLesson: lesson.id }} data-cue="select">
        <ChevronLeft aria-hidden="true" size={20}/>{mode === 'phone' ? t.atlasBackShort : t.atlasBack}
      </LearnerLink>
      <h1 id={cardId + '-world'}>{t.questWorlds[world.key].name}</h1>
      <p>{t.questModuleNumber(world.key === 'ck-m1' ? 1 : 2)} · {mode === 'phone'
        ? t.questLessonsDone(progress, lessons.length) : t.questProgress(progress, lessons.length, progress)}</p>
    </header>
    <div className="atlas-field">
      <img className="atlas-plate" src={world.plates[mode]} alt="" draggable={false} width={width} height={height}/>
      <svg className="atlas-trails" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {stops.slice(1).map(({ stop }, index) => {
          const prev = stops[index]!;
          const path = routePath(mode, prev.stop, stop);
          return <g key={stop.slug} data-cleared={done(prev.lesson)}>
            <path d={path} className="atlas-bank"/><path d={path} className="atlas-line"/><path d={path} className="atlas-dashes"/>
          </g>;
        })}
      </svg>
      <ol className="atlas-stops" aria-label={t.pathTitle}>
        {stops.map(({ stop: point, lesson: item }) => {
          const [x, y] = point[mode];
          const active = item.id === lesson.id;
          const { still, completed, Active } = point.art;
          const position: CSSProperties = { left: `${x * 100 / width}%`, top: `${y * 100 / height}%` };
          return <li key={item.id} style={position} data-stop={point.slug} data-state={item.state}>
            <button type="button" className="atlas-pin" aria-pressed={active} aria-controls={cardId} data-cue="select"
              onClick={() => select(point.slug)}>
              <span className="atlas-site" aria-hidden="true">
                <img src={done(item) && completed ? completed : still} alt="" draggable={false} width={240} height={260}/>
                {active && !calm && Active && <Active lesson={item}/>}
              </span>
              <span className="atlas-tag">
                <span className="atlas-number">{point.number}</span>
                <strong>{point.title[lang]}</strong>
                <span className="atlas-state">{state(item)}</span>
              </span>
            </button>
          </li>;
        })}
      </ol>
    </div>
    <section className="atlas-card" id={cardId} aria-labelledby={cardId + '-title'}>
      <div aria-live="polite" aria-atomic="true">
        <p className="atlas-status">{t.questLessonLine(stop.number, state(lesson))}
          {mode === 'phone' && !done(lesson) && lesson.state !== 'locked' && <span> · {t.questReward}</span>}
        </p>
        <h2 id={cardId + '-title'}>{stop.title[lang]}</h2>
        <p className="atlas-goal">{stop.goal[lang]}</p>
        {mode === 'wide' && !done(lesson) && lesson.state !== 'locked' && <p className="atlas-reward">{t.questReward}</p>}
      </div>
      {lesson.state === 'locked'
        ? <p className="atlas-locked" role="status"><Lock size={17} aria-hidden="true"/>{t.notOpen}</p>
        : <LearnerLink className="atlas-start" to={lessonLink(lesson.id, classId, lesson)} data-cue="select" lessonKind={kind}>
          {done(lesson) ? t.actionReview : lesson.state === 'current' ? t.continueQuest : t.startQuest}
          <ArrowRight size={18} aria-hidden="true"/>
        </LearnerLink>}
    </section>
  </section>;
}
