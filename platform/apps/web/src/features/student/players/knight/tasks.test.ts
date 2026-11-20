import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard, startState, starsFor, tap } from './rules';
import type { Tap } from './rules';
import { knightTasks } from './tasks';

describe('Coding Knight Level 1 tasks', () => {
  it('has seven tasks with distinct ids', () => {
    expect(knightTasks).toHaveLength(7);
    expect(new Set(knightTasks.map((t) => t.id)).size).toBe(7);
  });
  it('can finish every task, in exactly its stated fewest taps', () => {
    for (const task of knightTasks) expect(fewestTaps(readBoard(task)), task.id).toBe(task.fewest);
  });
  it('rises in size and lanterns the way the plan asks (4x4 first, 8x5 from task 3, several lanterns at the end)', () => {
    const sizes = knightTasks.map((t) => readBoard(t)).map((b) => b.width * b.height);
    expect(sizes[0]).toBe(16);
    expect(sizes.slice(2).every((s) => s === 40)).toBe(true);
    expect(readBoard(knightTasks[6]).lanterns.length).toBe(3);
  });
  it('has Thai and English for every task idea', () => {
    for (const task of knightTasks) { expect(task.idea.en).not.toBe(''); expect(task.idea.th).toMatch(/[฀-๿]/); }
  });
});

describe('the rules', () => {
  const board = readBoard(knightTasks[0]);
  const play = (taps: Tap[]) => taps.reduce((s, t) => tap(board, s.state, t), { state: startState(board), outcome: { kind: 'moved' as const, won: false } as ReturnType<typeof tap>['outcome'] });
  it('finishes task 1 with a fewest-taps route', () => {
    const early = play(['up', 'left', 'left', 'up', 'left']);
    expect(early.state.won).toBe(false);
    const won = play(['left', 'left', 'up', 'light', 'up', 'left']);
    expect(won.state.won).toBe(true);
    expect(won.state.taps).toBe(6);
  });
  it('says why a tap did nothing: the edge, a rock, no lantern here, the flag too early', () => {
    expect(play(['right']).outcome).toEqual({ kind: 'blocked', by: 'edge' });
    expect(play(['light']).outcome).toEqual({ kind: 'no-lantern' });
    expect(play(['up', 'left', 'left', 'left', 'up']).outcome).toEqual({ kind: 'flag-early', left: 1 });
    const rocky = readBoard(knightTasks[1]);
    let s = startState(rocky);
    for (const t of ['up', 'left', 'left'] as Tap[]) s = tap(rocky, s, t).state;
    expect(tap(rocky, s, 'left').outcome).toEqual({ kind: 'blocked', by: 'rock' });
  });
  it('counts a wasted tap as a bump, and a lit lantern stays lit', () => {
    const lit = play(['left', 'left', 'up', 'light', 'light']);
    expect(lit.outcome).toEqual({ kind: 'already-lit' });
    expect(play(['right', 'light']).state.bumps).toBe(2);
  });
  it('gives game stars by taps, never XP', () => {
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(11, 6)).toBe(2);
    expect(starsFor(12, 6)).toBe(1);
    expect(starsFor(30, 6)).toBe(1);
  });
});
