import { describe, expect, it } from 'vitest';
import { scholarRoad, scholarRoads, ROAD_GATES, sealFor, stillUrl } from './roadModel';
import { restrictedPapers, HKICO_PAPERS_VERSION } from '@algorithmics/posn/catalog';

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
    expect(sealFor(true, false)).toBeUndefined();
    expect(sealFor(false, false)).toBe('paused');
    expect(stillUrl('d4-cliff-hall')).toContain('course-wallpaper/hkico-road-still-d4-cliff-hall.webp');
  });
});

const allPapers = [
  { slug: 'hkico-scratch-set4-final', set: 4, marked: true },
  { slug: 'hkico-scratch-set6-final', set: 6, marked: true },
  { slug: 'hkico-scratch-set7-final', set: 7, marked: true },
  { slug: 'hkico-scratch-set8-final', set: 8, marked: true },
  { slug: 'hkico-scratch-set9-final', set: 9, marked: true },
  { slug: 'hkico-blockly-set4-final', set: 4, marked: true },
  { slug: 'hkico-blockly-set5-final', set: 5, marked: true },
  { slug: 'hkico-blockly-set6-final', set: 6, marked: false },
  { slug: 'hkico-python-set4-final', set: 4, marked: true },
  { slug: 'hkico-python-set5-final', set: 5, marked: true },
  { slug: 'hkico-python-set7-final', set: 7, marked: false },
];

describe('scholarRoads (E4: three language paths on one map)', () => {
  it('builds Scratch, Blockly and Python roads from the paper facts in that order', () => {
    const roads = scholarRoads(allPapers, []);
    expect(roads.map(road => road.path)).toEqual(['scratch', 'blockly', 'python']);
    expect(roads.map(road => road.total)).toEqual([5, 3, 3]);
    expect(roads[0]!.stops.map(stop => stop.slug)).toEqual([
      'hkico-scratch-set4-final', 'hkico-scratch-set6-final', 'hkico-scratch-set7-final',
      'hkico-scratch-set8-final', 'hkico-scratch-set9-final',
    ]);
    expect(roads[1]!.stops.map(stop => stop.slug)).toEqual([
      'hkico-blockly-set4-final', 'hkico-blockly-set5-final', 'hkico-blockly-set6-final',
    ]);
    expect(roads[2]!.stops.map(stop => stop.slug)).toEqual([
      'hkico-python-set4-final', 'hkico-python-set5-final', 'hkico-python-set7-final',
    ]);
  });

  it('omits a path the catalog ships no paper for, and never invents slugs', () => {
    expect(scholarRoads([{ slug: 'hkico-python-set4-final', set: 4, marked: true }], []).map(road => road.path)).toEqual(['python']);
    expect(scholarRoads([], [])).toEqual([]);
  });

  it('keeps SET 6–7 as Scratch special stops and identifies the two unscored papers', () => {
    const [scratch, blockly, python] = scholarRoads(allPapers, []);
    expect(scratch!.stops.filter(stop => stop.special).map(stop => stop.set)).toEqual([6, 7]);
    expect(blockly!.stops.every(stop => !stop.special)).toBe(true);
    expect(blockly!.stops.find(stop => stop.slug === 'hkico-blockly-set6-final')!.sealKind).toBe('paused');
    expect(python!.stops.find(stop => stop.slug === 'hkico-python-set7-final')!.sealKind).toBe('paused');
    expect(scratch!.stops.find(stop => stop.slug === 'hkico-scratch-set6-final')!.sealKind).not.toBe('paused');
    expect(sealFor(false, true)).toBe('paused');
  });

  it('walks each path from the completed slugs and ends at the royal hall with the path best', () => {
    const roads = scholarRoads(allPapers, ['hkico-blockly-set4-final'], { blockly: { score: 17, total: 20 } });
    expect(roads[1]!.stops.map(stop => stop.state)).toEqual(['done', 'now', 'ahead']);
    expect(roads[1]!.done).toBe(1);
    expect(roads[1]!.complete).toBe(false);
    expect(roads[1]!.hall).toEqual({ title: { en: 'Royal exam hall', th: 'หอสอบหลวง' }, best: { score: 17, total: 20 } });
    expect(roads[0]!.hall.best).toBeNull();
    const finished = scholarRoads(allPapers, allPapers.map(p => p.slug), { python: { score: 20, total: 20 } });
    expect(finished[2]!.complete).toBe(true);
    expect(finished[2]!.hall).not.toHaveProperty('seal');
  });

  it('records completion without claiming a pass or a saved answer', () => {
    const roads = scholarRoads(allPapers, ['hkico-scratch-set4-final', 'hkico-blockly-set6-final']);
    expect(roads[0]!.stops[0]!.sealKind).toBe('completed');
    expect(roads[1]!.stops[2]!.sealKind).toBe('paused');
  });

  it('pins all nine class-free slugs at slot 0 even when the other eight are absent', () => {
    const nine = restrictedPapers.filter(paper => paper.contentVersion === HKICO_PAPERS_VERSION);
    expect(nine).toHaveLength(9);
    const expected = ['d1-hall', 'd4-cliff-hall', 'd6-qilin', 'd1-hall', 'd2-academy', 'd3-port-gate',
      'd1-hall', 'd2-academy', 'd3-port-gate'];
    nine.forEach((paper, i) => {
      const stop = scholarRoads([paper], [])[0].stops[0];
      expect(stop).toMatchObject({ slug: paper.slug, gate: expected[i], slot: 0, state: 'now' });
    });
    expect(scholarRoads([{ slug: 'hkico-python-set6-final', set: 6, marked: true }], [])).toEqual([]);
    expect(scholarRoads([...nine].reverse(), [])[0].stops.map(s => s.gate)).toEqual(expected.slice(0, 3));
  });
});
