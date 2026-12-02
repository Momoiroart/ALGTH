import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Compass, Pause, Play } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { MapLesson } from '../courseMapModel';
import { moduleScene } from './learningScenes';
import { desertPlace, isDesertCourse } from './desertPlaces';
import type { ChartView } from './model';
import type { ChartScene } from './scene';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { CircuitIslandPreview } from './CircuitIslandPreview';
import './chart.css';

/** Which island the lobby stage shows (Owner, 1 Dec: live 3D islands, not a small still). Coding Knight now has its own
 *  authored Blender island (sea-map-r1/knight.glb) and HKICO its desert place model, so neither is forced to a picture.
 *  Before that, Knight borrowed the HKICO camp (tester feedback 096da4b4); the cluster below keeps each on its own model.
 *  The picture is still the fallback for Lite, reduced motion and a scene that fails. */
export function lobbyIslandFallback(slugs: string[], activeSlug?: string): { posterOnly: boolean; cluster?: readonly string[] } {
  const knight = moduleScene(slugs) === 'knight' || /^ck-l\d+$/.test(activeSlug ?? '');
  const hkico = slugs.some(slug => isDesertCourse(slug));
  return { posterOnly: false, cluster: knight ? ['knight'] : hkico ? [desertPlace(slugs)] : undefined };
}

/** The same authored island as the map, framed for meeting its resident. No access state is written here. */
export function ModuleIslandScene({ lessons, art, title, t, activeSlug, posterOnly = false, overlay }: {
  lessons: MapLesson[]; art: string | undefined; title: string; t: StudentCopy; activeSlug?: string; posterOnly?: boolean;
  /** Fix pass 10 (r12 defect 5): what stands on the picture panel itself (the lobby's world chip and friend's words). */
  overlay?: ReactNode;
}) {
  const prefs = useDevicePrefs();
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const lobbyLook = lobbyIslandFallback(lessons.map(lesson => lesson.slug), activeSlug);
  const knightStill = lobbyLook.posterOnly && !!art;
  const hkico = lessons.some(lesson => isDesertCourse(lesson.slug));
  const circuit = (activeSlug ?? lessons[0]?.slug ?? '').startsWith('ck8-w1-');
  const fallback = circuit || posterOnly || knightStill || prefs.lite || prefs.reducedMotion || failed;
  const view = useMemo<ChartView>(() => {
    const id = lessons[0]?.moduleId ?? '';
    const done = lessons.filter(lesson => lesson.state === 'completed' || lesson.state === 'mastered').length;
    const scene = moduleScene(lessons.map(lesson => lesson.slug));
    const cluster = lobbyLook.cluster as ChartView['units'][number]['cluster'];
    return { selected: id, path: [], units: id ? [{ id, total: lessons.length, done, cluster, ...(hkico ? { ground: 'sand' as const } : {}),
      state: lessons.every(lesson => lesson.state === 'locked') ? 'locked' : done === lessons.length ? 'done' : 'open',
      current: true, scene,
    }] : [] };
  }, [lessons, activeSlug]);
  const currentView = useRef(view); currentView.current = view;
  const drag = useVoyageDrag(runtime);
  useEffect(() => {
    if (fallback || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let cancelled = false;
    setReady(false);
    void import('./scene').then(({ mountChart }) => {
      if (cancelled || !host.current) return;
      runtime.current = mountChart(host.current, 'wun', currentView.current,
        () => { if (!cancelled) setReady(true); }, () => { if (!cancelled) setFailed(true); });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback]);
  useEffect(() => { runtime.current?.update(view); }, [view]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  // A Knight still is drawn whole (Part 2 fix 1): the square picture sits on a soft, blurred copy of itself, so the
  // stage's other width reads as the same night and no edge of the lantern is cut away.
  if ((activeSlug ?? lessons[0]?.slug ?? '').startsWith('ck8-w1-')) return <CircuitIslandPreview title={title} t={t} overlay={overlay}/>;
  return <div className="module-story-world" data-mode={fallback ? 'fallback' : '3d'} data-ready={ready} data-paused={paused || undefined} data-still={knightStill ? 'knight' : posterOnly && art ? 'place' : undefined} role="group" aria-label={title}>
    {!fallback && <div ref={host} className="module-story-canvas" aria-hidden="true" {...drag}/>}
    {(!ready || fallback) && <div className="module-story-illustration" aria-hidden="true">
      {art && knightStill && <img className="module-story-backdrop" src={art} alt="" width={1024} height={1024}/>}
      {art ? <img src={art} alt="" width={1200} height={900} fetchPriority="high"/> : <Compass size={100} strokeWidth={1}/>}
    </div>}
    {overlay}
    {!fallback && !prefs.lite && !prefs.reducedMotion && <div className="module-story-tools">
      {ready && !fallback && <VoyageCameraControls runtime={runtime} t={t}/>}
      <button type="button" className="module-story-pause" onClick={() => setPaused(value => !value)} aria-pressed={paused}>
        {paused ? <Play size={16} aria-hidden="true"/> : <Pause size={16} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}
      </button>
    </div>}
  </div>;
}
