// Coding Knight Level 4 "Plan then go" (coding-knight-mechanics.md, Module 1 L4):
// Program queue mode: taps queue into a program, ▶ Play executes them sequentially.
// M a stone crate: Kit standing adjacent pushes it forward. If pushed into a gap (#) or pit (O),
// it fills the gap and becomes a walkable stone bridge.
import { describe, expect, it } from 'vitest';
import { executeProgram, fewestTaps, readBoard, startState, tap } from './rules';
import type { Tap } from './rules';
import { planTasks } from './tasks-plan';

const go: Tap[] = ['left', 'right', 'up', 'down', 'push'];

describe('program execution & crate pushing (Level 4: Plan then go)', () => {
  it('contains the twelve stages in four grouped mechanics arcs', () => {
    expect(planTasks.map(task => task.id)).toEqual(Array.from({ length: 12 }, (_, i) => `ck4-t${i + 1}`));
    expect(planTasks.slice(0, 3).every(task => !task.rows.join('').includes('M'))).toBe(true);
    expect(planTasks.slice(3, 6).every(task => task.rows.join('').includes('M') && !task.rows.join('').includes('MM'))).toBe(true);
    expect(planTasks.slice(6, 9).every(task => task.solution.length >= 8 && !task.rows.join('').includes('M'))).toBe(true);
    expect(planTasks.slice(9, 12).every(task => [...task.rows.join('')].filter(c => c === 'M').length === 2)).toBe(true);
  });
  it('proves every authored solution reaches the flag in its declared fewest taps', () => {
    for (const task of planTasks) {
      expect(task.solution).toHaveLength(task.fewest);
      expect(executeProgram(readBoard(task), task.solution).won, task.id).toBe(true);
      expect(fewestTaps(readBoard(task))).toBe(task.fewest);
    }
  });
  it('reads crates from the layout', () => {
    const board = readBoard({ id: 't', rows: ['P.M.#.F'], keys: go });
    expect(board.crates).toHaveLength(1);
    expect(board.tile({ x: 2, y: 0 })).toBe('crate');
  });

  it('pushes a crate forward on floor when Kit stands adjacent and pushes', () => {
    // P(0,0) -> R(1,0) -> push right on crate M at (2,0): crate slides to (3,0)
    const board = readBoard({ id: 't', rows: ['P.M..F'], keys: go });
    let state = startState(board);
    state = tap(board, state, 'right').state;
    // Push action on adjacent crate
    const rPush = tap(board, state, 'push');
    expect(rPush.outcome).toEqual({ kind: 'pushed-crate', from: { x: 2, y: 0 }, to: { x: 3, y: 0 }, filled: false });
    expect(rPush.state.crates['3,0']).toBeDefined();
    expect(rPush.state.crates['2,0']).toBeUndefined();
  });

  it('fills a gap or pit when a crate is pushed into it, creating a walkable bridge', () => {
    // P(0,0) -> R(1,0) -> push M(2,0) into gap #(3,0): gap becomes filled bridge!
    const board = readBoard({ id: 't', rows: ['P.M#F'], keys: go });
    let state = startState(board);
    state = tap(board, state, 'right').state;
    const rPush = tap(board, state, 'push');
    expect(rPush.outcome).toEqual({ kind: 'pushed-crate', from: { x: 2, y: 0 }, to: { x: 3, y: 0 }, filled: true });
    expect(rPush.state.filledGaps).toContain('3,0');
    // Now Kit can walk across (2,0) and the filled bridge (3,0) onto flag (4,0)!
    state = tap(board, rPush.state, 'right').state;
    expect(state.at).toEqual({ x: 2, y: 0 });
    state = tap(board, state, 'right').state;
    expect(state.at).toEqual({ x: 3, y: 0 });
    const win = tap(board, state, 'right');
    expect(win.state.won).toBe(true);
  });

  it('executeProgram runs an array of taps sequentially, stopping on first failure', () => {
    const board = readBoard({ id: 't', rows: ['P...F'], keys: ['right'] });
    const prog: Tap[] = ['right', 'right', 'right', 'right'];
    const res = executeProgram(board, prog);
    expect(res.won).toBe(true);
    expect(res.stepsRun).toBe(4);
    expect(res.failedAt).toBeUndefined();

    // Program with a bump into wall:
    const failBoard = readBoard({ id: 't', rows: ['P.R.F'], keys: ['right', 'down'] });
    const failRes = executeProgram(failBoard, ['right', 'right', 'right']);
    expect(failRes.won).toBe(false);
    expect(failRes.failedAt).toBe(1); // second 'right' bumped into rock
    expect(failRes.errorReason).toBe('rock');
  });

  it('executes two crate fills in sequence before reaching the flag', () => {
    // P.M#M#F: Right to x1, push crate into # at x3, then push second crate into # at x5.
    // This one-row layout requires walking to the second crate through the first bridge.
    const board = readBoard({ id: 'two-crates', rows: ['P.M#M#F'], keys: go });
    const solution: Tap[] = ['right', 'push', 'right', 'right', 'push', 'right', 'right', 'right'];
    const run = executeProgram(board, solution);
    expect(run.won, `failedAt=${run.failedAt} error=${run.errorReason}`).toBe(true);
    expect(run.states.at(-1)?.filledGaps).toContain('5,0');
    expect(Object.keys(run.states.at(-1)?.crates ?? {})).toHaveLength(0);
  });
  it('finds fewest taps taking crate pushing and gap filling into account', () => {
    // P . M # F -> R, push, R, R, R = 5 steps
    expect(fewestTaps(readBoard({ id: 't', rows: ['P.M#F'], keys: go }))).toBe(5);
  });
});
