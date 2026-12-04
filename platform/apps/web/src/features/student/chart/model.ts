import { countLessons, nextLesson, type MapLesson, type MapModule } from '../courseMapModel';
import { moduleScene, type LearningScene } from './learningScenes';
import type { ModelName } from '../../auth/journey/models';
import { getCompanionProgress, type Companion } from './companionProgress';
import type { DesertModel } from './desertPlaces';

export type ChartUnit = { id: string; total: number; done: number; state: 'locked' | 'open' | 'done'; current: boolean; scene?: LearningScene;
  /** The islands drawn together as this stop (islandLooks.ts), a colour wash over them, and the stop's flag (cel look). */
  cluster?: readonly (ModelName | DesertModel)[]; tint?: string; flag?: string; earned?: readonly Companion[];
  /** C10b: a desert stop (HKICO): Pong rides the sand creature there instead of the boat. */
  ground?: 'sand';
  /** C10b 20a: stops with the same group share one island (the three HKICO courses on one desert island). */
  group?: string;
  /** Part 2 fix pass 2: a course with its own approved Toybox island picture (sea-map-r1, provenance.json) and no 3D model
   *  of its own (Coding Knight): the chart lays that picture on the sea instead of borrowing other courses' islands. */
  still?: string };
/** Where each island of a cluster sits around the stop, and its scale (a cluster stays about one island's footprint and a half). */
export function clusterSpot(count: number, index: number) {
  if (count <= 1) return { x: 0, z: 0, scale: 1 };
  const turn = -Math.PI / 2 + index * Math.PI * 2 / count;
  return { x: Math.cos(turn) * 2, z: Math.sin(turn) * 1.6 + .4, scale: count > 2 ? .56 : .66 };
}
/** Stable geography, in reading order. Selecting an island never rearranges its neighbours. */
export function atlasPositions(count: number, columns = 3, aspect?: number) {
  const cols = Math.max(1, Math.min(columns, count));
  const rows = Math.ceil(count / cols);
  // Fill the bounded overview horizontally as well as vertically, leaving room for native module labels.
  const spacing = aspect ? Math.max(7, ((rows - 1) * 14 * .8 + 8) * aspect / cols) : 7;
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols), column = index % cols;
    return { x: (column - (cols - 1) / 2) * spacing + (row % 2 ? .8 : -.8), z: (row - (rows - 1) / 2) * 14 };
  });
}
/** Grouped places retain almost the same detail as a sea island, rather than shrinking to tiny props. */
export const GROUP_SCALE = .85;
/**
 * The HKICO courses still share one desert island (20a), but each gets a full column on it, not a third of one slot.
 * A group owns a row; sea courses fill the remaining rows in reading order. Ungrouped maps keep their original atlas.
 * `slot` is the shared ground's centre, not the destination: every stop keeps its own x/z for sailing and signs.
 */
export function unitPositions(units: readonly Pick<ChartUnit, 'group'>[], columns = 3, aspect?: number) {
  if (!units.some(unit => unit.group && units.filter(other => other.group === unit.group).length > 1)) {
    return atlasPositions(units.length, columns, aspect).map(slot => ({ ...slot, scale: 1, slot }));
  }
  const cols = Math.max(1, columns), rows: number[][] = [], seen = new Set<number>();
  let loose: number[] = [];
  const flush = () => { if (loose.length) { rows.push(loose); loose = []; } };
  units.forEach((unit, index) => {
    if (seen.has(index)) return;
    const members = unit.group ? units.flatMap((other, at) => other.group === unit.group ? [at] : []) : [index];
    members.forEach(at => seen.add(at));
    if (members.length > 1) {
      flush(); rows.push(members);
    } else {
      loose.push(index); if (loose.length === cols) flush();
    }
  });
  flush();
  // A grouped row needs the same real space per destination as a row of sea islands; never stretch it with screen aspect.
  const spacing = 10;
  const out: { x: number; z: number; scale: number; slot: { x: number; z: number } }[] = [];
  rows.forEach((row, r) => {
    const z = (r - (rows.length - 1) / 2) * 14, slot = { x: 0, z };
    row.forEach((index, column) => {
      const grouped = !!units[index]!.group && row.length > 1 && row.every(at => units[at]!.group === units[index]!.group);
      const x = (column - (row.length - 1) / 2) * spacing;
      out[index] = { x, z, scale: grouped ? GROUP_SCALE : 1, slot: grouped ? slot : { x, z } };
    });
  });
  return out;
}

/**
 * MAP (mock/hk-map.png): the desert's places walk left to right, low and high in turn, on a wide stage; on a tall one
 * (a phone) they zigzag down. Same order and shape as the 2D map (DesertMap fallbackPoints), so both read alike.
 */
