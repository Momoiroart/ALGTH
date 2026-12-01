// The map kit (MAP, the Owner's 13 Nov GO): a course map a learner reads at a glance. A frame that fits the screen, a
// sign per place (done / now / ahead / locked, said in words and by shape, not only by colour), the dotted trail between
// them, the "you are here" marker, the Set off bar and the row of place cards. The picture under the signs (the 3D desert
// or the sea) is the app's; the kit only frames it and stands on it. Every word and every picture comes in as a prop.
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from 'react';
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
  /** Short drag/zoom guidance above the destination bar. */
  navigationHint?: ReactNode;
  /** Under the bar: camera buttons. */
  tools?: ReactNode;
  /** Last: the place cards. */
  cards?: ReactNode;
  /** 'fit' (default): the stage is as tall as the screen allows, so on open the heading, the whole map and the Set off bar
   *  are in view and only the camera tools and the cards may sit below; 'flow': the stage keeps its own height (a map in a
   *  longer page). */
  size?: 'fit' | 'flow';
  /** The ground the map stands on, which tints the stage, the trail, the sign circles and the bar: 'sand' (default, the
   *  HKICO desert) or 'sea' (the all-courses map). */
  ground?: 'sand' | 'sea';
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
export function MapFrame({ title, hint, toolbar, stage, bar, navigationHint, tools, cards, size = 'fit', ground = 'sand' }: MapFrameProps) {
  const id = useId();
  const frame = useRef<HTMLElement>(null), stageBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = frame.current, picture = stageBox.current;
    if (size !== 'fit' || !section || !picture) return;
    let last = '';
    const fit = () => {
      // The cards and the camera tools may fall under the fold; the heading, the stage and the Set off bar may not.
      let below = [':scope > .kit-map-cards', ':scope > .kit-map-tools'].reduce((sum, part) => sum + (section.querySelector<HTMLElement>(part)?.offsetHeight ?? 0), 0);
      // On a phone the bar stacks Set off above the quieter extra (map.css): only Set off, the main button, must be in view,
      // so the extra under it may fold too and the stage keeps that room (MAP r3: 375 HKICO stage was 180 px, signs piled up).
      const bar = section.querySelector<HTMLElement>(':scope > .kit-map-bar'), go = bar?.querySelector<HTMLElement>('.kit-map-go');
      if (bar && go) below += Math.max(0, Math.round(bar.getBoundingClientRect().bottom - go.getBoundingClientRect().bottom) - 16);
      // Reserve the actual fixed learner navigation (including its safe-area padding), not a guessed phone height.
      const viewport = window.visualViewport;
      let bottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
      const navigation = section.closest('.app-frame')?.querySelector<HTMLElement>('.app-navigation');
      if (navigation && getComputedStyle(navigation).position === 'fixed') {
        const edge = navigation.getBoundingClientRect();
        if (edge.height > 0 && edge.top > 0) bottom = Math.min(bottom, edge.top);
      }
      const room = `${mapRoom(bottom, section.getBoundingClientRect().top + window.scrollY, section.offsetHeight, picture.offsetHeight, below)}px`;
      if (room !== last) { last = room; section.style.setProperty('--kit-map-room', room); }
    };
    fit();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    observer?.observe(section); if (section.parentElement) observer?.observe(section.parentElement);
    const viewport = window.visualViewport;
    window.addEventListener('resize', fit);
    viewport?.addEventListener('resize', fit);
    document.fonts?.addEventListener('loadingdone', fit);
    return () => { observer?.disconnect(); window.removeEventListener('resize', fit); viewport?.removeEventListener('resize', fit); document.fonts?.removeEventListener('loadingdone', fit); };
  }, [size]);
  return <section className="kit-map" data-size={size} data-ground={ground} aria-labelledby={`${id}-title`} ref={frame}>
    <header className="kit-map-head">
      <div className="kit-map-heading"><h2 className="kit-map-title" id={`${id}-title`}>{title}</h2>{hint && <p className="kit-map-hint">{hint}</p>}</div>
      {toolbar && <div className="kit-map-toolbar">{toolbar}</div>}
    </header>
    <div className="kit-map-stage" ref={stageBox}>{stage}</div>
    {navigationHint && <div className="kit-map-navigation-hint">{navigationHint}</div>}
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
  /** How many px higher the sign stands on a longer post, clear of a neighbour on the next island (useShortStops). */
  lift?: number;
  /** Last-resort sideways displacement, in px; the place name is never removed. */
  shiftX?: number;
  /** A pin: the number and a state mark only, the name for screen readers (useShortStops `pinnable`, a phone stage). The
   *  caller must show the same number beside the full name nearby (the card row). */
  pin?: boolean;
  /** A sea-chart plaque (the all-courses sea chart, s-courses-sea-old.png): an ink-edged parchment label. */
  plaque?: boolean;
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
export interface MapSign { id: string; full: SignBox; tail: number; align: number; shortWidth: number; shortHeight: number; /** Width of its number-only pin (default PIN_WIDTH). */ pinWidth?: number }
/** A pin's width: the number, a state mark beside it, padding and border (map.css .kit-map-stop[data-pin]). */
export const PIN_WIDTH = 84;
/** Pins are only for a stage narrower than this (a phone); wider stages keep every name on the map. */
export const PIN_STAGE = 400;
/** A sign standing short: where its tail sits (align, 0-100) and how many px higher it stands on a longer post (lift). */
export interface ShortStop { align: number; lift: number; /** Last-resort named sign, shifted sideways from its island's tail. */ shiftX?: number;
  /** Stands as a pin (number + state mark; the name stays in the card row and for screen readers): only for a sign in the
   *  caller's `pins` list that still meets another (a phone under 400 px wide; Relief 20 Nov 02:30, option A). */ pin?: boolean }
