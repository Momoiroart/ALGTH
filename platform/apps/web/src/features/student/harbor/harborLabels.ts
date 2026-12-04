// Island names on the Full 3D sea (Owner #10147, Lobby 01): each name hangs below its island unless that would cover a
// neighbouring island, another name or a reserved box (the route key, the compass), or leave the sea. Then it is nudged
// along that side (its centre still over its island), then tried above, left and right the same way. A name beside its
// island must stay nearer that island than any other; when only that would fit, the route key moves to the other bottom
// corner instead (28ec1d5a: Coding Knight's name sat under HKICO Python). Pure, in sea pixels; HarborSea feeds it the
// scene anchors (% of the sea), the sea size, the label font and the key size, and the CSS draws the side and corner.

export type LabelSide = 'below' | 'above' | 'left' | 'right';
export type Box = { left: number; top: number; right: number; bottom: number };
/** x, y under the island and w its projected width, in % of the sea (harborScene HarborAnchor). */
export type LabelAnchor = { id: string; x: number; y: number; w: number };
export type LabelMetrics = { fontPx: number; charEm: number; lineHeight: number; padX: number; padY: number; maxWidth: number };
export type LabelPlacement = { side: LabelSide; shift: number; box: Box; fits: boolean };

/** The island's box height as a share of its width (a tilted island seen down the 56° camera). The CSS matches it. */
export const ISLAND_ASPECT = 0.8;
/** The tap box is never narrower than this (harbor-lobby.css: --w max(--island-w, 88px)). */
export const ISLAND_MIN_PX = 88;
const GAP_Y = 2, GAP_X = 6, STEP = 4, MARGIN = 4;
const SIDES: readonly LabelSide[] = ['below', 'above', 'left', 'right'];

/** The name chip's box: one line when it fits the max width, else wrapped to two lines at the max width. */
export function estimateLabel(text: string, m: LabelMetrics) {
  const line = m.fontPx * m.lineHeight, one = [...text].length * m.fontPx * m.charEm + 2 * m.padX;
  return one <= m.maxWidth ? { width: one, height: line + 2 * m.padY, lines: 1 }
    : { width: m.maxWidth, height: 2 * line + 2 * m.padY, lines: 2 };
}

export function islandBox(anchor: { x: number; y: number; w: number }, sea: { width: number; height: number }): Box {
  const width = Math.max(anchor.w / 100 * sea.width, ISLAND_MIN_PX), cx = anchor.x / 100 * sea.width, bottom = anchor.y / 100 * sea.height;
  return { left: cx - width / 2, right: cx + width / 2, top: bottom - width * ISLAND_ASPECT, bottom };
}

/** The label box on one side of the island, moved `shift` px along that side (x for above/below, y for left/right). */
export function labelBox(side: LabelSide, shift: number, island: Box, label: { width: number; height: number }): Box {
  const cx = (island.left + island.right) / 2 + shift, cy = (island.top + island.bottom) / 2 + shift;
  const across = (top: number): Box => ({ left: cx - label.width / 2, right: cx + label.width / 2, top, bottom: top + label.height });
  const beside = (left: number): Box => ({ left, right: left + label.width, top: cy - label.height / 2, bottom: cy + label.height / 2 });
  switch (side) {
    case 'below': return across(island.bottom + GAP_Y);
    case 'above': return across(island.top - GAP_Y - label.height);
    case 'left': return beside(island.left - GAP_X - label.width);
    case 'right': return beside(island.right + GAP_X);
  }
}

export function overlapArea(a: Box, b: Box) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Side by side in order: unmoved, then nudges of growing size (alternating directions) while the name's centre stays
 * over its own island, so a small nudge below wins over jumping to another side. */
function candidates(island: Box) {
  const out: { side: LabelSide; shift: number }[] = [];
  const reachX = (island.right - island.left) / 2, reachY = (island.bottom - island.top) / 2;
  for (const side of SIDES) {
    out.push({ side, shift: 0 });
    const reach = side === 'below' || side === 'above' ? reachX : reachY;
    for (let step = STEP; step <= reach; step += STEP) out.push({ side, shift: -step }, { side, shift: step });
  }
  return out;
}

/** Distance from a point to a box (0 inside it). */
function distanceTo(x: number, y: number, box: Box) {
  return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
}

/** A name counts as nearer its own island only when it is clearly so: at most this share of the distance to any other
 * island box (the boxes and chip sizes are estimates, so a near tie still reads as naming either island). */
export const NEAR_RATIO = 0.75;
/** True when the name's centre is clearly nearer its own island box than every other island box (Lobby 01, 28ec1d5a: a
 * name beside its island must never read as naming the neighbour). */
export function nearestOwn(box: Box, own: number, islands: readonly Box[]) {
  const x = (box.left + box.right) / 2, y = (box.top + box.bottom) / 2, mine = distanceTo(x, y, islands[own]!);
  return islands.every((other, index) => index === own || mine < NEAR_RATIO * distanceTo(x, y, other));
}