/** A tall map's islands stand this far either side of the middle, so the signs of neighbours sit side by side, not on top. */
export const DESERT_STEP = 7.5, DESERT_RISE = 2.6, DESERT_SIDE = 5.2;
export function desertPositions(count: number, aspect = 1.6) {
  return Array.from({ length: count }, (_, index) => {
    const slot = aspect >= 1.3
      ? { x: (index - (count - 1) / 2) * DESERT_STEP, z: index % 2 ? -DESERT_RISE : DESERT_RISE }
      : { x: index % 2 ? DESERT_SIDE : -DESERT_SIDE, z: (index - (count - 1) / 2) * DESERT_STEP * .85 };
    return { x: slot.x, z: slot.z, scale: 1, slot };
  });
}
/** Dots every `gap` along a trail through `points` (the mock's dotted trail), each end left clear by `gap / 2`. */
export function trailDots(points: readonly { x: number; z: number }[], gap = .8) {
  const dots: { x: number; z: number }[] = [];
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1]!, b = points[k]!, length = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(1, Math.floor(length / gap));
    for (let i = 0; i < count; i++) { const share = (i + .5) / count; dots.push({ x: a.x + (b.x - a.x) * share, z: a.z + (b.z - a.z) * share }); }
  }
  return dots;
}

/** Bound full mesh detail, reserving a slot for the highlighted course in the overview. */
export function detailedIslands(units: ChartUnit[], selected: string, low = false, highlighted?: string,
  budget?: { limit: number; cost: (ids: readonly string[]) => number }) {
  const at = Math.max(0, units.findIndex(unit => unit.id === selected));
  const detail = units.map((unit, index) => ({ id: unit.id, distance: Math.abs(index - at) }))
    .sort((a, b) => a.distance - b.distance).slice(0, low ? 1 : 6).map(unit => unit.id);
  if (!selected && highlighted && !detail.includes(highlighted) && units.some(unit => unit.id === highlighted)) {
    detail[detail.length - 1] = highlighted;
  }
  if (budget) {
    while (detail.length && budget.cost(detail) > budget.limit) {
      let removable = detail.length - 1;
      while (removable >= 0 && detail[removable] === highlighted) removable--;
      // If even the highlighted model cannot fit, keep its sign without geometry.
      detail.splice(removable < 0 ? detail.length - 1 : removable, 1);
    }
  }
  return new Set(detail);
}
export function chartUnits(modules: MapModule[], lessons: MapLesson[]): ChartUnit[] {
  const current = nextLesson(lessons)?.moduleId;
  return modules.map(unit => {
    const count = countLessons(lessons.filter(lesson => lesson.moduleId === unit.id));
    const progress = getCompanionProgress({ moduleId: unit.id, lessons });
    return { id: unit.id, earned: progress.form === 'evolved' ? progress.companions : [], total: count.total, done: count.completed, current: unit.id === current, scene: moduleScene(lessons.filter(lesson => lesson.moduleId === unit.id).map(lesson => lesson.slug)),
      state: count.total && count.completed === count.total ? 'done' : count.total && count.locked === count.total ? 'locked' : 'open' };
  });
}
export const pathPoint = (index: number) => ({ x: Math.sin(index * Math.PI / 2) * 1.25, z: index * .7 });
export function chartPath(lessons: MapLesson[], unit: string) {
  const source = lessons.filter(lesson => lesson.moduleId === unit), current = nextLesson(lessons)?.id;
  const at = Math.max(0, source.findIndex(lesson => lesson.id === current));
  const start = Math.max(0, Math.min(at - 3, source.length - 8));
  return source.slice(start, start + 8).map(lesson => ({ id: lesson.id, locked: lesson.state === 'locked', done: lesson.state === 'completed' || lesson.state === 'mastered', current: lesson.id === current }));
}
export type ChartView = { units: ChartUnit[]; selected: string; highlighted?: string; path: ReturnType<typeof chartPath>; changed?: { key: number; opened: string[]; completed: string[] } };
export const CHANGE_MS = 900;
export type MapChange = { completed: string[]; opened: string[] };
const emptyChange = (): MapChange => ({ completed: [], opened: [] });
/** Session-only IDs and two flags, no answers, marks, mastery, XP or persistence. One learner, up to eight class scopes. */
export class ChartChanges {
  private learner = '';
  private scopes = new Map<string, Map<string, { done: boolean; open: boolean }>>();
  observe(learner: string, scope: string, lessons: MapLesson[]): MapChange {
    if (learner !== this.learner) { this.scopes.clear(); this.learner = learner; }
    if (!learner) { this.scopes.clear(); return emptyChange(); }
    const previous = this.scopes.get(scope), next = new Map<string, { done: boolean; open: boolean }>();
    const changes = emptyChange();
    for (const lesson of lessons) {
      const flags = { done: lesson.state === 'completed' || lesson.state === 'mastered', open: lesson.state !== 'locked' };
      next.set(lesson.id, flags);
      const old = previous?.get(lesson.id);
      if (old && !old.done && flags.done) changes.completed.push(lesson.id);
      if (old && !old.open && flags.open) changes.opened.push(lesson.id);
    }
    this.scopes.delete(scope); this.scopes.set(scope, next);
    if (this.scopes.size > 8) this.scopes.delete(this.scopes.keys().next().value!);
    return changes;
  }
}