const meets = (a: SignBox, b: SignBox, gap: number) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
const shortBox = (sign: MapSign, align: number, lift = 0, width = sign.shortWidth): SignBox => {
  return { left: sign.tail - width * align / 100, right: sign.tail + width * (1 - align / 100), top: sign.full.bottom - sign.shortHeight - lift, bottom: sign.full.bottom - lift };
};
/** The leans a short sign tries, its own first: the middle, then further and further over its tail. */
const LEANS = [50, 30, 70, 12, 88];
/**
 * Which signs stand short (the circle and the place) so no two signs cover each other, and where each short sign's tail
 * sits (an align, 0-100). Signs go in `order`, the most important first (the circled one, then where Pong is), the rest in
 * route order: each keeps its full form while it meets no sign already placed, else it stands short, leaning left or right
 * on its tail until it is clear. A short sign that no lean clears stands higher on a longer post (lift), one sign's height
 * at a time, so two islands close together (a tablet, a phone) still show both names, never with its post across another
 * sign; failing that, a short neighbour in
 * its way leans over on its own tail to make room. As a last resort the named sign moves to a free slot beside its tail,
 * including below its normal row. A full sign that a short one still meets stands short too, unless it is in `order`.
 * `gap` px is kept clear between signs; the stage's bounds keep each label inside the map.
 */
