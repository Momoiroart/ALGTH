// MAP (Owner 13 Nov GO; PLAN_NOW sec MAP, mock/hk-map.png, the 10 Nov desert mock): an HKICO course opens on Pong's desert
// map, in view on open. One sign per place on its island (done / you are here / ahead / locked, in words and by shape), the
// trail between them, the Set off bar for the circled place and a row of place cards. Tap a sign or a card to circle it;
// Set off rides Pong there (the 3D desert) and opens that place's lessons under the map. Lite, calm motion and a scene
// that fails keep the same map in 2D: the places' own pictures on sand, the dotted trail and Pong's "you are here".
// Presentation only: never access, progress or grading.
import { useMemo, useState, type ReactNode } from 'react';
import { useBox, useChartScene } from './useChartScene';
export { arriveOnce } from './useChartScene';
import { ArrowLeft, ArrowRight, Check, Hand, Lock, Orbit, Pause, Play } from 'lucide-react';
import { MapFrame, MapStop, MapTrail, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, stopAlign, useShortStops, type KeepClear, type MapPoint, type MapStopState } from '@algorithmics/ui';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import type { StudentCopy } from '../../../i18n/student.en';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { MapLesson, MapModule } from '../courseMapModel';
import type { ExpeditionStop, StopState } from '../expedition/expeditionModel';
import { chartUnits } from './model';
import { useVoyageDrag, VoyageCameraControls } from './VoyageCameraControls';
import { desertLook } from './islandLooks';
import type { DesertPlace } from './desertPlaces';
import './chart.css';
import './desert-map.css';

const pictures = import.meta.glob<string>('./assets/desert-map-r1/place-*.webp', { eager: true, query: '?url', import: 'default' });
/** A place's own picture: its island, rendered from the map's Blender model (art/desert-map-r1). */
export const placePicture = (place: DesertPlace) => pictures[`./assets/desert-map-r1/place-${place}.webp`];

/** The map's state for a stop: a stop passed but not finished reads as one still to walk; one with every lesson shut is locked. */
export function mapState(stop: Pick<ExpeditionStop, 'state' | 'lessons'>): MapStopState {
  if (stop.state === 'done' || stop.state === 'now') return stop.state;
  return stop.lessons.length > 0 && stop.lessons.every(lesson => lesson.state === 'locked') ? 'locked' : 'ahead';
}

/** A stop's words: locked when the map shows it locked, else its route state (a stop passed but not finished says so). */
export function mapWords(stop: Pick<ExpeditionStop, 'state' | 'lessons'>, words: Record<StopState | 'locked', string>): string {
  return mapState(stop) === 'locked' ? words.locked : words[stop.state];
}

/**
 * Where each island sits on the 2D map, in % of the stage. A wide stage walks left to right, up and down like the mock;
 * a narrow one (a phone) zigzags down, so no two signs share a row. `foot` (in % of the stage's height) is half an island:
 * the last island on a narrow map stands that far above the bottom edge, so its sand is never cut. `top` (in %) is where the
 * first island stands on a narrow map: a map with many stops starts higher, just under its first sign, so the islands
 * spread apart (the six-course phone sea had its islands 57 px apart, each sign over the island before it).
 */
export function fallbackPoints(count: number, aspect: number, foot = 10, top = 26): MapPoint[] {
  if (count <= 0) return [];
  if (aspect >= 1.3) {
    const gap = count > 1 ? 76 / (count - 1) : 0;
    return Array.from({ length: count }, (_, index) => ({ x: count > 1 ? 12 + gap * index : 50, y: index % 2 ? 50 : 72 }));
  }
  const gap = count > 1 ? (Math.min(90, 100 - foot) - top) / (count - 1) : 0;
  // One stop has no zigzag to keep: it stands in the middle (Part 2 fix 4: one course's island sat at 30% on the phone).
  return Array.from({ length: count }, (_, index) => ({ x: count === 1 ? 50 : index % 2 ? 70 : 30, y: count > 1 ? top + gap * index : 56 }));
}

/**
 * Where Pong's "you are here" stands: on the trail, just before the stop where the learner is (the mock's boat). On a narrow
 * map (`onIsland`: the island's width and the stage's height, in px) the legs cross at the signs' height, so Pong stands on
 * the current island's own sand instead, under its sign.
 */
export function herePoint(points: readonly MapPoint[], now: number, onIsland?: { island: number; height: number }): MapPoint | undefined {
  const at = points[now]; if (!at) return undefined;
  if (onIsland && onIsland.height > 0) return { x: at.x, y: Math.min(96, at.y + (onIsland.island * .32 / onIsland.height) * 100) };
  const from = points[now - 1] ?? points[now + 1];
  if (!from) return { x: at.x, y: Math.min(96, at.y + 22) };
  return { x: from.x + (at.x - from.x) * .55, y: from.y + (at.y - from.y) * .55 + 6 };
}

