// Desert C0 (Owner 30 Oct 20:31, plan 7a): the pure rules of the 3D desert stage, kept apart from three.js so they are
// tested on their own and so the lesson chunk never loads three. One grid cell (50 Scratch steps) is 1 m; the play area is
// x -240..240, y -180..180 (9.6 x 7.2 m), flat at height 0, the origin in the middle. Three's X is Scratch x, three's -Z
// is Scratch y (the camera looks north). Positions are never snapped or rounded: program.ts stays the only judge.
import { liteCeiling } from '@algorithmics/stage3d';
import { still } from '../components/scenes/beat.ts';
import { probe3d } from '../components/scenes/islandGate.ts';
import type { Point } from './sprite.ts';
import type { Locale } from '../types.ts';

/** Scratch steps per metre (one grid cell). */
export const CELL = 50;
export const HALF_W = 240, HALF_H = 180;

/** Scratch (x, y) to the ground plane in metres (three X, Z). */
export const toM = (x: number, y: number) => ({ x: x / CELL, z: -y / CELL });
/** The ground plane (three X, Z) back to Scratch (x, y). */
export const fromM = (x: number, z: number): Point => [x * CELL, -z * CELL];

/** Scratch's own wrap (sprite.ts): -179..180. */
export const wrapDirection = (direction: number) => direction - Math.floor((direction + 179) / 360) * 360;
/** A Scratch direction (0 up, 90 right) as a turn about three's Y, for a model that faces +Z. */
export const headingY = (direction: number) => Math.PI - (wrapDirection(direction) * Math.PI) / 180;
/** The Scratch direction of a step from `a` to `b` (90 when they are the same point). */
export const directionOf = ([ax, ay]: Point, [bx, by]: Point) =>
  ax === bx && ay === by ? 90 : wrapDirection(90 - (Math.atan2(by - ay, bx - ax) * 180) / Math.PI);
/** `to` moved by whole turns so the turn from `from` is the short way round (radians). */
export const shortTurn = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * One leg of Pong's walk, in Scratch steps: a walk (move, change x/y) or a hop (go to starts a new walk, sprite.ts).
 * `seconds` times a walk leg on its own (the walk in from camp, desert3d.ts: Owner 31 Oct 14:30), outside the lag rule.
 */
export interface Segment { from: Point; to: Point; hop: boolean; seconds?: number }
type Walks = readonly (readonly Point[])[];
const same = (a: Point | undefined, b: Point | undefined) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/**
 * The legs from one replay frame to the next, or null when the next frame does not carry on from this one (Back, a new
 * run, a reset): then Pong is placed, not walked.
 */
export function pathBetween(before: Walks, after: Walks): Segment[] | null {
  if (!after.length || !after[0]!.length) return null;
  if (!before.length || !before[0]!.length) return null;
  if (after.length < before.length) return null;
  for (let w = 0; w < before.length; w++) {
    const was = before[w]!, now = after[w]!;
    if (now.length < was.length || (w < before.length - 1 && now.length !== was.length)) return null;
    for (let k = 0; k < was.length; k++) if (!same(was[k], now[k])) return null;
  }
  const out: Segment[] = [];
  let at = before.at(-1)!.at(-1)!;
  const last = before.length - 1;
  for (let w = last; w < after.length; w++) {
    const walk = after[w]!;
    const start = w === last ? before[last]!.length : 0;
    for (let k = start; k < walk.length; k++) {
      const to = walk[k]!;
      // A go to starts a walk: the hop to its first point. A step that goes nowhere (change x by 0) is no leg.
      const hop = w > last && k === 0;
      if (!same(at, to) || hop) out.push({ from: at, to, hop });
      at = to;
    }
  }
  return out;
}

/**
 * The default walking pace (desert3d.ts sets Pong's own from the walk clip's contract, walkPace), the hop's length and
 * height, and the most a quick replay may queue up before Pong speeds up to keep pace.
 */
export const WALK_M_PER_S = 0.5, HOP_S = 0.42, HOP_M = 0.32, MAX_LAG_S = 1.2;
const metres = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay) / CELL;
/**
 * A go to's jump (Owner 31 Oct 14:30: walk toward the oasis, never trudge through it): a short one is HOP_S long and HOP_M
 * high; a long one rises HOP_RISE of its length, up to HOP_TOP_M, and takes as long as a fall from that height would (time
 * grows with its root). The fix step's 2 m go to across the oasis rises 1.2 m: over the 0.66 m stake, and high enough that
 * Pong's screen distance to the oasis never dips mid-air and climbs back on landing (Relief 15:08 gate: 1 m dipped 10 px).
 */
