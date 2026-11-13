import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pause, Play, Hand, Orbit } from 'lucide-react';
import { Link as MapLink, useNavigate } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { countLessons, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { CourseDestinations } from './CourseDestinations';
import { COURSE_SIGN, desertSignStep, seaCompassBox, seaSignFloor, seaSignHeight, seaSignLimit, signPlace, signWidth, spreadSigns, type ChartUnit, type ChartView, type SeaBox } from './model';
import { getCompanionProgress } from './companionProgress';
import type { ChartAnchor, ChartScene } from './scene';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { DESERT_SET_OFF_ICON, SeaMapOverlay } from './SeaMapOverlay';
import { pageLook } from '@algorithmics/stage3d';
import { courseLook, desertLook } from './islandLooks';
import { desertCoursePlace, isDesertCourse } from './desertPlaces';
import './chart.css';

type Theme = 'luau' | 'posn' | 'other';
const themeOf = (slug: string): Theme => (slug === 'luau' || slug === 'posn' ? slug : 'other');
/** Each course as an archipelago on the same 3D sea as its modules: POSN's three friends' islands, Luau's harbour and beacon. */
export function courseUnits(courses: CourseMap['courses'], lessons: MapLesson[]): ChartUnit[] {
  const current = nextLesson(lessons)?.courseId;
  return courses.map(course => {
    const courseLessons = lessons.filter(lesson => lesson.courseId === course.id);
    const count = countLessons(courseLessons); const theme = themeOf(course.slug);
    const earned = [...new Set(courseLessons.map(lesson => lesson.moduleId))].flatMap(moduleId => {
      const progress = getCompanionProgress({ moduleId, lessons: courseLessons });
      return progress.form === 'evolved' ? progress.companions : [];
    });
    const state = count.total && count.completed === count.total ? 'done' : count.total && count.locked === count.total ? 'locked' : 'open';
    // 20a: the HKICO courses are three stops on one desert island, each at its own place; Pong rides there.
    const desert = isDesertCourse(course.slug)
      ? (({ models, flag }) => ({ cluster: models, flag, group: 'hkico', ground: 'sand' as const }))(desertLook(desertCoursePlace(course.slug), { done: state === 'done', current: course.id === current }))
      : null;
    return { id: course.id, earned, total: count.total, done: count.completed, current: course.id === current,
      scene: theme === 'posn' ? 'garden' : theme === 'luau' ? 'bridge' : 'unknown',
      // Its exam family's archipelago, or a look of its own for any new course (islandLooks.ts).
      ...(desert ?? (({ models, tint, flag }) => ({ cluster: models, tint, flag }))(courseLook(course.slug, course.id))),
      state };
  });
}

/** Two measured sizes, by sign id, are the same (so a measure that finds nothing new does not render again). */
const sameSizes = (a: Record<string, number>, b: Record<string, number>) => Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(id => a[id] === b[id]);

/**
 * The course chart (the Owner 13 Oct: "i want the course more fit along with the module and lesson select ... it feel not
 * belong"): the courses as archipelagos in the module chart's own 3D world, chosen the same way (sail closer, meet the
 * course, then explore its modules). The links are still the one real route through the authorized course map. Lite,
 * reduced motion and a failed scene keep the quest board.
 */
export function CourseChart({ courses, modules, lessons, classId, locale, t }: {
  courses: CourseMap['courses']; modules: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
}) {
  const prefs = useDevicePrefs();
  const [selected, setSelected] = useState(''), [arrived, setArrived] = useState('');
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const [anchors, setAnchors] = useState<ChartAnchor[]>([]), [signSpan, setSignSpan] = useState(18), [signStep, setSignStep] = useState(16), [signBox, setSignBox] = useState(0);
  const [signTall, setSignTall] = useState<Record<string, number>>({}), markers = useRef<HTMLDivElement | null>(null);
  const [signWide, setSignWide] = useState<Record<string, number>>({}), [signBoxWide, setSignBoxWide] = useState(0), [keepOut, setKeepOut] = useState<SeaBox | null>(null);
  // The sea map: the first tap circles an island on the chart, Set sail (or a second tap) sails there.
  const [marked, setMarked] = useState(''); const seaMap = pageLook() === 'cel';
  // On the sea map no sign sits above the grid's letter band, so it never hides B, or C to E (Relief 13 Nov 12:13).
  const signFloor = seaMap ? seaSignFloor(signBox) : 0;
  // The floor is a share of the signs' own box, so it is measured there, and again when that box changes size.
  const measureSignBox = useCallback((box: HTMLDivElement | null) => {
    if (!box) return;
    markers.current = box; setSignBox(box.clientHeight); setSignBoxWide(box.clientWidth);
    if (typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(() => { setSignBox(box.clientHeight); setSignBoxWide(box.clientWidth); }); watch.observe(box);
    return () => { watch.disconnect(); markers.current = null; };
  }, []);
  // Each sea-map sign's measured height and width, so a pile stacks by real heights and a sign in the compass's columns
  // stays above it (a sign's width and text do not change as it moves down), and the compass box in the sign box.
  useLayoutEffect(() => {
    if (!seaMap || typeof markers.current?.querySelectorAll !== 'function') return;
    const next: Record<string, number> = {}, wide: Record<string, number> = {};
    for (const sign of Array.from(markers.current.querySelectorAll<HTMLElement>('[data-sign-id]'))) { next[sign.dataset.signId ?? ''] = sign.offsetHeight; wide[sign.dataset.signId ?? ''] = sign.offsetWidth; }
    setSignTall(prev => sameSizes(prev, next) ? prev : next); setSignWide(prev => sameSizes(prev, wide) ? prev : wide);
    const dial = markers.current.parentElement?.querySelector<SVGSVGElement>('.sea-map-compass');
    const out = dial && typeof markers.current.getBoundingClientRect === 'function' ? seaCompassBox(markers.current.getBoundingClientRect(), dial.getBoundingClientRect(), parseFloat(getComputedStyle(dial).width)) : null;
    setKeepOut(prev => prev && out && (['left', 'top', 'right', 'bottom'] as const).every(side => prev[side] === out[side]) ? prev : out);
  });
  const signLimit = (point: ChartAnchor) => seaMap ? seaSignLimit(point.x, signWide[point.id], signTall[point.id], { width: signBoxWide, height: signBox }, keepOut) : 82;
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  const [heading, setHeading] = useState(0);
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>('pan');
  const drag = useVoyageDrag(runtime, cameraMode);
  const units = useMemo(() => courseUnits(courses, lessons), [courses, lessons]);
  const view = useMemo<ChartView>(() => ({ units, selected, path: [] }), [units, selected]);
  const earnedKey = units.map(unit => `${unit.id}:${unit.earned?.join(',') ?? ''}`).join('|');
  const currentView = useRef(view); currentView.current = view;
  const fallback = prefs.lite || prefs.reducedMotion || failed;
  useEffect(() => {
    if (fallback || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let cancelled = false; setReady(false);
    void import('./scene').then(({ mountChart }) => {
      if (cancelled || !host.current) return;
      runtime.current = mountChart(host.current, 'wun', currentView.current, () => { if (!cancelled) setReady(true); },
        () => { if (!cancelled) setFailed(true); }, points => { if (!cancelled) {
          // The signs hang in the box above the map tools, so a step is a share of that box, not of the whole canvas.
          const width = host.current?.clientWidth ?? 0, world = host.current?.parentElement;
          const tools = world ? parseFloat(getComputedStyle(world).getPropertyValue('--voyage-tools-height')) || 0 : 0;
          setAnchors(points); setSignSpan(signWidth(width, COURSE_SIGN)); setSignStep(desertSignStep(Math.max(0, (host.current?.clientHeight ?? 0) - tools), width, COURSE_SIGN));
        } },
        id => { if (!cancelled) setArrived(id); }, { freeNavigation: true, onHeading: setHeading });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback, earnedKey]);
  useEffect(() => { runtime.current?.update(view); }, [view]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  // Arrival opens the course's own sea of modules at once, no story card between (Owner 20 Oct 21:46: fewer taps).
  const navigate = useNavigate();
  useEffect(() => { if (selected && arrived === selected) navigate(mapLink(classId, '', selected)); }, [arrived, selected, classId, navigate]);
  if (fallback) return <CourseDestinations courses={courses} modules={modules} lessons={lessons} classId={classId} locale={locale} t={t}/>;
  const titleOf = (id: string) => { const course = courses.find(each => each.id === id); return course ? course.title[locale] ?? course.title.en : ''; };
  const chosen = courses.find(course => course.id === selected);
  const choose = (id: string) => { setArrived(''); setSelected(id); if (id) setMarked(id); };
  // One tap sails (Owner 20 Oct e1: too many taps from the sea map to a lesson); the circle-then-Set-sail step is gone.
  const tap = choose;
  return <section className="island-chart course-chart" aria-labelledby="course-chart-title">
    <header><div><h2 id="course-chart-title">{t.chooseCourse}</h2><p>{t.chooseCourseGuide}</p></div></header>
    <div className="module-voyage" data-mode="3d" data-selected={!!chosen}>
      {/* Above the world, not on it (story-r12, Relief 30 Oct 12:08: the label sat on the island art). */}
      <div className="module-voyage-toolbar">
        {chosen ? <button type="button" className="module-voyage-back" onClick={() => choose('')}><ArrowLeft size={18}/>{t.chartOverview}</button> : <span>{t.chartOverview}</span>}
        <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? <Play size={17}/> : <Pause size={17}/>}<span>{paused ? t.chartPlay : t.chartPause}</span></button>
      </div>
      <div className="module-voyage-world" data-sea-map={seaMap && !chosen}>
        <div ref={host} className="module-voyage-canvas course-map-canvas" data-navigation={cameraMode} data-ready={ready} aria-hidden="true" {...drag}/>
        {!chosen && ready && <div className="module-voyage-markers" ref={measureSignBox}>{spreadSigns(anchors.filter(point => point.x > 3 && point.x < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90), signSpan, point => { const sized = units.find(each => each.id === point.id)?.ground === 'sand' ? signStep : 10; return seaMap ? seaSignHeight(signTall[point.id], signBox, sized) : sized; }, signLimit, signFloor).map(point => {
          const unit = units.find(each => each.id === point.id), course = courses.find(each => each.id === point.id);
          // 17a on the course map: an HKICO stop's sign names its desert place, the course, and how many lessons are done.
          if (unit?.ground === 'sand' && course) {
            const where = t.desertPlaces[desertCoursePlace(course.slug)], count = t.doneOf(unit.done, unit.total), state = unit.state === 'done' ? 'done' : unit.current ? 'current' : 'ahead';
            return <button type="button" key={point.id} data-sign-id={point.id} className="desert-sign" data-sign-state={state} onClick={() => tap(point.id)} aria-pressed={seaMap ? marked === point.id : undefined} style={signPlace(point, signLimit(point), signFloor)} aria-label={`${where}: ${titleOf(point.id)}, ${count}${state === 'current' ? `. ${t.pongHere}` : ''}`}>
              <span className="voyage-sign-number">{units.indexOf(unit) + 1}</span><span className="desert-sign-text"><small className="desert-sign-place">{where}</small><span>{titleOf(point.id)}</span><small className="desert-sign-count">{unit.state === 'done' && <Check size={13} aria-hidden="true"/>}{count}</small></span><ArrowRight size={16}/></button>;
          }
          return <button type="button" key={point.id} data-sign-id={point.id} onClick={() => tap(point.id)} aria-pressed={seaMap ? marked === point.id : undefined} style={signPlace(point, signLimit(point), signFloor)} aria-label={titleOf(point.id)}><span className="voyage-sign-number">{units.findIndex(unit => unit.id === point.id) + 1}</span><span>{titleOf(point.id)}</span><ArrowRight size={16}/></button>;
        })}</div>}
        {seaMap && !chosen && ready && <SeaMapOverlay heading={heading} anchors={anchors.filter(point => (point.cx ?? point.x) > 3 && (point.cx ?? point.x) < 97 && (point.cy ?? point.y) > 8 && (point.cy ?? point.y) < 90)} current={units.find(unit => unit.current)?.id} marked={marked} title={titleOf(marked)} onSail={() => choose(marked)} {...(units.find(unit => unit.id === marked)?.ground === 'sand' ? { sail: t.setOff, icon: DESERT_SET_OFF_ICON } : { sail: t.setSail })} compass={t.seaMapCompass}/>}
        {ready && <div className="voyage-explore-tools"><p className="voyage-drag-hint">{t.seaMapHint} {cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p><div className="course-map-tools"><div className="course-map-modes" role="group" aria-label={t.mapControls}>
          <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
          <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
        </div><VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div></div>}
      </div>
      {chosen && <section className="module-introduction" data-course-id={selected} data-arrived={arrived === selected} aria-live="polite">
        <h3>{titleOf(selected)}</h3>
        <p>{t.voyageArriving}</p>
      </section>}
    </div>
    {/* Each course is also one direct link (class scope kept): a keyboard or screen reader user, or anyone who does not
        want the voyage, reaches the course's modules without the 3D sea. */}
    <nav aria-label={t.courseName} className="module-island-choices course-chart-choices">{units.map(unit => <div className="course-chart-choice" key={unit.id}>
      <button className="module-island-choice" type="button" data-course-id={unit.id} aria-pressed={selected === unit.id} onClick={() => choose(unit.id)}>
        <strong>{titleOf(unit.id)}</strong><small>{t.doneOf(unit.done, unit.total)}</small>
      </button>
      <MapLink className="course-chart-direct" to={mapLink(classId, '', unit.id)}>{t.courseDestinationOpen}<ArrowRight size={16} aria-hidden="true"/></MapLink>
    </div>)}</nav>
  </section>;
}
