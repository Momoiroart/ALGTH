import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fallbackPoints, herePoint, mapState, placePicture } from './DesertMap';
import { DESERT_RISE, DESERT_SIDE, DESERT_STEP, desertPositions, trailDots } from './model';

const lessons = (...states: Array<'locked' | 'ready' | 'completed'>) => states.map(state => ({ state })) as never;

describe('the desert map (MAP)', () => {
  it('reads a stop as done, here, ahead or locked', () => {
    expect(mapState({ state: 'done', lessons: lessons('completed') })).toBe('done');
    expect(mapState({ state: 'now', lessons: lessons('ready') })).toBe('now');
    expect(mapState({ state: 'ahead', lessons: lessons('locked', 'locked') })).toBe('locked');
    expect(mapState({ state: 'ahead', lessons: lessons('locked', 'ready') })).toBe('ahead');
    // A stop passed with lessons left reads as one still to walk, not done.
    expect(mapState({ state: 'behind', lessons: lessons('completed', 'ready') })).toBe('ahead');
  });
  it('walks a wide map left to right, up and down, and zigzags a tall one down', () => {
    const wide = fallbackPoints(5, 1.8);
    expect(wide.map(point => Math.round(point.x))).toEqual([12, 31, 50, 69, 88]);
    expect(wide.map(point => point.y)).toEqual([72, 50, 72, 50, 72]);
    const tall = fallbackPoints(5, .6);
    expect(tall.map(point => point.x)).toEqual([30, 70, 30, 70, 30]);
    expect(tall.map(point => Math.round(point.y))).toEqual([26, 42, 58, 74, 90]);
    // A big island on a short stage: the last one stands its half-height above the bottom edge.
    expect(fallbackPoints(5, .6, 16).at(-1)!.y).toBe(84);
    expect(fallbackPoints(5, .6, 4).at(-1)!.y).toBe(90);
    // Many stops: the first island stands higher (just under its sign), so the islands spread apart.
    expect(fallbackPoints(6, .5, 8, 16).map(point => Math.round(point.y))).toEqual([16, 31, 46, 60, 75, 90]);
    expect(fallbackPoints(0, 1.8)).toEqual([]);
    expect(fallbackPoints(1, 1.8)).toEqual([{ x: 50, y: 72 }]);
  });
  it('stands Pong on the trail just before the stop where the learner is', () => {
    const points = fallbackPoints(3, 1.8);
    const here = herePoint(points, 1)!;
    expect(here.x).toBeGreaterThan(points[0]!.x); expect(here.x).toBeLessThan(points[1]!.x);
    expect(herePoint(points, 0)!.x).toBeGreaterThan(points[0]!.x);
    expect(herePoint([{ x: 50, y: 72 }], 0)).toEqual({ x: 50, y: 94 });
    expect(herePoint(points, 7)).toBeUndefined();
  });
  it('on a narrow map, stands Pong on the current island under its sign, not on a leg that crosses the signs', () => {
    const points = [{ x: 70, y: 42 }, { x: 30, y: 58 }];
    // A 100 px island on a 400 px stage: 32 px below the island's middle is 8 % down.
    expect(herePoint(points, 1, { island: 100, height: 400 })).toEqual({ x: 30, y: 66 });
    expect(herePoint([{ x: 30, y: 90 }], 0, { island: 200, height: 400 })).toEqual({ x: 30, y: 96 });
    expect(herePoint(points, 1, { island: 100, height: 0 })!.x).toBeCloseTo(48);
  });
  it('lays the 3D desert out like the 2D map: a wave across a wide stage, side to side down a tall one', () => {
    const wide = desertPositions(5, 1.8);
    expect(wide.map(spot => spot.x)).toEqual([-2, -1, 0, 1, 2].map(k => k * DESERT_STEP));
    expect(wide.map(spot => spot.z)).toEqual([DESERT_RISE, -DESERT_RISE, DESERT_RISE, -DESERT_RISE, DESERT_RISE]);
    const tall = desertPositions(5, .8);
    expect(tall.map(spot => spot.x)).toEqual([-DESERT_SIDE, DESERT_SIDE, -DESERT_SIDE, DESERT_SIDE, -DESERT_SIDE]);
    expect(tall.map(spot => spot.z)).toEqual([...tall.map(spot => spot.z)].sort((a, b) => a - b));
    expect(desertPositions(0)).toEqual([]);
  });
  it('dots the trail between islands, evenly, none on an island', () => {
    const dots = trailDots([{ x: 0, z: 0 }, { x: 8, z: 0 }], .8);
    expect(dots).toHaveLength(10);
    expect(dots[0]!.x).toBeCloseTo(.4); expect(dots.at(-1)!.x).toBeCloseTo(7.6);
    expect(trailDots([{ x: 0, z: 0 }])).toEqual([]);
  });
  it('has a picture for every place', () => {
    for (const place of ['camp', 'tent', 'oasis', 'workshop', 'yard'] as const) expect(placePicture(place)).toBeTruthy();
  });
  it('keeps every word in i18n and every motion behind the calm switches', () => {
    const source = readFileSync(new URL('./DesertMap.tsx', import.meta.url), 'utf8');
    expect(source).toContain('off: prefs.lite || prefs.reducedMotion');
    // Both maps use the same failure fallback and deduplicated late arrival.
    const lifecycle = readFileSync(new URL('./useChartScene.ts', import.meta.url), 'utf8');
    expect(lifecycle).toContain('const fallback = off || failed;');
    expect(lifecycle).toContain('window.setTimeout(() => landing.current.land(riding), 4000)');
    expect(lifecycle).toContain('window.clearTimeout(late)');
    // No words typed between tags: every label comes from t.
    expect(source).not.toMatch(/>[A-Za-z][A-Za-z ,.!']*<\//);
    const css = readFileSync(new URL('./desert-map.css', import.meta.url), 'utf8');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
