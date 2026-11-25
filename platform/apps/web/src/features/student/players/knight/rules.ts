// Coding Knight Level 1 (Owner 20 Nov 11:24 and 13:04): the rules of one grid stage, as plain data and pure functions, so
// the board, the tests and the fewest-taps proof all read the same rules.
// A stage is rows of characters, one per tile:
//   .  sand (Pong can stand here)      R  a rock (in the way)       #  nothing (no floor)
//   P  where Pong starts               F  the camp flag
//   A B C D  a lantern: stand on it and press the lightning button to light it
//   a b c d  a hidden path tile: it appears when the lantern with the same letter is lit (the bridge)
//   K  a key (picked up on entry)        L  a lock (uses one key on first entry)
// The stage is done when Pong stands on the flag. Each stage gives its own buttons (stage 1: only the right arrow).

export type Move = 'left' | 'right' | 'up' | 'down';
// Level 2 adds seed beds (S palm, Y flower, W well, 'plant' tap).
// Level 3 (The crab cave) adds cave crabs (X, scared with 'torch' tap) and dark pits (O, reset trap).
// Level 4 (Plan then go) adds stone crates (M, pushed forward with 'push' tap into gaps # or pits O to fill them).
export type Tap = Move | 'light' | 'plant' | 'torch' | 'push' | 'sword';
export type Tile = 'sand' | 'lantern' | 'rock' | 'gap' | 'flag' | 'hidden' | 'bed' | 'crab' | 'pit' | 'crate' | 'guardian' | 'rubble' | 'key' | 'lock';
export type BedKind = 'palm' | 'flower' | 'well';
export interface Point { x: number; y: number }
export interface Task {
  id: string;
  /** Rows of the layout, top first; every row the same length. */
  rows: readonly string[];
  /** The buttons this stage gives. */
  keys: readonly Tap[];
  /** The finale flag stays locked until every torch target is cleared. */
  requiresTorchTargets?: boolean;
}
export interface Board {
  requiresTorchTargets?: boolean;
  width: number;
  height: number;
  /** The tile as laid out ('hidden' for a path tile that waits for its lantern). */
  tile: (p: Point) => Tile;
  /** The tile Pong meets now: a hidden tile is sand once its lantern is lit, else nothing. */
  open: (p: Point, lit: readonly string[], scared?: readonly string[], filled?: readonly string[], cleared?: readonly string[], unlocked?: readonly string[]) => boolean;
  start: Point;
  flag: Point;
  lanterns: Point[];
  /** How many hidden tiles a lantern shows. */
  shows: (lantern: Point) => number;
  keys: readonly Tap[];
  /** Seed beds, in reading order, and what each grows. */
  beds: Point[];
  bedKind: (p: Point) => BedKind | undefined;
  /** Level 3: cave crabs and dark pits. */
  crabs: Point[];
  pits: Point[];
  /** Level 4: stone crates. */
  crates: Point[];
  /** Level 5: stone guardians. */
  guardians: Point[];
}
/** What one tap did: Pong moved, a lantern lit, a bed planted, a crab scared, a crate pushed, or why nothing happened. */
export type Outcome =
  | { kind: 'moved'; won: true }
  | { kind: 'moved'; won: false; bedsLeft?: number }
  | { kind: 'planted'; grew: BedKind; left: number }
  | { kind: 'no-bed' }
  | { kind: 'already-planted' }
  | { kind: 'well-early'; left: number }
  | { kind: 'scared-crab'; at: Point; left: number }
  | { kind: 'no-crab' }
  | { kind: 'pit-trap' }
  | { kind: 'pushed-crate'; from: Point; to: Point; filled: boolean }
  | { kind: 'no-crate' }
  | { kind: 'guardian-cleared'; at: Point; cleared: number }
  | { kind: 'gate-closed'; guardiansLeft: number }
  | { kind: 'no-guardian' }
  | { kind: 'lit'; shown: number }
  | { kind: 'blocked'; by: 'rock' | 'gap' | 'edge' | 'crab' | 'crate' | 'guardian' | 'lock' }
  | { kind: 'no-lantern' }
  | { kind: 'already-lit' };
