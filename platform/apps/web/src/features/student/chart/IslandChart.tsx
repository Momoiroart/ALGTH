import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Lock, Pause, Play, Sailboat } from 'lucide-react';
import { Link as MapLink, useNavigate } from 'react-router';
import { RevisedFriendArt as FriendArt } from '../../auth/journey/RevisedFriendArt';
import { liteCeiling } from '@algorithmics/stage3d';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { lessonLink, mapLink, type MapLesson, type MapModule } from '../courseMapModel';
import { CHANGE_MS, ChartChanges, chartPath, chartUnits, type MapChange } from './model';
import type { ChartScene } from './scene';
import wunPlate from '../../auth/journey/assets/props-r3/maps/meadow.webp?url';
import gardenPlate from '../../auth/journey/assets/props-r3/maps/garden.webp?url';
import trainPlate from '../../auth/journey/assets/props-r3/maps/train.webp?url';
import fogPlate from '../../auth/journey/assets/props-r3/maps/fog.webp?url';
import beaconPlate from '../../auth/journey/assets/props-r3/maps/beacon.webp?url';
import dockPlate from '../../auth/journey/assets/props-r3/maps/dock.webp?url';
import './chart.css';

type Friend = 'wun' | 'tumtum' | 'tao';
const changes = new ChartChanges();
const islandPlates = [wunPlate, gardenPlate, beaconPlate, dockPlate, trainPlate];
export const lessonPlate = (slug: string, index: number, friend: Friend) => /train|carriage|station/.test(slug) ? trainPlate : /garden|plant/.test(slug) ? gardenPlate : /fog|lantern/.test(slug) ? fogPlate : /meadow|wun|count/.test(slug) ? wunPlate : islandPlates[(index + (friend === 'tao' ? 4 : friend === 'tumtum' ? 1 : 0)) % islandPlates.length]!;
export function IslandChart({ modules, lessons, active, classId, courseId = '', learner, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; active: string; classId: string; courseId?: string; learner: string; locale: string; friend: Friend; t: StudentCopy;
}) {
  const navigate = useNavigate();
  const mapFriend = useRef(friend).current;
  const pins = useRef(new Map<string, HTMLLIElement>());
  const atlas = useRef<HTMLDivElement>(null), previousUnit = useRef(active);
  const prefs = useDevicePrefs(), calm = prefs.lite || prefs.reducedMotion;
  const host = useRef<HTMLDivElement>(null), scene = useRef<ChartScene | null>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  const [motion, setMotion] = useState(false);
  const beat = useRef(0);
  const units = chartUnits(modules, lessons);
  // Keep the active unit separate from the boat's real current unit.
  const selected = active;
  const view = { units, selected, path: chartPath(lessons, selected), changed: !motion || calm || paused || (typeof document !== 'undefined' && document.hidden) ? undefined : {
    key: beat.current,
    opened: [...new Set(lessons.filter(lesson => change.opened.includes(lesson.id)).map(lesson => lesson.moduleId))],
    completed: [...new Set(lessons.filter(lesson => change.completed.includes(lesson.id)).map(lesson => lesson.moduleId))],
  } };
  const latest = useRef(view); latest.current = view;
  useEffect(() => {
    const delta = changes.observe(learner, classId, lessons);
    if (delta.completed.length || delta.opened.length) beat.current++;
    setChange(previous => !delta.completed.length && !delta.opened.length && !previous.completed.length && !previous.opened.length ? previous : delta);
    setMotion(Boolean(delta.completed.length || delta.opened.length));
    if (!delta.completed.length && !delta.opened.length) return;
    const timer = setTimeout(() => setMotion(false), CHANGE_MS);
    return () => clearTimeout(timer);
  }, [learner, classId, lessons]);
  useEffect(() => {
    if (calm || failed || !modules.length || liteCeiling()) return;
    let cancelled = false, mounted: ChartScene | null = null;
    setReady(false);
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      void import('./scene').then(module => {
        if (cancelled || !host.current) return;
        try {
          mounted = module.mountChart(host.current, mapFriend, latest.current, () => { if (!cancelled) setReady(true); }, () => { if (!cancelled) setFailed(true); }, points => {
            if (cancelled) return;
            for (const point of points) {
              const pin = pins.current.get(point.id);
              if (pin) { pin.style.setProperty('--pin-x', `${point.x}%`); pin.style.setProperty('--pin-y', `${point.y}%`); pin.dataset.detail = String(point.detailed); }
            }
          });
          scene.current = mounted;
        } catch { if (!cancelled) setFailed(true); }
      }).catch(() => { if (!cancelled) setFailed(true); });
    }); });
    return () => { cancelled = true; cancelAnimationFrame(frame); mounted?.dispose(); scene.current = null; };
  }, [calm, failed, mapFriend, modules.length > 0]);
  useEffect(() => { scene.current?.update(latest.current); }, [modules, lessons, selected, ready, change, motion, paused]);
  useEffect(() => { scene.current?.setPaused(paused); }, [paused, ready]);
  useEffect(() => {
    if (previousUnit.current === active) return;
    previousUnit.current = active;
    const frame = requestAnimationFrame(() => {
      const element = atlas.current;
      if (!element) return;
      const bounds = element.getBoundingClientRect();
      // Check the selected island or first overview row, allowing space for the fixed learner navigation.
      const regionHeight = Math.min(bounds.height, active ? 300 : 270);
      const top = bounds.top + (active ? (bounds.height - regionHeight) / 2 : 0);
      if (top < 16 || top + regionHeight > window.innerHeight - 80) {
        element.scrollIntoView({ block: active ? 'center' : 'start', behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  return <section className="island-chart" aria-labelledby="island-chart-title" data-ready={!calm && ready && !failed || undefined} data-calm={calm || paused || undefined} data-focused={!!active || undefined} data-dense={units.length > 10 || undefined}>
    <header><div><h2 id="island-chart-title">{t.chartTitle}</h2><p>{t.chartGuide}</p></div>
      {!calm && <button type="button" className="chart-motion-control" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}</button>}
    </header>
    <div className="atlas-toolbar">
      <MapLink className="island-all" to={mapLink(classId, '', courseId)} aria-current={!active ? 'page' : undefined}>{active ? <ArrowLeft size={18} aria-hidden="true"/> : <Compass size={18} aria-hidden="true"/>}{t.chartOverview}</MapLink>
      <label>{t.unit}<select value={active} onChange={event => navigate(mapLink(classId, event.target.value, courseId))}><option value="">{t.chartOverview}</option>{modules.map(module => <option key={module.id} value={module.id}>{module.title[locale] || module.title.en}</option>)}</select></label>
    </div>
    <div ref={atlas} className="island-atlas" style={{ '--atlas-rows': Math.ceil(units.length / 3), '--atlas-phone-rows': Math.ceil(units.length / 2) } as CSSProperties}>
      <div className="island-chart-art" aria-hidden="true"><div ref={host}/></div>
      <nav aria-label={t.unitsNav} className="island-route">
        <ol>{units.map((unit, index) => {
          const module = modules.find(module => module.id === unit.id)!;
          const updated = lessons.some(lesson => lesson.moduleId === unit.id && (change.completed.includes(lesson.id) || change.opened.includes(lesson.id)));
          const selected = active === unit.id;
          return <li key={unit.id} ref={node => { if (node) pins.current.set(unit.id, node); else pins.current.delete(unit.id); }} data-state={unit.state} data-selected={selected || undefined} data-change={motion && !calm && !paused && updated && (typeof document === 'undefined' || !document.hidden) || undefined}
            style={{ '--atlas-column': index % 3, '--atlas-row': Math.floor(index / 3), '--atlas-phone-column': index % 2, '--atlas-phone-row': Math.floor(index / 2) } as CSSProperties}>
            <MapLink to={mapLink(classId, unit.id, courseId)} title={module.title[locale] || module.title.en} aria-current={selected ? 'page' : undefined} className="island-stop" tabIndex={active && !selected ? -1 : undefined}>
              <img className="island-flat-art" src={islandPlates[index % islandPlates.length]} width="768" height="768" alt="" draggable={false}/>
              <span className="island-number" aria-hidden="true">{unit.state === 'locked' ? <Lock size={18}/> : unit.state === 'done' ? <CheckCircle2 size={18}/> : index + 1}</span>
              <span className="island-caption"><strong>{module.title[locale] || module.title.en}</strong><span>{unit.state === 'locked' ? t.unitLocked : t.doneOf(unit.done, unit.total)}</span></span>
              {unit.current && <b className="island-current"><Sailboat size={16} aria-hidden="true"/><span>{t.chartBoat}</span></b>}
            </MapLink>
          </li>;
        })}</ol>
      </nav>
      <span className="atlas-compass" aria-hidden="true"><Compass size={34}/></span>
      {active && <a className="atlas-lessons" href="#unit-heading">{t.chartExplore}<ArrowRight size={18} aria-hidden="true"/></a>}
    </div>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
    <div className="chart-key"><span><CheckCircle2 size={16} aria-hidden="true"/>{t.unitDone}</span><span><Lock size={16} aria-hidden="true"/>{t.unitLocked}</span>{units.some(unit => unit.current) && <><FriendArt friend={mapFriend}/><span>{t.chartFriend}</span></>}</div>
  </section>;
}

export function LessonPath({ lessons, classId, locale, friend, t, kind, currentId }: {
  lessons: MapLesson[]; classId: string; locale: string; friend: Friend; t: StudentCopy; kind: (courseId: string) => string | undefined; currentId?: string;
}) {
  const prefs = useDevicePrefs();
  const [explained, setExplained] = useState('');
  const labels = { mastered: t.stateMastered, completed: t.stateCompleted, current: t.stateCurrent, ready: t.stateReady, locked: t.stateLocked };
  const actions = { mastered: t.actionReview, completed: t.actionReview, current: t.actionContinue, ready: t.actionStart, locked: t.chartWhyLocked };
  return <ol className="lesson-grid lesson-path" aria-label={t.pathTitle}>{lessons.map((lesson, index) => {
    const locked = lesson.state === 'locked';
    const hintId = `lesson-lock-${lesson.id}`;
    const body = <><span className="lesson-illustration" aria-hidden="true"><img src={lessonPlate(lesson.slug, index, friend)} width="768" height="768" alt="" loading="lazy"/><span className="lesson-illustration-friend"><FriendArt friend={friend}/></span></span><span className="lesson-number" aria-hidden="true">{locked ? <Lock size={22}/> : String(index + 1).padStart(2, '0')}</span>
      {currentId === lesson.id && <span className="lesson-friend">{t.pathNow}</span>}
      <span className="lesson-copy"><strong className="lesson-title">{lesson.title[locale] || lesson.slug}</strong><span className="lesson-state">{lesson.state === 'completed' || lesson.state === 'mastered' ? <CheckCircle2 size={16} aria-hidden="true"/> : null}{labels[lesson.state]}</span><span className="lesson-action">{actions[lesson.state]}{!locked && <ArrowRight size={17} aria-hidden="true"/>}</span></span></>;
    return <li key={lesson.id} data-state={lesson.state}>
      {locked ? <><button type="button" className="lesson-tile lesson-lock" aria-describedby={hintId} data-state="locked" data-nudge={explained === lesson.id && !prefs.lite && !prefs.reducedMotion || undefined} onClick={() => setExplained(lesson.id)}>{body}</button>
        <p id={hintId} className="lesson-lock-hint" role={explained === lesson.id ? 'status' : undefined}>{explained === lesson.id ? t.notOpen : t.lockedNote}</p></>
        : <Link className="lesson-tile" data-state={lesson.state} lessonKind={kind(lesson.courseId)} data-cue="select" to={lessonLink(lesson.id, classId)}>{body}</Link>}
    </li>;
  })}</ol>;
}