/** A place on the stage no other sign may cover (an island behind the signs), in px; its own sign (`id`) may stand over it. */
export interface KeepClear { id: string; box: SignBox }
export function shortStops(signs: readonly MapSign[], order: readonly string[], { gap = 6, width = Infinity, height = Infinity, keep = [], pins = [], obstacles = [], inset = 0 }: { gap?: number; width?: number; height?: number; keep?: readonly KeepClear[]; pins?: readonly string[]; obstacles?: readonly SignBox[]; inset?: number } = {}): Map<string, ShortStop> {
  const short = new Map<string, ShortStop>();
  const ranked = [...signs].sort((a, b) => rank(order, a.id) - rank(order, b.id));
  // What a sign covers standing at `spot` (full when there is none): its box and, when lifted, its post down to its island
  // (map.css data-lift), so no sign stands across another's post either. Two posts may pass each other, and a post may pass
  // behind a sign in `order` ranked before its own (map.css: the circled sign, then the one Pong is at, stand on top).
  const pieces = (sign: MapSign, spot?: ShortStop): { box: SignBox; post?: SignBox } => spot === undefined ? { box: sign.full } : {
    box: (() => { const box = shortBox(sign, spot.align, spot.lift, spot.pin ? sign.pinWidth ?? PIN_WIDTH : sign.shortWidth); return { ...box, left: box.left + (spot.shiftX ?? 0), right: box.right + (spot.shiftX ?? 0) }; })(),
    post: spot.lift > 0 && !spot.shiftX ? { left: sign.tail - 2, right: sign.tail + 2, top: sign.full.bottom - spot.lift, bottom: sign.full.bottom } : undefined,
  };
  const over = (front: MapSign, back: MapSign) => order.includes(front.id) && rank(order, front.id) < rank(order, back.id);
  const hits = (one: MapSign, a: ReturnType<typeof pieces>, two: MapSign, b: ReturnType<typeof pieces>) => meets(a.box, b.box, gap)
    || (a.post !== undefined && !over(two, one) && meets(a.post, b.box, gap)) || (b.post !== undefined && !over(one, two) && meets(a.box, b.post, gap));
  const taken = (sign: MapSign) => pieces(sign, short.get(sign.id));
  // `gap` px under the stage's top edge too: the circled sign's ring sits outside its box and was cut there (MAP 20 Nov, 390).
  const inside = (box: SignBox) => box.left >= inset && box.right <= width - inset && box.top >= Math.max(inset, Number.isFinite(height) ? gap : 0) && box.bottom <= height - inset && obstacles.every(obstacle => !meets(box, obstacle, gap));
  const blocks = (sign: MapSign, spot: ShortStop | undefined, other: MapSign) => other !== sign && hits(sign, pieces(sign, spot), other, taken(other));
  // Selection changes priority, never permission to cover another island.
  const covers = (sign: MapSign, spot: ShortStop | undefined) =>
    keep.some(place => place.id !== sign.id && meets(pieces(sign, spot).box, place.box, 0));
  const fits = (sign: MapSign, spot: ShortStop | undefined, others: readonly MapSign[]) => !covers(sign, spot) && others.every(other => !blocks(sign, spot, other));
  const stand = (sign: MapSign, others: readonly MapSign[]) => {
    const leans = [sign.align, ...LEANS.filter(align => align !== sign.align)];
    const spots = [0, 1, 2].flatMap(step => leans.map(align => ({ align, lift: step * (sign.shortHeight + gap) })))
      .filter(spot => inside(shortBox(sign, spot.align, spot.lift)));
    const free = spots.find(spot => fits(sign, spot, others));
    if (free) { short.set(sign.id, free); return; }
    // Nowhere clear on its own: a neighbour in the way (never one in `order`) stands short too if it is not, and leans over
    // on its own tail to make room.
    for (const spot of spots) {
      if (covers(sign, spot)) continue;
      const blockers = others.filter(other => blocks(sign, spot, other));
      if (!blockers.every(other => !order.includes(other.id))) continue;
      const before = new Map(short);
      short.set(sign.id, spot);
      const room = blockers.every(other => {
        const { lift = 0 } = short.get(other.id) ?? {};
        // At its own height first, then higher on its own post (a row of three islands on a tablet: the middle sign lifts
        // so the next one keeps its name beside it).
        // Just clear of the sign's top is tried before whole steps: islands a few px apart in height still leave room.
        const clear = Math.ceil(other.full.bottom - (shortBox(sign, spot.align, spot.lift).top - gap));
        const lifts = [...new Set([lift, ...(clear > 0 ? [clear] : []), ...[0, 1, 2].map(step => step * (other.shortHeight + gap))])];
        const moved = lifts.flatMap(each => LEANS.map(align => ({ align, lift: each })))
          .find(each => inside(shortBox(other, each.align, each.lift)) && fits(other, each, [...others, sign]));
        if (moved === undefined) return false;
        short.set(other.id, moved);
        return true;
      });
      if (room) return;
      short.clear(); before.forEach((stood, id) => short.set(id, stood));
    }
    // Preserve the name even in a crowded row. Search nearby named slots above AND below the island rather than
    // replacing the place with a bare number. These slots are bounded by the actual stage and every kept island.
    const maxBottom = Number.isFinite(height) ? height : Math.max(...signs.map(each => each.full.bottom)) + 3 * (sign.shortHeight + gap);
    const maxLeft = Number.isFinite(width) ? width - sign.shortWidth : Math.max(...signs.map(each => each.full.right));
    const slots: ShortStop[] = [];
    for (let bottom = sign.shortHeight; bottom <= maxBottom; bottom += sign.shortHeight + gap) {
      for (let left = 0; left <= maxLeft; left += Math.max(12, sign.shortWidth / 4)) {
        slots.push({ align: 50, lift: sign.full.bottom - bottom, shiftX: left + sign.shortWidth / 2 - sign.tail });
      }
    }
    slots.sort((a, b) => Math.hypot(a.shiftX ?? 0, a.lift) - Math.hypot(b.shiftX ?? 0, b.lift));
    // Last before giving up: a named slot that covers part of another island but no sign (a short phone stage, MAP r3 375:
    // a sign over an island still reads; a sign over a sign does not).
    const clearOfSigns = (spot: ShortStop) => inside(pieces(sign, spot).box) && others.every(other => !blocks(sign, spot, other));
    // A slot clear of every island wins only while it is about as near as one that covers part of an island: a name 400 px
    // from its island (MAP 20 Nov, 768 sea: HKICO Blockly at the stage's foot) reads worse than one over a neighbour's edge.
    const away = (spot?: ShortStop) => spot ? Math.hypot(spot.shiftX ?? 0, spot.lift) : Infinity;
    const clearSlot = slots.find(spot => inside(pieces(sign, spot).box) && fits(sign, spot, others)), nearSlot = slots.find(clearOfSigns);
    const freeSlot = away(clearSlot) <= away(nearSlot) + 2 * (sign.shortHeight + gap) ? clearSlot : nearSlot;
    // An impossible stage must be enlarged by its caller; never hide the place to disguise that layout defect.
    short.set(sign.id, freeSlot ?? { align: sign.align, lift: 0 });
  };
  ranked.forEach((sign, index) => {
    const placed = ranked.slice(0, index);
    // Every full sign past a stage edge stands short too: priority never permits clipping.
    if (!fits(sign, undefined, placed) || !inside(sign.full)) stand(sign, placed);
  });
  // Two signs that still meet: the one standing full goes short first; when both are short already, the later one finds a
  // new spot (up to 8 tries each, so the loop ends). MAP r3 375 sea: two short POSN signs met and neither moved.
  const moves = new Map<string, number>();
  for (let changed = true; changed;) {
    changed = false;
    for (const [index, first] of ranked.entries()) for (const second of ranked.slice(index + 1)) {
      if (!hits(first, taken(first), second, taken(second))) continue;
      const loser = [second, first].find(sign => !short.has(sign.id) && !order.includes(sign.id))
        ?? [second, first].find(sign => !order.includes(sign.id) && (moves.get(sign.id) ?? 0) < 8);
      if (!loser) continue;
      moves.set(loser.id, (moves.get(loser.id) ?? 0) + 1);
      const before = short.get(loser.id);
      short.delete(loser.id);
      stand(loser, ranked.filter(other => other !== loser));
      const after = short.get(loser.id);
      if (after && (after.align !== before?.align || after.lift !== before?.lift || after.shiftX !== before?.shiftX)) changed = true;
    }
  }
  // Still meeting after all that: a sign the caller lets stand as a pin does (never one in `order`: the circled and the
  // current one keep their names). A pin tries its own tail first, then the leans and longer posts.
  for (const sign of ranked) {
    if (!pins.includes(sign.id) || order.includes(sign.id)) continue;
    if (!ranked.some(other => other !== sign && hits(sign, taken(sign), other, taken(other)))) continue;
    const spots = [0, 1, 2, 3].flatMap(step => [sign.align, ...LEANS].map(align => ({ align, lift: step * (sign.shortHeight + gap), pin: true })));
    const clearOf = (spot: ShortStop) => inside(pieces(sign, spot).box) && ranked.every(other => other === sign || !hits(sign, pieces(sign, spot), other, taken(other)));
    // Then any free spot on the stage, nearest first (a small pin finds room a named sign cannot; its post is not drawn
    // when shifted, map.css data-shifted).
    const pinWidth = sign.pinWidth ?? PIN_WIDTH, slots: ShortStop[] = [];
    if (Number.isFinite(width) && Number.isFinite(height)) for (let bottom = sign.shortHeight; bottom <= height; bottom += 8)
      for (let left = 0; left + pinWidth <= width; left += 8) slots.push({ align: 50, lift: sign.full.bottom - bottom, shiftX: left + pinWidth / 2 - sign.tail, pin: true });
    slots.sort((p, q) => Math.hypot(p.shiftX ?? 0, p.lift) - Math.hypot(q.shiftX ?? 0, q.lift));
    short.set(sign.id, spots.find(clearOf) ?? slots.find(clearOf) ?? { align: sign.align, lift: 0, pin: true });
  }
  // Last: a sign that still meets another (a crowded phone stage, seven courses at 360-375) takes the nearest spot anywhere
  // on the stage that meets no sign, keeping its name (or its pin); its post is not drawn when moved (map.css data-shifted).
  // Never the circled or current sign: they keep their place and the others move round them.
  if (Number.isFinite(width) && Number.isFinite(height)) for (let round = 0; round < 2; round++) for (const sign of [...ranked].reverse()) {
    if (order.includes(sign.id) || !ranked.some(other => other !== sign && hits(sign, taken(sign), other, taken(other)))) continue;
    const pin = short.get(sign.id)?.pin, w = pin ? sign.pinWidth ?? PIN_WIDTH : sign.shortWidth, spots: ShortStop[] = [];
    for (let bottom = sign.shortHeight; bottom <= height; bottom += 6) for (let left = 0; left + w <= width; left += 6)
      spots.push({ align: 50, lift: sign.full.bottom - bottom, shiftX: left + w / 2 - sign.tail, ...(pin ? { pin } : {}) });
    spots.sort((p, q) => Math.hypot(p.shiftX ?? 0, p.lift) - Math.hypot(q.shiftX ?? 0, q.lift));
    const free = spots.find(spot => inside(pieces(sign, spot).box) && ranked.every(other => other === sign || !hits(sign, pieces(sign, spot), other, taken(other))));
    if (free) short.set(sign.id, free);
  }
  // Still meeting: one sign at a time found no room because the others stand where they first landed (MAP 20 Nov, 360 TH
  // desert: five named signs in a 328 x 243 stage, room for all of them packed, none for the last one). Pack again from an
  // empty stage: the circled and current signs where they are, then every other sign, widest first, at its nearest free
  // spot; failing that, rows from the top, each sign at the first free spot. The first packing where none meets wins.
  const still = () => ranked.some((one, index) => ranked.slice(index + 1).some(two => hits(one, taken(one), two, taken(two))));
  if (Number.isFinite(width) && Number.isFinite(height) && still()) {
    const kept = new Map(short), fixed = ranked.filter(sign => order.includes(sign.id));
    const wide = ranked.filter(sign => !order.includes(sign.id)).sort((a, b) => b.shortWidth - a.shortWidth);
    const spotsFor = (sign: MapSign, nearest: boolean) => {
      const pin = kept.get(sign.id)?.pin, w = pin ? sign.pinWidth ?? PIN_WIDTH : sign.shortWidth, spots: ShortStop[] = [];
      for (let bottom = sign.shortHeight; bottom <= height; bottom += 6) for (let left = 0; left + w <= width; left += 6)
        spots.push({ align: 50, lift: sign.full.bottom - bottom, shiftX: left + w / 2 - sign.tail, ...(pin ? { pin } : {}) });
      return nearest ? spots.sort((p, q) => Math.hypot(p.shiftX ?? 0, p.lift) - Math.hypot(q.shiftX ?? 0, q.lift)) : spots;
    };
    for (const nearest of [true, false]) {
      short.clear(); kept.forEach((spot, id) => short.set(id, spot));
      const placed = [...fixed];
      const packed = wide.every(sign => {
        const free = spotsFor(sign, nearest).find(spot => inside(pieces(sign, spot).box) && placed.every(other => !hits(sign, pieces(sign, spot), other, taken(other))));
        if (!free) return false;
        short.set(sign.id, free); placed.push(sign); return true;
      });
      if (packed && !still()) return short;
    }
    short.clear(); kept.forEach((spot, id) => short.set(id, spot));
  }
  return short;
}
const rank = (order: readonly string[], id: string) => { const at = order.indexOf(id); return at < 0 ? order.length : at; };

