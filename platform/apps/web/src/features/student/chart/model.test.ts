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
    // C10b r3: sign / (map - sign), the gap signPlace really leaves (145 / 215 at 360, 230 / 1050 at 1280)
    expect(signWidth(360)).toBeCloseTo(145 / 215 * 100, 5);
    expect(signWidth(1280)).toBeCloseTo(230 / 1050 * 100, 5);
    expect(signWidth(200)).toBe(100); expect(signWidth(145)).toBe(100);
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

describe('C10b r3 (Relief 08:42: phone signs still overlapped; the lift pushed a sign above the map)', () => {
  // A sign's left edge in px under signPlace: x% of (map - sign).
  const leftPx = (x: number, map: number, sign: number) => x / 100 * (map - sign);
  const apart = (a: { x: number; y: number }, b: { x: number; y: number }, map: number, high: number, sign: number, tall: number) =>
    Math.abs(leftPx(a.x, map, sign) - leftPx(b.x, map, sign)) >= sign || Math.abs(a.y - b.y) / 100 * high >= tall - 1e-6;
  it('HKICO Python map at 390 (358 x 766, 145px signs): Camp/Supply tent and Oasis/Workshop on one row are pushed apart', () => {
    const step = desertSignStep(766, 358);
    // th-35: anchors about 20.7% and 70.9%, 50 apart, more than the old 40.5% width but only 107px apart in px
    expect(Math.abs(leftPx(70.9, 358, 145) - leftPx(20.7, 358, 145))).toBeLessThan(145);
    const rows = [{ id: 'camp', x: 20.7, y: 30 }, { id: 'tent', x: 70.9, y: 30 }, { id: 'oasis', x: 20.7, y: 52 }, { id: 'nana', x: 70.9, y: 52 }, { id: 'yard', x: 46, y: 70 }];
    const out = spreadSigns(rows, signWidth(358), step);
    expect(out.map(sign => sign.id)).toEqual(rows.map(row => row.id));
    for (let i = 0; i < out.length; i++) for (let k = i + 1; k < out.length; k++) expect(apart(out[i]!, out[k]!, 358, 766, 145, 100)).toBe(true);
    for (const sign of out) { expect(sign.y).toBeGreaterThanOrEqual(0); expect(sign.y).toBeLessThanOrEqual(82); }
    // the old width (145 / 358) let the pair through untouched
    expect(spreadSigns(rows.slice(0, 2), (145 / 358) * 100, step).map(sign => sign.y)).toEqual([30, 30]);
  });
  it('all-courses map at 360: a pile lifted past the limit stops at the map top, then spreads down to the limit', () => {
    const column = Array.from({ length: 10 }, (_, at) => ({ id: `s${at}`, x: 40 + (at % 3) * 5, y: 30 + at }));
    const out = spreadSigns(column, signWidth(328), 10);
    const ys = out.map(sign => sign.y).sort((a, b) => a - b);
    // ten one-line signs from 30% need 30..120: lifted 30 to the top (0%), still 8 over, so spread evenly 0..82
    expect(ys[0]).toBeCloseTo(0, 9);
    expect(ys[ys.length - 1]).toBeCloseTo(82, 9);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeCloseTo(82 / 9, 9);
    expect(out.map(sign => sign.id)).toEqual(column.map(sign => sign.id));
    // a pile that fits keeps its full step: lifted only as far as the top allows
    const fits = spreadSigns([{ id: 'a', x: 50, y: 5 }, { id: 'b', x: 50, y: 70 }, { id: 'c', x: 52, y: 72 }, { id: 'd', x: 48, y: 75 }], signWidth(328), 16).map(sign => sign.y).sort((a, b) => a - b);
    expect(fits[0]).toBeGreaterThanOrEqual(0); expect(fits[3]).toBeLessThanOrEqual(82 + 1e-9);
    for (let i = 1; i < 4; i++) expect(fits[i]! - fits[i - 1]!).toBeGreaterThanOrEqual(16 - 1e-9);
  });
  it('signs already apart in px keep their place exactly (the 1440 look does not move)', () => {
    const wide = [{ id: 'a', x: 10, y: 40 }, { id: 'b', x: 40, y: 40 }, { id: 'c', x: 70, y: 40 }];
    expect(spreadSigns(wide, signWidth(1400), 12)).toEqual(wide);
  });
});
import { readFileSync } from 'node:fs';
import { SEA_MAP_LETTER_BAND, SEA_SIGN_GAP, seaSignFloor, seaSignHeight } from './model';
describe('sea-map sign floor: no sign hides the grid letters (Relief 13 Nov 12:13)', () => {
  it('no floor given: the same as before, a sign may sit at the map top', () => {
    const signs = [{ id: 'a', x: 50, y: 0 }, { id: 'b', x: 52, y: 4 }, { id: 'c', x: 10, y: 40 }];
    expect(spreadSigns(signs, 18, 10)).toEqual(spreadSigns(signs, 18, 10, 82, 0));
    expect(spreadSigns(signs, 18, 10)[0]!.y).toBe(0);
    expect(signPlace({ x: 50, y: 0 }).top).toBe('0%');
  });
  it('a sign above the floor moves down to it; a sign below it keeps its place', () => {
    const out = spreadSigns([{ id: 'top', x: 50, y: 1 }, { id: 'low', x: 10, y: 40 }], 18, 10, 82, 8);
    expect(out.map(sign => [sign.id, sign.y])).toEqual([['top', 8], ['low', 40]]);
    expect(signPlace({ x: 50, y: 1 }, 82, 8).top).toBe('8%');
    expect(signPlace({ x: 50, y: 40 }, 82, 8).top).toBe('40%');
    expect(signPlace({ x: 50, y: 95 }, 82, 8).top).toBe('82%');
  });
  it('a pile lifted back from the limit stops at the floor, keeps its order and its full step when it fits', () => {
    const pile = [{ id: 'a', x: 50, y: 60 }, { id: 'b', x: 51, y: 62 }, { id: 'c', x: 49, y: 64 }, { id: 'd', x: 50, y: 66 }];
    const out = spreadSigns(pile, 18, 16, 82, 8);
    expect(out.map(sign => sign.id)).toEqual(['a', 'b', 'c', 'd']);
    const ys = out.map(sign => sign.y);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(8); expect(Math.max(...ys)).toBeLessThanOrEqual(82 + 1e-9);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(16 - 1e-9);
    // too tall for floor..limit: spread evenly from the floor down to the limit, never above the floor
    const tall = spreadSigns(Array.from({ length: 8 }, (_, k) => ({ id: String(k), x: 50, y: 50 + k })), 18, 16, 82, 8).map(sign => sign.y);
    expect(Math.min(...tall)).toBeCloseTo(8, 9); expect(Math.max(...tall)).toBeCloseTo(82, 9);
  });
  it('the floor is the letter band (48px) as a % of the sign box, 0 before the box is measured', () => {
    expect(SEA_MAP_LETTER_BAND).toBe(48);
    expect(seaSignFloor(540)).toBeCloseTo(48 / 540 * 100, 9);
    expect(seaSignFloor(570)).toBeCloseTo(48 / 570 * 100, 9);
    expect(seaSignFloor(0)).toBe(0);
    expect(seaSignFloor(100)).toBe(30);
  });
  it('a sea-map sign stacks by its measured height plus an 8px gap, the estimate until it is measured', () => {
    expect(SEA_SIGN_GAP).toBe(8);
    expect(seaSignHeight(84, 570, 22)).toBeCloseTo(92 / 570 * 100, 9);
    expect(seaSignHeight(undefined, 570, 22)).toBe(22);
    expect(seaSignHeight(0, 570, 22)).toBe(22);
    expect(seaSignHeight(84, 0, 22)).toBe(22);
    // the 375px pile (Relief 13 Nov): six signs in one column of a 570px box, under the 48px floor, keep 8px apart
    const box = 570, tall = [60, 48, 84, 48, 84, 82], floor = seaSignFloor(box);
    const pile = tall.map((px, k) => ({ id: String(k), x: 50, y: 5 + k, px }));
    const out = spreadSigns(pile, 18, sign => seaSignHeight(sign.px, box, 30), 82, floor);
    for (let k = 1; k < out.length; k++) expect((out[k]!.y - out[k - 1]!.y) / 100 * box).toBeGreaterThanOrEqual(tall[k - 1]! + SEA_SIGN_GAP - 1e-6);
    expect(Math.min(...out.map(sign => sign.y))).toBeCloseTo(floor, 9); expect(Math.max(...out.map(sign => sign.y))).toBeLessThanOrEqual(82);
  });
  it('a pile at the floor with room inside is packed up from the limit, not squeezed into equal steps', () => {
    // the 375px sea map, 570px box: six signs in a column; sign 3's island is low, so it lands under sign 5 and runs past 82%
    const box = 570, h = (px: number) => (px + SEA_SIGN_GAP) / box * 100, floor = seaSignFloor(box);
    const signs = [{ id: '2', x: 50, y: 2, px: 60 }, { id: '1', x: 50, y: 20, px: 48 }, { id: '4', x: 50, y: 34, px: 82 }, { id: '6', x: 50, y: 52, px: 82 }, { id: '5', x: 50, y: 70, px: 84 }, { id: '3', x: 50, y: 88, px: 48 }];
    const out = spreadSigns(signs, 18, sign => h(sign.px), 82, floor);
    const y = Object.fromEntries(out.map(sign => [sign.id, sign.y]));
    expect(y['2']).toBeCloseTo(floor, 9); expect(y['3']).toBe(82);
    for (let k = 1; k < signs.length; k++) expect(y[signs[k]!.id]! - y[signs[k - 1]!.id]!).toBeGreaterThanOrEqual(h(signs[k - 1]!.px) - 1e-9);
    expect(y['5']).toBeCloseTo(82 - h(84), 9);
    // a pile that does not fit even packed is still spread evenly from the floor to the limit
    const tall = spreadSigns(Array.from({ length: 6 }, (_, k) => ({ id: String(k), x: 50, y: 10 + k })), 18, 20, 82, floor).map(sign => sign.y);
    tall.slice(1).forEach((each, k) => expect(each - tall[k]!).toBeCloseTo((82 - floor) / 5, 9));
  });
  it('the course chart passes the floor only on the sea map, to the spread and to every sign', () => {
    const src = readFileSync(new URL('./CourseChart.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain('const signFloor = seaMap ? seaSignFloor(signBox) : 0;');
    // measured on the markers box itself, the box the signs' % tops are taken of
    expect(src).toContain('<div className="module-voyage-markers" ref={measureSignBox}>');
    expect(src).toContain('setSignBox(box.clientHeight);');
    expect(src).toContain('return () => { watch.disconnect(); markers.current = null; };');
    expect(src).toContain("return seaMap ? seaSignHeight(signTall[point.id], signBox, sized) : sized; }, signLimit, signFloor).map(point => {");
    expect(src.split('data-sign-id={point.id}').length - 1).toBe(2);
    expect(src).toContain("querySelectorAll<HTMLElement>('[data-sign-id]'))) { next[sign.dataset.signId ?? ''] = sign.offsetHeight;");
    expect(src.split('style={signPlace(point, signLimit(point), signFloor)}').length - 1).toBe(2);
    expect(src).not.toContain('style={signPlace(point)}');
    // the letters sit where the band says: 20px down, 1rem, 1.4 line height
    const css = readFileSync(new URL('./sea-map.css', import.meta.url), 'utf8');
    expect(css).toContain('.sea-map-columns{left:0;right:0;top:20px}');
    expect(css).toContain('font-size:1rem;line-height:1.4;opacity:.75}');
    expect(20 + 16 * 1.4 + 4).toBeLessThan(SEA_MAP_LETTER_BAND);
  });
});

import { seaCompassBox, seaSignLimit, type SeaBox } from './model';
describe('sea-map compass: no sign sits on it (Relief 13 Nov 12:53)', () => {
  // a 768px-wide sea map: the sign box is 768 x 717 and the 84px compass sits at the bottom left of the sea, 30px in
  const box = { width: 768, height: 717 }, compass: SeaBox = { left: 30, top: 400, right: 114, bottom: 484 };
  it('a sign in the compass columns sits no lower than its own height and the 8px gap above the compass top', () => {
    expect(seaSignLimit(5, 140, 50, box, compass)).toBeCloseTo((400 - 8 - 50) / 717 * 100, 9);
    // on the far left (x 0) and as far right as it can be and still reach the compass with the gap
    expect(seaSignLimit(0, 140, 50, box, compass)).toBeCloseTo((400 - 8 - 50) / 717 * 100, 9);
    expect(seaSignLimit(121.9 / 628 * 100, 140, 50, box, compass)).toBeLessThan(82);
  });
  it('a sign clear of the compass columns, or not measured yet, keeps the limit', () => {
    expect(seaSignLimit(122.1 / 628 * 100, 140, 50, box, compass)).toBe(82);
    expect(seaSignLimit(60, 140, 50, box, compass)).toBe(82);
    expect(seaSignLimit(5, 140, 50, box, null)).toBe(82);
    expect(seaSignLimit(5, undefined, 50, box, compass)).toBe(82);
    expect(seaSignLimit(5, 140, undefined, box, compass)).toBe(82);
    expect(seaSignLimit(5, 140, 50, { width: 0, height: 0 }, compass)).toBe(82);
    // a compass low on a tall map leaves a sign above it the usual limit
    expect(seaSignLimit(5, 140, 50, box, { left: 30, top: 700, right: 114, bottom: 784 })).toBe(82);
  });
  it('the compass box is the dial centre and its own size, not the larger box of the turned needle', () => {
    const turned = { left: 100 - 59.4, top: 300 - 59.4, right: 100 + 59.4, bottom: 300 + 59.4 };
    expect(seaCompassBox({ left: 0, top: 20 }, turned, 84)).toEqual({ left: 58, top: 238, right: 142, bottom: 322 });
    expect(seaCompassBox({ left: 0, top: 0 }, turned, Number.NaN)).toBeNull();
    expect(seaCompassBox({ left: 0, top: 0 }, turned, 0)).toBeNull();
  });
  it('spreadSigns takes each sign its own limit: a compass-column sign rises above it, the others keep their place', () => {
    const near = (point: { x: number }) => point.x < 20 ? 40 : 82;
    const out = spreadSigns([{ id: 'a', x: 10, y: 70 }, { id: 'b', x: 60, y: 70 }], 18, 10, near, 5);
    expect(out.map(sign => [sign.id, sign.y])).toEqual([['a', 40], ['b', 70]]);
    expect(signPlace({ x: 10, y: 70 }, 40, 5).top).toBe('40%');
    // the same as before when every sign has the same limit
    const signs = [{ id: 'a', x: 50, y: 60 }, { id: 'b', x: 51, y: 62 }, { id: 'c', x: 49, y: 90 }];
    expect(spreadSigns(signs, 18, 16, () => 82, 5)).toEqual(spreadSigns(signs, 18, 16, 82, 5));
  });
  it('a pile whose bottom sign must clear the compass moves up as one above it, its signs still apart', () => {
    // c's island is at 70%, but its limit is 50: it lands under b, and the pile lifts by what c runs past its own limit
    const pile = [{ id: 'a', x: 10, y: 20, lim: 82 }, { id: 'b', x: 11, y: 45, lim: 60 }, { id: 'c', x: 9, y: 70, lim: 50 }];
    const out = spreadSigns(pile, 18, 12, point => point.lim, 5);
    const y = Object.fromEntries(out.map(sign => [sign.id, sign.y]));
    expect(y['c']).toBeCloseTo(50, 9); expect(y['b']).toBeCloseTo(38, 9); expect(y['a']).toBeCloseTo(13, 9);
    expect(y['c']! - y['b']!).toBeGreaterThanOrEqual(12 - 1e-9); expect(y['b']! - y['a']!).toBeGreaterThanOrEqual(12 - 1e-9);
  });
  it('the course chart measures the compass on the sea map and passes each sign its limit, 82 off the sea map', () => {
    const src = readFileSync(new URL('./CourseChart.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain("const signLimit = (point: ChartAnchor) => seaMap ? seaSignLimit(point.x, signWide[point.id], signTall[point.id], { width: signBoxWide, height: signBox }, keepOut) : 82;");
    expect(src).toContain("parentElement?.querySelector<SVGSVGElement>('.sea-map-compass')");
    expect(src).toContain('seaCompassBox(markers.current.getBoundingClientRect(), dial.getBoundingClientRect(), parseFloat(getComputedStyle(dial).width))');
    expect(src).toContain('wide[sign.dataset.signId ?? \'\'] = sign.offsetWidth;');
    expect(src).toContain('setSignBox(box.clientHeight); setSignBoxWide(box.clientWidth);');
    expect(src).not.toContain('}, 82, signFloor)');
  });
});
