// The map kit (MAP, the Owner's 13 Nov GO): a course map a learner reads at a glance. A frame that fits the screen, a
// sign per place (done / now / ahead / locked, said in words and by shape, not only by colour), the dotted trail between
// them, the "you are here" marker, the Set off bar and the row of place cards. The picture under the signs (the 3D desert
// or the sea) is the app's; the kit only frames it and stands on it. Every word and every picture comes in as a prop.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import './kit-base.css';
import './map.css';

export type MapStopState = 'done' | 'now' | 'ahead' | 'locked';
/** A point on the map, in % of the stage (0-100 across, 0-100 down). */
export interface MapPoint { x: number; y: number }

export interface MapFrameProps {
  /** The map's heading ("Course map"). */
  title: ReactNode;
  /** One line under the heading that says what to do ("Tap a place, then set off."). */
  hint?: ReactNode;
  /** The row above the stage: what the stage shows now, and the pause button. */
  toolbar?: ReactNode;
  /** The picture and everything standing on it (signs, trail, marker). */
  stage: ReactNode;
  /** Under the stage: the Set off bar. */
  bar?: ReactNode;
  /** Under the bar: how to move the map and its buttons. */
  tools?: ReactNode;
  /** Last: the place cards. */
  cards?: ReactNode;
  /** 'fit' (default): the stage is as tall as the screen allows, so on open the heading, the whole map and the Set off bar
   *  are in view and only the camera tools and the cards may sit below; 'flow': the stage keeps its own height (a map in a
   *  longer page). */
  size?: 'fit' | 'flow';
}
/** The room left under the frame's end, so its shadow and corner show. */
export const MAP_GUTTER = 16;
/** How tall the stage may be so the heading, the stage and the bar fit the screen: the screen's height, less where the
 *  frame starts on the page, less the frame's other parts but those allowed `below` the fold, less the gutter. */
export function mapRoom(screen: number, top: number, frame: number, stage: number, below: number, gutter = MAP_GUTTER): number {
  return Math.round(screen - top - (frame - stage - below) - gutter);
}
/** One card: heading and hint, the toolbar, the stage, then the bar, the tools and the cards. In fit mode the frame measures
 *  itself and sets --kit-map-room, the stage height that keeps all but the cards in view (CSS clamps it). */
export function MapFrame({ title, hint, toolbar, stage, bar, tools, cards, size = 'fit' }: MapFrameProps) {
  const id = useId();
  const frame = useRef<HTMLElement>(null), stageBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = frame.current, picture = stageBox.current;
    if (size !== 'fit' || !section || !picture) return;
    let last = '';
    const fit = () => {
      // The cards and the camera tools may fall under the fold; the heading, the stage and the Set off bar may not.
      const below = [':scope > .kit-map-cards', ':scope > .kit-map-tools'].reduce((sum, part) => sum + (section.querySelector<HTMLElement>(part)?.offsetHeight ?? 0), 0);
      const room = `${mapRoom(window.innerHeight, section.getBoundingClientRect().top + window.scrollY, section.offsetHeight, picture.offsetHeight, below)}px`;
      if (room !== last) { last = room; section.style.setProperty('--kit-map-room', room); }
    };
    fit();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    observer?.observe(section); if (section.parentElement) observer?.observe(section.parentElement);
    window.addEventListener('resize', fit);
    return () => { observer?.disconnect(); window.removeEventListener('resize', fit); };
  }, [size]);
  return <section className="kit-map" data-size={size} aria-labelledby={`${id}-title`} ref={frame}>
    <header className="kit-map-head">
      <div className="kit-map-heading"><h2 className="kit-map-title" id={`${id}-title`}>{title}</h2>{hint && <p className="kit-map-hint">{hint}</p>}</div>
      {toolbar && <div className="kit-map-toolbar">{toolbar}</div>}
    </header>
    <div className="kit-map-stage" ref={stageBox}>{stage}</div>
    {bar}
    {tools && <div className="kit-map-tools">{tools}</div>}
    {cards}
  </section>;
}

const at = (point: MapPoint): CSSProperties => ({ left: `${point.x}%`, top: `${point.y}%` });

