import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pause, Play, Hand, Orbit } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { mapLink, type MapLesson, type MapModule } from '../courseMapModel';
import { moduleStoryArt } from './storyArt';
import { knightWorldTitle } from '../assets/assetRegistry';
import { ChartChanges, chartUnits, desertSignStep, signPlace, signWidth, spreadSigns, type MapChange, type ChartView } from './model';
import type { ChartAnchor, ChartScene } from './scene';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { DESERT_SET_OFF_ICON, SeaMapOverlay } from './SeaMapOverlay';
import { pageLook } from '@algorithmics/stage3d';
import { desertLook, moduleLook } from './islandLooks';
import { desertPlace, isDesertCourse, type DesertPlace } from './desertPlaces';
import './chart.css';

const changes = new ChartChanges();
export function IslandChart({ modules, lessons, classId, courseId = '', courseSlug, learner, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; active: string; classId: string; courseId?: string;
  /** C10b: an HKICO course (hkico-…) crosses Pong's desert instead of the sea. */
  courseSlug?: string; learner: string; locale: string; friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const desert = isDesertCourse(courseSlug);
  const prefs = useDevicePrefs();
  const [selected, setSelected] = useState(''), [arrived, setArrived] = useState('');
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const [anchors, setAnchors] = useState<ChartAnchor[]>([]), [signSpan, setSignSpan] = useState(18), [signStep, setSignStep] = useState(16);
  // The sea map (cel look): the first tap circles an island on the chart, Set sail (or a second tap) sails there.
  const [marked, setMarked] = useState(''); const seaMap = pageLook() === 'cel';
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  // Classic keeps its bounded turn only: no Move mode there (pan needs the cel look's free navigation).
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>(seaMap ? 'pan' : 'rotate');
  const drag = useVoyageDrag(runtime, cameraMode);
  // The cel look gives every module its island look (islandLooks.ts), so a new module arrives as its own island.
  // The desert (C10b): each module is one of the expedition's places, its flag done, where Pong is now, or ahead.
  const places = useMemo(() => new Map<string, DesertPlace>(desert ? modules.map(module => [module.id, desertPlace(lessons.filter(lesson => lesson.moduleId === module.id).map(lesson => lesson.slug))]) : []), [desert, modules, lessons]);
  const units = useMemo(() => chartUnits(modules, lessons).map((unit, index) => {
    const place = places.get(unit.id);
    if (place) { const { models, flag } = desertLook(place, { done: unit.state === 'done', current: unit.current }); return { ...unit, cluster: models, flag, ground: 'sand' as const }; }
    return seaMap ? { ...unit, ...(({ models, tint, flag }) => ({ cluster: models, tint, flag }))(moduleLook(unit.scene, unit.id, index)) } : unit;
  }), [modules, lessons, seaMap, places]);
  const view = useMemo<ChartView>(() => ({ units, selected, path: [] }), [units, selected]);
  const earnedKey = units.map(unit => `${unit.id}:${unit.earned?.join(',') ?? ''}`).join('|');
  const currentView = useRef(view); currentView.current = view;
  const fallback = prefs.lite || prefs.reducedMotion || failed;
  useEffect(() => { setChange(changes.observe(learner, classId, lessons)); }, [learner, classId, lessons]);
  useEffect(() => {
    if (fallback || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let cancelled = false; setReady(false);
    void import('./scene').then(({ mountChart }) => {
      if (cancelled || !host.current) return;
      runtime.current = mountChart(host.current, friend, currentView.current, () => { if (!cancelled) setReady(true); },
        () => { if (!cancelled) setFailed(true); }, points => { if (!cancelled) {
          const width = host.current?.clientWidth ?? 0; setAnchors(points); setSignSpan(signWidth(width)); setSignStep(desertSignStep(host.current?.clientHeight ?? 0, width));
        } },
        id => { if (!cancelled) setArrived(id); }, { paper: false, freeNavigation: seaMap, desert });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback, friend, earnedKey, desert]);
  useEffect(() => { runtime.current?.update(view); if (fallback) setArrived(selected); }, [view, fallback, selected]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  const choose = (id: string) => { setArrived(fallback ? id : ''); setSelected(id); if (id) setMarked(id); };
  // One tap sails (Owner 20 Oct e1: too many taps from the sea map to a lesson); the circle-then-Set-sail step is gone.
  const tap = choose;
  const titleOf = (id: string) => { const module = modules.find(each => each.id === id); return module ? knightWorldTitle(id, lessons.filter(lesson => lesson.moduleId === id).map(lesson => lesson.slug), t) ?? (module.title[locale] || module.title.en) : ''; };
  const chosen = modules.find(module => module.id === selected);
  // Arrival opens the island's lesson list at once, no story card between (Owner 20 Oct 21:46: fewer taps).
  const navigate = useNavigate();
  useEffect(() => { if (selected && arrived === selected) navigate(mapLink(classId, selected, courseId)); }, [arrived, selected, classId, courseId, navigate]);
  return <section className="island-chart module-navigation-chart" aria-labelledby="island-chart-title">
    <header><div><h2 id="island-chart-title">{t.chartTitle}</h2><p>{t.voyageGuide}</p></div></header>
    <div className="module-voyage" data-mode={fallback ? 'fallback' : '3d'} data-selected={!!chosen}>
      {/* Above the world, not on it (story-r12, Relief 30 Oct 12:08: the label sat on the island art). */}
      <div className="module-voyage-toolbar">
        {chosen ? <button type="button" className="module-voyage-back" onClick={() => choose('')}><ArrowLeft size={18}/>{t.chartOverview}</button> : <span>{t.chartOverview}</span>}
        {!fallback && <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? <Play size={17}/> : <Pause size={17}/>}<span>{paused ? t.chartPlay : t.chartPause}</span></button>}
      </div>
      <div className="module-voyage-world" data-ground={desert ? 'sand' : undefined}>
        {!fallback && <div ref={host} className="module-voyage-canvas course-map-canvas" data-navigation={cameraMode} data-ready={ready} aria-hidden="true" {...drag}/>}
        {(!ready || fallback) && <div className="module-voyage-fallback" aria-hidden="true">
          {(chosen ? [chosen] : modules).map(module => <img key={module.id} src={moduleStoryArt(module.id, lessons.filter(lesson => lesson.moduleId === module.id).map(lesson => lesson.slug))} alt=""/>)}
        </div>}
        {!chosen && ready && !fallback && <div className="module-voyage-markers">{spreadSigns(anchors.filter(point => point.x > 3 && point.x < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90), signSpan, point => places.has(point.id) ? signStep : 10).map((point) => {
          const unit = units.find(each => each.id === point.id), place = places.get(point.id), title = titleOf(point.id);
          // 17a: a desert sign names the place, then the topic, then how many lessons are done.
          if (place && unit) {
            const count = t.doneOf(unit.done, unit.total), where = t.desertPlaces[place], state = unit.state === 'done' ? 'done' : unit.current ? 'current' : 'ahead';
            return <button type="button" key={point.id} className="desert-sign" data-sign-state={state} onClick={() => tap(point.id)} aria-pressed={seaMap ? marked === point.id : undefined} style={signPlace(point)} aria-label={`${where}: ${title}, ${count}${state === 'current' ? `. ${t.pongHere}` : ''}`}>
              <span className="voyage-sign-number">{units.indexOf(unit) + 1}</span><span className="desert-sign-text"><small className="desert-sign-place">{where}</small><span>{title}</span><small className="desert-sign-count">{unit.state === 'done' && <Check size={13} aria-hidden="true"/>}{count}</small></span><ArrowRight size={16}/></button>;
          }
          return <button type="button" key={point.id} onClick={() => tap(point.id)} aria-pressed={seaMap ? marked === point.id : undefined} style={signPlace(point)} aria-label={title}><span className="voyage-sign-number">{units.findIndex(unit => unit.id === point.id) + 1}</span><span>{title}</span><ArrowRight size={16}/></button>;
        })}</div>}
        {seaMap && !chosen && ready && !fallback && <SeaMapOverlay anchors={anchors.filter(point => (point.cx ?? point.x) > 3 && (point.cx ?? point.x) < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90)} current={units.find(unit => unit.current)?.id} marked={marked} title={titleOf(marked)} onSail={() => choose(marked)} sail={desert ? t.setOff : t.setSail} icon={desert ? DESERT_SET_OFF_ICON : undefined} compass={t.seaMapCompass} paper={false}/>}
        {ready && !fallback && <div className="voyage-explore-tools"><p className="voyage-drag-hint">{seaMap && !chosen ? `${desert ? t.desertHint : t.seaMapHint} ` : ''}{cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p><div className="course-map-tools">{seaMap && <div className="course-map-modes" role="group" aria-label={t.mapControls}>
          <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
          <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
        </div>}<VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div></div>}
      </div>
      {chosen && <section className="module-introduction" data-module-id={selected} data-arrived={arrived === selected} aria-live="polite">
        <h3>{titleOf(chosen.id)}</h3>
        <p>{t.voyageArriving}</p>
      </section>}
    </div>
    <nav aria-label={t.unitsNav} className="module-island-choices">{units.map(unit => {
      const module = modules.find(module => module.id === unit.id)!;
      return <button className="module-island-choice" type="button" data-module-id={unit.id} key={unit.id} aria-pressed={selected === unit.id} onClick={() => choose(unit.id)}>
        <strong>{titleOf(unit.id)}</strong><small>{t.doneOf(unit.done, unit.total)}</small>
      </button>;
    })}</nav>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
  </section>;
}
export { LessonJourney as LessonPath, lessonPlate } from './LessonJourney';
