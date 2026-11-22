// Coding Knight Level 3 "The crab cave" (coding-knight-mechanics.md, Module 1 L3): Kit navigates a dark cave.
// C cave crab (blocks until scared). Standing adjacent to a crab and pressing the 🔥 Torch button scares it away.
// O dark pit (stepping into a pit is a gentle trap that resets Kit to start).
// F cave exit to the mountains.
import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard, startState, tap } from './rules';
import type { State, Tap } from './rules';

const go: Tap[] = ['left', 'right', 'up', 'down', 'torch'];
function run(rows: string[], taps: Tap[]) {
  const board = readBoard({ id: 't', rows, keys: go });
  let state: State = startState(board);
  const outcomes = taps.map((what) => {
    const r = tap(board, state, what);
    state = r.state;
    return r.outcome;
  });
  return { board, state, outcomes };
}

describe('cave mechanics (Level 3: The crab cave)', () => {
  it('reads crabs and pits from the layout', () => {
    const board = readBoard({ id: 't', rows: ['P.X.O.F'], keys: go });
    expect(board.crabs).toHaveLength(1);
    expect(board.tile({ x: 2, y: 0 })).toBe('crab');
    expect(board.tile({ x: 4, y: 0 })).toBe('pit');
  });

  it('scares an adjacent crab away with the torch button', () => {
    // P(0,0) -> right to (1,0) adjacent to crab at (2,0) -> torch scares crab -> right onto (2,0)
    const { state, outcomes } = run(['P.X.F'], ['right', 'torch', 'right']);
    expect(outcomes[1]).toEqual({ kind: 'scared-crab', at: { x: 2, y: 0 }, left: 0 });
    expect(state.scared).toEqual(['2,0']);
    expect(outcomes[2]).toEqual({ kind: 'moved', won: false });
    expect(state.at).toEqual({ x: 2, y: 0 });
  });

  it('blocks walking directly into an unscared crab and counts as a bump', () => {
    const { state, outcomes } = run(['PX.F'], ['right']);
    expect(outcomes[0]).toEqual({ kind: 'blocked', by: 'crab' });
    expect(state.at).toEqual({ x: 0, y: 0 });
    expect(state.bumps).toBe(1);
  });

  it('counts torching without an adjacent crab as a bump', () => {
    const { state, outcomes } = run(['P..X.F'], ['torch']);
    expect(outcomes[0]).toEqual({ kind: 'no-crab' });
    expect(state.bumps).toBe(1);
  });

  it('stepping into a pit resets Kit back to start position and counts as a pit trap', () => {
    // P(0,0) -> right(1,0) -> right into O(2,0) -> resets to start(0,0)
    const { state, outcomes } = run(['P.O.F'], ['right', 'right']);
    expect(outcomes[1]).toEqual({ kind: 'pit-trap' });
    expect(state.at).toEqual({ x: 0, y: 0 });
    expect(state.bumps).toBe(1);
  });

  it('finds fewest taps taking torch action into account', () => {
    // P . X . F -> R, R (adj), torch, R, R = 5 taps
    expect(fewestTaps(readBoard({ id: 't', rows: ['P.X.F'], keys: go }))).toBe(5);
  });
});