export const HOP_RISE = 0.6, HOP_TOP_M = 1.2;
export function hopOf(from: Point, to: Point): { lift: number; seconds: number } {
  const lift = Math.min(HOP_TOP_M, Math.max(HOP_M, HOP_RISE * metres(from, to)));
  return { lift, seconds: HOP_S * Math.sqrt(lift / HOP_M) };
}
/**
 * GPT's walk clip contract (safari-delivery/manifest.json pong_walk): the feet stay planted when Pong moves at
 * 0.34 m/s x his scale x the clip's time scale. Returns the pace in m/s for a model scale and a time scale.
 */
export const WALK_CLIP_M_PER_S = 0.34;
export const walkPace = (scale: number, timeScale: number) => WALK_CLIP_M_PER_S * scale * timeScale;
/** The walk clip's time scale that keeps the feet planted at `pace` m/s. */
export const walkTimeScale = (scale: number, pace: number) => pace / (WALK_CLIP_M_PER_S * scale);

export interface Pose {
  /** Scratch steps (never rounded). */
  x: number; y: number;
  /** Height above the sand in metres (a hop's arc). */
  lift: number;
  /** The Scratch direction Pong faces: his way while he walks, the sprite's own direction once he stops. */
  facing: number;
  moving: boolean; hop: boolean;
  /** The leg he is on now, in seconds at his pace (0 at rest): a hop's clip is fitted to it. */
  span: number;
}

/**
 * Pong between replay frames: legs are queued as frames arrive and walked at WALK_M_PER_S (faster when the queue is longer
 * than MAX_LAG_S, so he keeps up with a quick replay). A timed leg (`seconds`) takes just that long and is never counted in
 * the lag. At rest he stands exactly on the frame's point.
 */
export function createWalker(start: Point, direction = 90, pace = WALK_M_PER_S) {
  let at: Point = start, rest = direction, rate = 1;
  // Relief 22:14 H2/H3: on the replay's last frame (hurry) a timed leg counts in the lag too, so Pong stands on the end
  // the reading gives within MAX_LAG_S, never still on the walk in from camp.
  let hurry = false;
  const queue: Segment[] = []; let into = 0;
  const timed = (leg: Segment) => !leg.hop && leg.seconds !== undefined && leg.seconds > 0;
  const kept = (leg: Segment) => timed(leg) && !hurry;
  const legSeconds = (leg: Segment) => (leg.hop ? hopOf(leg.from, leg.to).seconds : timed(leg) ? leg.seconds! : metres(leg.from, leg.to) / pace);
  const pose = (): Pose => {
    const leg = queue[0];
    if (!leg) return { x: at[0], y: at[1], lift: 0, facing: rest, moving: false, hop: false, span: 0 };
    const total = legSeconds(leg); const u = total ? Math.min(1, into / total) : 1;
    // A hop springs up before it goes across and drops before it lands (smoothstep along, sine up), so a go to past the
    // oasis arcs round it, never dips at it (Owner 31 Oct 14:30; Relief 15:08: no rise of 10 px in Pong-to-oasis distance).
    const along = leg.hop ? u * u * (3 - 2 * u) : u;
    const x = leg.from[0] + (leg.to[0] - leg.from[0]) * along, y = leg.from[1] + (leg.to[1] - leg.from[1]) * along;
    const lift = leg.hop ? Math.sin(Math.PI * u) * hopOf(leg.from, leg.to).lift : 0;
    return { x, y, lift, facing: same(leg.from, leg.to) ? rest : directionOf(leg.from, leg.to), moving: true, hop: leg.hop, span: total };
  };
  return {
    /** Places Pong (no walk): a new run, Back, or the first frame. */
    place(point: Point, facing: number) { queue.length = 0; into = 0; at = point; rest = facing; },
    /** Queues the legs to the next frame and the direction he faces there. */
    walk(legs: readonly Segment[], facing: number) { queue.push(...legs); rest = facing; },
    /** Advances by `dt` seconds; true while he still has somewhere to go. */
    step(dt: number) {
      // The lag counts the replay's own legs only: a timed leg keeps its time however much queues up behind it (unless hurry).
      const left = queue.reduce((sum, leg, i) => sum + (kept(leg) ? 0 : legSeconds(leg) - (i === 0 ? into : 0)), 0);
      rate = left > MAX_LAG_S ? left / MAX_LAG_S : 1;
      let time = dt; // real seconds; a leg's own seconds pass `rate` times faster (1 on a kept timed leg)
      while (queue.length && time > 0) {
        const leg = queue[0]!; const k = kept(leg) ? 1 : rate; const need = (legSeconds(leg) - into) / k;
        if (time >= need) { time -= need; at = queue.shift()!.to; into = 0; } else { into += time * k; time = 0; }
      }
      if (!queue.length) rate = 1;
      return queue.length > 0;
    },
    pose,
    /** Metres of walking (not hops) still queued. */
    walkLeft() {
      return queue.reduce((sum, leg, i) => {
        if (leg.hop) return sum;
        const length = metres(leg.from, leg.to), total = legSeconds(leg);
        return sum + (i === 0 ? (total ? Math.max(0, length * (1 - into / total)) : 0) : length);
      }, 0);
    },
    /**
     * How much faster than his pace Pong walks right now (1, or more while a quick replay queues legs; on a timed leg, its
     * own speed over his pace), so the walk clip keeps his feet planted.
     */
    get rate() { const leg = queue[0]; return leg && timed(leg) ? (metres(leg.from, leg.to) / leg.seconds! / pace) * (hurry ? rate : 1) : rate; },
    /** True on the replay's last frame: every queued leg, the walk in too, keeps within MAX_LAG_S. */
    get hurry() { return hurry; },
    set hurry(on: boolean) { hurry = on; },
    get pace() { return pace; },
    set pace(value: number) { if (value > 0) { const leg = queue[0]; into = leg && !leg.hop && !timed(leg) ? (into * pace) / value : into; pace = value; } },
    get busy() { return queue.length > 0; },
  };
}
export type Walker = ReturnType<typeof createWalker>;

