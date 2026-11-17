// MAP + P2 + P10 (Owner 13 Nov GO; mock/hk-map.png): an HKICO course opens on Pong's desert map, the whole route in view
// with where Pong is, the circled place and its Set off button (and the next lesson beside it). Set off opens that
// place's lessons under the map, each with its game, who is in it and its state in words; then the badges the finished
// lessons earn.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, Award, Check, Circle, CircleEllipsis, ClipboardCheck, Flame, Play, ScrollText, Droplets, Footprints, Gamepad2, Hammer, Lock, MapPin, PawPrint, Sailboat, Star, Tent, Trophy, Wrench } from 'lucide-react';
import { BadgeTile } from '@algorithmics/ui';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink } from '../LearnerLink';
import { DesertMap, mapState, mapWords, placePicture } from '../chart/DesertMap';
import type { DesertPlace } from '../chart/desertPlaces';
import { lessonLink, type MapLesson, type MapModule } from '../courseMapModel';
import { expedition, isDone, type ExpeditionBadge, type RouteLesson, type StopState } from './expeditionModel';
import './expedition.css';

const PLACE_ICON: Record<DesertPlace, typeof Flame> = { camp: Flame, tent: Tent, oasis: Droplets, workshop: Hammer, yard: Sailboat };
// A stop passed but not finished has its own picture (Relief 05:23 review 4): not the empty circle of a stop ahead.
// A place with every lesson shut says "Locked" with a lock, as its sign and card on the map do (gate MAP fix 1).
type ChipState = StopState | 'locked';
const stopIcon = (state: ChipState) => state === 'done' ? <Check size={18} strokeWidth={3}/> : state === 'now' ? <MapPin size={18}/> : state === 'behind' ? <CircleEllipsis size={18}/> : state === 'locked' ? <Lock size={18}/> : <Circle size={18}/>;
/** Glide only under full motion. */
const glide = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)
  && !document.documentElement.matches('[data-motion=calm],[data-lite],[data-reduced]');

