import { describe, expect, it } from 'vitest';
import { CUTSCENE_BEATS, CUTSCENE_TOTAL_MS, cutsceneBeatAt, cutsceneProgress, gatePlacements, stageGates } from './roadStage';
import { ROAD_GATES } from './roadModel';

describe('gatePlacements (pure layout, no WebGL)', () => {
  it('runs the road away from the camera, alternating sides, never overlapping', () => {
    const spots = gatePlacements(5);
    expect(spots.map(spot => spot.z)).toEqual([4.4, 2.2, 0, -2.2, -4.4]);
    expect(spots.map(spot => Math.sign(spot.x))).toEqual([-1, 1, -1, 1, -1]);
    expect(new Set(spots.map(spot => spot.z)).size).toBe(5);
  });

  it('keeps later gates slightly smaller and turned toward the road', () => {
    const spots = gatePlacements(5);
    expect(spots[0]!.scale).toBeGreaterThan(spots[4]!.scale);
    expect(spots[0]!.turn).toBeCloseTo(-spots[1]!.turn);
  });

  it('is empty for no gates and ignores a negative count', () => {
    expect(gatePlacements(0)).toEqual([]);
    expect(gatePlacements(-3)).toEqual([]);
  });
});

describe('stageGates', () => {
  it('keeps the stop order and drops repeats', () => {
    expect(stageGates([{ gate: 'd1-hall' }, { gate: 'd2-academy' }, { gate: 'd1-hall' }])).toEqual(['d1-hall', 'd2-academy']);
  });

  it('names only models the E4 asset set ships', () => {
    for (const gate of stageGates([{ gate: 'd1-hall' }, { gate: 'd2-academy' }, { gate: 'd3-port-gate' }, { gate: 'd4-cliff-hall' }, { gate: 'd6-qilin' }])) {
      expect(ROAD_GATES[gate].model).toMatch(/course-wallpaper\/hkico-.*\.glb$/);
    }
  });
});

describe('cutscene timeline', () => {
  it('stays within the 8 s budget and starts at the port', () => {
    expect(CUTSCENE_TOTAL_MS).toBeLessThanOrEqual(8_000);
    expect(CUTSCENE_BEATS[0]!.atMs).toBe(0);
    expect(CUTSCENE_BEATS[0]!.key).toBe('arrive');
    expect(CUTSCENE_BEATS.every((beat, i) => i === 0 || beat.atMs > CUTSCENE_BEATS[i - 1]!.atMs)).toBe(true);
  });

  it('picks the beat that is playing, clamped at both ends', () => {
    expect(cutsceneBeatAt(0).key).toBe('arrive');
    expect(cutsceneBeatAt(2_599).key).toBe('arrive');
    expect(cutsceneBeatAt(2_600).key).toBe('paths');
    expect(cutsceneBeatAt(5_500).key).toBe('qilin');
    expect(cutsceneBeatAt(99_999).key).toBe('qilin');
    expect(cutsceneBeatAt(-50).key).toBe('arrive');
  });

  it('has TH/EN copy on every beat and a monotonic 0..1 progress', () => {
    expect(CUTSCENE_BEATS.every(beat => beat.copy.en && beat.copy.th)).toBe(true);
    expect(cutsceneProgress(0)).toBe(0);
    expect(cutsceneProgress(CUTSCENE_TOTAL_MS / 2)).toBeCloseTo(0.5);
    expect(cutsceneProgress(CUTSCENE_TOTAL_MS * 2)).toBe(1);
    expect(cutsceneProgress(-1)).toBe(0);
  });
});
