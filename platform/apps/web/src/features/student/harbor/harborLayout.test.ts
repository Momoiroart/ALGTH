import { describe, expect, it } from 'vitest';
import { HARBOR_DOCK, HARBOR_ISLAND_RADIUS, HARBOR_SEA, HARBOR_SLOTS, harborLayout, harborModel, harborDockSlot, harborRows, harborSlots, routePoints, type HarborCourse } from './harborLayout';

// The Owner-approved Harbor picture (round 2, #7055/#7064): HKICO upper-left, Coding Knight upper-middle, POSN lower-middle,
// Luau on the right and the dock bottom-left. Screen up is -z on the sea plane (the camera looks down from +z).
const approved: HarborCourse[] = [
  { id: 'c-hkico', slug: 'hkico-python' }, { id: 'c-ck', slug: 'coding-knight' },
  { id: 'c-posn', slug: 'posn-python' }, { id: 'c-luau', slug: 'luau' },
];
const inside = (point: { x: number; z: number }, margin: number) =>
  Math.abs(point.x) + margin <= HARBOR_SEA.width / 2 && Math.abs(point.z) + margin <= HARBOR_SEA.depth / 2;

describe('harborModel', () => {
  it.each([
    ['coding-knight', 'knight'], ['hkico-python', 'oasis'], ['hkico-blockly', 'oasis'], ['hkico-scratch', 'oasis'],
    ['luau', 'train'], ['luau-lab', 'train'], ['posn-python', 'garden'], ['posn', 'garden'], ['fastx', 'garden'],
    ['python-basics', 'garden'], ['robotics', 'garden'], ['', 'garden'],
  ] as const)('%s → %s', (slug, model) => { expect(harborModel(slug)).toBe(model); });
});

describe('harborLayout', () => {
  it('keeps the lobby slots and the dock as the picture version had them', () => {
    expect(HARBOR_SLOTS.slice(0, 8)).toEqual([[22, 28], [57, 24], [45, 70], [80, 67], [86, 28], [68, 46], [31, 52], [92, 88]]);
    // The demo learner has 9 courses: up to 12 each get their own place, never stacked on island 1.
    const twelve = harborLayout(Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, slug: 'posn' })));
    expect(new Set(twelve.islands.map(spot => spot.slot.join(','))).size).toBe(12);
    expect(HARBOR_DOCK).toEqual([13, 80]);
  });

  it('places the four approved courses where the approved picture has them', () => {
    const layout = harborLayout(approved);
    const [hkico, ck, posn, luau] = layout.islands;
    expect(layout.islands.map(spot => [spot.id, spot.model])).toEqual([['c-hkico', 'oasis'], ['c-ck', 'knight'], ['c-posn', 'garden'], ['c-luau', 'train']]);
    // HKICO upper-left
    expect(hkico!.x).toBeLessThan(0); expect(hkico!.z).toBeLessThan(0);
    // Coding Knight upper-middle: above the middle, nearer the middle than HKICO and Luau
    expect(ck!.z).toBeLessThan(0); expect(Math.abs(ck!.x)).toBeLessThan(HARBOR_SEA.width * 0.15);
    // POSN lower-middle
    expect(posn!.z).toBeGreaterThan(0); expect(Math.abs(posn!.x)).toBeLessThan(HARBOR_SEA.width * 0.15);
    // Luau right
    expect(luau!.x).toBeGreaterThan(HARBOR_SEA.width * 0.2);
    // Dock bottom-left, left of and below every island
    expect(layout.dock.x).toBeLessThan(Math.min(...layout.islands.map(spot => spot.x)));
    expect(layout.dock.z).toBeGreaterThan(0);
    expect(layout.islands.map(spot => spot.slot)).toEqual(HARBOR_SLOTS.slice(0, 4));
  });

  it('maps slot percentages straight onto the sea plane (DOM buttons and 3D share one source)', () => {
    const layout = harborLayout(approved);
    for (const spot of layout.islands) {
      expect(spot.x).toBeCloseTo((spot.slot[0] / 100 - 0.5) * HARBOR_SEA.width, 6);
      expect(spot.z).toBeCloseTo((spot.slot[1] / 100 - 0.5) * HARBOR_SEA.depth, 6);
    }
  });

  it.each([1, 4, 8])('keeps %i course(s), the dock and the boat inside the frame', count => {
    const courses = Array.from({ length: count }, (_, index) => ({ id: `c${index}`, slug: `course-${index}` }));
    const layout = harborLayout(courses);
    expect(layout.islands).toHaveLength(count);
    for (const spot of layout.islands) expect(inside(spot, HARBOR_ISLAND_RADIUS)).toBe(true);
    expect(inside(layout.dock, HARBOR_ISLAND_RADIUS)).toBe(true);
    expect(inside(layout.boat, 0.5)).toBe(true);
    expect(new Set(layout.islands.map(spot => `${spot.x},${spot.z}`)).size).toBe(count);
  });

  it('moors the boat in open sea next to the dock', () => {
    const layout = harborLayout(approved);
    const fromDock = Math.hypot(layout.boat.x - layout.dock.x, layout.boat.z - layout.dock.z);
    expect(fromDock).toBeGreaterThan(HARBOR_ISLAND_RADIUS * 0.8);
    expect(fromDock).toBeLessThan(HARBOR_ISLAND_RADIUS * 2.5);
    for (const spot of layout.islands) expect(Math.hypot(layout.boat.x - spot.x, layout.boat.z - spot.z)).toBeGreaterThan(HARBOR_ISLAND_RADIUS);
  });

  it('returns an empty sea for no courses', () => {
    expect(harborLayout([]).islands).toEqual([]);
  });
});

