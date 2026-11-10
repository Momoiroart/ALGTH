import { describe, expect, it } from 'vitest';
import { atlasPositions, detailedIslands, ChartChanges, chartPath, chartUnits, pathPoint } from './model';
import type { MapLesson, LessonState } from '../courseMapModel';
export const lesson = (id: string, state: LessonState, moduleId = 'u1'): MapLesson => ({ id, state, moduleId, slug: id, title: { en: id, th: id }, courseId: 'c1', sortOrder: 1 });
const modules = ['u1', 'u2', 'u3', 'u4', 'u5'].map(id => ({ id, courseId: 'c1', sortOrder: 1, title: { en: id } }));
describe('island chart from safe map state only', () => {
  it('keeps every module at a stable geographic position and bounds only detailed scenery', () => {
    const units = chartUnits(modules, []);
    expect(atlasPositions(units.length)).toHaveLength(units.length);
    expect(new Set(atlasPositions(50).map(point => `${point.x}:${point.z}`)).size).toBe(50);
    expect(atlasPositions(5, 2).every(point => Number.isFinite(point.x) && Number.isFinite(point.z))).toBe(true);
    expect(atlasPositions(0)).toEqual([]);
    expect(detailedIslands(units, 'u5', true)).toEqual(new Set(['u5']));
    expect(detailedIslands(Array.from({ length: 30 }, (_, index) => ({ ...units[0]!, id: String(index) })), '29').size).toBe(6);
  });
  it('counts mixed completion without awarding mastery; empty units are never complete', () => {
    const units = chartUnits(modules, [lesson('a', 'completed'), lesson('b', 'mastered'), lesson('c', 'locked', 'u2'), lesson('d', 'current', 'u3'), lesson('e', 'ready', 'u4')]);
    expect(units.map(unit => [unit.state, unit.current])).toEqual([['done', false], ['locked', false], ['open', true], ['open', false], ['open', false]]);
    expect(units[0]!.done).toBe(2); expect(units[4]!.total).toBe(0);
  });
  it('keeps topic art attached to lesson content when module order changes, without changing access', () => {
    const source = [{ ...lesson('garden', 'locked', 'u1'), slug: 'posn-2564-q1' }, { ...lesson('train', 'ready', 'u2'), slug: 'posn-2564-q2' }];
    const before = chartUnits(modules.slice(0,2), source), after = chartUnits(modules.slice(0,2).reverse(), source);
    expect(before.map(unit => [unit.id, unit.scene, unit.state])).toEqual([['u1','garden','locked'], ['u2','train','open']]);
    expect(after.find(unit => unit.id === 'u1')).toEqual(before[0]);
    expect(after.find(unit => unit.id === 'u2')).toEqual(before[1]);
    expect(before[1]?.current).toBe(true);
  });
  it('keeps the current path node within eight decorations and never moves it to a selected locked unit', () => {
    const lessons = Array.from({ length: 30 }, (_, n) => lesson(String(n), n === 18 ? 'current' : n < 18 ? 'completed' : 'locked'));
    expect(chartPath(lessons, 'u1')).toHaveLength(8); expect(chartPath(lessons, 'u1').find(node => node.current)?.id).toBe('18');
    expect(chartPath([...lessons, lesson('other', 'ready', 'u2')], 'u2').some(node => node.current)).toBe(false);
    for (let n = 0; n < 100; n++) expect(Math.abs(pathPoint(n).x)).toBeLessThanOrEqual(1.25);
    expect(chartPath([], 'missing')).toEqual([]);
  });
});
describe('truthful one-time route changes', () => {
  it('does not celebrate first load, a new unknown lesson, mastery upgrade, unchanged refetch or removal', () => {
    const tracker = new ChartChanges();
    expect(tracker.observe('child', 'classA', [lesson('a', 'completed')])).toEqual({ completed: [], opened: [] });
    expect(tracker.observe('child', 'classA', [lesson('a', 'mastered'), lesson('b', 'ready')])).toEqual({ completed: [], opened: [] });
    expect(tracker.observe('child', 'classA', [])).toEqual({ completed: [], opened: [] });
  });
  it('reports only real known completion/unlock transitions, then consumes them', () => {
    const tracker = new ChartChanges(); tracker.observe('child', '', [lesson('a', 'current'), lesson('b', 'locked')]);
    const next = [lesson('a', 'completed'), lesson('b', 'ready')];
    expect(tracker.observe('child', '', next)).toEqual({ completed: ['a'], opened: ['b'] });
    expect(tracker.observe('child', '', next)).toEqual({ completed: [], opened: [] });
  });
  it('isolates class scopes, clears on another learner/signout, and bounds remembered scopes', () => {
    const tracker = new ChartChanges(); tracker.observe('a', 'classA', [lesson('same', 'locked')]);
    expect(tracker.observe('a', 'classB', [lesson('same', 'ready')]).opened).toEqual([]);
    expect(tracker.observe('a', 'classA', [lesson('same', 'ready')]).opened).toEqual(['same']);
    expect(tracker.observe('b', 'classA', [lesson('same', 'completed')]).completed).toEqual([]);
    tracker.observe('', '', []);
    expect(tracker.observe('b', 'classA', [lesson('same', 'completed')]).completed).toEqual([]);
    for (let i = 0; i < 9; i++) tracker.observe('b', `class${i}`, [lesson('same', 'locked')]);
    expect(tracker.observe('b', 'class0', [lesson('same', 'ready')]).opened).toEqual([]);
  });
});

