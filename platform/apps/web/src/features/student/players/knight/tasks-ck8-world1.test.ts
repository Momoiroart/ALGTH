import { describe, expect, it } from 'vitest';
import { fewestTaps, readBoard } from './rules';
import { CIRCUIT_WORLD_VERSION, circuitCheckIds, circuitTasks } from './tasks-ck8-world1';

describe('CK8 World 1 (circuit isle)', () => {
  it('has twelve new stages with new ids that never reuse the accepted knight ids', () => {
    expect(circuitTasks).toHaveLength(12);
    expect(new Set(circuitCheckIds).size).toBe(12);
    expect(circuitCheckIds.every(id => id.startsWith('ck8-w1-s'))).toBe(true);
    expect(CIRCUIT_WORLD_VERSION).toBe('ck8-world1-v1');
  });
  it('can finish every stage within its stated fewest taps', () => {
    for (const task of circuitTasks) expect(fewestTaps(readBoard(task)), task.id).toBe(task.fewest);
  });
  it('follows the Director order: right, left, up, lightning from stage 6, all four by stage 8', () => {
    expect(circuitTasks[0].keys).toEqual(['right']);
    expect(circuitTasks[1].keys).toEqual(['left', 'right']);
    expect(circuitTasks[2].keys).toContain('up');
    expect(circuitTasks[3].keys).toContain('down');
    expect(circuitTasks[5].keys).toContain('light');
    expect(circuitTasks[7].keys).toEqual(['left', 'right', 'up', 'down']);
  });
  it('has Thai and English for every stage idea', () => {
    for (const task of circuitTasks) { expect(task.idea.en).not.toBe(''); expect(task.idea.th).toMatch(/[฀-๿]/); }
  });
});