export interface MapStopProps extends MapPoint {
  /** The stop's number on the route (1, 2, 3...). */
  number: number;
  /** The place's name ("Oasis"). */
  place: ReactNode;
  /** What is learned there ("Loops"); a compact sign shows it only when circled or current. */
  topic?: ReactNode;
  /** How far the learner is ("2/6 done"). */
  count?: ReactNode;
  state: MapStopState;
  /** The state in words, for a screen reader ("Done", "Pong is here", "Ahead", "Locked"). */
  stateLabel: string;
  /** The picture in the circle of a done or locked stop (a tick, a lock); a stop now or ahead shows its number. */
  mark?: ReactNode;
  /** Circled on the map (the place the Set off bar is about). */
  pressed?: boolean;
  /** A small sign: the circle and the place only, until it is circled or current (a phone, a crowded map). */
  compact?: boolean;
  /** Where along the sign its tail sits, 0-100 (default 50, the middle): a sign near the map's left edge leans right
   *  (a low value) so it stays whole. */
  align?: number;
  /** The stop's id, so useShortStops can find its sign on the stage. */
  stopId?: string;
  onSelect?: () => void;
}
/** Where a sign's tail should sit so a sign at `x` % stays inside the map: the middle in the centre, leaning in at the edges. */
export function stopAlign(x: number): number {
  return Math.round(Math.min(88, Math.max(12, x)));
}

/** A box on the stage in px. */
export interface SignBox { left: number; top: number; right: number; bottom: number }
/** A sign as measured on the stage: its full box, where its tail points (px across) and its short form's size. */
export interface MapSign { id: string; full: SignBox; tail: number; align: number; shortWidth: number; shortHeight: number }
const meets = (a: SignBox, b: SignBox, gap: number) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
const shortBox = (sign: MapSign, align: number): SignBox => ({
  left: sign.tail - sign.shortWidth * align / 100, right: sign.tail + sign.shortWidth * (1 - align / 100), top: sign.full.bottom - sign.shortHeight, bottom: sign.full.bottom,
});
/**
 * Which signs stand short (the circle and the place) so no two signs cover each other, and where each short sign's tail
 * sits (an align, 0-100). Signs go in `order`, the most important first (the circled one, then where Pong is), the rest in
 * route order: each keeps its full form while it meets no sign already placed, else it stands short, leaning left or right
 * on its tail until it is clear. A full sign that a short one still meets stands short too, unless it is in `order`.
 * `gap` px is kept clear between signs.
 */
export function shortStops(signs: readonly MapSign[], order: readonly string[], gap = 6): Map<string, number> {
  const short = new Map<string, number>();
  const ranked = [...signs].sort((a, b) => rank(order, a.id) - rank(order, b.id));
  const boxOf = (sign: MapSign) => { const align = short.get(sign.id); return align === undefined ? sign.full : shortBox(sign, align); };
  const clear = (sign: MapSign, box: SignBox, others: readonly MapSign[]) => others.every(other => other === sign || !meets(box, boxOf(other), gap));
  const stand = (sign: MapSign, others: readonly MapSign[]) => short.set(sign.id, [sign.align, 12, 50, 88].find(align => clear(sign, shortBox(sign, align), others)) ?? sign.align);
  ranked.forEach((sign, index) => {
    const placed = ranked.slice(0, index);
    if (!clear(sign, sign.full, placed)) stand(sign, placed);
  });
  for (let changed = true; changed;) {
    changed = false;
    for (const [index, first] of ranked.entries()) for (const second of ranked.slice(index + 1)) {
      if (!meets(boxOf(first), boxOf(second), gap)) continue;
      const loser = [second, first].find(sign => !short.has(sign.id) && !order.includes(sign.id));
      if (loser) { stand(loser, ranked); changed = true; }
    }
  }
  return short;
}
const rank = (order: readonly string[], id: string) => { const at = order.indexOf(id); return at < 0 ? order.length : at; };

/**
 * Measures the full signs on `stage` (each MapStop with a stopId) and returns the ones that must stand short so none covers
 * another, with each short sign's align (shortStops). It measures again whenever `key` changes (the stage's size, where
 * the signs stand, the circled one, the language); until then it returns undefined, so every sign renders full once,
 * unseen, before the first paint.
 */