export interface State {
  at: Point;
  lit: readonly string[];
  planted: readonly string[];
  scared: readonly string[];
  crates: Record<string, Point>;
  filledGaps: readonly string[];
  clearedGuardians: readonly string[];
  collectedKeys: readonly string[];
  openedLocks: readonly string[];
  taps: number;
  bumps: number;
  won: boolean;
}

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
  const crabs = find((c) => c === 'X');
  const pits = find((c) => c === 'O');
  const crates = find((c) => c === 'M');
  const guardians = find((c) => c === 'G');
  const tile = (p: Point): Tile => {
    const c = char(p);
    if (c === undefined || c === '#') return 'gap';
    if (c === 'R') return 'rock';
    if (c === 'X') return 'crab';
    if (c === 'O') return 'pit';
    if (c === 'M') return 'crate';
    if (c === 'G') return 'guardian';
    if (c === 'K') return 'key';
    if (c === 'L') return 'lock';
    if (/[A-D]/.test(c)) return 'lantern';
    if (/[a-d]/.test(c)) return 'hidden';
    if (c in BEDS) return 'bed';
    if (c === 'F') return 'flag';
    return 'sand';
  };
  const letterLit = (letter: string, lit: readonly string[]) => lanterns.some((l) => char(l) === letter.toUpperCase() && lit.includes(key(l)));
  const open = (p: Point, lit: readonly string[], scared: readonly string[] = [], filled: readonly string[] = [], cleared: readonly string[] = [], unlocked: readonly string[] = []) => {
    const t = tile(p);
    if (t === 'gap') return filled.includes(key(p));
    if (t === 'rock' || t === 'crate') return false;
    if (t === 'guardian') return cleared.includes(key(p));
    if (t === 'lock') return unlocked.includes(key(p));
    if (t === 'crab') return scared.includes(key(p));
    // A player can step into an unfilled pit (the tap handler turns that into a gentle reset).
    // Crates can also be pushed into it; once filled it becomes ordinary walkable floor.
    if (t === 'pit') return true;
    return t !== 'hidden' || letterLit(char(p)!, lit);
  };
  const shows = (lantern: Point) => find((c) => c === char(lantern)?.toLowerCase()).length;
  return { width, height, tile, open, start, flag, lanterns, shows, keys: task.keys, beds, bedKind, crabs, pits, crates, guardians, requiresTorchTargets: task.requiresTorchTargets };
}

export function startState(board: Board): State {
  const crates: Record<string, Point> = {};
  board.crates.forEach((p) => { crates[key(p)] = p; });
  return { at: board.start, lit: [], planted: [], scared: [], crates, filledGaps: [], clearedGuardians: [], collectedKeys: [], openedLocks: [], taps: 0, bumps: 0, won: false };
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
  if (what === 'torch') {
    const target = board.crabs.find((c) => !state.scared.includes(key(c)) && (Math.abs(c.x - state.at.x) + Math.abs(c.y - state.at.y) === 1));
    if (!target) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-crab' } };
    const scared = [...state.scared, key(target)];
    const left = board.crabs.filter((c) => !scared.includes(key(c))).length;
    return { state: { ...state, scared, taps }, outcome: { kind: 'scared-crab', at: target, left } };
  }
  if (what === 'sword') {
    const target = board.guardians.find((g) => !state.clearedGuardians.includes(key(g)) && Math.abs(g.x - state.at.x) + Math.abs(g.y - state.at.y) === 1);
    if (!target) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-guardian' } };
    const clearedGuardians = [...state.clearedGuardians, key(target)];
    return { state: { ...state, clearedGuardians, taps }, outcome: { kind: 'guardian-cleared', at: target, cleared: clearedGuardians.length } };
  }
  if (what === 'push') {
    // Find adjacent crate (Manhattan distance 1)
    const targetKey = Object.keys(state.crates).find((k) => {
      const c = state.crates[k];
      return Math.abs(c.x - state.at.x) + Math.abs(c.y - state.at.y) === 1;
    });
    if (!targetKey) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'no-crate' } };
    const crate = state.crates[targetKey];
    // Push direction is from Kit towards crate
    const dir = { x: crate.x - state.at.x, y: crate.y - state.at.y };
    const to = { x: crate.x + dir.x, y: crate.y + dir.y };
    const inside = to.x >= 0 && to.y >= 0 && to.x < board.width && to.y < board.height;
    if (!inside) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'edge' } };
    const t = board.tile(to);
    if (t === 'rock' || state.crates[key(to)]) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'rock' } };
    if (t === 'lock' && !state.openedLocks.includes(key(to))) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'lock' } };
    if (t === 'crab' && !state.scared.includes(key(to))) return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'crab' } };

    // Check if pushed into a gap or pit:
    const isGapOrPit = (t === 'gap' && !state.filledGaps.includes(key(to))) || (t === 'pit' && !state.filledGaps.includes(key(to)));
    if (isGapOrPit) {
      // Crate falls in and fills gap, disappearing from crates and becoming filledGap!
      const newCrates = { ...state.crates };
      delete newCrates[targetKey];
      const filledGaps = [...state.filledGaps, key(to)];
      return { state: { ...state, crates: newCrates, filledGaps, taps }, outcome: { kind: 'pushed-crate', from: crate, to, filled: true } };
    }
    // Otherwise slides onto open floor
    const newCrates = { ...state.crates };
    delete newCrates[targetKey];
    newCrates[key(to)] = to;
    return { state: { ...state, crates: newCrates, taps }, outcome: { kind: 'pushed-crate', from: crate, to, filled: false } };
  }
  const step = steps[what];
  const to = { x: state.at.x + step.x, y: state.at.y + step.y };
  const inside = to.x >= 0 && to.y >= 0 && to.x < board.width && to.y < board.height;
  if (inside && state.crates[key(to)]) {
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'crate' } };
  }
  if (inside && board.tile(to) === 'crab' && !state.scared.includes(key(to))) {
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'crab' } };
  }
  if (inside && board.tile(to) === 'guardian' && !state.clearedGuardians.includes(key(to))) {
    const guardiansLeft = board.guardians.length - state.clearedGuardians.length;
    const outcome: Outcome = board.guardians.length === 3 ? { kind: 'gate-closed', guardiansLeft } : { kind: 'blocked', by: 'guardian' };
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome };
  }
  const destination = board.tile(to);
  const toKey = key(to);
  const needsKey = inside && destination === 'lock' && !state.openedLocks.includes(toKey);
  if (needsKey && state.collectedKeys.length <= state.openedLocks.length) {
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'lock' } };
  }
  const tileOpen = inside && (destination === 'crate' || needsKey ||
    board.open(to, state.lit, state.scared, state.filledGaps, state.clearedGuardians, state.openedLocks));
  if (!inside || !tileOpen) {
    const by = !inside ? 'edge' : board.tile(to) === 'rock' ? 'rock' : 'gap';
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by } };
  }
  if (board.tile(to) === 'pit' && !state.filledGaps.includes(key(to))) {
    return { state: { ...state, at: board.start, taps, bumps: state.bumps + 1 }, outcome: { kind: 'pit-trap' } };
  }
  if (toKey !== key(board.flag)) {
    const next = { ...state, at: to, taps };
    if (needsKey) next.openedLocks = [...state.openedLocks, toKey];
    if (destination === 'key' && !state.collectedKeys.includes(toKey)) next.collectedKeys = [...state.collectedKeys, toKey];
    return { state: next, outcome: { kind: 'moved', won: false } };
  }
  if (board.requiresTorchTargets && board.crabs.some(target => !state.scared.includes(key(target)))) {
    return { state: { ...state, taps, bumps: state.bumps + 1 }, outcome: { kind: 'blocked', by: 'crab' } };
  }
  // The flag: with seed beds on the board it only counts once every bed is planted.
  const left = board.beds.filter((b) => !state.planted.includes(key(b))).length;
  if (left > 0) return { state: { ...state, at: to, taps }, outcome: { kind: 'moved', won: false, bedsLeft: left } };
  const guardiansLeft = board.guardians.length - state.clearedGuardians.length;
  if (guardiansLeft > 0) return { state: { ...state, at: to, taps }, outcome: { kind: 'gate-closed', guardiansLeft } };
  return { state: { ...state, at: to, taps, won: true }, outcome: { kind: 'moved', won: true } };
}