/**
 * The oasis, from the lesson's state (sandstorm fix, Owner 31 Oct 19:17; names as Relief's gate reads them): hidden with no
 * goal; storm (a sandstorm covers the far side, the oasis is not drawn) at a goal until the end of the child's own Run or a
 * Check; then found with Pong on the goal (the storm blows off him and the oasis grows in round him; the cheer waits for a
 * pass), else wrong (Pong on bare sand in the storm). `ended`: the replay is on its last frame of the child's own Run (never
 * the step's first look, B1).
 */
export type OasisState = 'hidden' | 'storm' | 'found' | 'wrong';
export function oasisState({ goal, at, pass, notYet, ended }: { goal?: { x: number; y: number }; at: { x: number; y: number }; pass?: boolean; notYet?: boolean; ended?: boolean }): OasisState {
  if (!goal) return 'hidden';
  // The same exact test as SpriteStage (onGoal) and program.ts: never a near miss.
  const onGoal = goal.x === at.x && goal.y === at.y;
  if (!pass && !notYet && !ended) return 'storm';
  return onGoal ? 'found' : 'wrong';
}

/**
 * How a wrong stop misses the goal, as its one label reads (Owner 19:17 item 5). Pong sets off from camp, so on the one
 * axis that is off he is too far past the goal (away from camp) or short of it. When both axes are off, or the off axis
 * runs through camp (no way to be short), the label gives both gaps. Null on the goal.
 */
export type Miss = { kind: 'far' | 'short'; steps: number } | { kind: 'off'; x: number; y: number };
export function missOf(goal: Point, at: Point, from: Point = CAMP): Miss | null {
  const dx = at[0] - goal[0], dy = at[1] - goal[1];
  if (!dx && !dy) return null;
  const axis = dy ? 1 : 0, way = dx && dy ? 0 : Math.sign(goal[axis] - from[axis]);
  if (!way) return { kind: 'off', x: Math.abs(dx), y: Math.abs(dy) };
  const off = axis ? dy : dx;
  return { kind: Math.sign(off) === way ? 'far' : 'short', steps: Math.abs(off) };
}
/** Where Pong sets off (desert3d.ts' camp; the walk in from there leads every run). */
export const CAMP: Point = [-200, 0];

/**
 * What Pong is acting out, as Stage3D's root data-acting (Claude 31 Oct, Relief 15:08 gate: the party paper waits for the
 * walk and the result drawer for the cheer): 'walk' while he walks or hops a run (the walk in from camp too), 'cheer' for
 * CHEER_S on the found oasis, else none. `fresh*`: the scene has not drawn this run frame or verdict yet, so the first commit
 * already says what is coming (the drawer never flashes in). Still poses (reduced motion, calm, Lite) and a stalled scene
 * act nothing, so nothing waits on them.
 */