/**
 * Measures the full signs on `stage` (each MapStop with a stopId) and returns the ones that must stand short so none covers
 * another, with each short sign's align and lift (shortStops), kept inside the stage. It measures again whenever `key`
 * changes (the stage's size, where the signs stand, the circled one, the language); until then it returns undefined, so
 * every sign renders full once, unseen, before the first paint.
 */
export function useShortStops(stage: { readonly current: HTMLElement | null }, key: string, order: readonly string[], enabled = true,
  /** Places no other sign may cover, in % of the stage (shortStops `keep`); put them in `key` too. */
  keep: readonly KeepClear[] = [],
  /** Signs that may stand as a pin when nothing else clears them, on a stage under PIN_STAGE px wide only; put them in `key` too. */
  pinnable: readonly string[] = []): ReadonlyMap<string, ShortStop> | undefined {
  const [fontRevision, fontsChanged] = useReducer((value: number) => value + 1, 0);
  useEffect(() => {
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', fontsChanged);
    return () => fonts?.removeEventListener('loadingdone', fontsChanged);
  }, []);
  const layoutKey = `${key}|fonts:${fontRevision}`;
  const [found, setFound] = useState<{ key: string; ids: ReadonlyMap<string, ShortStop> } | null>(null);
  const current = enabled && found?.key === layoutKey ? found.ids : undefined;
  const orderKey = order.join('|');
  useLayoutEffect(() => {
    const node = stage.current;
    if (!enabled || current || !node) return;
    // Measured where they stand, not part-way along a slide from their last lean or lift (map.css data-measuring).
    node.setAttribute('data-measuring', '');
    const origin = node.getBoundingClientRect();
    const signs = [...node.querySelectorAll<HTMLElement>('.kit-map-stop[data-stop]')].map(sign => {
      // Owner R7 E: remove obsolete caller margins before the single placement solver measures its baseline.
      sign.style.marginTop = ''; sign.style.marginLeft = '';
      const box = sign.getBoundingClientRect();
      const full = { left: box.left - origin.left, top: box.top - origin.top, right: box.right - origin.left, bottom: box.bottom - origin.top };
      // Measure the actual compact button: long Thai names can wrap, so neither width nor height is a fixed guess.
      const wasCompact = sign.getAttribute('data-compact');
      sign.setAttribute('data-compact', 'true');
      const small = sign.getBoundingClientRect();
      if (wasCompact === null) sign.removeAttribute('data-compact'); else sign.setAttribute('data-compact', wasCompact);
      const align = parseFloat(sign.style.getPropertyValue('--kit-map-align')) || 50;
      return { id: sign.dataset.stop!, full, tail: full.left + (full.right - full.left) * align / 100, align, shortWidth: small.width, shortHeight: small.height };
    });
    node.removeAttribute('data-measuring');
    const px = keep.map(({ id, box }) => ({ id, box: { left: box.left * origin.width / 100, right: box.right * origin.width / 100, top: box.top * origin.height / 100, bottom: box.bottom * origin.height / 100 } }));
    const pins = origin.width > 0 && origin.width < PIN_STAGE ? pinnable : [];
    // A test stage can be a plain node without element methods. Only a real element carries the chart attribute.
    const chart = node?.nodeType === 1 && typeof (node as Element).hasAttribute === 'function' && node.hasAttribute('data-chart');
    const obstacles = chart ? [...node.querySelectorAll('.sea-map-compass, .sea-map-columns span, .sea-map-rows span')].map(element => {
      const r = element.getBoundingClientRect(); return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top };
    }) : [];
    setFound({ key: layoutKey, ids: shortStops(signs, orderKey ? orderKey.split('|') : [], { width: origin.width || Infinity, height: origin.height || Infinity, keep: px, pins, obstacles, inset: chart ? 8 : 0 }) });
  });
  return current;
}
/** A sign on a post: it stands above (x, y), the island it names, with its tail pointing down at it. Done: a solid edge
 *  and a tick; now: a thick ring; ahead: a dashed edge; locked: dashed, muted, a lock. Circled: it lifts and grows. */
