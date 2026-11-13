// Desert C0 (Owner 30 Oct 20:31, plan 7a): the 3D desert stage for HKICO Scratch L1, with SpriteStage's own props. It is
// loaded lazily by Stage3DSlot.tsx (so three.js never reaches the lesson chunk) and takes the 2D stage's exact box: a
// hidden 480x360 SVG keeps the layout the pysteps.css stage rules give the 2D stage, and the canvas layer sits over it.
// Pong's speech bubble, Nana's line, the labels, the ruler's numbers, Pong's live chip and the bird's-eye toggle are HTML
// over the canvas, placed after every drawn frame (no React render per frame) so that no two ever overlap (Owner 31 Oct
// 19:17 item 8). Screen readers get the same caption as the 2D stage.
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { mountDesert, type Anchor, type Box, type CompassMark, type DesertFrame, type DesertView, type RulerMark, type StoneMark, type TrailArrival, type TrailLeg } from './desert3d.ts';
import { DESERT_COPY, missLabel, nanaLine, oasisState, pongChip, shown, stageActing, type OasisState } from './scratch3d.ts';
import { stageText, stageTextTh, type SpriteStage } from './SpriteStage.tsx';
import { still } from '../components/scenes/beat.ts';
import type { Point } from './sprite.ts';
import './blocks.css';
import './stage3d.css';

export type StageProps = ComponentProps<typeof SpriteStage>;
// The goal's heading in the reader's words (Relief 31 Oct 21:16 m2: the Thai line said "direction").
const caption = { en: { text: stageText, goal: 'goal', direction: 'direction' }, th: { text: stageTextTh, goal: 'จุดหมายคือ', direction: 'ทิศทาง' } };
/** The view chosen last on this page (a new step keeps it). */
let lastView: '3d' | 'top' = '3d';
type Walks = readonly (readonly Point[])[];
const NO_WALKS: Walks = [];
/**
 * The quiet first look (SpriteStage's START, m1): Pong where every run starts, x 0, y 0, facing 90. One frame with one point,
 * so he walks in from camp to it (desert3d.ts set) and stands there; its own walks, so the scene is set once.
 */
const QUIET_START: StageProps['run'] = { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [], walks: [[[0, 0]]] };
/** What the scene last drew: its flags, and the run frame (walks) and verdict (pass) it drew them for (null: none yet). */
interface Seen { prints: boolean; settled: boolean; miss: boolean; cheering: boolean; walks: Walks | null; pass: boolean | null }
const SEEN_KEYS = ['prints', 'settled', 'miss', 'cheering', 'walks', 'pass'] as const;
/** A scene that draws nothing this long while Pong acts (off screen, a hidden tab, stuck) drops data-acting: nothing waits. */
export const STALL_MS = 1200;

/**
 * How a label sits on its anchor: centred above it (the bubbles, the camp tag), centred below it, to its right, to its left
 * (Q5: the compass's -90), or at the canvas' top over it (the small stage's Nana line, under the chip: Desert F1, Relief
 * 31 Oct 22:18, so the band below keeps room for the goal's number on the sand).
 */
type Seat = 'above' | 'below' | 'right' | 'left' | 'top';
/**
 * reach: the farthest (px) the label may move from its seat (any move up to 160 when unset). along: the farthest it may sit
 * from its seat along its ruler (x for a number below its tick, y for one to its right), a move to keep it on the stage
 * included; a longer move along it stops there. clear: boxes this label alone keeps off too (Pong's, for every label but his own bubble: Relief 1 Nov 01:26).
 * apart: a label placed before it that it keeps `gap` px beside on the same row (another row needs only SPACE).
 */
interface Label { el: HTMLElement | null; at: Anchor; seat: Seat; reach?: number; along?: number; clear?: readonly Box[]; apart?: { from: HTMLElement | null; gap: number } }
/** The space (px) kept between any two labels and from the canvas' edge. */
const SPACE = 2, EDGE = 4;
/**
 * Desert R1 (Relief 31 Oct 21:16): a stage narrower than this (the phone strip's 126 x 94) keeps to the labels that read
 * there: no camp tag, only the goal's ruler numbers (each near its own tick), the chip without Pong's name; stage3d.css
 * gives the bubbles the stage's width and leaves the view toggle out.
 */
export const SMALL = 200;
/**
 * How far a small stage's ruler number may move from its tick (px), and how far of that along the ruler (FIX-V hold 3,
 * Relief 1 Nov 03:43 item 2: no more than about 6 from its tick, or it gives way).
 */
