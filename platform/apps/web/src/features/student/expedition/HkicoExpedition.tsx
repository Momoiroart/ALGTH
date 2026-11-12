// P2 + P10 (Owner 13 Nov GO): an HKICO course page a Grade 5 learner reads in seconds. On top, where Pong is and the one
// next action; then the route, stop by stop, each lesson with its game, who is in it and its state in words; then the
// badges the finished lessons earn. The 3D desert map stays one tap away (Owner 28 and 30 Oct: keep the scenery).
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Award, Check, ChevronDown, Circle, CircleEllipsis, ClipboardCheck, Flag, Play, Flame, ScrollText, Droplets, Footprints, Gamepad2, Hammer, Lock, Map as MapIcon, MapPin, PawPrint, Sailboat, Star, Tent, Trophy, Wrench } from 'lucide-react';
import { BadgeTile, ProgressRoute } from '@algorithmics/ui';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink } from '../LearnerLink';
import { IslandChart } from '../chart/IslandChart';
import type { DesertPlace } from '../chart/desertPlaces';
import { lessonLink, type MapLesson, type MapModule } from '../courseMapModel';
import { expedition, isDone, type ExpeditionBadge, type ExpeditionStop, type RouteLesson, type StopState } from './expeditionModel';
import './expedition.css';

const PLACE_ICON: Record<DesertPlace, typeof Flame> = { camp: Flame, tent: Tent, oasis: Droplets, workshop: Hammer, yard: Sailboat };
// A stop passed but not finished has its own picture (Relief 05:23 review 4): not the empty circle of a stop ahead.
const stopIcon = (state: StopState) => state === 'done' ? <Check size={18} strokeWidth={3}/> : state === 'now' ? <MapPin size={18}/> : state === 'behind' ? <CircleEllipsis size={18}/> : <Circle size={18}/>;
const stopWords = (t: StudentCopy['exp'], state: StopState) =>
  state === 'done' ? t.stopDone : state === 'now' ? t.stopNow : state === 'behind' ? t.stopBehind : t.stopAhead;