export function HkicoExpedition({ modules, lessons, classId, unit, kind, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; classId: string; courseId?: string; courseSlug?: string;
  /** ?unit= from a home card or the back button: that place is circled and the next lesson takes focus. */
  unit: string; kind: (courseId: string) => string | undefined;
  learner?: string; locale: string; friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const e = t.exp;
  const trip = useMemo(() => expedition(modules, lessons, locale), [modules, lessons, locale]);
  const nowStop = trip.stops[trip.now];
  const known = (id: string) => trip.stops.some(stop => stop.module.id === id);
  // The circled place: the one ?unit= asks for, else where Pong is.
  const [circled, setCircled] = useState(() => (unit && known(unit) ? unit : nowStop?.module.id ?? ''));
  const top = useRef<HTMLDivElement>(null), panel = useRef<HTMLElement>(null);
  useEffect(() => {
    // Opened from lower down the course list, the page would keep that scroll and hide the map: start at the map.
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!unit) return;
    if (known(unit)) setCircled(unit);
    // Back from a lesson or a home card: the map stays in view and the next lesson takes focus (Relief 05:23 review 1);
    // with none open yet, that place's lessons do.
    const main = top.current?.querySelector<HTMLElement>('[data-main-action]');
    if (main) { main.focus({ preventScroll: true }); return; }
    panel.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);
  useEffect(() => { if (!circled && nowStop) setCircled(nowStop.module.id); }, [circled, nowStop]);
  const place = (value: DesertPlace) => t.desertPlaces[value];
  const main = trip.main;
  const mainLabel = main && (main.kind === 'continue' ? e.continue(main.lesson.number) : main.kind === 'start' ? e.start(main.lesson.number) : e.review(main.lesson.number));
  const allDone = trip.total > 0 && trip.done === trip.total;
  const earned = trip.badges.filter(badge => badge.earned).length;
  const shown = trip.stops.find(stop => stop.module.id === circled) ?? nowStop;
  const chip: ChipState | undefined = shown && (mapState(shown) === 'locked' ? 'locked' : shown.state);
  // Pong has arrived: the place's lessons come into view and take focus.
  const arrivalFrame = useRef(0);
  useEffect(() => () => { window.cancelAnimationFrame?.(arrivalFrame.current); }, []);
  const arrived = (id: string) => {
    setCircled(id);
    window.cancelAnimationFrame?.(arrivalFrame.current);
    arrivalFrame.current = window.requestAnimationFrame?.(() => {
      arrivalFrame.current = 0;
      panel.current?.scrollIntoView?.({ block: 'start', behavior: glide() ? 'smooth' : 'instant' });
      panel.current?.focus({ preventScroll: true });
    }) ?? 0;
  };
  const backToMap = () => {
    top.current?.scrollIntoView?.({ block: 'start', behavior: glide() ? 'smooth' : 'instant' });
    top.current?.querySelector<HTMLElement>('.kit-map-go')?.focus({ preventScroll: true });
  };
  return <div className="exp">
    <div className="exp-map-top" ref={top}>
      <DesertMap modules={modules} lessons={lessons} stops={trip.stops} now={trip.now} circled={shown?.module.id ?? ''} onCircle={setCircled}
        onSetOff={arrived} friend={friend} t={t}
        extra={main && mainLabel ? <LearnerLink className="lf-btn exp-main" data-main-action="" to={lessonLink(main.lesson.id, classId, main.lesson)} lessonKind={kind(main.lesson.courseId)}>
          <Play size={18} aria-hidden="true"/>{mainLabel}
        </LearnerLink> : undefined}/>
    </div>

    {shown && <section className="exp-place" data-state={shown.state} aria-labelledby="exp-place-title" tabIndex={-1} ref={panel}>
      <header className="exp-place-head">
        <img className="exp-place-pic" src={placePicture(shown.place)} width={72} height={72} alt="" draggable={false}/>
        <div className="exp-place-text">
          <p className="exp-place-kicker">{e.stopName(shown.number, place(shown.place))}</p>
          <h2 className="exp-title" id="exp-place-title">{e.lessonsAt(place(shown.place))}</h2>
          <p className="exp-place-topic">{shown.topic}</p>
          {shown.paper > 0 && <p className="exp-stop-paper">{e.stopPaper(shown.paper)}</p>}
        </div>
        <span className="exp-stop-state">
          <span className="exp-chip" data-state={chip}><span aria-hidden="true">{stopIcon(chip)}</span>
            {mapWords(shown, { done: e.stopDone, now: e.stopNow, behind: e.stopBehind, ahead: e.stopAhead, locked: t.stateLocked })}</span>
          <span className="exp-stop-count">{t.doneOf(shown.done, shown.total)}</span>
        </span>
      </header>
      {(!main || main.kind === 'review') && <p className="exp-note">{allDone ? e.allDone : e.waiting}</p>}
      <ol className="exp-lessons">
        {shown.lessons.map(lesson => <Lesson key={lesson.id} lesson={lesson} classId={classId} kind={kind} locale={locale} t={t}/>)}
      </ol>
      <button type="button" className="lf-btn exp-back" onClick={backToMap}><ArrowUp size={18} aria-hidden="true"/>{e.backToMap}</button>
    </section>}

    <section className="exp-badges" aria-labelledby="exp-badges-title">
      <div className="exp-badges-head">
        <h2 className="exp-title" id="exp-badges-title">{e.badgesTitle}</h2>
        <p className="exp-badge-count">{e.badgeCount(earned, trip.badges.length)}</p>
      </div>
      <ul className="exp-badge-list">
        {trip.badges.map(badge => <Badge key={badge.key} badge={badge} place={badge.place ? place(badge.place) : ''} t={t}/>)}
      </ul>
    </section>
  </div>;
}

const gameTitle = (lesson: RouteLesson, locale: string) => lesson.game ? lesson.game.title[locale as 'en' | 'th'] ?? lesson.game.title.en : lesson.title[locale] || lesson.title.en || '';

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
