import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard, startState, starsFor, tap } from './rules';
import type { Tap } from './rules';
import { knightTasks } from './tasks';

describe('Coding Knight Level 1 stages', () => {
  it('has twelve stages with distinct ids', () => {
    expect(knightTasks).toHaveLength(12);
    expect(new Set(knightTasks.map((t) => t.id)).size).toBe(12);
  });
  it('can finish every stage with only its own buttons, in exactly its stated fewest taps', () => {
    for (const task of knightTasks) expect(fewestTaps(readBoard(task)), task.id).toBe(task.fewest);
  });
  it('brings the buttons in the reference order: right, then left, up, down, then the lightning', () => {
    expect(knightTasks.slice(0, 6).map((t) => t.keys.length)).toEqual([1, 2, 3, 4, 4, 5]);
    expect(knightTasks[0].keys).toEqual(['right']);
    expect(knightTasks[5].keys).toContain('light');
  });
  it('needs each new button: without it the stage cannot be finished', () => {
    const newKey: [number, Tap][] = [[0, 'right'], [1, 'left'], [2, 'up'], [3, 'down'], [5, 'light']];
    for (const [i, k] of newKey) {
      const task = knightTasks[i];
      expect(fewestTaps(readBoard({ ...task, keys: task.keys.filter((x) => x !== k) })), `${task.id} without ${k}`).toBeNull();
    }
  });
  it('has lanterns where the plan says: 1 at stage 6, a chain of 2, 3 and 4 at 7, 9 and 11, 4 to choose from at 12', () => {
    const count = knightTasks.map((t) => readBoard(t).lanterns.length);
    expect(count).toEqual([0, 0, 0, 0, 0, 1, 2, 0, 3, 0, 4, 4]);
  });
  it('makes stage 12 a choice: the bridge needs some lanterns, never all four', () => {
    const board = readBoard(knightTasks[11]);
    // Light every lantern on the fewest route and count: fewer than all four are needed.
    const route: Tap[] = ['right', 'right', 'right', 'down', 'right', 'light', 'down', 'right', 'right', 'light', 'up', 'up', 'right'];
    const end = route.reduce((s, t) => tap(board, s, t).state, startState(board));
    expect(end.won).toBe(true);
    expect(end.lit.length).toBe(2);
  });
  it('has Thai and English for every stage idea', () => {
    for (const task of knightTasks) { expect(task.idea.en).not.toBe(''); expect(task.idea.th).toMatch(/[฀-๿]/); }
  });
});

describe('the rules', () => {
  const lantern = readBoard(knightTasks[5]);
  const play = (taps: Tap[]) => taps.reduce((s, t) => tap(lantern, s.state, t), { state: startState(lantern), outcome: { kind: 'moved', won: false } as ReturnType<typeof tap>['outcome'] });
  it('keeps a hidden path closed until its lantern is lit, then opens it', () => {
    const toLantern: Tap[] = ['right', 'down', 'down', 'right', 'right'];
    expect(play([...toLantern, 'right']).outcome).toEqual({ kind: 'blocked', by: 'gap' });
    expect(play([...toLantern, 'light']).outcome).toEqual({ kind: 'lit', shown: 4 });
    expect(play([...toLantern, 'light', 'right', 'up', 'up', 'right', 'right']).state.won).toBe(true);
  });
  it('says why a tap did nothing: the edge, a rock, no lantern here, already lit', () => {
    expect(play(['left']).outcome).toEqual({ kind: 'blocked', by: 'edge' });
    expect(play(['light']).outcome).toEqual({ kind: 'no-lantern' });
    expect(play(['right', 'down', 'down', 'right', 'right', 'light', 'light']).outcome).toEqual({ kind: 'already-lit' });
    const rocky = readBoard(knightTasks[3]);
    expect(tap(rocky, startState(rocky), 'down').state.at).toEqual({ x: 0, y: 1 });
    expect(tap(rocky, { ...startState(rocky), at: { x: 1, y: 0 } }, 'right').outcome).toEqual({ kind: 'blocked', by: 'rock' });
  });
  it('ignores a button the stage does not give', () => {
    const one = readBoard(knightTasks[0]);
    const s = tap(one, startState(one), 'left');
    expect(s.state.taps).toBe(0);
  });
  it('gives game stars by taps, never XP', () => {
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(11, 6)).toBe(2);
    expect(starsFor(12, 6)).toBe(1);
  });
});

describe('every tile can be reached', () => {
  it('has no tile Pong can never stand on (an island would only confuse)', () => {
    for (const task of knightTasks) {
      const board = readBoard(task);
      const all: Tap[] = ['left', 'right', 'up', 'down', 'light'];
      const full = { ...task, keys: all };
      const b = readBoard(full);
      const seen = new Set<string>(); const lit = b.lanterns.map((p) => `${p.x},${p.y}`);
      // With every lantern lit and every button, flood from the start: every open tile must be reached.
      const queue = [b.start]; seen.add(`${b.start.x},${b.start.y}`);
      while (queue.length) {
        const p = queue.shift()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const q = { x: p.x + dx, y: p.y + dy }; const k = `${q.x},${q.y}`;
          if (q.x < 0 || q.y < 0 || q.x >= b.width || q.y >= b.height || seen.has(k) || !b.open(q, lit)) continue;
          seen.add(k); queue.push(q);
        }
      }
      for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) {
        if (b.open({ x, y }, lit)) expect(seen.has(`${x},${y}`), `${task.id} tile ${x},${y}`).toBe(true);
      }
    }
  });
});
