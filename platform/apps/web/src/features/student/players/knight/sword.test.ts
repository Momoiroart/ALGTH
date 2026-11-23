import { describe, expect, it } from 'vitest';
import { executeProgram, fewestTaps, readBoard, startState, tap } from './rules';
import type { Tap } from './rules';
import { guardianTasks } from './tasks-guardians';

const shortestProgram = (task: (typeof guardianTasks)[number]): Tap[] | null => {
  const board = readBoard(task);
  const queue: { state: ReturnType<typeof startState>; program: Tap[] }[] = [{ state: startState(board), program: [] }];
  const seen = new Set<string>();
  while (queue.length) {
    const current = queue.shift()!;
    if (current.state.won) return current.program;
    const id = JSON.stringify([current.state.at, current.state.clearedGuardians, current.state.crates, current.state.filledGaps]);
    if (seen.has(id)) continue;
    seen.add(id);
    for (const action of board.keys) {
      const result = tap(board, current.state, action);
      const accepted = ['moved', 'guardian-cleared', 'pushed-crate'].includes(result.outcome.kind);
      if (accepted) queue.push({ state: result.state, program: [...current.program, action] });
    }
  }
  return null;
};

describe('Level 5 sword and stone guardians', () => {
  it('proves every authored guardian solution is executable and shortest', () => {
    expect(guardianTasks).toHaveLength(12);
    for (const task of guardianTasks) {
      const board = readBoard(task);
      expect(executeProgram(board, task.solution).won, `${task.id}: shortest=${JSON.stringify(shortestProgram(task))}; failedAt=${executeProgram(board, task.solution).failedAt}, error=${executeProgram(board, task.solution).errorReason}, outcomes=${JSON.stringify(executeProgram(board, task.solution).outcomes)}`).toBe(true);
      expect(fewestTaps(board), task.id).toBe(task.fewest);
      expect(task.solution, `${task.id}: shortest=${JSON.stringify(shortestProgram(task))}`).toEqual(shortestProgram(task));
    }
  });
  it('keeps the gate closed until every guardian on the route is cleared', () => {
    const board = readBoard(guardianTasks[3]);
    let state = startState(board);
    for (const input of ['right', 'sword', 'right', 'down', 'right', 'right', 'right', 'right', 'right', 'up'] as const) state = tap(board, state, input).state;
    const atGate = tap(board, state, 'right');
    expect(atGate.outcome).toEqual({ kind: 'gate-closed', guardiansLeft: 1 });
    expect(atGate.state.won).toBe(false);
  });
  it('does not allow the flag to pass while any guardian remains uncleared', () => {
    const board = readBoard({ id: 'bypass', rows: ['P.GF', '....'], keys: ['right', 'down', 'up'] });
    let state = startState(board);
    for (const input of ['down', 'right', 'right', 'right', 'up'] as const) state = tap(board, state, input).state;
    expect(state.at).toEqual({ x: 3, y: 0 });
    expect(state.won).toBe(false);
    expect(state.clearedGuardians).toHaveLength(0);
    const blocked = tap(board, startState(board), 'down');
    expect(blocked.outcome.kind).toBe('moved');
    expect(blocked.state.won).toBe(false);
  });
  it('requires three ordered clears for every mountain-pass finale stage', () => {
    for (const task of guardianTasks.slice(9)) {
      expect(task.rows.join('').match(/G/g)).toHaveLength(3);
      expect(task.solution.filter(step => step === 'sword')).toHaveLength(3);
      const run = executeProgram(readBoard(task), task.solution);
      expect(run.outcomes.filter(outcome => outcome.kind === 'guardian-cleared')).toHaveLength(3);
    }
  });
  it('supports a chained sword, movement, and crate push program', () => {
    const board = readBoard({ id: 'ck5-t7', rows: ['P.GM#F'], keys: ['right', 'sword', 'push'] as never });
    const program = ['right', 'sword', 'right', 'push', 'right', 'right', 'right'] as never;
    const run = executeProgram(board, program);
    expect(run.won).toBe(true);
    expect(run.outcomes.some(outcome => outcome.kind === 'guardian-cleared')).toBe(true);
    expect(run.outcomes.some(outcome => outcome.kind === 'pushed-crate' && outcome.filled)).toBe(true);
  });
  it('turns an adjacent guardian into friendly rubble and opens the route', () => {
    const board = readBoard({ id: 'ck5-t1', rows: ['P.G.F'], keys: ['right', 'sword'] as never });
    let state = startState(board);
    state = tap(board, state, 'right').state;
    const attack = tap(board, state, 'sword' as never);
    expect(attack.outcome).toEqual({ kind: 'guardian-cleared', at: { x: 2, y: 0 }, cleared: 1 });
    expect(attack.state.clearedGuardians).toContain('2,0');
    const cross = tap(board, attack.state, 'right');
    expect(cross.outcome.kind).toBe('moved');
    expect(cross.state.at).toEqual({ x: 2, y: 0 });
  });
});