import { spreadSigns } from './model';
describe('spreadSigns (a turned map lines the islands up)', () => {
  it('leaves signs that do not collide exactly where they are', () => {
    const signs = [{ id: 'a', x: 20, y: 70 }, { id: 'b', x: 50, y: 70 }, { id: 'c', x: 80, y: 40 }];
    expect(spreadSigns(signs)).toEqual(signs);
  });
  it('pushes stacked signs a full sign apart, keeps their order and ids, and stays within the limit', () => {
    const out = spreadSigns([{ id: 'two', x: 50, y: 60 }, { id: 'three', x: 52, y: 63 }, { id: 'one', x: 49, y: 79 }]);
    expect(out.map(sign => sign.id)).toEqual(['two', 'three', 'one']);
    const ys = out.map(sign => sign.y).sort((a, b) => a - b);
    expect(ys[1]! - ys[0]!).toBeGreaterThanOrEqual(10); expect(ys[2]! - ys[1]!).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(82);
  });
});

import { signPlace, signWidth } from './model';
describe('signPlace and signWidth (Relief 30 Oct 12:59: a phone sign at x 85% ran past the right edge)', () => {
  it('hangs a sign by its island share of the map, so its right edge never passes the map edge', () => {
    expect(signPlace({ x: 50, y: 40 })).toEqual({ left: '50%', top: '40%', transform: 'translate(-50%,0)' });
    expect(signPlace({ x: 85, y: 90 })).toEqual({ left: '85%', top: '82%', transform: 'translate(-85%,0)' });
    // Right edge = x% of (map - sign) + sign, inside the map for any sign no wider than the map.
    for (const x of [0, 4, 50, 85, 96, 100]) for (const sign of [64, 145, 230]) expect((x / 100) * (360 - sign) + sign).toBeLessThanOrEqual(360);
    expect(signPlace({ x: 120, y: 10 }).left).toBe('100%');
  });
  it('measures a sign against the map it is on, so phone signs are spread as the wide signs they are', () => {
    expect(signWidth(360)).toBeCloseTo(40.3, 1);
    expect(signWidth(1280)).toBeCloseTo(18, 0);
    expect(signWidth(0)).toBe(18);
    const phone = spreadSigns([{ id: 'a', x: 30, y: 40 }, { id: 'b', x: 60, y: 42 }], signWidth(360));
    expect(Math.abs(phone[1]!.y - phone[0]!.y)).toBeGreaterThanOrEqual(10);
  });
});
import { desertSignStep } from './model';
describe('desertSignStep (C10b r2, Relief: three HKICO stops grouped on one desert island stacked on a phone)', () => {
  it('is a three-line desert sign in % of the map it is on, with a floor, a cap and a fallback', () => {
    expect(desertSignStep(570, 360)).toBeCloseTo(100 / 570 * 100 + 1, 5); // phone: up to 100px, Thai wraps more
    expect(desertSignStep(700, 1280)).toBeCloseTo(80 / 700 * 100 + 1, 5); // desktop: about 80px
    expect(desertSignStep(0, 360)).toBe(16);
    expect(desertSignStep(200, 360)).toBe(30);
    expect(desertSignStep(4000, 1920)).toBe(10);
  });
  it('keeps the three grouped HKICO stops on a 360 x 570 phone map a full desert sign apart, inside the limit', () => {
    const step = desertSignStep(570, 360), sand = new Set(['scratch', 'blockly', 'python']);
    // Grouped stops sit within about 2 world units of each other, so their signs land close and overlap in x.
    const stops = [{ id: 'scratch', x: 44, y: 40 }, { id: 'blockly', x: 56, y: 43 }, { id: 'python', x: 50, y: 47 }, { id: 'posn', x: 52, y: 20 }];
    const out = spreadSigns(stops, signWidth(360), point => sand.has(point.id) ? step : 10);
    expect(out.map(sign => sign.id)).toEqual(['scratch', 'blockly', 'python', 'posn']);
    const ys = out.filter(sign => sand.has(sign.id)).map(sign => sign.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect((ys[i]! - ys[i - 1]!) / 100 * 570).toBeGreaterThanOrEqual(100);
    expect(Math.max(...ys)).toBeLessThanOrEqual(82);
    expect(out.find(sign => sign.id === 'posn')!.y).toBe(20); // a sea island clear of them keeps its place
    // The old 10% step left them 57px apart: shorter than one three-line sign.
    const old = spreadSigns(stops, signWidth(360)).filter(sign => sand.has(sign.id)).map(sign => sign.y).sort((a, b) => a - b);
    expect((old[1]! - old[0]!) / 100 * 570).toBeLessThan(100);
  });
  it('lifts a pile of tall signs pushed past the limit as one, so they stay a desert sign apart', () => {
    const step = desertSignStep(570, 360);
    const ys = spreadSigns([{ id: 'a', x: 50, y: 70 }, { id: 'b', x: 52, y: 72 }, { id: 'c', x: 48, y: 75 }], signWidth(360), step).map(sign => sign.y).sort((a, b) => a - b);
    expect(ys[1]! - ys[0]!).toBeGreaterThanOrEqual(step - 1e-9); expect(ys[2]! - ys[1]!).toBeGreaterThanOrEqual(step - 1e-9);
    expect(Math.max(...ys)).toBeLessThanOrEqual(82);
  });
});