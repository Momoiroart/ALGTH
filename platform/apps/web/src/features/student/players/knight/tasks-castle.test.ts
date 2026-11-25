import { describe, expect, it } from 'vitest';
import { executeProgram, fewestTaps, readBoard, startState, tap } from './rules';
import { castleTasks } from './tasks-castle';

const boardFor = (...rows: string[]) => readBoard({ id: 'castle-test', rows, keys: ['left', 'right', 'up', 'down'] });

describe('castle keys and locks', () => {
  it('stops a program at a lock without a key; the solver can find a key detour', () => {
    const board = boardFor('PLF', 'K##');
    expect(board.tile({ x: 0, y: 1 })).toBe('key');
    expect(board.tile({ x: 1, y: 0 })).toBe('lock');
    expect(executeProgram(board, ['right', 'right'])).toMatchObject({
      won: false, stepsRun: 1, failedAt: 0, errorReason: 'lock',
      states: [{ at: board.start }, { at: board.start, taps: 1, bumps: 1 }],
    });
    expect(fewestTaps(board)).toBe(4);
  });

  it('consumes one key, never collects the same key twice, and keeps an opened lock passable', () => {
    const board = boardFor('PKLLF');
    const start = startState(board);
    let state = start;
    for (const move of ['right', 'left', 'right', 'right', 'left', 'right'] as const) {
      ({ state } = tap(board, state, move));
    }
    expect(state).toMatchObject({ at: { x: 2, y: 0 }, bumps: 0 });
    expect(tap(board, state, 'right').outcome).toEqual({ kind: 'blocked', by: 'lock' });
    expect(tap(board, start, 'right').state).toEqual(tap(board, startState(board), 'right').state);
    expect(fewestTaps(board)).toBeNull();
    expect(fewestTaps(boardFor('PKKLLF'))).toBe(5);
  });

  it.each(castleTasks)('$id requires its locks and has an optimal winning program', (task) => {
    const board = readBoard(task);
    const run = executeProgram(board, task.solution);
    expect(run).toMatchObject({ won: true, stepsRun: task.fewest });
    expect(fewestTaps(board)).toBe(task.fewest);
    const withoutKeys = readBoard({ ...task, rows: task.rows.map((row) => row.replaceAll('K', '.')) });
    expect(fewestTaps(withoutKeys)).toBeNull();
  });
});