/** Two names closer than this one over the other (sharing width) read as one stacked pair. */
export const STACK_GAP = 8;
/** Islands one above the other: their boxes share at least half the narrower width. Their names may sit close. */
function stackedIslands(a: Box, b: Box) {
  const cross = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  return cross >= 0.5 * Math.min(a.right - a.left, b.right - b.left);
}
/** How badly `box` stacks on `other` (0 when they share no width, overlap, or keep STACK_GAP apart). */
function stackCost(box: Box, other: Box) {
  const cross = Math.min(box.right, other.right) - Math.max(box.left, other.left);
  const gap = Math.max(box.top, other.top) - Math.min(box.bottom, other.bottom);
  return cross > 0 && gap >= 0 && gap < STACK_GAP ? (STACK_GAP - gap) * cross : 0;
}

/**
 * Places every name in fleet order: the first candidate that covers no island, no placed name and no reserved box, stays
 * inside the sea, sits nearer its own island than any other and does not stack within STACK_GAP on a name of an island
 * that is not stacked with its own wins; with none, the inside candidate costing the least (fits: false). A name goes
 * left or right of its island only when it stays nearest its own island.
 */
export function placeHarborLabels(items: readonly (LabelAnchor & { text: string })[], sea: { width: number; height: number },
  metrics: LabelMetrics, reserved: readonly Box[] = []): Record<string, LabelPlacement> {
  const islands = items.map(item => islandBox(item, sea));
  const placed: Record<string, LabelPlacement> = {}, taken: { box: Box; island: number }[] = [];
  items.forEach((item, index) => {
    const island = islands[index]!, label = estimateLabel(item.text, metrics);
    let best: (LabelPlacement & { cost: number }) | undefined;
    for (const { side, shift } of candidates(island)) {
      const box = labelBox(side, shift, island, label);
      const near = nearestOwn(box, index, islands);
      if (!near && (side === 'left' || side === 'right')) continue;
      const inside = box.left >= MARGIN && box.top >= MARGIN && box.right <= sea.width - MARGIN && box.bottom <= sea.height - MARGIN;
      const cover = [...islands, ...taken.map(t => t.box), ...reserved].reduce((sum, other) => sum + overlapArea(box, other), 0);
      const stack = taken.reduce((sum, t) => sum + (stackedIslands(island, islands[t.island]!) ? 0 : stackCost(box, t.box)), 0);
      const cost = cover + stack + (near ? 0 : 1e6) + (inside ? 0 : 1e9);
      if (cost === 0) { best = { side, shift, box, fits: true, cost }; break; }
      if (!best || cost < best.cost) best = { side, shift, box, fits: false, cost };
    }
    const { cost: _cost, ...choice } = best!;
    placed[item.id] = choice; taken.push({ box: choice.box, island: index });
  });
  return placed;
}

export type KeySide = 'left' | 'right';
/** The route key's corner insets (harbor-lobby.css .harbor-key: right/left 4%, bottom 3% of the sea). */
export const KEY_INSET = { x: 0.04, y: 0.03 };
export function keyBox(side: KeySide, key: { width: number; height: number }, sea: { width: number; height: number }): Box {
  const bottom = sea.height * (1 - KEY_INSET.y), left = side === 'right' ? sea.width * (1 - KEY_INSET.x) - key.width : sea.width * KEY_INSET.x;
  return { left, right: left + key.width, top: bottom - key.height, bottom };
}

/**
 * Names plus the route key's corner: the key may sit bottom right (the default) or bottom left, whichever lets more names
 * fit, then keeps more names below their islands; it never covers an island when a corner is free of them. Ties keep it
 * at the bottom right. Without a key size the names are placed around `reserved` only and the key stays right.
 */
export function placeHarborSea(items: readonly (LabelAnchor & { text: string })[], sea: { width: number; height: number },
  metrics: LabelMetrics, { key, reserved = [] }: { key?: { width: number; height: number }; reserved?: readonly Box[] } = {}) {
  if (!key) return { labels: placeHarborLabels(items, sea, metrics, reserved), key: 'right' as KeySide };
  const islands = items.map(item => islandBox(item, sea));
  const options = (['right', 'left'] as const).map(side => {
    const box = keyBox(side, key, sea), labels = placeHarborLabels(items, sea, metrics, [...reserved, box]);
    const misfits = items.filter(item => !labels[item.id]!.fits).length;
    const keyCover = islands.some(island => overlapArea(box, island) > 0) ? 1 : 0;
    const off = items.filter(item => labels[item.id]!.side !== 'below').length;
    return { key: side as KeySide, labels, score: misfits * 1e4 + keyCover * 1e2 + off };
  });
  const pick = options.reduce((best, option) => option.score < best.score ? option : best);
  return { labels: pick.labels, key: pick.key };
}
