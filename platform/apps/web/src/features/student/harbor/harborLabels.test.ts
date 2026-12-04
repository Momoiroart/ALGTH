import { describe, expect, it } from 'vitest';
import { estimateLabel, islandBox, labelBox, overlapArea, placeHarborLabels, placeHarborSea, type LabelMetrics } from './harborLabels';

// Geometry read off the 907788ec Full capture at 1440×900 (learn-en-1440x900-full.png): the sea is 742×490 px and each
// anchor is { x, y under the island, w projected width } in % of it, as harborScene reports them.
const SEA = { width: 742, height: 490 };
const FONT: LabelMetrics = { fontPx: 14, charEm: 0.56, lineHeight: 1.35, padX: 10, padY: 2, maxWidth: 0.24 * 742 };
const FLEET_1440 = [
  { id: 'luau', x: 22.1, y: 35.5, w: 17.5, text: 'Luau Lab' },
  { id: 'scratch-papers', x: 30.5, y: 55.9, w: 17.5, text: 'Supplied Scratch papers · Sets 6 and 7' },
  { id: 'posn-python', x: 43.5, y: 74.3, w: 17, text: 'POSN Python' },
  { id: 'posn-trace', x: 54.6, y: 31.6, w: 17.5, text: 'POSN code tracing' },
  { id: 'hkico-blockly', x: 81.5, y: 35.1, w: 17.5, text: 'HKICO Blockly' },
  { id: 'hkico-scratch', x: 64.7, y: 52.2, w: 17.5, text: 'HKICO Scratch' },
  { id: 'hkico-python', x: 75.9, y: 71.6, w: 17.5, text: 'HKICO Python' },
  { id: 'coding-knight', x: 86.9, y: 91.6, w: 17.5, text: 'Coding Knight' },
];
const byId = (id: string) => FLEET_1440.find(item => item.id === id)!;
const islandOf = (id: string) => islandBox(byId(id), SEA);
const belowOf = (id: string) => labelBox('below', 0, islandOf(id), estimateLabel(byId(id).text, FONT));

// In this geometry HKICO Scratch has no side that is clear of every island box AND clearly nearest its own island (right
// sits nearer HKICO Blockly and 3 px under its name; below is boxed in by POSN Python and HKICO Python; above by POSN code
// tracing and HKICO Blockly). It falls back to below, nudged left, grazing the corner of POSN Python's box: allowed here
// only up to GRAZE px² (a corner of the round island's bounding box), and reported as fits: false.
const GRAZED = 'hkico-scratch', GRAZE = 150;
function expectClear(placed: ReturnType<typeof placeHarborLabels>, fleet: typeof FLEET_1440, obstacles: { left: number; top: number; right: number; bottom: number }[] = []) {
  const boxes = fleet.map(item => ({ id: item.id, box: placed[item.id]!.box }));
  for (const { id, box } of boxes) {
    expect(box.left, `${id} inside left`).toBeGreaterThanOrEqual(0);
    expect(box.top, `${id} inside top`).toBeGreaterThanOrEqual(0);
    expect(box.right, `${id} inside right`).toBeLessThanOrEqual(SEA.width);
    expect(box.bottom, `${id} inside bottom`).toBeLessThanOrEqual(SEA.height);
    for (const item of fleet) {
      const cover = overlapArea(box, islandBox(item, SEA));
      if (id === GRAZED && item.id !== id) expect(cover, `${id} label over ${item.id} island`).toBeLessThan(GRAZE);
      else expect(cover, `${id} label over ${item.id} island`).toBe(0);
    }
    for (const other of boxes) if (other.id !== id) expect(overlapArea(box, other.box), `${id} label over ${other.id} label`).toBe(0);
    for (const obstacle of obstacles) expect(overlapArea(box, obstacle), `${id} label over an obstacle`).toBe(0);
  }
}