describe('routePoints', () => {
  it('runs a gentle curve from the dock to the chosen island', () => {
    const layout = harborLayout(approved);
    const points = routePoints(layout, 'c-ck');
    expect(points).toHaveLength(33);
    expect(points[0]!.x).toBeCloseTo(layout.dock.x, 6); expect(points[0]!.z).toBeCloseTo(layout.dock.z, 6);
    const ck = layout.islands[1]!;
    expect(points.at(-1)!.x).toBeCloseTo(ck.x, 6); expect(points.at(-1)!.z).toBeCloseTo(ck.z, 6);
    // A curve, not a straight line: the middle sits off the straight chord.
    const mid = points[16]!, chord = { x: (layout.dock.x + ck.x) / 2, z: (layout.dock.z + ck.z) / 2 };
    expect(Math.hypot(mid.x - chord.x, mid.z - chord.z)).toBeGreaterThan(0.5);
    for (const point of points) expect(inside(point, 0)).toBe(true);
  });

  it('honours the step count and returns nothing for an unknown island', () => {
    const layout = harborLayout(approved);
    expect(routePoints(layout, 'c-luau', 8)).toHaveLength(9);
    expect(routePoints(layout, 'missing')).toEqual([]);
  });
});

describe('stacked (phone) harbour with more than four courses', () => {
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, slug: i === 4 ? 'coding-knight' : 'posn' }));
  it('keeps the approved slots for four courses or a wide screen', () => {
    expect(harborSlots(4, true)).toEqual(HARBOR_SLOTS.slice(0, 4));
    expect(harborSlots(9, false)).toEqual(HARBOR_SLOTS.slice(0, 9));
  });
  it('zig-zags two columns down a taller sea, every island on its own row band and inside the labels’ room', () => {
    const slots = harborSlots(9, true);
    expect(slots).toHaveLength(9);
    for (const [x] of slots) { expect(x).toBeGreaterThanOrEqual(24); expect(x).toBeLessThanOrEqual(76); }
    const ys = slots.map(([, y]) => y);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(8);
    expect(harborRows(9, true)).toBe(5);
    expect(harborRows(4, true)).toBe(0);
  });
  it('a tall layout is deeper so islands keep their size, and the route still starts at the dock', () => {
    const tall = harborLayout(nine, { tall: true }), wide = harborLayout(nine);
    const depth = (l: typeof tall) => Math.max(...l.islands.map(s => s.z)) - Math.min(...l.islands.map(s => s.z));
    expect(depth(tall)).toBeGreaterThan(depth(wide));
    const route = routePoints(tall, 'c8');
    expect(route[0]).toEqual(tall.dock);
    expect(route.at(-1)).toEqual({ x: tall.islands[8]!.x, z: tall.islands[8]!.z });
  });
});

describe('stacked dock', () => {
  it('sits under the column the last island leaves free, below every island', () => {
    expect(harborDockSlot(9, true)).toEqual([72, 97]);
    expect(harborDockSlot(8, true)).toEqual([28, 97]);
    expect(harborDockSlot(4, true)).toEqual(HARBOR_DOCK);
    const slots = harborSlots(9, true);
    expect(Math.max(...slots.map(([, y]) => y))).toBeLessThan(97 - 6);
  });
});