/**
 * Island signs that would sit on top of each other (a turned map lines the islands up) are pushed apart downward, in
 * reading order, and the pile is lifted back if it passes `limit`. x, y in % of the map; a sign is about `width` wide
 * and `height` tall (or a sign's own height, C10b r2: a three-line desert sign is taller than an island's one line).
 * Signs that do not collide keep their place exactly. `floor` (default 0, the map top) is the highest a sign may sit:
 * the sea map keeps its signs under the grid's letter band (Relief 13 Nov 12:13: a sign at 0% hid B, or C to E).
 * `limit` is the lowest a sign may sit, for all signs or each its own (the sea map's compass, seaSignLimit).
 */
export function spreadSigns<T extends { x: number; y: number }>(points: readonly T[], width = 18, height: number | ((point: T) => number) = 10, limit: number | ((point: T) => number) = 82, floor = 0): T[] {
  const tall = typeof height === 'number' ? () => height : height, lowest = typeof limit === 'number' ? () => limit : limit;
  const placed = points.map((point, index) => { const most = lowest(point); return { index, x: point.x, y: Math.min(most, Math.max(floor, point.y)), height: tall(point), limit: most }; }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < placed.length; i++) for (let k = 0; k < i; k++) {
    const above = placed[k]!, sign = placed[i]!;
    if (Math.abs(sign.x - above.x) < width && sign.y - above.y < above.height) sign.y = above.y + above.height;
  }
  // A pile pushed past the limit moves up as one, so its signs stay apart, but never above the map top (C10b r3, Relief:
  // at 360 the lift pushed sign 2 above 0%), nor above the floor. If that is not enough, the pile is packed up from the limit,
  // each sign only as high as the sign under it needs (Relief 13 Nov: at 375 the floor left the top at the floor while the
  // pile had room inside). Only a pile too tall for floor..limit even packed is spread evenly from its top down to the limit.
  for (const sign of placed) {
    const over = sign.y - sign.limit; if (over <= 0) continue;
    const pile = placed.filter(each => Math.abs(each.x - sign.x) < width && each.y <= sign.y).sort((a, b) => a.y - b.y);
    const lift = Math.min(over, Math.max(0, pile[0]!.y - floor));
    for (const each of pile) each.y -= lift;
    if (sign.y > sign.limit && pile.length > 1) {
      const packed = pile.map(each => each.y); packed[packed.length - 1] = sign.limit;
      for (let at = packed.length - 2; at >= 0; at--) packed[at] = Math.min(packed[at]!, packed[at + 1]! - pile[at]!.height, pile[at]!.limit);
      if (packed[0]! >= floor - 1e-9) { pile.forEach((each, at) => { each.y = packed[at]!; }); continue; }
      const top = pile[0]!.y, gap = (sign.limit - top) / (pile.length - 1);
      pile.forEach((each, at) => { each.y = top + gap * at; });
    }
  }
  const y = new Map(placed.map(each => [each.index, each.y]));
  return points.map((point, index) => ({ ...point, y: y.get(index)! }));
}

/**
 * A sign hangs from its island by the island's own share of the map (x 85% puts 85% of the sign left of it), so a sign
 * near either edge stays on the map whatever its width (Relief 30 Oct 12:59: a phone sign at x 85% ran past the edge).
 */
export function signPlace(point: { x: number; y: number }, limit = 82, floor = 0): { left: string; top: string; transform: string } {
  const x = Math.min(100, Math.max(0, point.x));
  return { left: `${x}%`, top: `${Math.min(limit, Math.max(floor, point.y))}%`, transform: `translate(-${x}%,0)` };
}

/**
 * The sea map's letter band in px from the map top: sea-map.css sets the letters 20px down at 1rem with a 1.4 line height
 * (22.4px), plus a gap of about 5px. seaSignFloor turns it into the % of a sign box `boxPx` tall that spreadSigns / signPlace take.
 */
export const SEA_MAP_LETTER_BAND = 48;
export function seaSignFloor(boxPx: number): number {
  return boxPx > 0 ? Math.min(30, (SEA_MAP_LETTER_BAND / boxPx) * 100) : 0;
}

