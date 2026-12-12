// MAP part 2 (Owner 13 Nov GO; PLAN_NOW sec MAP): the all-courses sea map in the new look, built from the same kit pieces
// as the HKICO desert map (MapFrame on the sea ground, MapStop, MapTrail, YouAreHere, the Set off bar and the place cards).
// In view on open: one sign per course on its islands (done / you are here / ahead / locked, in words and by shape), the
// Set sail bar for the circled course with the one next lesson beside it, and a row of course cards, each with a direct
// link to its modules. Set sail sails the boat (Pong rides off for an HKICO course) and opens the course's module map on
// arrival. Lite, calm motion and a scene that fails keep the same map in 2D: each course's own island picture on calm
// water, the dotted trail and Pong's "you are here". No list. Presentation only: never access, progress or grading.
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useBox, useChartScene } from './useChartScene';
import { ArrowLeft, ArrowRight, Check, Hand, Lock, Orbit, Pause, Play } from 'lucide-react';
import { Link as MapLink, useNavigate } from 'react-router';
import { MapFrame, MapStop, MapTrail, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, stopAlign, useShortStops, type KeepClear, type MapPoint, type MapStopState } from '@algorithmics/ui';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { LearnerLink } from '../LearnerLink';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import type { ChartUnit } from './model';
import { getCompanionProgress } from './companionProgress';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { courseLook, desertLook } from './islandLooks';
import { hallFor } from '../harbor/hkicoHall';
import { desertCoursePlace, isDesertCourse } from './desertPlaces';
import { fallbackPoints, herePoint, placePicture } from './DesertMap';
import { SeaMapOverlay } from './SeaMapOverlay';
import './chart.css';
import './desert-map.css';
import './course-sea.css';

type Theme = 'luau' | 'posn' | 'other';
/** The chart's rhumb-line bearings from the compass, its dashed sea lanes and its shoals (percent of the stage). */
const RHUMB = [100, 115, 130, 145, 160, 175, 190, 205, 220] as const;
const LANES = ['M 2 30 C 18 24, 30 40, 44 34', 'M 98 46 C 86 52, 78 40, 66 50', 'M 30 96 C 34 84, 46 82, 52 74'] as const;
const SHOALS: readonly (readonly [number, number, number, number])[] = [[24, 60, 5, 1.6], [76, 30, 4, 1.4], [60, 92, 6, 1.5]];
/** Small still islets and a shoal on the 2D chart: [x %, y %, width px], at the chart's edges, clear of the courses. */
const ISLETS: readonly (readonly [number, number, number])[] = [[16, 22, 46], [82, 18, 38], [88, 64, 52], [14, 80, 40], [70, 88, 30]];
/** Where the 2D chart's wave strokes sit (percent of the stage), clear of the middle where the courses stand. */
const WAVES: readonly (readonly [number, number])[] = [[8, 14], [70, 10], [84, 30], [6, 44], [78, 58], [12, 74], [64, 82], [36, 92], [86, 88], [40, 20]];
const themeOf = (slug: string): Theme => slug === 'luau' ? 'luau'
  : slug === 'posn' || slug.startsWith('posn-') || slug.startsWith('fastx') ? 'posn' : 'other';
/**
 * Where a course stands on the sea: the Owner's order on every list (CLAUDE.md rule 2) - HKICO (Python first, Owner 13 Nov
 * Q4, then Blockly, Scratch and any other HKICO course), fastx POSN (posn-python), POSN, Luau, any other course, robotics
 * last. Only the map's order: which lesson Keep building opens is unchanged.
 */