export function useShortStops(stage: { readonly current: HTMLElement | null }, key: string, order: readonly string[], enabled = true): ReadonlyMap<string, number> | undefined {
  const [found, setFound] = useState<{ key: string; ids: ReadonlyMap<string, number> } | null>(null);
  const current = enabled && found?.key === key ? found.ids : undefined;
  const orderKey = order.join('|');
  useLayoutEffect(() => {
    const node = stage.current;
    if (!enabled || current || !node) return;
    const origin = node.getBoundingClientRect();
    const signs = [...node.querySelectorAll<HTMLElement>('.kit-map-stop[data-stop]')].map(sign => {
      const box = sign.getBoundingClientRect(), place = sign.querySelector('.kit-map-stop-place');
      const full = { left: box.left - origin.left, top: box.top - origin.top, right: box.right - origin.left, bottom: box.bottom - origin.top };
      // The short sign: the circle, the place's words and the sign's edges (map.css data-compact), on the same tail.
      let words = 0;
      if (place) { const range = document.createRange(); range.selectNodeContents(place); words = range.getBoundingClientRect().width; }
      const align = parseFloat(sign.style.getPropertyValue('--kit-map-align')) || 50;
      return { id: sign.dataset.stop!, full, tail: full.left + (full.right - full.left) * align / 100, align, shortWidth: Math.min(full.right - full.left, words + 56), shortHeight: 48 };
    });
    setFound({ key, ids: shortStops(signs, orderKey ? orderKey.split('|') : []) });
  });
  return current;
}
/** A sign on a post: it stands above (x, y), the island it names, with its tail pointing down at it. Done: a solid edge
 *  and a tick; now: a thick ring; ahead: a dashed edge; locked: dashed, muted, a lock. Circled: it lifts and grows. */
export function MapStop({ x, y, number, place, topic, count, state, stateLabel, mark, pressed = false, compact = false, align = 50, stopId, onSelect }: MapStopProps) {
  const showsMark = (state === 'done' || state === 'locked') && mark;
  // The topic and the count each on their own line: a sign stays narrow enough to stand beside its neighbours.
  const detail = <>{topic && <span className="kit-map-stop-detail">{topic}</span>}{count && <span className="kit-map-stop-detail">{count}</span>}</>;
  const style = { ...at({ x, y }), '--kit-map-align': `${Math.min(100, Math.max(0, align))}%` } as CSSProperties;
  return <button type="button" className="kit-map-stop" data-state={state} data-compact={compact || undefined} data-stop={stopId} aria-pressed={pressed}
    aria-current={state === 'now' ? 'location' : undefined} style={style} onClick={onSelect}>
    <span className="kit-map-stop-mark" aria-hidden="true">{showsMark ? mark : number}</span>
    <span className="kit-map-stop-text"><span className="kit-map-stop-place">{place}</span>{detail}</span>
    <span className="kit-sr">{stateLabel}</span>
  </button>;
}

export interface YouAreHereProps extends MapPoint {
  /** "You are here" (or "Pong is here"). */
  label: ReactNode;
  /** The learner's guide in the boat (an image), at 40 px. */
  picture?: ReactNode;
  /** A crowded map (a phone): the picture only, so the pill stays clear of the signs; the current sign says it in words. */
  compact?: boolean;
}
/** A pill with the guide's picture and the words, on a short post above (x, y). It bobs gently; still when the device or
 *  the app asks for calm. The stop's own sign says the same to a screen reader, so this one is hidden from it. */
export function YouAreHere({ x, y, label, picture, compact = false }: YouAreHereProps) {
  return <div className="kit-map-here" data-compact={compact && picture ? 'true' : undefined} style={at({ x, y })} aria-hidden="true">
    <span className="kit-map-here-pill">{picture && <span className="kit-map-here-pic">{picture}</span>}<span className="kit-map-here-label">{label}</span></span>
  </div>;
}