const MARK_REACH = 32;
export const MARK_ALONG = 6;
/**
 * FIX-V hold 3 (Relief 1 Nov 03:43 item 3): the gap (px) a ruler number keeps beside the miss label on its row, so the
 * two never read as one line; on another row SPACE is enough.
 */
export const MISS_GAP = 16;
const hits = (a: Box, b: Box) => a.x < b.x + b.w + SPACE && b.x < a.x + a.w + SPACE && a.y < b.y + b.h + SPACE && b.y < a.y + a.h + SPACE;
/** A move (px) cut to `by` either way. */
const cut = (move: number, by: number) => Math.max(-by, Math.min(by, move));
/**
 * The moves a label may make to clear the labels placed before it (px, up to 160), nearest first. A ruler number keeps to
 * its own tick (an x number moves down or up first, a y number sideways), so a move along the ruler counts three times.
 */
const nudges = (alongX: number, alongY: number) => {
  const out: [number, number][] = [];
  for (let dy = -160; dy <= 160; dy += 4) for (let dx = -160; dx <= 160; dx += 4) if (Math.hypot(dx, dy) <= 160) out.push([dx, dy]);
  return out.sort((a, b) => Math.hypot(a[0] * alongX, a[1] * alongY) - Math.hypot(b[0] * alongX, b[1] * alongY));
};
const NUDGES: Record<Seat, readonly [number, number][]> = { above: nudges(1.5, 1), below: nudges(3, 1), right: nudges(1, 3), left: nudges(1, 3), top: nudges(1.5, 1) };
/** Where a label w x h wants to be on its anchor. */
function seatOf(at: Anchor, w: number, h: number, seat: Seat): Box {
  if (seat === 'above') return { x: at.x - w / 2, y: at.y - h, w, h };
  if (seat === 'top') return { x: at.x - w / 2, y: EDGE, w, h };
  if (seat === 'below') return { x: at.x - w / 2, y: at.y + 6, w, h };
  if (seat === 'left') return { x: at.x - 8 - w, y: at.y - h / 2, w, h };
  return { x: at.x + 8, y: at.y - h / 2, w, h };
}
const inside = (box: Box, width: number, height: number): Box => ({
  ...box, x: Math.min(Math.max(box.x, EDGE), Math.max(EDGE, width - box.w - EDGE)), y: Math.min(Math.max(box.y, EDGE), Math.max(EDGE, height - box.h - EDGE)),
});
/** FIX-V (Relief 1 Nov 00:07): how far (px) a Scratch monitor's box reaches past its edge, so with SPACE no label comes within 4 px of one. */
export const MONITOR = 3;
/** The Scratch monitors (CodeTask's boxes, the game's list) that lie over the canvas, as boxes from its top left grown by MONITOR. */
export function monitorsOver(canvas: HTMLElement, figure: HTMLElement | null): Box[] {
  const items = figure?.closest('.pc-game')?.querySelectorAll<HTMLElement>(':scope > ul > li');
  if (!items?.length) return [];
  const c = canvas.getBoundingClientRect(), out: Box[] = [];
  for (const item of items) {
    const r = item.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom) continue;
    out.push({ x: r.left - c.left - MONITOR, y: r.top - c.top - MONITOR, w: r.width + 2 * MONITOR, h: r.height + 2 * MONITOR });
  }
  return out;
}
/** A corner's box moved straight down past every monitor it would touch (the chip under a row or a stack of them). */
export function below(box: Box, monitors: readonly Box[]): Box {
  let at = box;
  for (let hit = monitors.find(each => hits(at, each)); hit; hit = monitors.find(each => hits(at, each))) at = { ...at, y: Math.ceil(hit.y + hit.h + SPACE) };
  return at;
}
/**
 * A corner's box slid along the top toward its own edge (the toggle right, the chip left) by the fewest whole px that
 * clear every box in `taken`, still EDGE inside the stage (Relief 1 Nov 01:26 item 3: it keeps its corner); null when
 * that room is too little.
 */
export function slide(box: Box, taken: readonly Box[], width: number): Box | null {
  const right = box.x + box.w / 2 > width / 2, room = Math.floor(right ? width - EDGE - box.x - box.w : box.x - EDGE);
  for (let by = 1; by <= room; by++) {
    const at = { ...box, x: right ? box.x + by : box.x - by };
    if (!taken.some(each => hits(at, each))) return at;
  }
  return null;
}
/**
 * The fixed corners (the chip, the view toggle) where they show now: each slid sideways in its corner off the monitors and
 * the corners moved before it, or moved down past them when sliding cannot clear it (a translate), so two corners under
 * one stack never touch. With no monitor over the stage none moves.
 */