export function courseRank(slug: string): number {
  const key = slug.toLowerCase();
  const fixed = ['hkico-python', 'hkico-blockly', 'hkico-scratch'].indexOf(key);
  if (fixed >= 0) return fixed;
  if (isDesertCourse(key)) return 3;
  if (key === 'posn-python' || key.startsWith('fastx')) return 4;
  if (key === 'posn' || key.startsWith('posn-')) return 5;
  if (key === 'luau' || key.startsWith('luau-')) return 6;
  return key.startsWith('robotics') ? 8 : 7;
}
/** Each course as an archipelago on the same 3D sea as its modules: POSN's three friends' islands, Luau's harbour and beacon. */
export function courseUnits(courses: CourseMap['courses'], lessons: MapLesson[]): ChartUnit[] {
  const current = nextLesson(lessons)?.courseId;
  const ordered = courses.map((course, index) => ({ course, index })).sort((a, b) => courseRank(a.course.slug) - courseRank(b.course.slug) || a.index - b.index).map(({ course }) => course);
  return ordered.map(course => {
    const courseLessons = lessons.filter(lesson => lesson.courseId === course.id);
    const count = countLessons(courseLessons); const theme = themeOf(course.slug);
    const earned = [...new Set(courseLessons.map(lesson => lesson.moduleId))].flatMap(moduleId => {
      const progress = getCompanionProgress({ moduleId, lessons: courseLessons });
      return progress.form === 'evolved' ? progress.companions : [];
    });
    const state = count.total && count.completed === count.total ? 'done' : count.total && count.locked === count.total ? 'locked' : 'open';
    // The hall has its own sea berth. Only the other HKICO stops share the sand island.
    const destination = hallFor(course.slug)
      ? { cluster: ['hkico-hall'] as const }
      : isDesertCourse(course.slug)
        ? (({ models, flag }) => ({ cluster: models, flag, group: 'hkico', ground: 'sand' as const }))(desertLook(desertCoursePlace(course.slug), { done: state === 'done', current: course.id === current }))
        : null;
    return { id: course.id, earned, total: count.total, done: count.completed, current: course.id === current,
      scene: theme === 'posn' ? 'garden' : theme === 'luau' ? 'bridge' : 'unknown',
      // Owner findings 4 and 7 (1 Dec): one island per course at one size, the same model the flat map pictures. A 2-3 island
      // cluster shrank each island to 0.56-0.66, and Coding Knight was a 2D picture over a hidden plane. Knight now has its
      // own Blender lantern island (assets/sea-map-r1/knight.glb), lit and scaled like the rest.
      ...(destination ?? (({ models, tint, flag }) => ({ cluster: course.slug === 'coding-knight' ? ['knight'] : models.slice(0, 1), tint, flag }))(courseLook(course.slug, course.id))),
      state };
  });
}

import { islandPicture } from '../assets/assetRegistry';
/** A course's own picture: an HKICO course's desert place, any other course's first island (art/sea-map-r1, Blender). */
export function coursePicture(unit: Pick<ChartUnit, 'cluster' | 'ground'>, slug: string) {
  // The all-courses Knight and Knight World 1 show the lantern isle; Worlds 2 and 3 show their own island (Owner, 1 Dec).
  if (slug === 'coding-knight' && (!unit.cluster || unit.cluster[0] === 'knight')) return islandPicture('knight');
  const hall = hallFor(slug);
  if (hall) return hall.chart;
  if (unit.ground === 'sand' || isDesertCourse(slug)) return placePicture(desertCoursePlace(slug));
  return islandPicture(unit.cluster?.[0]);
}

/** The map's state for a course: finished, where Pong is, every lesson shut, or one still to sail to. */
export function courseState(unit: Pick<ChartUnit, 'state' | 'current'>): MapStopState {
  if (unit.state === 'done') return 'done';
  if (unit.current) return 'now';
  return unit.state === 'locked' ? 'locked' : 'ahead';
}

/**
 * Where Pong stands on the sea: the index of the current course (-1 for none), and how far the trail is walked (MapTrail's
 * `walked`: -1 walks none, the last index walks it all, which only a learner who finished every course has earned).
 */
export function whereIsPong(units: readonly Pick<ChartUnit, 'state' | 'current'>[]): { current: number; walked: number } {
  const current = units.findIndex(unit => unit.current);
  if (current >= 0) return { current, walked: current };
  return { current, walked: units.length > 0 && units.every(unit => unit.state === 'done') ? units.length - 1 : -1 };
}

