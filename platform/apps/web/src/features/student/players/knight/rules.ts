// Coding Knight Level 1 (Owner 20 Nov 11:24 and 13:04): the rules of one grid stage, as plain data and pure functions, so
// the board, the tests and the fewest-taps proof all read the same rules.
// A stage is rows of characters, one per tile:
//   .  sand (Pong can stand here)      R  a rock (in the way)       #  nothing (no floor)
//   P  where Pong starts               F  the camp flag
//   A B C D  a lantern: stand on it and press the lightning button to light it
//   a b c d  a hidden path tile: it appears when the lantern with the same letter is lit (the bridge)
// The stage is done when Pong stands on the flag. Each stage gives its own buttons (stage 1: only the right arrow).

export type Move = 'left' | 'right' | 'up' | 'down';
// Level 2 (Bring the oasis back) adds seed beds:  S a palm bed   Y a flower bed   W the well (fills last, once every other
// bed is planted). Kit stands on a bed and presses Plant. With beds on the board, the flag only counts once all are planted.
export type Tap = Move | 'light' | 'plant';
export type Tile = 'sand' | 'lantern' | 'rock' | 'gap' | 'flag' | 'hidden' | 'bed';
export type BedKind = 'palm' | 'flower' | 'well';
export interface Point { x: number; y: number }
export interface Task {
  id: string;
  /** Rows of the layout, top first; every row the same length. */
  rows: readonly string[];
  /** The buttons this stage gives. */
  keys: readonly Tap[];
}
export interface Board {
  width: number;
  height: number;
  /** The tile as laid out ('hidden' for a path tile that waits for its lantern). */
  tile: (p: Point) => Tile;
  /** The tile Pong meets now: a hidden tile is sand once its lantern is lit, else nothing. */
  open: (p: Point, lit: readonly string[]) => boolean;
  start: Point;
  flag: Point;
  lanterns: Point[];
  /** How many hidden tiles a lantern shows. */
  shows: (lantern: Point) => number;
  keys: readonly Tap[];
  /** Seed beds, in reading order, and what each grows. */
  beds: Point[];
  bedKind: (p: Point) => BedKind | undefined;
}
/** What one tap did: Pong moved, a lantern lit (and how many path tiles it showed), or why nothing happened. */
export type Outcome =
  | { kind: 'moved'; won: true }
  | { kind: 'moved'; won: false; bedsLeft?: number }
  | { kind: 'planted'; grew: BedKind; left: number }
  | { kind: 'no-bed' }
  | { kind: 'already-planted' }
  | { kind: 'well-early'; left: number }
  | { kind: 'lit'; shown: number }
  | { kind: 'blocked'; by: 'rock' | 'gap' | 'edge' }
  | { kind: 'no-lantern' }
  | { kind: 'already-lit' };
export interface State { at: Point; lit: readonly string[]; planted: readonly string[]; taps: number; bumps: number; won: boolean }

const key = (p: Point) => `${p.x},${p.y}`;
export const pointKey = key;
const steps: Record<Move, Point> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

export function readBoard(task: Task): Board {
  const height = task.rows.length;
  const width = task.rows[0]?.length ?? 0;
  if (!height || task.rows.some((row) => row.length !== width)) throw new Error(`${task.id}: rows must be one length`);
  const char = (p: Point) => task.rows[p.y]?.[p.x];
  const find = (test: (c: string) => boolean) => {
    const out: Point[] = [];
    task.rows.forEach((row, y) => [...row].forEach((c, x) => { if (test(c)) out.push({ x, y }); }));
    return out;
  };
  const [start] = find((c) => c === 'P'); const [flag] = find((c) => c === 'F');
  if (!start || !flag || find((c) => c === 'P').length > 1 || find((c) => c === 'F').length > 1) throw new Error(`${task.id}: one P and one F`);
  const lanterns = find((c) => /[A-D]/.test(c));
  const BEDS: Record<string, BedKind> = { S: 'palm', Y: 'flower', W: 'well' };
  const beds = find((c) => c in BEDS);
  const bedKind = (p: Point): BedKind | undefined => BEDS[char(p) ?? ''];
  const tile = (p: Point): Tile => {
    const c = char(p);
    if (c === undefined || c === '#') return 'gap';
    if (c === 'R') return 'rock';
    if (/[A-D]/.test(c)) return 'lantern';
    if (/[a-d]/.test(c)) return 'hidden';
    if (c in BEDS) return 'bed';
    if (c === 'F') return 'flag';
    return 'sand';
  };
  const letterLit = (letter: string, lit: readonly string[]) => lanterns.some((l) => char(l) === letter.toUpperCase() && lit.includes(key(l)));
  const open = (p: Point, lit: readonly string[]) => {
    const t = tile(p);
    if (t === 'gap' || t === 'rock') return false;
    return t !== 'hidden' || letterLit(char(p)!, lit);
  };
  const shows = (lantern: Point) => find((c) => c === char(lantern)?.toLowerCase()).length;
  return { width, height, tile, open, start, flag, lanterns, shows, keys: task.keys, beds, bedKind };
}

