// The harbour sea (Harbor round 2 #7055/#7064; Owner #10147): the learner's course islands on one sea with a Map/List
// switch, drawn in WebGL in Full (useHarborScene) and as the approved pictures in Lite / no WebGL. Shared by the Lobby
// (/learn) and, on a phone, the course selector (/learn/courses; Director S1-COURSE-SELECTOR-A-89015). Island buttons
// stay real DOM buttons at the scene's projected anchors; choosing one never leaves the page.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { countLessons, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { islandPicture } from '../assets/assetRegistry';
import { hallFor } from './hkicoHall';
import { placePicture } from '../chart/DesertMap';
import { isDesertCourse } from '../chart/desertPlaces';
import boatArt from '../chart/assets/sea-map-r1/arrival-boat.webp?url';
import { GuideFace, guideFor } from './HarborDispatch';
import { HARBOR_DOCK, LOBBY_COURSES, harborDockSlot, harborRows, harborSlots } from './harborLayout';
import { placeHarborSea, type Box, type LabelMetrics } from './harborLabels';
import type { useHarborScene } from './useHarborScene';
import headlandPicture from './assets/ck-headland.webp?url';
import marsPicture from './assets/mars-island.webp?url';
import lobbySeaPicture from './assets/lobby-sea.webp?url';
import './harbor-lobby.css';
import './harbor-sea.css';

/** Match the overview camera even during WebGL loading and context loss. */
function islandFor(slug: string, lobby: boolean) {
  const hall = hallFor(slug);
  if (hall) return lobby ? hall.lobby : hall.map;
  if (isDesertCourse(slug)) return placePicture('oasis') ?? islandPicture();
  if (slug === 'coding-knight') return islandPicture('knight');
  if (slug === 'luau' || slug.startsWith('luau')) return islandPicture('train');
  if (/posn|fastx|python/.test(slug)) return islandPicture('garden');
  return islandPicture('meadow');
}

export type HarborIsland = ReturnType<typeof harborFleet>[number];
/** The picture the sea draws for an island; the Lobby shows the Coding Knight headland. */
export const seaPicture = (item: { course: { slug: string }; picture: string }, lobby: boolean) =>
  lobby && item.course.slug === 'coding-knight' ? headlandPicture
  // Owner #10624: Mars is drawn in code on the 3D sea (buildMarsIsland); its picture is a render of that same island.
  : lobby && item.course.slug === 'mars' ? marsPicture : item.picture;

/** The courses with lessons here, in map order, each with its lessons, next lesson, counts, picture and slot. The Lobby
 *  (Owner #10624) keeps only Coding Knight, Mars and the HKICO real-exam papers, in that order; access still comes from
 *  the map (a course the learner cannot see has no lessons here, so no island). */
export function harborFleet(courses: CourseMap['courses'], modules: MapModule[], lessons: MapLesson[], tall: boolean, lobby = false) {
  const kept = lobby
    ? LOBBY_COURSES.flatMap(slug => courses.filter(course => course.slug === slug))
    : courses;
  const shown = kept.map(course => {
    const own = lessons.filter(lesson => lesson.courseId === course.id)
      .sort((a, b) => (modules.findIndex(m => m.id === a.moduleId) - modules.findIndex(m => m.id === b.moduleId)) || a.sortOrder - b.sortOrder);
    const counts = countLessons(own);
    return { course, lessons: own, next: nextLesson(own), counts, picture: islandFor(course.slug, lobby),
      /** Every lesson locked (HSR-style faded island). */
      locked: own.length > 0 && own.every(lesson => lesson.state === 'locked') };
  }).filter(item => item.lessons.length > 0);
  // Slots after the filter, so the picture sea and the 3D layout give each course the same place.
  const slots = harborSlots(shown.length, tall, lobby ? shown.map(item => item.course.slug) : undefined);
  return shown.map((item, index) => ({ ...item, slot: slots[index]! }));
}
/** Stacked with more than four courses: the taller two-column zig-zag (harborSlots). */
export const harborTall = (stacked: boolean, count: number) => stacked && count > 4;
export const harborDock = (tall: boolean, count: number) => tall ? harborDockSlot(count, true) : HARBOR_DOCK;

/**
 * The picture sea (Lite, no WebGL, or while the 3D sea loads) with more than four courses on a wide screen: a 4×3 grid
 * whose three corners stay free for the compass (top right), the route key (bottom right) and the dock (bottom left),
 * so nine islands each get a whole cell and their names wrap inside it (review learn-harbor-01 A1/C1). The 3D sea keeps
 * its own projected anchors; four or fewer keep the approved Harbor round 2 slots.
 */
export const HARBOR_PICTURE_GRID: readonly (readonly [number, number])[] = [[12.5, 17], [37.5, 17], [62.5, 17],
  [12.5, 50], [37.5, 50], [62.5, 50], [87.5, 50], [37.5, 83], [62.5, 83]];
export const harborPictureGrid = (count: number, tall: boolean) => !tall && count > 4 && count <= HARBOR_PICTURE_GRID.length;