export function CourseChart({ courses, lessons, classId, locale, t, kind, moduleMap, focusDestinations = false, onChoose }: {
  courses: CourseMap['courses']; modules?: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
  /** Which lesson player a course opens (warms it on hover), for the next lesson link. */
  kind?: (courseId: string) => string | undefined;
  /** A course's modules use the same sea and kit, with module destinations instead of course destinations. */
  focusDestinations?: boolean;
  /** S1 Harbor (Director 87524): tells the page which course is circled, so its story card follows the 3D selection. */
  onChoose?: (courseId: string) => void;
  moduleMap?: { units: ChartUnit[]; courseId: string; friend: 'wun' | 'tumtum' | 'tao' };
}) {
  const e = t.exp;
  const prefs = useDevicePrefs();
  const [stage, box] = useBox<HTMLDivElement>();
  // A phone (a stage under 500 px wide) shows the sea in 2D: there the 3D sea stood six courses' islands small in the
  // middle, their signs on long posts and pins (MAP round 2); the 2D map gives each course its own row and picture.
  const [viewportNarrow, setViewportNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 500);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 499px)');
    const read = () => setViewportNarrow(query.matches);
    read(); query.addEventListener('change', read); return () => query.removeEventListener('change', read);
  }, []);
  const narrow = viewportNarrow || (box.outerWidth > 0 && box.outerWidth < 500);
  const [circled, setCircled] = useState('');
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>('pan');
  const navigate = useNavigate();
  const courseIslands = useMemo(() => courseUnits(courses, lessons), [courses, lessons]);
  const units = moduleMap?.units ?? courseIslands;
  // The circled course: the one tapped, else where Pong is, else the first.
  const chosen = units.find(unit => unit.id === circled) ?? units.find(unit => unit.current) ?? units[0];
  useEffect(() => { if (chosen) onChoose?.(chosen.id); }, [chosen?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const destination = (id: string) => moduleMap ? mapLink(classId, id, moduleMap.courseId) : mapLink(classId, '', id);
  const { host, runtime, fallback, ready, anchors, riding, paused, setPaused, go, overview } = useChartScene({
    // Before ResizeObserver's first read, use the viewport to avoid loading and immediately disposing the phone's 3D sea.
    off: prefs.lite || prefs.reducedMotion || narrow || (box.width === 0 && typeof window !== 'undefined' && window.innerWidth < 500),
    // Part 2 fix pass 2: the all-courses overview is the target's sea chart again (s-courses-sea-old.png: parchment, ink
    // outlines, the 6 x 4 grid); a course's module map stays the live sea.
    friend: moduleMap?.friend ?? 'wun', units, highlighted: moduleMap ? undefined : chosen?.id,
    // Director S1-COURSE-SEA-0303: the course selector sails the Harbor sea (live water, no parchment shader).
    options: { paper: !moduleMap && !focusDestinations, harbour: focusDestinations, freeNavigation: true, lift: true },
    onArrive: id => navigate(destination(id), { state: moduleMap ? undefined : { courseArrival: true } }),
  });
  const drag = useVoyageDrag(runtime, cameraMode);

  const titleOf = (id: string) => { const course = courses.find(each => each.id === id); return course ? course.title[locale] ?? course.title.en ?? '' : ''; };
  const slugOf = (id: string) => courses.find(each => each.id === id)?.slug ?? '';
  // Where Pong is: the course holding the next lesson. With none (every course finished, or none open yet) Pong stands
  // nowhere, and the trail is walked to the end only when every course is done (gate MAP fix 3: it fell back to course 1).
  const { current, walked } = whereIsPong(units);
  const chosenIndex = chosen ? units.indexOf(chosen) : -1;
  const sand = chosen?.ground === 'sand';
  const setOff = () => { if (chosen) go(chosen.id); };
  const stateWords = (state: MapStopState) => state === 'done' ? e.stopDone : state === 'now' ? e.stopNow : state === 'locked' ? t.stateLocked : e.stopAhead;

  const aspect = box.height > 0 ? box.width / box.height : 1.6;
  // The island's size on the 2D map: a sign stands on its top edge.
  // On a tall map an island is at most 0.9 x the gap to the next island in its own column (two columns zigzag), so islands
  // never stand on each other (MAP round 2: at 768 the six 163 px islands overlapped down each column).
  const column = aspect < 1.3 && units.length > 2 && box.height ? .9 * 2 * (box.height * .64) / (units.length - 1) : Infinity;
  // Fix pass 10 (r12 defect 3): one course alone on a wide map stands larger (it was a small island in a big sea at 1440).
  const wideSingleFlat = fallback && units.length === 1 && !moduleMap && aspect >= 1.3;
  const island = Math.min(wideSingleFlat ? 360 : units.length === 1 && !moduleMap ? 240 : 200, column, Math.max(96, box.width * (aspect >= 1.3 ? (units.length === 1 && !moduleMap ? (wideSingleFlat ? .3 : .24) : .17) : .3)));
  // On a tall map the first island stands just under its sign (the signs' headroom + the sign's rise above its island), not
  // at a quarter of the stage: six courses need the room (MAP round 2: on the phone each sign stood over the island before it).
  const firstAt = box.height && aspect < 1.3 ? Math.min(26, ((66 + island * .45 + 6) / box.height) * 100) : 26;
  const flat = wideSingleFlat
    ? [{ x: 50, y: 56 }]
    : fallbackPoints(units.length, aspect, box.height ? ((island / 2 + 6) / box.height) * 100 : 10, firstAt);
  // Short signs (number and course; the Set sail bar says the circled one's count) on a phone or a tablet. On a wider map
  // every sign starts full and the kit's measure (useShortStops) shortens and leans only the ones that would cover another.
  const compact = box.width > 0 && box.width < 640;
  const showSigns = fallback || ready;
  const headroom = box.height ? ((compact ? 66 : 100) / box.height) * 100 : 20;
  const signAt = (unit: ChartUnit, index: number): MapPoint | undefined => {
    if (fallback || !ready) {
      const point = flat[index]!;
      // The plaque's tail on the island's top (Part 2 fix pass 2: the recut pictures fill 97% of their square, so the top
      // is .47 of the picture above its centre; the tail ends just above it).
      return { x: point.x, y: Math.max(headroom, box.height ? point.y - (island * .45 / box.height) * 100 : point.y - 12) };
    }
    const anchor = anchors.find(each => each.id === unit.id);
    if (!anchor) return flat[index] ?? { x: 50, y: 50 };
    const cx = anchor.cx ?? anchor.x, cy = anchor.cy ?? anchor.y;
    // A still picture's drawn tower starts a little inside its square: the plaque's tail comes down onto it (fix pass 2).
    const top = Math.max(4, 2 * cy - (anchor.y - 3) + (unit.still ? (anchor.y - 3 - cy) * 2 * .07 : 0));
    if (!Number.isFinite(cx) || !Number.isFinite(top)) return flat[index] ?? { x: 50, y: 50 };
    return { x: cx, y: Math.max(headroom, top) };
  };
  // Pong stands on its own course's island, under the sign: with six islands close together, a spot part-way along the
  // trail lands on the neighbour's sign (the flat 1920 map put "Pong is here" over sign 3).
  // On a tall map (two columns of islands) Pong stands on the island's outer half: the neighbours' signs lean in towards the
  // middle, and the phone map put Pong against sign 5. (On a wide map the kit's pill shows its face only if it meets a sign.)
  // One course alone in the middle (Part 2 fix 4): Pong waits on the water to its left, level with the island and clear of
  // its edge (the recut picture fills 97% of its square; the pill is about 48 px wide), on a wide map as on a tall one.
  const alone = units.length === 1;
  // The all-courses chart with one course: listed once, in the bar (Impeccable A r6).
  const single = alone && !moduleMap;
  const stood = (fallback || !ready) && current >= 0
    ? alone ? flat[current] : herePoint(flat, current, { island, height: box.height }) : undefined;
  const outward = !stood || !box.width ? 0 : alone ? -(island * .5 + 44) / box.width * 100
    : aspect < 1.3 ? Math.sign(stood.x - 50) * island * .2 / box.width * 100 : 0;
  const here = stood && { x: Math.min(94, Math.max(6, stood.x + outward)), y: stood.y };
  const spots = units.map((unit, index) => ({ unit, at: signAt(unit, index) }));
  // The HKICO courses share one sand island with a full row of destinations. Seed the outer signs with outward leans;
  // camera rotation can still put their projected anchors close together. useShortStops measures the final signs against
  // all projected island boxes below; these initial leans alone are not a collision guarantee.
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
  // Move a leaning sign's tail onto its own island's shoulder; the measured keep-clear pass resolves remaining conflicts.
  const shoulder = (unit: ChartUnit, at: MapPoint, align: 12 | 88) => ({ x: at.x + (align === 12 ? .3 : -.3) * (islandOf(unit.id)?.w ?? 0), align });
  const standOf = (unit: ChartUnit, at: MapPoint): { x: number; align: number } => {
    const away = awayOf(unit, at);
    if (away !== undefined) return shoulder(unit, at, away);
    if (sandMiddle === undefined || unit.ground !== 'sand' || Math.abs(at.x - sandMiddle) < 1) return { x: at.x, align: stopAlign(at.x) };
    return shoulder(unit, at, at.x < sandMiddle ? 88 : 12);
  };
  // Protect every island, not only the back HKICO stop. The recut flat pictures fill 97% of their square (bca20099);
  // live anchors already bound the model itself.
  const keep: KeepClear[] = units.flatMap((unit, index) => {
    if (fallback || !ready) {
      if (!box.width || !box.height) return [];
      const at = flat[index]!, dx = island * .47 / box.width * 100, dy = island * .47 / box.height * 100;
      return [{ id: unit.id, box: { left: at.x - dx, right: at.x + dx, top: at.y - dy, bottom: at.y + dy } }];
    }
    const anchor = anchors.find(each => each.id === unit.id);
    if (!anchor) return [];
    const cx = anchor.cx ?? anchor.x, cy = anchor.cy ?? anchor.y, bottom = anchor.y - 3, half = Math.max(2, bottom - cy);
    return [{ id: unit.id, box: { left: cx - (anchor.w ?? 12) / 2, right: cx + (anchor.w ?? 12) / 2, top: cy - half, bottom } }];
  });
  const signKey = JSON.stringify([box, chosen?.id, compact, locale,
    spots.map(({ unit, at }) => [unit.id, at, titleOf(unit.id), unit.done, unit.total, courseState(unit)]), keep]);
  // Relief 20 Nov 02:30 (option A): on a phone stage a sign that still meets another may stand as a pin, never the circled
  // or the current course and never an HKICO course (they keep their names); the card row shows each number with its name.
  const pinnable = units.filter(unit => unit.ground !== 'sand' && !isDesertCourse(slugOf(unit.id))).map(unit => unit.id);
  const short = useShortStops(stage, signKey, [chosen?.id ?? '', units[current]?.id ?? ''], showSigns, keep, pinnable);
  const picture = (unit: ChartUnit, size: number) => <img src={coursePicture(unit, slugOf(unit.id))} alt="" width={size} height={size}/>;
  // The one next lesson, beside Set sail, when the circled course holds it.
  const next = nextLesson(focusDestinations && chosen
    ? lessons.filter(lesson => lesson.courseId === chosen.id) : lessons);

  // Part 2 fix pass 2/3: Pong and a dashed route to the one course, on the 2D chart and on the 3D chart alike (one chart in
  // every mode; on the 3D chart they stand by the course's projected island).
  const live = !fallback && ready && alone && current >= 0 ? islandOf(units[current]!.id) : undefined;
  const pong = here ?? (live && box.width ? { x: Math.max(6, live.x - live.w / 2 - 44 / box.width * 100), y: live.y } : undefined);
  const goal = !box.width ? undefined : flat[current] && !live ? { x: flat[current]!.x - (island * .3 / (box.width || 1)) * 100, y: flat[current]!.y } : live && { x: live.x - live.w * .3, y: live.y };
  const route = alone && pong && goal ? `M ${pong.x} ${pong.y} Q ${(pong.x + goal.x) / 2} ${pong.y + 6} ${goal.x} ${goal.y}` : '';
  const routeLine = route && <svg className="course-sea-route" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={route} vectorEffect="non-scaling-stroke"/></svg>;
  // Fix pass 12 (r13 defect 4): the chart's still islets, drawn in the page in every mode (the 3D ones stood cut at the
  // frame); after layout an islet that meets a letter, the sign, Pong's pin or caption or the compass is hidden.
  const islets = ISLETS.map(([x, y, s], k) => <svg key={`islet-${k}`} className="course-sea-islet" viewBox="-10 -6 20 12" style={{ left: `${x}%`, top: `${y}%`, width: `${s}px` }}><path d="M -9 1 C -7 -4, -1 -5, 2 -3 C 6 -5, 9 -2, 9 1 C 7 4, -6 5, -9 1 Z"/></svg>);
  useLayoutEffect(() => {
    const node = stage.current; if (!node || moduleMap) return;
    const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const frame = node.getBoundingClientRect();
    const marks = [...node.querySelectorAll('.sea-map-columns span, .sea-map-rows span, .kit-map-stop, .kit-map-here, .course-sea-here-caption, .sea-map-compass')].map(each => each.getBoundingClientRect());
    node.querySelectorAll<SVGSVGElement>('.course-sea-islet').forEach(islet => {
      islet.style.display = '';
      const r = islet.getBoundingClientRect();
      const out = r.left < frame.left + 6 || r.right > frame.right - 6 || r.top < frame.top + 6 || r.bottom > frame.bottom - 6;
      if (out || marks.some(mark => meets(r, mark))) islet.style.display = 'none';
    });
    // Fix pass 13 (r14 F1): Pong's caption steps clear of a grid row number or column letter it would sit on.
    const caption = node.querySelector<HTMLElement>('.course-sea-here-caption');
    if (caption) {
      caption.style.marginLeft = '';
      const r = caption.getBoundingClientRect();
      const hit = [...node.querySelectorAll('.sea-map-columns span, .sea-map-rows span')].map(each => each.getBoundingClientRect()).find(label => meets(r, label));
      if (hit) caption.style.marginLeft = `${Math.ceil(hit.right + 4 - r.left)}px`;
    }
    // Owner R7 E: useShortStops owns final label containment and compass/grid obstacles.
    // Do not translate signs afterward: that disconnects their pointers and corrupts the next measurement.
  });
  const stageBody = <div className="course-sea-stage" ref={stage} data-mode={fallback ? 'flat' : '3d'} data-ready={ready || undefined} data-chart={!moduleMap || undefined}>
    {!fallback && <div ref={host} className="kit-map-fill desert-map-canvas" data-navigation={cameraMode} aria-hidden="true" {...drag}/>}
    {/* Fix pass 11 (r13 defect 2): the target chart's detail in every mode (SVG, so Lite keeps it): rhumb lines from the
        compass, dashed sea lanes, sandy shoals and an aged-paper edge. */}
    {!moduleMap && <svg className="course-sea-detail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <g className="course-sea-rhumb">{RHUMB.map((deg, k) => { const r = deg * Math.PI / 180; return <line key={k} x1={88} y1={86} x2={88 + Math.cos(r) * 160} y2={86 - Math.sin(r) * 160} vectorEffect="non-scaling-stroke"/>; })}</g>
      <g className="course-sea-lanes">{LANES.map((d, k) => <path key={k} d={d} vectorEffect="non-scaling-stroke"/>)}</g>
      {SHOALS.map(([x, y, rx, ry], k) => <ellipse key={k} className="course-sea-shoal" cx={x} cy={y} rx={rx} ry={ry} vectorEffect="non-scaling-stroke"/>)}
      <rect className="course-sea-paper-edge" x="0" y="0" width="100" height="100" vectorEffect="non-scaling-stroke"/>
    </svg>}
    {!fallback && ready && !moduleMap && <div className="course-sea-islets-live" aria-hidden="true">{islets}</div>}
    {/* Fix pass 10 (r12 defect 1): the live chart keeps the target's drawn waves too (one chart in every mode). */}
    {!fallback && ready && !moduleMap && <svg className="course-sea-waves course-sea-waves-live" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{WAVES.map(([x, y], k) => <path key={k} d={`M ${x} ${y} q 2 -1.6 4 0 t 4 0`} vectorEffect="non-scaling-stroke"/>)}</svg>}
    {(fallback || !ready) && <div className="course-sea-flat" aria-hidden="true">
      {/* The chart's 6 x 4 ink grid (the letters name it). Lines, not a background picture: Lite drops background images. */}
      {!moduleMap && <svg className="course-sea-grid" viewBox="0 0 6 4" preserveAspectRatio="none">{[1, 2, 3, 4, 5].map(k => <line key={`c${k}`} x1={k} x2={k} y1={0} y2={4}/>)}{[1, 2, 3].map(k => <line key={`r${k}`} x1={0} x2={6} y1={k} y2={k}/>)}</svg>}
      {/* The chart's drawn sea (fix pass 5): small ink wave strokes, as on the target chart; SVG, so Lite keeps them. */}
      {!moduleMap && <svg className="course-sea-waves" viewBox="0 0 100 100" preserveAspectRatio="none">{WAVES.map(([x, y], k) => <path key={k} d={`M ${x} ${y} q 2 -1.6 4 0 t 4 0`} vectorEffect="non-scaling-stroke"/>)}</svg>}
      <MapTrail points={flat} walked={walked} aspect={aspect}/>
      {routeLine}
      {/* Fix pass 10 (r12 defect 3): small still sand islets and a shoal on the 2D chart, as on the target (drawn, so Lite keeps them). */}
      {!moduleMap && islets}
      {units.map((unit, index) => <img key={unit.id} className="course-sea-island" data-state={courseState(unit)} src={coursePicture(unit, slugOf(unit.id))} alt=""
        width={256} height={256} draggable={false} style={{ left: `${flat[index]!.x}%`, top: `${flat[index]!.y}%`, width: `${island}px` }}/>)}
      {here && <YouAreHere x={here.x} y={here.y} label={t.pongHere} compact={compact && !alone} keep={keep} picture={<img src={PONG_PORTRAIT} alt="" width={40} height={40}/>}/>}
    </div>}
    {/* Fix pass 9 (defects 1, 4): the course's own gold Toybox island over the 3D chart, as on the 2D chart, above its paper
        wash and grid. */}
    {!fallback && ready && units.map(unit => { const at = unit.still && islandOf(unit.id); return at ? <img key={`live-${unit.id}`} className="course-sea-island course-sea-island-live" src={unit.still} alt=""
      width={256} height={256} draggable={false} style={{ left: `${at.x}%`, top: `${at.y}%`, width: `${Math.max(80, at.w * (box.width || 0) / 100 * 1.15)}px` }}/> : null; })}
    {!fallback && ready && live && pong && <div className="course-sea-live-marks" aria-hidden="true">{routeLine}
      <YouAreHere x={pong.x} y={pong.y} label={t.pongHere} keep={keep} picture={<img src={PONG_PORTRAIT} alt="" width={40} height={40}/>}/></div>}
    {/* Fix pass 11 (r13 defect 5): one course: a small caption under Pong's pin says where the learner is (the kit pin
        folds its own label when it meets the island). */}
    {alone && !moduleMap && (here ?? pong) && <span className="course-sea-here-caption" aria-hidden="true" style={{ left: `${(here ?? pong)!.x}%`, top: `${(here ?? pong)!.y}%` }}>{t.pongHere}</span>}
    {/* The target's chart ink over both the 3D and the 2D sea: grid letters and numbers, and the compass rose. */}
    {!moduleMap && <SeaMapOverlay anchors={[]} marked="" title="" onSail={() => {}} sail="" compass={t.seaMapCompass}/>}
    {showSigns && spots.map(({ unit, at }, index) => {
      if (!at) return null;
      const state = courseState(unit), count = t.doneOf(unit.done, unit.total);
      const stood = short?.get(unit.id), stand = standOf(unit, at);
      // Decision 3 (fix pass 12): one course alone stands its sign by the picture's own tower, measured on island-knight
      // (tower 30-47% of the picture's width, 0-42% of its height; the flag from 30% down). Wide: on the water right of the
      // tower, above the flag. Narrow chart (< 640 px, no room beside): whole, above the tower tip. The y is the tail.
      const lone = alone && !moduleMap && box.width > 0;
      const h = box.height || 1, w = box.width || 1;
      const drawn = !fallback && ready ? islandOf(unit.id) : undefined;
      const pic = drawn ? { x: drawn.x, y: drawn.y, size: Math.max(80, drawn.w * w / 100 * 1.15) } : flat[index] ? { x: flat[index]!.x, y: flat[index]!.y, size: island } : undefined;
      const top = pic ? pic.y * h / 100 - pic.size / 2 : 0, left = pic ? pic.x * w / 100 - pic.size / 2 : 0;
      const beside = !lone || !pic ? undefined : compact ? { x: pic.x, y: (top - 16) / h * 100, align: 50 }
        : { x: Math.min(96, (left + pic.size * .5 + 10) / w * 100), y: (top + pic.size * .26) / h * 100, align: 0 };
      return <MapStop key={unit.id} stopId={unit.id} x={beside?.x ?? stand.x} y={beside?.y ?? at.y} align={beside ? beside.align : stood?.align ?? stand.align} lift={beside ? undefined : stood?.lift} shiftX={beside ? undefined : stood?.shiftX} number={index + 1} place={titleOf(unit.id)}
        count={count} state={state} stateLabel={stateWords(state)}
        mark={state === 'done' ? <Check strokeWidth={3}/> : state === 'locked' ? <Lock/> : undefined}
        pressed={unit.id === chosen?.id} compact={!lone && ((compact && units.length > 2) || short?.has(unit.id))} pin={beside ? undefined : stood?.pin} plaque={!moduleMap} onSelect={() => setCircled(unit.id)}/>;
    })}

  </div>;

  if (narrow && !moduleMap) return <div className="course-sea course-sea-list" data-single={single || undefined} ref={stage}>
    <h2>{t.chooseCourse}</h2><p>{focusDestinations ? t.selectorListHint : t.seaMapHint}</p>
    <ol>{units.map((unit, index) => {
      const chapter = focusDestinations ? nextLesson(lessons.filter(lesson => lesson.courseId === unit.id)) : undefined;
      return <li key={unit.id}><MapLink to={destination(unit.id)} state={{ courseArrival: true }}>
        {picture(unit, 64)}<span><strong>{index + 1}. {titleOf(unit.id)}</strong>
          {focusDestinations && <small>{stateWords(courseState(unit))}</small>}
          <small>{t.doneOf(unit.done, unit.total)}</small>
          {chapter && <small>{chapter.title[locale] || chapter.title.en || chapter.slug}</small>}
        </span><ArrowRight aria-hidden="true"/>
      </MapLink></li>;
    })}</ol>
  </div>;
  return <div className="course-sea" data-look={focusDestinations ? 'harbour' : undefined} data-single={single || undefined} data-paused={paused || undefined} data-ambient={!prefs.lite && !prefs.reducedMotion || undefined}>
    <MapFrame
      ground="sea"
      title={moduleMap ? t.chartTitle : t.chooseCourse}
      hint={moduleMap ? t.voyageGuide : focusDestinations ? t.selectorHint : t.seaMapHint}
      toolbar={<>
        {riding ? <button type="button" className="desert-map-pill" onClick={overview}><ArrowLeft size={18} aria-hidden="true"/>{t.chartOverview}</button>
          : null}
        {!prefs.lite && !prefs.reducedMotion && <button type="button" className="desert-map-pill" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
          {paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}</button>}
      </>}
      stage={stageBody}
      bar={chosen && <SetOffBar picture={picture(chosen, 48)}
        place={moduleMap ? e.stopName(chosenIndex + 1, titleOf(chosen.id)) : t.courseStop(chosenIndex + 1, titleOf(chosen.id))}
        detail={t.doneOf(chosen.done, chosen.total)}
        action={sand ? t.setOff : moduleMap ? t.setSail : t.openCourse} actionIcon={<ArrowRight/>} onAction={setOff}
        // The course selector's story card owns Start/Continue (checkpoint 01: one primary action per screen).
        extra={<>{next && !focusDestinations && (moduleMap ? next.moduleId === chosen.id : next.courseId === chosen.id) ? <LearnerLink className="lf-btn course-sea-next" data-main-action="" to={lessonLink(next.id, classId, next)} lessonKind={kind?.(next.courseId)}>
          <Play size={18} aria-hidden="true"/>{focusDestinations ? next.title[locale] || next.title.en || next.slug : t.playNextLesson}
        </LearnerLink> : null}
          {/* One course (fix pass 3): the card row is not shown, so its direct link (class scope kept) is Open course here; the
              voyage button it stands in for is hidden (course-sea.css). */}
          {single && <MapLink className="kit-map-go course-sea-direct" to={destination(chosen.id)} state={moduleMap ? undefined : { courseArrival: true }}>{t.openCourse}<ArrowRight size={20} aria-hidden="true"/></MapLink>}</>}/>}
      // Fix pass 10 (r12 defect 2): the camera tools sit in the strip under the chart, beside the hint, never on the chart.
      navigationHint={!fallback && ready ? <div className="course-sea-hint-row"><p className="desert-map-hint">{cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p>
        <div className="course-map-tools course-sea-tools"><div className="course-map-modes" role="group" aria-label={t.mapControls}>
      <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
      <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
    </div><VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div></div> : undefined}
      // One course is said once: the bar above already names it and opens it (Impeccable A r6: listed twice).
      cards={!single && <PlaceCardRow label={moduleMap ? t.unitsNav : t.seaRouteLabel}>{units.map((unit, index) => {
        const state = courseState(unit);
        return <PlaceCard key={unit.id} picture={picture(unit, 48)} title={`${index + 1} · ${titleOf(unit.id)}`}
          count={t.doneOf(unit.done, unit.total)} state={state} stateLabel={stateWords(state)}
          pressed={unit.id === chosen?.id} onSelect={() => setCircled(unit.id)}
          // Each course is also one direct link (class scope kept): a keyboard or screen reader user, or anyone who does
          // not want the voyage, reaches the course's modules without the 3D sea.
          after={<MapLink className="course-sea-open" to={destination(unit.id)} state={moduleMap ? undefined : { courseArrival: true }}>{moduleMap ? t.setSail : t.courseDestinationOpen}<ArrowRight size={18} aria-hidden="true"/></MapLink>}/>;
      })}</PlaceCardRow>}
    />
  </div>;
}
