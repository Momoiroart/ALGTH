// Coding Knight Level 1 (Owner 20 Nov 11:24): the rules of one grid task, as plain data and pure functions, so the board,
// the tests and the fewest-taps proof all read the same rules.
// A task is rows of characters, one per tile:
//   .  sand tile (Pong can stand here)     L  a lantern tile (stand on it and press the lightning button to light it)
//   R  a rock (in the way)                 #  no tile (a gap)       P  where Pong starts       F  the camp flag
// The task is done when Pong stands on the flag and every lantern is lit.

export type Move = 'left' | 'right' | 'up' | 'down';
export type Tap = Move | 'light';
export type Tile = 'sand' | 'lantern' | 'rock' | 'gap' | 'flag';
export interface Point { x: number; y: number }
export interface Task {
  id: string;
  /** Rows of the layout, top first; every row the same length. */
  rows: readonly string[];
}
export interface Board {
  width: number;
  height: number;
  tile: (p: Point) => Tile;
  start: Point;
  flag: Point;
  lanterns: Point[];
}
/** What one tap did: Pong moved, a lantern lit, or why nothing happened. `won` once the task is done. */
export type Outcome =
  | { kind: 'moved'; won: boolean }
  | { kind: 'lit'; won: boolean }
  | { kind: 'blocked'; by: 'rock' | 'gap' | 'edge' }
  | { kind: 'no-lantern' }
  | { kind: 'already-lit' }
  | { kind: 'flag-early'; left: number };
export interface State { at: Point; lit: readonly string[]; taps: number; bumps: number; won: boolean }

const key = (p: Point) => `${p.x},${p.y}`;
export const pointKey = key;
const steps: Record<Move, Point> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

export function readBoard(task: Task): Board {
  const height = task.rows.length;
  const width = task.rows[0]?.length ?? 0;
  if (!height || task.rows.some((row) => row.length !== width)) throw new Error(`${task.id}: rows must be one length`);
  const find = (ch: string) => {
    const out: Point[] = [];
    task.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === ch) out.push({ x, y }); }));
    return out;
  };
  const [start] = find('P'); const [flag] = find('F');
  if (!start || !flag || find('P').length > 1 || find('F').length > 1) throw new Error(`${task.id}: one P and one F`);
  const tile = (p: Point): Tile => {
    const c = task.rows[p.y]?.[p.x];
    if (c === undefined || c === '#') return 'gap';
    if (c === 'R') return 'rock';
    if (c === 'L') return 'lantern';
    if (c === 'F') return 'flag';
    return 'sand';
  };
  return { width, height, tile, start, flag, lanterns: find('L') };
}

export function startState(board: Board): State {
  return { at: board.start, lit: [], taps: 0, bumps: 0, won: false };
}

/** One tap: the new state and what happened. A won task takes no more taps. */
export function tap(board: Board, state: State, what: Tap): { state: State; outcome: Outcome } {
  if (state.won) return { state, outcome: { kind: 'moved', won: true } };
  const taps = state.taps + 1;
  const done = (at: Point, lit: readonly string[]) => key(at) === key(board.flag) && lit.length === board.lanterns.length;
  if (what === 'light') {
    if (board.tile(state.at) !== 'lantern') return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-lantern' } };
    if (state.lit.includes(key(state.at))) return { state: { ...state, taps }, outcome: { kind: 'already-lit' } };
    const lit = [...state.lit, key(state.at)];
    const won = done(state.at, lit);
    return { state: { ...state, lit, taps, won }, outcome: { kind: 'lit', won } };
  }
  const step = steps[what];
  const to = { x: state.at.x + step.x, y: state.at.y + step.y };
  const inside = to.x >= 0 && to.y >= 0 && to.x < board.width && to.y < board.height;
  const there = inside ? board.tile(to) : 'gap';
  if (!inside || there === 'rock' || there === 'gap') {
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: !inside ? 'edge' : there === 'rock' ? 'rock' : 'gap' } };
  }
  const won = done(to, state.lit);
  const next = { ...state, at: to, taps, won };
  if (there === 'flag' && !won) return { state: next, outcome: { kind: 'flag-early', left: board.lanterns.length - state.lit.length } };
  return { state: next, outcome: { kind: 'moved', won } };
}

/** The fewest taps (moves and lights) that finish the task, or null when it cannot be finished. */
export function fewestTaps(board: Board): number | null {
  const index = new Map(board.lanterns.map((p, i) => [key(p), i] as const));
  const full = (1 << board.lanterns.length) - 1;
  const seen = new Set<string>();
  let wave: [Point, number][] = [[board.start, 0]];
  seen.add(`${key(board.start)}|0`);
  for (let depth = 0; wave.length; depth++) {
    const next: [Point, number][] = [];
    for (const [p, mask] of wave) {
      if (key(p) === key(board.flag) && mask === full) return depth;
      const i = index.get(key(p));
      const go: [Point, number][] = [];
      if (i !== undefined && !(mask >> i & 1)) go.push([p, mask | 1 << i]);
      for (const s of Object.values(steps)) {
        const to = { x: p.x + s.x, y: p.y + s.y };
        const t = to.x >= 0 && to.y >= 0 && to.x < board.width && to.y < board.height ? board.tile(to) : 'gap';
        if (t !== 'rock' && t !== 'gap') go.push([to, mask]);
      }
      for (const [q, m] of go) { const id = `${key(q)}|${m}`; if (!seen.has(id)) { seen.add(id); next.push([q, m]); } }
    }
    wave = next;
  }
  return null;
}

/** Stars for a finished task: 3 at the fewest taps (+2 to spare), 2 within half again, else 1. Game stars, never XP. */
export function starsFor(taps: number, fewest: number): 1 | 2 | 3 {
  if (taps <= fewest + 2) return 3;
  if (taps <= Math.ceil(fewest * 1.5) + 2) return 2;
  return 1;
}