export interface TrailDot extends MapPoint { walked: boolean }
/** Dots along the route, `gap` % apart (in stage width; `aspect` = width / height keeps the gap even up and across).
 *  Every dot up to stop `walked` (an index into points) is walked; the ones after it are not. The stops themselves get no dot. */
export function trailDots(points: readonly MapPoint[], walked: number, gap = 3.2, aspect = 1): TrailDot[] {
  const dots: TrailDot[] = [];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1]!, to = points[index]!;
    const length = Math.hypot((to.x - from.x), (to.y - from.y) / Math.max(.01, aspect));
    const count = Math.max(1, Math.round(length / gap) - 1);
    for (let step = 1; step <= count; step++) {
      const share = step / (count + 1);
      dots.push({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, walked: index <= walked });
    }
  }
  return dots;
}
export interface MapTrailProps {
  /** The stops' places, in route order. */
  points: readonly MapPoint[];
  /** The index of the furthest stop reached: the trail up to it is walked. */
  walked: number;
  aspect?: number;
  gap?: number;
}
/** The trail between the stops: big dots where the learner has walked, small ones ahead. A picture only. */
export function MapTrail({ points, walked, aspect = 1, gap }: MapTrailProps) {
  return <div className="kit-map-trail" aria-hidden="true">
    {trailDots(points, walked, gap, aspect).map((dot, index) => <i key={index} className="kit-map-dot" data-walked={dot.walked || undefined} style={at(dot)}/>)}
  </div>;
}

export interface SetOffBarProps {
  /** A small picture of the place circled. */
  picture?: ReactNode;
  /** "3 · Oasis". */
  place: ReactNode;
  /** "Loops · 2/6 done". */
  detail?: ReactNode;
  /** The button's words ("Set off") and picture (an arrow). */
  action: ReactNode;
  actionIcon?: ReactNode;
  onAction: () => void;
  /** A second, quieter way on (the next lesson), beside the button. */
  extra?: ReactNode;
}
/** The circled place and the one button that goes there. The place line is a polite live region, so a tap on a sign is
 *  heard as well as seen. */
export function SetOffBar({ picture, place, detail, action, actionIcon, onAction, extra }: SetOffBarProps) {
  return <div className="kit-map-bar">
    {picture && <span className="kit-map-bar-pic" aria-hidden="true">{picture}</span>}
    <p className="kit-map-bar-text" aria-live="polite"><span className="kit-map-bar-place">{place}</span>{detail && <span className="kit-map-bar-detail">{detail}</span>}</p>
    <div className="kit-map-bar-actions">
      {extra}
      <button type="button" className="kit-map-go" onClick={onAction}>{action}{actionIcon && <span className="kit-map-go-icon" aria-hidden="true">{actionIcon}</span>}</button>
    </div>
  </div>;
}

export interface PlaceCardProps {
  picture?: ReactNode;
  /** "Oasis · Loops". */
  title: ReactNode;
  /** "Done 2 of 6". */
  count?: ReactNode;
  state: MapStopState;
  stateLabel: string;
  pressed?: boolean;
  onSelect?: () => void;
}
/** One place as a card: its picture, its name and topic, how much is done. The current one has the thick ring, the circled
 *  one is pressed; a locked one is muted with its word. */
export function PlaceCard({ picture, title, count, state, stateLabel, pressed = false, onSelect }: PlaceCardProps) {
  return <li className="kit-map-card-item">
    <button type="button" className="kit-map-card" data-state={state} aria-pressed={pressed} aria-current={state === 'now' ? 'location' : undefined} onClick={onSelect}>
      {picture && <span className="kit-map-card-pic" aria-hidden="true">{picture}</span>}
      <span className="kit-map-card-text"><span className="kit-map-card-title">{title}</span>{count && <span className="kit-map-card-count">{count}</span>}</span>
      <span className="kit-sr">{stateLabel}</span>
    </button>
  </li>;
}
export interface PlaceCardRowProps { label: string; children: ReactNode }
/** The cards in route order: one row that fits on a computer, a row you swipe on a phone. */
export function PlaceCardRow({ label, children }: PlaceCardRowProps) {
  return <ul className="kit-map-cards" aria-label={label}>{children}</ul>;
}
