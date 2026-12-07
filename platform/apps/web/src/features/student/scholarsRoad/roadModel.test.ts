import { describe, expect, it } from 'vitest';
import { scholarRoad, ROAD_GATES, sealUrl } from './roadModel';

const papers = [
  { slug: 'hkico-scratch-set4-final', set: 4, marked: true },
  { slug: 'hkico-scratch-set6-final', set: 6, marked: true },
  { slug: 'hkico-scratch-set7-final', set: 7, marked: true },
  { slug: 'hkico-scratch-set8-final', set: 8, marked: true },
  { slug: 'hkico-scratch-set9-final', set: 9, marked: true },
];
// Blockly/Python papers are other paths: they never join the Scratch road.
const otherPaths = [
  { slug: 'hkico-blockly-set4-final', set: 4, marked: true },
  { slug: 'hkico-python-set7-final', set: 7, marked: false },
];

describe('scholarRoad', () => {
  it('places the five Scratch papers on one road in set order', () => {
    const road = scholarRoad(papers, []);
    expect(road.stops.map(stop => stop.slug)).toEqual([
      'hkico-scratch-set4-final', 'hkico-scratch-set6-final', 'hkico-scratch-set7-final',
      'hkico-scratch-set8-final', 'hkico-scratch-set9-final',
    ]);
    expect(road.stops.map(stop => stop.gate)).toEqual(['d1-hall', 'd2-academy', 'd3-port-gate', 'd4-cliff-hall', 'd6-qilin']);
    expect(road.now).toBe(0);
    expect(road.done).toBe(0);
    expect(road.complete).toBe(false);
  });

  it('never places other-language papers or invented slugs on the road', () => {
    expect(scholarRoad([...papers, ...otherPaths], []).stops.map(stop => stop.slug)).toEqual(papers.map(p => p.slug));
    expect(scholarRoad([], []).stops).toEqual([]);
    expect(scholarRoad([], []).complete).toBe(false);
  });

  it('marks SET 6–7 as the special stages and keeps their marked flag from the paper', () => {
    const road = scholarRoad(papers, []);
    expect(road.stops.filter(stop => stop.special).map(stop => stop.set)).toEqual([6, 7]);
    expect(scholarRoad([{ slug: 'hkico-scratch-set8-final', set: 8, marked: false }], []).stops[0]).toMatchObject({ marked: false, special: false });
  });

  it('walks the road from completed slugs: done gates behind, one now stop, then ahead', () => {
    const road = scholarRoad(papers, ['hkico-scratch-set4-final', 'hkico-scratch-set6-final']);
    expect(road.stops.map(stop => stop.state)).toEqual(['done', 'done', 'now', 'ahead', 'ahead']);
    expect(road.now).toBe(2);
    expect(road.done).toBe(2);
    expect(road.complete).toBe(false);
  });

  it('is complete only when every gate is done', () => {
    const all = papers.map(p => p.slug);
    expect(scholarRoad(papers, all).complete).toBe(true);
    expect(scholarRoad(papers, all.slice(0, 4)).complete).toBe(false);
  });

  it('carries the approved primary assets and the course name (A v2 ถนนตะเกียง)', () => {
    expect(ROAD_GATES['d1-hall'].model).toContain('hkico-hall.glb');
    expect(ROAD_GATES['d2-academy'].model).toContain('hkico-d2-academy-v2.glb');
    expect(ROAD_GATES['d3-port-gate'].model).toContain('hkico-d3-port-gate-v1.glb');
    expect(ROAD_GATES['d4-cliff-hall'].model).toContain('hkico-d4-cliff-hall-v2.glb');
    expect(ROAD_GATES['d6-qilin'].model).toContain('hkico-d6-qilin-v1.glb');
    expect(ROAD_GATES['d1-hall'].title).toMatchObject({ en: 'Lantern Hall', th: 'หอโคมไฟ' });
    expect(sealUrl('pass', 'th')).toContain('hkico-seal-pass-th.svg');
    expect(sealUrl('saved', 'en')).toContain('hkico-seal-saved-en.svg');
  });
});
