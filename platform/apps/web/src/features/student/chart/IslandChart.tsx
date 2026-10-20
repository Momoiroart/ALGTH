import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Hand, Orbit } from 'lucide-react';
import { Link as MapLink } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { mapLink, type MapLesson, type MapModule } from '../courseMapModel';
import { moduleStoryArt, moduleNarrativeKey } from './storyArt';
import { ChartChanges, chartUnits, spreadSigns, type MapChange, type ChartView } from './model';
import type { ChartAnchor, ChartScene } from './scene';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { SeaMapOverlay } from './SeaMapOverlay';
import { pageLook } from '@algorithmics/stage3d';
import { moduleLook } from './islandLooks';
import './chart.css';

const changes = new ChartChanges();
export function IslandChart({ modules, lessons, classId, courseId = '', learner, locale, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[]; active: string; classId: string; courseId?: string; learner: string; locale: string; friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const prefs = useDevicePrefs();
  const [selected, setSelected] = useState(''), [arrived, setArrived] = useState('');
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const [anchors, setAnchors] = useState<ChartAnchor[]>([]);
  // The sea map (cel look): the first tap circles an island on the chart, Set sail (or a second tap) sails there.
  const [marked, setMarked] = useState(''); const seaMap = pageLook() === 'cel';
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  // Classic keeps its bounded turn only: no Move mode there (pan needs the cel look's free navigation).
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>(seaMap ? 'pan' : 'rotate');
  const drag = useVoyageDrag(runtime, cameraMode);
  // The cel look gives every module its island look (islandLooks.ts), so a new module arrives as its own island.
  const units = useMemo(() => chartUnits(modules, lessons).map((unit, index) => seaMap ? { ...unit, ...(({ models, tint, flag }) => ({ cluster: models, tint, flag }))(moduleLook(unit.scene, unit.id, index)) } : unit), [modules, lessons, seaMap]);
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
        () => { if (!cancelled) setFailed(true); }, points => { if (!cancelled) setAnchors(points); },
        id => { if (!cancelled) setArrived(id); }, { paper: false, freeNavigation: seaMap });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback, friend, earnedKey]);
  useEffect(() => { runtime.current?.update(view); if (fallback) setArrived(selected); }, [view, fallback, selected]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  const choose = (id: string) => { setArrived(fallback ? id : ''); setSelected(id); if (id) setMarked(id); };
  // One tap sails (Owner 20 Oct e1: too many taps from the sea map to a lesson); the circle-then-Set-sail step is gone.
  const tap = choose;
  const titleOf = (id: string) => { const module = modules.find(each => each.id === id); return module ? module.title[locale] || module.title.en : ''; };
  const chosen = modules.find(module => module.id === selected);
  const source = lessons.filter(lesson => lesson.moduleId === selected);
  const copy = chosen ? t.moduleStories[moduleNarrativeKey(selected, source.map(lesson => lesson.slug))] : null;
  return <section className="island-chart module-navigation-chart" aria-labelledby="island-chart-title">
    <header><div><h2 id="island-chart-title">{t.chartTitle}</h2><p>{t.voyageGuide}</p></div></header>
    <div className="module-voyage" data-mode={fallback ? 'fallback' : '3d'} data-selected={!!chosen}>
      <div className="module-voyage-world">
        <div className="module-voyage-toolbar">
          {chosen ? <button type="button" className="module-voyage-back" onClick={() => choose('')}><ArrowLeft size={18}/>{t.chartOverview}</button> : <span>{t.chartOverview}</span>}
          {!fallback && <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? <Play size={17}/> : <Pause size={17}/>}<span>{paused ? t.chartPlay : t.chartPause}</span></button>}
        </div>
        {!fallback && <div ref={host} className="module-voyage-canvas course-map-canvas" data-navigation={cameraMode} data-ready={ready} aria-hidden="true" {...drag}/>}
        {(!ready || fallback) && <div className="module-voyage-fallback" aria-hidden="true">
          {(chosen ? [chosen] : modules).map(module => <img key={module.id} src={moduleStoryArt(module.id, lessons.filter(lesson => lesson.moduleId === module.id).map(lesson => lesson.slug))} alt=""/>)}
        </div>}
        {!chosen && ready && !fallback && <div className="module-voyage-markers">{spreadSigns(anchors.filter(point => point.x > 3 && point.x < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90)).map((point) => <button type="button" key={point.id} onClick={() => tap(point.id)} aria-pressed={seaMap ? marked === point.id : undefined} style={{ left: `${point.x}%`, top: `${Math.min(82, point.y)}%` }} aria-label={modules.find(module => module.id === point.id)?.title[locale] || modules.find(module => module.id === point.id)?.title.en}><span className="voyage-sign-number">{units.findIndex(unit => unit.id === point.id) + 1}</span><span>{modules.find(module => module.id === point.id)?.title[locale] || modules.find(module => module.id === point.id)?.title.en}</span><ArrowRight size={16}/></button>)}</div>}
        {seaMap && !chosen && ready && !fallback && <SeaMapOverlay anchors={anchors.filter(point => (point.cx ?? point.x) > 3 && (point.cx ?? point.x) < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90)} current={units.find(unit => unit.current)?.id} marked={marked} title={titleOf(marked)} onSail={() => choose(marked)} sail={t.setSail} compass={t.seaMapCompass} paper={false}/>}
        {ready && !fallback && <div className="voyage-explore-tools"><p className="voyage-drag-hint">{seaMap && !chosen ? `${t.seaMapHint} ` : ''}{cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p><div className="course-map-tools">{seaMap && <div className="course-map-modes" role="group" aria-label={t.mapControls}>
          <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
          <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
        </div>}<VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div></div>}
      </div>
      {chosen && <section className="module-introduction" data-module-id={selected} data-arrived={arrived === selected} aria-live="polite">
        <h3>{chosen.title[locale] || chosen.title.en}</h3>
        {arrived !== selected && !fallback ? <p>{t.voyageArriving}</p> : <>
          <h4>{copy?.title}</h4><p>{copy?.story}</p>
          <p className="module-introduction-purpose"><strong>{t.storyMission}</strong> {copy?.purpose}</p>
          <MapLink className="module-enter" to={mapLink(classId, selected, courseId)}>{t.chartExplore}<ArrowRight size={18}/></MapLink>
        </>}
      </section>}
    </div>
    <nav aria-label={t.unitsNav} className="module-island-choices">{units.map(unit => {
      const module = modules.find(module => module.id === unit.id)!;
      return <button className="module-island-choice" type="button" data-module-id={unit.id} key={unit.id} aria-pressed={selected === unit.id} onClick={() => choose(unit.id)}>
        <strong>{module.title[locale] || module.title.en}</strong><small>{t.doneOf(unit.done, unit.total)}</small>
      </button>;
    })}</nav>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
  </section>;
}
export { LessonJourney as LessonPath, lessonPlate } from './LessonJourney';