/** A gentle curve from the dock to the island, in the chart's 0–100 space, plus a point along it for the boat. */
function route([x, y]: readonly [number, number], [dx, dy]: readonly [number, number]) {
  const cx = (dx + x) / 2 - 6, cy = Math.min(dy, y) + (Math.abs(dy - y) * 0.2);
  const at = (t: number) => [(1 - t) ** 2 * dx + 2 * (1 - t) * t * cx + t ** 2 * x, (1 - t) ** 2 * dy + 2 * (1 - t) * t * cy + t ** 2 * y] as const;
  return { d: `M ${dx} ${dy} Q ${cx} ${cy} ${x} ${y}`, boat: at(0.42) };
}

const islandName = (item: HarborIsland, locale: 'en' | 'th') => item.course.title[locale] || item.course.title.en || item.course.slug;

type SeaFrame = { width: number; height: number; metrics: LabelMetrics; reserved: Box[]; key?: { width: number; height: number } };
/** The sea's size, its island-name font, the boxes names must keep off (the compass) and the route key's size (its
 * corner is chosen with the names, placeHarborSea), in sea pixels. */
function measureSea(sea: HTMLElement): SeaFrame | undefined {
  const rect = sea.getBoundingClientRect();
  if (!rect.width || !rect.height) return undefined;
  const name = sea.querySelector<HTMLElement>('.harbor-island-name');
  const style = name ? getComputedStyle(name) : undefined;
  const px = (value: string | undefined, fallback: number) => { const n = parseFloat(value ?? ''); return Number.isFinite(n) ? n : fallback; };
  const fontPx = px(style?.fontSize, 14);
  const metrics: LabelMetrics = { fontPx, charEm: 0.56, lineHeight: px(style?.lineHeight, fontPx * 1.35) / fontPx,
    padX: px(style?.paddingLeft, 10), padY: px(style?.paddingTop, 2), maxWidth: px(style?.maxWidth, rect.width * 0.24) };
  const reserved = [...sea.querySelectorAll<HTMLElement>('.harbor-compass')].map(el => el.getBoundingClientRect())
    .filter(box => box.width && box.height)
    .map(box => ({ left: box.left - rect.left, top: box.top - rect.top, right: box.right - rect.left, bottom: box.bottom - rect.top }));
  const keyRect = sea.querySelector<HTMLElement>('.harbor-key')?.getBoundingClientRect();
  const key = keyRect && keyRect.width && keyRect.height ? { width: keyRect.width, height: keyRect.height } : undefined;
  return { width: rect.width, height: rect.height, metrics, reserved, key };
}