export function dodge(els: (HTMLElement | null)[], monitors: readonly Box[], width: number): Box[] {
  const corners = els.filter((el): el is HTMLElement => !!el && el.offsetWidth > 0)
    .map(el => ({ el, base: { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } }));
  const out: Box[] = [];
  for (const { el, base } of corners) {
    const near = [...monitors, ...out];
    const slid = monitors.length && near.some(each => hits(base, each)) ? slide(base, near, width) : null;
    const box = slid ?? (monitors.length ? below(base, near) : base);
    const move = box.x !== base.x ? `translateX(${box.x - base.x}px)` : box.y > base.y ? `translateY(${box.y - base.y}px)` : '';
    if (el.style.transform !== move) el.style.transform = move;
    out.push(box);
  }
  return out;
}
/** A box grown by `by` px on every side. */
export const grow = (box: Box, by: number): Box => ({ x: box.x - by, y: box.y - by, w: box.w + 2 * by, h: box.h + 2 * by });
/** The least room (px) beside the cross the small stage's miss label keeps to; with less it wraps as before. */
export const BESIDE = 56;
/**
 * Relief 1 Nov 01:26 item 1: where a small stage has no room for the miss label under the cross, it keeps to the wider
 * side of it (the max-width it takes), and is never pushed back onto the cross.
 */
export function besideCross(cross: Box, width: number): string {
  const left = Math.floor(cross.x - EDGE - SPACE) - 1, right = Math.floor(width - EDGE - SPACE - cross.x - cross.w) - 1, room = Math.max(left, right);
  return room >= BESIDE ? `${room}px` : '';
}
/**
 * Relief 1 Nov 02:15 item 3: the widths (max-width) the small stage's miss label tries in turn while the cross shows: its
 * own first (one line under the cross when it fits there, "50 steps short" at x 0), then the room beside the cross, then
 * that room 4 px narrower at a time down to BESIDE (Pong's bubble can take the top of that room). With no cross, its own.
 */
export function missRooms(cross: Box | null, width: number): string[] {
  const room = cross && width < SMALL ? Number.parseFloat(besideCross(cross, width)) : Number.NaN, out = [''];
  for (let at = room; at >= BESIDE; at -= 4) out.push(`${at}px`);
  return out;
}
/**
 * Lays the labels out with the miss label at each width in `rooms` in turn, from `from` (where it last fitted, so a still
 * stage lays out once), and keeps the first width it shows at (the last when none does). `lay` places every label; `again`
 * says the layout must be placed anew. Returns the layout's key and the width's index.
 */
export function fitted(tag: HTMLElement | null, rooms: readonly string[], from: number, lay: (again: boolean) => string): { key: string; at: number } {
  const first = Math.min(from, rooms.length - 1);
  for (let at = first; ; at++) {
    const room = rooms[at]!;
    if (tag && tag.style.maxWidth !== room) tag.style.maxWidth = room;
    const key = lay(at !== first);
    if (!tag?.hasAttribute('data-dropped') || at === rooms.length - 1) return { key, at };
  }
}
/**
 * Places the labels in their order (Pong's bubble first, then the miss label, Nana's line, the camp tag, the ruler's
 * numbers), each at its seat, or moved the least way that clears every label placed before it, the fixed corners (the
 * chip, the view toggle) and the boxes in `avoid` (FIX-V: the Scratch monitors over the stage and the corners as dodged).
 * A label that cannot be cleared within its reach is hidden for this frame and says data-dropped, so no two labels ever
 * touch (R1: the earlier labels win). Returns the layout's key, so an unchanged frame (the storm's idle drift) places nothing.
 */