export function startState(board: Board): State {
  return { at: board.start, lit: [], planted: [], taps: 0, bumps: 0, won: false };
}

/** One tap: the new state and what happened. A won stage, or a button the stage does not give, takes no tap. */
export function tap(board: Board, state: State, what: Tap): { state: State; outcome: Outcome } {
  if (state.won || !board.keys.includes(what)) {
    const out: Outcome = state.won ? { kind: 'moved', won: true } : { kind: 'moved', won: false };
    return { state, outcome: out };
  }
  const taps = state.taps + 1;
  if (what === 'light') {
    if (board.tile(state.at) !== 'lantern') return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-lantern' } };
    if (state.lit.includes(key(state.at))) return { state: { ...state, taps }, outcome: { kind: 'already-lit' } };
    return { state: { ...state, lit: [...state.lit, key(state.at)], taps }, outcome: { kind: 'lit', shown: board.shows(state.at) } };
  }
  if (what === 'plant') {
    const grew = board.bedKind(state.at);
    if (!grew) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-bed' } };
    if (state.planted.includes(key(state.at))) return { state: { ...state, taps }, outcome: { kind: 'already-planted' } };
    const left = board.beds.filter((b) => !state.planted.includes(key(b))).length - 1;
    if (grew === 'well' && left > 0) return { state: { ...state, taps }, outcome: { kind: 'well-early', left } };
    return { state: { ...state, planted: [...state.planted, key(state.at)], taps }, outcome: { kind: 'planted', grew, left } };
  }
  const step = steps[what];
  const to = { x: state.at.x + step.x, y: state.at.y + step.y };
  const inside = to.x >= 0 && to.y >= 0 && to.x < board.width && to.y < board.height;
  if (!inside || !board.open(to, state.lit)) {
    const by = !inside ? 'edge' : board.tile(to) === 'rock' ? 'rock' : 'gap';
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by } };
  }
  if (key(to) !== key(board.flag)) return { state: { ...state, at: to, taps }, outcome: { kind: 'moved', won: false } };
  // The flag: with seed beds on the board it only counts once every bed is planted.
  const left = board.beds.filter((b) => !state.planted.includes(key(b))).length;
  if (left > 0) return { state: { ...state, at: to, taps }, outcome: { kind: 'moved', won: false, bedsLeft: left } };
  return { state: { ...state, at: to, taps, won: true }, outcome: { kind: 'moved', won: true } };
}

/** The fewest taps (moves and lights, with the stage's own buttons) that reach the flag, or null when none do. */
export function fewestTaps(board: Board): number | null {
  const seen = new Set<string>();
  let wave: State[] = [startState(board)];
  seen.add(`${key(board.start)}||`);
  for (let depth = 0; wave.length; depth++) {
    const next: State[] = [];
    for (const s of wave) {
      if (s.won) return depth;
      for (const what of board.keys) {
        const { state, outcome } = tap(board, s, what);
        if (outcome.kind !== 'moved' && outcome.kind !== 'lit' && outcome.kind !== 'planted') continue;
        const id = `${key(state.at)}|${[...state.lit].sort().join(';')}|${[...state.planted].sort().join(';')}`;
        if (!seen.has(id)) { seen.add(id); next.push(state); }
      }
    }
    wave = next;
  }
  return null;
}

/** Stars for a finished stage: 3 at the fewest taps (+2 to spare), 2 within half again, else 1. Game stars, never XP. */
export function starsFor(taps: number, fewest: number): 1 | 2 | 3 {
  if (taps <= fewest + 2) return 3;
  if (taps <= Math.ceil(fewest * 1.5) + 2) return 2;
  return 1;
}