/** Runs a full program of taps sequentially. Stops on the first failure (bump into wall, pit trap, or invalid action). */
export interface ProgramRun {
  won: boolean;
  stepsRun: number;
  failedAt?: number;
  errorReason?: string;
  states: State[];
  outcomes: Outcome[];
}
export function executeProgram(board: Board, program: readonly Tap[]): ProgramRun {
  let state = startState(board);
  const states: State[] = [state];
  const outcomes: Outcome[] = [];
  for (let i = 0; i < program.length; i++) {
    const what = program[i];
    const { state: next, outcome } = tap(board, state, what);
    states.push(next);
    outcomes.push(outcome);
    if (outcome.kind === 'blocked') {
      return { won: false, stepsRun: i + 1, failedAt: i, errorReason: outcome.by, states, outcomes };
    }
    if (outcome.kind === 'gate-closed') {
      return { won: false, stepsRun: i + 1, failedAt: i, errorReason: `gate:${outcome.guardiansLeft}`, states, outcomes };
    }
    if (outcome.kind === 'no-guardian') {
      return { won: false, stepsRun: i + 1, failedAt: i, errorReason: 'no-guardian', states, outcomes };
    }
    if (outcome.kind === 'pit-trap') {
      return { won: false, stepsRun: i + 1, failedAt: i, errorReason: 'pit', states, outcomes };
    }
    if (outcome.kind === 'no-lantern' || outcome.kind === 'no-bed' || outcome.kind === 'no-crab' || outcome.kind === 'no-crate') {
      return { won: false, stepsRun: i + 1, failedAt: i, errorReason: outcome.kind, states, outcomes };
    }
    state = next;
    if (state.won) {
      return { won: true, stepsRun: i + 1, states, outcomes };
    }
  }
  return { won: state.won, stepsRun: program.length, states, outcomes };
}

/** The fewest taps (moves, lights, plants, torches, and pushes) that reach the flag, or null when none do. */
export function fewestTaps(board: Board): number | null {
  const stateId = (s: State) => [key(s.at), ...[
    s.lit, s.planted, s.scared, Object.keys(s.crates), s.filledGaps, s.clearedGuardians,
    s.collectedKeys, s.openedLocks,
  ].map((points) => [...points].sort().join(';'))].join('|');
  let wave: State[] = [startState(board)];
  const seen = new Set([stateId(wave[0])]);
  for (let depth = 0; wave.length; depth++) {
    const next: State[] = [];
    for (const s of wave) {
      if (s.won) return depth;
      for (const what of board.keys) {
        const { state, outcome } = tap(board, s, what);
        if (outcome.kind !== 'moved' && outcome.kind !== 'lit' && outcome.kind !== 'planted' && outcome.kind !== 'scared-crab' && outcome.kind !== 'pushed-crate' && outcome.kind !== 'guardian-cleared') continue;
        const id = stateId(state);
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
