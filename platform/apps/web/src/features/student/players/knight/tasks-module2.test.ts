import { describe, expect, it } from 'vitest';
import { frostTasks } from './tasks-frost';
import { castleTasks } from './tasks-castle';
import { dragonTasks } from './tasks-dragon';
import { readBoard, startState, tap } from './rules';

describe('Coding Knight Module 2: The Frost Peaks & Repeat Loops', () => {
  it('keeps the finale flag locked even when a route bypasses the hearth', () => {
    const finale = dragonTasks[11];
    const board = readBoard({ ...finale, rows: ['P.F', '.X.'] });
    const first = tap(board, startState(board), 'right').state;
    expect(tap(board, first, 'right').state.won).toBe(false);
    const lit = tap(board, first, 'torch').state;
    expect(tap(board, lit, 'right').state.won).toBe(true);
  });

  describe('Lesson 6 (Frost Peaks): 12 stages', () => {
    it('has exactly 12 stages', () => {
      expect(frostTasks).toHaveLength(12);
    });

    it.each(frostTasks)('stage $id is solvable by its unrolled program', (task) => {
      const board = readBoard(task);
      let s = startState(board);
      for (const t of task.solution) {
        const r = tap(board, s, t);
        s = r.state;
      }
      expect(s.at).toEqual(board.flag);
      expect(s.won).toBe(true);
    });
  });

  describe('Lesson 7 (The Castle of Keys): 12 stages', () => {
    it('has exactly 12 stages', () => {
      expect(castleTasks).toHaveLength(12);
    });

    it.each(castleTasks)('stage $id is solvable by its unrolled program', (task) => {
      const board = readBoard(task);
      let s = startState(board);
      for (const t of task.solution) {
        const r = tap(board, s, t);
        s = r.state;
      }
      expect(s.at).toEqual(board.flag);
      expect(s.won).toBe(true);
    });
  });

  describe('Lesson 8 (The Dragon Tower): 12 stages', () => {
    it('has exactly 12 stages', () => {
      expect(dragonTasks).toHaveLength(12);
    });

    it.each(dragonTasks)('stage $id is solvable by its unrolled program', (task) => {
      const board = readBoard(task);
      let s = startState(board);
      for (const t of task.solution) {
        const r = tap(board, s, t);
        s = r.state;
      }
      expect(s.at).toEqual(board.flag);
      expect(s.won).toBe(true);
    });
  });
});
