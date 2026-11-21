// Coding Knight Level 2 "Bring the oasis back" (coding-knight-mechanics.md, Module 1 L2): Kit stands on a marked seed bed
// and presses Plant. S grows a palm, Y a flower; the well bed W fills only once every other bed is planted. The stage is
// done when Kit stands on the flag with every bed planted.
import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard, startState, tap } from './rules';
import type { State, Tap } from './rules';

const go: Tap[] = ['left', 'right', 'up', 'down', 'plant'];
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

describe('planting (Level 2)', () => {
  it('reads palm, flower and well beds from the layout', () => {
    const board = readBoard({ id: 't', rows: ['PSYW.F'], keys: go });
    expect(board.beds.map((p) => board.bedKind(p))).toEqual(['palm', 'flower', 'well']);
    expect(board.tile({ x: 1, y: 0 })).toBe('bed');
  });

  it('plants the bed Kit stands on and says what grew', () => {
    const { state, outcomes } = run(['PS.F'], ['right', 'plant']);
    expect(outcomes[1]).toEqual({ kind: 'planted', grew: 'palm', left: 0 });
    expect(state.planted).toEqual(['1,0']);
    expect(state.bumps).toBe(0);
  });

  it('counts Plant off a bed as a bump; Plant again on a planted bed changes nothing', () => {
    const { state, outcomes } = run(['PS.F'], ['plant', 'right', 'plant', 'plant']);
    expect(outcomes[0]).toEqual({ kind: 'no-bed' });
    expect(outcomes[3]).toEqual({ kind: 'already-planted' });
    expect(state.planted).toEqual(['1,0']);
    expect(state.bumps).toBe(1);
    expect(state.taps).toBe(4);
  });

  it('fills the well only after every other bed is planted', () => {
    const { state, outcomes } = run(['PSW.F'], ['right', 'right', 'plant', 'left', 'plant', 'right', 'plant']);
    expect(outcomes[2]).toEqual({ kind: 'well-early', left: 1 });
    expect(outcomes[4]).toEqual({ kind: 'planted', grew: 'palm', left: 1 });
    expect(outcomes[6]).toEqual({ kind: 'planted', grew: 'well', left: 0 });
    expect(state.planted).toHaveLength(2);
  });

  it('does not win on the flag while a bed is bare, and wins once all are planted', () => {
    const early = run(['PSF'], ['right', 'right']);
    expect(early.outcomes[1]).toEqual({ kind: 'moved', won: false, bedsLeft: 1 });
    expect(early.state.won).toBe(false);
    const done = run(['PSF'], ['right', 'plant', 'right']);
    expect(done.outcomes[2]).toEqual({ kind: 'moved', won: true });
    expect(done.state.won).toBe(true);
  });

  it('finds the fewest taps through every bed (moves + plants)', () => {
    expect(fewestTaps(readBoard({ id: 't', rows: ['PSF'], keys: go }))).toBe(3);
    expect(fewestTaps(readBoard({ id: 't', rows: ['PSW.F'], keys: go }))).toBe(6);
    // Without the Plant button a stage with beds cannot be finished.
    expect(fewestTaps(readBoard({ id: 't', rows: ['PSF'], keys: ['right'] }))).toBeNull();
  });

  it('keeps Level 1 exactly as it was: a board with no beds wins on the flag', () => {
    const { state, outcomes } = run(['P.F'], ['right', 'right']);
    expect(outcomes[1]).toEqual({ kind: 'moved', won: true });
    expect(state.planted).toEqual([]);
  });
});