export function DesertMap({ modules, lessons, stops, now, circled, onCircle, onSetOff, extra, friend, t }: {
  modules: MapModule[]; lessons: MapLesson[];
  /** The expedition's stops in route order (expeditionModel), and the index of the one where Pong is. */
  stops: ExpeditionStop[]; now: number;
  /** The circled stop's module id, and how a tap on a sign or a card circles another. */
  circled: string; onCircle: (id: string) => void;
  /** Pong has arrived (at once on the 2D map): the page opens that place's lessons. */
  onSetOff: (id: string) => void;
  /** The one next lesson, beside Set off. */
  extra?: ReactNode;
  friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy;
}) {
  const e = t.exp;
  const prefs = useDevicePrefs();
  const [cameraMode, setCameraMode] = useState<'pan' | 'rotate'>('pan');
  const [stage, box] = useBox<HTMLDivElement>();
  const place = (value: DesertPlace) => t.desertPlaces[value];
  // The words follow the map's own state, so a stop with every lesson shut says "Locked" (gate MAP fix 1).
  const stopWords = (stop: ExpeditionStop) => mapWords(stop, { done: e.stopDone, now: e.stopNow, behind: e.stopBehind, ahead: e.stopAhead, locked: t.stateLocked });
  // The 3D desert's islands, one per module: its place's model and a flag (done, where Pong is, ahead).
  const units = useMemo(() => chartUnits(modules, lessons).map(unit => {
    const stop = stops.find(each => each.module.id === unit.id);
    if (!stop) return unit;
    const { models, flag } = desertLook(stop.place, { done: unit.state === 'done', current: unit.current });
    return { ...unit, cluster: models, flag, ground: 'sand' as const };
  }), [modules, lessons, stops]);
  const { host, runtime, fallback, ready, anchors, riding, paused, setPaused, go, overview } = useChartScene({
    off: prefs.lite || prefs.reducedMotion, friend, units, options: { paper: false, freeNavigation: true, desert: true }, onArrive: onSetOff,
  });
  const drag = useVoyageDrag(runtime, cameraMode);
  const setOff = () => go(circled);

  const aspect = box.height > 0 ? box.width / box.height : 1.6;
  // The island's size on the 2D map (desert-map.css uses the same numbers): a sign stands on its top edge.
  const island = Math.min(200, Math.max(96, box.width * (aspect >= 1.3 ? .17 : .3)));
  const flat = fallbackPoints(stops.length, aspect, box.height ? ((island / 2 + 6) / box.height) * 100 : 10);
  // Short signs (number and place; the Set off bar says the circled one's topic) on a phone or a tablet, where islands
  // stand under 200 px apart. A computer shows the mock's full signs: neighbours sit low and high in turn, so they never meet.
  const compact = box.width > 0 && (box.width < 640 || box.width / Math.max(1, stops.length) < 200);
  const showSigns = fallback || ready;
  const nowStop = stops[now];
  const chosen = stops.find(stop => stop.module.id === circled) ?? nowStop;
  // A sign stands above its point: it never rises past the stage's top edge. A compact sign is about 48 px tall, a full one
  // (two lines) about 80, plus its tail and the lift when circled.
  const headroom = box.height ? ((compact ? 66 : 100) / box.height) * 100 : 20;
  const signAt = (stop: ExpeditionStop, index: number): MapPoint | undefined => {
    if (fallback || !ready) {
      const point = flat[index]!;
      return { x: point.x, y: Math.max(headroom, box.height ? point.y - (island * .36 / box.height) * 100 : point.y - 12) };
    }
    const anchor = anchors.find(each => each.id === stop.module.id);
    if (!anchor) return undefined;
    const cx = anchor.cx ?? anchor.x, cy = anchor.cy ?? anchor.y;
    // The anchor's y is just under the island; its top is as far above the centre.
    const top = Math.max(4, 2 * cy - (anchor.y - 3));
    if (cx < 2 || cx > 98 || top > 96) return undefined;
    return { x: cx, y: Math.max(headroom, top) };
  };
  const here = fallback || !ready ? herePoint(flat, now, aspect >= 1.3 ? undefined : { island, height: box.height }) : undefined;
  // A full sign that would cover another stands short (the circled one and Pong's stay full): measured on the stage
  // whenever its size, the signs' places, the circled one or the language change.
  const spots = stops.map((stop, index) => ({ stop, at: signAt(stop, index) }));
  const keep: KeepClear[] = stops.flatMap((stop, index) => {
    if (fallback || !ready) {
      if (!box.width || !box.height) return [];
      const at = flat[index]!, dx = island * .36 / box.width * 100, dy = island * .36 / box.height * 100;
      return [{ id: stop.module.id, box: { left: at.x - dx, right: at.x + dx, top: at.y - dy, bottom: at.y + dy } }];
    }
    const anchor = anchors.find(each => each.id === stop.module.id);
    if (!anchor) return [];
    const cx = anchor.cx ?? anchor.x, cy = anchor.cy ?? anchor.y, bottom = anchor.y - 3, half = Math.max(2, bottom - cy);
    return [{ id: stop.module.id, box: { left: cx - (anchor.w ?? 12) / 2, right: cx + (anchor.w ?? 12) / 2, top: cy - half, bottom } }];
  });
  const signKey = JSON.stringify([box, chosen?.module.id, compact,
    spots.map(({ stop, at }) => [stop.module.id, at, place(stop.place), stop.topic, stop.done, stop.total, stopWords(stop)]), keep]);
  const short = useShortStops(stage, signKey, [chosen?.module.id ?? '', nowStop?.module.id ?? ''], showSigns, keep);

  const stageBody = <div className="desert-map-stage" ref={stage} data-mode={fallback ? 'flat' : '3d'} data-ready={ready || undefined}>
    {!fallback && <div ref={host} className="kit-map-fill desert-map-canvas" data-navigation={cameraMode} aria-hidden="true" {...drag}/>}
    {(fallback || !ready) && <div className="desert-map-flat" aria-hidden="true">
      <MapTrail points={flat} walked={now} aspect={aspect}/>
      {stops.map((stop, index) => <img key={stop.module.id} className="desert-map-island" data-state={mapState(stop)} src={placePicture(stop.place)} alt=""
        width={256} height={256} draggable={false} style={{ left: `${flat[index]!.x}%`, top: `${flat[index]!.y}%`, width: `${island}px` }}/>)}
      {here && <YouAreHere x={here.x} y={here.y} label={t.pongHere} compact={compact} keep={keep} picture={<img src={PONG_PORTRAIT} alt="" width={40} height={40}/>}/>}
    </div>}
    {showSigns && spots.map(({ stop, at }) => {
      if (!at) return null;
      const state = mapState(stop);
      return <MapStop key={stop.module.id} stopId={stop.module.id} x={at.x} y={at.y} align={short?.get(stop.module.id)?.align ?? stopAlign(at.x)} lift={short?.get(stop.module.id)?.lift} shiftX={short?.get(stop.module.id)?.shiftX} number={stop.number} place={place(stop.place)} topic={stop.topic}
        count={t.doneOf(stop.done, stop.total)} state={state} stateLabel={stopWords(stop)}
        mark={state === 'done' ? <Check strokeWidth={3}/> : state === 'locked' ? <Lock/> : undefined}
        pressed={stop.module.id === chosen?.module.id} compact={compact || short?.has(stop.module.id)} onSelect={() => onCircle(stop.module.id)}/>;
    })}
  </div>;

  return <MapFrame
    title={e.mapTitle}
    hint={e.mapHint}
    toolbar={<>
      {riding ? <button type="button" className="desert-map-pill" onClick={overview}><ArrowLeft size={18} aria-hidden="true"/>{e.mapOverview}</button>
        : <span className="desert-map-pill" data-static="">{e.mapOverview}</span>}
      {!fallback && <button type="button" className="desert-map-pill" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.chartPlay : t.chartPause}</button>}
    </>}
    stage={stageBody}
    bar={chosen && <SetOffBar picture={<img src={placePicture(chosen.place)} alt="" width={48} height={48}/>}
      place={e.stopName(chosen.number, place(chosen.place))} detail={`${chosen.topic} · ${t.doneOf(chosen.done, chosen.total)}`}
      action={t.setOff} actionIcon={<ArrowRight/>} onAction={setOff} extra={extra}/>}
    navigationHint={!fallback && ready ? <p className="desert-map-hint">{cameraMode === 'pan' ? t.mapPanHint : t.mapRotateHint}</p> : undefined}
    tools={!fallback && ready ? <>
      <div className="course-map-tools"><div className="course-map-modes" role="group" aria-label={t.mapControls}>
        <button type="button" aria-pressed={cameraMode === 'pan'} onClick={() => setCameraMode('pan')}><Hand size={18} aria-hidden="true"/>{t.mapMove}</button>
        <button type="button" aria-pressed={cameraMode === 'rotate'} onClick={() => setCameraMode('rotate')}><Orbit size={18} aria-hidden="true"/>{t.mapRotate}</button>
      </div><VoyageCameraControls runtime={runtime} t={t} mode={cameraMode}/></div>
    </> : undefined}
    cards={<PlaceCardRow label={e.routeLabel}>{stops.map(stop => {
      const state = mapState(stop);
      return <PlaceCard key={stop.module.id} picture={<img src={placePicture(stop.place)} alt="" width={48} height={48}/>}
        title={`${stop.number} · ${place(stop.place)} · ${stop.topic}`} count={t.doneOf(stop.done, stop.total)} state={state}
        stateLabel={stopWords(stop)} pressed={stop.module.id === chosen?.module.id} onSelect={() => onCircle(stop.module.id)}/>;
    })}</PlaceCardRow>}
  />;
}