export function MapStop({ x, y, number, place, topic, count, state, stateLabel, mark, pressed = false, compact = false, pin = false, plaque = false, align = 50, lift = 0, shiftX = 0, stopId, onSelect }: MapStopProps) {
  const showsMark = (state === 'done' || state === 'locked') && mark;
  // Details remain available to a screen reader when a compact sign hides them visually.
  const detailClass = compact ? 'kit-map-stop-detail kit-sr' : 'kit-map-stop-detail';
  const detail = <>{topic && <span className={detailClass}>{topic}</span>}{count && <span className={detailClass}>{count}</span>}</>;
  const raised = Math.round(lift);
  const style = { ...at({ x, y }), '--kit-map-align': `${Math.min(100, Math.max(0, align))}%`, ...(raised ? { '--kit-map-lift': `${raised}px` } : {}), ...(shiftX ? { '--kit-map-shift': `${shiftX}px` } : {}) } as CSSProperties;
  if (pin) {
    // A pin: its number and, beside it, the state mark (a tick or a lock; the shape says it, not the colour). The place,
    // topic and count stay for screen readers; the card row under the map shows the same number with the full name.
    const style = { ...at({ x, y }), '--kit-map-align': `${Math.min(100, Math.max(0, align))}%`, ...(Math.round(lift) ? { '--kit-map-lift': `${Math.round(lift)}px` } : {}), ...(shiftX ? { '--kit-map-shift': `${shiftX}px` } : {}) } as CSSProperties;
    return <button type="button" className="kit-map-stop" data-plaque={plaque ? '' : undefined} data-state={state} data-pin="" data-shifted={shiftX ? '' : undefined} data-lift={Math.round(lift) > 0 && !shiftX ? '' : undefined} data-stop={stopId} aria-pressed={pressed}
      aria-current={state === 'now' ? 'location' : undefined} style={style} onClick={onSelect}>
      <span className="kit-map-stop-mark" aria-hidden="true">{number}</span>
      {mark && <span className="kit-map-stop-pin-state" aria-hidden="true">{mark}</span>}
      <span className="kit-sr">{place}{topic && <>. {topic}</>}{count && <>. {count}</>}. {stateLabel}</span>
    </button>;
  }
  return <button type="button" className="kit-map-stop" data-plaque={plaque ? '' : undefined} data-state={state} data-compact={compact || undefined} data-shifted={shiftX ? '' : undefined} data-lift={raised > 0 && !shiftX ? '' : undefined} data-stop={stopId} aria-pressed={pressed}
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
  /** Island bounds, in stage percentages. The marker must not hide any island. */
  keep?: readonly KeepClear[];
}
/** True when `box` covers any of `others` (edges that only touch do not count). */
export function coversAny(box: SignBox, others: readonly SignBox[]): boolean {
  return others.some(other => meets(box, other, 0));
}
/**
 * How far (px, sideways) `box` moves so it covers none of `others`: 0 when it is clear already, else the smallest shift
 * left or right (`gap` px clear of the sign beside it) that clears every one, no more than `max` px and staying between
 * `min` and `limit` (the stage's edges); undefined when no such shift exists.
 */