export type Acting = 'walk' | 'cheer' | undefined;
export function stageActing(o: { still: boolean; stalled?: boolean; run: boolean; found: boolean; freshWalks: boolean; freshPass: boolean; settled: boolean; cheering: boolean }): Acting {
  if (o.still || o.stalled) return undefined;
  if (o.run && (o.freshWalks || !o.settled)) return 'walk';
  if (o.found && (o.freshPass || o.cheering)) return 'cheer';
  return undefined;
}

/**
 * Likely wrong stops in L1's code steps (the starter's own end and the common slips), so the drawn oasis never reaches
 * one. fix: go to 100 then change x by -30 stops at 70 (the starter), or never changes at 100. write: the starter's 10,
 * only x done (30, 0), x too short (10, 40) and x and y swapped (40, 30).
 */
export const WRONG_ENDS: Partial<Record<string, readonly Point[]>> = {
  fix: [[70, 0], [100, 0]],
  write: [[10, 0], [30, 0], [10, 40], [40, 30]],
};
/**
 * The oasis' radius (its grass, the pond and the palm trunks all inside it) when no wrong stop is nearer: 9 Scratch steps
 * (Owner 30 Oct, Relief 20:59: a stop 20 off stands on dry sand), under the 20:31 rule's 0.2 m.
 */
export const OASIS_FALLBACK_M = 9 / CELL;
/** The pond's share of the oasis radius (5 of the 9 steps, the mock's water inside its grass). */
export const POND_SHARE = 5 / 9;
/**
 * How far Pong's body reaches from his middle towards the goal, in metres: `toward` straight at it (on the sand), `across`
 * along x and `deep` along y, each on the goal's side of him. His model is not round (cc0f3437's Pong has a tail on the
 * sand behind him), so it depends on where he faces.
 */
export interface Reach { toward: number; across: number; deep: number }
/** His footprint box in his own frame (m; +z is where he faces, as the models are built), as min and max x and z. */
export interface Footprint { minX: number; maxX: number; minZ: number; maxZ: number }
/** The Reach of a body with `box` standing at `at`, facing the Scratch `direction`, towards `goal`. */
export function reachOf(box: Footprint, direction: number, goal: Point, at: Point): Reach {
  const a = headingY(direction), c = Math.cos(a), s = Math.sin(a);
  const gx = (goal[0] - at[0]) / CELL, gy = (goal[1] - at[1]) / CELL, length = Math.hypot(gx, gy) || 1;
  let toward = 0, across = 0, deep = 0;
  for (const x of [box.minX, box.maxX]) for (const z of [box.minZ, box.maxZ]) {
    // Turned about Y (three's rotation), then back to Scratch axes (three -Z is Scratch +y).
    const dx = x * c + z * s, dy = -(-x * s + z * c);
    toward = Math.max(toward, (dx * gx + dy * gy) / length);
    across = Math.max(across, gx ? dx * Math.sign(gx) : Math.abs(dx));
    deep = Math.max(deep, gy ? dy * Math.sign(gy) : Math.abs(dy));
  }
  return { toward, across, deep };
}
/** The space kept between the grass and Pong on the sand, and on screen (where the boxes are only approximate). */
const SAND_GAP_M = 0.03, SCREEN_GAP_M = 0.05;
/** How much a sideways gap shrinks on screen per metre of depth between them (the tilted view's perspective, measured). */
const SIDEWAYS_PER_DEEP = 0.1;
/**
 * The drawn oasis' radius in metres: under half the smallest gap between the goal and any wrong stop (the 20:31 clarity
 * rule), and never over the fallback. `at` is where Pong stopped, when that is not the goal; `clear` is how far his body
 * reaches (one number when he is round, else his Reach), so the grass also stops short of him on the sand (never under
 * OASIS_MIN_M). On screen he must not cover it either (the gate compares the two screen boxes): `behind` is how far past
 * him his head shows on the sand in the tilted view (m), which counts when the goal is further up the map than he is, and
 * a sideways gap shrinks a little with the depth between them. The screen rule only shrinks the oasis when that clears
 * him at OASIS_MIN_M or more; when nothing can (the goal right behind his head), the oasis keeps its size on the sand.
 */