export function place(labels: Label[], fixed: (HTMLElement | null)[], width: number, height: number, was: string, avoid: readonly Box[] = []): string {
  const taken: Box[] = [...avoid];
  for (const el of fixed) if (el && el.offsetWidth) taken.push({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  // Every read before any write (no layout thrash).
  const sized = labels.filter(label => label.el).map(label => ({ ...label, el: label.el!, w: label.el!.offsetWidth, h: label.el!.offsetHeight }));
  const boxes = (all: readonly Box[]) => all.map(box => `${box.x},${box.y},${box.w},${box.h}`).join(' ');
  const key = `${width} ${height} ${boxes(taken)} ${sized.map(label => `${label.at.on ? `${label.at.x.toFixed(1)},${label.at.y.toFixed(1)}` : '-'},${label.w},${label.h}${label.clear?.length ? `[${boxes(label.clear)}]` : ''}`).join(' ')}`;
  if (key === was) return key;
  // Where each label shows, for the labels that keep apart from it.
  const placed = new Map<HTMLElement, Box>();
  for (const label of sized) {
    if (!label.at.on) { label.el.style.visibility = 'hidden'; label.el.removeAttribute('data-dropped'); continue; }
    const seat = seatOf(label.at, label.w, label.h, label.seat);
    // The earlier label's box widened by the gap past SPACE on both sides: beside it on its row, `gap` px off.
    const near = label.apart?.from ? placed.get(label.apart.from) : undefined, wider = (label.apart?.gap ?? SPACE) - SPACE;
    const row = near && { ...near, x: near.x - wider, w: near.w + 2 * wider };
    let box: Box | null = null;
    for (const nudge of NUDGES[label.seat]) {
      // A move past `along` on the ruler stops at it, so the number also tries exactly that far (Relief 1 Nov 04:22: the
      // 4 px steps go from 4 to 8, and the Thai chip's edge leaves room at 6).
      const [dx, dy] = label.along === undefined ? nudge : label.seat === 'right' ? [nudge[0], cut(nudge[1], label.along)] : [cut(nudge[0], label.along), nudge[1]];
      if (label.reach !== undefined && Math.hypot(dx, dy) > label.reach) continue;
      const next = inside({ ...seat, x: seat.x + dx, y: seat.y + dy }, width, height);
      if (label.along !== undefined && Math.abs(label.seat === 'right' ? next.y - seat.y : next.x - seat.x) > label.along) continue;
      if (!taken.some(other => hits(next, other)) && !label.clear?.some(other => hits(next, other)) && !(row && hits(next, row))) { box = next; break; }
    }
    if (!box) { label.el.style.visibility = 'hidden'; label.el.setAttribute('data-dropped', ''); continue; }
    label.el.removeAttribute('data-dropped');
    taken.push(box); placed.set(label.el, box);
    label.el.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
    label.el.style.visibility = 'visible';
  }
  return key;
}
/**
 * The ruler's numbers as labels in `host` (made again only when the numbers change), x numbers below the line and y numbers
 * to its right; the goal's own numbers come first, so they are the last to move. A small stage keeps only the goal's, and
 * there a number that cannot clear within MARK_REACH of its tick, and MARK_ALONG along the ruler, drops rather than wander
 * off it. A larger one takes the nearest clear seat as before, the cross shown or not (Relief 1 Nov 02:15 item 2: at 768 x
 * 1024 the 32 px rule dropped all four after a Run).
 */
function rulerLabels(host: HTMLElement | null, all: readonly RulerMark[], goal: Point | undefined, small = false): Label[] {
  if (!host) return [];
  const own = (mark: RulerMark) => !!goal && mark.value === (mark.axis === 'x' ? goal[0] : goal[1]);
  const marks = small ? all.filter(own) : all;
  const key = marks.map(mark => `${mark.axis}${mark.value}`).join(' ');
  if (host.dataset.marks !== key) {
    host.replaceChildren(...marks.map(mark => {
      const el = document.createElement('span'); el.className = 'stage3d-pin stage3d-mark';
      el.dataset.axis = mark.axis; el.dataset.value = String(mark.value); el.textContent = shown(mark.value);
      return el;
    }));
    host.dataset.marks = key;
  }
  const reach = small ? MARK_REACH : undefined, along = small ? MARK_ALONG : undefined;
  return marks.map((mark, i) => ({ own: own(mark), label: { el: host.children[i] as HTMLElement, at: mark.at, seat: mark.axis === 'x' ? 'below' : 'right', reach, along } as Label }))
    .sort((a, b) => Number(b.own) - Number(a.own)).map(each => each.label);
}
/** Q5: how far (px) a compass direction may move from its tick to clear the labels before it, or it gives way. */
export const COMPASS_REACH = 24;
/** Q5: each compass direction's seat past its tick end: 0 above (up the map), 180 below, 90 right, -90 left. */
const COMPASS_SEAT: Record<CompassMark['value'], Seat> = { 0: 'above', 180: 'below', 90: 'right', '-90': 'left' };
/**
 * Q5 (sc1-l2): the sand compass's directions as labels in `host` (made once), each past its tick, the one Pong faces now
 * marked data-on. None on a small stage (the phone strip has no room round Pong) or while the compass is off.
 */
export function compassLabels(host: HTMLElement | null, all: readonly CompassMark[], small = false): Label[] {
  if (!host) return [];
  const marks = small ? [] : all;
  const key = marks.map(mark => mark.value).join(' ');
  if (host.dataset.marks !== key) {
    host.replaceChildren(...marks.map(mark => {
      const el = document.createElement('span'); el.className = 'stage3d-pin stage3d-compass-mark';
      el.dataset.value = String(mark.value); el.textContent = shown(mark.value);
      return el;
    }));
    host.dataset.marks = key;
  }
  return marks.map((mark, i) => {
    const el = host.children[i] as HTMLElement;
    if (el.hasAttribute('data-on') !== mark.on) el.toggleAttribute('data-on', mark.on);
    return { el, at: mark.at, seat: COMPASS_SEAT[mark.value], reach: COMPASS_REACH };
  });
}
/** Q5: how far (px) a stone number may move to clear labels before it. */
export const STONE_REACH = 32;
/**
 * Q5 (sc1-l3): glowing stepping stones' numbers as labels in `host` (made once), each beside its stone.
 * None on a small stage or while stone list is empty.
 */
export function stoneLabels(host: HTMLElement | null, all: readonly StoneMark[], small = false): Label[] {
  if (!host) return [];
  const marks = small ? [] : all;
  const key = marks.map(mark => mark.index).join(' ');
  if (host.dataset.marks !== key) {
    host.replaceChildren(...marks.map(mark => {
      const el = document.createElement('span'); el.className = 'stage3d-pin stage3d-stone-mark';
      el.dataset.stone = String(mark.index); el.textContent = String(mark.index);
      return el;
    }));
    host.dataset.marks = key;
  }
  return marks.map((mark, i) => ({
    el: host.children[i] as HTMLElement,
    at: mark.at,
    seat: 'above' as const,
    reach: STONE_REACH,
  }));
}
/** Writes a screen box as data-box="x y w h" (CSS px from the canvas' top left), or removes it. */
function mark(el: HTMLElement | null, box: Box | null) {
  if (!el) return;
  if (box) el.setAttribute('data-box', `${box.x} ${box.y} ${box.w} ${box.h}`); else el.removeAttribute('data-box');
}

/**
 * Q7 G1 trail mode (pysteps/TrailStage.tsx): Pong's footprint trail on a Blockly or Python lesson. The scene hides the
 * ruler, the coordinate lines and the cross (desert3d.ts); this stage drops Nana's x-line, the chip and the view toggle.
 */
export interface StageTrail {
  dots: readonly Point[]; legs: readonly TrailLeg[];
  /** G4: what stands at the trail's end (the oasis when none: camp a lantern, tent the supply tent). */
  place?: TrailArrival;
}

/** Q7 G2: where the 3D Pong stands (his head point and screen box, canvas px), on the canvas, after a settled frame. */
export type PongAt = (head: Anchor, body: Box | null, canvas: HTMLCanvasElement) => void;

export default function Stage3D({ run, label, goal, cheer, done, step, locale = 'en', mood, notYet: wrong, quiet, ended, compact, world, onLost, trail, beat, onPong, onDressed }: StageProps & { onLost: () => void; trail?: StageTrail; beat?: { key: string; clip: string }; onPong?: PongAt; onDressed?: () => void }) {
  // A trail never shows the Scratch miss: a wrong answer leaves Pong where he stands (TrailStage gusts the sand instead).
  const notYet = trail ? false : wrong;
  const t = DESERT_COPY[locale];
  // Relief 22:14 H2 (m1, FIX-V 1 Nov 00:07, Owner 19:17 item 6): on the quiet first look (the fix step's run on open) Pong
  // walks in to where every run starts and waits there, as the 2D desert shows him; the boxes, the chip and the caption all
  // read x 0 until the child's own Run.
  const { sprite, strokes, walks = NO_WALKS } = quiet ? QUIET_START : run;
  const pass = !!(done || cheer);
  // The end state shows only after the child's own Run or a Check, never on the step's first look (Owner 19:17 item 6).
  const over = !!ended && !quiet;
  const state: OasisState = oasisState({ goal, at: sprite, pass, notYet, ended: over });
  const end: Point = [sprite.x, sprite.y];
  const goalAt: Point | undefined = goal ? [goal.x, goal.y] : undefined;
  const [view, setView] = useState<'3d' | 'top'>(lastView);
  const [seen, setSeen] = useState<Seen>({ prints: false, settled: true, miss: false, cheering: false, walks: null, pass: null });
  const [stalled, setStalled] = useState<{ walks: Walks; pass: boolean } | null>(null);

  const figure = useRef<HTMLElement>(null), sizer = useRef<SVGSVGElement>(null), layer = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  const pongSays = useRef<HTMLDivElement>(null), nanaSays = useRef<HTMLDivElement>(null), camp = useRef<HTMLSpanElement>(null);
  const missTag = useRef<HTMLSpanElement>(null), numbers = useRef<HTMLDivElement>(null), directions = useRef<HTMLDivElement>(null), stonesHost = useRef<HTMLDivElement>(null), chip = useRef<HTMLSpanElement>(null), views = useRef<HTMLDivElement>(null);
  const pongBox = useRef<HTMLSpanElement>(null), nanaBox = useRef<HTMLSpanElement>(null), oasisBox = useRef<HTMLSpanElement>(null), crossBox = useRef<HTMLSpanElement>(null);
  const desert = useRef<DesertView | null>(null);
  // A trail on a scene's first frame shows at once (a reopen or a new step stands Pong where he is, with no walk or cheer).
  const fresh = useRef(false);
  const lost = useRef(onLost); lost.current = onLost;
  const pongAt = useRef(onPong); pongAt.current = onPong;
  // P1-B: told once, on the first frame drawn with the real scenery and cast (TrailStage lifts its loading scene then).
  const dressedNow = useRef(onDressed); dressedNow.current = onDressed;
  const flags = useRef(seen);
  // The chip's words and the goal (the ruler's own numbers) for the frame callback, and Pong's last drawn pose.
  const lang = useRef(locale); lang.current = locale;
  const aim = useRef(goalAt); aim.current = goalAt;
  const firstLook = useRef(!!quiet); firstLook.current = !!quiet;
  const pose = useRef<{ x: number; y: number } | null>(null), narrow = useRef(false);
  // The run frame and verdict last sent to the scene (its frames report on them), and when it last drew.
  const shown3d = useRef<{ walks: Walks; pass: boolean } | null>(null), drawnAt = useRef(0);
  // Lays the labels out again on the last drawn frame (after a render, so new words never wait for the next frame).
  const relay = useRef<(() => void) | null>(null);

  // The layer takes the hidden SVG's box: the same size and place the 2D stage has in every layout.
  useLayoutEffect(() => {
    const box = figure.current, svg = sizer.current, over = layer.current;
    if (!box || !svg || !over) return;
    const fit = () => {
      const f = box.getBoundingClientRect(), s = svg.getBoundingClientRect();
      if (!s.width || !s.height) return;
      over.style.left = `${s.left - f.left - box.clientLeft}px`; over.style.top = `${s.top - f.top - box.clientTop}px`;
      over.style.width = `${s.width}px`; over.style.height = `${s.height}px`;
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit); watch.observe(svg); watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // One canvas per mount, made here and removed on unmount (a round trip leaves no canvas behind).
  useEffect(() => {
    const where = host.current; if (!where) return;
    const canvas = document.createElement('canvas'); canvas.className = 'stage3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
    where.appendChild(canvas);
    // missAt: the width (of missRooms) the miss label last showed at, for these widths and words (missFor).
    let laid = '', last: DesertFrame | null = null, missAt = 0, missFor = '';
    let dressed = false;
    const arrange = (frame: DesertFrame) => {
      const width = canvas.clientWidth, height = canvas.clientHeight, small = width < SMALL;
      // FIX-V (Relief 1 Nov 00:07): the Scratch monitors over the stage (none on the phone, where they sit above it). The
      // chip and the toggle move down past them, and no label comes within 4 px of one.
      const monitors = monitorsOver(canvas, figure.current);
      // Relief 1 Nov 01:26: no label covers the cross, and while it shows, or on a small stage before the child's own Run
      // (PHONE-02), every label but Pong's own bubble keeps 4 px off him (SPACE past his box grown by 2).
      const { pong, cross } = frame.boxes, early = small && firstLook.current, guard = pong && (cross || early) ? [grow(pong, 2)] : [];
      // FIX-V hold 3 (Relief 1 Nov 03:43 item 1): while the found oasis shows on a small stage, every label but Pong's own
      // bubble keeps off it and 4 px off Pong too, so the pond and Pong show whole. Nana's verdict gives way where it has no
      // room then (English's two lines on the phone); Pong's bubble and the chip stay.
      const oasis = small ? frame.boxes.oasis : null, kept = oasis ? [oasis, ...(pong ? [grow(pong, 2)] : [])] : guard;
      // The small stage's miss label takes its own width where that fits off the cross, else the room beside it (missRooms),
      // and the clue's two English lines fit the room under Pong's feet before Run.
      const tag = missTag.current, rooms = missRooms(cross, width), fits = `${rooms.join(' ')} ${tag?.textContent ?? ''}`;
      if (fits !== missFor) { missFor = fits; missAt = 0; }
      const said = nanaSays.current, tight = early && lang.current !== 'th' ? '14px' : '';
      if (said && said.style.lineHeight !== tight) said.style.lineHeight = tight;
      const labels = (off: readonly Box[]): Label[] => [
        { el: pongSays.current, at: frame.anchors.pong, seat: 'above' },
        { el: missTag.current, at: frame.anchors.feet, seat: 'below', clear: off },
        { el: nanaSays.current, at: frame.anchors.nana, seat: small ? 'top' : 'above', clear: off },
        { el: camp.current, at: small ? { ...frame.anchors.camp, on: false } : frame.anchors.camp, seat: 'above', clear: off },
        // A ruler number keeps MISS_GAP beside the miss label on its row (Relief 1 Nov 03:43 item 3), or takes another row.
        ...rulerLabels(numbers.current, frame.ruler, aim.current, small).map(each => ({ ...each, clear: off, apart: { from: tag, gap: MISS_GAP } })),
        // Q5: the compass's directions round Pong come last, so the goal's ruler number keeps its seat (as on GPT's 2D desert).
        ...compassLabels(directions.current, frame.compass, small).map(each => ({ ...each, clear: off })),
        // Q5: glowing stepping stones' numbers (sc1-l3, world 'path')
        ...stoneLabels(stonesHost.current, frame.stones, small).map(each => ({ ...each, clear: off })),
      ];
      const avoid = [...monitors, ...dodge([chip.current, views.current], monitors, width), ...(cross ? [cross] : [])];
      const { key, at } = fitted(tag, rooms, missAt, again => place(labels(kept), [], width, height, again ? '' : laid, avoid));
      missAt = at;
      // A clue with no room off Pong before Run shows where it did rather than not at all.
      if (early && guard.length && key !== laid && said?.hasAttribute('data-dropped')) place(labels([]), [], width, height, '', avoid);
      laid = key;
    };
    relay.current = () => { if (last) arrange(last); };
    const onFrame = (frame: DesertFrame) => {
      last = frame;
      // The chip shows where Pong stands now, walking or not (Owner 19:17 item 3); a small stage drops his name.
      pose.current = frame.pose; narrow.current = canvas.clientWidth < SMALL;
      const words = pongChip(frame.pose.x, frame.pose.y, lang.current, narrow.current);
      if (chip.current && chip.current.textContent !== words) chip.current.textContent = words;
      arrange(frame);
      mark(pongBox.current, frame.boxes.pong); mark(nanaBox.current, frame.boxes.nana); mark(oasisBox.current, frame.boxes.oasis); mark(crossBox.current, frame.boxes.cross);
      drawnAt.current = performance.now();
      if (frame.dressed && !dressed) { dressed = true; dressedNow.current?.(); }
      // Q7 G2: the trail's beats hang on Pong once he stands (a walk's frames would lay them out every frame).
      if (frame.settled && frame.anchors.pong.on) pongAt.current?.(frame.anchors.pong, frame.boxes.pong, canvas);
      const on = shown3d.current;
      const now: Seen = { prints: frame.prints > 0, settled: frame.settled, miss: frame.miss, cheering: frame.cheering, walks: on?.walks ?? null, pass: on?.pass ?? null };
      // A React render only when a flag changes (or the scene first draws a new run frame or verdict), never per frame.
      if (SEEN_KEYS.some(key => now[key] !== flags.current[key])) { flags.current = now; setSeen(now); }
    };
    let made: DesertView | null = null;
    try { made = mountDesert(canvas, { onFrame, onLost: () => lost.current(), reduced: still() }); }
    catch { canvas.remove(); lost.current(); return; }
    desert.current = made; fresh.current = true;
    return () => { desert.current = null; relay.current = null; made?.dispose(); canvas.remove(); };
  }, []);
  // A new language rewrites the chip at once (the next frame may be a while off).
  useEffect(() => { const at = pose.current; if (at && chip.current) chip.current.textContent = pongChip(at.x, at.y, locale, narrow.current); }, [locale]);
  // Every render may change a label's words (and so its size): lay them out again before the paint.
  useLayoutEffect(() => { relay.current?.(); });

  // The run frame, the goal and the verdict go to the scene at once (the verdict never waits for Pong).
  useEffect(() => {
    shown3d.current = { walks, pass }; setStalled(was => was && null);
    const instant = fresh.current; fresh.current = false;
    desert.current?.set({ sprite, walks, goal, pass, notYet: !!notYet, step, ended: over, world, ...(trail && { trail: { ...trail, instant } }) });
  }, [sprite, walks, goal, pass, notYet, step, over, trail, world]);
  useEffect(() => { desert.current?.bird(view === 'top'); lastView = view; }, [view]);
  // Q7 G2: a new line of the run, acted by Pong (after the frame above, so a walk that starts now wins).
  const beatKey = beat?.key, beatClip = beat?.clip;
  useEffect(() => { if (beatKey && beatClip) desert.current?.act({ key: beatKey, clip: beatClip }); }, [beatKey, beatClip]);

  // data-acting (stageActing, scratch3d.ts): from this render's own props, so the commit that starts a run already says
  // 'walk'; the scene's frames then carry it to 'cheer' (a pass on the found oasis) and to none. Still poses never act.
  const stuck = !!stalled && stalled.walks === walks && stalled.pass === pass;
  const acting = stageActing({
    still: still(), stalled: stuck, run: !!walks[0]?.length, found: state === 'found' && pass,
    freshWalks: seen.walks !== walks, freshPass: seen.pass !== pass, settled: seen.settled, cheering: seen.cheering,
  });
  // A stage that stops drawing while Pong acts (paused off screen, a hidden tab, stuck) gives up after STALL_MS.
  useEffect(() => {
    if (!acting) return;
    const since = performance.now(), key = { walks, pass };
    const watch = setInterval(() => {
      if (performance.now() - Math.max(since, drawnAt.current) > STALL_MS) { clearInterval(watch); setStalled(key); }
    }, 250);
    return () => clearInterval(watch);
  }, [acting, walks, pass]);

  // Pong says what the sprite says (the 2D stage's rule: nothing after a Check that did not pass, and nothing until the
  // child's own Run, Owner 31 Oct c0b). Nana gives the oasis's x in the storm at once and keeps it until he stops (Relief
  // 21:16 m3), then speaks again; a wrong stop gets one label under him once he stands on it (Owner 19:17 items 1 and 5).
  const bubble = notYet || quiet ? '' : sprite.saying.slice(0, 40);
  const nana = trail ? '' : nanaLine(seen.settled ? state : 'storm', goalAt, end, locale, notYet);
  const miss = goalAt && state === 'wrong' ? missLabel(goalAt, end, locale) : '';
  const showMiss = !!miss && seen.miss;
  return (
    <figure ref={figure} className="sprite-stage stage3d" translate="no" dir="ltr" data-stage3d="oasis" data-world={world} data-view={view}
      data-pass={pass || undefined} data-mood={mood ?? (cheer ? 'proud' : 'ready')} data-footprints={seen.prints || undefined} data-acting={acting}>
      <svg ref={sizer} className="stage3d-sizer" viewBox="-240 -180 480 360" aria-hidden="true" focusable="false"/>
      <div ref={layer} className="stage3d-layer">
        <div ref={host} className="stage3d-host"/>
        <div className="stage3d-over" aria-hidden="true" lang={locale}>
          <span ref={pongBox} className="stage3d-actor" data-actor="pong"/>
          <span ref={nanaBox} className="stage3d-actor" data-actor="nana"/>
          <span ref={oasisBox} className="stage3d-actor" data-oasis={state}/>
          <span ref={crossBox} className="stage3d-actor" data-actor="cross"/>
          <div ref={numbers} className="stage3d-ruler"/>
          <div ref={directions} className="stage3d-ruler stage3d-compass"/>
          <div ref={stonesHost} className="stage3d-ruler stage3d-stones"/>
          <span ref={camp} className="stage3d-pin stage3d-tag">{t.camp}</span>
          {showMiss && <span ref={missTag} className="stage3d-pin stage3d-miss" data-miss={miss}>{miss}</span>}
          {bubble && <div ref={pongSays} className="stage3d-pin stage3d-bubble" data-stage-bubble="pong" lang="en">{bubble}</div>}
          {nana && <div ref={nanaSays} className="stage3d-pin stage3d-bubble stage3d-nana" data-stage-bubble={bubble ? undefined : 'nana'}>{nana}</div>}
          {!trail && <span ref={chip} className="stage3d-chip"/>}
        </div>
        {!compact && !trail && <div ref={views} className="stage3d-views" role="group" aria-label={t.view} lang={locale}>
          <button type="button" data-stage-view="3d" aria-pressed={view === '3d'} onClick={() => setView('3d')}>{t.play}</button>
          <button type="button" data-stage-view="top" aria-pressed={view === 'top'} onClick={() => setView('top')}>{t.bird}</button>
        </div>}
      </div>
      <figcaption className="trace-sr" lang={locale}>{trail ? label : <>{label}: {caption[locale].text({ sprite, strokes })}{goal && `; ${caption[locale].goal} x ${goal.x}, y ${goal.y}, ${caption[locale].direction} ${goal.direction}`}{nana && `; ${nana}`}{showMiss && `; ${miss}`}</>}</figcaption>
    </figure>
  );
}