export function nudgeClear(box: SignBox, others: readonly SignBox[], { gap = 4, max = 72, min = -Infinity, limit = Infinity }: { gap?: number; max?: number; min?: number; limit?: number } = {}): number | undefined {
  if (!coversAny(box, others)) return 0;
  const moved = (dx: number): SignBox => ({ ...box, left: box.left + dx, right: box.right + dx });
  return others.flatMap(other => [other.left - gap - box.right, other.right + gap - box.left])
    .sort((a, b) => Math.abs(a) - Math.abs(b))
    .find(dx => Math.abs(dx) <= max && moved(dx).left >= min && moved(dx).right <= limit && !coversAny(moved(dx), others));
}

/** Nearest bounded position clear of signs and islands, including a new row when sideways room runs out. */
export function clearMarker(box: SignBox, obstacles: readonly SignBox[], bounds: SignBox, gap = 6): { dx: number; dy: number } | undefined {
  const xs = [0, bounds.left - box.left, bounds.right - box.right, ...obstacles.flatMap(other => [other.left - gap - box.right, other.right + gap - box.left])];
  const ys = [0, bounds.top - box.top, bounds.bottom - box.bottom, ...obstacles.flatMap(other => [other.top - gap - box.bottom, other.bottom + gap - box.top])];
  return xs.flatMap(dx => ys.map(dy => ({ dx, dy }))).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy)).find(({ dx, dy }) => {
    const moved = { left: box.left + dx, right: box.right + dx, top: box.top + dy, bottom: box.bottom + dy };
    return moved.left >= bounds.left && moved.right <= bounds.right && moved.top >= bounds.top && moved.bottom <= bounds.bottom && !coversAny(moved, obstacles);
  });
}