export function HkicoExpedition({ modules, lessons, classId, courseId, courseSlug, unit, kind, learner, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; classId: string; courseId: string; courseSlug: string;
  /** ?unit= from a home card or the back button: that stop opens and takes focus. */
  unit: string; kind: (courseId: string) => string | undefined;
  learner: string; locale: string; friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const e = t.exp;
  const trip = useMemo(() => expedition(modules, lessons, locale), [modules, lessons, locale]);
  const [mapOpen, setMapOpen] = useState(false);
  const unitStop = useRef<HTMLElement>(null);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    // Opened from lower down the course list, the page would keep that scroll and hide where Pong is: start at the card.
    if ((card.current?.getBoundingClientRect().top ?? 0) < 0) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!unit) return;
    // ?unit= (back from a lesson, a home card): that stop opens, but the card and its main button stay in view (Relief 05:23
    // review 1). Focus goes to the main button; with none (nothing open yet), to the stop, without scrolling the card away.
    const target = card.current?.querySelector<HTMLElement>('[data-main-action]') ?? unitStop.current;
    target?.focus({ preventScroll: true });
  }, [unit]);
  const place = (value: DesertPlace) => t.desertPlaces[value];
  const nowStop = trip.stops[trip.now];
  const main = trip.main;
  const mainLabel = main && (main.kind === 'continue' ? e.continue(main.lesson.number) : main.kind === 'start' ? e.start(main.lesson.number) : e.review(main.lesson.number));
  const allDone = trip.total > 0 && trip.done === trip.total;
  const earned = trip.badges.filter(badge => badge.earned).length;
  return <div className="exp">
    <section className="exp-card" aria-labelledby="exp-where" ref={card}>
      <img className="exp-pong" src={PONG_PORTRAIT} width={112} height={112} alt="" draggable={false}/>
      <div className="exp-card-body">
        <h2 className="exp-where" id="exp-where">
          {nowStop && <span className="exp-where-stop">{e.whereStop(nowStop.number, trip.stops.length, place(nowStop.place))}</span>}
          {nowStop && main && ' '}
          {main && <span className="exp-where-lesson">{e.whereLesson(main.lesson.number, trip.total)}</span>}
        </h2>
        {main && <p className="exp-next">
          <span className="exp-next-label">{main.kind === 'review' ? e.lastLabel : e.nextLabel}</span>
          <span className="exp-next-game">{gameTitle(main.lesson, locale)}</span>
        </p>}
        {(!main || main.kind === 'review') && <p className="exp-note">{allDone ? e.allDone : e.waiting}</p>}
        <ProgressRoute label={e.routeLabel} stops={trip.stops.map(stop => ({ key: stop.module.id, name: place(stop.place), state: stop.state, stateLabel: stopWords(e, stop.state), icon: stopIcon(stop.state) }))}/>
        <p className="exp-count">{t.lessonsDoneOf(trip.done, trip.total)}</p>
        {main && mainLabel && <LearnerLink className="lf-btn lf-btn-main exp-main" data-main-action="" to={lessonLink(main.lesson.id, classId, main.lesson)} lessonKind={kind(main.lesson.courseId)}>
          {mainLabel}
        </LearnerLink>}
      </div>
    </section>

    <section className="exp-route" aria-labelledby="exp-route-title">
      <h2 className="exp-title" id="exp-route-title">{e.routeTitle}</h2>
      <ol className="exp-stops">
        {trip.stops.map(stop => <Stop key={stop.module.id} stop={stop} open={stop.state === 'now' || stop.module.id === unit}
          stopRef={stop.module.id === unit ? unitStop : undefined} place={place(stop.place)} classId={classId} kind={kind} locale={locale} t={t}/>)}
      </ol>
    </section>

    <section className="exp-badges" aria-labelledby="exp-badges-title">
      <div className="exp-badges-head">
        <h2 className="exp-title" id="exp-badges-title">{e.badgesTitle}</h2>
        <p className="exp-badge-count">{e.badgeCount(earned, trip.badges.length)}</p>
      </div>
      <ul className="exp-badge-list">
        {trip.badges.map(badge => <Badge key={badge.key} badge={badge} place={badge.place ? place(badge.place) : ''} t={t}/>)}
      </ul>
    </section>

    <details className="exp-map" onToggle={event => setMapOpen(event.currentTarget.open)}>
      <summary className="lf-btn exp-map-summary"><MapIcon size={20} aria-hidden="true"/>{e.mapShow}<ChevronDown className="exp-chevron" size={20} aria-hidden="true"/></summary>
      {mapOpen && <IslandChart modules={modules} lessons={lessons} active="" classId={classId} courseId={courseId} courseSlug={courseSlug} learner={learner} locale={locale} friend={friend} t={t}/>}
    </details>
  </div>;
}

const gameTitle = (lesson: RouteLesson, locale: string) => lesson.game ? lesson.game.title[locale as 'en' | 'th'] ?? lesson.game.title.en : lesson.title[locale] || lesson.title.en || '';

function Stop({ stop, open, stopRef, place, classId, kind, locale, t }: {
  stop: ExpeditionStop; open: boolean; stopRef?: Ref<HTMLElement>; place: string; classId: string;
  kind: (courseId: string) => string | undefined; locale: string; t: StudentCopy;
}) {
  const e = t.exp;
  const Icon = PLACE_ICON[stop.place];
  return <li className="exp-stop" data-state={stop.state}>
    <details open={open}>
      <summary className="exp-stop-head" ref={stopRef}>
        <span className="exp-stop-flag" aria-hidden="true">{stop.state === 'done' ? <Flag size={22}/> : <Icon size={22}/>}</span>
        <span className="exp-stop-text">
          <span className="exp-stop-name">{e.stopName(stop.number, place)}</span>
          <span className="exp-stop-topic">{stop.topic}</span>
          {stop.paper > 0 && <span className="exp-stop-paper">{e.stopPaper(stop.paper)}</span>}
        </span>
        <span className="exp-stop-state">
          <span className="exp-chip" data-state={stop.state}><span aria-hidden="true">{stopIcon(stop.state)}</span>{stopWords(e, stop.state)}</span>
          <span className="exp-stop-count">{t.doneOf(stop.done, stop.total)}</span>
        </span>
        <ChevronDown className="exp-chevron" size={20} aria-hidden="true"/>
      </summary>
      <ol className="exp-lessons">
        {stop.lessons.map(lesson => <Lesson key={lesson.id} lesson={lesson} classId={classId} kind={kind} locale={locale} t={t}/>)}
      </ol>
    </details>
  </li>;
}