/**
 * A sea-map sign's height for spreadSigns: its measured `px` plus SEA_SIGN_GAP, in % of the sign box `boxPx`, and
 * `fallback` (the sized estimate) until both are measured. With the floor a phone pile has less room, and an even
 * spread of estimated heights put 84px signs 83.8px apart; measured heights leave each sign its own room.
 */
export const SEA_SIGN_GAP = 8;
export function seaSignHeight(px: number | undefined, boxPx: number, fallback: number): number {
  return px !== undefined && px > 0 && boxPx > 0 ? ((px + SEA_SIGN_GAP) / boxPx) * 100 : fallback;
}

/** A box in px from the sign box's top left corner. */
export interface SeaBox { left: number; top: number; right: number; bottom: number }

/**
 * The sea map's compass as a box in the sign box: the dial's centre from its on-screen box `dial` (the needle turns the
 * svg, which makes its on-screen box larger, not its centre) and its unturned size `sizePx`; null until it is measured.
 */
export function seaCompassBox(box: { left: number; top: number }, dial: SeaBox, sizePx: number): SeaBox | null {
  if (!(sizePx > 0)) return null;
  const x = (dial.left + dial.right) / 2 - box.left, y = (dial.top + dial.bottom) / 2 - box.top, half = sizePx / 2;
  return { left: Math.round(x - half), top: Math.round(y - half), right: Math.round(x + half), bottom: Math.round(y + half) };
}

/**
 * The compass is a no-go zone for sea-map signs (Relief 13 Nov 12:53: a sign sat on it at 768 and on phones). A sign that
 * reaches the compass's columns (`keepOut`, with SEA_SIGN_GAP either side) may sit no lower than its own `heightPx` and
 * the gap above the compass top, in % of the sign box; other signs keep `limit`. A sign `widthPx` wide hangs by
 * signPlace, so at x% it starts x% of (box − sign) from the left. Until the sign and the compass are measured: `limit`.
 */
export function seaSignLimit(x: number, widthPx: number | undefined, heightPx: number | undefined, box: { width: number; height: number }, keepOut: SeaBox | null, limit = 82): number {
  if (!keepOut || !widthPx || !heightPx || box.width <= 0 || box.height <= 0) return limit;
  const left = (Math.min(100, Math.max(0, x)) / 100) * (box.width - widthPx), right = left + widthPx;
  if (right <= keepOut.left - SEA_SIGN_GAP || left >= keepOut.right + SEA_SIGN_GAP) return limit;
  return Math.min(limit, ((keepOut.top - SEA_SIGN_GAP - heightPx) / box.height) * 100);
}

/**
 * How far apart two signs' x must be, in % of a map `mapPx` wide, for spreadSigns not to see them collide. A sign is at
 * most its cap in chart.css wide (230px; 145px on a map of 500px or less) and hangs by signPlace, so two signs dx% apart
 * are only dx% of (map - sign) apart in pixels, not dx% of the map (C10b r3, Relief: 145px signs 107px apart at 390).
 * So the collision width is sign / (map - sign), capped at 100 (a sign as wide as the map collides with every other).
 */
export function signWidth(mapPx: number, size: SignSize = MODULE_SIGN): number {
  if (mapPx <= 0) return 18;
  const sign = mapPx <= 500 ? size.phoneWidth : size.width;
  return mapPx > sign ? Math.min(100, (sign / (mapPx - sign)) * 100) : 100;
}

/**
 * C10b r2 (Relief: three HKICO stops grouped on one desert island stacked): a desert sign's height in % of a map
 * `heightPx` tall and `widthPx` wide, for spreadSigns. It is three lines (place, topic, lessons done): about 80px, and up
 * to 100px on a phone map (500px or less), where Thai wraps more. One % more for the gap between signs.
 */
export function desertSignStep(heightPx: number, widthPx: number, size: SignSize = MODULE_SIGN): number {
  return heightPx > 0 ? Math.min(30, Math.max(10, ((widthPx <= 500 ? size.phoneDesertHeight : size.desertHeight) / heightPx) * 100 + 1)) : 16;
}

/** A map sign's largest size in px, from its caps in chart.css: width, and a desert sign's three-line height. */
export type SignSize = { width: number; phoneWidth: number; desertHeight: number; phoneDesertHeight: number };
/** The module map's signs (13px text). */
export const MODULE_SIGN: SignSize = { width: 230, phoneWidth: 145, desertHeight: 80, phoneDesertHeight: 100 };
/**
 * The course map's signs, all text at 16px (Relief 13 Nov): caps 260px and 180px wide in chart.css; a desert sign measures
 * 86-88px tall on a PC and up to 103px on a phone in Thai, so 96 and 120 leave a gap between stacked signs.
 */
export const COURSE_SIGN: SignSize = { width: 260, phoneWidth: 180, desertHeight: 96, phoneDesertHeight: 120 };
