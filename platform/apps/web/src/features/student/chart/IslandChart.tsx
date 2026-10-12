import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Lock, Pause, Play, Sailboat } from 'lucide-react';
import { Link as MapLink, useNavigate } from 'react-router';
import { RevisedFriendArt as FriendArt } from '../../auth/journey/RevisedFriendArt';
import { liteCeiling } from '@algorithmics/stage3d';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import { mapLink, nextLesson, type MapLesson, type MapModule } from '../courseMapModel';
import { learningGuide, moduleScene } from './learningScenes';
import { learningArt } from './learningArt';
import { CHANGE_MS, ChartChanges, chartPath, chartUnits, type MapChange } from './model';
import type { ChartScene } from './scene';
import dockPlate from '../../auth/journey/assets/props-r3/maps/dock.webp?url';
import './chart.css';

type Friend = 'wun' | 'tumtum' | 'tao';
const changes = new ChartChanges();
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
  const [previewId, setPreviewId] = useState('');
  const beat = useRef(0);
  const units = chartUnits(modules, lessons);
  const currentGuide = learningGuide(units.find(unit => unit.current)?.scene ?? 'unknown');
  const previewModule = modules.find(module => module.id === previewId) ?? modules.find(module => module.id === nextLesson(lessons)?.moduleId) ?? modules[0];
  const previewLessons = lessons.filter(lesson => lesson.moduleId === previewModule?.id);
  const previewScene = moduleScene(previewLessons.map(lesson => lesson.slug));
  const previewGuide = learningGuide(previewScene);
  const previewUnit = units.find(unit => unit.id === previewModule?.id);
  const nextPreview = nextLesson(previewLessons);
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
          const firstLesson = lessons.find(lesson => lesson.moduleId === unit.id);
          const updated = lessons.some(lesson => lesson.moduleId === unit.id && (change.completed.includes(lesson.id) || change.opened.includes(lesson.id)));
          const selected = active === unit.id;
          return <li key={unit.id} ref={node => { if (node) pins.current.set(unit.id, node); else pins.current.delete(unit.id); }} data-state={unit.state} data-selected={selected || undefined} data-change={motion && !calm && !paused && updated && (typeof document === 'undefined' || !document.hidden) || undefined}
            style={{ '--atlas-column': index % 3, '--atlas-row': Math.floor(index / 3), '--atlas-phone-column': index % 2, '--atlas-phone-row': Math.floor(index / 2) } as CSSProperties}>
            <MapLink to={mapLink(classId, unit.id, courseId)} title={module.title[locale] || module.title.en} aria-current={selected ? 'page' : undefined} className="island-stop" tabIndex={active && !selected ? -1 : undefined} onFocus={() => setPreviewId(unit.id)} onPointerEnter={() => setPreviewId(unit.id)}>
              <img className="island-flat-art" src={learningArt[moduleScene(lessons.filter(lesson => lesson.moduleId === unit.id).map(lesson => lesson.slug))] ?? dockPlate} width="768" height="768" alt="" draggable={false}/>
              <span className="island-number" aria-hidden="true">{unit.state === 'locked' ? <Lock size={18}/> : unit.state === 'done' ? <CheckCircle2 size={18}/> : index + 1}</span>
              <span className="island-caption"><strong>{module.title[locale] || module.title.en}</strong><span>{unit.state === 'locked' ? t.unitLocked : t.doneOf(unit.done, unit.total)}</span>
                <small className="island-lesson-summary"><b>{t.courseDestinationLessons(unit.total)}</b>{firstLesson && <span>{firstLesson.title[locale] || firstLesson.title.en}</span>}</small>
              </span>
              {unit.current && <b className="island-current"><Sailboat size={16} aria-hidden="true"/><span>{t.chartBoat}</span></b>}
            </MapLink>
          </li>;
        })}</ol>
      </nav>
      <span className="atlas-compass" aria-hidden="true"><Compass size={34}/></span>
      {active && <a className="atlas-lessons" href="#unit-heading">{t.chartExplore}<ArrowRight size={18} aria-hidden="true"/></a>}
    </div>
    {previewModule && <section className="module-preview" aria-labelledby="module-preview-title">
      <div className="module-preview-art" data-scene={previewScene} aria-hidden="true">
        {learningArt[previewScene] ? <img src={learningArt[previewScene]} alt="" width={768} height={768}/> : <Compass size={84} strokeWidth={1}/>}
        {previewGuide && <FriendArt friend={previewGuide}/>}
      </div>
      <div className="module-preview-copy">
        <h3 id="module-preview-title">{previewModule.title[locale] || previewModule.title.en}</h3>
        <p>{t.lessonSceneIntro[previewScene]}</p>
        <p className="module-preview-progress">{t.courseDestinationLessons(previewLessons.length)} · {t.doneOf(previewUnit?.done ?? 0, previewLessons.length)}</p>
        <h4>{t.moduleTopics}</h4>
        <ol>{previewLessons.slice(0,3).map(lesson => <li key={lesson.id}>{lesson.title[locale] || lesson.title.en || lesson.slug}</li>)}</ol>
        {nextPreview && <p className="module-preview-next"><strong>{t.moduleNextOpen}:</strong> {nextPreview.title[locale] || nextPreview.title.en}</p>}
        {!nextPreview && previewLessons.length > 0 && previewUnit?.done === previewLessons.length && <p className="module-preview-next">{t.moduleAllDone}</p>}
        <MapLink className="module-preview-open" to={mapLink(classId, previewModule.id, courseId)}>{t.chartExplore}<ArrowRight size={18} aria-hidden="true"/></MapLink>
      </div>
    </section>}
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
    <div className="chart-key"><span><CheckCircle2 size={16} aria-hidden="true"/>{t.unitDone}</span><span><Lock size={16} aria-hidden="true"/>{t.unitLocked}</span>{currentGuide && <><FriendArt friend={currentGuide}/><span>{t.chartFriend}</span></>}</div>
  </section>;
}

export { LessonJourney as LessonPath, lessonPlate } from './LessonJourney';
