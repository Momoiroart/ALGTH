// MAP part 2 (Owner 13 Nov GO; PLAN_NOW sec MAP): the all-courses sea map in the new look, built from the same kit pieces
// as the HKICO desert map (MapFrame on the sea ground, MapStop, MapTrail, YouAreHere, the Set off bar and the place cards).
// In view on open: one sign per course on its islands (done / you are here / ahead / locked, in words and by shape), the
// Set sail bar for the circled course with the one next lesson beside it, and a row of course cards, each with a direct
// link to its modules. Set sail sails the boat (Pong rides off for an HKICO course) and opens the course's module map on
// arrival. Lite, calm motion and a scene that fails keep the same map in 2D: each course's own island picture on calm
// water, the dotted trail and Pong's "you are here". No list. Presentation only: never access, progress or grading.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Hand, Lock, Orbit, Pause, Play } from 'lucide-react';
import { Link as MapLink, useNavigate } from 'react-router';
import { MapFrame, MapStop, MapTrail, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, stopAlign, useShortStops, type KeepClear, type MapPoint, type MapStopState } from '@algorithmics/ui';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { LearnerLink } from '../LearnerLink';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import type { ChartUnit, ChartView } from './model';
import { getCompanionProgress } from './companionProgress';
import type { ChartAnchor, ChartScene } from './scene';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { courseLook, desertLook } from './islandLooks';
import { desertCoursePlace, isDesertCourse } from './desertPlaces';
import { fallbackPoints, herePoint, placePicture } from './DesertMap';
import './chart.css';
import './desert-map.css';
import './course-sea.css';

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

const seaPictures = import.meta.glob<string>('./assets/sea-map-r1/island-*.webp', { eager: true, query: '?url', import: 'default' });
/** A course's own picture: an HKICO course's desert place, any other course's first island (art/sea-map-r1, Blender). */
export function coursePicture(unit: Pick<ChartUnit, 'cluster' | 'ground'>, slug: string) {
  if (unit.ground === 'sand' || isDesertCourse(slug)) return placePicture(desertCoursePlace(slug));
  return seaPictures[`./assets/sea-map-r1/island-${unit.cluster?.[0] ?? 'meadow'}.webp`] ?? seaPictures['./assets/sea-map-r1/island-meadow.webp'];
}

/** The map's state for a course: finished, where Pong is, every lesson shut, or one still to sail to. */
export function courseState(unit: Pick<ChartUnit, 'state' | 'current'>): MapStopState {
  if (unit.state === 'done') return 'done';
  if (unit.current) return 'now';
  return unit.state === 'locked' ? 'locked' : 'ahead';
}

/** The stage's size in px, kept current. */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const node = ref.current; if (!node) return;
    const read = () => setBox(was => (was.width === node.clientWidth && was.height === node.clientHeight ? was : { width: node.clientWidth, height: node.clientHeight }));
    read();
    if (typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(read); watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return [ref, box] as const;
}

