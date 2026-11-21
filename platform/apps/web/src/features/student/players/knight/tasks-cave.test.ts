import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard } from './rules';
import { CAVE_VERSION, caveTasks } from './tasks-cave';

describe('Coding Knight Level 3 "The crab cave" stages', () => {
  it('has eleven stages with distinct ids and a content version', () => {
    expect(caveTasks).toHaveLength(11);
    expect(new Set(caveTasks.map((t) => t.id)).size).toBe(11);
    expect(caveTasks[0].id).toBe('ck3-t1');
    expect(CAVE_VERSION).toMatch(/^ck-l3-/);
  });

  it('can finish every stage with only its own buttons, in exactly its stated fewest taps', () => {
    for (const task of caveTasks) expect(fewestTaps(readBoard(task)), task.id).toBe(task.fewest);
  });

  it('needs the torch on every stage: without it no stage can be finished', () => {
    for (const task of caveTasks) {
      expect(fewestTaps(readBoard({ ...task, keys: task.keys.filter((k) => k !== 'torch') })), `${task.id} without torch`).toBeNull();
    }
  });

  it('needs the lantern on the finale stages 8-11', () => {
    for (const task of caveTasks.slice(7)) {
      expect(fewestTaps(readBoard({ ...task, keys: task.keys.filter((k) => k !== 'light') })), `${task.id} without light`).toBeNull();
    }
  });

  it('introduces the torch button from stage 1, and combines with lightning in 8-11', () => {
    for (const task of caveTasks) expect(task.keys).toContain('torch');
    expect(caveTasks[0].keys).toEqual(['right', 'torch']);
    expect(caveTasks.slice(7).every((t) => t.keys.includes('light'))).toBe(true);
  });

  it('has crabs and pits matching the mechanics guide', () => {
    // 1-3 have crabs, no pits
    for (const task of caveTasks.slice(0, 3)) {
      const b = readBoard(task);
      expect(b.crabs.length).toBeGreaterThanOrEqual(1);
      expect(b.pits).toHaveLength(0);
    }
    // 4-7 have both pits and crabs
    for (const task of caveTasks.slice(3, 7)) {
      const b = readBoard(task);
      expect(b.crabs.length).toBeGreaterThanOrEqual(1);
      expect(b.pits.length).toBeGreaterThanOrEqual(1);
    }
    // 8-11 have lanterns, crabs and pits
    for (const task of caveTasks.slice(7)) {
      const b = readBoard(task);
      expect(b.lanterns.length).toBeGreaterThanOrEqual(1);
      expect(b.crabs.length).toBeGreaterThanOrEqual(1);
    }
  });
});