/** A pill with the guide's picture and the words, on a short post above (x, y). It bobs gently; still when the device or
 *  the app asks for calm. The stop's own sign says the same to a screen reader, so this one is hidden from it.
 *  It never covers a sign: if the whole pill would meet one on the stage (islands close together), it shows the picture
 *  only, like `compact`, until it moves; if even the picture meets one, it steps sideways off it (nudgeClear). */
export function YouAreHere({ x, y, label, picture, compact = false, keep = [] }: YouAreHereProps) {
  const ref = useRef<HTMLDivElement>(null), measured = useRef('');
  const spot = JSON.stringify([x, y, keep]);
  const [crowdedAt, setCrowdedAt] = useState('');
  const [nudge, setNudge] = useState({ spot: '', dx: 0, dy: 0 });
  const crowded = crowdedAt === spot;
  const dx = nudge.spot === spot ? nudge.dx : 0;
  const dy = nudge.spot === spot ? nudge.dy : 0;
  const [, recheck] = useReducer((n: number) => n + 1, 0);
  const shows = !!picture;
  // The signs settle after this pill first measures (a short sign, a lean, a lift, a slide ending, the stage resizing):
  // measure again then.
  useEffect(() => {
    const node = ref.current, stage = typeof node?.closest === 'function' ? node.closest('.kit-map-stage') ?? node.parentElement : null;
    if (!stage || !shows || typeof requestAnimationFrame !== 'function') return;
    let frame = 0;
    const later = (from: EventTarget | null) => {
      if (from instanceof Element && from.closest('.kit-map-here')) return;
      cancelAnimationFrame(frame); frame = requestAnimationFrame(() => recheck());
    };
    const watch = typeof MutationObserver === 'function' ? new MutationObserver(list => list.forEach(change => later(change.target))) : null;
    watch?.observe(stage, { subtree: true, attributes: true, attributeFilter: ['style', 'data-compact', 'data-shifted', 'data-lift'] });
    // The stage itself grows or shrinks (the page settling): every sign and the pill move by their own share of it.
    const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => later(null)) : null;
    sized?.observe(stage);
    const ended = (event: Event) => later(event.target);
    stage.addEventListener('transitionend', ended);
    return () => { watch?.disconnect(); sized?.disconnect(); stage.removeEventListener('transitionend', ended); cancelAnimationFrame(frame); };
  }, [shows]);
  useLayoutEffect(() => {
    const node = ref.current, pill = node?.firstElementChild;
    if (!node || !pill || !picture) return;
    const stage = node.closest('.kit-map-stage') ?? node.parentElement;
    const edges = stage?.getBoundingClientRect();
    if (!stage || !edges) return;
    const signs: SignBox[] = [...stage.querySelectorAll('.kit-map-stop')].map(sign => sign.getBoundingClientRect());
    const islands = keep.map(({ box }) => ({ left: edges.left + box.left * edges.width / 100, right: edges.left + box.right * edges.width / 100,
      top: edges.top + box.top * edges.height / 100, bottom: edges.top + box.bottom * edges.height / 100 }));
    const obstacles = [...signs, ...islands];
    const shown = pill.getBoundingClientRect();
    if (!compact && !crowded && coversAny(shown, obstacles)) { setCrowdedAt(spot); return; }
    // Measured once per spot and complete obstacle layout (a step never feeds its own measure).
    const asked = JSON.stringify([spot, compact, crowded, edges.width, edges.height, obstacles.map(box => [box.left, box.top, box.right, box.bottom])]);
    if (measured.current === asked) return;
    measured.current = asked;
    // No transition while measuring: a calm device's near-zero transition would still report the old place for a frame.
    node.style.setProperty('transition', 'none', 'important');
    node.style.removeProperty('--kit-map-here-nudge');
    node.style.removeProperty('--kit-map-here-rise');
    const base = pill.getBoundingClientRect();
    if (dx) node.style.setProperty('--kit-map-here-nudge', `${dx}px`);
    if (dy) node.style.setProperty('--kit-map-here-rise', `${dy}px`);
    pill.getBoundingClientRect();
    node.style.removeProperty('transition');
    // Include the 3 px bob's full sweep when finding a free place.
    const sweep = { left: base.left, right: base.right, top: base.top - 3, bottom: base.bottom };
    const step = clearMarker(sweep, obstacles, edges) ?? { dx: 0, dy: 0 };
    if (step.dx !== dx || step.dy !== dy || nudge.spot !== spot) setNudge({ spot, ...step });
  });
  const style = { ...at({ x, y }), ...(dx ? { '--kit-map-here-nudge': `${dx}px` } : {}), ...(dy ? { '--kit-map-here-rise': `${dy}px` } : {}) } as CSSProperties;
  return <div ref={ref} className="kit-map-here" data-compact={(compact || crowded) && picture ? 'true' : undefined} style={style} aria-hidden="true">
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
  /** Under the card, outside its button: a second way in (a link straight to the place). */
  after?: ReactNode;
}
/** One place as a card: its picture, its name and topic, how much is done. The current one has the thick ring, the circled
 *  one is pressed; a locked one is muted with its word. */
export function PlaceCard({ picture, title, count, state, stateLabel, pressed = false, onSelect, after }: PlaceCardProps) {
  return <li className="kit-map-card-item" data-after={after ? 'true' : undefined}>
    <button type="button" className="kit-map-card" data-state={state} aria-pressed={pressed} aria-current={state === 'now' ? 'location' : undefined} onClick={onSelect}>
      {picture && <span className="kit-map-card-pic" aria-hidden="true">{picture}</span>}
      <span className="kit-map-card-text"><span className="kit-map-card-title">{title}</span>{count && <span className="kit-map-card-count">{count}</span>}</span>
      <span className="kit-sr">{stateLabel}</span>
    </button>
    {after && <div className="kit-map-card-after">{after}</div>}
  </li>;
}
export interface PlaceCardRowProps { label: string; children: ReactNode }
/** The cards in route order: one row that fits on a computer, a row you swipe on a phone. */
export function PlaceCardRow({ label, children }: PlaceCardRowProps) {
  return <ul className="kit-map-cards" aria-label={label}>{children}</ul>;
}