export const OASIS_MIN_M = 0.05;
export function oasisRadius(goal: Point, wrong: readonly Point[] = [], at?: Point, clear: number | Reach = 0, behind = 0): number {
  const gaps = [...wrong, ...(at ? [at] : [])].map(point => metres(goal, point)).filter(gap => gap > 0);
  const smallest = gaps.length ? Math.min(...gaps) : Infinity;
  const stop = at ? metres(goal, at) : 0;
  const reach = typeof clear === 'number' ? { toward: clear, across: clear, deep: clear } : clear;
  let beside = Infinity;
  if (at && stop > 0 && reach.toward > 0) {
    const sand = Math.max(OASIS_MIN_M, stop - reach.toward - SAND_GAP_M);
    const across = Math.abs(goal[0] - at[0]) / CELL, deep = Math.abs(goal[1] - at[1]) / CELL;
    const sideways = across - reach.across - SCREEN_GAP_M - SIDEWAYS_PER_DEEP * deep;
    const depth = deep - reach.deep - SCREEN_GAP_M - (goal[1] > at[1] ? behind : 0);
    const screen = Math.max(sideways, depth);
    beside = screen >= OASIS_MIN_M ? Math.min(sand, screen) : sand;
  }
  return Math.min(OASIS_FALLBACK_M, 0.45 * smallest, beside);
}

/**
 * Which side of the goal Pong is on (the mock's rule): the palms stand behind the pond on the other side and lean away
 * from him, and the pennant points away from him. -1 when he is left of the goal, else 1.
 */
export const pongSide = (goalX: number, atX: number) => (atX < goalX ? -1 : 1);
/** The palms at an oasis of radius 0.18 m (desert3d.html, scaled to metres): side-ways and back (-z) from the goal, height. */
export const PALMS: readonly [side: number, back: number, height: number][] = [[0.1, 0.117, 0.8], [0.017, 0.159, 0.64], [0.151, 0.042, 0.5]];

/**
 * The sand ruler (Owner 19:17 item 2), in Scratch steps: a line along Pong's track from camp to past the farthest likely
 * stop (and past the run's own end, inside the play area), a tick every RULER_TICK steps, and numbers at camp, 0, the goal
 * and the farthest likely stop. A goal off the x axis adds the matching y marks only: a short ruler east of the stops (far
 * enough that the found oasis never reaches it) from y 0 to past the goal, with numbers at 0 and the goal's y.
 */
export const RULER_TICK = 10;
export interface RulerLine { from: number; to: number; numbers: number[] }
export interface Ruler { x: RulerLine; y?: RulerLine & { at: number } }
const tickUp = (value: number) => Math.ceil(value / RULER_TICK) * RULER_TICK;
const marks = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
export function rulerOf(goal: Point, wrong: readonly Point[] = [], end?: Point): Ruler {
  const stops = [goal, ...wrong];
  const farthest = Math.max(...stops.map(([x]) => x));
  const to = Math.min(HALF_W - RULER_TICK, tickUp(Math.max(farthest, end?.[0] ?? farthest) + 2 * RULER_TICK));
  const x: RulerLine = { from: CAMP[0], to, numbers: marks([CAMP[0], 0, goal[0], farthest]) };
  if (!goal[1]) return { x };
  const top = Math.max(...stops.map(([, y]) => y), 0);
  return { x, y: { at: Math.min(HALF_W - 4 * RULER_TICK, tickUp(farthest + 8 * RULER_TICK)), from: 0, to: Math.min(HALF_H - RULER_TICK, tickUp(top + 2 * RULER_TICK)), numbers: marks([0, goal[1]]) } };
}
/**
 * The sandstorm's cover (Owner 19:17 item 1), in Scratch steps: x 0 (or a little before the nearest stop) to past the
 * farthest stop and the run's end, and a band of y round the track and the stops, so the goal and every wrong stop are
 * under it.
 */
export function stormOf(goal: Point, wrong: readonly Point[] = [], end?: Point) {
  const stops = [goal, ...wrong, ...(end ? [end] : [])];
  const xs = stops.map(([x]) => x), ys = stops.map(([, y]) => y);
  return {
    minX: Math.min(0, Math.min(...xs) - 3 * RULER_TICK), maxX: Math.min(HALF_W, Math.max(...xs) + 4 * RULER_TICK),
    minY: Math.max(-HALF_H, Math.min(0, ...ys) - 6 * RULER_TICK), maxY: Math.min(HALF_H, Math.max(0, ...ys) + 6 * RULER_TICK),
  };
}

