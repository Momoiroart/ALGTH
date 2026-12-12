// S1 Harbor Lobby, Full mode (Owner-approved Harbor round 2, #7055/#7064): where each course island, the dock and the
// boat stand on the 3D sea. Pure and three-free, so the DOM lobby and the WebGL scene read one layout: the slot
// percentages the picture version used (HarborLobby SLOTS/DOCK) map straight onto a fixed sea plane, x right, z toward
// the viewer (screen up is -z under the tilted camera).

import { hallFor } from './hkicoHall';

export type HarborCourse = { id: string; slug: string;
  /** Owner #10624 (HSR-style hierarchy): every lesson of the course is locked, so its island stands faded. */
  locked?: boolean };
export type HarborModel = 'knight' | 'hkico-hall' | 'oasis' | 'garden' | 'train' | 'mars';

/** Owner #10624: the /learn harbour shows only these courses, in this order (the course selector keeps every course). */
export const LOBBY_COURSES = ['coding-knight', 'mars', 'hkico-papers'] as const;
/** Their places on the lobby sea (slot percent): Coding Knight upper left, Mars to the right, HKICO below, each route
 *  from the dock (bottom left) clear of the other islands. */
export const LOBBY_SLOTS: Readonly<Record<string, readonly [number, number]>> = {
  'coding-knight': [27, 32], mars: [76, 38], 'hkico-papers': [52, 76],
};
const lobbySlots = (slugs: readonly string[] | undefined) =>
  slugs?.length && slugs.every(slug => LOBBY_SLOTS[slug]) ? slugs.map(slug => LOBBY_SLOTS[slug]!) : undefined;
export type HarborSpot = { id: string; slug: string; model: HarborModel; x: number; z: number; slot: readonly [number, number] };
export type HarborLayout = { islands: HarborSpot[]; dock: { x: number; z: number }; boat: { x: number; z: number };
  /** The dock's slot and the sea's depth this layout uses (a stacked phone sea with many courses is deeper). */
  dockSlot: readonly [number, number]; depth: number };

/** Where each island sits on the sea, in percent of the chart (Harbor round 2 layout for the first four). */
export const HARBOR_SLOTS: readonly (readonly [number, number])[] = [[22, 28], [57, 24], [45, 70], [80, 67], [86, 28], [68, 46], [31, 52], [92, 88],
  // More courses than the approved four-to-eight: open water left between the first eight, clear of the dock.
  [8, 50], [62, 88], [38, 12], [96, 52]];
/** The harbour dock, bottom left, where every route starts. */
export const HARBOR_DOCK: readonly [number, number] = [13, 80];
/** The sea plane the slots span, in world units (about the stage's own shape under a 55° tilt). */
export const HARBOR_SEA = { width: 28, depth: 18 } as const;
/** Half an island's footprint on the sea: every island model is fitted to twice this. */
export const HARBOR_ISLAND_RADIUS = 2.1;
/** Where the boat lies moored, in slot percent from the dock: out in open water, toward the islands. */
const MOORING = [13, -8] as const;

/** The island a course stands on: the knight's lantern tower, the Imperial Hall or other HKICO stops, Luau's train, the garden for the rest. */
export function harborModel(slug: string): HarborModel {
  const key = slug.toLowerCase();
  if (key === 'coding-knight') return 'knight';
  if (key === 'mars') return 'mars';
  if (hallFor(key)) return 'hkico-hall';
  if (/^hkico-/.test(key)) return 'oasis';
  if (key === 'luau' || key.startsWith('luau')) return 'train';
  return 'garden';
}

const seaPoint = (depth: number) => ([x, y]: readonly [number, number]) => ({ x: (x / 100 - 0.5) * HARBOR_SEA.width, z: (y / 100 - 0.5) * depth });

/** Rows of the stacked (phone) zig-zag: 0 when the approved slots are used (four courses or fewer, or a wide screen). */
export function harborRows(count: number, tall: boolean) { return tall && count > 4 ? Math.ceil(count / 2) : 0; }
/** The dock: the approved bottom-left place, or on a stacked zig-zag sea under the column the last island leaves free. */
export function harborDockSlot(count: number, tall: boolean): readonly [number, number] {
  if (!harborRows(count, tall)) return HARBOR_DOCK;
  return [(count - 1) % 2 ? 28 : 72, 97] as const;
}
/**
 * Island slots. Wide, or four courses or fewer: the approved Harbor round 2 slots. Stacked with more (the demo learner
 * has 9): two columns zig-zag down a taller sea so each name has room on a 350 px phone and taps land on their island.
 */
export function harborSlots(count: number, tall = false, slugs?: readonly string[]): (readonly [number, number])[] {
  const rows = harborRows(count, tall);
  const lobby = rows ? undefined : lobbySlots(slugs);
  if (lobby) return lobby;
  if (!rows) return Array.from({ length: count }, (_, index) => HARBOR_SLOTS[index % HARBOR_SLOTS.length]!);
  const band = 82 / count;
  return Array.from({ length: count }, (_, index) => [index % 2 ? 72 : 28, +(6 + band * (index + 0.5)).toFixed(2)] as const);
}

export function harborLayout(courses: readonly HarborCourse[], { tall = false, lobby = false }: { tall?: boolean; lobby?: boolean } = {}): HarborLayout {
  const rows = harborRows(courses.length, tall);
  // A row band of the zig-zag is about half the approved sea deep (the phone sea grows 172 px a row band), so islands keep their size on the taller sea.
  const depth = rows ? HARBOR_SEA.depth * Math.max(1, rows / 1.8) : HARBOR_SEA.depth;
  const at = seaPoint(depth), dockSlot = harborDockSlot(courses.length, tall);
  const islands = harborSlots(courses.length, tall, lobby ? courses.map(course => course.slug) : undefined).map((slot, index) => {
    const course = courses[index]!;
    return { id: course.id, slug: course.slug, model: harborModel(course.slug), ...at(slot), slot };
  });
  return { islands, dock: at(dockSlot), boat: at([dockSlot[0] + MOORING[0], dockSlot[1] + MOORING[1]]), dockSlot, depth };
}

/** The voyage from the dock to an island: the same gentle quadratic curve the picture version drew (HarborLobby route()),
 * `steps + 1` points from the dock's middle to the island's middle. Empty for an island not on the sea. */
export function routePoints(layout: HarborLayout, id: string, steps = 32, approach?: { x: number; z: number }): { x: number; z: number }[] {
  const spot = layout.islands.find(island => island.id === id);
  if (!spot) return [];
  const [dx, dy] = layout.dockSlot, [x, y] = spot.slot, at = seaPoint(layout.depth);
  const bend = at([(dx + x) / 2 - 6, Math.min(dy, y) + Math.abs(dy - y) * 0.2]);
  const arrival = approach ?? spot;
  const count = Math.max(1, Math.floor(steps));
  return Array.from({ length: count + 1 }, (_, index) => {
    const t = index / count;
    if (index === 0) return layout.dock;
    if (index === count) return { x: arrival.x, z: arrival.z };
    const startWeight = (1 - t) ** 2, bendWeight = 2 * (1 - t) * t, arrivalWeight = t ** 2;
    return {
      x: startWeight * layout.dock.x + bendWeight * bend.x + arrivalWeight * arrival.x,
      z: startWeight * layout.dock.z + bendWeight * bend.z + arrivalWeight * arrival.z,
    };
  });
}
