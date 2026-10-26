import type { Part, PartId, SceneState } from '../types';
import { crossingReach, HOME_X, runnerX, type Verdict } from './effects';

// Graphics Lite's world (the Owner, 24 Oct 11:36: "make a 2d art with animation replicate 3d version"): the 3D bridge
// scene drawn flat in SVG from the same home camera, the same boxes and the same palette (components/World.tsx). Pure
// maths only, so the drawing is tested without a browser: no three.js, no canvas and no frame loop.

export type Vec = readonly [number, number, number];
/** An axis-aligned box as World.tsx builds it: its centre, its size and its colour. */
export type Box = { min: Vec; max: Vec; color: string };
export type Face = { points: string; fill: string };

/** World.tsx's home camera: (19, 20, 26) looking at the origin with a 37° view. 100 screen units is one focal length. */
const EYE: Vec = [19, 20, 26];
const FOCAL = 100 / Math.tan((37 / 2) * Math.PI / 180);
const unit = (v: Vec): Vec => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const FORWARD = unit([-EYE[0], -EYE[1], -EYE[2]]);
const RIGHT = unit(cross(FORWARD, [0, 1, 0]));
const UP = cross(RIGHT, FORWARD);

/** A world point on the page: its x and y (y grows down) and its depth from the camera. */
export function project(p: Vec): [number, number, number] {
  const d: Vec = [p[0] - EYE[0], p[1] - EYE[1], p[2] - EYE[2]];
  const depth = dot(d, FORWARD);
  return [dot(d, RIGHT) / depth * FOCAL, -dot(d, UP) / depth * FOCAL, depth];
}
/** How many screen units one world unit is at a point: the builder's size as it walks nearer or further. */
export const scaleAt = (p: Vec) => FOCAL / project(p)[2];
const round = (n: number) => Math.round(n * 100) / 100;
const pointList = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${round(x)},${round(y)}`).join(' ');

/** World.tsx's cube(width, height, depth, colour, x, y, z), with an optional floor: a piece sunk into the grass is drawn from the grass up. */
export const cube = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, floor = -Infinity): Box =>
  ({ min: [x - w / 2, Math.max(y - h / 2, floor), z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2], color });

/** A colour shaded toward black, for the sides the light reaches less. */
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}
/** The face light: the top in full sun, the front and the right side a little darker, the rest darker still. */
const LIGHT = { top: 1, front: .86, right: .74, other: .62 };

/** The faces of a box the camera sees (a face is seen when the camera is on its outer side), each in its own light. */
export function boxFaces(box: Box, color = box.color): Face[] {
  const [x0, y0, z0] = box.min, [x1, y1, z1] = box.max;
  const faces: [boolean, Vec[], number][] = [
    [EYE[1] > y1, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], LIGHT.top],
    [EYE[1] < y0, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], LIGHT.other],
    [EYE[2] > z1, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], LIGHT.front],
    [EYE[2] < z0, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], LIGHT.other],
    [EYE[0] > x1, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], LIGHT.right],
    [EYE[0] < x0, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], LIGHT.other],
  ];
  return faces.filter(([seen]) => seen).map(([, corners, k]) => ({ points: pointList(corners.map(c => project(c).slice(0, 2) as [number, number])), fill: shade(color, k) }));
}
const corners = (box: Box): Vec[] => {
  const [x0, y0, z0] = box.min, [x1, y1, z1] = box.max;
  return [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
};
/** The box's outline on the page (its convex hull): the ring, the rim's reach and the area a click selects. */
export function outline(box: Box): string {
  const points = corners(box).map(c => project(c).slice(0, 2) as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const half = (list: [number, number][]) => { const out: [number, number][] = []; for (const p of list) { while (out.length >= 2 && turn(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop(); out.push(p); } out.pop(); return out; };
  return pointList([...half(points), ...half([...points].reverse())]);
}
/** Painter's order: how far a box's centre is from the camera (the furthest is drawn first). */
export const distance = (box: Box) => Math.hypot(...box.min.map((v, i) => (v + box.max[i]!) / 2 - EYE[i]!));
const centre = (box: Box): Vec => box.min.map((v, i) => (v + box.max[i]!) / 2) as unknown as Vec;

/** The grass top the islands share, and the builder's height and where the builder stands (World.tsx). */
export const GRASS = .175, ISLAND_TOP = .18, BUILDER_HEIGHT = 2.95;
/** The lesson's three parts, as World.tsx places them. */
export const PART_BOXES: Record<PartId, Box> = {
  Platform: cube(5.1, .65, 3.25, '#87aa76', -2.7, -.15, 0),
  Platform2: cube(5.1, .65, 3.25, '#87aa76', 2.7, -.15, 0),
  Gate: cube(.5, 3.2, 4.6, '#5e2036', 6.8, 1.15, 0, GRASS),
};
export const PART_IDS = Object.keys(PART_BOXES) as PartId[];
/** The pink selection ring (World.tsx's 5.35 × .86 × 3.5 box, scaled .14, 4, 1.4 for the Gate). */
export function ringBox(id: PartId): Box {
  const [cx, cy, cz] = centre(PART_BOXES[id]);
  const [w, h, d] = id === 'Gate' ? [5.35 * .14, .86 * 4, 3.5 * 1.4] : [5.35, .86, 3.5];
  return cube(w, h, d, '#d14673', cx, cy, cz);
}
/** The rim sits just outside the part (World.tsx adds .1 to its size). */
export const rimBox = (id: PartId): Box => { const { min, max } = PART_BOXES[id]; return { min: min.map(v => v - .05) as unknown as Vec, max: max.map(v => v + .05) as unknown as Vec, color: '#3b2a1c' }; };

/** A part as the run left it: Color fills it, Transparency sets how much shows, CanCollide picks the rim (never opacity). */
export function partLook(part: Part) {
  const color = /^#[0-9a-f]{6}$/i.test(part.Color) ? part.Color : '#87aa76';
  return { color, opacity: round(Math.min(1, Math.max(0, 1 - part.Transparency))), rim: part.CanCollide ? 'solid' as const : 'ghost' as const };
}

const island = (x: number): Box[] => [
  cube(5.3, 1.2, 5.7, '#665746', x + .3, -3.2, .2),
  cube(6.5, 2.7, 7, '#887b67', x, -1.8, 0),
  cube(6.6, .65, 7.1, '#87aa76', x, -.15, 0),
  ...[[-2, 2], [2, -2.1], [1.7, 2.6]].map(([dx, dz]) => cube(.5, .25, .7, '#bed391', x + dx!, .25, dz!, GRASS)),
];
/** The clouds: drawn, but left out of the fit, as the 3D's home view crops them too. */
export const CLOUDS: Box[] = [0, 1, 2, 3, 4].map(i => cube(2 + i % 2, .5, 1, '#f6fbff', -15 + i * 7, 7 + i % 2, -10 - i % 3 * 2));
/** Everything else that never changes: the two islands and the far island's tree and flag. */
export const SCENERY: Box[] = [
  ...island(-9), ...island(9),
  cube(.55, 2.3, .55, '#6d4b56', 10.4, 1.2, -2.2, GRASS), cube(2.1, 2.1, 2.1, '#548569', 10.4, 3, -2.2), cube(1.5, 1, 1.5, '#8db583', 10.4, 4.2, -2.2),
  cube(.13, 4, .13, '#e7d3d9', 10.1, 2, .2, GRASS), cube(1.4, .9, .09, '#d14673', 10.78, 3.45, .2),
];
/** The world upgrades a learner has earned (lib/world.ts), drawn as World.tsx's boxes; flowers are small squares here. */
export function upgradeBoxes(ids: readonly string[]): Box[] {
  const out: Box[] = [];
  if (ids.includes('garden')) {
    out.push(cube(7, 1.5, 3.8, '#75634c', 0, -1.2, -8), cube(9, .65, 5, '#87aa76', 0, -.15, -8), cube(2.8, .65, 5.2, '#bbad88', 0, -.15, -4.3));
    for (let i = 0; i < 8; i++) { const x = (i % 4 - 1.5) * 1.6, z = -7 - Math.floor(i / 4) * 1.8; out.push(cube(.12, .6, .12, '#75634c', x, .45, z, GRASS), cube(.5, .5, .5, i % 2 ? '#fec8d2' : '#d14673', x, .9, z)); }
  }
  if (ids.includes('pond')) {
    out.push(cube(2.2, .15, 2, '#657e76', -10.4, .25, -1.5), cube(1.9, .08, 1.7, '#61b8cb', -10.4, .35, -1.5));
    for (let i = 0; i < 4; i++) out.push(cube(.17, .05, .17, '#fec8d2', -11 + i * .4, .42, -1.5 + (i % 2) * .4));
  }
  if (ids.includes('lookout')) {
    for (const dx of [-.55, .55]) for (const dz of [-.55, .55]) out.push(cube(.2, 4, .2, '#75634c', 10.5 + dx, 2, -2 + dz, GRASS));
    out.push(cube(1.8, .3, 1.8, '#87aa76', 10.5, 3.8, -2), cube(.8, .8, .8, '#fec8d2', 10.5, 5, -2));
  }
  return out;
}

/** The ground far below the islands: its top face only, kept in front of the camera. */
export const GROUND = pointList(([[-40, -40], [40, -40], [40, 18], [-40, 18]] as const).map(([x, z]) => project([x, -4.65, z]).slice(0, 2) as [number, number]));

/** Where the builder stands: a runner's own x, else the crossing a pass earned, else home (World.tsx's place()). */
export function builderX(scene: SceneState, verdict: Verdict | null, metrics?: Record<string, number>) {
  return runnerX(metrics) ?? crossingReach(scene, verdict) ?? HOME_X;
}
/** A runner whose health reached 0 lies flat, as in the 3D. */
export const builderDown = (metrics?: Record<string, number>) => (metrics?.health ?? 100) <= 0;
/** The builder's feet on the page and its size there. */
export function builderAt(x: number): { x: number; y: number; scale: number; depth: number } {
  const [sx, sy] = project([x, ISLAND_TOP, 0]);
  return { x: round(sx), y: round(sy), scale: round(scaleAt([x, ISLAND_TOP, 0]) * 1000) / 1000, depth: Math.hypot(x - EYE[0], ISLAND_TOP + BUILDER_HEIGHT / 2 - EYE[1], -EYE[2]) };
}
/** The walk's length, at the 3D's pace (about 6 world units a second, home to the far island in 3 s). */
export const walkSeconds = (from: number, to: number) => round(Math.abs(to - from) / 6);

/** The page box that holds every piece that can be drawn, with a margin, so the drawing never moves when an upgrade lands. */
export const VIEW_BOX = (() => {
  const boxes = [...SCENERY, ...Object.values(PART_BOXES), ...upgradeBoxes(['garden', 'pond', 'lookout']), cube(1.4, BUILDER_HEIGHT + .6, .8, '', HOME_X, 1.8, 0), cube(1.4, BUILDER_HEIGHT + .6, .8, '', 9, 1.8, 0)];
  const points = boxes.flatMap(corners).map(project);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), pad = 4;
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
  return `${round(x0)} ${round(y0)} ${round(x1 - x0)} ${round(y1 - y0)}`;
})();