function Lesson({ lesson, classId, kind, locale, t }: { lesson: RouteLesson; classId: string; kind: (courseId: string) => string | undefined; locale: string; t: StudentCopy }) {
  const e = t.exp;
  const locked = lesson.state === 'locked';
  const game = lesson.game;
  const lessonTitle = lesson.title[locale] || lesson.title.en || '';
  const state = lesson.state === 'mastered' ? t.stateMastered : lesson.state === 'completed' ? t.stateCompleted : lesson.state === 'current' ? t.stateCurrent : lesson.state === 'ready' ? t.stateReady : e.lockedRow;
  const stateIcon = isDone(lesson) ? <Check size={18} strokeWidth={3}/> : locked ? <Lock size={18}/> : lesson.state === 'current' ? <Play size={18}/> : <Circle size={18}/>;
  const body: ReactNode = <>
    <span className="exp-lesson-no" aria-hidden="true">{lesson.number}</span>
    <span className="exp-lesson-main">
      <span className="exp-lesson-game"><span className="exp-sr">{e.lessonNo(lesson.number)}: </span>{game ? gameTitle(lesson, locale) : lessonTitle}</span>
      {game && <span className="exp-lesson-title">{lessonTitle}</span>}
      {game && <span className="exp-tags">
        <span className="exp-tag" data-game={game.game}>{game.game === 'exam' ? <ClipboardCheck size={18} aria-hidden="true"/> : game.game === 'trail' ? <Footprints size={18} aria-hidden="true"/> : <Gamepad2 size={18} aria-hidden="true"/>}{game.game === 'exam' ? e.gameExam : game.game === 'trail' ? e.gameTrail : e.gameStage}</span>
        {game.paper > 0 && <span className="exp-tag"><ScrollText size={18} aria-hidden="true"/>{e.paper(game.paper)}</span>}
        <span className="exp-tag">{game.cast === 'pong-nana' ? <Wrench size={18} aria-hidden="true"/> : <PawPrint size={18} aria-hidden="true"/>}{game.cast === 'pong-nana' ? e.castNana : e.castPong}</span>
      </span>}
    </span>
    <span className="exp-lesson-state" data-state={lesson.state}><span aria-hidden="true">{stateIcon}</span>{state}</span>
  </>;
  return <li className="exp-lesson" data-state={lesson.state} data-exam={game?.game === 'exam' || undefined}>
    {locked ? <div className="exp-lesson-row">{body}</div>
      : <LearnerLink className="exp-lesson-row" to={lessonLink(lesson.id, classId, lesson)} lessonKind={kind(lesson.courseId)}>{body}</LearnerLink>}
  </li>;
}

function Badge({ badge, place, t }: { badge: ExpeditionBadge; place: string; t: StudentCopy }) {
  const e = t.exp;
  const Icon = badge.kind === 'first' ? Star : badge.kind === 'exam' ? Award : badge.kind === 'allExams' ? Trophy : PLACE_ICON[badge.place ?? 'camp'];
  const name = badge.kind === 'first' ? e.badgeFirst : badge.kind === 'exam' ? e.badgeExam : badge.kind === 'allExams' ? e.badgeAllExams : e.badgePlace(place);
  const how = badge.kind === 'first' ? e.howFirst : badge.kind === 'exam' ? e.howExam : badge.kind === 'allExams' ? e.howAllExams(badge.exams ?? 0) : e.howPlace(place);
  return <BadgeTile icon={<Icon size={24}/>} name={name} earned={badge.earned} stateLabel={badge.earned ? e.earned : e.notYet}
    stateIcon={badge.earned ? <Check size={18} strokeWidth={3}/> : <Lock size={18}/>} how={how}/>;
}