export function HarborSea({ id, headingId, cardId, fleet, chosen, onChoose, view, onView, sea, tall, sailing, t, locale, footer, lobby = false }: {
  id?: string; headingId: string; cardId: string; fleet: HarborIsland[]; chosen: HarborIsland; onChoose: (courseId: string) => void;
  view: 'map' | 'list'; onView: (view: 'map' | 'list') => void; sea: ReturnType<typeof useHarborScene>; tall: boolean;
  sailing?: boolean; t: StudentCopy; locale: 'en' | 'th'; footer?: ReactNode; lobby?: boolean;
}) {
  const dock = harborDock(tall, fleet.length);
  // The picture grid only where pictures are drawn: the ready 3D sea places every island at its projected anchor.
  const grid = view === 'map' && sea.mode !== 'ready' && harborPictureGrid(fleet.length, tall);
  const slotOf = (item: HarborIsland) => grid ? HARBOR_PICTURE_GRID[fleet.indexOf(item)]! : item.slot;
  const chosenSlot = slotOf(chosen);
  const path = route(chosenSlot, dock);
  const anchorOf = (courseId: string) => sea.mode === 'ready' ? sea.anchors.find(point => point.id === courseId) : undefined;
  // Full 3D sea on a wide screen: each name takes the side of its island that covers no other island or name (Lobby 01,
  // harborLabels). The stacked phone sea and the picture sea keep their own layouts.
  const placing = view === 'map' && sea.mode === 'ready' && !tall;
  const seaRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<SeaFrame>();
  useEffect(() => {
    const el = seaRef.current;
    if (!placing || !el || typeof ResizeObserver === 'undefined') { setFrame(undefined); return; }
    const update = () => setFrame(measureSea(el));
    update();
    const watch = new ResizeObserver(update); watch.observe(el);
    return () => watch.disconnect();
  }, [placing, locale]);
  const placement = useMemo(() => {
    if (!placing || !frame) return undefined;
    const items = fleet.flatMap(item => { const point = sea.anchors.find(a => a.id === item.course.id);
      return point ? [{ ...point, text: islandName(item, locale) }] : []; });
    return placeHarborSea(items, frame, frame.metrics, { key: frame.key, reserved: frame.reserved });
  }, [placing, frame, fleet, sea.anchors, locale]);
  const labels = placement?.labels;
  // Owner #10624: the close-up of one island. Esc, the Back button or a tap on open sea flies back to all islands.
  const focused = view === 'map' && sea.mode === 'ready' ? sea.focused ?? null : null;
  const focusedItem = focused ? fleet.find(item => item.course.id === focused) : undefined;
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focused) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); sea.focus?.(null); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [focused, sea]);
  const backToAll = () => {
    const was = focused; sea.focus?.(null);
    // Focus returns to the island the learner flew to.
    requestAnimationFrame(() => seaRef.current?.querySelector<HTMLButtonElement>(`.harbor-island[data-course="${fleet.find(item => item.course.id === was)?.course.slug ?? ''}"]`)?.focus());
  };
  return <section className="harbor-atlas" data-lobby={lobby || undefined} id={id} aria-labelledby={headingId}>
    <header className="harbor-atlas-bar">
      <h2 id={headingId} tabIndex={-1}>{t.myCourses}</h2>
      <div className="harbor-view-switch" role="group" aria-label={t.harborViews}>
        {(['map', 'list'] as const).map(mode => <button key={mode} type="button" aria-pressed={view === mode} onClick={() => onView(mode)}>
          {mode === 'map' ? t.harborMap : t.harborList}</button>)}
      </div>
    </header>
    <div ref={seaRef} className="harbor-sea" data-view={view} data-selected={chosen.course.slug} data-sailing={sailing ? 'true' : undefined}
      data-scene={view === 'map' ? sea.mode : undefined} data-tall={tall && view === 'map' || undefined} data-layout={grid ? 'grid' : undefined}
      data-key={view === 'map' ? placement?.key ?? 'right' : undefined} data-focus={focusedItem?.course.slug}
      onClick={event => { if (focused && !(event.target as Element).closest('button, a')) backToAll(); }}
      style={tall ? { '--sea-rows': harborRows(fleet.length, true) } as CSSProperties : undefined}>
      {focusedItem && <button ref={backRef} type="button" className="harbor-back" onClick={backToAll}>
        <ArrowLeft size={18} aria-hidden="true"/>{t.harborBack}</button>}
      {view === 'map' && sea.usable && <div className="harbor-scene" ref={sea.host} aria-hidden="true"/>}
      {view === 'map' && <>
        <span className="harbor-waves" aria-hidden="true"/>
        {/* Director #10786 item 1: Lite / no WebGL / loading show a still of the Full sea's own water. */}
        {lobby && <img className="harbor-sea-picture" src={lobbySeaPicture} alt="" width={1200} height={750} draggable={false} aria-hidden="true"/>}
        <svg className="harbor-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path key={chosen.course.id} d={path.d} vectorEffect="non-scaling-stroke"/>
        </svg>
        <span className="harbor-dock" aria-hidden="true" style={{ '--x': `${dock[0]}%`, '--y': `${dock[1]}%` } as CSSProperties}>
          <img src={islandPicture('dock')} alt="" width={240} height={180} draggable={false}/><span>{t.harborDock}</span>
        </span>
        <span className="harbor-compass" aria-hidden="true"><b>N</b><i/></span>
        <span className="harbor-boat" aria-hidden="true" style={{ '--x': `${(sailing ? chosenSlot : path.boat)[0]}%`, '--y': `${(sailing ? chosenSlot : path.boat)[1]}%` } as CSSProperties}><span className="harbor-boat-craft">
          <img src={boatArt} alt="" width={96} height={96} draggable={false}/>
        </span></span>
      </>}
      <ul className="harbor-islands" aria-label={t.harborIslands}>
        {fleet.map(item => {
          const anchor = anchorOf(item.course.id), slot = slotOf(item), label = labels?.[item.course.id];
          return <li key={item.course.id} data-label={label?.side} data-locked={item.locked || undefined}
            data-focused={focused ? item.course.id === focused || undefined : undefined} style={{ '--x': `${anchor?.x ?? slot[0]}%`, '--y': `${anchor?.y ?? slot[1]}%`,
            ...(anchor ? { '--island-w': `${anchor.w}%` } : {}), ...(label ? { '--label-shift': `${label.shift}px` } : {}) } as CSSProperties}>
            <button type="button" className="harbor-island" data-course={item.course.slug} aria-pressed={item.course.id === chosen.course.id}
              aria-controls={cardId} onClick={() => onChoose(item.course.id)}>
              <img className="harbor-island-art" src={seaPicture(item, lobby)} alt="" width={240} height={180} draggable={false}/>
              <span className="harbor-island-name">{islandName(item, locale)}</span>
              {view === 'list' && <small className="harbor-island-count">{t.lessonsDoneOf(item.counts.completed, item.counts.total)}</small>}
              {(!lobby || view === 'list') && <span className="harbor-island-guide" aria-hidden="true"><GuideFace guide={guideFor(item.course.slug)}/></span>}
            </button>
          </li>;
        })}
      </ul>
      {view === 'map' && <p className="harbor-key"><i aria-hidden="true"/>{t.harborRoute}</p>}
    </div>
    {footer && <footer className="harbor-atlas-foot">{footer}</footer>}
  </section>;
}
