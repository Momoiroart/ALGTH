import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lock, Pause, Play, Sailboat } from 'lucide-react';
import { RevisedFriendArt as FriendArt } from '../../auth/journey/RevisedFriendArt';
import { liteCeiling } from '@algorithmics/stage3d';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { lessonLink, mapLink, type MapLesson, type MapModule } from '../courseMapModel';
import { CHANGE_MS, ChartChanges, chartPath, chartUnits, type MapChange } from './model';
import type { ChartScene } from './scene';
import meadowPlate from '../../auth/journey/assets/lite/meadow.webp?url';
import './chart.css';

type Friend = 'wun' | 'tumtum' | 'tao';
const changes = new ChartChanges();
export function IslandChart({ modules, lessons, active, classId, learner, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; active: string; classId: string; learner: string; locale: string; friend: Friend; t: StudentCopy;
}) {
  const prefs = useDevicePrefs(), calm = prefs.lite || prefs.reducedMotion;
  const host = useRef<HTMLDivElement>(null), scene = useRef<ChartScene | null>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  const [motion, setMotion] = useState(false);
  const beat = useRef(0);
  const units = chartUnits(modules, lessons);
  // Keep the active unit separate from the boat's real current unit.
  const selected = active || units.find(unit => unit.current)?.id || units[0]?.id || '';
  const view = { units, selected, path: chartPath(lessons, selected), changed: !motion || calm || paused || (typeof document !== 'undefined' && document.hidden) ? undefined : {
    key: beat.current,
    opened: [...new Set(lessons.filter(lesson => change.opened.includes(lesson.id)).map(lesson => lesson.moduleId))],
    completed: [...new Set(lessons.filter(lesson => change.completed.includes(lesson.id)).map(lesson => lesson.moduleId))],
  } };
  const latest = useRef(view); latest.current = view;
  useEffect(() => {
    const delta = changes.observe(learner, classId, lessons);
    if (delta.completed.length || delta.opened.length) beat.current++;
    setChange(delta);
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
          mounted = module.mountChart(host.current, friend, latest.current, () => { if (!cancelled) setReady(true); }, () => { if (!cancelled) setFailed(true); });
          scene.current = mounted;
        } catch { if (!cancelled) setFailed(true); }
      }).catch(() => { if (!cancelled) setFailed(true); });
    }); });
    return () => { cancelled = true; cancelAnimationFrame(frame); mounted?.dispose(); scene.current = null; };
  }, [calm, failed, friend, modules.length > 0]);
  useEffect(() => { scene.current?.update(latest.current); }, [modules, lessons, selected, ready, change, motion, paused]);
  useEffect(() => { scene.current?.setPaused(paused); }, [paused, ready]);
  return <section className="island-chart" aria-labelledby="island-chart-title" data-ready={!calm && ready && !failed || undefined} data-calm={calm || paused || undefined}>
      <header><div><h2 id="island-chart-title">{t.chartTitle}</h2><p>{units.some(unit => unit.current) ? t.chartGuide : t.pathEnd}</p></div>
      {!calm && <button type="button" className="chart-motion-control" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}</button>}
    </header>
    <div className="island-chart-art" aria-hidden="true"><img src={meadowPlate} width="640" height="400" alt=""/><div ref={host}/></div>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
    <nav aria-label={t.unitsNav} className="island-route">
      <Link className="island-all" to={mapLink(classId)} aria-current={!active ? 'page' : undefined}>{t.allUnits}</Link>
      <ol>{units.map((unit, index) => {
        const module = modules.find(module => module.id === unit.id)!;
        const updated = lessons.some(lesson => lesson.moduleId === unit.id && (change.completed.includes(lesson.id) || change.opened.includes(lesson.id)));
        return <li key={unit.id} data-state={unit.state} data-change={motion && !calm && !paused && updated && (typeof document === 'undefined' || !document.hidden) || undefined}>
          <Link to={mapLink(classId, unit.id)} aria-current={active === unit.id ? 'page' : undefined} className="island-stop">
            <span className="island-number" aria-hidden="true">{unit.state === 'locked' ? <Lock size={22}/> : unit.state === 'done' ? <CheckCircle2 size={22}/> : index + 1}</span>
            <strong>{module.title[locale] || module.title.en}</strong>
            <span>{unit.state === 'locked' ? t.lockedNote : t.doneOf(unit.done, unit.total)}</span>
            {unit.current && <b className="island-current"><Sailboat size={20} aria-hidden="true"/>{t.chartBoat}</b>}
          </Link>
        </li>;
      })}</ol>
    </nav>
    <div className="chart-key"><span><CheckCircle2 size={16} aria-hidden="true"/>{t.unitDone}</span><span><Lock size={16} aria-hidden="true"/>{t.unitLocked}</span>{units.some(unit => unit.current) && <><FriendArt friend={friend}/><span>{t.chartFriend}</span></>}</div>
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
    const body = <><span className="lesson-number" aria-hidden="true">{locked ? <Lock size={22}/> : String(index + 1).padStart(2, '0')}</span>
      {currentId === lesson.id && <span className="lesson-friend"><FriendArt friend={friend}/><span>{t.pathNow}</span></span>}
      <strong className="lesson-title">{lesson.title[locale] || lesson.slug}</strong><span className="lesson-state">{lesson.state === 'completed' || lesson.state === 'mastered' ? <CheckCircle2 size={16} aria-hidden="true"/> : null}{labels[lesson.state]}</span><span className="lesson-action">{actions[lesson.state]}</span></>;
    return <li key={lesson.id} data-state={lesson.state}>
      {locked ? <><button type="button" className="lesson-tile lesson-lock" aria-describedby={hintId} data-state="locked" data-nudge={explained === lesson.id && !prefs.lite && !prefs.reducedMotion || undefined} onClick={() => setExplained(lesson.id)}>{body}</button>
        <p id={hintId} className="lesson-lock-hint" role={explained === lesson.id ? 'status' : undefined}>{explained === lesson.id ? t.notOpen : t.lockedNote}</p></>
        : <Link className="lesson-tile" data-state={lesson.state} lessonKind={kind(lesson.courseId)} data-cue="select" to={lessonLink(lesson.id, classId)}>{body}</Link>}
    </li>;
  })}</ol>;
}
