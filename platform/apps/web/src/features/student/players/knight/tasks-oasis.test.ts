import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard } from './rules';
import type { Tap } from './rules';
import { OASIS_VERSION, oasisTasks } from './tasks-oasis';

describe('Coding Knight Level 2 "Bring the oasis back" stages', () => {
  it('has twelve stages with distinct ids and a content version', () => {
    expect(oasisTasks).toHaveLength(12);
    expect(new Set(oasisTasks.map((t) => t.id)).size).toBe(12);
    expect(oasisTasks[0].id).toBe('ck2-t1');
    expect(OASIS_VERSION).toMatch(/^ck-l2-/);
  });
  it('can finish every stage with only its own buttons, in exactly its stated fewest taps', () => {
    for (const task of oasisTasks) expect(fewestTaps(readBoard(task)), task.id).toBe(task.fewest);
  });
  it('brings the buttons in the same order as Level 1, with Plant from stage 1', () => {
    expect(oasisTasks.slice(0, 4).map((t) => t.keys.length)).toEqual([2, 3, 4, 5]);
    expect(oasisTasks[0].keys).toEqual(['right', 'plant']);
    for (const task of oasisTasks) expect(task.keys).toContain('plant');
  });
  it('needs the buttons it adds: without them the stage cannot be finished', () => {
    const newKey: [number, Tap][] = [[0, 'right'], [1, 'left'], [2, 'up'], [3, 'down'], [0, 'plant'], [5, 'plant']];
    for (const [i, k] of newKey) {
      const task = oasisTasks[i];
      expect(fewestTaps(readBoard({ ...task, keys: task.keys.filter((x) => x !== k) })), `${task.id} without ${k}`).toBeNull();
    }
  });
  it('grows like the plan says: one bed first, then two, then three, and the well only in the last three stages', () => {
    const beds = oasisTasks.map((t) => readBoard(t).beds.length);
    expect(beds).toEqual([1, 1, 1, 2, 2, 2, 1, 2, 3, 2, 3, 4]);
    const wells = oasisTasks.map((t) => readBoard(t).beds.some((p) => readBoard(t).bedKind(p) === 'well'));
    expect(wells.slice(0, 9)).toEqual(wells.slice(0, 9).map(() => false));
    expect(wells.slice(9)).toEqual([true, true, true]);
  });
});