/** A number for a label (display only: float noise such as 19.999999999 reads 20; positions themselves stay exact). */
export const shown = (value: number) => String(Number(value.toFixed(6)));

/** The words on the 3D stage (plain and warm, EN and TH; block words such as x and y stay as the blocks show them). */
export const DESERT_COPY = {
  en: {
    camp: 'Camp', pong: 'Pong', view: 'View', play: '3D', bird: "Bird's-eye",
    clue: (place: string) => `The oasis is at ${place}`,
    found: 'Water! Well done!', tooFar: 'Too far, Pong!', short: 'Not far enough, Pong!', wrongSpot: 'Not here, Pong!',
    far: (steps: string) => `${steps} ${steps === '1' ? 'step' : 'steps'} too far`,
    shortBy: (steps: string) => `${steps} ${steps === '1' ? 'step' : 'steps'} short`,
    off: (x: string, y: string) => `x ${x}, y ${y} off`,
  },
  th: {
    camp: 'แคมป์', pong: 'ป๋อง', view: 'มุมมอง', play: '3D', bird: 'มุมบน',
    clue: (place: string) => `โอเอซิสอยู่ที่ ${place}`,
    found: 'เจอแล้ว เก่งมาก!', tooFar: 'เลยไปแล้ว ป๋อง!', short: 'ยังไม่ถึง ป๋อง!', wrongSpot: 'ไม่ใช่ตรงนี้ ป๋อง!',
    far: (steps: string) => `เลยไป ${steps} ก้าว`,
    shortBy: (steps: string) => `ยังไม่ถึง อีก ${steps} ก้าว`,
    off: (x: string, y: string) => `ห่าง x ${x}, y ${y}`,
  },
} satisfies Record<Locale, unknown>;

/** Where the goal is, as Nana's clue reads it: "x: 50" when y is 0, else "x: 40, y: 30". */
export const placeLabel = (x: number, y: number) => (y === 0 ? `x: ${shown(x)}` : `x: ${shown(x)}, y: ${shown(y)}`);
/** Pong's coordinate chip (the mock's top-left chip): his live x and y, as the blocks report them; small: without his name. */
export const pongChip = (x: number, y: number, locale: Locale, small = false) => `${small ? '' : `${DESERT_COPY[locale].pong}  `}x: ${shown(x)}  y: ${shown(y)}`;
/** The one label under a wrong stop: "20 steps too far", "20 steps short" or "x 20, y 40 off" ('' on the goal). */
export function missLabel(goal: Point, at: Point, locale: Locale): string {
  const miss = missOf(goal, at), t = DESERT_COPY[locale];
  if (!miss) return '';
  if (miss.kind === 'off') return t.off(shown(miss.x), shown(miss.y));
  return (miss.kind === 'far' ? t.far : t.shortBy)(shown(miss.steps));
}

/**
 * Nana's line at camp: the clue in the storm, found, or which way a wrong stop is off (no number: the label under Pong
 * says how far). On the goal after a Check that did not pass (another line of the program is off), she says nothing.
 */
export function nanaLine(state: OasisState, goal: Point | undefined, at: Point, locale: Locale, notYet = false): string {
  const t = DESERT_COPY[locale];
  if (!goal || state === 'hidden') return '';
  if (state === 'storm') return t.clue(placeLabel(goal[0], goal[1]));
  if (state === 'found') return notYet ? '' : t.found;
  const miss = missOf(goal, at);
  return miss?.kind === 'far' ? t.tooFar : miss?.kind === 'short' ? t.short : t.wrongSpot;
}

/**
 * Whether the 3D desert may mount (plan 7a fallbacks): ?scratch=2d, reduced motion, calm or Lite (still()), a page that
 * already measured Lite, low-power mode, or no WebGL2 keep today's 2D stage, and then three.js is never fetched.
 */
export function want3d(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (new URLSearchParams(window.location?.search ?? '').get('scratch') === '2d') return false;
  if (still() || document.documentElement.hasAttribute('data-lite') || liteCeiling()) return false;
  if (lowPower()) return false;
  return probe3d();
}
/** Low-power mode as the browser reports it: a data saver (Save-Data) or a page marked low-power. */
function lowPower(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !!nav.connection?.saveData || document.documentElement.hasAttribute('data-low-power');
}