export function CourseChart({ courses, lessons, classId, locale, t, kind }: {
  courses: CourseMap['courses']; modules?: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
  /** Which lesson player a course opens (warms it on hover), for the next lesson link. */
  kind?: (courseId: string) => string | undefined;
}) {
  const e = t.exp;
  const prefs = useDevicePrefs();
  const [failed, setFailed] = useState(false), [ready, setReady] = useState(false), [paused, setPaused] = useState(false);
  const [stage, box] = useBox<HTMLDivElement>();
  // A phone (a stage under 500 px wide) shows the sea in 2D: there the 3D sea stood six courses' islands small in the
  // middle, their signs on long posts and pins (MAP round 2); the 2D map gives each course its own row and picture.
  const narrow = box.width > 0 && box.width < 500;
  const fallback = prefs.lite || prefs.reducedMotion || failed || narrow;
  const [anchors, setAnchors] = useState<ChartAnchor[]>([]);
  const [circled, setCircled] = useState(''), [riding, setRiding] = useState('');
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>('pan');
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  const drag = useVoyageDrag(runtime, cameraMode);
  const navigate = useNavigate();
  const units = useMemo(() => courseUnits(courses, lessons), [courses, lessons]);
  const view = useMemo<ChartView>(() => ({ units, selected: riding, path: [] }), [units, riding]);
  const currentView = useRef(view); currentView.current = view;
  // Arrival opens the course's own map of modules at once (Owner 20 Oct 21:46: fewer taps).
  const arrive = useRef((id: string) => navigate(mapLink(classId, '', id))); arrive.current = id => navigate(mapLink(classId, '', id));
  const ridingTo = useRef(''); ridingTo.current = riding;
  const unitsKey = units.map(unit => `${unit.id}:${unit.state}:${unit.current}:${unit.earned?.join(',') ?? ''}`).join('|');
  useEffect(() => {
    if (fallback || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let cancelled = false; setReady(false);
    void import('./scene').then(({ mountChart }) => {
      if (cancelled || !host.current) return;
      runtime.current = mountChart(host.current, 'wun', currentView.current, () => { if (!cancelled) setReady(true); },
        () => { if (!cancelled) setFailed(true); }, points => { if (!cancelled) setAnchors(points); },
        id => { if (!cancelled && id && id === ridingTo.current) arrive.current(id); }, { paper: false, freeNavigation: true, lift: true });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback, unitsKey]);
  useEffect(() => { runtime.current?.update(view); }, [view]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  // A voyage that never reports its arrival (a paused or slow scene) still opens the course.
  useEffect(() => {
    if (!riding) return;
    const late = window.setTimeout(() => arrive.current(riding), 4000);
    return () => window.clearTimeout(late);
  }, [riding]);

  const titleOf = (id: string) => { const course = courses.find(each => each.id === id); return course ? course.title[locale] ?? course.title.en ?? '' : ''; };
  const slugOf = (id: string) => courses.find(each => each.id === id)?.slug ?? '';
  const now = Math.max(0, units.findIndex(unit => unit.current));
  // The circled course: the one tapped, else where Pong is, else the first.
  const chosen = units.find(unit => unit.id === circled) ?? units.find(unit => unit.current) ?? units[0];
  const chosenIndex = chosen ? units.indexOf(chosen) : -1;
  const sand = chosen?.ground === 'sand';
  const setOff = () => {
    if (!chosen) return;
    if (fallback || !ready || riding === chosen.id) { arrive.current(chosen.id); return; }
    setRiding(chosen.id);
  };
  const overview = () => { setRiding(''); runtime.current?.resetCamera(); };
  const stateWords = (state: MapStopState) => state === 'done' ? e.stopDone : state === 'now' ? e.stopNow : state === 'locked' ? t.stateLocked : e.stopAhead;
  const whereOf = (unit: ChartUnit) => unit.ground === 'sand' ? t.desertPlaces[desertCoursePlace(slugOf(unit.id))] : undefined;

  const aspect = box.height > 0 ? box.width / box.height : 1.6;
  // The island's size on the 2D map: a sign stands on its top edge.
  // On a tall map an island is at most 0.9 x the gap to the next island in its own column (two columns zigzag), so islands
  // never stand on each other (MAP round 2: at 768 the six 163 px islands overlapped down each column).
  const column = aspect < 1.3 && units.length > 2 && box.height ? .9 * 2 * (box.height * .64) / (units.length - 1) : Infinity;
  const island = Math.min(200, column, Math.max(96, box.width * (aspect >= 1.3 ? .17 : .3)));
  // On a tall map the first island stands just under its sign (the signs' headroom + the sign's rise above its island), not
  // at a quarter of the stage: six courses need the room (MAP round 2: on the phone each sign stood over the island before it).
  const firstAt = box.height && aspect < 1.3 ? Math.min(26, ((66 + island * .36 + 6) / box.height) * 100) : 26;
  const flat = fallbackPoints(units.length, aspect, box.height ? ((island / 2 + 6) / box.height) * 100 : 10, firstAt);
  // Short signs (number and course; the Set sail bar says the circled one's count) on a phone or a tablet. On a wider map
  // every sign starts full and the kit's measure (useShortStops) shortens and leans only the ones that would cover another.
  const compact = box.width > 0 && box.width < 640;
  const showSigns = fallback || ready;
  const headroom = box.height ? ((compact ? 66 : 100) / box.height) * 100 : 20;
  const signAt = (unit: ChartUnit, index: number): MapPoint | undefined => {
    if (fallback || !ready) {
      const point = flat[index]!;
      return { x: point.x, y: Math.max(headroom, box.height ? point.y - (island * .36 / box.height) * 100 : point.y - 12) };
    }
    const anchor = anchors.find(each => each.id === unit.id);
    if (!anchor) return undefined;
    const cx = anchor.cx ?? anchor.x, cy = anchor.cy ?? anchor.y;
    const top = Math.max(4, 2 * cy - (anchor.y - 3));
    if (cx < 2 || cx > 98 || top > 96) return undefined;
    return { x: cx, y: Math.max(headroom, top) };
  };
  // Pong stands on its own course's island, under the sign: with six islands close together, a spot part-way along the
  // trail lands on the neighbour's sign (the flat 1920 map put "Pong is here" over sign 3).
  // On a tall map (two columns of islands) Pong stands on the island's outer half: the neighbours' signs lean in towards the
  // middle, and the phone map put Pong against sign 5. (On a wide map the kit's pill shows its face only if it meets a sign.)
  const stood = fallback || !ready ? herePoint(flat, now, { island, height: box.height }) : undefined;
  const outward = stood && aspect < 1.3 && box.width ? Math.sign(stood.x - 50) * (island * .2 / box.width) * 100 : 0;
  const here = stood && { x: Math.min(94, Math.max(6, stood.x + outward)), y: stood.y };
  const spots = units.map((unit, index) => ({ unit, at: signAt(unit, index) }));
  // On the 3D sea the HKICO courses share one sand island, one stop at the back and two in front: the front signs lean
  // outward on their tails, so the back stop's island shows between them (MAP round 2: at 1440 the Python workshop was
  // hidden behind signs 5 and 6).
  const sandAt = !fallback && ready ? spots.filter(({ unit, at }) => unit.ground === 'sand' && at).map(({ at }) => at!.x) : [];
  const sandMiddle = sandAt.length > 1 ? sandAt.reduce((sum, x) => sum + x, 0) / sandAt.length : undefined;
  // A sign with another course's islands just above its own leans away from them on its tail, so it never stands over them
  // (MAP round 2: at 1366 the circled HKICO Python sign hid Luau's islands; a full sign is about 100 px tall).
  // Its tail then points at its island's far shoulder, so the sign clears the neighbour's islands whole.
  const islandOf = (id: string) => { const anchor = anchors.find(each => each.id === id); return anchor && { x: anchor.cx ?? anchor.x, y: anchor.cy ?? anchor.y, w: anchor.w ?? 0 }; };
  const awayOf = (unit: ChartUnit, at: MapPoint) => {
    if (fallback || !ready || !box.width || !box.height) return undefined;
    const above = units.filter(other => other.id !== unit.id && other.ground !== unit.ground).map(other => islandOf(other.id))
      .find(spot => spot && spot.y < at.y && (at.y - spot.y) * box.height / 100 < 150 && Math.abs(spot.x - at.x) * box.width / 100 < 100);
    return above && (above.x < at.x ? 12 : 88);
  };
  // The sand island's front signs do the same, so the back stop shows between them on a tablet too (768: short signs).
  const shoulder = (unit: ChartUnit, at: MapPoint, align: 12 | 88) => ({ x: at.x + (align === 12 ? .3 : -.3) * (islandOf(unit.id)?.w ?? 0), align });
  const standOf = (unit: ChartUnit, at: MapPoint): { x: number; align: number } => {
    const away = awayOf(unit, at);
    if (away !== undefined) return shoulder(unit, at, away);
    if (sandMiddle === undefined || unit.ground !== 'sand' || Math.abs(at.x - sandMiddle) < 1) return { x: at.x, align: stopAlign(at.x) };
    return shoulder(unit, at, at.x < sandMiddle ? 88 : 12);
  };
  // The back stop's island itself is kept clear: the middle of its island (half its width and height) is a place no other
  // sign may cover; a front sign leans, lifts or stands as a pin instead (MAP round 2: at 768 the short front signs still
  // met over the Python workshop).
  const back = sandAt.length > 2 ? units.filter(unit => unit.ground === 'sand').map(unit => ({ unit, anchor: anchors.find(each => each.id === unit.id) }))
    .filter(each => each.anchor?.cy !== undefined && each.anchor.w !== undefined).sort((a, b) => a.anchor!.cy! - b.anchor!.cy!)[0] : undefined;
  const keep: KeepClear[] = back ? (() => {
    const { cx = back.anchor!.x, cy, w = 0, y } = back.anchor!, bottom = y - 3, half = (bottom - cy!) / 2;
    return [{ id: back.unit.id, box: { left: cx - w / 4, right: cx + w / 4, top: cy! - half, bottom: cy! + half } }];
  })() : [];
  const signKey = `${box.width}x${box.height}|${chosen?.id}|${t.setSail}|${spots.map(({ at }) => at ? `${Math.round(at.x)},${Math.round(at.y)}` : '-').join(' ')}`;
  // Measured in every size: short signs too lean apart on their tails when two islands sit close (the three HKICO stops).
  const short = useShortStops(stage, `${signKey}|${compact}|${keep.map(({ box: k }) => [k.left, k.top].map(Math.round).join(',')).join(' ')}`,
    [chosen?.id ?? '', units[now]?.id ?? ''], showSigns, keep);
  const picture = (unit: ChartUnit, size: number) => <img src={coursePicture(unit, slugOf(unit.id))} alt="" width={size} height={size}/>;
  // The one next lesson, beside Set sail, when the circled course holds it.
  const next = nextLesson(lessons);

  const stageBody = <div className="course-sea-stage" ref={stage} data-mode={fallback ? 'flat' : '3d'} data-ready={ready || undefined}>
    {!fallback && <div ref={host} className="kit-map-fill desert-map-canvas" data-navigation={cameraMode} aria-hidden="true" {...drag}/>}
    {(fallback || !ready) && <div className="course-sea-flat" aria-hidden="true">
      <MapTrail points={flat} walked={now} aspect={aspect}/>
      {units.map((unit, index) => <img key={unit.id} className="course-sea-island" data-state={courseState(unit)} src={coursePicture(unit, slugOf(unit.id))} alt=""
        width={256} height={256} draggable={false} style={{ left: `${flat[index]!.x}%`, top: `${flat[index]!.y}%`, width: `${island}px` }}/>)}
      {here && <YouAreHere x={here.x} y={here.y} label={t.pongHere} compact={compact} picture={<img src={PONG_PORTRAIT} alt="" width={40} height={40}/>}/>}
    </div>}
    {showSigns && spots.map(({ unit, at }, index) => {
      if (!at) return null;
      const state = courseState(unit), count = t.doneOf(unit.done, unit.total), where = whereOf(unit);
      const stood = short?.get(unit.id), stand = standOf(unit, at);
      return <MapStop key={unit.id} stopId={unit.id} x={stand.x} y={at.y} align={stood?.align ?? stand.align} lift={stood?.lift} pin={stood?.pin} number={index + 1} place={titleOf(unit.id)} topic={where}
        count={count} state={state} stateLabel={[stateWords(state), where, count].filter(Boolean).join('. ')}
        mark={state === 'done' ? <Check strokeWidth={3}/> : state === 'locked' ? <Lock/> : undefined}
        pressed={unit.id === chosen?.id} compact={compact || short?.has(unit.id)} onSelect={() => setCircled(unit.id)}/>;
    })}
  </div>;

  return <div className="course-sea">
    <MapFrame
      ground="sea"
      title={t.chooseCourse}
      hint={t.seaMapHint}
      toolbar={<>
        {riding ? <button type="button" className="desert-map-pill" onClick={overview}><ArrowLeft size={18} aria-hidden="true"/>{t.chartOverview}</button>
          : <span className="desert-map-pill" data-static="">{t.chartOverview}</span>}
        {!fallback && <button type="button" className="desert-map-pill" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
          {paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}</button>}
      </>}
      stage={stageBody}
      bar={chosen && <SetOffBar picture={picture(chosen, 48)}
        place={e.stopName(chosenIndex + 1, titleOf(chosen.id))}
        detail={[whereOf(chosen), t.doneOf(chosen.done, chosen.total)].filter(Boolean).join(' · ')}
        action={sand ? t.setOff : t.setSail} actionIcon={<ArrowRight/>} onAction={setOff}
        extra={next && next.courseId === chosen.id ? <LearnerLink className="lf-btn course-sea-next" data-main-action="" to={lessonLink(next.id, classId, next)} lessonKind={kind?.(next.courseId)}>
          <Play size={18} aria-hidden="true"/>{t.nextLesson}
        </LearnerLink> : undefined}/>}
      tools={!fallback && ready ? <>
        <p className="desert-map-hint">{cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p>
        <div className="course-map-tools"><div className="course-map-modes" role="group" aria-label={t.mapControls}>
          <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
          <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
        </div><VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div>
      </> : undefined}
      cards={<PlaceCardRow label={t.seaRouteLabel}>{units.map((unit, index) => {
        const state = courseState(unit), where = whereOf(unit);
        return <PlaceCard key={unit.id} picture={picture(unit, 48)} title={`${index + 1} · ${titleOf(unit.id)}`}
          count={[where, t.doneOf(unit.done, unit.total)].filter(Boolean).join(' · ')} state={state} stateLabel={stateWords(state)}
          pressed={unit.id === chosen?.id} onSelect={() => setCircled(unit.id)}
          // Each course is also one direct link (class scope kept): a keyboard or screen reader user, or anyone who does
          // not want the voyage, reaches the course's modules without the 3D sea.
          after={<MapLink className="course-sea-open" to={mapLink(classId, '', unit.id)}>{t.courseDestinationOpen}<ArrowRight size={18} aria-hidden="true"/></MapLink>}/>;
      })}</PlaceCardRow>}
    />
  </div>;
}
