import { describe, expect, it } from 'vitest';
import { CUTSCENE_BEATS, CUTSCENE_TOTAL_MS, cutsceneBeatAt, cutsceneProgress, islandPair, stageGates } from './roadStage';
import { GATE_ORDER, ROAD_GATES } from './roadModel';
import { pairAt, pairPoster } from './roadArt';

describe('two islands (pure layout, no WebGL)', () => {
  it('keeps two nonintersecting pads and a level 1.6u span between landings', () => {
    const [a, b] = islandPair();
    expect(a.centre.x).toBeLessThan(b.centre.x);
    expect(a.centre.z).toBeGreaterThan(b.centre.z);
    expect(a.centre.distanceTo(b.centre)).toBeGreaterThan(2 * 1.24);
    expect(a.landing.distanceTo(b.landing)).toBeCloseTo(1.6);
    expect(a.landing.y).toBeCloseTo(b.landing.y);
  });

  it('starts at D1–D2 and keeps both neighbours at the end', () => {
    expect(pairAt(GATE_ORDER, 0)).toEqual(['d1-hall', 'd2-academy']);
    expect(pairAt(GATE_ORDER, 2)).toEqual(['d3-port-gate', 'd4-cliff-hall']);
    expect(pairAt(GATE_ORDER, 4)).toEqual(['d4-cliff-hall', 'd6-qilin']);
  });

  it('uses the approved pair poster until Art supplies the exact focused still', () => {
    expect(pairPoster('d1-hall', { stills: {} })).toContain('islands.png');
    expect(pairPoster('d6-qilin', { stills: { 'd6-qilin': 'fixture.webp' } })).toBe('fixture.webp');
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