describe('harbour island labels (Full 3D sea)', () => {
  it('estimates the label box: one line when it fits, else wrapped to two lines at the max width', () => {
    const short = estimateLabel('Luau Lab', FONT);
    expect(short.lines).toBe(1);
    expect(short.width).toBeCloseTo(8 * 14 * 0.56 + 20, 5);
    const long = estimateLabel('Supplied Scratch papers · Sets 6 and 7', FONT);
    expect(long.lines).toBe(2);
    expect(long.width).toBeCloseTo(FONT.maxWidth, 5);
    expect(long.height).toBeCloseTo(2 * 14 * 1.35 + 4, 5);
  });

  it('reproduces the two 1440 collisions with every name hanging below its island', () => {
    expect(overlapArea(belowOf('scratch-papers'), islandOf('posn-python'))).toBeGreaterThan(0);
    expect(overlapArea(belowOf('hkico-python'), islandOf('coding-knight'))).toBeGreaterThan(0);
    // And a third the picture shows too: HKICO Scratch's palm pokes up through "POSN code tracing".
    expect(overlapArea(belowOf('posn-trace'), islandOf('hkico-scratch'))).toBeGreaterThan(0);
  });

  it('moves those two names off the neighbouring islands, with no label over any island or label, inside the sea', () => {
    const placed = placeHarborLabels(FLEET_1440, SEA, FONT);
    expectClear(placed, FLEET_1440);
    expect(placed['scratch-papers']).not.toMatchObject({ side: 'below', shift: 0 });
    expect(placed['hkico-python']).not.toMatchObject({ side: 'below', shift: 0 });
    // A name that was clear stays where it was; Luau Lab and HKICO Blockly (their chips graze a neighbour's box corner)
    // only nudge along their lower edge.
    expect(placed['posn-python']).toMatchObject({ side: 'below', shift: 0, fits: true });
    for (const id of ['luau', 'hkico-blockly']) expect(placed[id]!.side, id).toBe('below');
    for (const item of FLEET_1440) expect(placed[item.id]!.fits, item.id).toBe(item.id !== GRAZED);
    expect(placed[GRAZED]!.side).toBe('below');
  });

  it('keeps a name off a reserved box (the route key) too', () => {
    const key = { left: 580, top: 452, right: 708, bottom: 472 };
    expect(overlapArea(belowOf('coding-knight'), key)).toBeGreaterThan(0);
    const placed = placeHarborLabels(FLEET_1440, SEA, FONT, [key]);
    expectClear(placed, FLEET_1440, [key]);
  });

  // 28ec1d5a Full capture at 1440×900: with the route key at the bottom right (right 4%, bottom 3%, 134×23 px), Coding
  // Knight's name was pushed LEFT of its island, right under the "HKICO Python" chip, and read as naming that island.
  const KEY = { width: 134, height: 23 };
  const keyRight = { left: SEA.width * 0.96 - KEY.width, top: SEA.height * 0.97 - KEY.height, right: SEA.width * 0.96, bottom: SEA.height * 0.97 };
  const keyLeft = { left: SEA.width * 0.04, top: keyRight.top, right: SEA.width * 0.04 + KEY.width, bottom: keyRight.bottom };
  const centreOf = (box: { left: number; top: number; right: number; bottom: number }) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 });
  const distanceTo = (point: { x: number; y: number }, box: { left: number; top: number; right: number; bottom: number }) =>
    Math.hypot(Math.max(box.left - point.x, 0, point.x - box.right), Math.max(box.top - point.y, 0, point.y - box.bottom));
  function expectNearestOwn(placed: ReturnType<typeof placeHarborLabels>, fleet: readonly { id: string; x: number; y: number; w: number }[]) {
    for (const item of fleet) {
      const centre = centreOf(placed[item.id]!.box), own = distanceTo(centre, islandBox(item, SEA));
      for (const other of fleet) if (other.id !== item.id)
        expect(own, `${item.id} name nearer ${other.id} island than its own`).toBeLessThan(distanceTo(centre, islandBox(other, SEA)));
    }
  }

  it('reproduces the 28ec1d5a geometry: Coding Knight to the left of its island sits nearer HKICO Python', () => {
    const knight = islandOf('coding-knight'), label = estimateLabel(byId('coding-knight').text, FONT);
    const left = centreOf(labelBox('left', 0, knight, label));
    expect(distanceTo(left, islandOf('hkico-python'))).toBeLessThan(distanceTo(left, knight));
    expect(overlapArea(labelBox('below', 0, knight, label), keyRight)).toBeGreaterThan(0);
  });

  it('never puts a name left or right of its island when it would sit nearer another island', () => {
    // Key held at the bottom right: Coding Knight may only go beside its island where it stays nearest its own.
    const placed = placeHarborLabels(FLEET_1440, SEA, FONT, [keyRight]);
    expectNearestOwn(placed, FLEET_1440);
    expect(placed['coding-knight']).not.toMatchObject({ side: 'left', shift: 0 });
  });

  it('moves the route key to the free bottom-left corner so Coding Knight keeps its name below its own island', () => {
    const { labels, key } = placeHarborSea(FLEET_1440, SEA, FONT, { key: KEY });
    expect(key).toBe('left');
    expect(labels['coding-knight']).toMatchObject({ side: 'below', fits: true });
    expectClear(labels, FLEET_1440, [keyLeft]);
    expectNearestOwn(labels, FLEET_1440);
    for (const item of FLEET_1440) expect(labels[item.id]!.fits, item.id).toBe(item.id !== GRAZED);
    // The key in the bottom-left corner covers no island either.
    for (const item of FLEET_1440) expect(overlapArea(keyLeft, islandBox(item, SEA)), item.id).toBe(0);
  });

  it('keeps the route key at the bottom right when every name already fits there', () => {
    const roomy = [
      { id: 'a', x: 20, y: 30, w: 16, text: 'Luau Lab' },
      { id: 'b', x: 70, y: 30, w: 16, text: 'POSN Python' },
      { id: 'c', x: 30, y: 65, w: 16, text: 'HKICO Scratch' },
      { id: 'd', x: 60, y: 65, w: 16, text: 'Coding Knight' },
    ];
    expect(placeHarborSea(roomy, SEA, FONT, { key: KEY }).key).toBe('right');
  });

  it('keeps two names from stacking within 8 px of each other unless their islands are stacked', () => {
    // Two 89 px islands side by side (centres 104 px apart), the right one 27 px lower: both names below would share 14 px
    // of width with only ~4 px between them (one chip sitting on the other, as in the capture), yet cover nothing.
    const pair = [
      { id: 'up', x: 300 / 742 * 100, y: 50, w: 12, text: 'HKICO Python' },
      { id: 'down', x: 404 / 742 * 100, y: 272 / 490 * 100, w: 12, text: 'Coding Knight' },
    ];
    const gapOf = (a: { top: number; bottom: number }, b: { top: number; bottom: number }) => Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
    const crossOf = (a: { left: number; right: number }, b: { left: number; right: number }) => Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const naive = pair.map(item => labelBox('below', 0, islandBox(item, SEA), estimateLabel(item.text, FONT)));
    expect(crossOf(naive[0]!, naive[1]!)).toBeGreaterThan(0);
    expect(gapOf(naive[0]!, naive[1]!)).toBeGreaterThanOrEqual(0);
    expect(gapOf(naive[0]!, naive[1]!)).toBeLessThan(8);
    const placed = placeHarborLabels(pair, SEA, FONT);
    const a = placed.up!.box, b = placed.down!.box;
    if (crossOf(a, b) > 0) expect(gapOf(a, b), 'vertical gap between stacked names').toBeGreaterThanOrEqual(8);
    expectNearestOwn(placed, pair);
    // Islands stacked one over the other may keep their names close.
    const tower = [
      { id: 'top', x: 50, y: 40, w: 17.5, text: 'Luau Lab' },
      { id: 'bottom', x: 50, y: 70, w: 17.5, text: 'POSN Python' },
    ];
    const stacked = placeHarborLabels(tower, SEA, FONT);
    for (const item of tower) expect(stacked[item.id]).toMatchObject({ side: 'below', shift: 0, fits: true });
  });

  it('leaves every name below its island when they all fit (unchanged)', () => {
    const roomy = [
      { id: 'a', x: 20, y: 40, w: 16, text: 'Luau Lab' },
      { id: 'b', x: 70, y: 40, w: 16, text: 'POSN Python' },
      { id: 'c', x: 20, y: 85, w: 16, text: 'HKICO Scratch' },
      { id: 'd', x: 70, y: 85, w: 16, text: 'Coding Knight' },
    ];
    const placed = placeHarborLabels(roomy, SEA, FONT);
    for (const item of roomy) expect(placed[item.id]).toMatchObject({ side: 'below', shift: 0, fits: true });
  });
});
